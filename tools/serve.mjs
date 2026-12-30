#!/usr/bin/env node
/** Tiny local static server: `node tools/serve.mjs`, then open http://localhost:4173 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { renderHome, searchRobots } from '../search-pages.mjs';
import { draw, pictures, plan, script } from '../small-copies.mjs';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const port = Number(process.env.PORT) || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.otf': 'font/otf' };

// the local stand-in for the functions in api/ (the dashboard's settings come from .env.local, its data goes to .admin-data/)
process.chdir(root);
try {
  for (const line of readFileSync(join(root, '.env.local'), 'utf8').split('\n')) {
    const m = line.match(/^((?:ADMIN|BLOB|GITHUB|GOOGLE|LIVE)_\w+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
} catch { /* not set up: the site works as usual, only the dashboard asks for its settings (node tools/admin-env.mjs) */ }
const api = async (name, req, res) => (await import(`../api/${name}.mjs`)).default(req, res);

// the small copies of the project pictures: the build makes them for the site, here each one is drawn the first time a page asks for it
const known = new Map(), drawn = new Map();
async function smallList() {
  const map = {};
  await Promise.all((await pictures(root)).map(async (asset) => {
    const { mtimeMs } = await stat(join(root, asset)), had = known.get(asset);
    if (had?.mtimeMs !== mtimeMs) known.set(asset, { mtimeMs, p: await plan(root, asset).then((p) => p && { name: p.name, width: p.width, widths: p.widths }) });
    const { p } = known.get(asset);
    if (p) map[asset] = [p.name, p.width, ...p.widths];
  }));
  return map;
}
async function smallCopy(name, width) {
  const asset = [...known].find(([, { p }]) => p?.name === name && p.widths.includes(width))?.[0];
  if (!asset) throw new Error('no such copy');
  const key = `${name}-${width}`;
  if (!drawn.has(key)) drawn.set(key, plan(root, asset).then((p) => draw(p, width)));
  return drawn.get(key);
}

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/api/admin' || path === '/api/shot' || path === '/api/sites') return await api(path.slice(5), req, res);
    if (path === '/admin' || path === '/admin/') { req.url = '/api/admin'; return await api('admin', req, res); }
    // the old addresses of the portfolio pages move to the new ones (the same redirects as vercel.json)
    for (const [from, to] of [[/^\/feed-design(\/.*)?$/, '/feed-works'], [/^\/work\/feed(\/.*)?$/, '/feed-works'], [/^\/work\/instastory(\/.*)?$/, '/story-works'],
      [/^\/work\/web(\/.*)?$/, '/web-works'], [/^\/work\/all(\/.*)?$/, '/all-works']]) {
      const hit = path.match(from);
      if (hit) { res.writeHead(308, { location: encodeURI(to + (hit[1] || '').replace(/\/+$/, '')) }); res.end(); return; }
    }
    if (/^\/work(\/|$)/.test(path)) { res.writeHead(308, { location: '/all-works' }); res.end(); return; }
    if (/^(\/id)?\/(id|feed-works|story-works|web-works|all-works)\/(.*\/)?$/.test(path) && path.endsWith('/')) { res.writeHead(308, { location: encodeURI(path.replace(/\/+$/, '')) }); res.end(); return; }   // "trailingSlash": false in vercel.json
    if (path === '/js/small-copies.js') {
      const list = await smallList().catch(() => ({}));   // without the packages (npm install) the pages show the originals
      res.writeHead(200, { 'content-type': types['.js'], 'cache-control': 'no-store' }); res.end(script(list)); return;
    }
    const copy = path.match(/^\/small\/([0-9a-f]{12})-(\d+)\.webp$/);
    if (copy) { const body = await smallCopy(copy[1], +copy[2]); res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' }); res.end(body); return; }
    if (path === '/robots.txt') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); res.end(searchRobots); return;
    }
    if (path === '/sitemap.xml' || /^\/(id|feed-works|story-works|web-works|all-works)(\/|$)/.test(path)) {
      req.url = '/api/search?' + new URLSearchParams(path === '/sitemap.xml' ? { kind: 'sitemap' } : { path });
      return await api('search', req, res);
    }
    if (/^\/(feed-works|story-works|web-works|all-works)(\/|$)/.test(path)) path = '/index.html'; // the catalog pages are views of the one page (see vercel.json)
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    // Stay inside the project and never serve dot folders.
    if (!file.startsWith(root + sep) || /^\/(admin|api|node_modules|content)\/|recovery-codes|\.pem$/.test(path) || path.split('/').some((p) => p.startsWith('.'))) throw new Error('blocked');
    const body = path === '/index.html' ? await renderHome(await readFile(file, 'utf8')) : await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Blancanvas on http://localhost:${port}`));
