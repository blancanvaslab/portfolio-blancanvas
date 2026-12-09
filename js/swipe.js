/* NICE TO FEED YOU.: six feed designs on taped-up printed sheets, in three columns. Click an artwork and the same sheet grows downward to show the story.
   The cards come from BLAN.worlds.posters (the order of `ring`, which is also the story modal's Previous / Next order); the story button reuses the shared project-story modal.
   Four separate jobs, so they never overwrite each other:
   - the row coordinates the layout height while a panel opens or closes (this file),
   - each column wrapper carries the scroll parallax (translate only),
   - each card carries its rotation and styling (CSS),
   - each detail panel carries its own expansion (CSS).
   One card is open at a time; the artwork never changes size or position, only the panel beneath it grows.
   On phones only the first sheet of each column is shown (three in all), and the story's Previous / Next follows those three. */
(() => {
  const B = window.Blancanvas;
  const row = document.getElementById('ssRow');
  const section = document.getElementById('posters');
  if (!B || !row || !section || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring || W.projects.map((_, i) => i);
  const picks = ring.filter((i, k) => W.projects[i] && ring.indexOf(i) === k);
  const COLS = 3;
  const perCol = Math.ceil(picks.length / COLS);
  const ROT = [-2.6, 2.2, 2.4, -2.1, -2.3, 2.7];     // the resting tilt of each sheet, and the angle of its tape
  const TAPE = [-3, 2, -2, 3, -4, 1];
  const phone = window.BLAN.compact;   // phones and tablets, see js/core.js
    const cards = [];
  let openCard = null;

  /* ---------- the artwork ratio: from the file's own size (w and h), or an explicit '1:1' / '4:5', then confirmed by the loaded picture ---------- */
  function ratioOf(p) {
    if (p.w && p.h) return p.w / p.h;
    const m = /^(\d+):(\d+)$/.exec(p.ratio || '');
    return m ? m[1] / m[2] : 0;
  }

  function setOpen(card, on) {
    card.classList.toggle('is-open', on);
    card.art.setAttribute('aria-expanded', String(on));
    card.panel.inert = !on;
    card.panel.setAttribute('aria-hidden', String(!on));
  }

  /* ---------- the layout height, coordinated here (never read from transformed boxes) ----------
     While one panel closes and another opens at the same moment, the tallest column dips mid-way. So the row is pinned at its current rendered
     height and eased straight to the final height; the pin is released when the panels have finished. The final height is worked out from layout
     sizes only (offsetHeight, scrollHeight, computed styles), so rotation and parallax never leak into it. */
  const EASE_MS = 600;
  let pin = 0;
  const num = (v) => parseFloat(v) || 0;
  const stacked = () => getComputedStyle(row).gridTemplateColumns.split(' ').length === 1;
  const extraOf = (c) => {                                  // how much taller a card gets when it opens
    const cs = getComputedStyle(c);
    return num(getComputedStyle(c.panel.querySelector('.ss-detail-in')).height) + num(cs.getPropertyValue('--ss-open-gap')) - num(cs.getPropertyValue('--ss-pb'));
  };
  const closedOf = (c) => {
    const cs = getComputedStyle(c);
    return num(cs.borderTopWidth) + num(cs.borderBottomWidth) + num(cs.paddingTop) + num(cs.paddingBottom) + num(getComputedStyle(c.art).height);
  };
  /* When a card on the top tier opens, the second tier in the other columns moves down by the same amount, so the staggered arrangement is kept. */
  function tierShift(next, c) {
    return !stacked() && next && next.ri === 0 && c.ri > 0 && c.ci !== next.ci ? extraOf(next) : 0;
  }
  function targetHeight(next) {
    const hs = cols.map((col, ci) => {
      const own = cards.filter((c) => c.ci === ci && c.offsetParent);   // a sheet a phone does not show takes no room
      const cg = num(getComputedStyle(col).rowGap);
      const body = own.reduce((a, c) => a + closedOf(c) + (c === next ? extraOf(c) : 0) + tierShift(next, c), 0) + cg * Math.max(own.length - 1, 0);
      return num(getComputedStyle(col).marginTop) + body;
    });
    return stacked() ? hs.reduce((a, b) => a + b, 0) + num(getComputedStyle(row).rowGap) * (hs.length - 1) : Math.max(...hs);
  }
  function applyShift(next) {
    cards.forEach((c) => { c.style.marginTop = c.ri > 0 ? `${tierShift(next, c)}px` : ''; });
  }
  const pump = (ms) => {                                    // keep the parallax in step while the section's height animates
    const t0 = performance.now();
    (function f(t) { update(); if (t - t0 < ms) requestAnimationFrame(f); })(t0);
  };
  function toggle(card) {
    const next = card === openCard ? null : card;
    const cur = row.getBoundingClientRect().height;
    const end = targetHeight(next);
    clearTimeout(pin);                                      // a stale release from an earlier click must not fire
    if (openCard) setOpen(openCard, false);
    openCard = next;
    if (openCard) setOpen(openCard, true);
    applyShift(next);
    if (calm.matches) { row.style.height = ''; update(); return; }
    row.style.transition = 'none';
    row.style.height = `${cur}px`;                          // start exactly where the row is right now
    void row.offsetHeight;
    row.style.transition = `height ${EASE_MS}ms var(--ease)`;
    row.style.height = `${end}px`;                          // go straight to the final height
    pin = setTimeout(() => { row.style.transition = 'none'; row.style.height = ''; void row.offsetHeight; row.style.transition = ''; update(); }, EASE_MS + 60);
    pump(EASE_MS + 120);
  }

  /* ---------- build the columns and cards ---------- */
  const cols = Array.from({ length: COLS }, () => el('div', { class: 'ss-col' }));
  picks.forEach((pi, n) => {
    const p = W.projects[pi];
    const ratio = ratioOf(p);
    const img = el('img', { src: p.img, alt: p.alt, loading: 'lazy', decoding: 'async', draggable: false });
    if (ratio) { img.width = p.w || 1080; img.height = p.h || Math.round(1080 / ratio); img.style.aspectRatio = String(ratio); }
    img.addEventListener('load', () => {                    // the picture's own size has the last word
      const r = img.naturalWidth / img.naturalHeight;
      if (r && Math.abs(r - (ratio || 0)) > 0.01) { img.style.aspectRatio = String(r); update(); }
    });
    const art = el('button', { type: 'button', class: 'ss-art', 'aria-expanded': 'false', 'aria-controls': `ssd-${n}`,
      'aria-label': `${p.title}, ${W.kind}. Show the story details` }, img);
    const story = el('button', { type: 'button', class: 'ss-story', text: 'Open the story ↗' });
    const inner = el('div', { class: 'ss-detail-in' },
      el('p', { class: 'ss-kind', text: p.sample ? `${W.kind} · Concept sample` : W.kind }),
      el('h3', { class: 'ss-title', id: `ssh-${n}`, text: p.title }),
      el('p', { class: 'ss-desc', text: p.spark }),
      story);
    const panel = el('div', { class: 'ss-detail', id: `ssd-${n}`, role: 'region', 'aria-labelledby': `ssh-${n}`, 'aria-hidden': 'true' },
      el('div', { class: 'ss-detail-clip' }, inner));
    panel.inert = true;
    const card = el('article', { class: `ss-card${n % perCol ? ' ss-more' : ''}` }, art, panel);
    card.style.setProperty('--rot', `${ROT[n % ROT.length]}deg`);
    card.style.setProperty('--tape', `${TAPE[n % TAPE.length]}deg`);
    card.art = art; card.panel = panel;
    card.ci = Math.floor(n / perCol); card.ri = n % perCol;
    art.addEventListener('click', () => toggle(card));
    story.addEventListener('click', (e) => { e.stopPropagation(); openStory(pi, story); });
    cols[card.ci].append(card);
    cards.push(card);
  });
  row.append(...cols);

  /* ---------- the parallax: one continuous, reversible drift per column, driven by the section's passage through the viewport ----------
     Progress is 0 when the section's top meets the bottom of the window and 1 when its bottom leaves the top. Left and right go up while scrolling down,
     the middle goes the other way, the right one furthest; both cards in a column share one offset. Only translate is written, and only on the column. */
  const RANGE = [[70, -70], [-50, 50], [110, -110]];
  const RANGE_SMALL = [[16, -16], [-12, 12], [22, -22]];   // phones: a quiet drift
  const small = window.BLAN.compact;
  let queued = 0;
  function update() {
    queued = 0;
    const r = section.getBoundingClientRect();
    const p = clamp((innerHeight - r.top) / (r.height + innerHeight), 0, 1);
    const set = small.matches ? RANGE_SMALL : RANGE;
    cols.forEach((col, i) => {
      const [a, b] = set[i % set.length];
      col.style.transform = calm.matches ? '' : `translate3d(0, ${(a + (b - a) * p).toFixed(1)}px, 0)`;
    });
  }
  const schedule = () => { if (!queued) queued = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(section);
  calm.addEventListener?.('change', update);
  document.fonts?.ready.then(update);
  update();

  // After a resize the open panel's height may have changed: re-settle the second-tier offsets without animating them.
  let lastW = row.clientWidth;
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    if (row.clientWidth === lastW) return;
    lastW = row.clientWidth;
    cards.forEach((c) => { c.style.transition = 'none'; });
    applyShift(openCard);
    void row.offsetHeight;
    cards.forEach((c) => { c.style.transition = ''; });
  }).observe(row);

  /* ---------- "Inside the feed": this section's own project story dialog (#fsStory) ----------
     One dialog with two views, the story and the enlarged artwork, so nothing stacks on top of anything. It reuses the project data in
     BLAN.worlds.posters and the order of `ring`; the shared #file dialog used by other sections is not touched. */
  const $ = B.$;
  const dlg = document.getElementById('fsStory');
  if (!dlg) return;
  const html = document.documentElement;
  const q = (id) => document.getElementById(id);
  const ui = { count: q('fsCount'), img: q('fsImg'), kind: q('fsKind'), title: q('fsTitle'), mood: q('fsMood'), entries: q('fsEntries'), stamp: q('fsStamp'),
    art: q('fsArt'), notes: q('fsNotes'), body: q('fsBody'), story: q('fsStoryView'), zoom: q('fsZoomView'), larger: q('fsLarger'), back: q('fsBack'), stage: q('fsStage'),
    big: q('fsBig'), level: q('fsLevel'), prev: q('fsPrev'), next: q('fsNext'), prevName: q('fsPrevName'), nextName: q('fsNextName'), dots: q('fsDots') };
  const pad = (n) => String(n).padStart(2, '0');
  let order = picks, total = picks.length;      // the projects the story steps through: the ones on screen
  let pos = 0, back = null, y = 0, token = 0;
  const proj = (i) => W.projects[order[(i + total) % total]];

  let dots = [];
  function setOrder() {
    order = phone.matches ? picks.filter((_, n) => cards[n].ri === 0) : picks;
    total = order.length;
    dots = order.map((pi, i) => {
      const b = el('button', { type: 'button', 'aria-label': `${W.projects[pi].title}, ${pad(i + 1)} of ${pad(total)}` });
      b.addEventListener('click', () => go(i, i > pos ? 1 : -1));
      return b;
    });
    ui.dots.replaceChildren(...dots.map((b) => el('li', {}, b)));
  }

  function fill(i) {
    pos = (i + total) % total;
    const p = proj(pos);
    ui.img.src = p.img; ui.img.alt = p.alt || p.title;
    ui.big.src = p.img; ui.big.alt = p.alt || p.title;
    ui.kind.textContent = W.kind;
    ui.title.textContent = p.title;
    ui.mood.textContent = p.mood || ''; ui.mood.hidden = !p.mood;
    const items = [['The spark', p.spark], ['The mess', p.mess], ['The magic', p.magic]].filter(([, v]) => v);
    ui.entries.replaceChildren(...items.map(([k, v], n) => el('li', {}, el('b', { text: pad(n + 1) }), el('h3', { text: k }), el('p', { text: v }))));
    ui.stamp.hidden = !p.sample;
    ui.count.textContent = `${pad(pos + 1)} / ${pad(total)}`;
    ui.prevName.textContent = proj(pos - 1).title;
    ui.nextName.textContent = proj(pos + 1).title;
    dots.forEach((d, n) => d.setAttribute('aria-current', String(n === pos)));
    ui.body.scrollTop = 0;
  }

  /* switching projects: a small directional slide with a brief crossfade; the shell never moves */
  async function go(i, dir) {
    const to = (i + total) % total;
    if (to === pos) return;
    closeZoom(false);
    const mine = ++token;
    if (calm.matches || !dlg.open || !ui.art.animate) { fill(to); return; }
    const out = [ui.art, ui.notes].map((n, k) => n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 14}px)` }], { duration: 140, delay: k * 25, easing: 'ease-in', fill: 'forwards' }));
    const next = new Image(); next.src = proj(to).img;
    await Promise.all([...out.map((a) => a.finished.catch(() => {})), next.decode ? next.decode().catch(() => {}) : 0]);
    if (mine !== token) return;                                 // a newer click took over
    fill(to);
    out.forEach((a) => a.cancel());
    [ui.art, ui.notes].forEach((n, k) => n.animate([{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: k * 60, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
  }
  ui.prev.addEventListener('click', () => go(pos - 1, -1));
  ui.next.addEventListener('click', () => go(pos + 1, 1));
  dlg.addEventListener('keydown', (e) => {
    if (!ui.zoom.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(pos - 1, -1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(pos + 1, 1); }
  });

  /* ---------- the enlarged artwork: complete at first, then zoom and pan ---------- */
  const Z = { s: 1, x: 0, y: 0 }, ZMAX = 4;
  function limits() {
    const r = ui.stage.getBoundingClientRect(), nw = ui.big.naturalWidth || 1, nh = ui.big.naturalHeight || 1;
    const bw = r.width - 28, bh = r.height - 28, fit = Math.min(bw / nw, bh / nh);
    return { mx: Math.max(0, (nw * fit * Z.s - bw) / 2), my: Math.max(0, (nh * fit * Z.s - bh) / 2), r };
  }
  function paint() {
    const { mx, my } = limits();
    Z.x = clamp(Z.x, -mx, mx); Z.y = clamp(Z.y, -my, my);
    ui.big.style.transform = Z.s === 1 ? '' : `translate(${Z.x.toFixed(1)}px, ${Z.y.toFixed(1)}px) scale(${Z.s.toFixed(3)})`;
    ui.stage.classList.toggle('zoomed', Z.s > 1);
    ui.level.textContent = Z.s === 1 ? 'Fit' : `${Math.round(Z.s * 100)}%`;
  }
  function zoomAt(f, cx = 0, cy = 0) {                         // cx, cy: the point to keep still, from the stage's centre
    const s = clamp(Z.s * f, 1, ZMAX), k = s / Z.s;
    Z.x = cx - (cx - Z.x) * k; Z.y = cy - (cy - Z.y) * k; Z.s = s;
    if (s === 1) { Z.x = 0; Z.y = 0; }
    paint();
  }
  const fit = () => { Z.s = 1; Z.x = 0; Z.y = 0; paint(); };
  function openZoom() {
    ui.story.hidden = true; ui.zoom.hidden = false; fit();
    ui.back.focus({ preventScroll: true });
  }
  function closeZoom(focus = true) {
    if (ui.zoom.hidden) return;
    ui.zoom.hidden = true; ui.story.hidden = false; fit();
    if (focus) ui.larger.focus({ preventScroll: true });
  }
  ui.larger.addEventListener('click', openZoom);
  ui.back.addEventListener('click', () => closeZoom());
  q('fsZin').addEventListener('click', () => zoomAt(1.5));
  q('fsZout').addEventListener('click', () => zoomAt(1 / 1.5));
  q('fsZfit').addEventListener('click', fit);
  ui.stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = ui.stage.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  }, { passive: false });
  const ptr = new Map();
  let drag = null, pinch = 0;
  ui.stage.addEventListener('pointerdown', (e) => {
    ui.stage.setPointerCapture(e.pointerId);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  });
  ui.stage.addEventListener('pointermove', (e) => {
    if (!ptr.has(e.pointerId)) return;
    const prev = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt(d / pinch); pinch = d; drag = null; return;
    }
    if (!drag) return;
    drag.moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]);
    if (Z.s > 1) { Z.x += e.clientX - prev[0]; Z.y += e.clientY - prev[1]; ui.stage.classList.add('panning'); paint(); }
  });
  const lift = (e) => {
    ptr.delete(e.pointerId); pinch = 0; ui.stage.classList.remove('panning');
    if (drag && drag.moved < 5 && e.type === 'pointerup') {    // a plain click: zoom in there, or back to fit
      const r = ui.stage.getBoundingClientRect();
      if (Z.s === 1) zoomAt(2, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); else fit();
    }
    drag = null;
  };
  ui.stage.addEventListener('pointerup', lift);
  ui.stage.addEventListener('pointercancel', lift);
  ui.stage.addEventListener('keydown', (e) => {
    const k = e.key, st = 60;
    if (k === '+' || k === '=') zoomAt(1.5);
    else if (k === '-' || k === '_') zoomAt(1 / 1.5);
    else if (k === '0') fit();
    else if (Z.s > 1 && k.startsWith('Arrow')) { Z.x += k === 'ArrowLeft' ? st : k === 'ArrowRight' ? -st : 0; Z.y += k === 'ArrowUp' ? st : k === 'ArrowDown' ? -st : 0; paint(); }
    else return;
    e.preventDefault();
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (!ui.zoom.hidden) paint(); }).observe(ui.stage);
  ui.big.addEventListener('load', () => { if (!ui.zoom.hidden) paint(); });
  // Escape steps back from the enlarged view first; a second Escape closes the dialog.
  dlg.addEventListener('cancel', (e) => { if (!ui.zoom.hidden) { e.preventDefault(); closeZoom(); } });

  /* ---------- opening and closing ---------- */
  function openStory(pi, btn) {
    back = btn; y = window.scrollY;
    token++;
    closeZoom(false);
    setOrder();
    fill(Math.max(0, order.indexOf(pi)));
    html.classList.add('ss-lock');
    dlg.showModal();
  }
  dlg.addEventListener('close', () => {
    closeZoom(false);
    html.classList.remove('ss-lock');
    if (!back) return;
    const b = back, top = y; back = null;
    // The card stays open; the page returns to where it was and the story button gets focus back.
    if (window.lenis) window.lenis.scrollTo(top, { immediate: true, force: true }); else window.scrollTo(0, top);
    b.focus({ preventScroll: true });
  });
})();
