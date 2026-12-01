#!/usr/bin/env node
/**
 * Recolour the loading screen stickers: tomato, ink and cream lead, with only a touch of blue
 * left (the pencil's eraser and the squeeze of paint). Each gets a thin ink edge so its cream
 * border still reads on the cream lockers.
 *
 *   node tools/slaps.mjs <folder with the cut-out s1..s6.webp> assets/loader
 */
import { execFileSync } from 'node:child_process';

const [from, to] = process.argv.slice(2);
if (!from || !to) { console.error('usage: slaps.mjs <cutoutDir> <outDir>'); process.exit(1); }

const MAX = 1 << 28;
const COLOUR = { ink: [21, 19, 26], blue: [40, 69, 240], red: [255, 75, 43], cream: [255, 244, 220] };
// what each colour in the generated artwork becomes, by height on the sticker (0 = top)
const STICKERS = [
  ['pencil', (y) => (y < 0.3 ? { blue: 'red', red: 'blue' } : { blue: 'red', red: 'cream' })],
  ['tube', (y) => (y < 0.37 ? { blue: 'red', red: 'blue' } : { blue: 'red', red: 'cream' })],
  // cap on top, glasses below: a tomato cap with an ink brim, ink frames
  ['cap', (y) => (y < 0.54 ? { blue: 'red', red: 'ink' } : { blue: 'ink' })],
  ['pad', () => ({ blue: 'red', red: 'cream' })],
  ['plane', () => ({ blue: 'red' })],
  ['bolt', () => ({ blue: 'red', red: 'cream' })]
];

STICKERS.forEach(([name, map], n) => {
  const input = `${from}/s${n + 1}.webp`;
  const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', input]).toString().split(' ').map(Number);
  const px = execFileSync('magick', [input, '-depth', '8', 'rgba:-'], { maxBuffer: MAX });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (!px[i + 3]) continue;
    let best = 'ink', near = Infinity;
    for (const [key, c] of Object.entries(COLOUR)) {
      const d = (c[0] - px[i]) ** 2 + (c[1] - px[i + 1]) ** 2 + (c[2] - px[i + 2]) ** 2;
      if (d < near) { near = d; best = key; }
    }
    px.set(COLOUR[map(y / h)[best] || best], i);
  }
  execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', '-bordercolor', 'none', '-border', '14',
    '(', '+clone', '-alpha', 'extract', '-morphology', 'Dilate', 'Disk:7', '-background', '#15131a', '-alpha', 'shape', ')',
    '+swap', '-compose', 'over', '-composite', '-resize', '380x380>', '-strip', '-quality', '88', '-define', 'webp:alpha-quality=95',
    `${to}/${name}.webp`], { input: px, maxBuffer: MAX });
});
console.log('stickers:', STICKERS.map((s) => s[0]).join(', '));
