// Turns art-source/reference/phone-only-raw.jpg (hand + phone on a blue backdrop, green display) into a transparent cutout
// with a see-through display, and measures the four corners of the display.
// Usage: node tools/key-held-phone.mjs   (needs ImageMagick `magick` and `cwebp`)
// Output: assets/swipe/phone.webp and assets/swipe/phone.json (corners as fractions of the picture)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(root, process.argv[2] || 'art-source/reference/hand-phone-v2-raw.jpg');
const name = process.argv[3] || 'held-phone';
const flop = process.argv[4] === 'flop';
const outDir = path.join(root, 'assets/swipe');
mkdirSync(outDir, { recursive: true });
const tmp = process.env.TMPDIR || '/tmp';
const rawPath = path.join(tmp, 'held-phone.rgba');
const [W, H] = execFileSync('magick', ['identify', '-format', '%w %h', src]).toString().split(' ').map(Number);
execFileSync('magick', [src, ...(flop ? ['-flop'] : []), '-depth', '8', `rgba:${rawPath}`]);
const px = readFileSync(rawPath);
const N = W * H;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// 1. classify: blue backdrop, green display
const hole = new Uint8Array(N);
const alpha = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
  const eb = b - Math.max(r, g), eg = g - Math.max(r, b);
  alpha[i] = 1 - clamp((eb - 30) / 110);
  if (eg > 90) hole[i] = 1;
}

// 2. keep only the biggest green blob (the display) and measure its edges
const seen = new Uint8Array(N); let best = null;
for (let s = 0; s < N; s++) {
  if (!hole[s] || seen[s]) continue;
  const stack = [s], pts = []; seen[s] = 1;
  while (stack.length) {
    const p = stack.pop(); pts.push(p);
    const x = p % W, y = (p / W) | 0;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && hole[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
  }
  if (!best || pts.length > best.length) best = pts;
}
const blob = new Uint8Array(N); for (const p of best) blob[p] = 1;

let y0 = H, y1 = 0; const L = new Map(), R = new Map(), T = new Map(), B = new Map();
for (const p of best) {
  const x = p % W, y = (p / W) | 0;
  y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  if (!L.has(y) || x < L.get(y)) L.set(y, x);
  if (!R.has(y) || x > R.get(y)) R.set(y, x);
  if (!T.has(x) || y < T.get(x)) T.set(x, y);
  if (!B.has(x) || y > B.get(x)) B.set(x, y);
}
// robust line fit v = a + b*u (drops points that stray more than 2.5px, so rounded corners and the notch do not matter)
function fit(pairs) {
  let use = pairs;
  let a = 0, b = 0;
  for (let k = 0; k < 6; k++) {
    const n = use.length; let su = 0, sv = 0, suu = 0, suv = 0;
    for (const [u, v] of use) { su += u; sv += v; suu += u * u; suv += u * v; }
    b = (n * suv - su * sv) / (n * suu - su * su); a = (sv - b * su) / n;
    use = pairs.filter(([u, v]) => Math.abs(v - (a + b * u)) < (k < 3 ? 6 : 2.5));
    if (use.length < 20) break;
  }
  return { a, b };
}
const h = y1 - y0;
const left = fit([...L].filter(([y]) => y > y0 + h * 0.25 && y < y0 + h * 0.75).map(([y, x]) => [y, x]));
const right = fit([...R].filter(([y]) => y > y0 + h * 0.25 && y < y0 + h * 0.75).map(([y, x]) => [y, x]));
// the phone leans, so measure the short edges along the phone's own axes: d runs down the long edges, n across them
const dl = [left.b, 1], dr = [right.b, 1];
let d = [dl[0] + dr[0], 2]; const dn = Math.hypot(d[0], d[1]); d = [d[0] / dn, d[1] / dn];
const nv = [d[1], -d[0]];
const toST = ([x, y]) => [x * nv[0] + y * nv[1], x * d[0] + y * d[1]];
const fromST = ([s, t]) => [s * nv[0] + t * d[0], s * nv[1] + t * d[1]];
const TT = new Map(), BB = new Map();
for (const p of best) {
  const [s, t] = toST([p % W, (p / W) | 0]), k = Math.round(s);
  if (!TT.has(k) || t < TT.get(k)) TT.set(k, t);
  if (!BB.has(k) || t > BB.get(k)) BB.set(k, t);
}
const ks = [...TT.keys()], ka = Math.min(...ks), kb = Math.max(...ks), span = kb - ka;
const top = fit([...TT].filter(([k]) => k > ka + span * 0.16 && k < kb - span * 0.16));
const bottom = fit([...BB].filter(([k]) => k > ka + span * 0.15 && k < kb - span * 0.15));
// a long edge in (s,t) space: s = c + e*t, measured from two points on the edge
const longEdge = (ln) => { const p1 = toST([ln.a + ln.b * 900, 900]), p2 = toST([ln.a + ln.b * 1500, 1500]); const e = (p2[0] - p1[0]) / (p2[1] - p1[1]); return { c: p1[0] - e * p1[1], e }; };
const meet = (ln, hz) => { const L2 = longEdge(ln); const t = (hz.a + hz.b * L2.c) / (1 - hz.b * L2.e); return fromST([L2.c + L2.e * t, t]); };

let quad = [meet(left, top), meet(right, top), meet(right, bottom), meet(left, bottom)]; // TL TR BR BL
// grow the quad by 3px so the live screen reaches under the bezel edge
const cx = quad.reduce((s, q) => s + q[0], 0) / 4, cy = quad.reduce((s, q) => s + q[1], 0) / 4;
quad = quad.map(([x, y]) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); return [x + (dx / d) * 4, y + (dy / d) * 4]; });

// 3. dilate the display hole by 2px (no green fringe), despill, build the final alpha
const hd = new Uint8Array(N);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = y * W + x; if (!blob[p]) continue;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < W && yy >= 0 && yy < H) hd[yy * W + xx] = 1; }
}
const out = Buffer.alloc(N * 4);
let minx = W, miny = H, maxx = 0, maxy = 0;
for (let i = 0; i < N; i++) {
  let r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], a = alpha[i];
  if (hd[i]) a = 0;
  b = Math.min(b, Math.max(r, g) + 6);       // blue despill
  if (g - Math.max(r, b) > 8) g = Math.max(r, b) + 4; // green despill
  out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = Math.round(a * 255);
  if (a > 0.04) { const x = i % W, y = (i / W) | 0; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
}
const pad = 12; minx = Math.max(0, minx - pad); miny = Math.max(0, miny - pad); maxx = Math.min(W - 1, maxx + pad); maxy = Math.min(H - 1, maxy + pad);
const cw = maxx - minx + 1, ch = maxy - miny + 1;
const full = path.join(tmp, 'held-phone-full.rgba');
writeFileSync(full, out);
const png = path.join(tmp, 'held-phone.png');
execFileSync('magick', ['-size', `${W}x${H}`, '-depth', '8', `rgba:${full}`, '-crop', `${cw}x${ch}+${minx}+${miny}`, '+repage', '-resize', '1100x', png]);
execFileSync('cwebp', ['-q', '90', '-alpha_q', '100', '-m', '6', png, '-o', path.join(outDir, `${name}.webp`)], { stdio: 'ignore' });
const meta = {
  w: cw, h: ch,
  quad: quad.map(([x, y]) => [+((x - minx) / cw).toFixed(5), +((y - miny) / ch).toFixed(5)])
};
writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(meta));
console.log(JSON.stringify(meta));
