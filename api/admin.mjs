/* The whole admin area behind one function: /Adminnya-Blancanvas (see vercel.json). Every read and write of admin data checks the
   session here on the server; the address being unlisted protects nothing. */
import { readFile } from 'node:fs/promises';
import { checkLogin, config, endSession, hasSession, startSession } from '../admin/server/auth.mjs';
import * as store from '../admin/server/store.mjs';
import { imagesOf, validate } from '../admin/server/schema.mjs';

const ui = (name) => readFile(new URL(`../admin/ui/${name}`, import.meta.url));
const MAX_IMAGE = 4 * 1024 * 1024;   // Vercel refuses request bodies above 4.5 MB; the dashboard shrinks pictures before sending
const MAX_JSON = 1024 * 1024;

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.statusCode = status;
  res.setHeader('content-type', type);
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-robots-tag', 'noindex, nofollow');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('content-security-policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https: blob: data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'");
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function body(req, limit) {
  const tooBig = () => Object.assign(new Error('Ukuran terlalu besar'), { status: 413 });
  if (+req.headers['content-length'] > limit) throw tooBig();
  if (req.body !== undefined) {   // Vercel has already read it
    const b = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    if (b.length > limit) throw tooBig();
    return b;
  }
  const parts = [];
  let size = 0;
  for await (const part of req) { size += part.length; if (size > limit) throw tooBig(); parts.push(part); }
  return Buffer.concat(parts);
}
const json = async (req, limit) => { try { return JSON.parse((await body(req, limit)).toString('utf8')); } catch (e) { throw e.status ? e : Object.assign(new Error('JSON tidak valid'), { status: 400 }); } };

/* A change must come from our own page: same origin, and a header a plain cross-site form cannot send. */
function ownPage(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  try { return new URL(req.headers.origin).host === host && req.headers['x-admin'] === '1'; } catch { return false; }
}

/* The picture's real type is read from its first bytes; the name and the declared type are not trusted. SVG is not accepted. */
function kind(b) {
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return ['webp', 'image/webp'];
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return ['png', 'image/png'];
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  return null;
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const route = url.searchParams.get('r') || 'page';
  const c = config();
  try {
    const signedIn = hasSession(c, req);
    if (req.method === 'GET') {
      if (route === 'page') return send(res, 200, await ui(signedIn ? 'dashboard.html' : 'login.html'), 'text/html; charset=utf-8');
      if (route === 'admin.css') return send(res, 200, await ui('admin.css'), 'text/css; charset=utf-8');
      if (route === 'login.js') return send(res, 200, await ui('login.js'), 'text/javascript; charset=utf-8');
      if (!signedIn) return send(res, 401, { error: 'Silakan masuk dahulu' });
      if (route === 'dashboard.js') return send(res, 200, await ui('dashboard.js'), 'text/javascript; charset=utf-8');
      if (route === 'data') {
        const data = store.ready() ? await store.loadData() : null;
        return send(res, 200, { ready: store.ready(), storage: store.mode(), data });
      }
      return send(res, 404, { error: 'Tidak ditemukan' });
    }

    if (!ownPage(req)) return send(res, 403, { error: 'Permintaan ditolak' });

    if (route === 'login' && req.method === 'POST') {
      if (!c || !store.ready()) return send(res, 503, { error: 'Admin belum dikonfigurasi di server (lihat admin/README.md)' });
      const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if ((await store.failures(ip)).length >= 5) return send(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' });
      const given = await json(req, 4096);
      if (!(await checkLogin(c, given || {}))) {
        await store.addFailure(ip);
        await new Promise((r) => setTimeout(r, 600));
        return send(res, 401, { error: 'Login gagal. Periksa kembali data yang dimasukkan.' });
      }
      await store.clearFailures(ip);
      res.setHeader('set-cookie', startSession(c, req));
      return send(res, 200, { ok: true });
    }

    if (!signedIn) return send(res, 401, { error: 'Silakan masuk dahulu' });

    if (route === 'logout' && req.method === 'POST') {
      res.setHeader('set-cookie', endSession(req));
      return send(res, 200, { ok: true });
    }
    if (!store.ready()) return send(res, 503, { error: 'Penyimpanan belum dikonfigurasi' });

    if (route === 'upload' && req.method === 'POST') {
      const bytes = await body(req, MAX_IMAGE);
      const found = kind(bytes);
      if (!found) return send(res, 415, { error: 'Hanya gambar WebP, PNG, atau JPEG' });
      return send(res, 200, { url: await store.saveImage(bytes, ...found) });
    }

    if (route === 'data' && req.method === 'PUT') {
      const given = await json(req, MAX_JSON);
      const before = await store.loadData();
      if ((before?.rev || 0) !== given.rev) return send(res, 409, { error: 'Data sudah berubah di tab lain. Muat ulang halaman.' });
      const data = { rev: given.rev + 1, savedAt: new Date().toISOString(), projects: validate(given.projects) };
      await store.saveData(data);
      // pictures uploaded here that no project uses any more are removed
      const kept = imagesOf(data.projects);
      for (const old of imagesOf(before?.projects)) if (!kept.has(old)) await store.deleteImage(old).catch((e) => console.error('delete image:', e.message));
      return send(res, 200, { data });
    }
    return send(res, 404, { error: 'Tidak ditemukan' });
  } catch (e) {
    if (!e.status) console.error('admin:', e.message);
    return send(res, e.status || 500, { error: e.status ? e.message : 'Terjadi kesalahan di server' });
  }
}
