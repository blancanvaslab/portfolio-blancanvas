/* Scene 1: the paintable blank canvas, the springy title and the hero mascot. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, pick, clamp, blip, confetti } = B;

  const hero = $('#canvas'), cv = $('#paint'), ctx = cv.getContext('2d');
  const bubble = $('#heroBubble'), blan = $('#heroBlan'), base = $('.m-base', blan), blink = $('.m-blink', blan);

  /* ---------- title letters: drag them, they spring home ---------- */
  const INKS = ['#2845f0', '#ff4b2b', '#17a862', '#ff77b7', '#e89b00'];
  $$('[data-letters]').forEach((word) => {
    const chars = [...word.textContent];
    word.textContent = '';
    chars.forEach((c, i) => {
      const s = el('span', { class: 'ch', text: c });
      s.style.setProperty('--i', i);
      word.append(s);
      let start = null;
      s.addEventListener('pointerenter', () => s.style.setProperty('--ink-ch', pick(INKS)));
      s.addEventListener('pointerdown', (e) => {
        start = [e.clientX, e.clientY];
        s.setPointerCapture(e.pointerId);
        s.classList.add('held');
        s.style.setProperty('--ink-ch', pick(INKS));
        blip(200 + i * 60);
      });
      s.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start[0], dy = e.clientY - start[1];
        s.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 8}deg)`;
      });
      const drop = () => { if (!start) return; start = null; s.classList.remove('held'); s.style.transform = ''; };
      s.addEventListener('pointerup', drop);
      s.addEventListener('pointercancel', drop);
    });
  });

  /* ---------- paint ---------- */
  const POTS = [['Cobalt', '#2845f0'], ['Tomato', '#ff4b2b'], ['Sunflower', '#ffc414'], ['Bubblegum', '#ff77b7'], ['Leaf', '#17a862']];
  let color = POTS[0][1], W = 0, H = 0, dpr = 1;
  const pots = $('#pots');
  POTS.forEach(([name, hex], i) => {
    const b = el('button', { type: 'button', class: 'pot', 'aria-label': `${name} paint`, 'aria-pressed': String(i === 0) });
    b.style.setProperty('--c', hex);
    b.addEventListener('click', () => {
      color = hex;
      $$('.pot', pots).forEach((p) => p.setAttribute('aria-pressed', String(p === b)));
    });
    pots.append(b);
  });

  // Hidden underpainting: stickers and doodle words that only show where paint lands.
  const secret = document.createElement('canvas'), sx = secret.getContext('2d');
  const stickers = Array.from({ length: 9 }, (_, i) => Object.assign(new Image(), { src: `assets/stickers/s${i + 1}.webp` }));
  function buildSecret() {
    secret.width = cv.width; secret.height = cv.height;
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = W < 700 ? 120 : 190;
    let n = 0;
    for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
      const img = stickers[(n * 4 + Math.floor(y / cell)) % 9];
      const size = cell * 0.46;
      sx.save();
      sx.translate(x + cell / 2 + Math.sin(n * 7.3) * cell * 0.2, y + cell / 2 + Math.cos(n * 3.1) * cell * 0.2);
      sx.rotate(Math.sin(n * 2.2) * 0.5);
      if (img.naturalWidth) {
        const k = size / Math.max(img.naturalWidth, img.naturalHeight);
        sx.drawImage(img, -img.naturalWidth * k / 2, -img.naturalHeight * k / 2, img.naturalWidth * k, img.naturalHeight * k);
      }
      sx.restore();
      n++;
    }
  }
  Promise.all(stickers.map((i) => i.decode().catch(() => {}))).then(buildSecret);

  // Coarse coverage grid, cheaper than reading pixels back.
  const GX = 32, GY = 24;
  let grid = new Uint8Array(GX * GY), covered = 0, stage = 0;
  function mark(x, y, r) {
    const cw = W / GX, ch = H / GY;
    for (let j = Math.max(0, Math.floor((y - r) / ch)); j <= Math.min(GY - 1, Math.floor((y + r) / ch)); j++) {
      for (let i = Math.max(0, Math.floor((x - r) / cw)); i <= Math.min(GX - 1, Math.floor((x + r) / cw)); i++) {
        const k = j * GX + i;
        if (!grid[k] && Math.hypot((i + 0.5) * cw - x, (j + 0.5) * ch - y) < r + Math.min(cw, ch) * 0.3) { grid[k] = 1; covered++; }
      }
    }
  }

  const REACT = [
    [3, 'wave', 'Ooh! Colour! Keep going.'],
    [12, 'think', 'Wait… is something hiding under the white?'],
    [22, 'wow', 'THERE ARE THINGS UNDER THERE!'],
    [34, 'jump', 'You woke up the whole canvas!']
  ];
  const pose = (name) => {
    base.src = `assets/mascot/${name}.webp`;
    blan.dataset.pose = name;
    blink.hidden = name !== 'jeans';
  };
  const speak = (t) => { bubble.textContent = t; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); };
  function score() {
    const pct = Math.round((covered / (GX * GY)) * 100);
    $('#meterNum').textContent = pct;
    $('#meterFill').style.transform = `scaleX(${pct / 100})`;
    while (stage < REACT.length && pct >= REACT[stage][0]) {
      const [, p, line] = REACT[stage++];
      clearTimeout(waving);
      pose(p); speak(line);
      if (p === 'jump') {
        const r = blan.getBoundingClientRect();
        confetti(r.left + r.width / 2, r.top + r.height * 0.3, 140);
      }
    }
  }

  function segment(x0, y0, x1, y1, r) {
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(len / (r * 0.35)));
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineCap = 'round'; ctx.lineWidth = r * 2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + 0.01, y1); ctx.stroke();
    // Bristle flecks along the edge.
    for (let i = 0; i < steps; i++) {
      const t = i / steps, a = Math.random() * 7, d = r * (0.95 + Math.random() * 0.45);
      ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * t + Math.cos(a) * d, y0 + (y1 - y0) * t + Math.sin(a) * d, Math.random() * r * 0.11, 0, 7); ctx.fill();
    }
    // Reveal the underpainting inside the stroke.
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7);
      mark(x, y, r);
    }
    ctx.clip();
    ctx.drawImage(secret, 0, 0, W, H);
    ctx.restore();
  }

  // An irregular blob with a few flung drops, so it reads as thrown paint.
  function splat(x, y, r) {
    const n = 13 + ((Math.random() * 6) | 0);
    const rim = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2, d = r * (i % 2 ? 0.86 + Math.random() * 0.22 : 1.02 + Math.random() * 0.55);
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const blob = new Path2D();
    blob.moveTo(...mid(rim[n - 1], rim[0]));
    rim.forEach((p, i) => blob.quadraticCurveTo(...p, ...mid(p, rim[(i + 1) % n])));
    ctx.fillStyle = color;
    ctx.fill(blob);
    const heading = Math.random() * 7;
    for (let i = 0; i < 22; i++) {
      const a = heading + (Math.random() - 0.5) * (i < 14 ? 2.2 : 7), d = r * (1.35 + Math.random() ** 2 * 1.7);
      const s = r * (0.025 + Math.random() ** 2 * 0.16);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, s * (1 + Math.random() * 1.4), s, a, 0, 7);
      ctx.fill();
    }
    ctx.save();
    ctx.clip(blob);
    ctx.drawImage(secret, 0, 0, W, H);
    ctx.restore();
    mark(x, y, r * 1.2);
  }

  const baseRadius = () => clamp(W * 0.032, 20, 48);
  let last = null;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    last = at(e);
    cv.setPointerCapture(e.pointerId);
    splat(last[0], last[1], baseRadius() * 1.15);
    blip(180 + Math.random() * 120, 0.16, 'sine', 0.5);
    score();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!last) return;
    const p = at(e), speed = Math.hypot(p[0] - last[0], p[1] - last[1]);
    segment(last[0], last[1], p[0], p[1], clamp(baseRadius() * (1.25 - speed / 160), baseRadius() * 0.55, baseRadius() * 1.2));
    last = p;
    score();
  });
  const lift = () => { last = null; };
  cv.addEventListener('pointerup', lift);
  cv.addEventListener('pointercancel', lift);

  $('#splashBtn').addEventListener('click', () => {
    const colors = POTS.map((p) => p[1]);
    const keep = color;
    let i = 0;
    const burst = () => {
      color = colors[(Math.random() * colors.length) | 0];
      splat(Math.random() * W, H * (0.08 + Math.random() * 0.84), baseRadius() * (1.6 + Math.random() * 1.8));
      score();
      if (++i < 7 && !calm.matches) setTimeout(burst, 110);
      else if (calm.matches && i < 7) burst();
      else color = keep;
    };
    burst();
  });

  function wipe() {
    ctx.clearRect(0, 0, W, H);
    grid = new Uint8Array(GX * GY); covered = 0; stage = 0;
    score(); pose('jeans'); speak('Ahh. Fresh and blank. Do your worst.');
  }
  $('#wipeBtn').addEventListener('click', wipe);
  B.wipe = wipe;

  function size() {
    const r = hero.getBoundingClientRect();
    if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 120) return; // ignore mobile toolbar jitter
    const old = document.createElement('canvas');
    old.width = cv.width; old.height = cv.height;
    if (W) old.getContext('2d').drawImage(cv, 0, 0);
    const had = W > 0;
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (had) ctx.drawImage(old, 0, 0, W, H);
    buildSecret();
  }
  new ResizeObserver(size).observe(hero);

  if (matchMedia('(pointer: coarse)').matches) $('#paintHint').textContent = 'tap, or swipe sideways to paint';

  /* ---------- the mascot: greets, leans toward the pointer ---------- */
  ['wave', 'wave-b', 'think', 'wow', 'jump'].forEach((n) => { new Image().src = `assets/mascot/${n}.webp`; });
  let waving;
  blan.addEventListener('click', () => {
    clearTimeout(waving);
    let f = 0;
    speak(pick(['Hi! I’m Blan. I live here.', 'Hello hello! Mind the wet paint.', 'You poked me. I respect that.']));
    const frame = () => {
      pose(f % 2 ? 'wave-b' : 'wave');
      if (++f < 8 && !calm.matches) waving = setTimeout(frame, 210);
      else waving = setTimeout(() => pose('jeans'), 1400);
    };
    frame();
  });
  if (!calm.matches && matchMedia('(pointer: fine)').matches) {
    const layers = $$('[data-depth]', hero);
    hero.addEventListener('pointermove', (e) => {
      const k = e.clientX / innerWidth - 0.5, j = e.clientY / innerHeight - 0.5;
      blan.style.setProperty('--lean', `${k * 3}deg`);
      blan.style.setProperty('--shift', `${k * 16}px`);
      // Nearer pieces travel further, which gives the flat poster some depth.
      for (const n of layers) {
        n.style.setProperty('--px', `${(k * n.dataset.depth).toFixed(1)}px`);
        n.style.setProperty('--py', `${(j * n.dataset.depth).toFixed(1)}px`);
      }
    });
  }
})();
