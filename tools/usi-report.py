#!/usr/bin/env python3
"""Private USI reports and Google Workspace delivery. No credentials are written to disk."""
import argparse
import base64
import csv
import io
import importlib.util
import datetime as dt
from email.message import EmailMessage
from email import policy
import html
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import textwrap
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

def load_visibility():
    spec = importlib.util.spec_from_file_location("visibility", Path(__file__).with_name("usi-visibility.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


visibility = load_visibility()
CONFIG = json.loads(visibility.DEFAULT_CONFIG.read_text())
WIB = ZoneInfo("Asia/Jakarta")
RECIPIENT = "blancanvaslab@gmail.com"
DOMAIN = "www.blancanvas.id"
TOKEN_URL = "https://oauth2.googleapis.com/token"
DRIVE = "https://www.googleapis.com/drive/v3"
UPLOAD = "https://www.googleapis.com/upload/drive/v3"
GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
FOLDER = "application/vnd.google-apps.folder"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class ProviderError(RuntimeError):
    pass


def api(url, token=None, body=None, content_type="application/json", method=None):
    target = urllib.parse.urlsplit(url)
    if target.scheme != "https" or target.hostname not in (
            "oauth2.googleapis.com", "www.googleapis.com", "gmail.googleapis.com"):
        raise ProviderError("untrusted API endpoint")
    headers = {"Content-Type": content_type}
    if token:
        headers["Authorization"] = "Bearer " + token
    if isinstance(body, dict):
        body = json.dumps(body).encode()
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=45) as response:
            data = response.read()
            return json.loads(data) if data else {}
    except urllib.error.HTTPError as exc:
        raise ProviderError(f"HTTP {exc.code}") from None
    except (urllib.error.URLError, TimeoutError, ValueError):
        raise ProviderError("network or response error") from None


def refresh():
    fields = {"client_id": os.environ.get("USI_REPORT_CLIENT_ID"),
              "client_secret": os.environ.get("USI_REPORT_CLIENT_SECRET"),
              "refresh_token": os.environ.get("USI_REPORT_REFRESH_TOKEN"),
              "grant_type": "refresh_token"}
    if not all(fields.values()):
        raise ProviderError("reporting credentials missing")
    result = api(TOKEN_URL, body=urllib.parse.urlencode(fields).encode(),
                 content_type="application/x-www-form-urlencoded")
    if not result.get("access_token"):
        raise ProviderError("no access token")
    return result["access_token"]


def counts(report):
    rows = list((report or {}).get("urls", {}).values())
    states = [(r.get("google") or {}) for r in rows]
    coverage = [(s.get("coverageState") or "").lower() for s in states]
    indexed = sum(s.get("verdict") == "PASS" for s in states)
    discovered = sum("discovered" in c and "not indexed" in c for c in coverage)
    crawled = sum("crawled" in c and "not indexed" in c for c in coverage)
    unknown = sum("unknown to google" in c or "not known to google" in c for c in coverage)
    errors = sum(s.get("verdict") == "FAIL" or "error" in c for s, c in zip(states, coverage))
    bing = [r.get("bing") or {} for r in rows]
    return {"total": len(rows), "indexed": indexed, "discovered": discovered,
            "crawled_not_indexed": crawled, "unknown": unknown, "indexing_errors": errors,
            "unclassified": len(rows) - indexed - discovered - crawled - unknown,
            "bing_crawl": sum(b.get("evidence") == "crawl_observed" for b in bing),
            "bing_discovery": sum(b.get("evidence") == "discovery_observed" for b in bing),
            "bing_unknown": sum(not b or b.get("evidence") == "unknown" for b in bing),
            "coverage_pct": round(100 * indexed / len(rows), 1)
            if rows and all(s.get("verdict") for s in states) else None}


def build_report(monitor, previous=None, now=None, monitor_status=0, failure=None):
    now = now or dt.datetime.now(WIB)
    current = counts(monitor)
    prior = counts(previous) if previous else None
    delta = (round(current["coverage_pct"] - prior["coverage_pct"], 1)
             if prior and current["coverage_pct"] is not None and prior["coverage_pct"] is not None else None)
    issues, observations = {}, {}
    providers = (monitor or {}).get("providers", {})
    rows = (monitor or {}).get("urls", {})
    if failure:
        issues["monitor"] = failure
        issues.update(probe_public_endpoints())
    if monitor and not rows:
        issues["sitemap"] = "No public sitemap URLs available"
    for provider in ("google", "bing"):
        def provider_failed(data):
            p = (data or {}).get("providers", {})
            rs = (data or {}).get("urls", {})
            expected = "token refresh succeeded" if provider == "google" else "API key loaded"
            return bool(p and p.get(provider) != expected) or any(provider + "_error" in r for r in rs.values())
        if provider_failed(monitor):
            message = provider.capitalize() + " authorization or URL checks failed"
            auth_error = providers.get(provider) in ("HTTP 400", "HTTP 401", "HTTP 403")
            if auth_error or provider_failed(previous):
                issues[provider] = message
            else:
                observations[provider] = message + "; awaiting a repeat check"
    if any("public_error" in r for r in rows.values()):
        issues["website"] = "One or more public URLs could not be fetched"
    crawlers = (monitor or {}).get("crawler_checks", {})
    agents = crawlers.get("simulated_agents", {})
    previous_agents = (previous or {}).get("crawler_checks", {}).get("simulated_agents", {})
    if any(not a.get("robots_allowed", False) and previous_agents.get(n, {}).get("robots_allowed")
           for n, a in agents.items()):
        issues["robots"] = "A previously allowed crawler is now disallowed"
    previous_rows = (previous or {}).get("urls", {})
    if any((r.get("google") or {}).get("indexingState", "").startswith("BLOCKED_") and
           (previous_rows.get(url, {}).get("google") or {}).get("indexingState") !=
           (r.get("google") or {}).get("indexingState") for url, r in rows.items()
           if (r.get("google") or {}).get("indexingState")):
        issues["indexing"] = "Google reports a new indexing restriction"
    if crawlers.get("robots_error"):
        if (previous or {}).get("crawler_checks", {}).get("robots_error"):
            issues["robots"] = "Robots checks failed on consecutive runs"
        else:
            observations["robots"] = "Robots check failed; awaiting a repeat check"
    if delta is not None and delta <= -10 and prior["indexed"] - current["indexed"] >= 2:
        issues["regression"] = "Google indexed coverage dropped significantly"
    indexnow = (monitor or {}).get("indexnow", "unavailable")
    if indexnow.startswith("IndexNow HTTP") or indexnow in ("IndexNow network error", "IndexNow ownership file mismatch"):
        issues["indexnow"] = "IndexNow submission or ownership check failed"
    changes = (monitor or {}).get("changes", {})
    url_changes = {}
    for url, row in rows.items():
        prior_row = previous_rows.get(url)
        def evidence(r):
            return {"google": (r.get("google") or {}).get("coverageState"),
                    "bing": (r.get("bing") or {}).get("evidence", "unknown")}
        current_evidence = evidence(row)
        state = (current_evidence["google"] or "").lower()
        if ((prior_row is not None and evidence(prior_row) != current_evidence)
                or any(x in state for x in ("error", "soft 404", "blocked"))
                or row.get("public_error")):
            url_changes[url] = current_evidence
    return {"domain": DOMAIN, "date": now.strftime("%Y-%m-%d"),
            "time_wib": now.strftime("%Y-%m-%d %H:%M:%S WIB"),
            "health": "critical" if issues else "warning" if observations else "healthy" if monitor_status == 0 else "unknown",
            "findings": issues, "observations": observations, "required_actions": list(issues.values()),
            "seo": {**current, "coverage_change_pp": delta, "previous": prior},
            "aeo_geo": {"simulated_agents": agents, "robots_error": crawlers.get("robots_error"),
                        "citations": crawlers.get("citation_status", "unverified")},
            "changes": changes, "url_changes": url_changes, "indexnow": indexnow,
            "infrastructure": {"providers": providers, "monitor_exit": monitor_status,
                               "email": "pending at report generation",
                               "drive": "pending at report generation"},
            "monitoring": monitor}


def probe_public_endpoints():
    """Confirm public availability independently after an early monitor failure."""
    import xml.etree.ElementTree as ET
    issues = {}
    for key, url in (("website", "https://www.blancanvas.id/"),
                     ("sitemap", "https://www.blancanvas.id/sitemap.xml")):
        for attempt in range(2):
            try:
                with urllib.request.urlopen(url, timeout=15) as response:
                    body = response.read(2_000_000)
                if key == "sitemap":
                    root = ET.fromstring(body)
                    if root.tag.rsplit("}", 1)[-1] != "urlset" or not any(
                        e.tag.rsplit("}", 1)[-1] == "loc" and e.text for e in root.iter()):
                        raise ValueError("Invalid sitemap")
                break
            except (OSError, ValueError, ET.ParseError):
                if attempt == 1:
                    issues[key] = key.capitalize() + " unavailable or invalid on repeat check"
    return issues


def format_metrics(m):
    if not m:
        return "UNAVAILABLE"
    ctr = "UNAVAILABLE" if m["ctr"] is None else f'{100*m["ctr"]:.2f}%'
    pos = "UNAVAILABLE" if m["position"] is None else f'{m["position"]:.2f}'
    return f'{m["clicks"]:g} clicks | {m["impressions"]:g} impressions | CTR {ctr} | average position {pos}'


def intelligence_sections(v, config, now=None):
    intel = visibility.intelligence(v, config, now)
    run = v.get("runs", {}).get((now or dt.datetime.now(WIB)).astimezone(ZoneInfo(config["timezone"])).date().isoformat(), {})
    lines = ["Google finalized data: " + intel.get("latest", "UNAVAILABLE"),
             "Bing query statistics: " + run.get("providers", {}).get("bing", "UNAVAILABLE"),
             "Search Console queries can be anonymized or truncated. Observed positions are averages."]
    for label in ("day", "7d", "28d", "month"):
        if label not in intel["periods"]:
            continue
        for name, period in zip(("current", "previous"), intel["periods"][label]):
            lines.append(f'{label} {name} ({period["from"]} to {period["to"]}, '
                         f'{period["observed_days"]}/{period["expected_days"]} observed days): '
                         + format_metrics(period["metrics"]))
    bing = v.get("bing", {})
    bing_days = sorted(d for d, dims in bing.items() if dims.get("total", {}).get("total"))
    if bing_days:
        latest = bing_days[-1]
        m = bing[latest]["total"]["total"]
        lines.append(f'Bing {latest}: {m["c"]:g} clicks, {m["i"]:g} impressions across supported verticals including Chat.')
    result = [("Organic search performance", lines)]
    if intel.get("sustained_decline"):
        result.append(("Performance finding", ["Finalized 28-day impressions declined beyond the configured threshold.",
            "Review the comparable periods and affected landing pages before making changes. Owner review is recommended."]))
    if intel.get("status") == "available":
        result.append(("Observed keyword movement (28 days)", [
            "Cumulative average-position bands: " + ", ".join(f'Top {k}: {n}' for k, n in intel["bands"].items()),
            *[k.replace("_", " ").capitalize() + ": " + (", ".join(values[:8]) or "None observed")
              for k, values in intel["keywords"].items()],
            "Top observed queries: " + (", ".join(intel["top_queries"]) or "UNAVAILABLE"),
            "No longer observed does not establish ranking loss.",
            "Landing pages: " + (", ".join((intel["pages"] or {}).get("improving", [])[:5]) or "No qualifying improvements"),
            "Declining landing pages: " + (", ".join((intel["pages"] or {}).get("declining", [])[:5]) or "No qualifying declines")]))
        result.append(("Search audiences", [
            *[f'{k}: {format_metrics(m)}' for k, m in intel["branded"].items()],
            "Devices: " + (", ".join(intel["devices"]) or "UNAVAILABLE"),
            "Countries: " + (", ".join(sorted(intel["countries"], key=lambda k: -intel["countries"][k]["impressions"])[:8]) or "UNAVAILABLE"),
            *[f"Observed group {name}: " + (", ".join(keys[:5]) or "UNVERIFIED target keywords")
              for name, keys in intel["groups"].items()]]))
        days = visibility.dates(dt.date.fromisoformat(intel["latest"]), 28)
        pages = visibility.entities(v, "page", days)
        if pages:
            result.append(("Leading landing pages", [f"{k}: {format_metrics(pages[k])}" for k in
                sorted(pages, key=lambda k: (-pages[k]["clicks"], -pages[k]["impressions"]))[:5]]))
    day = (now or dt.datetime.now(WIB)).astimezone(ZoneInfo(config["timezone"])).weekday()
    if day == config["weekly_day"]:
        result.append(("Weekly summary", [
            "Compare the latest finalized 7 days with the preceding 7 days. See organic performance above.",
            "Review observed keyword movement and indexing changes before prioritizing content.",
            "Optimization opportunities require owner review. No website changes are automated."]))
    return result


def finding_details(report):
    descriptions = {
        "website": ("Public URL checks failed.", "Visitors or crawlers may be unable to load pages.", "Check hosting and affected URLs."),
        "sitemap": ("The sitemap could not be read.", "Discovery may be affected.", "Check the sitemap response."),
        "google": ("Google API checks failed.", "Indexing evidence may be incomplete.", "Check Search Console authorization and the workflow."),
        "bing": ("Bing API checks failed.", "Discovery evidence may be incomplete.", "Check Bing authorization and the workflow."),
        "regression": ("Google indexed coverage fell significantly.", "Fewer monitored URLs have a PASS verdict.", "Inspect affected URLs in Search Console."),
        "robots": ("Crawler access checks changed or failed repeatedly.", "Crawlers may be blocked.", "Review robots.txt and the recorded responses."),
        "indexing": ("Google reports a new restriction.", "Affected pages may not be indexed.", "Inspect the restriction in Search Console."),
        "monitor": ("Monitoring stopped early.", "Current evidence is incomplete.", "Review the failed workflow."),
        "indexnow": ("IndexNow verification or submission failed.", "Change notifications may be delayed.", "Review the ownership file and workflow.")
    }
    out = []
    for key, evidence in report["findings"].items():
        what, why, action = descriptions.get(key, ("A provider reported a failure.",
            "Monitoring evidence may be incomplete.", "Review the provider authorization and workflow."))
        out.append(f"{what} Why it matters: {why} Evidence: {evidence}. Next: {action} Owner review required.")
    for key, evidence in report.get("observations", {}).items():
        out.append(f"Review recommended. Evidence: {evidence}. Check the next finalized data and workflow before making changes. Owner review optional.")
    return out or ["No action required."]


def sections(report):
    if "custom_sections" in report:
        return report["custom_sections"]
    s, a, c, infra = (report[k] for k in ("seo", "aeo_geo", "changes", "infrastructure"))
    def show(v):
        return "unknown" if v is None else str(v)
    base = [
        ("Executive summary", [f"Domain: {report['domain']}", f"Time: {report['time_wib']}",
          f"System health: {dict(healthy='HEALTHY', warning='NEEDS ATTENTION', critical='CRITICAL', unknown='UNAVAILABLE').get(report['health'], report['health'])}", *report["findings"].values(),
          *report.get("observations", {}).values()] or ["No findings"]),
        ("SEO & indexing", [f"Public sitemap URLs: {s['total']}",
          f"Google indexed: {s['indexed']} | discovered: {s['discovered']} | crawled not indexed: {s['crawled_not_indexed']}",
          f"Unknown: {s['unknown']} | unclassified: {s['unclassified']} | indexing errors: {s['indexing_errors']}",
          f"Google coverage: {show(s['coverage_pct'])}% | change (percentage points): {show(s['coverage_change_pp'])}",
          f"Bing crawl: {s['bing_crawl']} | discovery: {s['bing_discovery']} | unknown: {s['bing_unknown']}",
          "Bing indexing verdict: unknown; crawl evidence does not establish indexing."]),
        ("URL evidence", [f"{url} | Google: {(row.get('google') or {}).get('coverageState') or 'unknown'}"
          f" | Bing: {(row.get('bing') or {}).get('evidence') or 'unknown'}"
          for url, row in (report.get("monitoring") or {}).get("urls", {}).items()] or ["Unavailable."]),
        ("AEO & GEO", [f"AI citations: {a['citations']} (no verified citation source)",
          *[f"{n}: robots {'allowed' if v['robots_allowed'] else 'disallowed'}, simulated fetch {v['simulated_fetch']}"
            for n, v in a["simulated_agents"].items()],
          *([f"Robots check: {a['robots_error']}"] if a["robots_error"] else [])]),
        ("Website changes", [f"IndexNow: {report['indexnow']}",
          *[f"New: {u}" for u in c.get("new", [])],
          *[f"Updated: {u}" for u in c.get("updated", [])],
          *[f"Removed from sitemap: {u} ({v})" for u, v in c.get("removed_from_sitemap", {}).items()],
          *(["No changes reported."] if not any(c.get(k) for k in ("new", "updated", "removed_from_sitemap")) else [])]),
        ("Infrastructure health", [f"Google: {infra['providers'].get('google', 'unknown')}",
          f"Bing: {infra['providers'].get('bing', 'unknown')}",
          f"Cloud monitor exit: {infra['monitor_exit']}", f"Email: {infra['email']}",
          f"Drive archive: {infra['drive']}", "Delivery and archive acceptance are recorded in the workflow."]),
        ("Required actions", finding_details(report))
    ]
    return base[:2] + intelligence_sections(report.get("visibility", {}), CONFIG) + base[2:]


def render_html(report, link=None):
    parts = ['<!doctype html><html><body style="margin:0;background:#f1f1f1;color:#171717;font-family:Arial,sans-serif">',
             '<table role="presentation" width="100%"><tr><td align="center">',
             '<table role="presentation" width="100%" style="max-width:640px;background:#fff;padding:24px"><tr><td>',
             '<p style="letter-spacing:3px;font-size:12px">BLANCANVAS / USI</p>',
             '<h1 style="font-size:24px">Daily Search Intelligence Report</h1>']
    for heading, lines in sections(report):
        parts.append(f'<h2 style="font-size:17px;border-top:1px solid #ddd;padding-top:14px">{html.escape(heading)}</h2>')
        parts.extend(f'<p style="font-size:14px;line-height:1.5;overflow-wrap:anywhere">{html.escape(str(line))}</p>' for line in lines)
    if link:
        parts.append(f'<p><a href="{html.escape(link, quote=True)}">Private Drive archive</a></p>')
    parts.append('</td></tr></table></td></tr></table></body></html>')
    return "".join(parts)


def daily_sections(report):
    s, a, changes = (report[k] for k in ("seo", "aeo_geo", "changes"))
    monitor = report.get("monitoring") or {}
    intel = visibility.intelligence(report.get("visibility", {}), CONFIG)
    providers = report.get("infrastructure", {}).get("providers", {})
    day = intel.get("periods", {}).get("day", [])
    def metrics(m):
        return (f'{m["clicks"]:g} klik, {m["impressions"]:g} impresi, '
                f'CTR {100*m["ctr"]:.2f}%, posisi {m["position"]:.2f}'
                if m and m.get("ctr") is not None and m.get("position") is not None else "Data belum tersedia")
    health = {"healthy": "Normal", "warning": "Perlu ditinjau", "critical": "Ada masalah", "unknown": "Belum diketahui"}
    descriptions = {
        "website": "Sebagian URL publik tidak dapat diakses.",
        "sitemap": "Sitemap belum dapat dibaca.",
        "google": "Pemeriksaan API Google gagal.",
        "bing": "Pemeriksaan API Bing gagal.",
        "robots": "Pemeriksaan akses crawler perlu ditinjau.",
        "indexing": "Google melaporkan pembatasan indeks baru.",
        "regression": "Jumlah URL terindeks Google turun signifikan.",
        "indexnow": "Pengiriman IndexNow atau verifikasi kepemilikan gagal.",
        "monitor": "Pemantauan berhenti sebelum hasil tersedia.",
    }
    actions = {"website": "Periksa hosting dan URL yang gagal.",
               "sitemap": "Periksa respons sitemap.",
               "google": "Periksa akses Search Console dan log API.",
               "bing": "Periksa akses Bing Webmaster dan log API.",
               "robots": "Periksa robots.txt dan akses crawler.",
               "indexing": "Tinjau pembatasan indeks di Search Console.",
               "regression": "Bandingkan URL yang kehilangan status indeks.",
               "indexnow": "Periksa verifikasi dan respons IndexNow.",
               "monitor": "Tinjau log GitHub Actions."}
    findings = [(descriptions.get(k, "Periksa integrasi " + k.replace("visibility_", "") + ".")
                 + " " + actions.get(k, "Tinjau log pemantauan."))
                for k in report["findings"]]
    sections_ = [
        ("Ringkasan", [f'Kesehatan sistem: {health.get(report["health"], "Belum diketahui")}.',
                       (f'Website: {sum(not r.get("public_error") for r in monitor["urls"].values())}/{len(monitor["urls"])} URL berhasil diperiksa.'
                        if monitor.get("urls") else "Kesehatan website belum diketahui."),
                       f'Google: {s["indexed"]}/{s["total"]} URL terindeks; {s["discovered"]} ditemukan, {s["unknown"]} belum dikenal.',
                       "Keterlambatan pemrosesan indeks tidak otomatis berarti gangguan."]),
        ("Indeks dan penelusuran", [
            f'Google: {s["crawled_not_indexed"]} sudah dirayapi tetapi belum terindeks; {s["indexing_errors"]} kesalahan dilaporkan.',
            f'Bing: {s["bing_crawl"]} bukti crawl, {s["bing_discovery"]} bukti penemuan, {s["bing_unknown"]} belum diketahui. Status indeks Bing belum terverifikasi.',
            (f'Data Google final {intel["latest"]}: {metrics(day[0]["metrics"])}.' if day else "Data performa Google belum tersedia."),
            (f'Periode sebelumnya: {metrics(day[1]["metrics"])}.' if len(day) > 1 else "Perbandingan belum tersedia."),
            "Data performa Bing: " + ("tersedia." if providers.get("bing") == "available" else "belum tersedia atau belum lengkap.")]),
        ("Visibilitas pencarian", [
            *([f'{("Branded" if k == "branded" else "Non-branded")} (28 hari): {metrics(m)}.'
               for k, m in intel.get("branded", {}).items()] if intel.get("status") == "available" else []),
            "Kata kunci teratas yang teramati (28 hari): " + (", ".join(intel.get("top_queries", [])[:5]) or "belum tersedia") + ".",
            "Sebagian kueri dapat dianonimkan oleh Google."]),
        ("AEO dan GEO", [
            "Akses crawler simulasi: " + (", ".join(f'{n}: {"diizinkan" if v.get("robots_allowed") else "dibatasi"} / {v.get("simulated_fetch", "unknown")}'
                for n, v in a["simulated_agents"].items()) or "belum tersedia") + ".",
            "Kutipan AI: belum terverifikasi; akses crawler tidak menjamin kutipan."]),
    ]
    evidence = []
    for url, current in report.get("url_changes", {}).items():
        state = current["google"] or ""
        evidence.append(f'{url}: Google {state or "belum diketahui"}; Bing {current["bing"]}.')
    for kind, label in (("new", "Baru"), ("updated", "Diperbarui"), ("removed_from_sitemap", "Dihapus dari sitemap")):
        evidence.extend(f"{label}: {url}" for url in changes.get(kind, []))
    sections_.append(("Perubahan URL dan masalah", evidence or ["Tidak ada perubahan status URL yang teramati."]))
    sections_.append(("Tindakan", findings or ["Tidak ada tindakan teknis mendesak yang terkonfirmasi. Pantau pemrosesan berikutnya."]))
    checked = monitor.get("checked_at")
    try:
        checked = dt.datetime.fromisoformat(checked).astimezone(WIB).strftime("%Y-%m-%d %H:%M:%S WIB")
    except (TypeError, ValueError):
        checked = "belum tercatat"
    sections_.append(("Pemantauan", [f'Jadwal: 09.00 WIB; watchdog 09.30 WIB. Pemeriksaan mulai: {checked}.',
                                     f'Laporan dibuat: {report["time_wib"]}.']))
    today = dt.date.fromisoformat(report["date"])
    if today.weekday() == CONFIG["weekly_day"]:
        period = intel.get("periods", {}).get("7d", [])
        sections_.append(("Ringkasan mingguan", [f'{p["from"]} s.d. {p["to"]}: {metrics(p["metrics"])}.' for p in period]
                          or ["Data mingguan belum tersedia."]))
    return sections_


def render_daily_html(report, link=None):
    s = report["seo"]
    esc = lambda v: html.escape(str(v), quote=True)
    cards = [("URL publik", s["total"]), ("Google terindeks", s["indexed"]),
             ("Ditemukan", s["discovered"]), ("Belum dikenal", s["unknown"])]
    out = ['<!doctype html><html lang="id"><body style="margin:0;background:#f1f1f1;color:#171717;font-family:Arial,sans-serif">',
           '<table role="presentation" width="100%"><tr><td align="center"><table role="presentation" width="100%" style="max-width:640px;background:#fff"><tr><td style="padding:24px">',
           '<p style="letter-spacing:3px;font-size:12px">BLANCANVAS / USI</p>',
           f'<h1 style="font-size:24px">Laporan Harian Pencarian · {esc(report["date"])}</h1>',
           '<table role="presentation" width="100%" cellspacing="4"><tr>']
    for label, value in cards:
        out.append(f'<td style="background:#eee;padding:10px;text-align:center"><strong style="font-size:20px">{esc(value)}</strong><br><span style="font-size:11px">{esc(label)}</span></td>')
    out.append('</tr></table>')
    for heading, lines in daily_sections(report):
        out.append(f'<h2 style="font-size:17px;border-top:1px solid #ddd;padding-top:14px">{esc(heading)}</h2>')
        out.extend(f'<p style="font-size:14px;line-height:1.5;overflow-wrap:anywhere">{esc(line)}</p>' for line in lines)
    if link:
        out.append(f'<p><a href="{esc(link)}">Arsip Google Drive pribadi</a></p>')
    out.append('</td></tr></table></td></tr></table></body></html>')
    return "".join(out)


def pdf_bytes(report):
    """Small dependency-free paginated PDF using standard Helvetica fonts."""
    pages, ops, y = [], [], 0
    def escape(s):
        return "".join(
            "\\" + chr(b) if b in (40, 41, 92) else chr(b) if 32 <= b < 127 else f"\\{b:03o}"
            for b in str(s).encode("cp1252", "replace")
        )
    def line(s, size=10, bold=False, color="0.12 0.12 0.12"):
        nonlocal y
        ops.append(f"BT /{'F2' if bold else 'F1'} {size} Tf {color} rg 46 {y} Td ({escape(s)}) Tj ET")
        y -= size + 5
    def new_page():
        nonlocal ops, y
        if ops:
            pages.append("\n".join(ops).encode())
        ops = []
        y = 790
        line("BLANCANVAS / USI", 11, True)
        ops.append(f"0.65 G 46 {y} m 549 {y} l S")
        y -= 24
    new_page()
    line(report.get("title", "Monthly Search Intelligence Report"), 19, True)
    for heading, lines in sections(report):
        if y < 105:
            new_page()
        y -= 8
        line(heading, 13, True)
        if heading == "Observed position distribution" and all(re.search(r": (\d+)", str(item)) for item in lines):
            counts_ = [int(re.search(r": (\d+)", str(item)).group(1)) for item in lines]
            scale = max(counts_, default=0) or 1
            for item, count in zip(lines, counts_):
                if y < 65:
                    new_page()
                line(item)
                ops.append(f"0.25 g 46 {y + 2} {max(1, 400 * count / scale):.1f} 3 re f")
                y -= 6
            continue
        for item in lines:
            for part in textwrap.wrap(str(item), width=94, break_long_words=True) or [""]:
                if y < 54:
                    new_page()
                line(part)
    if ops:
        pages.append("\n".join(ops).encode())
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"" ,
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"]
    kids = []
    for content in pages:
        page_id = len(objects) + 1
        kids.append(f"{page_id} 0 R")
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {page_id+1} 0 R >>".encode())
        objects.append(f"<< /Length {len(content)} >>\nstream\n".encode() + content + b"\nendstream")
    objects[1] = f"<< /Type /Pages /Count {len(kids)} /Kids [{' '.join(kids)}] >>".encode()
    out, offsets = bytearray(b"%PDF-1.4\n"), [0]
    for i, obj in enumerate(objects, 1):
        offsets.append(len(out))
        out.extend(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
    start = len(out)
    out.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]:
        out.extend(f"{offset:010d} 00000 n \n".encode())
    out.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode())
    return bytes(out)


def generate(report, directory):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    stem = "BLNC_Daily_Monitoring_" + report["date"]
    files = {"json": json.dumps({k: v for k, v in report.items() if k != "visibility"}, separators=(",", ":"), ensure_ascii=False).encode(),
             "html": render_daily_html(report).encode()}
    for ext, data in files.items():
        path = directory / (stem + "." + ext)
        path.write_bytes(data)
        path.chmod(0o600)
    return files


def drive_quote(s):
    return s.replace("\\", "\\\\").replace("'", "\\'")


class Drive:
    def __init__(self, token):
        self.token = token
    def list(self, query, order=None):
        params = {"q": "trashed = false and " + query, "fields": "nextPageToken,files(id,name,mimeType,parents,webViewLink,appProperties,createdTime)",
                  "pageSize": "100"}
        if order:
            params["orderBy"] = order
        files = []
        while True:
            r = api(DRIVE + "/files?" + urllib.parse.urlencode(params), self.token)
            files.extend(r.get("files", []))
            if not r.get("nextPageToken"):
                return files
            params["pageToken"] = r["nextPageToken"]
    def folder(self, name, parent=None):
        q = f"name = '{drive_quote(name)}' and mimeType = '{FOLDER}'"
        if parent:
            q += f" and '{drive_quote(parent)}' in parents"
        else:
            q += " and 'root' in parents"
        found = self.list(q)
        if len(found) > 1:
            raise ProviderError("ambiguous destination folder")
        if found:
            folder_id = found[0]["id"]
        else:
            metadata = {"name": name, "mimeType": FOLDER}
            if parent:
                metadata["parents"] = [parent]
            folder_id = api(DRIVE + "/files?fields=id", self.token, metadata)["id"]
        self.require_private(folder_id)
        return folder_id
    def require_private(self, file_id):
        result = api(DRIVE + "/files/" + urllib.parse.quote(file_id, safe="") +
                     "/permissions?fields=nextPageToken,permissions(type,role)", self.token)
        permissions = result.get("permissions", [])
        if not permissions or result.get("nextPageToken") or any(
            p.get("type") != "user" or p.get("role") != "owner" for p in permissions):
            raise ProviderError("archive destination is not verified private")
    def verify_file(self, file_id, name, parent, data):
        self.require_private(file_id)
        item = api(DRIVE + "/files/" + urllib.parse.quote(file_id, safe="") +
                   "?fields=id,name,parents,size,md5Checksum", self.token)
        digest = hashlib.md5(data, usedforsecurity=False).hexdigest()
        if item.get("name") != name or parent not in item.get("parents", []) or item.get("md5Checksum") != digest:
            raise ProviderError("archive file verification failed")
    def update_props(self, file_id, props):
        return api(DRIVE + "/files/" + file_id + "?fields=id,appProperties,webViewLink",
                   self.token, {"appProperties": props}, method="PATCH")
    def upload(self, name, mime, data, parent, props, existing=None):
        metadata = {"name": name, "mimeType": mime, "appProperties": props}
        if not existing:
            metadata["parents"] = [parent]
        boundary = "blnc_" + secrets.token_hex(16)
        body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode()
                + json.dumps(metadata).encode()
                + f"\r\n--{boundary}\r\nContent-Type: {mime}\r\n\r\n".encode()
                + data + f"\r\n--{boundary}--\r\n".encode())
        url = UPLOAD + "/files" + ("/" + existing if existing else "") + "?uploadType=multipart&fields=id,name,parents,webViewLink,appProperties"
        return api(url, self.token, body, "multipart/related; boundary=" + boundary, "PATCH" if existing else "POST")
    def destination(self, month):
        root_id = os.environ.get("USI_DRIVE_ROOT_ID", "")
        if root_id:
            root = api(DRIVE + "/files/" + urllib.parse.quote(root_id, safe="") + "?fields=id,name,mimeType", self.token)
            if root.get("mimeType") != FOLDER or root.get("name") != CONFIG["archive"][0]:
                raise ProviderError("configured root folder does not match")
            parent = root["id"]
            self.require_private(parent)
        else:
            parent = self.folder(CONFIG["archive"][0])
        for part in (*CONFIG["archive"][1:], month[:4], month[5:7]):
            parent = self.folder(part, parent)
        return parent

    def find_file(self, name, parent):
        found = self.list(f"name = '{drive_quote(name)}' and '{drive_quote(parent)}' in parents")
        if len(found) > 1:
            raise ProviderError("duplicate archive files require review")
        if found:
            self.require_private(found[0]["id"])
            return found[0]
        return {}

    def read_file(self, file_id):
        url = DRIVE + "/files/" + urllib.parse.quote(file_id, safe="") + "?alt=media"
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + self.token})
        try:
            with urllib.request.build_opener(NoRedirect).open(req, timeout=45) as response:
                return response.read()
        except (OSError, urllib.error.URLError):
            raise ProviderError("archive read failed") from None

    def upsert(self, name, mime, data, parent, props=None, existing=None):
        existing = self.find_file(name, parent) if existing is None else existing
        old = existing.get("appProperties", {})
        digest = hashlib.sha256(data).hexdigest()
        if old.get("contentHash") == digest:
            self.verify_file(existing["id"], name, parent, data)
            return existing
        meta = {**old, **(props or {}), "contentHash": digest}
        result = self.upload(name, mime, data, parent, meta, existing.get("id"))
        self.verify_file(result["id"], name, parent, data)
        return result

    def previous_alerts(self, date):
        rows = self.list("appProperties has { key='blncKind' and value='monthlyData' }", "createdTime desc")
        for row in rows:
            p = row.get("appProperties", {})
            if p.get("lastRun", "") <= date and p.get("activeAlerts") is not None:
                return set(filter(None, p.get("activeAlerts", "").split(",")))
        return set()


def send_mail(token, report, files, link, kind="daily", test=False):
    msg = EmailMessage(policy=policy.SMTP)
    date = dt.date.fromisoformat(report["date"]).strftime("%d %b %Y")
    label = {"alert": "Critical alert", "monthly": "Monthly Search Intelligence", "daily": "Laporan Harian Pencarian"}.get(kind, kind)
    msg["To"] = CONFIG["recipient"]
    msg["From"] = CONFIG["recipient"]
    msg["Subject"] = f"[BLNC USI] {'Test — ' if test else ''}{label} — {date}"
    content = daily_sections(report) if kind == "daily" else sections(report)
    msg.set_content("\n\n".join(h + "\n" + "\n".join(lines) for h, lines in content)
                    + ("\n\nArsip Google Drive: " + link if link else ""))
    msg.add_alternative(render_daily_html(report, link) if kind == "daily" else render_html(report, link), subtype="html")
    if kind == "monthly":
        msg.add_attachment(files["pdf"], maintype="application", subtype="pdf",
                           filename="BLNC_Monthly_Report_" + report["month"] + ".pdf")
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode().rstrip("=")
    result = api(GMAIL, token, {"raw": raw})
    if not result.get("id"):
        raise ProviderError("Gmail did not confirm acceptance")


CSV_FIELDS = ("site", "provider", "date", "dimension", "value", "clicks", "impressions", "position")


def merge_csv(existing, v, month):
    rows = {}
    if existing:
        for row in csv.DictReader(io.StringIO(existing.decode())):
            rows[tuple(row[k] for k in CSV_FIELDS[:5])] = row
    for day, dims in v.get("google", {}).items():
        if not day.startswith(month + "-"):
            continue
        for dim, values in dims.items():
            for value, m in values.items():
                key = (CONFIG["domain"], "google", day, dim, value)
                rows[key] = dict(zip(CSV_FIELDS, (*key, m["c"], m["i"], m["p"])))
    for day, dims in v.get("bing", {}).items():
        if not day.startswith(month + "-"):
            continue
        for dim, values in dims.items():
            for value, m in values.items():
                key = (CONFIG["domain"], "bing", day, dim, value)
                rows[key] = dict(zip(CSV_FIELDS, (*key, m["c"], m["i"], m.get("p", ""))))
    out = io.StringIO(newline="")
    writer = csv.DictWriter(out, fieldnames=CSV_FIELDS, lineterminator="\n")
    writer.writeheader()
    for key in sorted(rows):
        writer.writerow(rows[key])
    return out.getvalue().encode()


def monthly_report(report, v, month):
    end = dt.date.fromisoformat(month + "-01")
    import calendar
    days = [f"{month}-{n:02d}" for n in range(1, calendar.monthrange(end.year, end.month)[1] + 1)]
    period = visibility.period(v, days)
    queries = visibility.entities(v, "query", days)
    runs = [r for day, r in sorted(v.get("runs", {}).items()) if day.startswith(month + "-")]
    changes = {k: sum(len(r.get("monitor", {}).get("changes", {}).get(k, [])) for r in runs)
               for k in ("new", "updated", "removed_from_sitemap")}
    previous_end = end - dt.timedelta(days=1)
    previous_start = previous_end.replace(day=1)
    previous_days = visibility.dates(previous_end, (previous_end - previous_start).days + 1)
    previous_queries = visibility.entities(v, "query", previous_days)
    moves = visibility.movement(queries, previous_queries, CONFIG) if queries and previous_queries else {}
    sections_ = [
        ("Executive summary", [f"Reporting month: {month}", format_metrics(period["metrics"]),
                               f"Finalized days observed: {period['observed_days']}/{period['expected_days']}"]),
        ("Website health and indexing", [
            f"Monitoring runs recorded: {len(runs)}",
            "Recorded Google PASS counts: " + (", ".join(str(r.get("monitor", {}).get("google_pass"))
                 for r in runs if r.get("monitor", {}).get("google_pass") is not None) or "UNAVAILABLE"),
            "Latest indexing evidence: " + str(report["seo"]["indexed"]) + " Google PASS verdicts",
            "Bing crawl evidence does not establish indexing."]),
        ("Observed position distribution", [f"Top {k}: {n} queries" for k, n in visibility.bands(queries).items()] if queries else ["UNAVAILABLE"]),
        ("Top observed queries", [f"{k}: {format_metrics(queries[k])}" for k in
             sorted(queries, key=lambda k: (-queries[k]["clicks"], -queries[k]["impressions"]))[:10]] or ["UNAVAILABLE"]),
        ("Keyword movement", [f"{k.replace('_', ' ')}: " + (", ".join(values[:10]) or "None observed")
             for k, values in moves.items()] or ["UNAVAILABLE"]),
        ("Changes and discovery", [f"{k}: {n}" for k, n in changes.items()]),
        ("AI observations", ["Crawler accessibility is monitored. Retrieval, mentions, citations and referrals remain unverified without independent evidence."]),
        ("Technical issues and next priorities", report["required_actions"] or
            ["Review observed search opportunities and indexing evidence. No urgent action identified."]),
        ("Measurement notes", ["Positions are impression-weighted provider averages. Query data may be anonymized or truncated.",
          "Indexing and health figures reflect the latest available monitoring run, not a historical index snapshot."])]
    return {**report, "month": month, "title": "Monthly Search Intelligence — " + month,
            "custom_sections": sections_}


def archive_month(drive, report, v, month):
    parent = drive.destination(month)
    name = "BLNC_Monitoring_Data_" + month + ".json"
    existing = drive.find_file(name, parent)
    old = json.loads(drive.read_file(existing["id"])) if existing else {}
    runs = {**old.get("runs", {}), **{d: r for d, r in v.get("runs", {}).items() if d.startswith(month + "-")}}
    dataset = {"site": CONFIG["domain"], "month": month, "runs": runs}
    data = json.dumps(dataset, separators=(",", ":"), ensure_ascii=False).encode()
    item = drive.upsert(name, "application/json", data, parent,
                        {"blncKind": "monthlyData"}, existing)
    csvname = "BLNC_Search_Performance_" + month + ".csv"
    csvitem = drive.find_file(csvname, parent)
    prior = drive.read_file(csvitem["id"]) if csvitem else b""
    csvdata = merge_csv(prior, v, month)
    drive.upsert(csvname, "text/csv", csvdata, parent, existing=csvitem)
    return item, parent


def deliver(report, files, test=False):
    token = refresh()
    drive = Drive(token)
    v = report.get("visibility", {})
    month = report["date"][:7]
    try:
        old_alerts = drive.previous_alerts(report["date"])
        item, parent = archive_month(drive, report, v, month)
        # Backfill provider months into consolidated files, preserving earlier data.
        months = sorted({d[:7] for d in v.get("google", {})} | {d[:7] for d in v.get("bing", {})} | {d[:7] for d in v.get("runs", {})})
        for other in months:
            if other != month:
                archive_month(drive, report, v, other)
    except (ProviderError, ValueError):
        if not test and os.environ.get("GH_REPO") and not reporting_issue_open():
            alert = {**report, "findings": {"drive": "Google Drive archive failed"},
                     "required_actions": ["Check Drive authorization and the archive destination."]}
            send_mail(token, alert, files, None, kind="alert")
        raise ProviderError("Drive archive failed; review the workflow and failure issue") from None
    link = "https://drive.google.com/drive/folders/" + parent
    props = dict(item.get("appProperties", {}))
    key = "testDelivery" if test else "dailyDelivery"
    today = report["date"]
    marker = props.get(key, "")
    if marker == today + ":attempted":
        raise ProviderError("prior email acceptance uncertain; review before retry")
    delivery_result = "deduplicated" if marker == today + ":sent" else "accepted"
    if marker != today + ":sent":
        props[key] = today + ":attempted"
        drive.update_props(item["id"], props)
        send_mail(token, report, files, link, test=test)
        props[key] = today + ":sent"
        drive.update_props(item["id"], props)
    if not test:
        active = set(report["findings"])
        new = active - old_alerts
        if new and props.get("alertDelivery") != today + ":sent":
            if props.get("alertDelivery") == today + ":attempted":
                raise ProviderError("prior alert acceptance uncertain; review before retry")
            alert = {**report, "findings": {k: report["findings"][k] for k in sorted(new)},
                     "required_actions": [report["findings"][k] for k in sorted(new)]}
            props["alertDelivery"] = today + ":attempted"
            drive.update_props(item["id"], props)
            send_mail(token, alert, files, link, kind="alert")
            props["alertDelivery"] = today + ":sent"
        props["activeAlerts"] = ",".join(sorted(active))
        props["lastRun"] = today
        drive.update_props(item["id"], props)
        intel = visibility.intelligence(v, CONFIG)
        ready = intel.get("monthly_ready")
        if ready:
            target = ready[:7]
            folder = drive.destination(target)
            filename = "BLNC_Monthly_Report_" + target + ".pdf"
            existing = drive.find_file(filename, folder)
            p = dict(existing.get("appProperties", {}))
            if p.get("monthlyDelivery") == "attempted":
                raise ProviderError("prior monthly email acceptance uncertain; review before retry")
            if p.get("monthlyDelivery") != "sent":
                monthly = monthly_report(report, v, target)
                pdf = pdf_bytes(monthly)
                pdfitem = drive.upsert(filename, "application/pdf", pdf, folder, existing=existing)
                p = dict(pdfitem.get("appProperties", {}))
                p["monthlyDelivery"] = "attempted"
                drive.update_props(pdfitem["id"], p)
                send_mail(token, monthly, {"pdf": pdf}, "https://drive.google.com/drive/folders/" + folder, kind="monthly")
                p["monthlyDelivery"] = "sent"
                drive.update_props(pdfitem["id"], p)
    return {"archive": "verified", "email": delivery_result, "mode": "test" if test else "daily"}


def reporting_issue_open():
    try:
        p = subprocess.run(["gh", "issue", "list", "--state", "open", "--search",
                            '"BLNC reporting delivery failure" in:title', "--json", "title"],
                           capture_output=True, text=True, timeout=30, check=True)
        return any(x["title"] == "BLNC reporting delivery failure" for x in json.loads(p.stdout))
    except (OSError, ValueError, subprocess.SubprocessError):
        # Avoid a duplicate alert when the deduplication store cannot be checked.
        return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", required=True)
    parser.add_argument("--previous")
    parser.add_argument("--output", required=True)
    parser.add_argument("--monitor-status", type=int, default=0)
    parser.add_argument("--deliver", action="store_true")
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--workflow-alert", action="store_true")
    args = parser.parse_args()
    def read_report(path):
        if not path or not Path(path).exists():
            return None
        return json.loads(Path(path).read_text()).get("report")
    monitor, previous = read_report(args.state), read_report(args.previous)
    failure = None
    if not monitor:
        failure = "Monitoring stopped before producing results; check website and sitemap"
    report = build_report(monitor, previous, monitor_status=args.monitor_status,
                          failure=None if args.workflow_alert else failure)
    if args.workflow_alert:
        report.update(health="critical", findings={"workflow": "Cloud monitoring workflow failed"},
                      required_actions=["Review the failed GitHub Actions run."])
        send_mail(refresh(), report, {}, None, kind="alert")
        print("Workflow alert accepted by Gmail.")
        return 0
    if args.state and Path(args.state).exists():
        report["visibility"] = json.loads(Path(args.state).read_text()).get("visibility", {})
    current_run = report.get("visibility", {}).get("runs", {}).get(report["date"], {})
    for provider, status in current_run.get("providers", {}).items():
        if status in ("ERROR HTTP 401", "ERROR HTTP 403"):
            report["findings"]["visibility_" + provider] = provider.capitalize() + " performance API authorization failed"
            report["health"] = "critical"
        elif status.startswith("ERROR") or status in ("UNAVAILABLE", "PARTIAL"):
            report["observations"]["visibility_" + provider] = provider.capitalize() + " performance data unavailable"
            if status != "UNAVAILABLE" and report["health"] == "healthy":
                report["health"] = "warning"
    intel = visibility.intelligence(report.get("visibility", {}), CONFIG)
    if intel.get("sustained_decline"):
        report["observations"]["performance"] = "Sustained decline in finalized impressions; review affected pages"
        if report["health"] == "healthy":
            report["health"] = "warning"
    report["required_actions"] = list(report["findings"].values()) + list(report["observations"].values())
    files = generate(report, args.output)
    if args.deliver:
        try:
            result = deliver(report, files, args.test)
        except ProviderError as e:
            print("Reporting delivery failed: " + str(e))
            return 1
        print("Reporting delivery: " + json.dumps(result))
    else:
        print("Private JSON and HTML generated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
