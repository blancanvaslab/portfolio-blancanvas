/* Screenshots of a website for a Web project: the first screen, and the whole page. The site is opened in a real browser and scrolled one screen at a time,
   as a visitor sees it, so parts that only appear on scroll are there too; the screens are then joined into one tall picture.
   On Vercel the browser comes from @sparticuz/chromium (only in the function api/shot.mjs); on a computer it is the Chrome installed there.
   Everything the browser loads goes through a small proxy that refuses private addresses, so a page cannot reach the server's own network. */
import { createServer, request } from 'node:http';
import { lookup } from 'node:dns/promises';
import { BlockList, connect, isIP } from 'node:net';
import { tmpdir } from 'node:os';

const WIDE = 1280, HIGH = 800, SHARP = 2, SCREENS = 15, LONGEST = 16000;   // a WebP is at most 16383 pixels long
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

async function start(port) {
  const { default: puppeteer } = await import('puppeteer-core');
  const flags = [`--proxy-server=http://127.0.0.1:${port}`, '--proxy-bypass-list=<-loopback>', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--hide-scrollbars', '--mute-audio'];
  if (!process.env.VERCEL) {
    const own = process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' };
    return puppeteer.launch({ ...own, headless: true, args: flags })
      .catch(() => fail('Google Chrome tidak ditemukan di komputer ini.', 503));
  }
  const { default: chromium } = await import('@sparticuz/chromium');
  const executablePath = await chromium.executablePath(), { PATH, LD_LIBRARY_PATH, FONTCONFIG_PATH } = process.env;
  const args = chromium.args.filter((a) => !/disable-web-security|allow-running-insecure/.test(a));
  return puppeteer.launch({ executablePath, headless: 'shell', args: [...args, ...flags], env: { PATH, LD_LIBRARY_PATH, FONTCONFIG_PATH, HOME: tmpdir() } });   // none of the server's secrets
}

/* Joins the screens in a canvas (a browser repeats the top of a page in a screenshot taller than 8192 pixels) and saves it as WebP:
   the best quality that stays under the limit, and only when even the lowest one does not fit, fewer pixels. */
async function join(table, screens, most, late) {   // late: from then on there is no time to try the higher qualities
  const height = screens.at(-1).y + HIGH;
  for (let scale = Math.min(SHARP, LONGEST / height), least = 0; ; scale *= Math.min(.95, Math.sqrt(most / least) * .97)) {
    const size = await table.evaluate(async (list, wide, high, tall, by) => {
      const c = window.sheet = document.createElement('canvas'), pen = c.getContext('2d', { willReadFrequently: true });
      c.width = Math.round(wide * by); c.height = Math.round(tall * by); pen.imageSmoothingQuality = 'high';
      for (const { y, data } of list) { const i = new Image(); i.src = `data:image/jpeg;base64,${data}`; await i.decode(); pen.drawImage(i, 0, Math.round(y * by), c.width, Math.round(high * by)); }
      return { width: c.width, height: c.height };
    }, screens, WIDE, HIGH, height, scale);
    for (const quality of Date.now() > late ? [.72] : [.86, .74]) {
      const data = await table.evaluate((q) => window.sheet.toDataURL('image/webp', q), quality), bytes = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
      if (bytes.length <= most || scale < .5) return { bytes, ...size };
      least = bytes.length;
    }
  }
}

let busy = false;
export async function shoot(address, limits) {
  const url = await checkAddress(address);
  if (busy) fail('Masih mengambil screenshot lain. Coba lagi sebentar.', 429);
  busy = true;
  const end = Date.now() + 30000, gate = await proxy();
  let browser;
  try {
    browser = await start(gate.port);
    const page = await browser.newPage();
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.setViewport({ width: WIDE, height: HIGH, deviceScaleFactor: SHARP });
    let answer;
    try { answer = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 }); } catch { fail('Website tidak bisa dibuka. Cek apakah link-nya bisa dibuka di browser kamu.'); }
    if (answer && answer.status() >= 400) fail(answer.status() >= 500 ? `Website ini sedang error (kode ${answer.status()}). Coba lagi setelah website-nya normal.` : `Website menolak dibuka otomatis (kode ${answer.status()}). Ambil screenshot-nya manual, lalu upload.`);
    await page.waitForNetworkIdle({ idleTime: 700, concurrency: 2, timeout: 8000 }).catch(() => {});
    // a loading screen: press its Skip button if there is one, then wait until nothing covers the page any more; a page that keeps moving is not waited for
    await sleep(800);
    await page.evaluate(() => { [...document.querySelectorAll('button, a')].find((x) => /\bskip\b/i.test(x.textContent) && !/content|main|nav|menu/i.test(x.textContent) && x.textContent.trim().length < 30)?.click(); }).catch(() => {});
    const look = () => page.screenshot({ type: 'jpeg', quality: 20, encoding: 'base64' });
    for (let before = await look(), from = Date.now(); Date.now() - from < 7000;) {
      await sleep(500);
      const now = await look(), still = now === before; before = now;
      const covered = await page.evaluate(() => {
        for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) { const b = e.getBoundingClientRect(); if (getComputedStyle(e).position === 'fixed' && b.width >= innerWidth * .95 && b.height >= innerHeight * .95) return true; }
        return document.documentElement.scrollHeight <= innerHeight + 2;   // a page that cannot be scrolled yet
      }).catch(() => true);
      if (still || (!covered && Date.now() - from > 1800)) break;
    }
    // once down the page in quick steps, so lazy pictures start loading and parts that appear on scroll begin to appear
    await page.evaluate(async (high, most) => {
      for (let y = 0; y < Math.min(most, document.documentElement.scrollHeight); y += high) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 70)); }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, HIGH, SCREENS * HIGH);
    const screens = [];
    let cut = true;   // the page went on, but the time or the length was up
    for (let i = 0; i < SCREENS && (!i || Date.now() < end); i++) {
      const last = screens.at(-1);
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), last ? last.from + HIGH : 0);
      await sleep(450);
      await page.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 1200)), Promise.all([...document.images].filter((i) => { const b = i.getBoundingClientRect(); return !i.complete && b.bottom > 0 && b.top < innerHeight; }).map((i) => new Promise((r) => { i.onload = i.onerror = r; })))]).then(() => {}));
      const [from, bottom] = await page.evaluate(() => [Math.round(window.scrollY), window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2]);
      if (last && from <= last.from) { cut = false; break; }   // the end of the page
      // bars and buttons that stay in place are shown once; something fixed that fills the screen is part of the design
      if (i) await page.evaluate(() => {
        for (const e of document.querySelectorAll('body *')) {
          const s = getComputedStyle(e), r = e.getBoundingClientRect();
          if (r.height < innerHeight * .6 && (s.position === 'fixed' || (s.position === 'sticky' && r.top <= 24 && r.height < innerHeight * .25))) e.style.setProperty('visibility', 'hidden', 'important');
        }
      });
      // a page that grows while it is scrolled jumps further than one screen: the next picture still follows right after the last one
      screens.push({ from, y: last ? last.y + Math.min(HIGH, from - last.from) : 0, data: await page.screenshot({ type: 'jpeg', quality: 95, encoding: 'base64', optimizeForSpeed: true }) });
      if (bottom) { cut = false; break; }
    }
    await page.close();
    const table = await browser.newPage(), home = await join(table, screens.slice(0, 1), limits.picture, end + 8000);
    return { home, full: await join(table, screens, limits.page, end + 8000), cut };
  } finally {
    await browser?.close().catch(() => {});
    gate.close();
    busy = false;
  }
}
