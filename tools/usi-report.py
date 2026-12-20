#!/usr/bin/env python3
"""Private USI reports and Google Workspace delivery. No credentials are written to disk."""
import argparse
import base64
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
    return {"domain": DOMAIN, "date": now.strftime("%Y-%m-%d"),
            "time_wib": now.strftime("%Y-%m-%d %H:%M:%S WIB"),
            "health": "critical" if issues else "warning" if observations else "healthy" if monitor_status == 0 else "unknown",
            "findings": issues, "observations": observations, "required_actions": list(issues.values()),
            "seo": {**current, "coverage_change_pp": delta, "previous": prior},
            "aeo_geo": {"simulated_agents": agents, "robots_error": crawlers.get("robots_error"),
                        "citations": crawlers.get("citation_status", "unverified")},
            "changes": changes, "indexnow": indexnow,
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


def sections(report):
    s, a, c, infra = (report[k] for k in ("seo", "aeo_geo", "changes", "infrastructure"))
    def show(v):
        return "unknown" if v is None else str(v)
    return [
        ("Executive summary", [f"Domain: {report['domain']}", f"Time: {report['time_wib']}",
          f"System health: {report['health']}", *report["findings"].values(),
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
        ("Required actions", report["required_actions"] or ["No action identified."])
    ]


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


def pdf_bytes(report):
    """Small dependency-free paginated PDF using standard Helvetica fonts."""
    pages, ops, y = [], [], 0
    def escape(s):
        return str(s).encode("ascii", "replace").decode().replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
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
    line("Daily Search Intelligence Report", 19, True)
    for heading, lines in sections(report):
        if y < 105:
            new_page()
        y -= 8
        line(heading, 13, True)
        for item in lines:
            for part in textwrap.wrap(str(item), width=94, break_long_words=True) or [""]:
                if y < 54:
                    new_page()
                line(part)
    if ops:
        pages.append("\n".join(ops).encode())
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"" ,
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"]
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
    files = {"pdf": pdf_bytes(report), "json": json.dumps(report, indent=2, ensure_ascii=False).encode(),
             "html": render_html(report).encode()}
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
    def archive(self, report, files, test=False):
        date = report["date"]
        root_id = os.environ.get("USI_DRIVE_ROOT_ID", "")
        if root_id:
            root = api(DRIVE + "/files/" + urllib.parse.quote(root_id, safe="") + "?fields=id,name,mimeType", self.token)
            if root.get("mimeType") != FOLDER or root.get("name") != "BLNC Monitoring Reports":
                raise ProviderError("configured root folder does not match")
            parent = root["id"]
            self.require_private(parent)
        else:
            parent = self.folder("BLNC Monitoring Reports")
        for part in ("Blancanvas.id", date[:4], date[5:7]):
            parent = self.folder(part, parent)
        stem = "BLNC_Daily_Monitoring_" + date
        existing = {}
        for ext in ("pdf", "json"):
            found = self.list(f"name = '{stem}.{ext}' and '{parent}' in parents")
            if len(found) > 1:
                raise ProviderError("duplicate archive files require review")
            existing[ext] = found[0] if found else {}
        props = existing["json"].get("appProperties", {})
        if props.get("dailyDelivery") in ("attempted", "sent"):
            self.require_private(existing["json"]["id"])
            return existing["json"], props, parent
        for item in existing.values():
            if item:
                self.require_private(item["id"])
        common = {"blncDate": date, "blncKind": "test" if test else "daily"}
        pdf = self.upload(stem + ".pdf", "application/pdf", files["pdf"], parent, common, existing["pdf"].get("id"))
        self.verify_file(pdf["id"], stem + ".pdf", parent, files["pdf"])
        props = {**props, **common, "pdfId": pdf["id"]}
        js = self.upload(stem + ".json", "application/json", files["json"], parent, props, existing["json"].get("id"))
        self.verify_file(js["id"], stem + ".json", parent, files["json"])
        return js, props, parent
    def previous_alerts(self, date):
        rows = self.list("appProperties has { key='blncKind' and value='daily' }", "createdTime desc")
        for row in rows:
            p = row.get("appProperties", {})
            if row.get("mimeType") == "application/json" and p.get("blncDate", "") < date:
                return set(filter(None, p.get("activeAlerts", "").split(",")))
        return set()


def send_mail(token, report, files, link, kind="daily", test=False):
    msg = EmailMessage(policy=policy.SMTP)
    date = dt.date.fromisoformat(report["date"]).strftime("%d %b %Y")
    label = "Critical alert" if kind == "alert" else "Daily Search Intelligence Report"
    msg["To"] = RECIPIENT
    msg["From"] = RECIPIENT
    msg["Subject"] = f"[BLNC USI] {'Test — ' if test else ''}{label} — {date}"
    msg.set_content("\n\n".join(h + "\n" + "\n".join(lines) for h, lines in sections(report))
                    + ("\n\nPrivate Drive archive: " + link if link else ""))
    msg.add_alternative(render_html(report, link), subtype="html")
    if kind == "daily":
        msg.add_attachment(files["pdf"], maintype="application", subtype="pdf",
                           filename="BLNC_Daily_Monitoring_" + report["date"] + ".pdf")
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode().rstrip("=")
    result = api(GMAIL, token, {"raw": raw})
    if not result.get("id"):
        raise ProviderError("Gmail did not confirm acceptance")


def deliver(report, files, test=False):
    token = refresh()
    drive = Drive(token)
    try:
        old_alerts = drive.previous_alerts(report["date"])
        js, props, _ = drive.archive(report, files, test)
    except ProviderError:
        # The existing GitHub failure issue provides a durable deduplication
        # marker when Drive itself cannot store one. Never repeat a test alert.
        if not test and os.environ.get("GH_REPO") and not reporting_issue_open():
            alert = {**report, "findings": {"drive": "Google Drive archive failed"},
                     "required_actions": ["Check Drive authorization and the archive destination."]}
            send_mail(token, alert, files, None, kind="alert")
        raise ProviderError("Drive archive failed; review the workflow and failure issue") from None
    file_id = js["id"]
    link = "https://drive.google.com/file/d/" + props["pdfId"] + "/view" if props.get("pdfId") else None
    key = "testDelivery" if test else "dailyDelivery"
    if props.get(key) == "attempted":
        raise ProviderError("prior email acceptance uncertain; review before retry")
    if props.get(key) != "sent":
        props[key] = "attempted"
        drive.update_props(file_id, props)
        send_mail(token, report, files, link, test=test)
        props[key] = "sent"
        drive.update_props(file_id, props)
    active = set(report["findings"])
    if not test:
        new = active - old_alerts
        if new and props.get("alertDelivery") != "sent":
            if props.get("alertDelivery") == "attempted":
                raise ProviderError("prior alert acceptance uncertain; review before retry")
            alert_report = {**report, "findings": {k: report["findings"][k] for k in sorted(new)},
                            "required_actions": [report["findings"][k] for k in sorted(new)]}
            props["alertDelivery"] = "attempted"
            drive.update_props(file_id, props)
            send_mail(token, alert_report, files, link, kind="alert")
            props["alertDelivery"] = "sent"
        props["activeAlerts"] = ",".join(sorted(active))
        drive.update_props(file_id, props)
    return {"archive": "verified", "email": "accepted", "mode": "test" if test else "daily"}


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
    files = generate(report, args.output)
    if args.deliver:
        try:
            result = deliver(report, files, args.test)
        except ProviderError as e:
            print("Reporting delivery failed: " + str(e))
            return 1
        print("Reporting delivery: " + json.dumps(result))
    else:
        print("Private PDF, JSON and HTML generated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
