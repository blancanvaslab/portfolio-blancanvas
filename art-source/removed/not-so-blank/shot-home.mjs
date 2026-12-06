#!/usr/bin/env node
/**
 * Photographs the real Blancanvas homepage for the "Not So Blank Anymore." section.
 * With the site running (node tools/serve.mjs) it opens http://localhost:4173 in headless Google Chrome at 1440 x 900, lets the
 * loading screen finish and takes:
 *   assets/notblank/home.webp    the whole first screen exactly as a visitor sees it (the final reveal on the laptop)
 *   assets/notblank/blank.webp   the same screen with everything taken off: the empty artboard (the start of the story)
 *   assets/notblank/layers.webp  each piece of the homepage on its own, with a transparent background, packed in one picture
 *   assets/notblank/layers.json  where each piece sits in that picture, and where it sits on the screen
 * Needs Google Chrome and ImageMagick. No npm packages.   Usage: node tools/shot-home.mjs [url]
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'assets/notblank');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_ = process.argv[2] || 'http://localhost:4173/?shot=1';
const PORT = 9334;
const W = 1440, H = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), 'blancanvas-home-'));
mkdirSync(OUT, { recursive: true });

// the pieces, in the order they will land: name, selector, padding around it (room for its shadow), and optionally a child to leave out
// (the arch is photographed without Blan and his bubble, which are their own pieces, so the story can bring them in one by one)
const PIECES = [
  ['nav', '.topbar', 6], ['chip', '.hero-chip', 8], ['hello', '.hello-left', 10], ['creativity', '.hello-right', 14],
  ['arch', '.entrance', 6, '.hero-mascot'], ['mascot', '#heroBlan', 8], ['bubble', '#heroBubble', 10], ['body', '.hero-body', 6], ['go', '.hero-go', 14], ['swatch', '#heroSwatch', 14], ['note', '#heroNote', 14], ['dock', '#dock', 14]
];

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(work, 'profile')}`, '--hide-scrollbars', '--no-first-run',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => chrome.kill());
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch { /* not yet */ } await sleep(250); }

const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map(); const events = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } else if (d.method) events.push(d.method); };
const send = (method, params = {}) => new Promise((res) => { const n = ++id; waiting.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shoot = async (file, clip, transparent) => {
  await send('Emulation.setDefaultBackgroundColorOverride', transparent ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  writeFileSync(file, Buffer.from(r.result.data, 'base64'));
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL_ });
for (let i = 0; i < 80 && !events.includes('Page.loadEventFired'); i++) await sleep(250);
await sleep(1500);
await run(`(() => { const b = document.querySelector('#loader button'); if (b) b.click(); })()`);
await sleep(9000);
await run(`document.getElementById('loader')?.remove(); window.scrollTo(0, 0)`);
await sleep(1200);

// 1 · the whole screen as it is
await shoot(join(work, 'home.png'));

// where every piece is
const rects = JSON.parse(await run(`JSON.stringify(${JSON.stringify(PIECES)}.map(([name, sel, pad]) => {
  const e = document.querySelector(sel); const r = e.getBoundingClientRect();
  const x = Math.max(0, Math.floor(r.left - pad)), y = Math.max(0, Math.floor(r.top - pad));
  return { name, x, y, w: Math.min(${W}, Math.ceil(r.right + pad)) - x, h: Math.min(${H}, Math.ceil(r.bottom + pad)) - y, ix: Math.round(r.left) - x, iy: Math.round(r.top) - y, iw: Math.round(r.width), ih: Math.round(r.height) };
}))`));

// the logo in the bar: the typed word lands exactly here
const logo = JSON.parse(await run(`JSON.stringify((() => { const r = document.querySelector('.topbar a[href="#canvas"]').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })())`));

// 2 · everything off: the empty artboard (rulers and paper stay)
await run(`(() => { const s = document.createElement('style'); s.id = 'shot-style'; s.textContent = '${PIECES.map((p) => p[1]).join(',')}, #buddy, .cursor, .scroll-cue { visibility: hidden !important; }'; document.head.append(s); })()`);
await sleep(400);
await shoot(join(work, 'blank.png'));

// 3 · each piece alone, on a transparent background
await run(`document.getElementById('shot-style').remove(); (() => {
  const s = document.createElement('style'); s.id = 'shot-solo';
  s.textContent = 'html, body, .hero, .hero::before, .hero::after { background: transparent !important; } body *, .hero * { visibility: hidden !important; } .solo, .solo * { visibility: visible !important; } .hero::before, .hero::after { display: none !important; }';
  document.head.append(s); })()`);
for (const r of rects) {
  const sel = PIECES.find((p) => p[0] === r.name)[1];
  const leave = PIECES.find((p) => p[0] === r.name)[3];
  await run(`document.querySelectorAll('.solo').forEach((e) => e.classList.remove('solo')); document.getElementById('shot-leave')?.remove(); (() => { const e = document.querySelector(${JSON.stringify(sel)}); e.classList.add('solo'); let p = e.parentElement; while (p) { p.classList.add('solo-up'); p = p.parentElement; } })()`);
  if (leave) await run(`(() => { const s = document.createElement('style'); s.id = 'shot-leave'; s.textContent = '.solo ${leave}, .solo ${leave} * { visibility: hidden !important; }'; document.head.append(s); })()`);
  await sleep(250);
  await shoot(join(work, `${r.name}.png`), { x: r.x, y: r.y, width: r.w, height: r.h }, true);
}
ws.close(); chrome.kill();

// the real pictures
execFileSync('magick', [join(work, 'home.png'), '-quality', '82', join(OUT, 'home.webp')]);
execFileSync('magick', [join(work, 'blank.png'), '-quality', '82', join(OUT, 'blank.webp')]);

// pack the pieces in one picture: simple shelves, widest rows first
const ATLAS_W = 1440, GAP = 4;
let x = 0, y = 0, rowH = 0;
const placed = rects.map((r) => {
  if (x + r.w > ATLAS_W) { x = 0; y += rowH + GAP; rowH = 0; }
  const p = { ...r, ax: x, ay: y };
  x += r.w + GAP; rowH = Math.max(rowH, r.h);
  return p;
});
const ATLAS_H = y + rowH;
const args = ['-size', `${ATLAS_W}x${ATLAS_H}`, 'xc:none'];
for (const p of placed) args.push(join(work, `${p.name}.png`), '-geometry', `+${p.ax}+${p.ay}`, '-composite');
args.push('-quality', '86', '-define', 'webp:alpha-quality=100', join(OUT, 'layers.webp'));
execFileSync('magick', args);
writeFileSync(join(OUT, 'layers.json'), JSON.stringify({ screen: { w: W, h: H }, atlas: { w: ATLAS_W, h: ATLAS_H }, logo, pieces: placed }, null, 1) + '\n');
console.log('wrote', placed.length, 'pieces, atlas', ATLAS_W + 'x' + ATLAS_H);
process.exit(0);
