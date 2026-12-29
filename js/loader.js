/* Loading screen: an arcade cabinet, played as one short intro with a fixed length: 3 s on desktop, 2 s on
   phones. The length counts from the first frame that is really on screen to the moment the overlay is gone,
   and it is never cut short because the hero got ready early, nor stretched because something is late.
   The hero loads in parallel behind it; when the intro ends the page opens without waiting for anything else. */
(() => {
  const loader = document.getElementById('loader');
  const byId = (id) => document.getElementById(id);
  const body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1500px)').matches; // decided once; resizing later never restarts anything

  const behind = () => [...body.children].filter((n) => n !== loader && n.tagName !== 'SCRIPT');
  const release = () => {
    behind().forEach((n) => { n.inert = false; });
    body.classList.remove('loading');
    body.classList.add('ready');
  };

  // Back/forward, restored pages and the catalog pages (/work/...): no intro, go straight to the page.
  const nav = performance.getEntriesByType?.('navigation')?.[0];
  if ((nav && nav.type === 'back_forward') || document.documentElement.classList.contains('is-catalog')) {
    release();
    loader.remove();
    return;
  }

  const machine = byId('machine'), crt = byId('crt'), stage = byId('stage'), runner = byId('runner');
  const startBtn = byId('startBtn'), pop = byId('pop');

  const DURATION = phone ? 2000 : 3000;   // first visible frame -> overlay gone
  const EXIT = calm ? 150 : 350;          // the last stretch: transition into the hero
  const REVEAL = calm ? 0 : 200;          // when inside the exit the page itself is handed over
  const ART_WAIT = 350;                   // longest we wait for the loader's own art before using the CSS stand-in

  /* ---------- the game: one thing to collect for each place waiting inside ---------- */
  const loaderArt = {
    pencil: 'assets/loader/pencil.webp', cap: 'assets/loader/cap.webp', plane: 'assets/loader/plane.webp',
    bolt: 'assets/loader/bolt.webp', pad: 'assets/loader/pad.webp'
  };
  const make = (tag, parent) => parent.appendChild(document.createElement(tag));
  const inId = /^\/id(\/|$)/.test(location.pathname), ID = { Work: 'Karya', About: 'Tentang', Story: 'Cerita', Price: 'Harga', Contact: 'Kontak' };   // the dictionary (js/lang.js) comes later
  const levels = [
    ['Work', 'pencil', 0.16], ['About', 'cap', 0.34], ['Story', 'plane', 0.52], ['Price', 'bolt', 0.7], ['Contact', 'pad', 0.88]
  ].map(([en, art, at]) => {
    const name = inId ? ID[en] : en;
    const item = make('li', byId('loot'));
    make('img', item).src = loaderArt[art];
    item.firstChild.alt = '';
    const chip = make('li', byId('levels'));
    chip.textContent = name;
    return { name, at, item, chip, got: false };
  });
  const blocks = Array.from({ length: 20 }, () => make('i', byId('bar')));

  function jump() {
    runner.classList.remove('jump'); void runner.offsetWidth; runner.classList.add('jump');
  }

  // The bar and the collected items follow the intro's own clock. They are animation, not a download count.
  function progress(p) {
    let got = 0;
    blocks.forEach((b, i) => b.classList.toggle('on', p >= (i + 1) / blocks.length));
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
      if (level.got) got++;
      const x = meet + Math.max(0, level.at - p) * reach * 3.4 - level.item.offsetWidth / 2;
      level.item.style.translate = `${x.toFixed(1)}px 0`;
    }
    byId('loadNum').textContent = byId('stampNum').textContent = `${got}/${levels.length}`;
  }

  /* ---------- one controller: every timer lives here, and closing can only happen once ---------- */
  let began = false, leaving = false, closed = false, raf = 0, t0 = 0;
  const timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, Math.max(0, ms))); };

  function teardown() {
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf);
    removeEventListener('keydown', keys, true);
    document.removeEventListener('DOMContentLoaded', lockBehind);
  }

  function lockBehind() { if (!closed) behind().forEach((n) => { n.inert = true; }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lockBehind, { once: true });
  else lockBehind();

  function reveal() {
    if (closed) return;
    closed = true;
    release();                      // scroll, focus and clicks work from here; the overlay only fades
    loader.classList.add('done');
  }

  function remove(reason) {
    teardown();
    reveal();
    loader.remove();
    performance.mark('loader-end', { detail: { reason, ms: Math.round(performance.now() - t0) } });
  }

  // The closing transition: zoom into the screen, hand the page over, fade away. Safe to call repeatedly.
  function close(reason, exit = EXIT, handover = REVEAL) {
    if (leaving) return;
    leaving = true;
    cancelAnimationFrame(raf);
    progress(1);
    if (!calm) {
      const screen = crt.getBoundingClientRect(), box = machine.getBoundingClientRect();
      const cx = screen.left + screen.width / 2, cy = screen.top + screen.height / 2;
      const scale = Math.max(innerWidth / screen.width, innerHeight / screen.height) * 1.15;
      machine.style.transformOrigin = `${cx - box.left}px ${cy - box.top}px`;
      machine.style.transform = `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${scale})`;
      loader.classList.add('jump');
    }
    later(reveal, handover);
    later(() => remove(reason), exit);
  }

  function begin(now) {
    if (began) return;
    began = true;
    t0 = now ?? performance.now();
    performance.mark('loader-start');
    // every beat is placed from this one moment, so a late asset or slow frame never restarts the clock
    later(() => close('time'), DURATION - EXIT - (performance.now() - t0));
    const frame = (n) => {
      if (leaving) return;
      progress(Math.min(1, (n - t0) / (DURATION - EXIT)));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  /* ---------- the opening frame: wait briefly for the loader's own art, then play with what we have ---------- */
  const art = ['assets/loader/cabinet.webp', 'assets/loader/lockers.webp', 'assets/loader/runner.png'];
  const fetched = art.map((src) => new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(true);
    img.onerror = () => ok(false);
    img.src = src;
    if (img.complete && img.naturalWidth) ok(true);
  }));
  const cabinet = fetched[0];
  progress(0);
  Promise.race([
    Promise.all(fetched),
    new Promise((ok) => setTimeout(ok, ART_WAIT))
  ]).then(async () => {
    if (closed) return;
    // cabinet art not here yet (late or failed): play with the CSS cabinet, and let the art in if it arrives
    const hasCabinet = await Promise.race([cabinet, Promise.resolve(false)]);
    if (!hasCabinet) {
      loader.classList.add('noart');
      cabinet.then((ok) => { if (ok) loader.classList.remove('noart'); });
    }
    loader.classList.add('live');
    // the clock starts on the first frame that is actually presented; a hidden tab falls back to a timer
    requestAnimationFrame(() => requestAnimationFrame((n) => begin(n)));
    later(() => begin(), 120);
  });

  /* ---------- the controls really work: jump on touch, leave early on Escape ---------- */
  loader.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.crt, .deck span, .deck i')) jump();
  });
  startBtn.addEventListener('click', () => {
    jump();
    startBtn.classList.remove('nope'); void startBtn.offsetWidth; startBtn.classList.add('nope');
  });
  function keys(e) {
    if (![' ', 'Enter', 'ArrowUp', 'Escape'].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.key === 'Escape') { began = true; t0 = t0 || performance.now(); close('skip', 200, 100); } else jump();
  }
  addEventListener('keydown', keys, true);
})();
