/* Renders the pictures of the "Build Your Brief" service cards: art-source/brief/cards.html -> assets/services/brief/<name>.webp (720 x 900; Stories 720 x 1280).
   Run: node tools/brief-cards.mjs   (needs Google Chrome; the fonts come from Google Fonts) */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, 'assets/services/brief'), port = 9431;
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'brief-'))}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break; } catch {} await sleep(250); }
  const url = new URL('../art-source/brief/cards.html', import.meta.url).href;
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
  const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 2220, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url }); await sleep(2500);
  const broken = await run(`(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src); })()`);
  if (broken.length) throw new Error(`Pictures that did not load: ${broken.join(', ')}`);
  const boxes = await run(`[...document.querySelectorAll('.c')].map((c) => { const r = c.getBoundingClientRect(); return { id: c.id, x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })`);
  mkdirSync(out, { recursive: true });
  for (const { id: name, ...clip } of boxes) {
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 84, captureBeyondViewport: true, clip: { ...clip, scale: 1 } });
    writeFileSync(join(out, `${name}.webp`), Buffer.from(shot.data, 'base64'));
  }
  console.log(`${boxes.length} pictures written to assets/services/brief/`);
} finally { chrome.kill(); }
process.exit(0);
