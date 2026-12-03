#!/usr/bin/env python3
"""Upload project media once. Credentials: ALBA_API_KEY (environment only).

Existing URLs are read and SHA-256 checked before every POST. A different file
at the same URL is an error, never overwritten. The manifest allows safe resume.
"""
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://img.adhityaalba.com/blancanvas/'
MANIFEST = ROOT / 'media-manifest.json'
EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.ico', '.mp4', '.webm', '.mov', '.m4v'}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def get(url):
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            return response.read(), response.headers
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None, None
        raise


def main():
    key = os.environ.get('ALBA_API_KEY')
    if not key:
        raise SystemExit('Set ALBA_API_KEY in the environment before uploading.')
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {'baseUrl': BASE, 'assets': {}}
    records = manifest['assets']
    files = sorted(p for folder in ('assets', 'art-source', 'Karakter')
                   for p in (ROOT / folder).rglob('*') if p.is_file() and p.suffix.lower() in EXTENSIONS)
    files.sort(key=lambda p: p.stat().st_size)
    by_hash = {}
    urls = {}
    uploaded = reused = 0
    failures = []
    for number, path in enumerate(files, 1):
        relative = path.relative_to(ROOT).as_posix()
        data = path.read_bytes()
        source_sha = digest(data)
        converted = path.suffix.lower() in {'.png', '.jpg', '.jpeg'}
        name = re.sub(r'[^a-zA-Z0-9_.-]+', '-', relative)
        # Hostinger currently intercepts PNG/JPEG routes before the asset API.
        # Preserve originals locally and upload pixel-equivalent WebP copies.
        if converted:
            with tempfile.TemporaryDirectory(prefix='blancanvas-media-') as temp:
                output = Path(temp) / 'asset.webp'
                subprocess.run(['magick', str(path), '-define', 'webp:lossless=true',
                                '-define', 'webp:exact=true', str(output)], check=True)
                subprocess.run(['magick', 'compare', '-metric', 'AE', str(path), str(output), 'null:'],
                               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                data = output.read_bytes()
            name += '.webp'
        sha = digest(data)
        url = records.get(relative, {}).get('url', BASE + urllib.parse.quote(name, safe='-_.@'))
        url = by_hash.get(sha, url)
        # Bypass stale negative CDN caches; the pathname stays unchanged.
        url = url.split('?', 1)[0] + '?v=' + sha[:16]
        if not url.startswith(BASE):
            raise RuntimeError(f'Unexpected manifest host: {relative}')
        if url in urls and urls[url] != sha:
            raise RuntimeError(f'Conflicting destination filename: {relative}')
        try:
            existing, headers = get(url)
        except urllib.error.HTTPError as error:
            failures.append(relative)
            print(f'FAILED checking {relative}: HTTP {error.code}: {error.read().decode()[:200]}', flush=True)
            continue
        if existing is not None:
            if digest(existing) != sha:
                raise RuntimeError(f'Remote contents differ; refusing to overwrite {url}')
            reused += 1
            action = 'reused'
        else:
            request = urllib.request.Request(url, data=data, method='POST', headers={
                'Authorization': 'Bearer ' + key,
                'Content-Type': 'image/webp' if converted else mimetypes.guess_type(path.name)[0] or 'application/octet-stream',
            })
            # Do not blindly retry POST: a timeout may happen after the file was saved.
            created = True
            try:
                response = urllib.request.urlopen(request, timeout=120)
            except urllib.error.HTTPError as error:
                if error.code == 409:
                    created = False
                    existing, headers = get(url + '&check=' + str(time.time_ns()))
                    if existing is None or digest(existing) != sha:
                        raise RuntimeError(f'Existing remote asset differs: {relative}') from None
                else:
                    failures.append(relative)
                    print(f'FAILED {relative}: HTTP {error.code}: {error.read().decode()[:500]}', flush=True)
                    continue
            if created:
                with response:
                    result = json.load(response)
                    if response.status != 201:
                        raise RuntimeError(f'Unexpected upload status: {response.status}')
                    # Reverse proxy currently reports its internal origin; only the
                    # returned path is trusted. Always keep the public HTTPS origin.
                    if result.get('url') and urllib.parse.urlsplit(result['url']).path != urllib.parse.urlsplit(url).path:
                        raise RuntimeError(f'Unexpected upload URL for {relative}')
                for attempt in range(5):
                    existing, headers = get(url)
                    if existing is not None and digest(existing) == sha:
                        break
                    time.sleep(1)
                else:
                    raise RuntimeError(f'Upload verification failed: {relative}')
                uploaded += 1
                action = 'uploaded'
            else:
                reused += 1
                action = 'reused'
        records[relative] = {'url': url, 'sha256': sha, 'sourceSha256': source_sha,
                             'conversion': 'lossless-webp' if converted else None, 'bytes': len(data),
                             'contentType': headers.get('Content-Type'),
                             'cors': headers.get('Access-Control-Allow-Origin')}
        by_hash[sha] = url
        urls[url] = sha
        temporary = MANIFEST.with_suffix('.json.tmp')
        temporary.write_text(json.dumps(manifest, indent=2) + '\n')
        temporary.replace(MANIFEST)
        print(f'[{number}/{len(files)}] {action}: {relative}', flush=True)
    print(f'Complete: {uploaded} uploaded, {reused} reused; {len(records)} manifest entries.', flush=True)
    if failures:
        raise SystemExit('Failed uploads: ' + ', '.join(failures))


if __name__ == '__main__':
    main()
