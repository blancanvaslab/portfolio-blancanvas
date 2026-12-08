#!/usr/bin/env node
/**
 * Cut the loading screen's puppet out of one render of Blan on flat green.
 * Needs ImageMagick (`magick`) on PATH. No npm packages.
 *
 *   node tools/rig.mjs
 *
 * Four layers share one coordinate system (the source pixels): body, upper arm,
 * forearm and hand. Each limb keeps a round cap centred on its joint, so turning
 * it never opens a gap. Prints the box of every layer: copy them into LAYER in js/archive.js.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const SRC = 'art-source/blan-tap-rig.jpg';
const OUT = 'assets/loader';
const SCALE = 0.52;           // sharp at 2x on the widest stage
const MAX = 1 << 28;

const [W, H] = execFileSync('magick', ['identify', '-format', '%w %h', SRC]).toString().split(' ').map(Number);
const px = execFileSync('magick', [SRC, '-depth', '8', 'rgba:-'], { maxBuffer: MAX });

/* ---- green key with despill ---- */
for (let i = 0; i < px.length; i += 4) {
  const spill = px[i + 1] - Math.max(px[i], px[i + 2]);
  const t = Math.max(0, Math.min(1, (spill - 25) / (120 - 25)));
  px[i + 3] = Math.round(255 * (1 - t));
  if (spill > 0) px[i + 1] -= spill;
}

/* ---- the joints, in source pixels ---- */
const J = { shoulder: [1085, 895], elbow: [800, 1100], wrist: [548, 1292], tip: [293, 1432] };

const inPoly = (x, y, p) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const disc = (x, y, [cx, cy], r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
/* signed distance along the limb a -> b, measured from point o */
const past = (x, y, o, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return ((x - o[0]) * dx + (y - o[1]) * dy) / Math.hypot(dx, dy);
};

/* everything that belongs to the free arm, ending on the shirt's armhole seam */
const ARM = [[0, 1180], [420, 1150], [700, 930], [900, 800], [1010, 755], [1070, 800], [1096, 900],
  [1100, 975], [1052, 1050], [1000, 1075], [760, 1260], [660, 1370], [560, 1500], [420, 1540], [0, 1560]];
const inArm = (x, y) => inPoly(x, y, ARM);
const shirt = (x, y) => { const i = (y * W + x) * 4; return px[i + 2] > px[i] + 12; };   // bluer than skin: sleeve and cuff
const isHand = (x, y) => inArm(x, y) && !shirt(x, y) && x < 600 && y > 1215 && past(x, y, [560, 1283], J.elbow, J.wrist) > -4;
/* the upper arm turns as a round-ended sleeve: no underarm flap to swing out */
const sleeve = (x, y) => {
  const [ax, ay] = J.shoulder, dx = J.elbow[0] - ax, dy = J.elbow[1] - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return disc(x, y, [ax + dx * t, ay + dy * t], 84);
};

/* The render has no torso behind the raised arm, so the body gets its side back: the shirt is mirrored
   across the armhole (its stripes run top to bottom) inside a rounded shoulder line, a touch darker at the edge. */
const SIDE = [[1168, 752], [1100, 782], [1052, 828], [1024, 900], [1011, 1000], [1007, 1085], [1180, 1085], [1180, 752]];
const body = Buffer.from(px);
for (let y = 690; y < 1085; y++) for (let x = 880; x < 1170; x++) {
  const i = (y * W + x) * 4;
  let cover = 0;                                        // 4x4 samples, for a smooth edge
  for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) cover += inPoly(x + (sx + .5) / 4, y + (sy + .5) / 4, SIDE) ? 1 : 0;
  if (!cover) { if (y >= 740 || x < 1100) body[i + 3] = 0; continue; }
  const missing = inArm(x, y) || px[i + 3] < 250 || (x < 1100 && y < 1000);
  if (missing) {
    const from = (y * W + (x < 1105 ? 2210 - x : x)) * 4;
    const edge = Math.max(0, Math.min(1, (x - 1007) / 100));
    for (let c = 0; c < 3; c++) body[i + c] = Math.round(px[from + c] * (0.8 + 0.2 * edge));
    body[i + 3] = 255;
  }
  body[i + 3] = Math.round(body[i + 3] * cover / 16);
}

const parts = {
  body: (x, y) => (!inArm(x, y) || inPoly(x, y, SIDE)) && x >= (y > 990 && y < 1300 ? 1006 : 975),   // no crumbs of the arm's underside
  upper: (x, y) => (inArm(x, y) || disc(x, y, J.shoulder, 82)) && !isHand(x, y) && sleeve(x, y) && (past(x, y, J.elbow, J.shoulder, J.elbow) <= 0 || disc(x, y, J.elbow, 84)),
  fore: (x, y) => inArm(x, y) && !isHand(x, y) && (past(x, y, J.elbow, J.elbow, J.wrist) >= 0 || disc(x, y, J.elbow, 84)),
  hand: (x, y) => !(x > 480 && px[(y * W + x) * 4] < 75) && (isHand(x, y) || (inArm(x, y) && !shirt(x, y) && disc(x, y, J.wrist, 46)))
};

mkdirSync(OUT, { recursive: true });
for (const [name, keep] of Object.entries(parts)) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  const buf = Buffer.from(name === 'body' ? body : px);
  // the round end of the upper arm that reaches into the torso takes its shirt from the body
  if (name === 'upper') for (let y = 800; y < 990; y++) for (let x = 990; x < 1180; x++) {
    if (!inArm(x, y)) body.copy(buf, (y * W + x) * 4, (y * W + x) * 4, (y * W + x) * 4 + 4);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    // the body is hidden behind the wordmark below the waist: no need to ship it
    if (!keep(x, y) || (name === 'body' && y > 1420)) buf[i + 3] = 0;
    if (buf[i + 3] > 8) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  const box = [x0 - 2, y0 - 2, x1 - x0 + 5, y1 - y0 + 5];
  execFileSync('magick', ['-size', `${W}x${H}`, '-depth', '8', 'rgba:-', '-crop', `${box[2]}x${box[3]}+${box[0]}+${box[1]}`, '+repage',
    '-resize', `${SCALE * 100}%`, '-quality', '84', '-define', 'webp:alpha-quality=92', '-define', 'webp:method=6',
    `${OUT}/blan-${name}.webp`], { input: buf, maxBuffer: MAX });
  console.log(name, box.join(' '));
}
