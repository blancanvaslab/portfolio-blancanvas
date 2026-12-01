#!/usr/bin/env node
/**
 * The desktop cursor set: a hand drawn as one chunky outline, neon lime over ink,
 * so it stands out on white, black, blue, red and yellow pages alike.
 * Draws SVG sources into art-source/cursor/ and renders PNGs (1x and 2x) into assets/cursor/.
 * Needs Google Chrome (used headless to rasterise). No npm packages.
 *
 *   node tools/cursors.mjs            render the PNGs
 *   node tools/cursors.mjs sheet.png  also render a large preview on test colours
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const LIME = '#ccff00';
const INK = '#15131a';

/* Shapes are drawn upright on a 32 x 32 board, then turned so the finger points up and left. */
const HAND = {
  // index finger up, three folded knuckles, a thumb that curls back into the palm
  point: ['M11 17V6.2a2.6 2.6 0 0 1 5.2 0V14c.5-2.2 4.6-2 4.8.4.8-1.8 4.4-1.4 4.4 1.2v4.6c0 5-3.2 8.4-8 8.4h-2.2c-2.6 0-4.4-1.2-6-3.4l-3.4-5c-1.7-2.7 1.6-4.9 3.8-2.6L11 19.4V17'],
  // all fingers open, ready to take hold
  grab: ['M9 19V10.5a2.2 2.2 0 0 1 4.4 0V8a2.2 2.2 0 0 1 4.4 0v2a2.2 2.2 0 0 1 4.4 0v3a2.2 2.2 0 0 1 4.3 0v8c0 5-3.4 8-8.200 8h-1.800c-3 0-5-1.400-6.600-4l-3-5c-1.4-2.600 1.600-4.400 3.400-2.200L9 20'],
  // a closed fist
  held: ['M9 20v-5.500a2.200 2.200 0 0 1 4.400 0a2.200 2.200 0 0 1 4.400 0a2.200 2.200 0 0 1 4.400 0a2.200 2.200 0 0 1 4.300 0V21c0 5-3.400 8-8.200 8h-1.800c-3 0-5-1.400-6.600-4l-1.800-3c-1.400-2.600 1.400-4.200 3.100-2.200L9 21']
};

/* turn: rotate about the fingertip; at: where that tip lands; spot: the pixel that does the clicking */
export const CURSORS = {
  point: { d: HAND.point, tip: [13.6, 3.6], at: [5, 5], turn: -32, size: 0.99, spot: [4, 4], fallback: 'auto' },
  snap: { d: HAND.point, tip: [13.6, 3.6], at: [11, 11], turn: -32, size: 0.76, spot: [10, 10], fallback: 'pointer', sparks: ['M6.800 9.600 2.600 8.400', 'M8 6.600 5.200 3.600', 'M11.4 5.6 11.2 2.2'] },
  press: { d: HAND.point, tip: [13.6, 3.6], at: [11.5, 11.5], turn: -24, size: 0.68, spot: [10, 10], fallback: 'pointer', fill: LIME, sparks: ['M6.4 11 2.2 10.6', 'M7 6.8 3.6 3.4', 'M11.8 5.8 12.4 2'] },
  grab: { d: HAND.grab, tip: [16, 18], at: [16, 16], turn: -6, size: 0.9, spot: [16, 16], fallback: 'grab' },
  held: { d: HAND.held, tip: [16, 20], at: [16, 17], turn: -6, size: 0.9, spot: [16, 16], fallback: 'grabbing', fill: LIME }
};

/* Ink first and wide, lime on top and narrower: every line gets a dark edge on both sides. */
export function svg({ d, tip, at, turn, size, sparks = [], fill }) {
  const place = `translate(${at}) rotate(${turn}) scale(${size}) translate(${-tip[0]} ${-tip[1]})`;
  const stroke = (paths, colour, width, extra = '') => paths
    .map((p) => `<path d="${p}" fill="none" stroke="${colour}" stroke-width="${width}" ${extra}/>`).join('');
  const round = 'stroke-linecap="round" stroke-linejoin="round"';
  const hand = [
    // a faint white body keeps the outline readable over busy artwork
    d.map((p) => `<path d="${p}Z" fill="${fill || '#fff'}" fill-opacity="${fill ? 0.92 : 0.55}"/>`).join(''),
    stroke(d, INK, 4.9 / size, round),
    stroke(d, LIME, 2.2 / size, round)
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="${place}">${hand}</g>${stroke(sparks, INK, 4.4, round)}${stroke(sparks, LIME, 2, round)}</svg>`;
}

const shoot = (html, out, width, height, scale) => {
  const page = join(tmpdir(), 'blancanvas-cursor.html');
  writeFileSync(page, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--force-device-scale-factor=${scale}`, `--window-size=${width},${height}`, `--screenshot=${out}`, pathToFileURL(page).href], { stdio: 'ignore' });
};

mkdirSync(`${ROOT}art-source/cursor`, { recursive: true });
mkdirSync(`${ROOT}assets/cursor`, { recursive: true });
for (const [name, shape] of Object.entries(CURSORS)) {
  const source = svg(shape);
  writeFileSync(`${ROOT}art-source/cursor/${name}.svg`, source);
  for (const scale of [1, 2]) {
    // headless windows have a minimum size, so render in the corner of a larger one and crop
    const big = `${ROOT}assets/cursor/${name}${scale > 1 ? '@2x' : ''}.png`;
    shoot(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${source}`, big, 600, 600, scale);
    execFileSync('magick', [big, '-crop', `${32 * scale}x${32 * scale}+0+0`, '+repage', '-strip', big]);
  }
}
if (process.argv[2]) {
  const backs = ['#fffefb', '#15131a', '#2845f0', '#f71124', '#ffc414', '#17a862'];
  const row = (c) => `<div style="display:flex;background:${c}">${Object.values(CURSORS)
    .map((s) => svg(s).replace('width="32" height="32"', 'width="128" height="128" style="margin:8px"') + svg(s).replace('<svg ', '<svg style="margin:56px 12px" ')).join('')}</div>`;
  shoot(`<style>body{margin:0}</style>${backs.map(row).join('')}`, process.argv[2], 1000, 864, 1);
}
console.log('cursors:', Object.keys(CURSORS).join(', '));
