/* NOT SO BLANK ANYMORE.: the laptop film (V2).
   Source of js/notblank-engine.mjs (built with `npm run build` in this folder; the page loads the built file only when the visitor gets near).

   ONE master timeline, 15 seconds, a pure function of the clock: every frame is drawn from `t` alone, so a pause is exact and a replay is identical.
     0 - 5    the opening plays by itself when the laptop first comes into view, and holds at exactly 5.000 s
     5 - 15   the visitor's click resumes the same timeline from the held frame (nothing is rebuilt or reloaded)
     15       the film stops on the hero shot; "One More Time?" plays all 15 seconds again without the pause
   While the film is held, hidden, or finished the render loop is not running at all: no frame is drawn until something changes.

   The laptop is real geometry (rounded aluminium slabs, a hinge, 78 instanced keys, a trackpad, ports) lit by a studio environment that was
   art-directed with mcp-image. The screen is a stack of planes parented to the lid (so it follows the hinge, the camera and the perspective),
   sitting on a black glass panel under a thin reflective layer. The homepage on it is the real page: tools/shot-home.mjs photographs it. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, PlaneGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial,
  MeshPhysicalMaterial, ShaderMaterial, Texture, CanvasTexture, SRGBColorSpace, Shape, ExtrudeGeometry, ShapeGeometry, Vector2, Vector4, PMREMGenerator,
  EquirectangularReflectionMapping, NoToneMapping, LinearFilter, LinearMipmapLinearFilter, AdditiveBlending, HemisphereLight, DirectionalLight, RepeatWrapping,
  CircleGeometry, Color
} from 'three';

const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const mix = (a, b, e) => a + (b - a) * e;
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const out4 = (x) => 1 - Math.pow(1 - x, 4);
const outBack = (x) => { const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const FULL_SECONDS = 15;
const HOLD_AT = 5;          // the opening stops here, exactly
const REVEAL_AT = 13.2;     // the ending words come in
const PALETTE = ['#2845f0', '#ffc414', '#ff4b2b', '#17a862', '#ff77b7']; // the colours of the site's own stylesheet
const INK = '#15131a';

/* a smooth path through key frames (cubic Hermite with measured slopes, flat at both ends), so nothing ever stops dead at a key */
function curve(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, out = [];
  for (let k = 1; k < a.length; k++) {
    const p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(n - 1, i + 2)];
    const m0 = i === 0 ? 0 : (b[k] - p0[k]) / (b[0] - p0[0]);
    const m1 = i + 1 === n - 1 ? 0 : (p3[k] - a[k]) / (p3[0] - a[0]);
    out.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * m1);
  }
  return out;
}
// the camera: azimuth, elevation (degrees), distance multiplier, height of the point it looks at
const CAMERA = [
  [0, -44, 26, 1.2, 0.1], [1.4, -39, 22, 1.14, 0.32], [2.8, -32, 17, 1.02, 0.5], [5, -22, 12, 0.9, 0.52],
  [7, -15, 9.5, 0.84, 0.54], [10, -10, 7.5, 0.82, 0.54], [13, -24, 12.5, 1.0, 0.5], [15, -27, 13.5, 1.04, 0.5]
];
// the lid: degrees open. It waits, lifts a touch (anticipation), swings, and settles with a little follow-through
const LID = [[0, 0], [0.32, 0], [0.62, 2.6], [1.25, 40], [2.05, 94], [2.6, 114.5], [3.0, 110.6], [3.5, 111.5], [4, 111.5], [15, 111.5]];

/* ---------- small helpers that draw textures ---------- */
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

function pointerTexture() {
  return sheet(96, 96, (g) => {
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(21, 12); g.lineTo(21, 72); g.lineTo(36, 58); g.lineTo(48, 84); g.lineTo(60, 78); g.lineTo(48, 54); g.lineTo(69, 54); g.closePath(); g.fill(); g.stroke();
  });
}
function footprint(blur, alpha, ix, iy) {
  return sheet(512, 360, (g, w, h) => {
    g.filter = `blur(${blur}px)`; g.fillStyle = `rgb(70 40 0 / ${alpha})`; rr(g, ix, iy, w - ix * 2, h - iy * 2, 30); g.fill();
  });
}
function spillTexture() {
  return sheet(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgb(235 242 255 / .9)'); r.addColorStop(0.5, 'rgb(205 220 255 / .3)'); r.addColorStop(1, 'rgb(190 210 255 / 0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}
// the glass: two soft diagonal streaks, wider than the plane so they can slide across it as the camera moves
function glassTexture() {
  return sheet(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const band = (x, wd, a) => {
      const grd = g.createLinearGradient(x - wd, 0, x + wd, 0);
      grd.addColorStop(0, 'rgb(255 255 255 / 0)'); grd.addColorStop(0.5, `rgb(255 255 255 / ${a})`); grd.addColorStop(1, 'rgb(255 255 255 / 0)');
      g.save(); g.translate(w / 2, h / 2); g.rotate(-0.38); g.translate(-w / 2, -h / 2); g.fillStyle = grd; g.fillRect(x - wd, -200, wd * 2, h + 400); g.restore();
    };
    band(300, 130, 0.5); band(470, 36, 0.35); band(800, 110, 0.28);
  });
}
function trackpadTexture() {
  return sheet(512, 288, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#d8dbe0'); grd.addColorStop(1, '#cdd0d6');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgb(70 74 82 / .55)'; g.lineWidth = 2.5; rr(g, 2, 2, w - 4, h - 4, 18); g.stroke();
    g.strokeStyle = 'rgb(255 255 255 / .7)'; g.lineWidth = 2; rr(g, 6, 6, w - 12, h - 12, 15); g.stroke();
  });
}
function grilleTexture() {
  return sheet(64, 512, (g, w, h) => {
    g.fillStyle = 'rgb(40 42 48 / .85)';
    for (let y = 8; y < h - 8; y += 9) for (let x = 6, k = 0; x < w - 4; x += 9, k++) { g.beginPath(); g.arc(x + ((y / 9) % 2 ? 4.5 : 0), y, 2.1, 0, TAU); g.fill(); }
  });
}
/* the twelve columns of the page, drawn faintly over the artboard while the structure is being laid out */
function columnsTexture(W, H) {
  return sheet(W, H, (g) => {
    const x0 = 33, x1 = 1407, n = 12, gut = 18, cw = (x1 - x0 - gut * (n - 1)) / n;
    g.fillStyle = 'rgb(255 75 43 / .05)';
    for (let i = 0; i < n; i++) g.fillRect(x0 + i * (cw + gut), 72, cw, H - 72);
  });
}

/* the keyboard: a US layout in key units (15 wide). Returns every key with its place, for the instances and for the legends. */
function keyLayout(P, g0) {
  const rows = [
    [['esc', 1.5], ...['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map((k) => [k, 1]), ['', 1.5]],
    [...'`1234567890-='.split('').map((k) => [k, 1]), ['delete', 2]],
    [['tab', 1.5], ...'QWERTYUIOP[]'.split('').map((k) => [k, 1]), ['\\', 1.5]],
    [['caps', 1.75], ...'ASDFGHJKL;\''.split('').map((k) => [k, 1]), ['return', 2.25]],
    [['shift', 2.25], ...'ZXCVBNM,./'.split('').map((k) => [k, 1]), ['shift', 2.75]],
    [['fn', 1], ['ctrl', 1], ['opt', 1], ['cmd', 1.25], ['', 5.5], ['cmd', 1.25], ['opt', 1], ['◂', 1], ['▴▾', 1], ['▸', 1]]
  ];
  const depth = [0.56, 1, 1, 1, 1, 1], keys = [];
  let z = 0;
  rows.forEach((row, r) => {
    let x = 0;
    row.forEach(([label, w], i) => {
      const kw = w * P - g0, kd = depth[r] * P - g0;
      if (r === 5 && (label === '▴▾')) { // the up and down arrows share one slot, half a key each
        keys.push({ label: '▴', x: x * P + g0 / 2, z: z + g0 / 2, w: kw, d: kd / 2 - g0 / 4 });
        keys.push({ label: '▾', x: x * P + g0 / 2, z: z + g0 / 2 + kd / 2 + g0 / 4, w: kw, d: kd / 2 - g0 / 4 });
      } else keys.push({ label, x: x * P + g0 / 2, z: z + g0 / 2, w: kw, d: kd });
      x += w;
    });
    z += depth[r] * P;
  });
  return { keys, totalW: 15 * P, totalD: z };
}

/* the wireframe of each piece, drawn into the same layout as the real pieces, so each one can be replaced by the real thing in place */
function wireAtlas(meta) {
  return sheet(meta.atlas.w, meta.atlas.h, (g) => {
    const dash = [7, 6];
    for (const p of meta.pieces) {
      g.save(); g.translate(p.ax + p.ix, p.ay + p.iy);
      const w = p.iw, h = p.ih;
      g.lineWidth = 2.2; g.strokeStyle = 'rgb(21 19 26 / .8)'; g.fillStyle = 'rgb(255 255 255 / .55)'; g.lineJoin = 'round';
      const box = (x, y, bw, bh, r = 4, solid = true) => { rr(g, x, y, bw, bh, r); if (solid) g.fill(); g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
      const bar = (x, y, bw, bh = 9) => { g.fillStyle = 'rgb(21 19 26 / .2)'; rr(g, x, y, bw, bh, bh / 2); g.fill(); };
      const handle = (x, y) => { g.fillStyle = '#fff'; g.strokeStyle = PALETTE[0]; g.setLineDash([]); g.lineWidth = 2; g.fillRect(x - 4, y - 4, 8, 8); g.strokeRect(x - 4, y - 4, 8, 8); g.strokeStyle = 'rgb(21 19 26 / .8)'; g.lineWidth = 2.2; g.fillStyle = 'rgb(255 255 255 / .55)'; };
      if (p.name === 'nav') {
        box(24, 12, 150, 42, 21); box(w / 2 - 175, 8, 350, 46, 23); [0, 1, 2, 3].forEach((i) => bar(w / 2 - 150 + i * 80, 26, 56)); box(w - 150, 8, 126, 46, 23);
      } else if (p.name === 'chip') {
        box(0, 0, w, h, h / 2); bar(18, h / 2 - 4, 90); bar(120, h / 2 - 4, 90);
      } else if (p.name === 'hello' || p.name === 'creativity') {
        box(0, 0, w, h, 4, false); g.fillStyle = 'rgb(21 19 26 / .2)'; rr(g, 12, h * 0.22, w - 24, h * 0.56, 10); g.fill();
        [[0, 0], [w, 0], [0, h], [w, h]].forEach(([x, y]) => handle(x, y));
      } else if (p.name === 'arch') {
        g.beginPath(); g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.setLineDash(dash); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgb(21 19 26 / .08)'; g.beginPath(); g.moveTo(w * 0.07, h); g.lineTo(w * 0.07, w * 0.5); g.arc(w / 2, w * 0.5, w * 0.43, Math.PI, 0); g.lineTo(w * 0.93, h); g.closePath(); g.fill();
        box(w * 0.14, w * 0.2, w * 0.5, h - w * 0.2 - 8, w * 0.25, false);
        g.lineWidth = 3; g.beginPath(); g.moveTo(0, h - 1); g.lineTo(w, h - 1); g.stroke();
      } else if (p.name === 'mascot') {
        box(0, 0, w, h, 4, false);
        g.fillStyle = 'rgb(21 19 26 / .09)'; g.beginPath(); g.arc(w * 0.42, h * 0.16, w * 0.17, 0, TAU); g.fill();
        rr(g, w * 0.16, h * 0.3, w * 0.52, h * 0.34, 18); g.fill(); rr(g, w * 0.2, h * 0.62, w * 0.2, h * 0.36, 8); g.fill(); rr(g, w * 0.44, h * 0.62, w * 0.2, h * 0.36, 8); g.fill();
        [[0, 0], [w, 0], [0, h], [w, h]].forEach(([x, y]) => handle(x, y));
      } else if (p.name === 'bubble') {
        box(0, 0, w, h, 20, true); g.setLineDash([]); g.fillStyle = 'rgb(255 255 255 / .9)'; g.beginPath(); g.moveTo(1, h * 0.55); g.lineTo(-12, h * 0.62); g.lineTo(1, h * 0.72); g.fill(); bar(16, 20, w * 0.7); bar(16, 40, w * 0.5);
      } else if (p.name === 'body') {
        bar(w * 0.08, 8, w * 0.84, 11); bar(w * 0.2, 30, w * 0.6, 11);
      } else if (p.name === 'go') {
        box(0, 0, w, h, h / 2); g.fillStyle = 'rgb(21 19 26 / .2)'; g.beginPath(); g.arc(w - h / 2, h / 2, h * 0.3, 0, TAU); g.fill(); bar(26, h / 2 - 5, w * 0.48, 11);
      } else if (p.name === 'swatch') {
        box(0, 0, w, h, 14); g.fillStyle = 'rgb(21 19 26 / .2)'; rr(g, 14, 14, w - 28, h * 0.56, 8); g.fill(); bar(16, h - 38, w * 0.6); bar(16, h - 22, w * 0.4, 7);
      } else if (p.name === 'note') {
        box(0, 0, w, h, 6); bar(18, 34, w * 0.7); bar(18, 54, w * 0.55); bar(18, 90, w * 0.4, 7);
      } else if (p.name === 'dock') {
        box(0, 0, w, h, h / 2); bar(24, h / 2 - 4, 40); for (let i = 0; i < 10; i++) { g.fillStyle = 'rgb(21 19 26 / .3)'; g.fillRect(96 + i * 10, h / 2 - 8, 2, 16); }
      }
      g.restore();
    }
  });
}

/* ---------- the laptop's body ---------- */
function rrShape(w, d, r) {
  const s = new Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// a slab with softly rounded edges: it spans y 0..h, centred on x and z
function slab(w, d, h, r, bevel) {
  const s = rrShape(w - bevel * 2, d - bevel * 2, Math.max(0.004, r - bevel));
  const geo = new ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, bevel, 0);
  return geo;
}
// what the metal reflects when no picture is given: a few soft light boxes in a dark room
function studio(renderer) {
  const sc = new Scene(), pm = new PMREMGenerator(renderer);
  const add = (w, h, x, y, z, rx, ry, c, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: c })); m.material.color.multiplyScalar(k); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); };
  add(9, 6, 0, 7, 0, Math.PI / 2, 0, 0xffffff, 3.2); add(2.5, 8, -7, 2, 2, 0, Math.PI / 2, 0xfff4e0, 2.4); add(2.5, 8, 7, 2, -1, 0, -Math.PI / 2, 0xdfeaff, 1.7);
  add(10, 3, 0, 1.5, -7, 0, 0, 0xffffff, 1.2); add(14, 14, 0, -3, 0, -Math.PI / 2, 0, 0xffc414, 1.1);
  const env = pm.fromScene(sc, 0.04).texture;
  sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pm.dispose();
  return env;
}

const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + src)); i.src = src; });

const WIPE_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const WIPE_F = `uniform sampler2D map; uniform vec4 rect; uniform float prog; uniform vec2 dir; uniform float soft; uniform float alpha; varying vec2 vUv;
void main() {
  float k = dot(dir, dir) < 0.01 ? length(vUv - 0.5) * 1.4142 : dot(vUv - 0.5, dir) + 0.5;
  float e = mix(-soft, 1.0 + soft, prog);
  float m = 1.0 - smoothstep(e - soft, e, k);
  vec4 c = texture2D(map, rect.xy + vUv * rect.zw);
  gl_FragColor = vec4(c.rgb, c.a * m * alpha);
  #include <colorspace_fragment>
}`;

/* what each piece of the page does and when: the wireframe draws itself in (scene 3), the real piece wipes over it (scenes 4 and 5)
   wire / real: [start s, duration s, direction in the piece, optional style]    direction: [1,0] left to right, [0,1] bottom up, [0,0] from the middle */
const R = [1, 0], L = [-1, 0], UP = [0, 1], DN = [0, -1], MID = [0, 0];
const PLAN = {
  nav:        { wire: [5.7, 0.8, R],   real: [7.0, 0.8, R] },
  swatch:     { wire: [6.3, 0.5, DN],  real: [7.25, 0.65, DN] },
  creativity: { wire: [6.2, 0.6, R],   real: [7.55, 0.8, R] },
  hello:      { wire: [6.1, 0.6, R],   real: [7.95, 0.8, R] },
  arch:       { wire: [5.9, 0.9, UP],  real: [8.3, 1.2, UP] },
  mascot:     { wire: [6.5, 0.6, MID], real: [9.0, 1.1, R, 'step'] },
  bubble:     { wire: [6.7, 0.4, MID], real: [9.85, 0.55, MID, 'pop'] },
  chip:       { wire: [6.0, 0.5, R],   real: [10.25, 0.55, MID, 'pop'] },
  body:       { wire: [6.6, 0.5, R],   real: [10.5, 0.75, R] },
  go:         { wire: [6.8, 0.5, R],   real: [10.85, 0.65, R] },
  note:       { wire: [6.9, 0.5, R],   real: [11.1, 0.8, MID, 'drop'] },
  dock:       { wire: [6.9, 0.5, L],   real: [11.35, 0.65, L] }
};

/* ================= the engine ================= */
export async function create({ canvas, assets, onEvent = () => {} }) {
  try { await Promise.race([document.fonts.load('700 130px "Bricolage Grotesque"', 'blancanvas.'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* the fallback face does the typing */ }
  const [meta, imgLayers, imgBlank, imgHome, imgEnv] = await Promise.all([
    fetch(assets.json).then((r) => r.json()), loadImage(assets.layers), loadImage(assets.blank), loadImage(assets.home), loadImage(assets.env).catch(() => null)
  ]);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NoToneMapping;
  let dpr = Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2);
  renderer.setPixelRatio(dpr);
  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 0.5, 30);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (img, srgb = true) => { const t = new Texture(img); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; return t; };
  const canvasTex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; return t; };
  const textures = [];
  const keep = (t) => { textures.push(t); return t; };

  /* ---------- light and metal ---------- */
  let env;
  if (imgEnv) {
    const pm = new PMREMGenerator(renderer), src = new Texture(imgEnv);
    src.mapping = EquirectangularReflectionMapping; src.colorSpace = SRGBColorSpace; src.needsUpdate = true;
    env = pm.fromEquirectangular(src).texture; src.dispose(); pm.dispose();
  } else env = studio(renderer);
  scene.add(new HemisphereLight(0xffffff, 0xe9e6dc, 0.6));
  const sun = new DirectionalLight(0xf4f8ff, 1.7); sun.position.set(-2.5, 4.5, 3.5); scene.add(sun);
  const alu = new MeshPhysicalMaterial({ color: 0xe3e9f1, metalness: 0.55, roughness: 0.3, anisotropy: 0.35, anisotropyRotation: 0.3, envMap: env, envMapIntensity: 2.1 });
  const aluSoft = new MeshStandardMaterial({ color: 0xd3d9e1, metalness: 0.62, roughness: 0.4, envMap: env, envMapIntensity: 1.7 });
  const glassBlack = new MeshStandardMaterial({ color: 0x050507, metalness: 0.2, roughness: 0.1, envMap: env, envMapIntensity: 1.1 });
  const keyMat = new MeshStandardMaterial({ color: 0x15161a, metalness: 0.15, roughness: 0.55, envMap: env, envMapIntensity: 0.5 });
  const bedMat = new MeshBasicMaterial({ color: 0x0b0c0e });
  const envMats = [alu, aluSoft, glassBlack, keyMat];

  /* ---------- the laptop, in world units (one unit is about 18 cm) ---------- */
  const LW = 1.74, LD = 1.2, BASE_H = 0.058, LID_T = 0.022, LID_D = 1.18, HINGE_Z = -LD / 2 + 0.018, HINGE_Y = BASE_H + 0.012;
  const SCREEN_K = 1.044;                                   // the display is 16:10: 1.6 x 1 in page units, 1.67 x 1.044 in the world
  const laptop = new Group(); scene.add(laptop);
  laptop.add(new Mesh(slab(LW, LD, BASE_H, 0.075, 0.016), alu));

  // the deck: speaker grilles, the key bed, 78 instanced keys with their legends, the trackpad
  const P = 0.1055, GAP = 0.011, kb = keyLayout(P, GAP);
  const kx0 = -kb.totalW / 2, kz0 = HINGE_Z + 0.062;
  const deckY = BASE_H + 0.0006;
  const bed = new Mesh(new ShapeGeometry(rrShape(kb.totalW + 0.03, kb.totalD + 0.03, 0.014)), bedMat);
  bed.rotation.x = -Math.PI / 2; bed.position.set(0, deckY, kz0 + kb.totalD / 2); laptop.add(bed);
  const keyGeo = (() => { const g = new ExtrudeGeometry(rrShape(1, 1, 0.16), { depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.2, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0); return g; })();
  const KEY_H = 0.009;
  const keys = new InstancedMesh(keyGeo, keyMat, kb.keys.length);
  const dummy = new Object3D();
  kb.keys.forEach((k, i) => { dummy.position.set(kx0 + k.x + k.w / 2, deckY + 0.001, kz0 + k.z + k.d / 2); dummy.scale.set(k.w, KEY_H / 0.8, k.d); dummy.updateMatrix(); keys.setMatrixAt(i, dummy.matrix); });
  keys.instanceMatrix.needsUpdate = true; laptop.add(keys);
  const legendPx = 2048, legendH = Math.ceil(legendPx * (kb.totalD / kb.totalW));
  const legends = keep(canvasTex(sheet(legendPx, legendH, (g) => {
    const s = legendPx / kb.totalW; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgb(206 210 220 / .62)';
    kb.keys.forEach((k) => {
      if (!k.label) return;
      const cx = (k.x + k.w / 2) * s, cy = (k.z + k.d / 2) * s, long = k.label.length > 1;
      g.font = `600 ${long ? 22 : 34}px system-ui, sans-serif`;
      if (long && k.w > 0.13) { g.textAlign = k.label === 'return' || k.label === 'shift' && k.x > 1 ? 'right' : 'left'; g.fillText(k.label, g.textAlign === 'left' ? (k.x + 0.012) * s : (k.x + k.w - 0.012) * s, (k.z + k.d - 0.03) * s); g.textAlign = 'center'; }
      else g.fillText(k.label, cx, cy);
    });
  })));
  const legend = new Mesh(new PlaneGeometry(kb.totalW, kb.totalD), new MeshBasicMaterial({ map: legends, transparent: true, depthWrite: false }));
  legend.rotation.x = -Math.PI / 2; legend.position.set(0, deckY + 0.0024 + KEY_H * 0.9, kz0 + kb.totalD / 2); laptop.add(legend);
  const tpTex = keep(canvasTex(trackpadTexture()));
  const tpMat = new MeshStandardMaterial({ map: tpTex, color: 0xffffff, metalness: 0.62, roughness: 0.34, envMap: env, envMapIntensity: 1.7 }); envMats.push(tpMat);
  const tpZ = kz0 + kb.totalD + 0.06 + 0.215;
  const trackpad = new Mesh(new PlaneGeometry(0.8, 0.43), tpMat); trackpad.rotation.x = -Math.PI / 2; trackpad.position.set(0, deckY + 0.0004, tpZ); laptop.add(trackpad);
  const grTex = keep(canvasTex(grilleTexture()));
  [-1, 1].forEach((s) => { const m = new Mesh(new PlaneGeometry(0.058, 0.52), new MeshBasicMaterial({ map: grTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(s * (kb.totalW / 2 + 0.056), deckY + 0.0003, kz0 + 0.26); laptop.add(m); });
  // the ports along both sides
  const slotMat = new MeshBasicMaterial({ color: 0x0f1013 });
  [[1, -0.2], [1, -0.07], [1, 0.06], [-1, -0.2], [-1, -0.07], [-1, 0.1]].forEach(([s, z]) => {
    const m = new Mesh(new ShapeGeometry(rrShape(0.042, 0.0125, 0.006)), slotMat); m.rotation.y = s * Math.PI / 2; m.position.set(s * (LW / 2 + 0.0008), BASE_H * 0.5, z); laptop.add(m);
  });
  const frontLip = new Mesh(new ShapeGeometry(rrShape(0.2, 0.016, 0.008)), new MeshBasicMaterial({ color: 0x9da1a8 })); frontLip.rotation.x = -Math.PI / 2; frontLip.position.set(0, BASE_H + 0.0004, LD / 2 - 0.02); laptop.add(frontLip);
  // the hinge, and the dark band the lid folds over
  const hingeBar = new Mesh(new CylinderGeometry(0.0145, 0.0145, kb.totalW + 0.12, 28), aluSoft); hingeBar.rotation.z = Math.PI / 2; hingeBar.position.set(0, HINGE_Y - 0.001, HINGE_Z - 0.004); laptop.add(hingeBar);
  const hingeBand = new Mesh(new PlaneGeometry(kb.totalW + 0.1, 0.034), new MeshBasicMaterial({ color: 0x17181c })); hingeBand.rotation.x = -Math.PI / 2; hingeBand.position.set(0, deckY + 0.0002, HINGE_Z + 0.026); laptop.add(hingeBand);

  // the lid: an aluminium shell, a black glass panel, the picture on it
  const hinge = new Group(); hinge.position.set(0, HINGE_Y, HINGE_Z); laptop.add(hinge);
  const shell = new Mesh(slab(LW, LID_D, LID_T, 0.07, 0.0085), alu); shell.position.set(0, 0, LID_D / 2); hinge.add(shell);
  const panel = new Mesh(new ShapeGeometry(rrShape(1.705, 1.135, 0.02)), glassBlack); panel.rotation.x = Math.PI / 2; panel.position.set(0, -0.0004, 0.5875 + 0.006); hinge.add(panel);
  const cam = new Mesh(new CircleGeometry(0.0045, 20), new MeshBasicMaterial({ color: 0x1c1e26 })); cam.rotation.x = Math.PI / 2; cam.position.set(0, -0.0008, 1.133); hinge.add(cam);
  // S: the picture. Its flat plane faces the viewer; z grows toward the viewer, y grows up the screen. It is a child of the lid, so it opens with it.
  const S = new Group(); S.position.set(0, -0.0009, 0.588 + 0.006); S.rotation.x = Math.PI / 2; S.scale.set(SCREEN_K, SCREEN_K, 1); hinge.add(S);

  const SW = meta.screen.w / meta.screen.h, U = 1 / meta.screen.h;   // the picture is 1.6 wide and 1 high; one page pixel is U
  const toS = (x, y) => [x * U - SW / 2, 0.5 - y * U];               // page pixels (y down) -> picture units (y up)
  const blank = new Mesh(new PlaneGeometry(SW, 1), new MeshBasicMaterial({ map: keep(tex(imgBlank)), color: 0x000000, toneMapped: false })); blank.position.z = 0.0008; blank.renderOrder = 1; S.add(blank);
  const home = new Mesh(new PlaneGeometry(SW, 1), new MeshBasicMaterial({ map: keep(tex(imgHome)), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); home.position.z = 0.0016; home.renderOrder = 2; S.add(home);
  const columns = new Mesh(new PlaneGeometry(SW, 1), new MeshBasicMaterial({ map: keep(canvasTex(columnsTexture(meta.screen.w, meta.screen.h))), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); columns.position.z = 0.0022; columns.renderOrder = 3; S.add(columns);

  // the glass: a faint streak that slides over the picture as the camera moves, and the light the picture throws on the keyboard
  const glassMap = keep(canvasTex(glassTexture())); glassMap.wrapS = RepeatWrapping; glassMap.repeat.set(0.62, 1);
  const gloss = new Mesh(new PlaneGeometry(SW, 1), new MeshBasicMaterial({ map: glassMap, transparent: true, opacity: 0.2, depthWrite: false, blending: AdditiveBlending, toneMapped: false })); gloss.position.z = 0.04; gloss.renderOrder = 60; S.add(gloss);
  const spillMap = keep(canvasTex(spillTexture()));
  const spill = new Mesh(new PlaneGeometry(1.9, 1.2), new MeshBasicMaterial({ map: spillMap, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, toneMapped: false })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, deckY + 0.012, kz0 + 0.14); spill.renderOrder = 4; laptop.add(spill);

  // the shadows on the table: one tight where the laptop touches, one wide and soft
  const tightMap = keep(canvasTex(footprint(9, 0.92, 86, 76))), wideMap = keep(canvasTex(footprint(26, 0.55, 104, 88)));
  const mkShadow = (map, w, d) => { const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -0.003; m.renderOrder = -2; scene.add(m); return m; };
  const shTight = mkShadow(tightMap, LW * 1.5, LD * 1.72), shWide = mkShadow(wideMap, LW * 1.5, LD * 1.8);

  /* ---------- the page, piece by piece ---------- */
  const atlasTex = keep(tex(imgLayers)), wireTex = keep(canvasTex(wireAtlas(meta)));
  const pgeo = new PlaneGeometry(1, 1);
  const wipeMat = (map, p) => new ShaderMaterial({
    uniforms: { map: { value: map }, rect: { value: new Vector4(p.ax / meta.atlas.w, 1 - (p.ay + p.h) / meta.atlas.h, p.w / meta.atlas.w, p.h / meta.atlas.h) }, prog: { value: 0 }, dir: { value: new Vector2(1, 0) }, soft: { value: 0.12 }, alpha: { value: 1 } },
    vertexShader: WIPE_V, fragmentShader: WIPE_F, transparent: true, depthWrite: false
  });
  const pieces = meta.pieces.map((p, i) => {
    const plan = PLAN[p.name];
    const wire = new Mesh(pgeo, wipeMat(wireTex, p)), real = new Mesh(pgeo, wipeMat(atlasTex, p));
    wire.renderOrder = 10 + i * 0.01; real.renderOrder = 20 + i * 0.1;
    wire.material.uniforms.dir.value.set(...plan.wire[2]); real.material.uniforms.dir.value.set(...plan.real[2]);
    [wire, real].forEach((m) => { m.visible = false; S.add(m); });
    const [cx, cy] = toS(p.x + p.w / 2, p.y + p.h / 2);
    return { p, plan, wire, real, cx, cy, sw: p.w * U, sh: p.h * U };
  });

  /* guides drawn in from the edges: the margins, the middle, the bar's lower edge */
  const guideDefs = [['v', 33, PALETTE[0]], ['v', 720, PALETTE[2]], ['v', 1407, PALETTE[0]], ['h', 72, PALETTE[0]], ['h', 460, PALETTE[2]], ['h', 700, PALETTE[0]]];
  const guides = guideDefs.map(([kind, at, color], i) => {
    const m = new Mesh(new PlaneGeometry(kind === 'v' ? 0.0028 : SW, kind === 'v' ? 1 : 0.0028), new MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.renderOrder = 8; m.visible = false; S.add(m); const [gx, gy] = toS(at, at); return { m, kind, x: gx, y: gy, i };
  });

  /* the word: typed on the empty artboard, then carried to the bar to become the logo */
  const WORD = 'blancanvas', FULL = WORD + '.', FS = 130, SS = 2;
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `700 ${FS * SS}px "Bricolage Grotesque", "Avenir Next", system-ui, sans-serif`;
  const w10 = meas.measureText(WORD).width / SS, w11 = meas.measureText(FULL).width / SS, pw = w11 - w10, wAt = (n) => meas.measureText(FULL.slice(0, n)).width / SS;
  const wordCv = document.createElement('canvas'); wordCv.width = Math.ceil((w10 + 60) * SS); wordCv.height = Math.ceil(FS * 1.5 * SS);
  const wordG = wordCv.getContext('2d'); let wordN = -1;
  const drawWord = (n) => {
    if (n === wordN) return; wordN = n;
    wordG.clearRect(0, 0, wordCv.width, wordCv.height); wordG.font = meas.font; wordG.fillStyle = INK; wordG.textBaseline = 'alphabetic';
    wordG.fillText(WORD.slice(0, Math.min(n, 10)), 30 * SS, FS * 1.12 * SS); wordTex.needsUpdate = true;
  };
  const wordTex = keep(canvasTex(wordCv));
  const dotCv = sheet(Math.ceil((pw + 20) * SS), wordCv.height, (g) => { g.font = meas.font; g.fillStyle = INK; g.fillText('.', 4 * SS, FS * 1.12 * SS); });
  const dotTex = keep(canvasTex(dotCv));
  const word = new Group(); word.renderOrder = 50; S.add(word);
  const flatM = (map, w, h, z, order) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.position.z = z; m.renderOrder = order; return m; };
  const wordPlane = flatM(wordTex, wordCv.width / SS * U, wordCv.height / SS * U, 0.004, 50);
  const dotPlane = flatM(dotTex, dotCv.width / SS * U, dotCv.height / SS * U, 0.004, 50);
  // "blancanvas" is centred on the group; the full stop sits to its right (the plane's centre is offset so the left edges line up)
  wordPlane.position.x = 0; dotPlane.position.x = (w10 / 2 + dotCv.width / SS / 2 - 4) * U;
  word.add(wordPlane, dotPlane);
  const caret = new Mesh(new PlaneGeometry(0.0065 * (FS / 100), FS * 0.86 * U), new MeshBasicMaterial({ color: 0x15131a, transparent: true, depthWrite: false, toneMapped: false })); caret.position.z = 0.0045; caret.renderOrder = 51; word.add(caret);
  // the selection frame a design tool would draw: handles, and the size badge
  const PAD = 26, FW = w11 + PAD * 2, FH = FS * 1.0 + PAD * 2;
  const selCv = sheet(Math.ceil((FW + 40) * SS), Math.ceil((FH + 90) * SS), (g, w, h) => {
    g.scale(SS, SS); const x = 20, y = 14; g.strokeStyle = PALETTE[0]; g.lineWidth = 2.4; g.strokeRect(x, y, FW, FH);
    g.fillStyle = '#fff'; [[x, y], [x + FW, y], [x, y + FH], [x + FW, y + FH]].forEach(([hx, hy]) => { g.fillRect(hx - 6, hy - 6, 12, 12); g.strokeRect(hx - 6, hy - 6, 12, 12); });
    const label = `${Math.round(FW)} × ${Math.round(FH)}`; g.font = '700 22px "Bricolage Grotesque", system-ui, sans-serif'; const lw = g.measureText(label).width + 28;
    g.fillStyle = PALETTE[0]; rr(g, x + FW / 2 - lw / 2, y + FH + 22, lw, 34, 8); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x + FW / 2, y + FH + 40);
  });
  const sel = flatM(keep(canvasTex(selCv)), selCv.width / SS * U, selCv.height / SS * U, 0.0035, 49);
  // the frame is centred on the full phrase; its plane is centred on the frame plus the badge below, so shift it up a little
  sel.position.set(pw / 2 * U, -((FH + 90) / 2 - 14 - FH / 2) * U, 0.0035);
  word.add(sel);
  word.visible = false;

  const pointerTex = keep(canvasTex(pointerTexture()));
  const PTR = 0.07;
  const pointer = new Mesh(new PlaneGeometry(PTR, PTR), new MeshBasicMaterial({ map: pointerTex, transparent: true, depthWrite: false, toneMapped: false })); pointer.renderOrder = 70; pointer.visible = false; S.add(pointer);

  /* the word's journey: where it sits (page pixels), how big, where the pointer takes it */
  const C0 = [720, 438];                                        // the middle of the artboard
  const logo = meta.logo || { x: 32, y: 15, w: 143, h: 41 }, LC = [logo.x + logo.w / 2, logo.y + logo.h / 2];
  const sL = 112 / w10;                                         // the logo's lettering is 112 px wide on the page
  const typeAt = [2.85, 3.01, 3.13, 3.27, 3.47, 3.58, 3.71, 3.86, 3.98, 4.16, 4.3]; // when each of the 11 characters lands: a person's rhythm

  /* the pointer: its stops, in page pixels */
  // where the lower right handle of the selection is, for the word at a given point of its flight (page pixels)
  const handleAt = (land, arc) => {
    const s = mix(1, sL, land), cx = mix(C0[0] - pw / 2, LC[0], land), cy = mix(C0[1], LC[1], land) - 130 * arc;
    return [cx + (FW / 2 + pw / 2) * s, cy + (FH / 2) * s];
  };
  const [HX, HY] = handleAt(1, 0);
  const PTR_KEYS = [
    [5.95, HX, HY], [6.5, 700, 300], [7.0, 1300, 205], [7.3, 1300, 205], [7.9, 1180, 440], [8.5, 380, 330], [9.0, 700, 420], [9.5, 700, 430], [10.2, 700, 760], [10.9, 720, 805], [11.5, 1150, 840]
  ];
  const CLICKS = [7.2, 9.1, 10.9];

  /* ---------- the picture, from the time ---------- */
  let fitDist = 6, viewW = 1, viewH = 1;
  function fit() {
    const a = viewW / viewH, th = Math.tan(rad(camera.fov) / 2);
    fitDist = Math.max(2.5 / (0.92 * 2 * th * a), 1.75 / (0.84 * 2 * th));
  }
  const openAt = (t) => curve(LID, t)[0];
  function show(t) {
    /* the laptop and the camera */
    const theta = openAt(t), open01 = clamp01(theta / 60), b = out3(seg(t, 2.0, 3.0));
    hinge.rotation.x = -rad(theta);
    const [az, el, mult, ty] = curve(CAMERA, t), D = fitDist * Math.max(mult, 0.8);
    const a = rad(az), e = rad(el);
    camera.position.set(D * Math.sin(a) * Math.cos(e), ty + D * Math.sin(e), D * Math.cos(a) * Math.cos(e)); camera.lookAt(0, ty, 0);
    const sweep = rad(-60 + 95 * seg(t, 0, 15)); envMats.forEach((m) => { m.envMapRotation.y = sweep; });
    shWide.position.z = -0.12 * open01; shWide.scale.set(1, 1 + 0.18 * open01, 1); shWide.material.opacity = 0.95; shTight.material.opacity = 1;
    /* the display: it wakes from black, and its light falls on the keys */
    blank.material.color.setScalar(b); blank.visible = b > 0.002;
    spill.material.opacity = 0.2 * b * open01;
    gloss.material.opacity = mix(0.5, 0.2, b) * (0.35 + 0.65 * open01); glassMap.offset.x = 0.05 + (az + 45) * 0.0125 + 0.15 * (theta / 111);
    const homeA = inOut(seg(t, 11.7, 12.5)); home.material.opacity = homeA; home.visible = homeA > 0.002;
    const settled = homeA >= 0.999;

    /* the word */
    const n = typeAt.filter((x) => t >= x).length;
    const land = inOut(seg(t, 5.0, 5.95)), arc = Math.sin(Math.PI * land);
    const wordOn = n > 0 && t < 7.6;
    word.visible = wordOn;
    if (wordOn) {
      drawWord(n);
      const s = mix(1, sL, land), sx = mix(C0[0] - (pw / 2), LC[0], land), sy = mix(C0[1], LC[1], land) - 130 * arc;
      const [wx, wy] = toS(sx, sy);                     // (until it flies, the typed phrase, full stop included, is what is centred)
      word.position.set(wx, wy, 0.004); word.scale.setScalar(s); word.rotation.z = -0.045 * arc;
      const dotA = (t >= typeAt[10] ? 1 : 0) * (1 - seg(t, 5.0, 5.5));
      dotPlane.visible = dotA > 0.01; dotPlane.material.opacity = dotA;
      const wordA = 1 - seg(t, 7.1, 7.5) * land; wordPlane.material.opacity = 1;
      word.children.forEach((c) => { if (c.material && c !== dotPlane && c !== sel && c !== caret) c.material.opacity = wordA; });
      const showCaret = t < 5.12 && n > 0 && !(land > 0.02);
      const blinkOn = t < typeAt[10] + 0.1 || ((t - typeAt[10] - 0.1) * 2.2) % 1 < 0.55;
      caret.visible = showCaret && blinkOn;
      caret.position.set((-w10 / 2 + wAt(Math.min(n, 11))) * U + 0.002, 4 * U, 0.0045);
      const selA = out3(seg(t, 4.5, 4.95)) * (1 - seg(t, 5.0, 5.3));
      sel.visible = selA > 0.005; sel.material.opacity = selA; sel.scale.setScalar(mix(0.965, 1, out3(seg(t, 4.5, 4.95))));
    }

    /* layout guides and the columns */
    const gIn = (i) => out4(seg(t, 5.15 + i * 0.12, 5.95 + i * 0.12)), gOut = seg(t, 9.3, 10.2);
    guides.forEach((g) => {
      const k = gIn(g.i), vis = k > 0.002 && gOut < 0.998 && !settled;
      g.m.visible = vis; g.m.material.opacity = 0.6 * (1 - gOut);
      // each line grows from one edge: the verticals from the top or the bottom, the horizontals from the left or the right
      if (g.kind === 'v') { g.m.scale.set(1, k, 1); g.m.position.set(g.x, (g.i % 2 ? 1 : -1) * (1 - k) * 0.5, 0.0026); }
      else { g.m.scale.set(k, 1, 1); g.m.position.set((g.i % 2 ? 1 : -1) * (1 - k) * SW / 2, g.y, 0.0026); }
    });
    const colA = out3(seg(t, 5.35, 6.1)) * (1 - seg(t, 8.2, 9.2)); columns.visible = colA > 0.003 && !settled; columns.material.opacity = colA;

    /* the pieces */
    pieces.forEach((q) => {
      const [ws, wd] = q.plan.wire, [rs, rd, , style] = q.plan.real;
      const wp = out3(seg(t, ws, ws + wd)), rp = seg(t, rs, rs + rd);
      const covered = seg(t, rs + rd * 0.7, rs + rd + 0.45);
      const wa = (1 - covered) * (settled ? 0 : 1);
      const wu = q.wire.material.uniforms, ru = q.real.material.uniforms;
      q.wire.visible = wp > 0.001 && wa > 0.002; wu.prog.value = wp; wu.alpha.value = wa;
      q.wire.position.set(q.cx, q.cy, 0.003); q.wire.scale.set(q.sw, q.sh, 1);
      let prog = out3(rp), alpha = 1, dx = 0, dy = 0, rz = 0, sc = 1;
      if (style === 'pop') { prog = 1; alpha = clamp01(rp * 4); sc = mix(0.55, 1, outBack(rp)); }
      else if (style === 'drop') { prog = 1; alpha = clamp01(rp * 3.5); const e = outBack(rp); dy = (1 - e) * 0.07; rz = (1 - e) * -0.09; sc = mix(1.06, 1, e); }
      else if (style === 'step') { dx = (1 - out3(rp)) * -0.045; }
      q.real.visible = rp > 0.001 && !(settled && t > 12.6); ru.prog.value = prog; ru.alpha.value = alpha;
      q.real.position.set(q.cx + dx, q.cy + dy, 0.004); q.real.rotation.z = rz; q.real.scale.set(q.sw * sc, q.sh * sc, 1);
    });

    /* the pointer: it takes the word to the bar, then visits each thing that is about to be built */
    const pOn = t > 3.95 && t < 11.9;
    pointer.visible = pOn;
    if (pOn) {
      let x, y;
      if (t < 5.95) { // it arrives from the corner and holds the selection's lower right handle, wherever the word goes
        const [hx, hy] = handleAt(land, arc), k0 = out3(seg(t, 3.95, 4.95));
        x = mix(1240, hx, k0); y = mix(760, hy, k0);
      } else [x, y] = curve(PTR_KEYS, t);
      const clickK = CLICKS.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c) / 0.14), 0);
      const [tx, ty2] = toS(x, y);
      pointer.scale.setScalar(1 - 0.16 * clamp01(clickK));
      pointer.position.set(tx + PTR * (0.5 - 21 / 96), ty2 - PTR * (0.5 - 12 / 96), 0.01);
      pointer.material.opacity = out3(seg(t, 3.95, 4.3)) * (1 - seg(t, 11.5, 11.9));
    }
    renderer.render(scene, camera);
  }

  /* ---------- the clock: one timeline, a pause that stops the loop, a visitor who can leave and come back ---------- */
  let t = 0, phase = 'idle'; // idle (waiting to come into view) | auto (0-5) | hold (frozen at 5) | play (to 15) | done (frozen at 15) | qa
  let visible = false, tabOn = !document.hidden, raf = 0, last = 0, armed = true, lost = false, evMask = 0;
  const emit = (name, extra) => { try { onEvent({ name, ...extra }); } catch (err) { /* the page's listener must never stop the film */ } };
  const running = () => !lost && visible && tabOn && (phase === 'auto' || phase === 'play');
  const kick = () => { if (!raf && running()) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  /* quality: if frames are slow, draw fewer pixels first, then fewer frames */
  const ring = []; let slowFor = 0, fpsCap = 60;
  function watch(dtMs) {
    if (dtMs > 150) return; // a stall (the tab was busy or in the background) says nothing about how heavy the picture is
    ring.push(dtMs); if (ring.length > 40) ring.shift();
    if (ring.length < 40) return;
    const avg = ring.reduce((x, y) => x + y, 0) / ring.length;
    if (avg > (fpsCap === 60 ? 23 : 40)) slowFor++; else slowFor = 0;
    if (slowFor > 20) { slowFor = 0; ring.length = 0; if (dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); } else if (fpsCap === 60) fpsCap = 30; }
  }
  function frame(now) {
    raf = 0;
    if (!running()) return;
    if (fpsCap === 30 && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    const dtMs = Math.max(0, now - last); last = now;
    t += Math.min(dtMs, 1200) / 1000;   // real time: a slow frame skips ahead, it never stretches the film
    watch(dtMs);
    if (phase === 'auto' && t >= HOLD_AT) { t = HOLD_AT; phase = 'hold'; show(t); emit('hold', { t }); return; }
    if (phase === 'play') {
      if (!(evMask & 1) && t >= REVEAL_AT) { evMask |= 1; emit('reveal', { t }); }
      if (t >= FULL_SECONDS) { t = FULL_SECONDS; phase = 'done'; show(t); emit('done', { t }); return; }
    }
    show(t);
    raf = requestAnimationFrame(frame);
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); viewW = Math.max(2, r.width); viewH = Math.max(2, r.height);
    renderer.setSize(viewW, viewH, false); camera.aspect = viewW / viewH; camera.updateProjectionMatrix(); fit();
  }
  const ro = new ResizeObserver(() => { resize(); show(t); }); // a resize clears the canvas, so draw again at once, even while paused
  ro.observe(canvas);
  const onVis = () => { tabOn = !document.hidden; if (tabOn) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  document.addEventListener('visibilitychange', onVis);
  const onLost = (e) => { e.preventDefault(); lost = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } emit('failed'); };
  canvas.addEventListener('webglcontextlost', onLost);
  resize();
  // warm up: compile every shader and upload every texture now, while nothing is moving, so no frame of the film ever stalls on a first use
  scene.traverse((o) => { o.visible = true; });
  renderer.compile(scene, camera); textures.forEach((x) => renderer.initTexture(x));
  show(0);

  return {
    get phase() { return phase; },
    get time() { return t; },
    /* `ratio` is how much of the laptop is in view: it draws only while that is more than a sliver, and the opening starts by itself
       the first time most of it is */
    setVisible(ratio) {
      const v = ratio > 0.02;
      if (v === visible && !(v && armed)) return;
      visible = v;
      if (v && armed && phase === 'idle' && ratio >= 0.3) { armed = false; phase = 'auto'; emit('start'); }
      if (v) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    /* the visitor's button: from the held frame to the end, or the whole film again with no pause */
    play() {
      if (phase === 'auto' || phase === 'hold') { phase = 'play'; evMask = 0; emit('resume', { t }); }
      else if (phase === 'done' || phase === 'idle') { t = 0; evMask = 0; armed = false; phase = 'play'; emit('start'); emit('resume', { t: 0 }); }
      else return;
      show(t); kick();
    },
    resize,
    // for testing: draw the film at exactly this moment and stay there
    seek(tt) { phase = 'qa'; if (raf) { cancelAnimationFrame(raf); raf = 0; } t = tt; show(t); },
    stats() { return { avgMs: ring.length ? +(ring.reduce((x, y) => x + y, 0) / ring.length).toFixed(1) : 0, dpr, fpsCap, looping: !!raf, frames: renderer.info.render.frame, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; },
    destroy() {
      if (raf) cancelAnimationFrame(raf); raf = 0; ro.disconnect(); document.removeEventListener('visibilitychange', onVis); canvas.removeEventListener('webglcontextlost', onLost);
      scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; m.dispose && m.dispose(); } });
      textures.forEach((x) => x.dispose()); env.dispose(); keyGeo.dispose(); renderer.dispose();
    }
  };
}
