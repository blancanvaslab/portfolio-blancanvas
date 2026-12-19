#!/usr/bin/env node
/**
 * Takes the pictures of the real websites shown in "Web Chapters".
 * It opens each address in headless Google Chrome at 1440 x 900, lets the loading screen finish (or presses its Skip button), then
 * scrolls down one screen at a time, photographs each screen and joins them into one tall picture of the homepage as a visitor sees it.
 * Buttons and bars fixed to the window are hidden after the first screen, so they are not repeated all the way down.
 * Needs Google Chrome and ImageMagick. No npm packages (it uses the WebSocket built into Node).
 *
 *   node tools/shot-sites.mjs                 all the sites below
 *   node tools/shot-sites.mjs pigogo          just one, by name
 *
 * Writes assets/chapters/<name>.webp at twice the screen width (SCALE=1 for a lighter, softer picture). Run it again whenever one of the sites changes.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9333;
const SCREENS = Number(process.env.SCREENS || 6);
const SCALE = Number(process.env.SCALE || 2);   // pixels per screen pixel: 2 keeps the pictures sharp on retina screens (and when they are tilted or scaled)

const SITES = [
  { name: 'cuthief', url: 'https://cuthief.xyz/' },
  { name: 'pigogo', url: 'https://pigogo.xyz/' },
  { name: 'slownobi', url: 'https://slownobi.xyz/' },
  { name: 'chickenrekt', url: 'https://chickenrekt.xyz/' },
  { name: 'doomspy', url: 'https://doomspy.xyz/' }
];
const only = process.argv[2];
const todo = SITES.filter((s) => !only || s.name === only);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), 'blancanvas-sites-'));
mkdirSync(join(ROOT, 'assets/chapters'), { recursive: true });

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(work, 'profile')}`, '--hide-scrollbars', '--no-first-run',
  // software WebGL, so sites that draw on a canvas can start in the headless browser
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => chrome.kill());

async function ready() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}

async function open(url) {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  const t = await r.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const waiting = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } else if (d.method) events.push(d.method);
  };
  const send = (method, params = {}) => new Promise((res) => { const n = ++id; waiting.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: SCALE, mobile: false });
  await send('Page.navigate', { url });
  for (let i = 0; i < 80 && !events.includes('Page.loadEventFired'); i++) await sleep(250);
  return { send, run, close: () => { ws.close(); fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {}); } };
}

await ready();
for (const site of todo) {
  console.log('photographing', site.url);
  const page = await open(site.url);
  // the loading screen: press Skip if there is one, otherwise give it time
  await sleep(1500);
  const skipped = await page.run(`(() => { const b = [...document.querySelectorAll('button,a')].find((x) => /skip/i.test(x.textContent || '')); if (b) { b.click(); return true; } return false; })()`);
  await sleep(skipped ? 4500 : 9000);
  const files = [];
  let last = -1;
  for (let i = 0; i < SCREENS; i++) {
    await page.run(`window.scrollTo({ top: ${i * 900}, behavior: 'instant' })`);
    await sleep(1600);
    const y = await page.run('Math.round(window.scrollY)');
    if (i > 0 && y <= last) break; // the end of the page
    last = y;
    if (i > 0) await page.run(`document.querySelectorAll('body *').forEach((e) => { if (getComputedStyle(e).position === 'fixed') e.style.visibility = 'hidden'; })`);
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    const file = join(work, `${site.name}-${i}.png`);
    writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
    files.push(file);
  }
  page.close();
  const out = join(ROOT, `assets/chapters/${site.name}.webp`);
  execFileSync('magick', [...files, '-append', '-resize', `${1280 * SCALE}x`, '-quality', '82', out]);
  console.log('  wrote', `assets/chapters/${site.name}.webp`, `(${files.length} screens)`);
}
chrome.kill();
process.exit(0);
