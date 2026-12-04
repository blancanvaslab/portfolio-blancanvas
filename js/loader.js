/* Loading screen: an arcade cabinet. Real progress over the art the first scenes need drives a little
   game: pixel Blan runs and collects one item per section, then "Press start" zooms into the screen. */
(() => {
  const loader = document.getElementById('loader');
  const byId = (id) => document.getElementById(id);
  const machine = byId('machine'), crt = byId('crt'), stage = byId('stage'), runner = byId('runner');
  const startBtn = byId('startBtn'), pop = byId('pop');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loaderArt = {
    lockers: 'assets/loader/lockers.webp',
    cabinet: 'assets/loader/cabinet.webp',
    pencil: 'assets/loader/pencil.webp',
    tube: 'assets/loader/tube.webp',
    cap: 'assets/loader/cap.webp',
    plane: 'assets/loader/plane.webp',
    pad: 'assets/loader/pad.webp',
    bolt: 'assets/loader/bolt.webp',
    runner: 'assets/loader/runner.png'
  };

  const ART = [
    ...Object.values(loaderArt),
    'https://img.adhityaalba.com/blancanvas/assets-scenes-behind.webp',
    ...['jeans', 'blink', 'wave', 'wave-b', 'invite', 'think', 'wow', 'jump', 'paint'].map((n) => `https://img.adhityaalba.com/blancanvas/assets-mascot-${n}.webp`),
    'https://img.adhityaalba.com/blancanvas/assets-scenes-playground.webp',
    ...['pencil', 'tube', 'scissors', 'brush', 'swatches', 'splat'].map((n) => `https://img.adhityaalba.com/blancanvas/assets-tools-${n}.webp`),
    ...Array.from({ length: 9 }, (_, i) => `https://img.adhityaalba.com/blancanvas/assets-stickers-s${i + 1}.webp`),
    'https://img.adhityaalba.com/blancanvas/assets-work-poster-jazz.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-pack-feed.webp', 'https://img.adhityaalba.com/blancanvas/assets-work-char-noodle.webp'
  ];

  /* ---------- the game: one thing to collect for each place waiting inside ---------- */
  const make = (tag, parent) => parent.appendChild(document.createElement(tag));
  const levels = [
    ['Work', 'pencil', 0.16], ['About', 'cap', 0.34], ['Story', 'plane', 0.52], ['Price', 'bolt', 0.7], ['Contact', 'pad', 0.88]
  ].map(([name, art, at]) => {
    const item = make('li', byId('loot'));
    make('img', item).src = loaderArt[art];
    item.firstChild.alt = '';
    const chip = make('li', byId('levels'));
    chip.textContent = name;
    return { name, at, item, chip, got: false };
  });
  const blocks = Array.from({ length: 20 }, () => make('i', byId('bar')));

  let done = 0;
  const total = ART.length + 1;
  const tick = () => { done++; };
  ART.forEach((src) => { const i = new Image(); i.onload = i.onerror = tick; i.src = src; });
  (document.fonts?.ready || Promise.resolve()).then(tick);

  function jump() {
    runner.classList.remove('jump'); void runner.offsetWidth; runner.classList.add('jump');
  }

  function progress(p) {
    const pct = Math.floor(p * 100);
    byId('loadNum').textContent = String(pct).padStart(3, '0');
    byId('stampNum').textContent = `${pct}%`;
    loader.dataset.progress = pct;
    blocks.forEach((b, i) => b.classList.toggle('on', p >= (i + 1) / blocks.length));
    // each item slides toward Blan and arrives exactly when its share has loaded
    const reach = stage.clientWidth, meet = runner.offsetLeft + runner.offsetWidth * 0.55;
    for (const level of levels) {
      if (!level.got && p >= level.at) {
        level.got = true;
        level.item.classList.add('got');
        level.chip.classList.add('on');
        pop.textContent = `+1 ${level.name.toUpperCase()}`;
        pop.classList.remove('show'); void pop.offsetWidth; pop.classList.add('show');
        if (p < 1) jump();
      }
      const x = meet + Math.max(0, level.at - p) * reach * 3.4 - level.item.offsetWidth / 2;
      level.item.style.translate = `${x.toFixed(1)}px 0`;
    }
  }

  const started = performance.now();
  const MIN = calm ? 200 : 2200, MAX = 5000; // about four seconds in all; never trap a visitor behind a slow file
  const LINGER = 700;                        // how long "Press start" waits before starting by itself
  let shown = 0, ready = false, leaving = false, auto;

  const behind = () => [...document.body.children].filter((n) => n !== loader && n.tagName !== 'SCRIPT');
  document.addEventListener('DOMContentLoaded', () => { if (!leaving) behind().forEach((n) => { n.inert = true; }); });

  function reveal() {
    behind().forEach((n) => { n.inert = false; });
    document.body.classList.remove('loading');
    document.body.classList.add('ready');
    loader.classList.add('done');
    removeEventListener('keydown', keys, true);
    setTimeout(() => loader.remove(), calm ? 0 : 600);
  }

  // Zoom until the screen fills the window, then hand over to the page.
  function start() {
    if (leaving) return;
    leaving = true;
    clearTimeout(auto);
    if (calm) { reveal(); return; }
    const screen = crt.getBoundingClientRect(), box = machine.getBoundingClientRect();
    const cx = screen.left + screen.width / 2, cy = screen.top + screen.height / 2;
    const scale = Math.max(innerWidth / screen.width, innerHeight / screen.height) * 1.15;
    machine.style.transformOrigin = `${cx - box.left}px ${cy - box.top}px`;
    machine.style.transform = `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${scale})`;
    loader.classList.add('jump');
    setTimeout(reveal, 760);
  }

  function finish() {
    if (ready) return;
    ready = true;
    progress(1);
    loader.classList.add('composed');
    byId('startLabel').textContent = 'Press start';
    if (calm) { start(); return; }
    jump();
    auto = setTimeout(start, LINGER);
  }

  /* ---------- the controls really work: jump while loading, start when ready ---------- */
  function play() {
    if (ready) start();
    else jump();
  }
  loader.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.crt, .deck span, .deck i')) play();
  });
  startBtn.addEventListener('click', () => {
    if (ready) { start(); return; }
    jump();
    startBtn.classList.remove('nope'); void startBtn.offsetWidth; startBtn.classList.add('nope');
  });
  function keys(e) {
    if (![' ', 'Enter', 'ArrowUp', 'Escape'].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.key === 'Escape') { finish(); start(); } else play();
  }
  addEventListener('keydown', keys, true);

  let before = started;
  function frame(now) {
    if (!loader.isConnected || ready) return;
    // A frame's timestamp can be a shade earlier than `started`, so never count below zero.
    const t = Math.max(0, now - started);
    // The count follows real progress, but never runs faster than the minimum show time.
    // Easing is by elapsed time, so a slow device that draws fewer frames keeps the same pace.
    const goal = Math.min(done / total, t / MIN);
    shown += (goal - shown) * (1 - 0.84 ** (Math.max(0, now - before) / 16.7));
    before = now;
    progress(Math.min(0.99, shown));
    if ((done >= total && t >= MIN && shown > 0.975) || t > MAX) finish();
    else requestAnimationFrame(frame);
  }
  progress(0);
  requestAnimationFrame(frame);
  setTimeout(finish, MAX + 500); // covers background tabs, where animation frames pause
})();
