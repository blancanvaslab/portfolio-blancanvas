/* NICE TO FEED YOU.: hero white-box feed showcase with 5 feed designs, a 3-up sliding carousel (active center card with blue checkmark),
   a fixed "Feed Design" badge, simple "See more ›" details button, and a 5-dot slide bar underneath.
   Clicking "See more ›" (or the active center card) opens the #fsStory ("Inside the feed") dialog. */
(() => {
  const B = window.Blancanvas;
  const row = document.getElementById('ssRow');
  const section = document.getElementById('posters');
  if (!B || !row || !section || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring || W.projects.map((_, i) => i);
  const picks = ring.filter((i, k) => W.projects[i] && ring.indexOf(i) === k).slice(0, 5);
  const N = picks.length;
  if (!N) return;

  let active = 0;

  /* ---------- header inside the white hero box ---------- */
  const thumbImg = el('img', { src: '', alt: '', decoding: 'async', draggable: false });
  const thumb = el('div', { class: 'ss-thumb' }, thumbImg);
  const headTitle = el('h3', { class: 'ss-head-title' });

  const pinSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pinSvg.setAttribute('viewBox', '0 0 16 16');
  pinSvg.setAttribute('aria-hidden', 'true');
  pinSvg.setAttribute('class', 'ss-pin');
  const pinPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  pinPath.setAttribute('d', 'M14.2 1.8 1.5 6.9l5.3 2.1 2.1 5.3 5.3-12.5Z');
  pinPath.setAttribute('fill', 'currentColor');
  pinSvg.append(pinPath);

  const headFixed = el('p', { class: 'ss-head-fixed' }, pinSvg, el('span', { text: 'Feed Design' }));
  const headBtn = el('button', { type: 'button', class: 'ss-head-btn' },
    el('span', { text: 'See more' }),
    el('span', { class: 'ss-chev', 'aria-hidden': 'true', text: '›' }));
  const headMeta = el('div', { class: 'ss-head-meta' }, headTitle, headFixed, headBtn);

  const closeSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  closeSvg.setAttribute('viewBox', '0 0 16 16');
  closeSvg.setAttribute('aria-hidden', 'true');
  const closePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  closePath.setAttribute('d', 'M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5');
  closePath.setAttribute('stroke', 'currentColor');
  closePath.setAttribute('stroke-width', '2.1');
  closePath.setAttribute('stroke-linecap', 'round');
  closeSvg.append(closePath);
  const headReset = el('button', { type: 'button', class: 'ss-head-close', 'aria-label': 'Back to first design' }, closeSvg);

  const sheetHead = el('div', { class: 'ss-sheet-head' }, thumb, headMeta, headReset);

  /* ---------- 5-project sliding stage inside the white box ---------- */
  const checkSvg = () => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 16 16');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M3.5 8.3 6.6 11.3 12.7 4.8');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2.2');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    s.append(p);
    return s;
  };

  const slides = picks.map((pi, i) => {
    const p = W.projects[pi];
    const img = el('img', { src: p.img, alt: p.alt || p.title, loading: i < 3 ? 'eager' : 'lazy', decoding: 'async', draggable: false });
    const badge = el('span', { class: 'ss-check', 'aria-hidden': 'true' }, checkSvg());
    const btn = el('button', { type: 'button', class: 'ss-slide-btn', 'aria-label': `${p.title}, Feed Design (${i + 1} of ${N})` }, img, badge);
    const slide = el('div', { class: 'ss-slide', 'data-index': String(i) }, btn);
    btn.addEventListener('click', () => {
      if (i === active) openStory(pi, btn);
      else select(i);
    });
    return slide;
  });

  const viewport = el('div', { class: 'ss-viewport', tabindex: '0', role: 'region', 'aria-roledescription': 'carousel', 'aria-label': 'Feed design showcase' }, ...slides);
  const sheet = el('div', { class: 'ss-sheet' }, sheetHead, viewport);

  /* ---------- dot-dot slide bar below the white box ---------- */
  const dotBtns = picks.map((pi, i) => {
    const p = W.projects[pi];
    const b = el('button', { type: 'button', class: 'ss-dot', 'aria-label': `Show ${p.title} (${i + 1} of ${N})` });
    b.addEventListener('click', () => select(i));
    return b;
  });
  const dotsNav = el('nav', { class: 'ss-dots', 'aria-label': 'Feed design slides' }, ...dotBtns);

  row.replaceChildren(sheet, dotsNav);

  function render() {
    const pi = picks[active];
    const p = W.projects[pi];
    thumbImg.src = p.img;
    thumbImg.alt = p.alt || p.title;
    headTitle.textContent = p.title;

    slides.forEach((slide, i) => {
      const rel = ((i - active + N + 2) % N) - 2; // -2, -1, 0, +1, +2
      const prevRel = Number(slide.dataset.rel);
      const wrapped = !Number.isNaN(prevRel) && Math.abs(rel - prevRel) > 2;
      if (wrapped && !calm.matches) {
        slide.classList.add('no-anim', 'is-wrapping');
        slide.dataset.rel = String(rel);
        void slide.offsetWidth;
        requestAnimationFrame(() => {
          slide.classList.remove('no-anim', 'is-wrapping');
        });
      } else {
        slide.dataset.rel = String(rel);
      }
      const isActive = rel === 0;
      slide.classList.toggle('is-active', isActive);
      const btn = slide.firstElementChild;
      btn.setAttribute('aria-pressed', String(isActive));
    });

    dotBtns.forEach((b, i) => {
      const on = i === active;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-current', on ? 'true' : 'false');
    });
  }

  const AUTO_MS = 3000;
  let autoTimer = 0;
  let hovering = false;

  function stopAuto() {
    clearInterval(autoTimer);
    autoTimer = 0;
  }

  function startAuto() {
    stopAuto();
    const storyDlg = document.getElementById('fsStory');
    if (calm.matches || document.hidden || hovering || storyDlg?.open) return;
    autoTimer = setInterval(() => select(active + 1, false), AUTO_MS);
  }

  function select(i, restart = true) {
    active = ((i % N) + N) % N;
    render();
    if (restart) startAuto();
  }

  headBtn.addEventListener('click', () => openStory(picks[active], headBtn));
  headReset.addEventListener('click', () => select(0));

  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); select(active + 1); }
  });

  // Touch / pointer swipe on the carousel viewport
  let dragX = null;
  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragX = e.clientX;
  });
  viewport.addEventListener('pointerup', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    dragX = null;
    if (Math.abs(dx) > 36) select(active + (dx < 0 ? 1 : -1));
  });
  viewport.addEventListener('pointercancel', () => { dragX = null; });

  sheet.addEventListener('mouseenter', () => { hovering = true; stopAuto(); });
  sheet.addEventListener('mouseleave', () => { hovering = false; startAuto(); });
  document.addEventListener('visibilitychange', () => (document.hidden ? stopAuto() : startAuto()));
  calm.addEventListener?.('change', () => (calm.matches ? stopAuto() : startAuto()));

  render();
  startAuto();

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
    order = picks;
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
    stopAuto();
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
    startAuto();
    if (!back) return;
    const b = back, top = y; back = null;
    // The card stays open; the page returns to where it was and the story button gets focus back.
    if (window.lenis) window.lenis.scrollTo(top, { immediate: true, force: true }); else window.scrollTo(0, top);
    b.focus({ preventScroll: true });
  });
})();
