/* A FEW FEED FAVES (the "A Few Feed Faves" section): two columns of Instagram grids that drift in opposite directions beside a big headline.
   - The feeds are 4:5 pictures that fill their cards to the edge (assets/feed/fave-*.webp are the original grids with their outer frame cut away,
     whole tiles and their text kept). The left column rises, the right one falls, each on a loop that never jumps: the list is repeated until it is
     taller than the window, and the loop moves by exactly the height of one copy. Only the first copy can take the keyboard focus; the copies are
     hidden from assistive technology. A card opens the "Inside the feed" dialog (#fsStory, below) for its project.
   - The drift waits while a card is hovered or focused and while the section is off screen. Reduced motion shows the first copy of each list, still.
   - The headline uses the letters of "Hello, Creativity!" (same face, same hop, grab and spring, same drop-in the first time it is seen), on three lines. */
(() => {
  const B = window.Blancanvas;
  const row = document.getElementById('ssRow');
  const section = document.getElementById('posters');
  if (!B || !row || !section || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring || W.projects.map((_, i) => i);
  const picks = ring.filter((i, k) => W.projects[i] && ring.indexOf(i) === k).slice(0, 4);
  const N = picks.length;
  if (!N) return;
  const pad = (n) => String(n).padStart(2, '0');
  const fine = matchMedia('(pointer: fine) and (hover: hover)');

  /* ---------- the two columns ---------- */
  const originals = [];                                                    // one button per project: the only ones in the focus order
  function card(pi, i, clone) {
    const p = W.projects[pi], sector = p.sector || 'Feed Design';
    const src = p.card || p.img;
    const img = el('img', { class: 'ff-img', src, alt: '', loading: i < 2 && !clone ? 'eager' : 'lazy', decoding: 'async', draggable: false, width: 1080, height: 1350 });
    const btn = el('button', { type: 'button', class: 'ff-btn', 'aria-label': `${p.title}, ${sector} (${i + 1} of ${N}). Open the story` },
      img,
      el('span', { class: 'ff-chip', 'aria-hidden': 'true', text: p.title }),
      el('span', { class: 'ff-go', 'aria-hidden': 'true', text: '↗' }));
    if (clone) { btn.tabIndex = -1; btn.setAttribute('aria-hidden', 'true'); } else originals[i] = btn;
    btn.addEventListener('click', () => openStory(pi, originals[i] || btn));
    return el('li', { class: clone ? 'ff-card ff-clone' : 'ff-card' }, btn);
  }
  const cols = [0, 1].map((c) => {
    const mine = picks.map((pi, i) => ({ pi, i })).filter((x) => x.i % 2 === c);
    const track = el('ul', { class: 'ff-track', 'aria-label': c ? 'Feed designs, second column' : 'Feed designs, first column' });
    const first = mine.map((x) => card(x.pi, x.i, false));
    track.append(...first);
    return { mine, track, first, box: el('div', { class: `ff-col ${c ? 'ff-col-down' : 'ff-col-up'}` }, track) };
  });
  row.classList.add('ff-cols');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Feed designs');
  row.replaceChildren(...cols.map((c) => c.box));

  // repeat each column's list until it is taller than the window, and measure the height of one copy: the loop moves by exactly that
  function loops() {
    const h = row.clientHeight || innerHeight;
    cols.forEach((c) => {
      c.track.replaceChildren(...c.first);
      const one = c.first[0].offsetHeight ? c.track.offsetHeight : 0;
      const gap = parseFloat(getComputedStyle(c.track).rowGap) || 0;
      const set = one + gap;
      if (!set) return;
      const copies = Math.max(2, Math.ceil(h / set) + 1);
      for (let k = 1; k < copies; k++) c.track.append(...c.mine.map((x) => card(x.pi, x.i, true)));
      c.box.style.setProperty('--set', `${set.toFixed(2)}px`);
      c.box.style.setProperty('--dur', `${(set / 30).toFixed(1)}s`);          // about 30 px a second
    });
  }
  loops();
  let rl = 0;
  const relayout = () => { cancelAnimationFrame(rl); rl = requestAnimationFrame(loops); };
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(row); else addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);
  addEventListener('load', relayout);

  // the drift waits while the section is off screen (and, in the stylesheet, while a card is hovered or focused)
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; section.classList.toggle('is-off', !inView); }, { threshold: 0 }).observe(section);
  }
  // the first time the section is seen, the headline's letters drop in (the same entrance as "Hello, Creativity!")
  if (!('IntersectionObserver' in window) || calm.matches) section.classList.add('is-in');
  else {
    const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { section.classList.add('is-in'); seen.disconnect(); } }, { threshold: 0.2 });
    seen.observe(section);
  }

  /* ---------- the headline: the letters of "Hello, Creativity!" ----------
     The same face (Bricolage Grotesque at 800, tight) and the same letters: they hop on hover (.ch:hover in css/hero.css), take hold when pressed and
     spring home when let go, change colour each time they are grabbed, and drop in one after another when the section first comes into view. The
     text is read from the page, so the language switch can translate it; it is set on three lines: everything before the last two words, then
     each of the last two. */
  const title = section.querySelector('#ssTitle');
  const src = title?.querySelector('.ff-sr'), out = title?.querySelector('.ff-letters');
  const INKS = ['#2845f0', '#ff4b2b', '#15131a', '#17a862'];
  let heard = 0;
  function build() {
    if (!src || !out) return;
    const words = src.textContent.trim().split(/\s+/).filter(Boolean);
    const lines = words.length > 2 ? [words.slice(0, -2).join(' '), words[words.length - 2], words[words.length - 1]] : words;
    let n = 0;
    out.replaceChildren(...lines.map((text) => el('span', { class: 'ff-line' }, ...[...text].map((c) => {
      if (c === ' ') return el('span', { class: 'ff-gap', text: ' ' });
      const s = el('span', { class: 'ch', text: c });
      s.style.setProperty('--i', String(n++));
      const note = 220 + heard++ * 28;
      let start = null;
      s.addEventListener('pointerdown', (e) => {
        start = [e.clientX, e.clientY];
        s.setPointerCapture(e.pointerId);
        s.classList.add('held');
        s.style.setProperty('--ink-ch', B.pick(INKS.filter((k) => k !== s.style.getPropertyValue('--ink-ch'))));
        B.blip?.(note);
      });
      s.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start[0], dy = e.clientY - start[1];
        s.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 8}deg)`;
      });
      const drop = () => { if (!start) return; start = null; s.classList.remove('held'); s.style.transform = ''; };
      s.addEventListener('pointerup', drop);
      s.addEventListener('pointercancel', drop);
      return s;
    }))));
  }
  if (title) {
    build();
    new MutationObserver(() => build()).observe(src, { childList: true, characterData: true, subtree: true });   // the language switch rewrites this text
  }

  // the story dialog below used to pause an autoplay; this section has none, but the dialog keeps the two hooks
  const stopAuto = () => {};
  const startAuto = () => {};

  /* ---------- "Inside the feed": this section's own project story dialog (#fsStory) ----------
     One dialog with two views, the story and the enlarged artwork, so nothing stacks on top of anything. It reuses the project data in
     BLAN.worlds.posters and the order of `ring`; the shared #file dialog used by other sections is not touched. */
  const $ = B.$;
  const dlg = document.getElementById('fsStory');
  if (!dlg) return;
  const html = document.documentElement;
  const q = (id) => document.getElementById(id);
  const ui = { count: q('fsCount'), img: q('fsImg'), 
    art: q('fsArt'), notes: q('fsNotes'), body: q('fsBody'), story: q('fsStoryView'), zoom: q('fsZoomView'), larger: q('fsLarger'), back: q('fsBack'), stage: q('fsStage'),
    big: q('fsBig'), level: q('fsLevel'), prev: q('fsPrev'), next: q('fsNext'), prevName: q('fsPrevName'), nextName: q('fsNextName'), dots: q('fsDots') };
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
    ui.notes.replaceChildren(...B.detail.notes({ industry: p.sector, fallbackKind: W.kind, title: p.title, titleId: 'fsTitle', sample: p.sample, tools: p.tools, remark: p.remarks,
      entries: [['The spark', p.spark], ['The mess', p.mess], ['The magic', p.magic]] }));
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
