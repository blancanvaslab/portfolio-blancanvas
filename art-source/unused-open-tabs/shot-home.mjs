#!/usr/bin/env node
/**
 * Takes the pictures of the Blancanvas homepage that "Open Tabs" shows on the monitor.
 * Needs Google Chrome (headless), ImageMagick and the local server (`node tools/serve.mjs`) running. No npm packages.
 *
 *   node tools/shot-home.mjs
 *
 * Writes assets/screen/home-desktop.webp and assets/screen/home-mobile.webp. Run it again after the homepage changes.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_ = process.env.SITE || 'http://localhost:4173/';
const work = join(tmpdir(), 'blancanvas-shots');
mkdirSync(work, { recursive: true });
mkdirSync(join(ROOT, 'assets/screen'), { recursive: true });

const shots = [
  { name: 'home-desktop', w: 1440, h: 900, scale: 1.5 },
  { name: 'home-mobile', w: 500, h: 960, scale: 1.6 }
];
for (const s of shots) {
  const png = join(work, `${s.name}.png`);
  // The virtual time budget lets the loading screen run its course before the picture is taken.
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${s.w},${s.h}`, `--force-device-scale-factor=${s.scale}`,
    '--virtual-time-budget=15000', `--screenshot=${png}`, `${URL_}?shot=${Date.now()}`], { stdio: 'ignore' });
  execFileSync('magick', [png, '-quality', '84', join(ROOT, `assets/screen/${s.name}.webp`)]);
  console.log('wrote', `assets/screen/${s.name}.webp`);
}
