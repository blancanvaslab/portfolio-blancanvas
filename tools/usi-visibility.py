#!/usr/bin/env python3
"""Incremental, provider-dated search analytics. Missing rows remain unknown."""
import argparse
import datetime as dt
import importlib.util
import json
import os
import re
from pathlib import Path
import urllib.parse
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG = ROOT / "config/usi-clients/blancanvas.json"
PACIFIC = ZoneInfo("America/Los_Angeles")
DIMS = ("date", "query", "page", "device", "country")


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


usi = load_module("usi", ROOT / "tools/usi-monitor.py")


def dates(end, length):
    return [(end - dt.timedelta(days=i)).isoformat() for i in range(length - 1, -1, -1)]


def metrics(rows):
    if not rows:
        return None
    clicks = sum(r["c"] for r in rows)
    impressions = sum(r["i"] for r in rows)
    return {"clicks": clicks, "impressions": impressions,
            "ctr": clicks / impressions if impressions else None,
            "position": sum(r["p"] * r["i"] for r in rows) / impressions if impressions else None}


def fetch_google(config, auth, start, end):
    endpoint = ("https://www.googleapis.com/webmasters/v3/sites/" +
                urllib.parse.quote(config["google_property"], safe="") + "/searchAnalytics/query")
    result, truncated, errors = {}, [], []
    # Short windows reduce top-row truncation during the initial baseline.
    cursor = start
    while cursor <= end:
        stop = min(end, cursor + dt.timedelta(days=27))
        for dim in DIMS:
            offset = 0
            while True:
                dimensions = ["date"] if dim == "date" else ["date", dim]
                body = {"startDate": cursor.isoformat(), "endDate": stop.isoformat(),
                        "dimensions": dimensions, "dataState": "final",
                        "rowLimit": 25000, "startRow": offset}
                try:
                    response = usi.request(endpoint, json.dumps(body).encode(),
                                           {**auth, "Content-Type": "application/json"})
                except RuntimeError as exc:
                    if str(exc) in ("HTTP 401", "HTTP 403"):
                        raise
                    errors.append(f"{dim}: {exc}")
                    break
                rows = response.get("rows", [])
                for row in rows:
                    keys = row.get("keys", [])
                    if len(keys) != len(dimensions):
                        continue
                    day = keys[0]
                    if not cursor.isoformat() <= day <= stop.isoformat():
                        continue
                    item = {"c": row["clicks"], "i": row["impressions"], "p": row["position"]}
                    result.setdefault(day, {}).setdefault(dim, {})[keys[-1] if dim != "date" else "total"] = item
                if len(rows) < 25000:
                    break
                offset += 25000
                if offset >= 50000:
                    truncated.append(f"{dim}:{cursor}:{stop}")
                    break
        cursor = stop + dt.timedelta(days=1)
    return result, truncated, errors


def bing_date(value):
    if not isinstance(value, str):
        return None
    m = re.fullmatch(r"/Date\((-?\d+)([+-]\d{4})?\)/", value)
    if m:
        offset = m.group(2) or "+0000"
        sign = 1 if offset[0] == "+" else -1
        zone = dt.timezone(sign * dt.timedelta(hours=int(offset[1:3]), minutes=int(offset[3:5])))
        try:
            return dt.datetime.fromtimestamp(int(m.group(1)) / 1000, zone).date().isoformat()
        except (ValueError, OverflowError, OSError):
            return None
    try:
        return dt.datetime.fromisoformat(value.replace("Z", "+00:00")).date().isoformat()
    except ValueError:
        return None


def fetch_bing(config, api_key):
    result, errors = {}, []
    for operation, dimension in (("GetRankAndTrafficStats", "total"), ("GetQueryStats", "query"),
                                 ("GetPageStats", "page")):
        endpoint = ("https://ssl.bing.com/webmaster/api.svc/json/" + operation + "?" +
                    urllib.parse.urlencode({"siteUrl": config["bing_property"], "apikey": api_key}))
        try:
            rows = usi.request(endpoint, headers={"Content-Type": "application/json; charset=utf-8"}).get("d") or []
        except RuntimeError as exc:
            if str(exc) in ("HTTP 401", "HTTP 403"):
                raise
            errors.append(f"{operation}: {exc}")
            continue
        for row in rows:
            day = bing_date(row.get("Date"))
            key = "total" if dimension == "total" else row.get("Query")
            if not day or not key or not isinstance(row.get("Clicks"), (int, float)) or not isinstance(row.get("Impressions"), (int, float)):
                continue
            value = {"c": row["Clicks"], "i": row["Impressions"]}
            if isinstance(row.get("AvgImpressionPosition"), (int, float)) and row["AvgImpressionPosition"] > 0:
                value["p"] = row["AvgImpressionPosition"]
            result.setdefault(day, {}).setdefault(dimension, {})[key] = value
    return result, errors


def collect(config, state, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    local = now.astimezone(ZoneInfo(config["timezone"])).date()
    v = state.setdefault("visibility", {"google": {}, "runs": {}})
    v.setdefault("google", {})
    v.setdefault("runs", {})
    run = {"providers": {}, "truncated": []}
    end = now.astimezone(PACIFIC).date()
    start = end - dt.timedelta(days=(config["refresh_days"] if v["google"] else config["backfill_days"]) - 1)
    try:
        auth = usi.access("google")
        data, truncated, errors = fetch_google(config, auth, start, end)
        # Replace only dates/dimensions actually returned. No empty response becomes a zero.
        for day, dims in data.items():
            v["google"].setdefault(day, {}).update(dims)
        run["providers"]["google"] = "PARTIAL" if errors else "available" if data else "UNAVAILABLE"
        run["truncated"] = truncated
        run["google_errors"] = errors
    except RuntimeError as exc:
        run["providers"]["google"] = "ERROR " + str(exc)
    try:
        bing = usi.access("bing")["api_key"]
        data, errors = fetch_bing(config, bing)
        history = v.setdefault("bing", {})
        for day, dims in data.items():
            history.setdefault(day, {}).update(dims)
        run["providers"]["bing"] = "PARTIAL" if errors else "available" if data else "UNAVAILABLE"
        run["bing_errors"] = errors
    except RuntimeError as exc:
        run["providers"]["bing"] = "ERROR " + str(exc)
    monitor = state.get("report", {})
    google_states = [(r.get("google") or {}).get("verdict") for r in monitor.get("urls", {}).values()]
    run["monitor"] = {"urls": monitor.get("sitemap_count"),
                      "url_evidence": {url: {
                          "google": (row.get("google") or {}).get("coverageState"),
                          "bing": (row.get("bing") or {}).get("evidence", "unknown")
                      } for url, row in monitor.get("urls", {}).items()},
                      "google_pass": sum(x == "PASS" for x in google_states) if any(google_states) else None,
                      "google_unknown": sum(not x for x in google_states) if google_states else None,
                      "changes": monitor.get("changes", {}),
                      "providers": monitor.get("providers", {}),
                      "indexnow": monitor.get("indexnow", "unavailable"),
                      "citations": monitor.get("crawler_checks", {}).get("citation_status", "unverified")}
    v["runs"][local.isoformat()] = run
    return v


def period(v, days):
    observed, rows = [], []
    for day in days:
        total = v.get("google", {}).get(day, {}).get("date", {}).get("total")
        if total is not None:
            observed.append(day)
            rows.append(total)
    return {"metrics": metrics(rows), "observed_days": len(observed), "expected_days": len(days),
            "from": days[0] if days else None, "to": days[-1] if days else None}


def entities(v, dim, days):
    result = {}
    for day in days:
        for key, row in v.get("google", {}).get(day, {}).get(dim, {}).items():
            result.setdefault(key, []).append(row)
    return {k: metrics(rows) for k, rows in result.items()}


def bands(items):
    # Cumulative observed average positions, never live ranking promises.
    return {str(n): sum(m["position"] is not None and m["position"] <= n for m in items.values())
            for n in (1, 3, 10, 20, 50, 100)}


def discover_groups(config):
    groups = dict(config["keyword_groups"])
    for source in config.get("content_sources", []):
        path = (ROOT / source["path"]).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file():
            continue
        for match in re.finditer(source["pattern"], path.read_text(), re.IGNORECASE):
            term = match.group(1).strip()
            if term and term.casefold() not in {k.casefold() for k in groups}:
                groups[term] = [term]
    return groups


def keyword_kind(key, config):
    lower = key.casefold()
    groups = config.get("_groups", config["keyword_groups"])
    return ("branded" if any(p.casefold() in lower for p in config["brand_patterns"]) else "non-branded",
            [name for name, patterns in groups.items()
             if any(p.casefold() in lower for p in patterns)])


def movement(current, previous, config):
    threshold = config["thresholds"]
    out = {"newly_observed": [], "no_longer_observed": [], "improving": [], "declining": [],
           "impression_growth": [], "low_ctr": []}
    for key in sorted(current.keys() | previous.keys()):
        a, b = current.get(key), previous.get(key)
        if a is None:
            out["no_longer_observed"].append(key)
            continue
        if a["impressions"] >= threshold["minimum_impressions"] and a["ctr"] is not None and a["ctr"] < threshold["low_ctr"]:
            out["low_ctr"].append(key)
        if b is None:
            out["newly_observed"].append(key)
            continue
        if min(a["impressions"], b["impressions"]) < threshold["minimum_impressions"]:
            continue
        if a["position"] is None or b["position"] is None:
            continue
        delta = b["position"] - a["position"]
        if delta >= threshold["position_change"]:
            out["improving"].append(key)
        elif delta <= -threshold["position_change"]:
            out["declining"].append(key)
        if b["impressions"] and a["impressions"] / b["impressions"] - 1 >= threshold["impression_growth"]:
            out["impression_growth"].append(key)
    return out


def intelligence(v, config, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    config = {**config, "_groups": discover_groups(config)}
    available = sorted(day for day, dims in v.get("google", {}).items() if dims.get("date", {}).get("total"))
    if not available:
        return {"status": "UNAVAILABLE", "periods": {}, "monthly_ready": None}
    end = dt.date.fromisoformat(available[-1])
    periods = {}
    for label, length in (("day", 1), ("7d", 7), ("28d", 28)):
        periods[label] = [period(v, dates(end, length)),
                          period(v, dates(end - dt.timedelta(days=length), length))]
    local = now.astimezone(ZoneInfo(config["timezone"])).date()
    this_month = local.replace(day=1)
    last_end = this_month - dt.timedelta(days=1)
    last_start = last_end.replace(day=1)
    prev_end = last_start - dt.timedelta(days=1)
    prev_start = prev_end.replace(day=1)
    month_days = lambda start, stop: dates(stop, (stop - start).days + 1)
    periods["month"] = [period(v, month_days(last_start, last_end)), period(v, month_days(prev_start, prev_end))]
    current_days = dates(end, 28)
    previous_days = dates(end - dt.timedelta(days=28), 28)
    q, prev = entities(v, "query", current_days), entities(v, "query", previous_days)
    page, prev_page = entities(v, "page", current_days), entities(v, "page", previous_days)
    # Comparisons require complete total-day coverage in both windows. Query
    # subsets can still be anonymized or truncated by the provider.
    complete = all(periods["28d"][i]["observed_days"] == 28 for i in (0, 1))
    moves = movement(q, prev, config) if complete and q and prev else {}
    pages = movement(page, prev_page, config) if complete and page and prev_page else {}
    branded = {}
    for kind in ("branded", "non-branded"):
        branded[kind] = metrics([{"c": m["clicks"], "i": m["impressions"], "p": m["position"] or 0}
                                 for k, m in q.items() if keyword_kind(k, config)[0] == kind])
    groups = {name: [k for k in q if name in keyword_kind(k, config)[1]] for name in config["_groups"]}
    a, b = periods["28d"]
    decline = False
    if (a["observed_days"] == a["expected_days"] and b["observed_days"] == b["expected_days"]
            and a["metrics"] and b["metrics"]):
        x, y = a["metrics"]["impressions"], b["metrics"]["impressions"]
        decline = min(x, y) >= config["thresholds"]["minimum_impressions"] and x < y * (1 - config["thresholds"]["sustained_decline"])
    age = (local - last_end).days
    month = periods["month"][0]
    ready = (last_end.isoformat() if age >= config["monthly_min_age_days"] and month["metrics"]
             and month["observed_days"] == month["expected_days"] else None)
    return {"status": "available", "latest": available[-1], "periods": periods, "monthly_ready": ready,
            "sustained_decline": decline, "bands": bands(q), "keywords": moves, "pages": pages, "branded": branded, "groups": groups,
            "top_queries": sorted(q, key=lambda k: (-q[k]["clicks"], -q[k]["impressions"]))[:10],
            "devices": entities(v, "device", current_days), "countries": entities(v, "country", current_days)}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--state", required=True)
    p.add_argument("--config", default=str(DEFAULT_CONFIG))
    p.add_argument("--previous")
    a = p.parse_args()
    path = Path(a.state)
    state = json.loads(path.read_text())
    if a.previous and Path(a.previous).exists():
        prior = json.loads(Path(a.previous).read_text())
        if "visibility" in prior:
            state["visibility"] = prior["visibility"]
    config = json.loads(Path(a.config).read_text())
    collect(config, state)
    tmp = path.with_suffix(".visibility.tmp")
    tmp.write_text(json.dumps(state, separators=(",", ":"), ensure_ascii=False))
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)
    visibility = state["visibility"]
    latest = visibility["runs"][max(visibility["runs"])]
    print("Search visibility providers: " + json.dumps(latest["providers"], sort_keys=True))
    print("Finalized Google days: " + str(sum("total" in d.get("date", {}) for d in visibility["google"].values())))
    print("Bing dated observations: " + str(len(visibility.get("bing", {}))))


if __name__ == "__main__":
    main()
