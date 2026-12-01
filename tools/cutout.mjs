#!/usr/bin/env node
/**
 * Remove the flat magenta background from generated art.
 * Needs ImageMagick (`magick`) on PATH. No npm packages.
 *
 *   node tools/cutout.mjs pose  art-source/blan-wave.jpg assets/mascot/wave.webp
 *   node tools/cutout.mjs sheet art-source/stickers.jpg assets/stickers 3 3
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MAX = 1 << 28;

function load(path) {
  const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', path]).toString().split(' ').map(Number);
  const px = execFileSync('magick', [path, '-depth', '8', 'rgba:-'], { maxBuffer: MAX });
  return { w, h, px };
}

function save(px, w, h, out, trim = true) {
  mkdirSync(dirname(out), { recursive: true });
  execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', ...(trim ? ['-trim', '+repage'] : []),
    '-quality', '88', '-define', 'webp:alpha-quality=95', out], { input: px, maxBuffer: MAX });
}

const magenta = (p, i) => Math.min(p[i], p[i + 2]) - p[i + 1];

/** Global key: right for the mascot, which contains no magenta anywhere. */
function keyPose({ w, h, px }) {
  const n = w * h;
  const a = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const t = (magenta(px, k * 4) - 35) / (140 - 35);
    a[k] = 1 - Math.max(0, Math.min(1, t));
  }
  // Pull the matte in by about a pixel so no pink halo survives.
  const eroded = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    let m = a[k];
    if (x > 0) m = Math.min(m, a[k - 1] * 0.5 + a[k] * 0.5);
    if (x < w - 1) m = Math.min(m, a[k + 1] * 0.5 + a[k] * 0.5);
    if (y > 0) m = Math.min(m, a[k - w] * 0.5 + a[k] * 0.5);
    if (y < h - 1) m = Math.min(m, a[k + w] * 0.5 + a[k] * 0.5);
    eroded[k] = m;
  }
  // Despill: neutralise pink reflected light within a few pixels of the edge.
  const R = 5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, i = k * 4;
    const al = eroded[k];
    const m = magenta(px, i);
    if (m > 0 && al > 0) {
      let edge = al < 0.99;
      for (let d = 1; d <= R && !edge; d++) {
        edge = (x - d >= 0 && a[k - d] < 0.5) || (x + d < w && a[k + d] < 0.5) ||
               (y - d >= 0 && a[k - d * w] < 0.5) || (y + d < h && a[k + d * w] < 0.5);
      }
      if (edge) { px[i] -= m; px[i + 2] -= m; }
    }
    px[i + 3] = al < 0.04 ? 0 : Math.round(al * 255);
  }
  dropSpecks(px, w, h, 400);
}

function components(px, w, h) {
  const label = new Int32Array(w * h);
  const list = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] || px[s * 4 + 3] < 24) continue;
    const c = { id: list.length + 1, size: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    label[s] = c.id; stack.push(s);
    while (stack.length) {
      const k = stack.pop(), x = k % w, y = (k / w) | 0;
      c.size++; c.sx += x; c.sy += y;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const q of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1]) {
        if (q >= 0 && !label[q] && px[q * 4 + 3] >= 24) { label[q] = c.id; stack.push(q); }
      }
    }
    list.push(c);
  }
  return { label, list };
}

function dropSpecks(px, w, h, min) {
  const { label, list } = components(px, w, h);
  for (let k = 0; k < w * h; k++) {
    if (!label[k] || list[label[k] - 1].size < min) px[k * 4 + 3] = 0;
  }
}

/** Flood key from the border: stickers have pink and purple inside their white die-cut. */
function keySheet({ w, h, px }) {
  const bg = [px[0], px[1], px[2]];
  const dist = (k) => Math.hypot(px[k * 4] - bg[0], px[k * 4 + 1] - bg[1], px[k * 4 + 2] - bg[2]);
  const out = new Uint8Array(w * h);
  const stack = [];
  const push = (k) => { if (!out[k] && dist(k) < 105) { out[k] = 1; stack.push(k); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  // Enclosed holes that are pure background.
  for (let k = 0; k < w * h; k++) if (dist(k) < 40) push(k);
  while (stack.length) {
    const k = stack.pop(), x = k % w, y = (k / w) | 0;
    if (x > 0) push(k - 1); if (x < w - 1) push(k + 1);
    if (y > 0) push(k - w); if (y < h - 1) push(k + w);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, i = k * 4;
    if (out[k]) { px[i + 3] = 0; continue; }
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && X < w && Y >= 0 && Y < h && out[Y * w + X]) { near = true; break; }
    }
    if (near) {
      const m = magenta(px, i);
      if (m > 0) { px[i] -= m; px[i + 2] -= m; px[i + 3] = Math.max(0, 255 - m * 2); }
    }
  }
}

const [mode, input, output, cols = '3', rows = '3'] = process.argv.slice(2);
// `pose <in> <out> keep` skips trimming, so animation frames stay registered.
const keep = cols === 'keep';
if (!mode || !input || !output) {
  console.error('usage: cutout.mjs pose <in> <out.webp> [keep] | sheet <in> <outDir> [cols rows]');
  process.exit(1);
}

const img = load(input);
if (mode === 'pose') {
  keyPose(img);
  save(img.px, img.w, img.h, output, !keep);
} else {
  keySheet(img);
  const { w, h, px } = img;
  const { label, list } = components(px, w, h);
  const C = Number(cols), R = Number(rows);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const ids = new Set(list.filter((p) => p.size > 150 &&
      Math.floor((p.sx / p.size) / (w / C)) === c && Math.floor((p.sy / p.size) / (h / R)) === r).map((p) => p.id));
    if (!ids.size) continue;
    const cell = Buffer.from(px);
    for (let k = 0; k < w * h; k++) if (!ids.has(label[k])) cell[k * 4 + 3] = 0;
    save(cell, w, h, join(output, `s${r * C + c + 1}.webp`));
  }
}
