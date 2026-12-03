/* "Feed Blan!": pick a snack from the vending machine, press PUSH, and Blan reacts. All the words live in BLAN.feed (js/content.js). */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, pick, confetti, blip } = B;
  const F = BLAN.feed, items = F.items;
  const root = $('#snacks'), grid = $('#vendGrid'), keys = $('#vendKeys'), screen = $('#vendScreen'), push = $('#vendPush'), dispenser = $('#vendDispenser');
  const blan = $('#fbBlan'), face = $('#fbImg'), bubble = $('#fbBubble'), meter = $('#fbMeter'), meterNum = $('#fbEnergy');
  const count = $('#fbCount'), battery = $('#fbBattery'), slots = $('#fbSlots'), again = $('#fbAgain');
  const ROWS = ['A', 'B', 'C'], COLS = ['1', '2', '3'];
  const pose = (name) => `https://img.adhityaalba.com/blancanvas/assets-mascot-${name}.webp`;
  let chosen = null, row = '', col = '', busy = false, energy = 0, finished = false, calmDown = 0;
  const got = new Set();

  // Warm up every picture so a reaction never waits for a download.
  new Set(items.map((i) => i.pose).concat(F.idlePose, F.donePose)).forEach((p) => { new Image().src = pose(p); });

  /* ---------- the machine ---------- */
  items.forEach((it, n) => {
    it.code = ROWS[Math.floor(n / 3)] + COLS[n % 3];
    const b = el('button', { type: 'button', class: 'vend-item', 'aria-pressed': 'false', 'aria-label': `${it.code}: ${it.name}` },
      el('img', { src: `https://img.adhityaalba.com/blancanvas/assets-snacks-s${n + 1}.webp`, alt: '', loading: 'lazy', draggable: false }),
      el('span', { class: 'vend-tag' }, el('b', { text: it.code }), el('span', { text: it.name })));
    b.dataset.code = it.code;
    b.addEventListener('click', () => choose(it));
    grid.append(b);
  });
  [...ROWS, ...COLS].forEach((k) => {
    const b = el('button', { type: 'button', class: 'vend-key', text: k, 'aria-label': `Key ${k}` });
    b.dataset.key = k;
    b.addEventListener('click', () => typeKey(k));
    keys.append(b);
  });
  // ten cells in the battery, and a slot in the album for every snack
  for (let i = 0; i < 10; i++) battery.append(el('i'));
  items.forEach((it, n) => slots.append(el('li', {}, el('img', { src: `https://img.adhityaalba.com/blancanvas/assets-snacks-s${n + 1}.webp`, alt: '', draggable: false }))));

  const tile = (it) => $(`.vend-item[data-code="${it.code}"]`, grid);
  const say = (text) => { bubble.textContent = text; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); };
  const show = (text, nope) => {
    screen.textContent = text;
    screen.classList.remove('nope');
    if (nope) { void screen.offsetWidth; screen.classList.add('nope'); }
  };
  function lights() {
    $$('.vend-key', keys).forEach((k) => k.classList.toggle('on', k.dataset.key === row || k.dataset.key === col));
    $$('.vend-item', grid).forEach((t) => t.setAttribute('aria-pressed', String(chosen?.code === t.dataset.code)));
    push.disabled = busy || !chosen;
  }

  function choose(it) {
    if (busy) return;
    chosen = it; [row, col] = it.code.split('');
    show(`${it.code} ${it.name.toUpperCase()}`);
    blip(380, 0.07);
    lights();
  }
  function typeKey(k) {
    if (busy) return;
    const key = $(`.vend-key[data-key="${k}"]`, keys);
    key?.classList.add('hit'); setTimeout(() => key?.classList.remove('hit'), 120);
    if (ROWS.includes(k)) row = k; else col = k;
    const it = items.find((i) => i.code === row + col);
    if (row && col && it) { choose(it); return; }
    chosen = null;
    show(`${row || '_'}${col || '_'}`);
    lights();
  }

  /* ---------- a snack's journey: shelf, slot, Blan ---------- */
  const centre = (node, at = [0.5, 0.5]) => { const r = node.getBoundingClientRect(); return [r.left + r.width * at[0], r.top + r.height * at[1]]; };
  function fly(src, from, to, { ms, arc = 0, ease = 'ease-in-out', end = 1 }) {
    if (calm.matches) return Promise.resolve();
    const piece = el('img', { class: 'fb-fly', src, alt: '' });
    piece.style.left = `${from[0]}px`; piece.style.top = `${from[1]}px`;
    document.body.append(piece);
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const motion = piece.animate([
      { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - arc}px) scale(${(1 + end) / 2 + 0.1}) rotate(180deg)`, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(360deg)` }
    ], { duration: ms, easing: ease, fill: 'forwards' });
    return motion.finished.catch(() => {}).then(() => piece.remove());
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));

  async function dispense() {
    if (busy) return;
    if (!chosen) { show('PICK A SNACK FIRST!', true); return; }
    const it = chosen, n = items.indexOf(it), src = `https://img.adhityaalba.com/blancanvas/assets-snacks-s${n + 1}.webp`, shelfTile = tile(it);
    busy = true; push.disabled = true;
    show('WHIRR… THUNK!');
    blip(90, 0.4, 'sawtooth', 1.3);
    // 1. the snack drops from its shelf into the slot
    const shelf = centre($('img', shelfTile));
    shelfTile.classList.add('dropping');
    dispenser.classList.add('open');
    await fly(src, shelf, centre(dispenser, [0.5, 0.58]), { ms: 700, ease: 'cubic-bezier(.55, 0, 1, .6)', end: 0.9 });
    dispenser.append(el('img', { class: 'vend-landed', src, alt: '' }));
    shelfTile.classList.remove('dropping');
    show('ENJOY!');
    blip(160, 0.12, 'square', 0.6);
    // On a small screen Blan may be out of sight: bring the status area into view first.
    const room = blan.getBoundingClientRect();
    if (room.top < 60 || room.bottom > innerHeight - 20) { blan.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); await wait(650); }
    await wait(300);
    // 2. it flies to Blan's mouth
    const mouth = centre(face, [0.5, 0.2]);
    const landed = $('.vend-landed', dispenser);
    if (landed) landed.remove();
    await fly(src, centre(dispenser, [0.5, 0.58]), mouth, { ms: 850, arc: 120, ease: 'cubic-bezier(.3, .1, .5, 1)', end: 0.4 });
    dispenser.classList.remove('open');
    react(it);
  }

  /* ---------- Blan reacts ---------- */
  function react(it) {
    clearTimeout(calmDown);
    face.src = pose(it.pose);
    blan.className = 'fb-blan';
    void blan.offsetWidth;
    blan.classList.add(it.anim);
    say(pick(it.lines));
    const [x, y] = centre(face, [0.5, 0.35]);
    confetti(x, y, 28);
    // the meter and the collection
    const fresh = !got.has(it.code);
    got.add(it.code);
    const done = got.size === items.length;
    energy = done ? 100 : Math.min(99, energy + (fresh ? 11 : 3));
    paint();
    meter.classList.remove('charged'); void meter.offsetWidth; meter.classList.add('charged');
    tile(it).classList.add('got');
    chosen = null; row = col = '';
    busy = false;
    show('PICK A SNACK');
    lights();
    if (done && !finished) { finished = true; calmDown = setTimeout(celebrate, calm.matches ? 0 : 2600); }
    else if (!finished) calmDown = setTimeout(rest, calm.matches ? 0 : 6500);
  }
  function paint() {
    meter.style.setProperty('--e', energy);
    meterNum.textContent = `${energy}%`;
    count.textContent = `${got.size}/${items.length}`;
    $$('i', battery).forEach((cell, i) => cell.classList.toggle('on', energy >= (i + 1) * 10 - 4));
    $$('li', slots).forEach((slot, i) => slot.classList.toggle('on', got.has(items[i].code)));
  }
  function rest() {
    if (finished) return;
    face.src = pose(F.idlePose);
    blan.className = 'fb-blan';
    say(pick(F.idle));
  }
  function celebrate() {
    face.src = pose(F.donePose);
    blan.className = 'fb-blan bounce';
    say(F.done);
    const [x, y] = centre(face, [0.5, 0.3]);
    confetti(x, y, 90);
    again.hidden = false;
    again.focus({ preventScroll: true });
  }
  function reset() {
    clearTimeout(calmDown);
    got.clear(); energy = 0; finished = false; chosen = null; row = col = '';
    $$('.vend-item', grid).forEach((n) => n.classList.remove('got'));
    paint(); lights();
    show('PICK A SNACK');
    again.hidden = true;
    face.src = pose(F.idlePose);
    blan.className = 'fb-blan';
    say(F.start);
  }

  push.addEventListener('click', dispense);
  again.addEventListener('click', reset);
  // The same machine from the keyboard: a letter, a number, then Enter.
  root.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    if ([...ROWS, ...COLS].includes(k)) { typeKey(k); return; }
    if (e.key === 'Enter' && !e.target.closest('button, a')) dispense();
  });

  face.src = pose(F.idlePose);
  say(F.start);
  paint(); lights();
  show('PICK A SNACK');
})();
