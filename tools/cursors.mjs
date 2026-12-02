#!/usr/bin/env node
/**
 * The desktop cursor set, drawn as solid, readable shapes:
 *   resting  a bold pointer arrow, white with an ink outline and a yellow hard shadow, like a sticker
 *   links    a pointing hand, yellow
 *   pressed  the same hand, smaller and orange
 *   grab     an open hand, and a closed fist while it is held
 * Every shape has a white halo around its ink outline, so it reads on white, black, blue, red and yellow pages alike.
 * Draws SVG sources into art-source/cursor/ and renders PNGs (1x and 2x) into assets/cursor/.
 * Needs Google Chrome (used headless to rasterise) and ImageMagick. No npm packages.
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
export const INK = '#15131a';
export const YELLOW = '#ffc414';
export const ORANGE = '#ff4b2b';
const CREAM = '#fffaf0';

/* The arrow: tip at the top left, a rounded tail. Drawn on the 32 board. */
const ARROW = 'M5 3.5 5 24.5 10.2 20 13.6 27.4 17.6 25.6 14.2 18.4 21.2 18.2Z';
/* The hands, drawn upright on the same board and then turned so the finger points up and left. */
const HAND = {
  point: 'M11 17V6.2a2.6 2.6 0 0 1 5.2 0V14c.5-2.2 4.6-2 4.8.4.8-1.8 4.4-1.4 4.4 1.2v4.6c0 5-3.2 8.4-8 8.4h-2.2c-2.6 0-4.4-1.2-6-3.4l-3.4-5c-1.7-2.7 1.6-4.9 3.8-2.6L11 19.4V17',
  grab: 'M9 19V10.5a2.2 2.2 0 0 1 4.4 0V8a2.2 2.2 0 0 1 4.4 0v2a2.2 2.2 0 0 1 4.4 0v3a2.2 2.2 0 0 1 4.3 0v8c0 5-3.4 8-8.2 8h-1.8c-3 0-5-1.4-6.6-4l-3-5c-1.4-2.6 1.6-4.4 3.4-2.2L9 20',
  held: 'M9 20v-5.5a2.2 2.2 0 0 1 4.4 0a2.2 2.2 0 0 1 4.4 0a2.2 2.2 0 0 1 4.4 0a2.2 2.2 0 0 1 4.3 0V21c0 5-3.4 8-8.2 8h-1.8c-3 0-5-1.4-6.6-4l-1.8-3c-1.4-2.6 1.4-4.2 3.1-2.2L9 21'
};

/* tip: the point of the shape that clicks; at: where that point lands; spot: the pixel the browser treats as the click */
export const CURSORS = {
  point: { d: ARROW, tip: [5, 3.5], at: [5, 4.5], turn: 0, size: 1, fill: CREAM, shadow: YELLOW, spot: [5, 4], fallback: 'auto' },
  snap: { d: HAND.point, tip: [13.6, 3.6], at: [6.5, 5.5], turn: -30, size: 0.92, fill: YELLOW, spot: [6, 5], fallback: 'pointer' },
  press: { d: HAND.point, tip: [13.6, 3.6], at: [8, 7.5], turn: -22, size: 0.78, fill: ORANGE, spot: [7, 7], fallback: 'pointer' },
  grab: { d: HAND.grab, tip: [16, 18], at: [16, 16], turn: -6, size: 0.88, fill: CREAM, spot: [16, 16], fallback: 'grab' },
  held: { d: HAND.held, tip: [16, 20], at: [16, 17], turn: -6, size: 0.82, fill: ORANGE, spot: [16, 16], fallback: 'grabbing' }
};

/* White halo, ink outline, fill: the shape reads on any colour. An optional hard shadow sits behind. */
export function svg({ d, tip, at, turn, size, fill, shadow }) {
  const place = `translate(${at}) rotate(${turn}) scale(${size}) translate(${-tip[0]} ${-tip[1]})`;
  const round = 'stroke-linejoin="round" stroke-linecap="round"';
  const stroke = (colour, width, f = 'none') => `<path d="${d}Z" fill="${f}" stroke="${colour}" stroke-width="${width / size}" ${round}/>`;
  const body = [stroke('#fff', 6.4, '#fff'), stroke(INK, 3.6, INK), stroke(fill, 0.01, fill)].join('') ;
  const inner = `<path d="${d}Z" fill="${fill}"/>`;
  const shade = shadow ? `<g transform="translate(2.2 2.4)">${stroke(INK, 3.6, INK)}${stroke(shadow, 0.01, shadow)}</g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="${place}">${shade}${body}${inner}</g></svg>`;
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
