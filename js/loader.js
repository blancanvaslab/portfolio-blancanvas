/* Loading screen: real progress over the art the first scenes need, then a paint-wipe exit. */
(() => {
  const loader = document.getElementById('loader');
  const num = document.getElementById('loadNum'), tip = document.getElementById('loadTip');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ART = [
    ...['jeans', 'blink', 'wave', 'wave-b', 'think', 'wow', 'jump', 'paint'].map((n) => `assets/mascot/${n}.webp`),
    ...['pencil', 'tube', 'scissors', 'brush', 'swatches', 'splat'].map((n) => `assets/tools/${n}.webp`),
    ...Array.from({ length: 9 }, (_, i) => `assets/stickers/s${i + 1}.webp`),
    'assets/work/poster-jazz.webp', 'assets/work/pack-fizz.webp', 'assets/work/char-noodle.webp'
  ];
  const TIPS = ['Stretching the canvas…', 'Waking up Blan…', 'Squeezing the paint tubes…', 'Hiding stickers under the white…', 'Sharpening one very fat pencil…'];

  let done = 0;
  const total = ART.length + 1;
  const tick = () => { done++; };
  ART.forEach((src) => { const i = new Image(); i.onload = i.onerror = tick; i.src = src; });
  (document.fonts?.ready || Promise.resolve()).then(tick);

  const started = performance.now();
  const MIN = calm ? 200 : 1800, MAX = 8000; // never trap a visitor behind a slow file
  let shown = 0, tipAt = 0, finished = false;

  const behind = () => [...document.body.children].filter((n) => n !== loader && n.tagName !== 'SCRIPT');
  document.addEventListener('DOMContentLoaded', () => { if (!finished) behind().forEach((n) => { n.inert = true; }); });

  function finish() {
    if (finished) return;
    finished = true;
    num.textContent = 100;
    loader.style.setProperty('--p', 1);
    tip.textContent = 'Ready. Go make a mess!';
    setTimeout(() => {
      behind().forEach((n) => { n.inert = false; });
      document.body.classList.remove('loading');
      document.body.classList.add('ready');
      loader.classList.add('done');
      setTimeout(() => loader.remove(), calm ? 0 : 1400);
    }, calm ? 0 : 320);
  }

  function frame() {
    if (finished) return;
    const t = performance.now() - started;
    // The bar follows real progress, but never runs faster than the minimum show time.
    const goal = Math.min(done / total, t / MIN);
    shown += (goal - shown) * 0.18;
    const pct = Math.min(99, Math.floor(shown * 100));
    num.textContent = pct;
    loader.style.setProperty('--p', pct / 100);
    const next = Math.min(TIPS.length - 1, Math.floor(shown * TIPS.length));
    if (next !== tipAt) { tipAt = next; tip.textContent = TIPS[next]; }
    if ((done >= total && t >= MIN && shown > 0.97) || t > MAX) finish();
    else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(finish, MAX + 500); // covers background tabs, where animation frames pause
})();
