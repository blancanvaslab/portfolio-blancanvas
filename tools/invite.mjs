#!/usr/bin/env node
/**
 * Finish the "come in" pose: remove the pink rim light left along its edges, then set it on a canvas
 * whose feet line up with the standing pose, so the two can be swapped in place.
 *
 *   node tools/invite.mjs art-source/blan-invite.jpg assets/mascot/invite.webp
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error('usage: invite.mjs <in.jpg> <out.webp>'); process.exit(1); }

const MAX = 1 << 28;
// cut the background away first, then rework that file in place
const cut = output;
execFileSync('node', [fileURLToPath(new URL('./cutout.mjs', import.meta.url)), 'pose', input, cut]);
const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', cut]).toString().split(' ').map(Number);
const px = execFileSync('magick', [cut, '-depth', '8', 'rgba:-'], { maxBuffer: MAX });

const R = 18;
const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || px[(y * w + x) * 4 + 3] < 128;
const nearEdge = (x, y) => {
  for (let d = 2; d <= R; d += 2) if (clear(x - d, y) || clear(x + d, y) || clear(x, y - d) || clear(x, y + d)) return true;
  return false;
};
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = (y * w + x) * 4;
  const spill = Math.min(px[i], px[i + 2]) - px[i + 1] - 6;
  if (px[i + 3] && spill > 0 && nearEdge(x, y)) { px[i] -= spill; px[i + 2] -= spill; }
}
// Standing pose: 941 x 1672 with the feet centred at 472. Here the feet sit 321px in, after scaling.
execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', '-resize', 'x1672', '-background', 'none',
  '-gravity', 'northwest', '-extent', '1034x1672-151+0', '-quality', '88', '-define', 'webp:alpha-quality=95', output],
  { input: px, maxBuffer: MAX });
console.log('wrote', output);
