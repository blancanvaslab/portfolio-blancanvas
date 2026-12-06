/* OFF THE FEED. A board of up to three single feed designs (1:1 and 4:5), built from BLAN.offFeed.
   - Drag a print with mouse or touch (a small movement threshold tells a drag from a tap); a tap or Enter opens the preview.
   - Reshuffle lifts the prints off, then lands a different set (unseen designs first, never the same set twice in a row).
   - The preview grows from the print itself, can be zoomed and panned, and closes back onto it.
   Everything here is private to #off-the-feed: it shares nothing with the Name Tags desk. */
(() => {
  const B = window.Blancanvas;
  const root = document.getElementById('off-the-feed');
  if (!B || !root || !window.BLAN) return;
  const { el, clamp, calm } = B;

  const board = document.getElementById('ofBoard'), btn = document.getElementById('ofShuffle'), live = document.getElementById('ofLive');
  const view = document.getElementById('ofView'), fly = document.getElementById('ofFly'), zoomEl = document.getElementById('ofZoom');
  const vimg = document.getElementById('ofImg'), vcap = document.getElementById('ofCap'), stage = document.getElementById('ofStage');

  const RATIOS = { '1:1': 1, '4:5': 0.8 };
  // Only valid single posts: a known ratio and a picture. Duplicated entries are dropped.
  const seenIds = new Set();
  const designs = (BLAN.offFeed || []).filter((d) => {
    const ok = d && d.img && RATIOS[d.ratio] && !seenIds.has(d.id || d.img);
    if (ok) seenIds.add(d.id || d.img);
    return ok;
  });
  const SIZE = Math.min(3, designs.length);
  const narrow = matchMedia('(max-width: 760px)');

  /* ---------- which designs come next ---------- */
  let current = [], seen = new Set();
  const shuffled = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  function nextSet(first) {
    if (first) { seen = new Set(designs.slice(0, SIZE)); return designs.slice(0, SIZE); }
    const now = new Set(current);
    const unseen = shuffled(designs.filter((d) => !seen.has(d)));
    const others = shuffled(designs.filter((d) => seen.has(d) && !now.has(d)));
    const same = shuffled(designs.filter((d) => now.has(d)));
    const picks = [...unseen, ...others, ...same].slice(0, SIZE);
    // Seen designs only repeat when the unseen ones ran out; then a new round begins with this set.
    if (unseen.length < SIZE) seen = new Set(picks); else picks.forEach((d) => seen.add(d));
    return shuffled(picks);
  }
  const canShuffle = () => designs.length > SIZE;

  /* ---------- the prints ---------- */
  let z = 5, busy = false, cards = [];
  function makeCard(d) {
    const r = RATIOS[d.ratio];
    const art = el('div', { class: 'of-art' });
    art.style.aspectRatio = d.ratio === '1:1' ? '1 / 1' : '4 / 5';
    art.append(el('img', { src: d.img, alt: d.alt || d.title, width: 1080, height: d.ratio === '1:1' ? 1080 : 1350, draggable: false, decoding: 'async' }));
    const card = el('figure', { class: 'photo of-card', role: 'button', tabindex: '0', 'aria-label': `View design: ${d.title}, ${d.brand}, ${d.ratio}${d.sample ? ', sample' : ''}` },
      el('i', { class: 'tape', 'aria-hidden': 'true' }), art,
      el('figcaption', {},
        el('b', { text: d.title }),
        el('small', { text: `${d.brand} · ${d.ratio}${d.sample ? ' · Sample' : ''}` }),
        el('span', { class: 'of-go', 'aria-hidden': 'true', text: 'View design' })));
    card._d = d; card._art = art; card._r = r;
    drag(card);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openView(card); }
    });
    return card;
  }

  /* Pointer drag. Below the threshold it is a tap (opens the preview); past it, it is a drag and never opens anything. */
  function drag(card) {
    let o = null, moved = false, from;
    card.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || busy) return;
      o = [e.clientX, e.clientY]; moved = false;
      from = [card.offsetLeft, card.offsetTop];
      card.style.zIndex = ++z;
    });
    card.addEventListener('pointermove', (e) => {
      if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1];
      if (!moved && Math.hypot(dx, dy) < 7) return;
      if (!moved) { moved = true; card.setPointerCapture(e.pointerId); card.classList.add('held'); }
      const W = board.clientWidth, H = board.clientHeight;
      const x = clamp(from[0] + dx, 4, Math.max(4, W - card.offsetWidth - 4));
      const y = clamp(from[1] + dy, 4, Math.max(4, H - card.offsetHeight - 4));
      card.style.left = `${x}px`; card.style.top = `${y}px`;
    });
    const up = (e) => {
      if (!o) return;
      o = null;
      card.classList.remove('held');
      if (!moved && e.type === 'pointerup') openView(card);
    };
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
  }

  /* Balanced, readable resting places. Desktop: an asymmetrical row. Narrow screens: one column with small offsets. */
  const WIDE = [[.04, .08, -3.5], [.37, .2, 2.5], [.69, .05, -2]];
  const OFFS = [[.04, -2.2], [.16, 1.8], [.07, -1.2]];
  function layout(list = cards) {
    const W = board.clientWidth;
    if (narrow.matches) {
      let y = 22;
      list.forEach((c, i) => {
        c.style.setProperty('--rot', `${OFFS[i % 3][1]}deg`);
        c.style.left = `${Math.round(OFFS[i % 3][0] * W)}px`;
        c.style.top = `${y}px`;
        y += c.offsetHeight + 22;
      });
      board.style.height = `${y}px`;
    } else {
      board.style.height = '';
      const H = board.clientHeight;
      list.forEach((c, i) => {
        const p = WIDE[i % 3];
        c.style.setProperty('--rot', `${p[2]}deg`);
        c.style.left = `${Math.round(p[0] * W)}px`;
        c.style.top = `${clamp(Math.round(p[1] * H), 6, Math.max(6, H - c.offsetHeight - 10))}px`;
      });
    }
  }

  const say = (list) => { live.textContent = `Showing ${list.length} design${list.length === 1 ? '' : 's'}: ${list.map((d) => d.title).join(', ')}.`; };
  const sync = () => { btn.disabled = !canShuffle(); btn.setAttribute('aria-disabled', btn.disabled); btn.title = btn.disabled ? 'No more designs to show' : ''; };

  /* The new set lands one print at a time: a drop from above with a little spin. No fade-only swaps. */
  function mount(list) {
    current = list;
    cards = list.map(makeCard);
    cards.forEach((c, i) => { c.style.zIndex = ++z; board.append(c); });
    layout();
    say(list);
    sync();
    if (calm.matches) return Promise.resolve();
    const done = cards.map((c, i) => {
      const rot = parseFloat(getComputedStyle(c).getPropertyValue('--rot')) || 0;
      return c.animate([
        { translate: '0 -118%', rotate: `${rot - 9 + i * 4}deg`, scale: 1.04 },
        { translate: '0 3%', rotate: `${rot + 1.5}deg`, scale: 1, offset: .72 },
        { translate: '0 0', rotate: `${rot}deg`, scale: 1 }
      ], { duration: 720, delay: 110 * i, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }).finished.catch(() => {});
    });
    return Promise.all(done);
  }
  function leave() {
    if (calm.matches || !cards.length) return Promise.resolve();
    const W = board.clientWidth;
    const out = cards.map((c, i) => {
      const rot = parseFloat(getComputedStyle(c).getPropertyValue('--rot')) || 0;
      const away = W - c.offsetLeft + 40;
      return c.animate([
        { translate: '0 0', rotate: `${rot}deg`, scale: 1 },
        { translate: '0 -14px', rotate: `${rot - 2}deg`, scale: 1.03, offset: .28 },
        { translate: `${away}px -30px`, rotate: `${rot + 10}deg`, scale: 1 }
      ], { duration: 520, delay: 70 * i, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished.catch(() => {});
    });
    return Promise.all(out);
  }
  btn.addEventListener('click', async () => {
    if (busy || !canShuffle() || btn.disabled) return;
    busy = true; board.setAttribute('aria-busy', 'true'); btn.setAttribute('aria-disabled', 'true');
    await leave();
    cards.forEach((c) => c.remove());
    await mount(nextSet(false));
    busy = false; board.removeAttribute('aria-busy'); sync();
  });

  /* ---------- the preview ---------- */
  let from = null, zs = 1, zx = 0, zy = 0, closing = false, fitW = 0, fitH = 0;
  const MAXZ = 4;
  const applyZ = () => { zoomEl.style.transform = `translate(${zx}px, ${zy}px) scale(${zs})`; view.classList.toggle('zoomed', zs > 1.01); };
  function limit() {
    const mx = fitW * (zs - 1) / 2, my = fitH * (zs - 1) / 2;
    zx = clamp(zx, -mx, mx); zy = clamp(zy, -my, my);
  }
  function zoomTo(ns, cx, cy) {
    ns = clamp(ns, 1, MAXZ);
    const r = fly.getBoundingClientRect();
    // the point under the cursor stays still: its offset from the picture's centre scales with the zoom
    const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2), py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2);
    const k = ns / zs;
    zx = px - (px - zx) * k; zy = py - (py - zy) * k;
    zs = ns;
    if (zs === 1) { zx = 0; zy = 0; }
    limit(); applyZ();
  }
  function fit() {
    const d = from._d, r = RATIOS[d.ratio];
    const pad = innerWidth < 760 ? 14 : 40, topPad = 70, botPad = 84;
    const maxW = innerWidth - pad * 2, maxH = innerHeight - topPad - botPad;
    fitW = Math.min(maxW, maxH * r, 1080); fitH = fitW / r;
    fly.style.width = `${fitW}px`; fly.style.height = `${fitH}px`;
  }
  function flip(card, opening) {
    // The same picture at its card size and at its large size: a plain move and scale, so it never stretches.
    const a = card._art.getBoundingClientRect(), b = fly.getBoundingClientRect();
    const sx = a.width / b.width;
    const t = `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${sx})`;
    const frames = opening ? [{ transform: t }, { transform: 'none' }] : [{ transform: 'none' }, { transform: t }];
    return fly.animate(frames, { duration: opening ? 520 : 400, easing: opening ? 'cubic-bezier(.2,.9,.25,1)' : 'cubic-bezier(.5,0,.75,.2)', fill: 'both' }).finished;
  }
  async function openView(card) {
    if (busy || view.open || closing) return;
    from = card;
    const d = card._d;
    vimg.src = d.img; vimg.alt = d.alt || d.title;
    vcap.textContent = `${d.title} · ${d.brand} · ${d.ratio}${d.sample ? ' · Sample' : ''}`;
    zs = 1; zx = zy = 0; applyZ();
    view.showModal();
    fit();
    view.classList.remove('shut');
    const dim = view.querySelector('.of-dim'), ui = [...view.querySelectorAll('.of-cap, .of-tools, .of-close')];
    if (calm.matches) { card.classList.add('away'); return; }
    card.classList.add('away');
    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: 'both' });
    ui.forEach((n) => n.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 320, delay: 180, fill: 'backwards' }));
    await flip(card, true).catch(() => {});
  }
  async function closeView() {
    if (!view.open || closing) return;
    closing = true;
    const card = from;
    if (!calm.matches && card && card.isConnected) {
      zs = 1; zx = zy = 0;
      zoomEl.style.transition = 'transform .25s ease'; applyZ();
      const dim = view.querySelector('.of-dim'), ui = [...view.querySelectorAll('.of-cap, .of-tools, .of-close')];
      dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'both' });
      ui.forEach((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }));
      await flip(card, false).catch(() => {});
      zoomEl.style.transition = '';
    }
    fly.getAnimations().forEach((a) => a.cancel());
    view.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    view.close();
    if (card) { card.classList.remove('away'); card.focus({ preventScroll: true }); }
    closing = false;
  }
  view.addEventListener('cancel', (e) => { e.preventDefault(); closeView(); });          // Escape
  document.getElementById('ofClose').addEventListener('click', closeView);
  view.addEventListener('click', (e) => { if (e.target === view || e.target === stage || e.target.classList.contains('of-dim')) closeView(); }); // the dimmed backdrop
  document.getElementById('ofIn').addEventListener('click', () => zoomTo(zs * 1.6));
  document.getElementById('ofOut').addEventListener('click', () => zoomTo(zs / 1.6));
  document.getElementById('ofFit').addEventListener('click', () => zoomTo(1));
  view.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === '+' || k === '=') { e.preventDefault(); zoomTo(zs * 1.4); }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomTo(zs / 1.4); }
    else if (k === '0') { e.preventDefault(); zoomTo(1); }
    else if (zs > 1 && k.startsWith('Arrow') && !e.target.closest('button')) {
      e.preventDefault();
      const s = 60;
      if (k === 'ArrowLeft') zx += s; if (k === 'ArrowRight') zx -= s; if (k === 'ArrowUp') zy += s; if (k === 'ArrowDown') zy -= s;
      limit(); applyZ();
    }
  });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(zs * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener('dblclick', (e) => { zoomTo(zs > 1.01 ? 1 : 2.4, e.clientX, e.clientY); });
  // Pan with one finger or the mouse when zoomed; pinch with two.
  const ptrs = new Map(); let pinch = 0, panned = false;
  stage.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.of-fly')) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]); panned = false;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomTo(zs * dist / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = dist; panned = true;
    } else if (zs > 1.01) { zx += dx; zy += dy; limit(); applyZ(); panned = true; }
  });
  const lift = (e) => { ptrs.delete(e.pointerId); pinch = 0; };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  addEventListener('resize', () => { if (view.open && !closing) { fit(); limit(); applyZ(); } });

  /* ---------- go ---------- */
  if (!designs.length) { root.hidden = true; return; }
  mount(nextSet(true));
  // Only re-lay the board when its width changes (the mobile address bar resizing must not undo a drag).
  let lastW = board.clientWidth;
  const ro = new ResizeObserver(() => {
    if (busy || Math.abs(board.clientWidth - lastW) < 2) return;
    lastW = board.clientWidth; layout();
  });
  ro.observe(board);
  narrow.addEventListener('change', () => layout());
  // Pictures change the card heights once they have loaded; settle the column layout then.
  cards.forEach((c) => c.querySelector('img').addEventListener('load', () => { if (!busy) layout(); }, { once: true }));
})();
