#!/usr/bin/env python3
"""Local one-time reporting consent and secure GitHub secret transfer."""
import base64
import hashlib
import http.server
import importlib.util
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
import urllib.parse

spec = importlib.util.spec_from_file_location("usi", Path(__file__).with_name("usi-monitor.py"))
usi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(usi)
SCOPES = {"https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/drive.file"}
REDIRECT = "http://127.0.0.1:8765/callback"
REPO = "blancanvaslab/portfolio-blancanvas"


def authorize(path):
    client = json.loads(Path(path).expanduser().read_text())["installed"]
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    params = dict(client_id=client["client_id"], redirect_uri=REDIRECT, response_type="code",
                  scope=" ".join(sorted(SCOPES)), access_type="offline", prompt="consent",
                  state=state, code_challenge=challenge, code_challenge_method="S256")
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(params)
    result = {"done": False, "success": False}
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass
        def do_GET(self):
            p = urllib.parse.urlsplit(self.path)
            if p.path == "/start":
                self.send_response(302)
                self.send_header("Location", url)
                self.end_headers()
                return
            q = urllib.parse.parse_qs(p.query)
            if p.path != "/callback" or not secrets.compare_digest(q.get("state", [""])[0], state):
                self.send_error(400)
                return
            try:
                token = usi.form(usi.TOKENS["google"], dict(client_id=client["client_id"],
                    client_secret=client["client_secret"], code=q["code"][0], redirect_uri=REDIRECT,
                    grant_type="authorization_code", code_verifier=verifier))
                if set(token.get("scope", "").split()) != SCOPES or not token.get("refresh_token"):
                    raise RuntimeError("Unexpected scope or missing refresh token")
                usi.key_write("reporting", dict(client_id=client["client_id"],
                    client_secret=client["client_secret"], refresh_token=token["refresh_token"]))
                result["success"] = True
            except (KeyError, RuntimeError, OSError):
                pass
            result["done"] = True
            self.send_response(200 if result["success"] else 400)
            self.end_headers()
            self.wfile.write(b"Reporting authorization stored securely." if result["success"] else b"Authorization failed. Return to Codex.")
    with http.server.HTTPServer(("127.0.0.1", 8765), Handler) as server:
        server.timeout = 2
        print("Consent listener ready at http://127.0.0.1:8765/start", flush=True)
        deadline = time.monotonic() + 1800
        while not result["done"] and time.monotonic() < deadline:
            server.handle_request()
    print("Consent stored in Keychain." if result["success"] else "Consent failed or expired.")
    return 0 if result["success"] else 1


def sync():
    saved = usi.key_read("reporting")
    for name, field in [("USI_REPORT_CLIENT_ID", "client_id"), ("USI_REPORT_CLIENT_SECRET", "client_secret"),
                        ("USI_REPORT_REFRESH_TOKEN", "refresh_token")]:
        p = subprocess.run(["gh", "secret", "set", name, "--repo", REPO], input=saved[field],
                           text=True, capture_output=True)
        if p.returncode:
            raise RuntimeError("GitHub secret update failed")
        print(name + " updated")
    return 0


def wait_download():
    # Wait for the newly downloaded reporting client without printing its contents.
    downloads = Path.home() / "Downloads"
    def files():
        return {p: p.stat().st_mtime_ns for p in downloads.glob("client_secret*.json") if p.is_file()}
    before = files()
    print("Waiting for the new reporting client JSON in Downloads.", flush=True)
    deadline = time.monotonic() + 1800
    while time.monotonic() < deadline:
        for path, mtime in files().items():
            if before.get(path) == mtime:
                continue
            try:
                client = json.loads(path.read_text()).get("installed", {})
                if client.get("project_id") == "intense-clarity-518319-c9" and client.get("client_id") and client.get("client_secret"):
                    os.chmod(path, 0o600)
                    return authorize(str(path))
            except (ValueError, OSError):
                continue
        time.sleep(2)
    print("Download wait expired.")
    return 1


if __name__ == "__main__":
    try:
        if len(sys.argv) == 3 and sys.argv[1] == "authorize":
            sys.exit(authorize(sys.argv[2]))
        if sys.argv[1:] == ["sync"]:
            sys.exit(sync())
        if sys.argv[1:] == ["wait-download"]:
            sys.exit(wait_download())
        print("Usage: usi-report-auth.py authorize CLIENT_JSON | wait-download | sync", file=sys.stderr)
    except (KeyError, RuntimeError, OSError, ValueError):
        print("Reporting authorization setup failed.", file=sys.stderr)
    sys.exit(1)
