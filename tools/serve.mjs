#!/usr/bin/env node
/** Tiny local static server: `node tools/serve.mjs`, then open http://localhost:4173 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const port = Number(process.env.PORT) || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.otf': 'font/otf' };

// admin: the local stand-in for the functions in api/ (secrets from .env.local, data in .admin-data/)
process.chdir(root);
try {
  for (const line of readFileSync(join(root, '.env.local'), 'utf8').split('\n')) {
    const m = line.match(/^((?:ADMIN|BLOB)_\w+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
} catch { /* not set up: the admin says so, the site works as usual */ }
const api = async (name, req, res) => (await import(`../api/${name}.mjs`)).default(req, res);

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    // admin
    if (/^\/Adminnya-Blancanvas\/?$/.test(path)) { req.url = '/api/admin?r=page'; return await api('admin', req, res); }
    if (path === '/api/admin') return await api('admin', req, res);
    if (path === '/api/content') return await api('content', req, res);
    const upload = path.match(/^\/admin-uploads\/([\w-]+\.(webp|png|jpg))$/);
    if (upload) {
      const body = await readFile(join(process.env.ADMIN_DATA_DIR || join(root, '.admin-data'), 'uploads', upload[1]));
      res.writeHead(200, { 'content-type': types[`.${upload[2]}`], 'x-content-type-options': 'nosniff' }); res.end(body); return;
    }
    const old = path.match(/^\/work\/feed(\/.*)?$/); // Feed Design moved: the same redirect as vercel.json
    if (old) { res.writeHead(308, { location: encodeURI('/feed-design' + (old[1] || '').replace(/\/+$/, '')) }); res.end(); return; }
    if (/^\/(work|feed-design)(\/|$)/.test(path)) path = '/index.html'; // the catalog pages are views of the one page (see vercel.json)
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    // Stay inside the project and never serve dot folders.
    if (!file.startsWith(root + sep) || path.split('/').some((p) => p.startsWith('.'))) throw new Error('blocked');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Blancanvas on http://localhost:${port}`));
