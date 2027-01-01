/* Screenshots of a website for a Web project: the first screen, and the whole page. The site is opened in a real browser and gone
   through section by section, as a visitor sees it, so parts that only appear on scroll are there too (see plan() and scenes()). Every piece is sent as soon as it
   is there; the dashboard joins them into one tall picture, because a server without a graphics card is slow at that.
   On Vercel the browser comes from @sparticuz/chromium (only in the function api/shot.mjs); on a computer it is the Chrome installed there.
   Everything the browser loads goes through a small proxy that refuses private addresses, so a page cannot reach the server's own network. */
import { createServer, request } from 'node:http';
import { lookup } from 'node:dns/promises';
import { BlockList, connect, isIP } from 'node:net';
import { tmpdir } from 'node:os';

const WIDE = 1280, HIGH = 800, SHARP = 2, SCREENS = 20, LONGEST = 16000;   // a WebP is at most 16383 pixels long
const fail = (message, status = 422) => { throw Object.assign(new Error(message), { status }); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const closed = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) closed.addSubnet(net, bits, 'ipv4');
const open6 = new BlockList();
open6.addSubnet('2000::', 3, 'ipv6');
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]]) closed.addSubnet(net, bits, 'ipv6');
export const isPublic = (ip) => (isIP(ip) === 4 ? !closed.check(ip, 'ipv4') : isIP(ip) === 6 && open6.check(ip, 'ipv6') && !closed.check(ip, 'ipv6'));
async function publicAddress(host) {
  const all = await lookup(host.replace(/^\[|\]$/g, ''), { all: true });
  if (!all.length || !all.every((a) => isPublic(a.address))) throw new Error('private address');
  return (all.find((a) => a.family === 4) || all[0]).address;
}
export async function checkAddress(value) {
  let url;
  try { url = new URL(String(value || '').trim()); } catch { fail('Link website tidak valid. Contoh: https://namawebsite.com', 400); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port))) fail('Link website harus diawali https:// atau http://', 400);
  await publicAddress(url.hostname).catch((e) => fail(e.message === 'private address' ? 'Link ini bukan alamat website publik.' : 'Website tidak ditemukan. Periksa lagi tulisan link-nya.', 400));
  return url.href;
}
async function proxy() {
  const sockets = new Set(), quiet = (s) => { sockets.add(s); s.on('error', () => s.destroy()); s.on('close', () => sockets.delete(s)); return s; };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url);
      if (url.protocol !== 'http:' || (url.port && url.port !== '80')) throw new Error('refused');
      const out = request({ host: await publicAddress(url.hostname), port: 80, path: url.pathname + url.search, method: req.method, headers: { ...req.headers, host: url.host } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      out.on('error', () => res.destroy()); req.pipe(out);
    } catch { res.writeHead(403); res.end(); }
  });
  server.on('connection', quiet);
  server.on('connect', async (req, socket, head) => {
    quiet(socket);
    try {
      const url = new URL(`http://${req.url}`), port = +req.url.split(':').pop();
      if (port !== 443 && port !== 80) throw new Error('refused');
      const out = quiet(connect(port, await publicAddress(url.hostname), () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); if (head.length) out.write(head); out.pipe(socket); socket.pipe(out); }));
      out.on('close', () => socket.destroy()); socket.on('close', () => out.destroy());
    } catch { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { port: server.address().port, close: () => { server.close(); for (const s of sockets) s.destroy(); } };
}

/* on Vercel the browser is unpacked first, which takes some seconds: the dashboard asks for it as soon as a Web project is opened */
let unpacked;
export function warm() {
  if (process.env.VERCEL) unpacked ??= import('@sparticuz/chromium').then(async ({ default: chromium }) => ({ args: chromium.args, executablePath: await chromium.executablePath() })).catch((e) => { unpacked = null; throw e; });
  return unpacked;
}
async function start(port) {
  const { default: puppeteer } = await import('puppeteer-core');
  const flags = [`--proxy-server=http://127.0.0.1:${port}`, '--proxy-bypass-list=<-loopback>', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--hide-scrollbars', '--mute-audio'];
  if (!process.env.VERCEL) {
    const own = process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' };
    return puppeteer.launch({ ...own, headless: true, args: flags })
      .catch(() => fail('Google Chrome tidak ditemukan di komputer ini.', 503));
  }
  const { args: all, executablePath } = await warm(), { PATH, LD_LIBRARY_PATH, FONTCONFIG_PATH } = process.env;
  // no graphics card there: drawing the page without pretending to have one is two to three times faster (WebGL still works)
  const args = [...all.filter((a) => !/disable-web-security|allow-running-insecure|ignore-gpu-blocklist/.test(a)), '--disable-gpu-compositing', '--disable-gpu-rasterization'];
  return puppeteer.launch({ executablePath, headless: 'shell', args: [...args, ...flags], env: { PATH, LD_LIBRARY_PATH, FONTCONFIG_PATH, HOME: tmpdir() } });   // none of the server's secrets
}

/* Runs in the page: is it a film? Then everything is drawn on one canvas that fills the screen and stays there, and the page behind it is (nearly) empty room to scroll. */
function isFilm() {
  const H = innerHeight, W = innerWidth, tall = document.documentElement.scrollHeight;
  const film = [...document.querySelectorAll('canvas')].find((e) => {
    const b = e.getBoundingClientRect(); let stays = false;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.opacity < .05 || s.visibility === 'hidden') return false; if (s.position === 'fixed') stays = true; }
    return stays && b.width >= W * .95 && b.height >= H * .95;
  });
  if (!film || tall < H * 2.5) return false;
  // with its texts in layers that stay on the screen, scenes() can see by those texts where to stop
  const words = (e) => e.innerText?.trim().length || 0, big = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width >= W * .9 && b.height >= H * .6 && words(e); });
  if (big.some((e) => getComputedStyle(e).position === 'sticky' || e.parentElement.classList.contains('pin-spacer'))) return false;
  if (big.filter((e) => getComputedStyle(e).position === 'fixed').reduce((sum, e) => sum + words(e), 0) > words(document.body) * .7) return false;
  const filled = new Set(), flows = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.position === 'fixed' || s.visibility === 'hidden') return false; } return true; };
  for (const e of document.querySelectorAll('body *')) {
    if (!/^(img|video|canvas|svg)$/i.test(e.tagName) && ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const b = e.getBoundingClientRect(), top = b.top + scrollY; if (b.width < 20 || b.height < 8 || !flows(e)) continue;
    for (let y = Math.max(0, Math.floor(top / H)); y * H < top + b.height; y++) filled.add(y);
  }
  return filled.size < tall / H * .4;
}
/* Runs in the page, at the top of it: how the page is built, from top to bottom. A run is a part where something fills the screen and stays there while its contents
   change (position: sticky, or a pin of GSAP); the rest is cut where one section ends and the next begins. All numbers are pixels from the top of the page. */
function plan() {
  const H = innerHeight, W = innerWidth, tall = document.documentElement.scrollHeight;
  const box = (e) => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, high: r.height, wide: r.width }; };
  const runs = [];
  for (const e of document.querySelectorAll('body *')) {
    const pinned = e.parentElement.classList.contains('pin-spacer');
    if (!pinned && getComputedStyle(e).position !== 'sticky') continue;
    const b = box(e), p = box(e.parentElement);
    if (b.wide < W * .9 || b.high < H * .6 || b.high > H * 1.05 || p.bottom - b.bottom < H * .25) continue;
    if ([...e.parentElement.children].some((x) => x !== e && box(x).bottom > b.bottom + H * .25 && box(x).wide > W * .3 && x.innerText?.trim())) continue;   // something scrolls past it: an ordinary part of the page
    const at = pinned ? 0 : parseFloat(getComputedStyle(e).top) || 0, run = { from: Math.max(0, b.top - at), to: p.bottom - b.high - at, top: Math.max(0, b.top), bottom: p.bottom, at, high: b.high };
    e.parentElement.setAttribute('data-shot-run', '');
    const last = runs.at(-1);
    if (last && run.from < last.to + H * .5) Object.assign(last, { to: Math.max(last.to, run.to), bottom: Math.max(last.bottom, run.bottom), high: Math.max(last.high, run.high) }); else runs.push(run);
  }
  // a page that is one fixed screen, with nothing but room to scroll behind it, is one run
  const words = (e) => e.innerText?.trim().length || 0, screen = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && box(e).wide >= W * .95 && box(e).high >= H * .95 && !e.parentElement.closest('[data-shot-run]'));
  if (!runs.length && tall > H * 1.25 && screen.length && screen.reduce((sum, e) => sum + words(e), 0) > words(document.body) * .7) { document.body.setAttribute('data-shot-run', ''); return [{ run: { from: 0, to: tall - H, top: 0, bottom: tall, at: 0, high: H } }]; }
  // cards that stop and pile up are shown one below the other
  for (const e of document.querySelectorAll('body *')) if (getComputedStyle(e).position === 'sticky' && !e.closest('[data-shot-run]') && box(e).high >= H * .25) { e.style.setProperty('position', 'relative', 'important'); e.style.setProperty('inset', 'auto', 'important'); }
  const cuts = new Set([0, tall]);
  const split = (e, depth) => {
    const big = [...e.children].filter((x) => { const b = box(x); return b.high >= H * .2 && b.wide >= W * .9 && !['fixed', 'absolute'].includes(getComputedStyle(x).position); });
    for (const x of big) {
      const b = box(x);
      if (big.length > 1 || b.high < box(e).high * .8) { cuts.add(Math.round(b.top)); cuts.add(Math.round(b.bottom)); }
      if (b.high > H * 1.3 && depth < 6 && !x.hasAttribute('data-shot-run')) split(x, depth + 1);
    }
  };
  split(document.body, 0);
  const flow = (from, to) => {
    const edges = [from, ...[...cuts].filter((y) => y > from + 40 && y < to - 40).sort((a, b) => a - b), to], out = [];
    for (let i = 1; i < edges.length; i++) if (edges[i] - edges[i - 1] > 1) out.push({ top: edges[i - 1], bottom: edges[i] });
    for (let i = 0; i < out.length && out.length > 1;) {   // a strip, such as the space between two cards, is shared by its neighbours
      const { top, bottom } = out[i], up = out[i - 1], down = out[i + 1], half = up && down ? Math.round((top + bottom) / 2) : up ? bottom : top;
      if (bottom - top >= H * .25) { i++; continue; }
      if (up) up.bottom = half; if (down) down.top = half;
      out.splice(i, 1);
    }
    return out;
  };
  const parts = []; let y = 0;
  for (const r of runs) { if (r.top > y + 1) parts.push(...flow(y, r.top)); parts.push({ run: r }); y = Math.max(y, r.bottom); }
  if (y < tall - 1) parts.push(...flow(y, tall));
  return parts;
}
/* Runs in the page: the places to stop in a run, as few as possible, so that every text and picture in it is seen once at its best and nothing is caught halfway.
   It goes through the run in small steps, notes how much of each text and picture can be seen (faded, cut off or behind something counts as not seen),
   and then picks the steps that add the most, the stillest one first. */
async function scenes({ from, to }, time) {
  const H = innerHeight, W = innerWidth, wait = (ms) => new Promise((r) => setTimeout(r, ms)), jump = (top) => window.scrollTo({ top, behavior: 'instant' });
  const rule = document.createElement('style'); rule.textContent = '[data-shot-run] * { pointer-events: auto !important; }'; document.head.append(rule);   // so elementsFromPoint sees everything
  const roots = [...document.querySelectorAll('[data-shot-run]')].filter((e) => { const b = e.getBoundingClientRect(); return b.bottom + scrollY > from && b.top + scrollY < to + H; });
  const things = () => {   // looked up again at every step: many sites replace their texts while scrolling
    const list = [];
    for (const root of roots) for (const e of root.querySelectorAll('*')) {
      const picture = /^(img|video|canvas|svg|picture)$/i.test(e.tagName);
      if (picture ? !e.parentElement.closest('svg') : !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) list.push({ e, picture });
    }
    return list.length > 260 ? list.filter((_, i) => i % Math.ceil(list.length / 260) === 0) : list;
  };
  const solid = (e) => { const s = getComputedStyle(e), c = s.backgroundColor.match(/[\d.]+/g) || []; return s.opacity > .9 && ((c.length === 3 || +c[3] > .9) || e.tagName === 'VIDEO'); };
  const fade = (e, known) => { if (!e || e === document.body) return 1; if (known.has(e)) return known.get(e); const s = getComputedStyle(e), v = s.visibility === 'hidden' || s.display === 'none' ? 0 : s.opacity * fade(e.parentElement, known); known.set(e, v); return v; };
  const look = () => {
    const known = new Map(), opaque = new Map(), range = document.createRange(), found = new Map();
    for (const { e, picture } of things()) {
      const seen = fade(e, known); if (seen < .05) continue;
      if (picture) range.selectNode(e); else range.selectNodeContents(e);
      const r = range.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (picture && r.width * r.height < 6000)) continue;
      const big = r.width > W || r.height > H, x0 = big ? Math.max(0, r.left) : r.left, x1 = big ? Math.min(W, r.right) : r.right, y0 = big ? Math.max(0, r.top) : r.top, y1 = big ? Math.min(H, r.bottom) : r.bottom;
      let hits = 0; const spots = [[.5, .5], [.08, .5], [.92, .5], [.5, .12], [.5, .88]];
      for (const [a, b] of spots) {
        const x = x0 + (x1 - x0) * a, y = y0 + (y1 - y0) * b; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        for (const o of document.elementsFromPoint(x, y)) {
          if (o === e || e.contains(o) || o.contains(e)) { hits++; break; }
          if (!opaque.has(o)) opaque.set(o, solid(o) && fade(o, known) > .9);
          if (opaque.get(o)) break;
        }
      }
      if (!hits) continue;
      const name = (picture ? `${e.tagName} ${(e.currentSrc || '').split('/').pop() || e.getAttribute('class')}` : e.textContent).replace(/[\d\s:.,%]+/g, ' ').trim();   // a running clock, a counter or the frames of an animation stay the same thing
      const size = r.width * r.height / (W * H), now = { seen: seen * hits / spots.length, x: r.left + r.width / 2, y: r.top + r.height / 2, weight: picture ? 4 + 60 * Math.min(.5, size) : name ? 4 + Math.min(40, name.length) : 1 };
      if (now.seen > (found.get(name)?.seen || 0)) found.set(name, now);
    }
    return found;
  };
  const at = [], seen = [], start = Date.now();
  jump(from); await wait(250);
  for (let y = from; ;) {
    jump(Math.round(y));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await wait(20);
    at.push(Math.round(y)); seen.push(look());
    if (y >= to) break;
    const spent = Date.now() - start, more = Math.max(4, (time - spent) / (spent / at.length));   // how many steps there is still time for
    y = Math.min(to, y + Math.max(H * .12, (to - y) / more));
  }
  rule.remove();
  const n = at.length, best = new Map(), weight = new Map(), keys = seen;
  keys.forEach((m) => m.forEach((v, k) => { best.set(k, Math.max(best.get(k) || 0, v.seen)); weight.set(k, Math.max(weight.get(k) || 0, v.weight)); }));
  for (const [k, v] of best) if (v < .4) best.delete(k);
  const move = keys.map((m, i) => {   // how much is going on at each step
    let sum = 0;
    for (const o of [keys[i - 1], keys[i + 1]]) if (o) for (const k of new Set([...m.keys(), ...o.keys()])) { const a = m.get(k), b = o.get(k); sum += (a && b ? Math.min(1, Math.hypot(a.x - b.x, a.y - b.y) / 120) + Math.abs(a.seen - b.seen) : (a || b).seen) * (weight.get(k) || 0); }
    return sum / (keys[i - 1] && keys[i + 1] ? 2 : 1);
  });
  const all = [...best.keys()].reduce((sum, k) => sum + weight.get(k), 0) || 1, calm = (i) => 1 / (1 + 3 * move[i] / all);
  const good = keys.map((m) => new Set([...m].filter(([k, v]) => best.has(k) && v.seen >= best.get(k) * .88).map(([k]) => k)));
  const left = new Set(best.keys()), picks = [], most = Math.ceil((to - from) / H) + 2;
  while (picks.length < most) {
    let top = 0, pick = -1;
    for (let i = 0; i < n; i++) { let gain = 0; for (const k of good[i]) if (left.has(k)) gain += weight.get(k); if (picks.length && gain < Math.max(8, all * .02)) continue; const score = gain * calm(i); if (score > top) { top = score; pick = i; } }
    if (pick < 0) break;
    const fresh = [...good[pick]].filter((k) => left.has(k)), same = (i) => i >= 0 && i < n && fresh.every((k) => good[i].has(k));
    let a = pick, b = pick; while (same(a - 1)) a--; while (same(b + 1)) b++;
    for (let i = a; i <= b; i++) if (move[i] < move[pick] * .98 || (move[i] <= move[pick] * 1.02 && Math.abs(i - (a + b) / 2) < Math.abs(pick - (a + b) / 2))) pick = i;
    picks.push(pick); for (const k of good[pick]) left.delete(k); for (const k of fresh) left.delete(k);
  }
  // what the other stops show nearly as well does not need a stop of its own
  const own = (p) => [...good[p]].reduce((sum, k) => sum + (picks.some((o) => o !== p && keys[o].get(k)?.seen >= best.get(k) * .6) ? 0 : weight.get(k)), 0);
  for (const p of [...picks].reverse()) if (picks.length > 1 && own(p) < Math.max(8, all * .02)) picks.splice(picks.indexOf(p), 1);
  return picks.sort((a, b) => a - b).map((i) => at[i]);
}

/* Runs in the page: a picture made small, 64 x 40 pixels (red, green, blue, ...), to compare it with others. */
async function small(data) {
  const art = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }));
  const pen = Object.assign(document.createElement('canvas'), { width: 64, height: 40 }).getContext('2d');
  pen.imageSmoothingQuality = 'high'; pen.drawImage(art, 0, 0, 64, 40); art.close();
  return [...pen.getImageData(0, 0, 64, 40).data].filter((_, i) => i % 4 !== 3);
}
const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;   // how different two small pictures are, 0 to 255
const flat = (a) => { const mid = [0, 1, 2].map((k) => a.reduce((sum, v, i) => sum + (i % 3 === k ? v : 0), 0) / (a.length / 3)); return a.reduce((sum, v, i) => sum + Math.abs(v - mid[i % 3]), 0) / a.length < 4; };
/* Which pictures of a film to keep, from [{ y, look }] in the order of the page. A scene stands (nearly) still for a while, between two scenes everything moves; so the stillest
   moments come first, each has to look different from the ones chosen already, and a screen of one colour is never one. The first screen is always in. */
export function stills(list, high, most) {
  const move = list.map((x, i) => Math.max(...[list[i - 1], list[i + 1]].filter(Boolean).map((o) => apart(x.look, o.look) / Math.max(1, Math.abs(o.y - x.y)) * high)));
  // on a slow server the pictures are too far apart to see where a scene begins and ends: then the livelier part is left out
  const far = list.length < 2 || (list.at(-1).y - list[0].y) / (list.length - 1) > high * .5, usual = [...move].sort((a, b) => a - b)[Math.floor(move.length * .65)];
  const picks = [0], rest = (i) => far ? move[i] <= usual : move[i] <= (move[i - 1] ?? Infinity) && move[i] <= (move[i + 1] ?? Infinity);   // stiller than what comes before and after it
  const order = list.map((_, i) => i).filter((i) => i && rest(i) && !flat(list[i].look)).sort((a, b) => move[a] - move[b]);
  for (const i of order) if (picks.length < most && picks.every((p) => apart(list[i].look, list[p].look) > 9)) picks.push(i);
  return picks.sort((a, b) => a - b).map((i) => list[i]);
}

/* Runs in the page before anything else. Without a graphics card a 3D background can take a second for every frame, and nothing else gets a turn. When the frames are
   that slow, 3D is only drawn now and then (not at all while __shotHold is set, so an opening animation is over sooner), and once more right before a picture is taken (__shot3d); the rest of the page goes on as usual. */
function spare() {
  let draw = true, drew = false, slow = false, last = 0, next = 0, force = false, late = 0;
  const tick = (now) => {
    const took = now - last; last = now;
    if (drew) { late = took > 90 ? late + 1 : 0; if (late > 2) slow = true; if (slow) next = now + Math.min(4000, took * 5); }
    drew = false; draw = !slow || force || (!window.__shotHold && now >= next); force = false;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  for (const kind of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const name of ['clear', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer']) {
    const real = kind?.prototype[name];
    if (real) kind.prototype[name] = function (...a) { if (!draw) return; drew = true; return real.apply(this, a); };
  }
  Object.defineProperty(window, '__shot3d', { value: async () => { if (!slow) return; force = true; for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)); } });
}

let busy = false;
/* send({ y, wide, high, scale }, jpeg) for each piece, after the first screen on its own ({ cover: true }, sent once more at the end when a loading screen was on it);
   the answer says whether the page went on below the last one. With { cover: true } only the first screen is taken, at several moments one after another, so the owner can pick. */
export async function shoot(address, send, { cover = false } = {}) {
  const url = await checkAddress(address);
  if (busy) fail('Masih mengambil screenshot lain. Coba lagi sebentar.', 429);
  busy = true;
  const end = Date.now() + (cover ? 50000 : 150000), gate = await proxy();
  let browser;
  const stop = setTimeout(() => browser?.close().catch(() => {}), 160000);   // the server itself stops at 180 seconds, without a word: what is there by now is what there is
  try {
    browser = await start(gate.port);
    const page = await browser.newPage();
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const sharp = (deviceScaleFactor) => page.setViewport({ width: WIDE, height: HIGH, deviceScaleFactor });
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);   // the same picture whatever the computer is set to
    await page.evaluateOnNewDocument(spare);
    await sharp(1);
    const take = async (quality, clip) => { await page.evaluate(() => window.__shot3d?.()).catch(() => {}); return page.screenshot({ type: 'jpeg', quality, optimizeForSpeed: true, ...(clip && { clip, captureBeyondViewport: false }) }).then((b) => Buffer.from(b)); };
    let answer;
    try { answer = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 }); } catch { fail('Website tidak bisa dibuka. Cek apakah link-nya bisa dibuka di browser kamu.'); }
    if (answer && answer.status() >= 400) fail(answer.status() >= 500 ? `Website ini sedang error (kode ${answer.status()}). Coba lagi setelah website-nya normal.` : `Website menolak dibuka otomatis (kode ${answer.status()}). Ambil screenshot-nya manual, lalu upload.`);
    await page.waitForNetworkIdle({ idleTime: 700, concurrency: 2, timeout: 4000 }).catch(() => {});
    // a loading screen: press its Skip button if there is one, then wait until nothing covers the page any more; a page that keeps moving is not waited for
    await sleep(600);
    await page.evaluate(() => { [...document.querySelectorAll('button, a')].find((x) => /\bskip\b/i.test(x.textContent) && !/content|main|nav|menu/i.test(x.textContent) && x.textContent.trim().length < 30)?.click(); }).catch(() => {});
    // many sites lock the scrolling until their opening animation is over, also when that animation is drawn on the page itself and covers nothing
    const locked = () => page.evaluate(() => {
      const [root, body] = [document.documentElement, document.body].map((e) => /hidden|clip/.test(getComputedStyle(e).overflowY) ? 'locked' : getComputedStyle(e).overflowY);
      const is = document.documentElement.scrollHeight > innerHeight + 2 && (root === 'locked' || (root === 'visible' && body === 'locked'));
      window.__shotHold = is;
      return is && { drawn: [...document.querySelectorAll('canvas')].some((e) => { const b = e.getBoundingClientRect(); return b.width >= innerWidth * .95 && b.height >= innerHeight * .95; }) };
    }).catch(() => false);
    const uncovered = async (most) => { let words = '', changed = Date.now(), lock = false; for (const from = Date.now(); Date.now() - from < (lock ? most * 2.5 : most);) {
      await sleep(300);
      const now = await page.evaluate(() => document.body.innerText.slice(0, 5000)).catch(() => '');
      if (now !== words) { words = now; changed = Date.now(); }   // a loading screen that counts is still busy, also when no animation is running
      lock = await locked();
      const covered = lock || await page.evaluate(() => {
        for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) { const b = e.getBoundingClientRect(); if (getComputedStyle(e).position === 'fixed' && b.width >= innerWidth * .95 && b.height >= innerHeight * .95) return true; }
        return document.documentElement.scrollHeight <= innerHeight + 2;   // a page that cannot be scrolled yet
      }).catch(() => true);
      if (!covered && Date.now() - from > 1000) return true;
      if (covered && Date.now() - from > (lock?.drawn ? 12000 : 3000) && Date.now() - changed > 1500 && await page.evaluate(() => document.readyState === 'complete' && !document.getAnimations().some((a) => a.playState === 'running')).catch(() => false)) return false;   // that is simply how the page is
    } return false; };
    // an opening screen that stays until its one button is pressed ("Enter", "Start"); a question about cookies, age or terms is never answered
    const enter = () => page.evaluate(() => {
      let layer = null;
      for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) { const b = e.getBoundingClientRect(); if (getComputedStyle(e).position === 'fixed' && b.width >= innerWidth * .95 && b.height >= innerHeight * .95) layer = e; }
      const buttons = layer ? [...layer.querySelectorAll('button, a, [role=button]')].filter((x) => x.getBoundingClientRect().width > 0) : [];
      if (document.documentElement.scrollHeight <= innerHeight * 1.5 || buttons.length !== 1 || layer.querySelector('input') || /cookie|accept|agree|consent|terms|privacy|years|age\b|setuju|umur|usia|syarat/i.test(layer.innerText) || buttons[0].href && new URL(buttons[0].href).origin !== location.origin) return false;
      buttons[0].click(); return true;
    }).catch(() => false);
    if (cover) {
      await sharp(SHARP);
      let open = false, pressed = false;
      for (let n = 0, calm = 0; n < 18 && calm < 4 && Date.now() < end; n++) {   // while the loading screen is there, and a few moments after it has gone
        if (send({ cover: true, y: 0, wide: WIDE, high: HIGH, scale: SHARP }, await take(95)) === false) break;   // nobody is waiting for it any more
        if (open) { calm++; await sleep(1500); } else { open = await uncovered(2200); if (!open && n >= 2 && !pressed) pressed = await enter(); }
      }
      return { cut: false };
    }
    if (!await uncovered(10000) && await enter()) await uncovered(5000);
    const hold = (on) => page.evaluate((on) => { window.__shotHold = on; }, on).catch(() => {});
    await hold(false);
    const filmed = await page.evaluate(isFilm).catch(() => false);
    // once down the page in quick steps, so lazy pictures start loading and parts that appear on scroll begin to appear
    if (!filmed) await page.evaluate(async (high, most) => {
      for (let y = 0; y < Math.min(most, document.documentElement.scrollHeight); y += high) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 70)); }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, HIGH, 30 * HIGH);
    // stand still at a place until its pictures are loaded and its opening animations have ended
    const settle = async (top, least) => {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await sleep(least);
      await page.evaluate(() => {
        const inside = (e) => { const b = e?.getBoundingClientRect?.(); return b && b.bottom > 0 && b.top < innerHeight; };
        const pictures = [...document.images].filter((i) => !i.complete && inside(i)).map((i) => new Promise((r) => { i.onload = i.onerror = r; }));
        const moves = document.getAnimations().filter((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect?.getComputedTiming().endTime < 5000 && inside(a.effect.target)).map((a) => a.finished.catch(() => {}));
        return Promise.race([new Promise((r) => setTimeout(r, 1200)), Promise.all([...pictures, ...moves])]).then(() => {});
      });
    };
    await sharp(SHARP);
    await settle(0, 1500);   // the cover: its opening animation gets time to finish
    // what the cover shows, at 20 places: with `again` the answer is whether most of that is no longer there, as when it was a loading screen
    const shown = (again) => page.evaluate((again) => {
      const rule = document.createElement('style'); rule.textContent = '* { pointer-events: auto !important; }'; document.head.append(rule);
      const spots = []; for (let i = 0; i < 20; i++) spots.push(document.elementsFromPoint(innerWidth * (i % 5 + .5) / 5, innerHeight * (Math.floor(i / 5) + .5) / 4));
      rule.remove();
      if (!again) { window.__shotTop = spots.map((all) => all[0]); return false; }
      const faded = (e) => { for (let v = 1; e; e = e.parentElement) { v *= getComputedStyle(e).opacity; if (v < .1) return true; } return false; };
      return spots.filter((all, i) => window.__shotTop[i] && (!all.includes(window.__shotTop[i]) || faded(window.__shotTop[i]))).length > 14;
    }, again).catch(() => false);
    const front = async () => send({ cover: true, y: 0, wide: WIDE, high: HIGH, scale: SHARP }, await take(95));
    await shown(false);
    await front();
    // bars and buttons that stay in place are shown once; something fixed that fills the screen is part of the design
    const bars = () => page.evaluate(() => {
      for (const e of document.querySelectorAll('body *')) {
        const s = getComputedStyle(e), r = e.getBoundingClientRect();
        if (r.height < innerHeight * .6 && (s.position === 'fixed' || (s.position === 'sticky' && r.top <= 24 && r.height < innerHeight * .25))) { e.style.setProperty('visibility', 'hidden', 'important'); e.setAttribute('data-shot-hid', ''); }
      }
    });
    if (filmed) {   // once down the page in small steps, a picture at each; then the best ones are sent. Drawing takes most of the time, so no place is visited twice
      const list = [], start = Date.now(), to = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), scale = LONGEST / SCREENS / HIGH;
      await sharp(scale); await hold(true);
      for (let y = 0; ;) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), Math.round(y));
        if (y) await bars();
        await sleep(250);
        const picture = await take(90);
        list.push({ y: Math.round(y), picture, look: await page.evaluate(small, picture.toString('base64')) });
        const spent = Date.now() - start, left = Math.floor((end - Date.now()) / (spent / list.length));   // how many more there is time for
        if (y >= to || left < 1) break;
        y = Math.min(to, y + Math.max(HIGH * .3, (to - y) / left));
      }
      const best = stills(list, HIGH, SCREENS);
      best.forEach(({ picture }, i) => send({ y: i * HIGH, wide: WIDE, high: HIGH, scale }, picture));
      return { cut: list.at(-1).y < to };
    }
    await sharp(1);
    const parts = await page.evaluate(plan), long = parts.reduce((sum, p) => sum + (p.run ? p.run.to - p.run.from : 0), 0);
    const pieces = [];   // where to stand, and which strip of the screen to take there
    for (const p of parts) {
      if (p.run) {
        const stops = await page.evaluate(scenes, p.run, 1000 + 8000 * (p.run.to - p.run.from) / long), { from, to, at: top, high } = p.run;
        pieces.push(...(stops.length ? stops.map((at) => ({ at, top, high })) : [{ at: Math.round((from + to) / 2), top, high, bare: true }]));   // no text or picture in it: maybe a drawing, maybe only a change of colour
        continue;
      }
      const high = p.bottom - p.top;
      if (high > HIGH && high < HIGH * 1.7) { for (let y = p.top; y < p.bottom - 1; y += HIGH) pieces.push({ at: Math.round(p.top + (high - HIGH) / 2), y, high: Math.min(HIGH, p.bottom - y), shift: true }); continue; }   // stands still for the whole section, so what moves with the scrolling fits together
      for (let y = p.top; y < p.bottom - 1; y += HIGH) {
        const left = Math.min(HIGH, p.bottom - y), at = Math.max(0, Math.round(y - (HIGH - left) * (high > HIGH ? 1 : .5)));   // a section lower than the screen stands in the middle of it
        pieces.push({ at, y, high: left });
      }
    }
    let total = 0, cut = false;   // cut: the page went on, but the time or the length was up
    const kept = pieces.filter((p) => { if (cut || total + p.high > SCREENS * HIGH) { cut = true; return false; } total += p.high; return true; });
    const less = Math.max(1, Math.min(SHARP, LONGEST / total));   // only the pixels the tall picture can hold
    await sharp(less);
    let y = 0;
    for (const [i, p] of kept.entries()) {
      if (i && Date.now() > end) { cut = true; break; }
      await settle(p.at, i ? 400 : 600);
      if (i) await bars();
      const from = await page.evaluate(async (y, shift, flow) => {
        const body = document.body.style, by = shift ? Math.round(y - scrollY) : 0;
        body.translate = by ? `0 ${-by}px` : '';
        // what moves without end, such as a running line of text, stands still while neighbouring pieces are taken
        for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().iterations === Infinity) { if (flow && a.playState === 'running') { a.pause(); a.shot = true; } else if (!flow && a.shot) { a.play(); a.shot = false; } }
        if (by) await new Promise((r) => setTimeout(r, 350));
        return { scroll: scrollY, by };
      }, p.y, !!p.shift, p.y !== undefined), top = Math.max(0, Math.round(p.y === undefined ? p.top : p.y - from.scroll - from.by)), high = Math.min(Math.round(p.high), HIGH - top);
      if (high < 4) continue;
      const picture = await take(90, { x: 0, y: from.scroll + top, width: WIDE, height: high });
      if (p.bare && picture.length < WIDE * high * less * less * .03) continue;   // an empty screen
      send({ y, wide: WIDE, high, scale: less }, picture);
      y += high;
    }
    // the loading screen was still there when the cover was taken: take it again, with the bars that stay in place
    if (Date.now() < end) {
      await page.evaluate(() => {
        document.body.style.translate = '';
        for (const e of document.querySelectorAll('[data-shot-hid]')) e.style.removeProperty('visibility');
        for (const a of document.getAnimations()) if (a.shot) { a.play(); a.shot = false; }
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await sleep(300);
      if (await shown(true)) { await sharp(SHARP); await settle(0, 700); await front(); }
    }
    return { cut };
  } catch (e) {
    if (Date.now() < end + 5500 || e.status) throw e;
    return { cut: true };
  } finally {
    clearTimeout(stop);
    await browser?.close().catch(() => {});
    gate.close();
    busy = false;
  }
}
