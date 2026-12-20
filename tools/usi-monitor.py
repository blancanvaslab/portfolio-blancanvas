#!/usr/bin/env python3
"""Local Blancanvas read-only search monitoring. Secrets stay in macOS Keychain."""
import base64
import getpass
import hashlib
import http.server
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import webbrowser
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
STATE = Path(os.environ.get("USI_STATE_PATH", ROOT / ".admin-data" / "usi-monitor.json"))
SERVICE = "id.blancanvas.usi-monitor"
SITE = "https://www.blancanvas.id/"
REDIRECT = "http://127.0.0.1:8765/callback"
GOOGLE_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
TOKENS = {
    "google": "https://oauth2.googleapis.com/token",
    "bing": "https://www.bing.com/webmasters/oauth/token",
}


def key_read(account):
    if os.environ.get("USI_CLOUD") == "1":
        if account == "google":
            values = {k: os.environ.get(v, "") for k, v in (
                ("client_id", "USI_GOOGLE_CLIENT_ID"),
                ("client_secret", "USI_GOOGLE_CLIENT_SECRET"),
                ("refresh_token", "USI_GOOGLE_REFRESH_TOKEN"))}
        elif account == "bing":
            values = {"api_key": os.environ.get("USI_BING_API_KEY", "")}
        else:
            raise RuntimeError("Unknown cloud credential")
        if not all(values.values()):
            raise RuntimeError(f"{account}: cloud credential missing")
        return values
    try:
        p = subprocess.run(
            ["/usr/bin/security", "find-generic-password", "-s", SERVICE, "-a", account, "-w"],
            capture_output=True, text=True, stdin=subprocess.DEVNULL,
            timeout=15, start_new_session=True)
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"{account}: Keychain access timed out") from None
    if p.returncode:
        raise RuntimeError(f"{account}: Keychain entry unavailable")
    try:
        return json.loads(base64.b64decode(p.stdout.strip()))
    except Exception:
        raise RuntimeError(f"{account}: invalid Keychain entry") from None


def key_write(account, value):
    if os.environ.get("USI_CLOUD") == "1":
        raise RuntimeError("Cloud credentials must be updated in GitHub Actions Secrets")
    # Pass the encoded secret over stdin, never through process arguments or logs.
    encoded = base64.b64encode(json.dumps(value).encode()).decode()
    command = f"add-generic-password -U -s {SERVICE} -a {account} -w {encoded}\n"
    p = subprocess.run(["/usr/bin/security", "-i"], input=command,
                       capture_output=True, text=True)
    if p.returncode or key_read(account) != value:
        raise RuntimeError(f"{account}: Keychain write failed")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(url, data=None, headers=None, raw=False):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=35) as response:
            body = response.read(12_000_001)
            if len(body) > 12_000_000:
                raise RuntimeError("response too large")
            return body if raw else json.loads(body)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code}") from None
    except (urllib.error.URLError, TimeoutError, ValueError):
        raise RuntimeError("network or response error") from None


def form(url, fields):
    return request(url, urllib.parse.urlencode(fields).encode(),
                   {"Content-Type": "application/x-www-form-urlencoded"})


def oauth(provider):
    if provider == "google":
        path = input("Path to downloaded Google Desktop OAuth client JSON: ").strip()
        try:
            client = json.loads(Path(path).expanduser().read_text())["installed"]
            client_id, secret = client["client_id"], client["client_secret"]
        except Exception:
            raise RuntimeError("Expected a Google Desktop app OAuth JSON file") from None
    else:
        client_id = getpass.getpass("Bing OAuth client ID (hidden): ").strip()
        secret = getpass.getpass("Bing OAuth client secret (hidden): ").strip()
    if not client_id or not secret:
        raise RuntimeError("Missing client credentials")
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    result = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            parsed = urllib.parse.urlsplit(self.path)
            q = urllib.parse.parse_qs(parsed.query)
            if parsed.path != "/callback" or q.get("state", [""])[0] != state:
                self.send_error(400)
                return
            result["code"] = q.get("code", [""])[0]
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Authorization received. You may close this tab.")

        def log_message(self, *args):
            pass

    if provider == "google":
        endpoint = "https://accounts.google.com/o/oauth2/v2/auth"
        params = dict(client_id=client_id, redirect_uri=REDIRECT, response_type="code",
                      scope=GOOGLE_SCOPE, access_type="offline", prompt="consent",
                      state=state, code_challenge=challenge, code_challenge_method="S256")
    else:
        endpoint = "https://www.bing.com/webmasters/oauth/authorize"
        params = dict(client_id=client_id, redirect_uri=REDIRECT, response_type="code",
                      scope="webmaster.read", state=state)
    with http.server.HTTPServer(("127.0.0.1", 8765), Handler) as server:
        server.timeout = 2
        url = endpoint + "?" + urllib.parse.urlencode(params)
        print("Complete consent in your browser. Waiting up to five minutes.")
        if not webbrowser.open(url):
            raise RuntimeError("Browser could not be opened")
        deadline = time.monotonic() + 300
        while "code" not in result and time.monotonic() < deadline:
            server.handle_request()
    if not result.get("code"):
        raise RuntimeError("Authorization denied or timed out")
    fields = dict(client_id=client_id, client_secret=secret, code=result["code"],
                  redirect_uri=REDIRECT, grant_type="authorization_code")
    if provider == "google":
        fields["code_verifier"] = verifier
    token = form(TOKENS[provider], fields)
    if not token.get("refresh_token"):
        raise RuntimeError("No refresh token returned; check consent settings")
    key_write(provider, dict(client_id=client_id, client_secret=secret,
                             refresh_token=token["refresh_token"]))
    print(f"{provider}: authorization stored in Keychain")


def access(provider):
    saved = key_read(provider)
    if provider == "bing" and saved.get("api_key"):
        return {"api_key": saved["api_key"]}
    token = form(TOKENS[provider], dict(client_id=saved["client_id"],
                 client_secret=saved["client_secret"], refresh_token=saved["refresh_token"],
                 grant_type="refresh_token"))
    if token.get("refresh_token") and token["refresh_token"] != saved["refresh_token"]:
        saved["refresh_token"] = token["refresh_token"]
        key_write(provider, saved)
    if not token.get("access_token"):
        raise RuntimeError("No access token returned")
    return {"Authorization": "Bearer " + token["access_token"]}


def public_url(url):
    p = urllib.parse.urlsplit(url)
    return p.scheme == "https" and p.netloc == "www.blancanvas.id" and not p.query and not p.fragment


def sitemap():
    root = ET.fromstring(request(SITE + "sitemap.xml", raw=True))
    if root.tag.rsplit("}", 1)[-1] != "urlset":
        raise RuntimeError("Expected sitemap urlset")
    urls = [e.text.strip() for e in root.iter()
            if e.tag.rsplit("}", 1)[-1] == "loc" and e.text]
    if not urls or len(urls) != len(set(urls)) or not all(map(public_url, urls)):
        raise RuntimeError("Invalid or empty sitemap")
    return urls


def removed_status(url):
    # A sitemap removal alone does not establish that a page was deleted.
    try:
        request(url, raw=True)
        return "HTTP 200 or other successful response"
    except RuntimeError as e:
        return str(e)


def bing_date(value):
    # Bing serializes an unset DateTime as year 1. It is not a crawl.
    if not isinstance(value, str):
        return None
    match = re.fullmatch(r"/Date\((-?\d+)(?:[+-]\d{4})?\)/", value)
    if not match or int(match.group(1)) <= 0:
        return None
    return int(match.group(1))


def bing_evidence(record):
    if not isinstance(record, dict) or not record.get("Url"):
        raise RuntimeError("Bing returned no URL record")
    status = record.get("HttpStatus")
    status = status if type(status) is int and 100 <= status <= 599 else None
    discovered = bing_date(record.get("DiscoveryDate"))
    crawled = bing_date(record.get("LastCrawledDate"))
    evidence = ("crawl_observed" if crawled else
                "discovery_observed" if discovered else "unknown")
    return {"is_page": record.get("IsPage"), "http_status": status,
            "discovery_ms": discovered, "last_crawl_ms": crawled,
            "evidence": evidence, "index_verdict": "unknown"}


class PageFingerprint(HTMLParser):
    """Capture server-rendered page metadata and catalog content."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.depth = 0
        self.title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.title = True
        if tag == "meta" and a.get("name") == "description":
            self.parts.append(("description", a.get("content")))
        if tag == "link" and a.get("rel") == "canonical":
            self.parts.append(("canonical", a.get("href")))
        if self.depth or (tag == "div" and a.get("id") == "catalog"):
            if tag not in ("area", "base", "br", "col", "embed", "hr", "img", "input",
                           "link", "meta", "param", "source", "track", "wbr"):
                self.depth += 1
            self.parts.append((tag, sorted(attrs)))

    def handle_startendtag(self, tag, attrs):
        if self.depth:
            self.parts.append((tag, sorted(attrs)))

    def handle_endtag(self, tag):
        if tag == "title":
            self.title = False
        if self.depth and tag not in ("area", "base", "br", "col", "embed", "hr", "img",
                                      "input", "link", "meta", "param", "source", "track", "wbr"):
            self.parts.append(("/" + tag,))
            self.depth -= 1

    def handle_data(self, data):
        if (self.depth or self.title) and data.strip():
            self.parts.append(("text", data.strip()))


def fingerprint(body, url):
    if url == SITE:
        return hashlib.sha256(body).hexdigest()
    parser = PageFingerprint()
    parser.feed(body.decode("utf-8", errors="replace"))
    if not parser.parts:
        raise RuntimeError("No page metadata found")
    return hashlib.sha256(json.dumps(parser.parts, ensure_ascii=False).encode()).hexdigest()


def bing_lookup(url, credentials):
    params = {"siteUrl": SITE, "url": url}
    headers = credentials
    if "api_key" in credentials:
        params["apikey"] = credentials["api_key"]
        headers = {}
    endpoint = ("https://ssl.bing.com/webmaster/api.svc/json/GetUrlInfo?"
                + urllib.parse.urlencode(params))
    for attempt in range(2):
        try:
            result = request(endpoint, headers=headers)
            return bing_evidence(result.get("d")), attempt > 0
        except RuntimeError as e:
            if str(e) != "HTTP 400" or attempt:
                raise
            time.sleep(1)


def detect_changes(old, current, urls, probe):
    return {
        "baseline": not bool(old),
        "new": sorted(set(current) - set(old)) if old else [],
        "updated": sorted(u for u in current if u in old and current[u] != old[u]),
        "removed_from_sitemap": {
            u: probe(u) for u in sorted(set(old) - set(urls))
        } if old else {},
    }


def indexnow_notify(changes):
    candidates = set(changes["new"] + changes["updated"])
    # A removed sitemap entry may still be public. Notify only confirmed removals.
    candidates.update(u for u, status in changes["removed_from_sitemap"].items()
                      if status in ("HTTP 404", "HTTP 410", "HTTP 301", "HTTP 308"))
    key = os.environ.get("USI_INDEXNOW_KEY", "").strip()
    if not re.fullmatch(r"[a-fA-F0-9]{32}", key):
        raise RuntimeError("IndexNow key missing or invalid")
    # The verification file is public by protocol. Never include the key in logs.
    if request(SITE + key + ".txt", raw=True).decode().strip() != key:
        raise RuntimeError("IndexNow ownership file mismatch")
    if not candidates:
        return "ownership verified; no changes to notify"
    payload = json.dumps({"host": "www.blancanvas.id", "key": key,
                          "urlList": sorted(candidates)}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=payload,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=35) as response:
            if response.status not in (200, 202):
                raise RuntimeError(f"IndexNow HTTP {response.status}")
            return f"HTTP {response.status}; {len(candidates)} URLs notified"
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"IndexNow HTTP {e.code}") from None
    except (urllib.error.URLError, TimeoutError):
        raise RuntimeError("IndexNow network error") from None


def crawler_checks():
    agents = ("Googlebot", "bingbot", "OAI-SearchBot", "ChatGPT-User",
              "PerplexityBot", "Claude-SearchBot")
    try:
        robots = request(SITE + "robots.txt", raw=True).decode("utf-8", errors="replace")
    except RuntimeError as e:
        return {"robots_error": str(e), "citation_status": "unverified"}
    parser = urllib.robotparser.RobotFileParser()
    parser.parse(robots.splitlines())
    results = {}
    for agent in agents:
        allowed = parser.can_fetch(agent, SITE)
        try:
            request(SITE, headers={"User-Agent": agent}, raw=True)
            fetch = "HTTP 200"
        except RuntimeError as e:
            fetch = str(e)
        results[agent] = {"robots_allowed": allowed, "simulated_fetch": fetch}
    return {"simulated_agents": results, "citation_status": "unverified"}


def monitor():
    urls = sitemap()
    report = {"checked_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "sitemap_count": len(urls),
              "providers": {}, "urls": {}, "changes": {}}
    report["crawler_checks"] = crawler_checks()
    auth = {}
    for provider in TOKENS:
        try:
            auth[provider] = access(provider)
            report["providers"][provider] = ("API key loaded" if "api_key" in auth[provider]
                                               else "token refresh succeeded")
        except RuntimeError as e:
            report["providers"][provider] = str(e)
    previous = {}
    if STATE.exists():
        try:
            previous = json.loads(STATE.read_text())
        except (ValueError, OSError):
            raise RuntimeError("Cannot read prior monitor state") from None
    hashes = {}
    for url in urls:
        entry = {}
        try:
            hashes[url] = fingerprint(request(url, raw=True), url)
        except RuntimeError as e:
            entry["public_error"] = str(e)
        if "google" in auth:
            try:
                r = request("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                            json.dumps({"inspectionUrl": url, "siteUrl": SITE}).encode(),
                            {**auth["google"], "Content-Type": "application/json"})
                s = r.get("inspectionResult", {}).get("indexStatusResult", {})
                entry["google"] = {k: s.get(k) for k in
                    ("verdict", "coverageState", "robotsTxtState", "indexingState", "lastCrawlTime")}
            except RuntimeError as e:
                entry["google_error"] = str(e)
        if "bing" in auth:
            try:
                entry["bing"], recovered = bing_lookup(url, auth["bing"])
                if recovered:
                    entry["bing_retry_recovered"] = True
            except RuntimeError as e:
                entry["bing_error"] = str(e)
        report["urls"][url] = entry
    old = previous.get("hashes", {})
    if previous.get("fingerprint_version") != 2:
        # Preserve URL membership during migration without reporting every page updated.
        old = {u: hashes.get(u, h) for u, h in old.items()}
    report["changes"] = detect_changes(old, hashes, urls, removed_status)
    api_failed = len(auth) != 2 or any(
        any(k.endswith("_error") for k in e) for e in report["urls"].values())
    if os.environ.get("USI_INDEXNOW") == "1" and not api_failed:
        try:
            report["indexnow"] = indexnow_notify(report["changes"])
        except RuntimeError as e:
            report["indexnow"] = str(e)
            api_failed = True
    # Preserve last known hashes for transient public fetch failures.
    for url in urls:
        if url not in hashes and url in old:
            hashes[url] = old[url]
    STATE.parent.mkdir(exist_ok=True)
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps({"fingerprint_version": 2, "hashes": hashes,
                               "report": report}, indent=2))
    os.replace(tmp, STATE)
    print(json.dumps(report, indent=2))
    return int(api_failed)


def main():
    action = sys.argv[1] if len(sys.argv) > 1 else "check"
    if action == "setup-bing-key":
        key = getpass.getpass("Bing Webmaster API key (hidden): ").strip()
        if not key:
            raise RuntimeError("Missing Bing API key")
        key_write("bing", {"api_key": key})
        print("bing: API key stored in Keychain")
        return 0
    if action in ("setup-google", "setup-bing"):
        oauth(action.split("-")[1])
        return 0
    if action == "check":
        return monitor()
    raise RuntimeError("Usage: python3 tools/usi-monitor.py [setup-google|setup-bing|setup-bing-key|check]")


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (RuntimeError, OSError, ET.ParseError) as e:
        print("USI monitor:", str(e), file=sys.stderr)
        sys.exit(1)
