#!/usr/bin/env node
/**
 * Turn the generated pixel-art run cycle into a true sprite strip: every art pixel a clean square,
 * snapped to the loading screen's four colours, the four frames lined up on the cap and the floor.
 *
 *   node tools/runner.mjs art-source/arcade-runner.jpg assets/loader/runner.png
 */
import { execFileSync } from 'node:child_process';

const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error('usage: runner.mjs <in.jpg> <out.png>'); process.exit(1); }

const MAX = 1 << 28;
const PALETTE = [[21, 19, 26], [40, 69, 240], [255, 75, 43], [255, 244, 220]];
const FRAMES = 4;
const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', input]).toString().split(' ').map(Number);
const px = execFileSync('magick', [input, '-depth', '8', 'rgb:-'], { maxBuffer: MAX });
const at = (x, y) => { const i = (y * w + x) * 3; return [px[i], px[i + 1], px[i + 2]]; };
const isBack = ([r, g, b]) => Math.min(r, b) - g > 110;

/* How big is one art pixel? Colour edges pile up on multiples of it. */
const edges = (horizontal) => {
  const n = horizontal ? w : h, other = horizontal ? h : w;
  const score = new Float64Array(n);
  for (let a = 1; a < n; a++) for (let b = 0; b < other; b += 2) {
    const p = horizontal ? at(a, b) : at(b, a), q = horizontal ? at(a - 1, b) : at(b, a - 1);
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 120) score[a]++;
  }
  return score;
};
const fit = (score) => {
  let best = { value: 0 };
  for (let size = 8; size <= 28; size += 0.05) {
    // strength of the periodic part of the edge signal at this size, and its phase
    let re = 0, im = 0;
    for (let x = 0; x < score.length; x++) { const t = 2 * Math.PI * x / size; re += score[x] * Math.cos(t); im += score[x] * Math.sin(t); }
    const value = Math.hypot(re, im);
    if (value > best.value) best = { value, size, offset: ((Math.atan2(im, re) / (2 * Math.PI)) * size + size) % size };
  }
  return best;
};
const gx = fit(edges(true)), gy = fit(edges(false));

const cols = Math.floor((w - gx.offset) / gx.size), rows = Math.floor((h - gy.offset) / gy.size);
const grid = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => {
  // vote among samples from the middle of the cell, ignoring the soft edges
  const votes = [0, 0, 0, 0, 0];
  for (let v = 0.3; v <= 0.71; v += 0.2) for (let u = 0.3; u <= 0.71; u += 0.2) {
    const c = at(Math.min(w - 1, Math.round(gx.offset + (i + u) * gx.size)), Math.min(h - 1, Math.round(gy.offset + (j + v) * gy.size)));
    if (isBack(c)) { votes[4]++; continue; }
    let k = 0, near = Infinity;
    PALETTE.forEach((p, n) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < near) { near = d; k = n; } });
    votes[k]++;
  }
  const winner = votes.indexOf(Math.max(...votes));
  return winner === 4 ? -1 : winner;
}));

/* One box per frame; the cap button (the topmost pixels) is the anchor that must not jitter. */
const frames = Array.from({ length: FRAMES }, (_, f) => {
  const from = Math.floor(cols * f / FRAMES), to = Math.floor(cols * (f + 1) / FRAMES);
  const cells = [];
  for (let j = 0; j < rows; j++) for (let i = from; i < to; i++) if (grid[j][i] >= 0) cells.push([i, j, grid[j][i]]);
  const top = Math.min(...cells.map((c) => c[1]));
  const crown = cells.filter((c) => c[1] <= top + 1).map((c) => c[0]);
  const anchor = Math.round(crown.reduce((a, b) => a + b, 0) / crown.length);
  return { cells, anchor, top, bottom: Math.max(...cells.map((c) => c[1])) };
});
const left = Math.max(...frames.map((f) => f.anchor - Math.min(...f.cells.map((c) => c[0]))));
const right = Math.max(...frames.map((f) => Math.max(...f.cells.map((c) => c[0])) - f.anchor));
// one spare art pixel all round for the extra outline
const fw = left + right + 3, fh = Math.max(...frames.map((f) => f.bottom - f.top)) + 3;
const out = Buffer.alloc(fw * FRAMES * fh * 4);
frames.forEach((frame, f) => {
  for (const [i, j, k] of frame.cells) {
    const x = f * fw + 1 + left + i - frame.anchor, y = fh - 2 - (frame.bottom - j); // feet share the floor
    const o = (y * fw * FRAMES + x) * 4;
    out.set([...PALETTE[k], 255], o);
  }
});
/* A second ink line around the whole figure, so he stands out on a light background. */
const solid = Uint8Array.from({ length: fw * FRAMES * fh }, (_, p) => out[p * 4 + 3]);
for (let y = 0; y < fh; y++) for (let x = 0; x < fw * FRAMES; x++) {
  if (solid[y * fw * FRAMES + x]) continue;
  const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const u = x + dx, v = y + dy;
    return u >= 0 && v >= 0 && u < fw * FRAMES && v < fh && solid[v * fw * FRAMES + u];
  });
  if (touches) out.set([...PALETTE[0], 255], (y * fw * FRAMES + x) * 4);
}
// four times over with hard edges, so it stays crisp when the browser scales it to any size
execFileSync('magick', ['-size', `${fw * FRAMES}x${fh}`, '-depth', '8', 'rgba:-', '-scale', '400%', '-strip', `PNG32:${output}`], { input: out });
console.log(`pixel ${gx.size.toFixed(2)} x ${gy.size.toFixed(2)}, frame ${fw} x ${fh}, wrote ${output}`);
