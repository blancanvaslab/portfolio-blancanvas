#!/usr/bin/env python3
"""Transfer existing local USI credentials to GitHub Actions without printing them."""
import base64
import importlib.util
import json
from pathlib import Path
import re
import secrets
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
REPO = "blancanvaslab/portfolio-blancanvas"
spec = importlib.util.spec_from_file_location("usi", ROOT / "tools/usi-monitor.py")
usi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(usi)


def gh(args, data=None):
    p = subprocess.run(["gh", *args], input=data, capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError("GitHub CLI operation failed. Check login and repository permissions.")
    return p.stdout


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "decrypt":
        if len(sys.argv) != 4:
            raise RuntimeError("Usage: usi-cloud-setup.py decrypt input.enc output.json")
        key = usi.key_read("cloud-state")["key"]
        import os
        env = dict(os.environ, USI_STATE_KEY=key)
        return subprocess.run(["node", str(ROOT / "tools/usi-state.mjs"), "decrypt",
                               sys.argv[2], sys.argv[3]], env=env).returncode
    names = {s["name"] for s in json.loads(gh(["secret", "list", "--repo", REPO, "--json", "name"]))}
    google = usi.key_read("google")
    bing = usi.key_read("bing")
    if "api_key" not in bing:
        raise RuntimeError("Expected the existing Bing API key in Keychain")
    if "USI_STATE_KEY" in names:
        key = usi.key_read("cloud-state")["key"]
    else:
        try:
            key = usi.key_read("cloud-state")["key"]
        except RuntimeError:
            key = base64.b64encode(secrets.token_bytes(32)).decode()
            usi.key_write("cloud-state", {"key": key})
    candidates = [p for p in ROOT.glob("*.txt") if re.fullmatch(r"[a-fA-F0-9]{32}", p.stem)
                  and p.read_text().strip() == p.stem]
    if len(candidates) != 1:
        raise RuntimeError("Expected one existing public IndexNow verification file")
    state = json.loads(usi.STATE.read_text())
    bootstrap = {"fingerprint_version": state.get("fingerprint_version"), "hashes": state["hashes"]}
    values = {
        "USI_GOOGLE_CLIENT_ID": google["client_id"],
        "USI_GOOGLE_CLIENT_SECRET": google["client_secret"],
        "USI_GOOGLE_REFRESH_TOKEN": google["refresh_token"],
        "USI_BING_API_KEY": bing["api_key"],
        "USI_STATE_KEY": key,
        "USI_INDEXNOW_KEY": candidates[0].stem,
        "USI_BOOTSTRAP_STATE": base64.b64encode(json.dumps(bootstrap).encode()).decode(),
    }
    for name, value in values.items():
        if name in names:
            print(name + ": already exists, left unchanged")
            continue
        gh(["secret", "set", name, "--repo", REPO], value)
        print(name + ": configured")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (RuntimeError, KeyError, OSError, ValueError):
        print("USI cloud setup failed. Check GitHub authorization and local Keychain entries.", file=sys.stderr)
        sys.exit(1)
