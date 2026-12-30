/* The dashboard of admin.blancanvas.id, all behind this one function (see vercel.json). It answers only on the dashboard's own address.
   Everything except the sign-in page, the sign-in and the first setup needs the owner's session, which is checked here for every single request. */
import { readFile } from 'node:fs/promises';
import * as auth from '../admin/server/auth.mjs';
import * as drafts from '../admin/server/drafts.mjs';
import * as indexing from '../admin/server/indexing/run.mjs';
import * as publish from '../admin/server/publish.mjs';
import * as store from '../admin/server/store.mjs';
import { preview } from '../admin/server/preview.mjs';
import { SECTIONS, THEME } from '../admin/kit.mjs';
import { CATEGORIES, TYPES } from '../admin/server/portfolio.mjs';

const MAX_JSON = 1024 * 1024;
/* the pictures the dashboard may show: its own, those of the repo, and the ones the kit names */
const KIT_IMAGES = [...new Set((JSON.stringify(SECTIONS).match(/https:\/\/[^/"]+(?=[^"]*\.(?:webp|png|jpe?g|svg)")/g) || []))].join(' ');
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data: https://raw.githubusercontent.com " + KIT_IMAGES + "; connect-src 'self'; frame-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const UI = { 'admin.js': 'text/javascript', 'admin.css': 'text/css' };

function send(res, status, body, type = 'application/json') {
  res.statusCode = status;
  const head = { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'content-security-policy': CSP };
  for (const [k, v] of Object.entries(head)) if (!res.hasHeader(k)) res.setHeader(k, v);
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const fail = (message, status) => { throw Object.assign(new Error(message), { status }); };

async function bytesOf(req, limit) {
  const big = () => fail('File terlalu besar. Batasnya 4 MB: simpan ulang sebagai WebP atau JPG.', 413);
  if (+req.headers['content-length'] > limit) big();
  if (req.body !== undefined) {   // Vercel has read it already
    const b = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    if (b.length > limit) big();
    return b;
  }
  const parts = [];
  let size = 0;
  for await (const part of req) { size += part.length; if (size > limit) big(); parts.push(part); }
  return Buffer.concat(parts);
}
async function json(req) {
  try { const v = JSON.parse((await bytesOf(req, MAX_JSON)).toString('utf8')); if (v && typeof v === 'object') return v; } catch (e) { if (e.status) throw e; }
  return fail('Permintaan tidak valid', 400);
}

const hostOf = (req) => String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
const rightHost = (req) => (process.env.VERCEL ? hostOf(req) === (process.env.ADMIN_HOST || 'admin.blancanvas.id') : /^(localhost|127\.0\.0\.1|admin\.localhost)(:\d+)?$/.test(hostOf(req)));
/* a change must come from the dashboard's own page: the same origin, and a header another site's form cannot send */
function ownPage(req) {
  try { return new URL(req.headers.origin).host === hostOf(req) && req.headers['x-admin'] === '1'; } catch { return false; }
}
const addressOf = (req) => String((process.env.VERCEL && (req.headers['x-real-ip'] || req.headers['x-forwarded-for'])) || req.socket?.remoteAddress || '').split(',')[0].trim();

/* reads (GET): signed in only */
const READ = {
  async list() { const [o, job] = await Promise.all([drafts.overview(), publish.status()]); return { ...o, job: publish.view(job), publish: publish.allowed() }; },
  project: (q) => drafts.open(q.get('id')),
  section: (q) => drafts.openSection(q.get('name')),
  async indexing() { return indexing.view(await indexing.status()); },
  async job() { return { job: publish.view(await publish.status()) }; },
};
/* changes (POST): signed in only */
const WRITE = {
  save: async (b) => { const d = await drafts.save(b); return { id: d.id, rev: d.rev }; },
  'save-section': async (b) => { const d = await drafts.saveSection(b); return { id: d.id, rev: d.rev }; },
  archive: async (b) => { await drafts.change(b.id, 'archive'); return { ok: true }; },
  restore: async (b) => { await drafts.change(b.id, 'restore'); return { ok: true }; },
  delete: async (b) => { await drafts.remove(b.id); return { ok: true }; },
  undelete: async (b) => { await drafts.keepProject(b.id); return { ok: true }; },
  discard: async (b) => { await drafts.discard(b.id); return { ok: true }; },
  keep: async (b) => { await drafts.keepMine(b.id); return { ok: true }; },
  publish: async (b) => ({ job: publish.view(await publish.start(b.ids, { release: b.release === true })) }),
  advance: async () => ({ job: publish.view(await publish.advance()) }),
  confirm: async (b) => ({ job: publish.view(await publish.confirm(b.head)) }),
  retry: async () => ({ job: publish.view(await publish.retry()) }),
  'indexing-start': async () => indexing.view(await indexing.start()),
  'indexing-recheck': async (b) => indexing.view(await indexing.recheck(b.daily === true)),
  'indexing-advance': async () => indexing.view(await indexing.advance()),
  'indexing-stop': async () => indexing.view(await indexing.stop()),
  cancel: async () => ({ job: publish.view(await publish.cancel()) }),
};
/* the page and the styles of the dashboard, with the fonts and colours of the kit */
const ui = (file) => readFile(new URL(`../admin/ui/${file}`, import.meta.url), 'utf8');
const pageHtml = async () => (await ui('index.html')).replace('{{fonts}}', () => THEME.fonts.replace(/&/g, '&amp;'));
const css = async () => `:root { ${Object.entries(THEME.vars).map(([k, v]) => `--${k}: ${v};`).join(' ')} }\n${await ui('admin.css')}`;
const has = (o, k) => Object.hasOwn(o, k);

export default async function handler(req, res) {
  try {
    if (!rightHost(req)) return send(res, 404, 'Not found', 'text/plain');
    const q = new URL(req.url, 'http://x').searchParams, act = q.get('do') || 'page';
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (act === 'page') return send(res, 200, await pageHtml(), 'text/html');
      if (act === 'ui' && has(UI, q.get('file') || '')) return send(res, 200, q.get('file') === 'admin.css' ? await css() : await ui(q.get('file')), UI[q.get('file')]);
      const owner = await auth.signedIn(req, res);
      if (act === 'session') return send(res, 200, owner ? { owner: auth.USERNAME, categories: CATEGORIES, types: TYPES, sections: SECTIONS, limits: drafts.LIMITS } : { owner: null, configured: auth.configured(), setup: await auth.setupOpen() });
      if (!owner) return send(res, 401, { error: 'Silakan masuk dulu' });
      if (act === 'image') {
        const key = q.get('key'), bytes = await store.loadUpload(key);
        if (!bytes) return send(res, 404, { error: 'Gambar tidak ditemukan' });
        res.setHeader('cache-control', 'private, max-age=86400');
        res.setHeader('content-type', drafts.typeOf(key));
        return send(res, 200, bytes);
      }
      if (act === 'preview') {
        // the public page itself: its own inline scripts, fonts and pictures are needed, and only the dashboard may frame it
        res.setHeader('content-security-policy', "frame-ancestors 'self'");
        res.setHeader('x-frame-options', 'SAMEORIGIN');
        return send(res, 200, await preview(q.get('id'), q.get('view')), 'text/html');
      }
      if (has(READ, act)) return send(res, 200, await READ[act](q));
      return send(res, 404, { error: 'Tidak ditemukan' });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Tidak didukung' });
    if (!ownPage(req)) return send(res, 403, { error: 'Permintaan ditolak' });
    if (!auth.configured()) return send(res, 503, { error: 'Dashboard belum dikonfigurasi di server (lihat admin/README.md)' });
    const address = addressOf(req);
    if (act === 'login') return send(res, 200, await auth.signIn(await json(req), address, req, res));
    if (act === 'setup-start') return send(res, 200, await auth.setupStart(await json(req), address));
    if (act === 'setup-finish') return send(res, 200, await auth.setupFinish(await json(req), address, req, res));
    if (!await auth.signedIn(req, res)) return send(res, 401, { error: 'Sesi berakhir. Silakan masuk lagi.' });
    if (act === 'logout') { await auth.signOut(req, res); return send(res, 200, { ok: true }); }
    if (act === 'upload') return send(res, 200, await drafts.upload(await bytesOf(req, drafts.LIMITS.file), q.get('page') === '1'));
    if (act === 'warm') { await (await import('../admin/server/shot.mjs')).warm(); return send(res, 200, { ok: true }); }
    if (act === 'shot') {   // the screens one after another, each as a line of JSON with its number of bytes, then the picture (only api/shot.mjs has the browser)
      const { shoot } = await import('../admin/server/shot.mjs');
      const part = (about, bytes) => {
        if (!res.headersSent) res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store, no-transform', 'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no' });
        res.write(`${JSON.stringify({ ...about, size: bytes?.length || 0 })}\n`);
        if (bytes) res.write(bytes);
        return !res.destroyed;   // false: the dashboard has closed the request
      };
      try { const { url, cover } = await json(req); part({ done: true, ...await shoot(url, part, { cover: cover === true }) }); } catch (e) {
        if (!res.headersSent) throw e;
        console.error('shot:', e.message);
        part({ done: true, cut: true });   // what was sent already is still of use
      }
      return res.end();
    }
    if (has(WRITE, act)) return send(res, 200, await WRITE[act](await json(req)));
    return send(res, 404, { error: 'Tidak ditemukan' });
  } catch (e) {
    if (!e.status) console.error('admin:', e.message);
    return send(res, e.status || 500, { error: e.status ? e.message : e.name === 'GitHubError' || e.code >= 400 ? 'GitHub sedang tidak bisa dihubungi atau menolak akses. Coba lagi.' : 'Terjadi kesalahan di server' });
  }
}
