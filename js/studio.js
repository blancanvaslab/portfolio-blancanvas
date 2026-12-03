/* The studio: a small poster maker with tools, ingredient tabs, layers and a cheeky art director. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, pick, clamp, confetti } = B;

  const cv = $('#stage'), ctx = cv.getContext('2d'), status = $('#studioStatus');
  const W = cv.width, H = cv.height;
  const INK = '#15131a', PAPER = '#fffefb';
  const COLORS = [[PAPER, 'white'], ['#ff4b2b', 'tomato'], ['#2845f0', 'cobalt'], ['#ffc414', 'sunflower'], ['#ff77b7', 'bubblegum'], ['#17a862', 'leaf'], [INK, 'ink']];
  const PATTERNS = [['plain', 'Plain'], ['dots', 'Dots'], ['stripes', 'Stripes'], ['burst', 'Sunburst'], ['grid', 'Grid']];
  const STICKERS = ['sun', 'bolt', 'eyes', 'heart', 'splat', 'sprout', 'pencil', 'wow bubble', 'rainbow']
    .map((n, i) => ({ src: `https://img.adhityaalba.com/blancanvas/assets-stickers-s${i + 1}.webp`, label: `${n} sticker`, size: 300 }))
    .concat([['pencil', '3D pencil'], ['tube', 'paint tube'], ['scissors', 'scissors'], ['brush', 'paint brush'], ['swatches', 'swatch fan'], ['splat', 'green splat']]
      .map(([n, label]) => ({ src: `https://img.adhityaalba.com/blancanvas/assets-tools-${n}.webp`, label, size: 340 })));
  const POSES = [['wave', 'waving'], ['jump', 'jumping'], ['paint', 'painting'], ['wow', 'amazed'], ['sit', 'sketching'], ['think', 'thinking'], ['jeans', 'arms crossed'], ['cream', 'in cream trousers'], ['phone', 'on the phone'], ['fly', 'flying']]
    .map(([n, label]) => ({ src: `https://img.adhityaalba.com/blancanvas/assets-mascot-${n}.webp`, label: `Blan ${label}`, size: 760 }));
  const ALL = [...STICKERS, ...POSES];

  const cache = new Map();
  function image(src) {
    if (!cache.has(src)) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      img.addEventListener('load', () => { draw(); });
      cache.set(src, img);
    }
    return cache.get(src);
  }

  let items = [], selected = null, bg = '#ffc414', pattern = 'burst', ink = '#2845f0';

  /* ---------- drawing ---------- */
  const FONT = '800 150px "Bricolage Grotesque", sans-serif';
  // Size of a piece in poster pixels before its own scale is applied.
  function box(it) {
    if (it.text !== undefined) {
      ctx.font = FONT;
      return [ctx.measureText(it.text).width + 30, 180];
    }
    const img = image(it.src);
    if (!img.naturalWidth) return [it.size, it.size];
    const k = it.size / Math.max(img.naturalWidth, img.naturalHeight);
    return [img.naturalWidth * k, img.naturalHeight * k];
  }

  const isLight = () => [PAPER, '#ffc414', '#ff77b7'].includes(bg);
  function paintPaper() {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = isLight() ? 'rgba(21,19,26,.11)' : 'rgba(255,254,251,.15)';
    if (pattern === 'dots') {
      for (let y = 30; y < H; y += 70) for (let x = 30 + ((y / 70) % 2) * 35; x < W; x += 70) { ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); }
    } else if (pattern === 'stripes') {
      ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 4);
      for (let x = -H; x < H; x += 130) ctx.fillRect(x, -H, 65, H * 2);
    } else if (pattern === 'burst') {
      ctx.translate(W / 2, H * 0.58);
      for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, H, i * Math.PI / 10, (i + 0.45) * Math.PI / 10); ctx.fill(); }
    } else if (pattern === 'grid') {
      ctx.lineWidth = 4;
      for (let x = 45; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 45; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    ctx.restore();
  }

  function paintItem(it) {
    const [w, h] = box(it);
    ctx.save();
    ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.scale(it.s * (it.flip ? -1 : 1), it.s);
    if (it.text !== undefined) {
      ctx.font = FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 22;
      ctx.strokeStyle = it.ink === INK || it.ink === '#2845f0' ? PAPER : INK;
      ctx.strokeText(it.text, 0, 6);
      ctx.fillStyle = it.ink; ctx.fillText(it.text, 0, 6);
    } else {
      const img = image(it.src);
      if (img.naturalWidth) ctx.drawImage(img, -w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }

  const corner = (it) => {
    const [w, h] = box(it), c = Math.cos(it.rot), s = Math.sin(it.rot);
    const x = (w / 2) * it.s, y = (h / 2) * it.s;
    return [it.x + x * c - y * s, it.y + x * s + y * c];
  };
  const handleAt = (it) => { const [x, y] = corner(it); return [clamp(x, 36, W - 36), clamp(y, 36, H - 36)]; };

  function draw(forExport = false) {
    paintPaper();
    items.forEach(paintItem);
    if (forExport === true) {
      ctx.font = '700 30px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = isLight() ? INK : PAPER;
      ctx.fillText('made at blancanvas', W - 34, H - 30);
      return;
    }
    if (!items.length) {
      ctx.font = '64px "Gochi Hand", cursive'; ctx.textAlign = 'center';
      ctx.fillStyle = isLight() ? INK : PAPER;
      ctx.fillText('blank! tap an ingredient to begin', W / 2, H / 2);
    }
    if (selected) {
      const [w, h] = box(selected);
      ctx.save();
      ctx.translate(selected.x, selected.y); ctx.rotate(selected.rot);
      ctx.setLineDash([18, 14]); ctx.lineWidth = 8; ctx.strokeStyle = PAPER;
      ctx.strokeRect(-w * selected.s / 2, -h * selected.s / 2, w * selected.s, h * selected.s);
      ctx.lineDashOffset = 16; ctx.strokeStyle = INK;
      ctx.strokeRect(-w * selected.s / 2, -h * selected.s / 2, w * selected.s, h * selected.s);
      ctx.restore();
      const [hx, hy] = handleAt(selected);
      ctx.beginPath(); ctx.arc(hx, hy, 34, 0, 7);
      ctx.fillStyle = INK; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = PAPER; ctx.stroke();
    }
  }

  /* ---------- layers list + art director ---------- */
  const layers = $('#layers'), critic = $('#critic'), criticImg = $('#criticImg');
  const nameOf = (it) => (it.text !== undefined ? `“${it.text}”` : ALL.find((a) => a.src === it.src)?.label || 'piece');
  function refresh() {
    layers.replaceChildren(...[...items].reverse().map((it) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(it === selected) },
        it.text !== undefined ? el('i', { text: 'Aa', 'aria-hidden': 'true' }) : el('img', { src: it.src, alt: '' }),
        el('span', { text: nameOf(it) }));
      b.addEventListener('click', () => { selected = it; draw(); refresh(); });
      return el('li', {}, b);
    }));
    if (!items.length) layers.append(el('li', { class: 'hand', text: 'Nothing here yet.' }));
    $$('.app-tools button').forEach((b) => { b.classList.toggle('idle', b.dataset.act !== 'clear' && !selected); });
  }
  const NOTES = {
    empty: ['A blank page. Love it. Fear it. Add something.', 'So minimal. Too minimal.'],
    crowd: ['Bold. VERY bold. Remove one? …nah.', 'My eyes are having a party.'],
    mute: ['Pretty! But what is it saying? Add words.', 'A poster with no words is a very shy poster.'],
    alone: ['Something’s missing. Me. It’s me.', 'Needs a handsome mascot. Just saying.'],
    nice: ['Ooh, that composition has legs.', 'Tilt something. Trust me.', 'Chef’s kiss. Print it.', 'Try a bigger headline. Bigger. BIGGER.']
  };
  let lastMood = '';
  function judge() {
    const mood = !items.length ? 'empty' : items.length > 8 ? 'crowd'
      : !items.some((i) => i.text !== undefined) ? 'mute'
      : !items.some((i) => i.src?.includes('/mascot/')) ? 'alone' : 'nice';
    if (mood === lastMood && mood !== 'nice') return;
    lastMood = mood;
    critic.textContent = pick(NOTES[mood]);
    const pose = { empty: 'think', crowd: 'wow', mute: 'think', alone: 'think', nice: 'jump' }[mood];
    const h = BLAN.heads[pose];
    criticImg.src = `https://img.adhityaalba.com/blancanvas/assets-mascot-${pose}.webp`;
    criticImg.style.width = `${(h.w / h.s) * 100}%`;
    criticImg.style.left = `${(-h.x / h.s) * 100}%`;
  }
  const changed = () => { draw(); refresh(); judge(); };

  /* ---------- pieces ---------- */
  function add(props) {
    const it = { x: W / 2 + (Math.random() - 0.5) * 360, y: H / 2 + (Math.random() - 0.5) * 420, s: 1, rot: (Math.random() - 0.5) * 0.4, ...props };
    items.push(it); selected = it;
    return it;
  }
  function addText(text, props = {}, maxScale = 1) {
    ctx.font = FONT;
    const fit = Math.min(maxScale, (W * 0.88) / (ctx.measureText(text).width + 30));
    return add({ text, s: fit, ink: ink === bg ? (isLight() ? INK : PAPER) : ink, ...props });
  }

  function point(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
  }
  function hit(x, y) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i], [w, h] = box(it);
      const dx = x - it.x, dy = y - it.y, c = Math.cos(-it.rot), s = Math.sin(-it.rot);
      if (Math.abs(dx * c - dy * s) <= (w * it.s) / 2 && Math.abs(dx * s + dy * c) <= (h * it.s) / 2) return it;
    }
    return null;
  }

  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    const [x, y] = point(e);
    if (selected) {
      const [hx, hy] = handleAt(selected);
      if (Math.hypot(x - hx, y - hy) < 70) {
        drag = { mode: 'spin', d: Math.hypot(x - selected.x, y - selected.y) || 1, a: Math.atan2(y - selected.y, x - selected.x), s: selected.s, rot: selected.rot };
        cv.setPointerCapture(e.pointerId);
        return;
      }
    }
    selected = hit(x, y);
    if (selected) { drag = { mode: 'move', dx: selected.x - x, dy: selected.y - y }; cv.setPointerCapture(e.pointerId); }
    draw(); refresh();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || !selected) return;
    const [x, y] = point(e);
    if (drag.mode === 'move') {
      selected.x = clamp(x + drag.dx, 0, W); selected.y = clamp(y + drag.dy, 0, H);
    } else {
      selected.s = clamp(drag.s * (Math.hypot(x - selected.x, y - selected.y) / drag.d), 0.2, 4);
      selected.rot = drag.rot + Math.atan2(y - selected.y, x - selected.x) - drag.a;
    }
    draw();
  });
  const stop = () => { if (drag) judge(); drag = null; };
  cv.addEventListener('pointerup', stop);
  cv.addEventListener('pointercancel', stop);
  // A touch that starts on a piece moves it; a touch on empty poster still scrolls the page.
  cv.addEventListener('touchstart', (e) => {
    const [x, y] = point(e.touches[0]);
    const onHandle = selected && Math.hypot(x - handleAt(selected)[0], y - handleAt(selected)[1]) < 90;
    if (onHandle || hit(x, y)) e.preventDefault();
  }, { passive: false });

  /* ---------- tools ---------- */
  const ACTIONS = {
    smaller: () => { selected.s = clamp(selected.s * 0.85, 0.2, 4); },
    bigger: () => { selected.s = clamp(selected.s * 1.18, 0.2, 4); },
    rotate: () => { selected.rot += Math.PI / 12; },
    rotateLeft: () => { selected.rot -= Math.PI / 12; },
    flip: () => { if (selected.text === undefined) selected.flip = !selected.flip; else status.textContent = 'Words stay readable, so they don’t flip.'; },
    duplicate: () => add({ ...selected, x: clamp(selected.x + 60, 0, W), y: clamp(selected.y + 60, 0, H) }),
    front: () => { items = [...items.filter((i) => i !== selected), selected]; },
    delete: () => { items = items.filter((i) => i !== selected); selected = items.at(-1) || null; },
    clear: () => { items = []; selected = null; bg = PAPER; pattern = 'plain'; mark(); },
    surprise,
    save
  };
  const NEEDS_PIECE = ['smaller', 'bigger', 'rotate', 'rotateLeft', 'flip', 'duplicate', 'front', 'delete'];
  function run(act) {
    if (NEEDS_PIECE.includes(act) && !selected) { status.textContent = 'Tap a piece on the poster first.'; return; }
    status.textContent = '';
    ACTIONS[act]();
    if (act !== 'save') changed();
  }
  $('.app').addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) run(act);
  });

  cv.addEventListener('keydown', (e) => {
    if (e.key === 'n' || e.key === 'N') {
      if (items.length) selected = items[(items.indexOf(selected) + 1) % items.length];
    } else if (!selected) return;
    else if (e.key.startsWith('Arrow')) {
      const step = e.shiftKey ? 60 : 15;
      if (e.key === 'ArrowLeft') selected.x -= step;
      if (e.key === 'ArrowRight') selected.x += step;
      if (e.key === 'ArrowUp') selected.y -= step;
      if (e.key === 'ArrowDown') selected.y += step;
      selected.x = clamp(selected.x, 0, W); selected.y = clamp(selected.y, 0, H);
    } else if (e.key === '+' || e.key === '=') ACTIONS.bigger();
    else if (e.key === '-') ACTIONS.smaller();
    else if (e.key === ']') ACTIONS.rotate();
    else if (e.key === '[') ACTIONS.rotateLeft();
    else if (e.key === 'Delete' || e.key === 'Backspace') ACTIONS.delete();
    else return;
    e.preventDefault(); changed();
  });

  /* ---------- tabs ---------- */
  const tabs = $$('[role="tab"]');
  function openTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => openTab(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); openTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- ingredients ---------- */
  function fillTray(tray, list) {
    list.forEach(({ src, label, size }) => {
      const b = el('button', { type: 'button', 'aria-label': `Add ${label}`, title: label }, el('img', { src, alt: '', loading: 'lazy' }));
      b.addEventListener('click', () => { add({ src, size }); status.textContent = `${label} added.`; changed(); });
      tray.append(b);
    });
  }
  fillTray($('#stickerTray'), STICKERS);
  fillTray($('#poseTray'), POSES);

  $('#wordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#wordInput');
    addText((input.value.trim() || input.placeholder).toUpperCase());
    input.value = ''; changed();
  });
  const WORDS = ['HELLO!', 'WOW', 'MAKE IT ODD', 'YES', 'BIG IDEA', 'OH?', 'PLAY', 'FRESH PAINT'];
  WORDS.forEach((w) => {
    const b = el('button', { type: 'button', text: w });
    b.addEventListener('click', () => { addText(w); changed(); });
    $('#wordChips').append(b);
  });

  function swatches(host, label, choose) {
    COLORS.forEach(([c, name]) => {
      const b = el('button', { type: 'button', 'aria-label': `${label} ${name}` });
      b.dataset.c = c; b.style.background = c;
      b.addEventListener('click', () => { choose(c); mark(); changed(); });
      host.append(b);
    });
  }
  swatches($('#bgPicker'), 'Paper', (c) => { bg = c; });
  swatches($('#inkPicker'), 'Word colour', (c) => { ink = c; if (selected?.text !== undefined) selected.ink = c; });
  PATTERNS.forEach(([id, label]) => {
    const b = el('button', { type: 'button', text: label, class: `pat pat-${id}` });
    b.dataset.p = id;
    b.addEventListener('click', () => { pattern = id; mark(); changed(); });
    $('#patternPicker').append(b);
  });
  function mark() {
    $$('#bgPicker button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === bg));
    $$('#inkPicker button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === ink));
    $$('#patternPicker button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === pattern));
  }

  /* ---------- starters ---------- */
  const S = (n) => `https://img.adhityaalba.com/blancanvas/assets-stickers-s${n}.webp`, M = (n) => `https://img.adhityaalba.com/blancanvas/assets-mascot-${n}.webp`, T = (n) => `https://img.adhityaalba.com/blancanvas/assets-tools-${n}.webp`;
  const STARTERS = {
    'Hello card': () => {
      bg = '#ffc414'; pattern = 'burst'; ink = '#2845f0';
      add({ src: S(1), size: 300, x: 175, y: 420, rot: -0.2 });
      add({ src: S(9), size: 380, x: 880, y: 1150, rot: 0.15 });
      add({ src: M('jump'), size: 900, x: 540, y: 800, rot: 0 });
      addText('HELLO!', { x: 540, y: 185, rot: -0.06 }, 1.8);
    },
    'Gig night': () => {
      bg = '#15131a'; pattern = 'stripes'; ink = '#ffc414';
      add({ src: S(2), size: 420, x: 170, y: 480, rot: -0.35 });
      add({ src: S(2), size: 420, x: 920, y: 560, rot: 0.35, flip: true });
      add({ src: M('paint'), size: 880, x: 540, y: 760, rot: 0 });
      addText('LOUD', { x: 540, y: 180, rot: -0.05 }, 2.2);
      addText('TONIGHT AT 8', { x: 540, y: 1210, rot: 0.03, ink: '#ff77b7' }, 1);
    },
    'Sticker bomb': () => {
      bg = '#ff77b7'; pattern = 'dots'; ink = '#15131a';
      [1, 3, 4, 5, 6, 7, 8, 9, 2].forEach((n, i) => add({ src: S(n), size: 330, x: 200 + (i % 3) * 340, y: 330 + Math.floor(i / 3) * 360, rot: (i % 2 ? 0.28 : -0.22) }));
      add({ src: T('tube'), size: 300, x: 930, y: 140, rot: 0.2 });
      addText('MORE!', { x: 430, y: 130, rot: -0.1, ink: PAPER }, 1.5);
    }
  };
  function load(name) { items = []; STARTERS[name](); selected = null; mark(); changed(); }
  Object.keys(STARTERS).forEach((name) => {
    const b = el('button', { type: 'button', text: name });
    b.addEventListener('click', () => load(name));
    $('#starters').append(b);
  });

  function surprise() {
    bg = pick(COLORS)[0]; pattern = pick(PATTERNS)[0]; ink = pick(COLORS.filter(([c]) => c !== bg))[0]; items = [];
    const stick = [...STICKERS].sort(() => Math.random() - 0.5).slice(0, 4);
    stick.forEach(({ src, size }, i) => add({ src, size, x: i % 2 ? W * 0.83 : W * 0.17, y: i < 2 ? H * 0.33 : H * 0.76, s: 0.75 + Math.random() * 0.45 }));
    const { src, size } = pick(POSES);
    add({ src, size: size * 1.15, x: W / 2, y: H * 0.59, rot: 0 });
    addText(pick(WORDS), { x: W / 2, y: H * 0.13, rot: (Math.random() - 0.5) * 0.18 }, 1.7);
    selected = null; mark();
  }

  function save() {
    const name = $('#posterName').value.trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-') || 'my-blancanvas-poster';
    draw(true);
    try {
      cv.toBlob((blob) => {
        draw();
        if (!blob) { status.textContent = 'The export failed. Please try again.'; return; }
        const a = el('a', { href: URL.createObjectURL(blob), download: `${name}.png` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        status.textContent = 'Saved! Check your downloads.';
        const r = cv.getBoundingClientRect();
        confetti(r.left + r.width / 2, r.top + r.height / 3);
      }, 'image/png');
    } catch {
      draw();
      status.textContent = 'Downloading needs a web server. Open the site through localhost or your host, not as a file.';
    }
  }

  load('Hello card');
  document.fonts?.ready.then(() => draw());
})();
