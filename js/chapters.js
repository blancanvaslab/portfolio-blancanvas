/* WEB CHAPTERS. Three jobs:
   1. Build one chapter per project in BLAN.chapters.projects (js/content.js), plus the chapter dots.
   2. The pinned scroll: while the visitor scrolls through the tall section, work out which chapter is active. Chapters up to and
      including it are "in" (their colour circle is open). The page inside the website picture scrolls with the visitor.
   3. The website preview: Explore Website opens the site in a browser inside the stage. The page cannot scroll while it is open;
      "Back to Showcase" returns to the same chapter, "Next Section" lets go of everything and carries on down the page. */
(() => {
  const { $, el, calm, clamp, scrollers, requestScroll } = window.Blancanvas;
  const section = $('#chapters');
  if (!section) return;
  const data = (window.BLAN && BLAN.chapters && BLAN.chapters.projects) || [];
  if (!data.length) { section.hidden = true; return; }
  const N = data.length;
  section.style.setProperty('--n', N);

  const pin = $('#wcPin'), stack = $('#wcStack'), progress = $('#wcProgress');
  const preview = $('#wcPreview'), view = $('#wcView'), frame = $('#wcFrame'), shot = $('#wcShot'), shotImg = $('#wcShotImg');
  const address = $('#wcAddress'), load = $('#wcLoad'), openLive = $('#wcOpen'), reload = $('#wcReload');
  const back = $('#wcBack'), next = $('#wcNext');
  const html = document.documentElement;
  const smooth = () => (calm.matches ? 'auto' : 'smooth');
  const isLocal = (u) => !!u && !/^(https?:)?\/\//i.test(u);
  const hostOf = (p) => p.host || (isLocal(p.url) ? 'blancanvas.id' : (() => { try { return new URL(p.url).host; } catch { return p.url || ''; } })());
  const pad = (n) => String(n).padStart(2, '0');
  // text on the accent colour: dark on light accents, white on dark ones
  const onColour = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '#fff';
    const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#15131a' : '#fff';
  };

  /* ---------- decorations: little shapes of each chapter's own, drawn in its colours ---------- */
  const flower = `<svg viewBox="0 0 100 100"><g class="fa">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="24" rx="13" ry="22" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle class="fy" cx="50" cy="50" r="11"/></svg>`;
  const SVG = {
    flower,
    leaf: '<svg viewBox="0 0 100 100"><path class="fy" d="M8 92C8 40 40 8 92 8c0 52-32 84-84 84Z"/><path class="f0" d="M8 92 60 40"/></svg>',
    bean: '<svg viewBox="0 0 100 100"><ellipse class="fi" cx="50" cy="50" rx="26" ry="38"/><path class="f0" style="stroke:var(--bg)" d="M50 14C36 36 64 62 50 86"/></svg>',
    steam: '<svg viewBox="0 0 60 100"><path class="f0" d="M20 96C4 78 36 66 20 48S36 18 24 4M44 96C28 78 60 66 44 48"/></svg>',
    ring: '<svg viewBox="0 0 100 100"><circle class="f0" cx="50" cy="50" r="44" stroke-dasharray="2 9"/></svg>',
    star: '<svg viewBox="0 0 100 100"><path class="fy" d="M50 4 60 40 96 50 60 60 50 96 40 60 4 50 40 40Z"/></svg>',
    planet: '<svg viewBox="0 0 100 100"><circle class="fy" cx="50" cy="50" r="28"/><ellipse class="f0" cx="50" cy="50" rx="46" ry="12" transform="rotate(-24 50 50)"/></svg>',
    orbit: '<svg viewBox="0 0 200 200"><ellipse class="f0 on-ink" cx="100" cy="100" rx="96" ry="40" transform="rotate(-24 100 100)"/><ellipse class="f0 on-ink" cx="100" cy="100" rx="70" ry="28" transform="rotate(-24 100 100)"/><circle class="fa" cx="40" cy="132" r="7"/></svg>',
    vase: '<svg viewBox="0 0 100 120"><path class="fa" d="M38 6h24v14c0 8 18 16 18 44 0 30-14 50-30 50S20 94 20 64c0-28 18-36 18-44Z"/><path class="f0" d="M26 70c16 8 32 8 48 0"/></svg>',
    bowl: '<svg viewBox="0 0 100 60"><path class="fw" d="M4 14h92c0 26-18 42-46 42S4 40 4 14Z"/><path class="f0" d="M14 30h72"/></svg>',
    dots: '<svg viewBox="0 0 100 100"><g class="fi"><circle cx="12" cy="20" r="3"/><circle cx="44" cy="8" r="2.5"/><circle cx="76" cy="26" r="3"/><circle cx="30" cy="52" r="2.5"/><circle cx="66" cy="62" r="3"/><circle cx="90" cy="84" r="2.5"/><circle cx="18" cy="86" r="3"/></g></svg>',
    wave: '<svg viewBox="0 0 200 30"><path class="f0" d="M2 15c12-16 24-16 36 0s24 16 36 0 24-16 36 0 24 16 36 0 24-16 36 0"/></svg>'
  };
  // [shape, left %, top %, size (vmin), turn, drift x, drift y]
  const DECO = {
    bloom: [['flower', 77, 9, 14, 12, -40, 30], ['flower', 3, 76, 10, -18, 30, -26], ['leaf', 44, 84, 7, 20, -20, 20], ['star', 40, 6, 4, 0, 24, 24], ['flower', 76, 82, 6.5, 30, 40, -20]],
    kopi: [['steam', 70, 5, 8, 6, -18, 34], ['bean', 90, 20, 6, 30, 30, 20], ['ring', 2, 70, 20, 0, 24, -30], ['bean', 88, 78, 8, -50, -30, -20], ['bean', 44, 86, 5.5, 70, 40, -16]],
    orbit: [['orbit', 22, -4, 78, -8, 20, 20], ['planet', 88, 6, 10, 0, -50, 26], ['star', 4, 82, 5, 0, 24, -20], ['star', 52, 6, 3.2, 0, -30, 30], ['star', 90, 84, 4, 0, 30, -26]],
    clay: [['bowl', 66, 5, 13, 8, -30, 30], ['dots', 86, 18, 9, 0, 30, 20], ['vase', 2, 62, 16, -6, 20, -26], ['wave', 40, 78, 22, 0, -30, 10], ['dots', 86, 62, 14, 0, -20, 20]],
    thief: [['star', 83, 8, 5, 0, -30, 30], ['ring', 90, 74, 9, 0, -24, -20], ['star', 40, 8, 3.4, 0, 30, 20], ['dots', 3, 70, 12, 0, 24, -20], ['star', 66, 86, 4, 0, -20, -20]],
    pig: [['bowl', 80, 6, 13, 10, -30, 30], ['star', 44, 7, 4, 0, 24, 24], ['dots', 3, 72, 12, 0, 24, -20], ['wave', 42, 82, 20, 0, -30, 10], ['star', 90, 70, 4, 0, -24, -22]],
    ninja: [['leaf', 84, 8, 8, 20, -40, 30], ['leaf', 3, 74, 7, -60, 30, -26], ['ring', 90, 72, 8, 0, -24, -20], ['leaf', 46, 86, 5.5, 140, -20, 20], ['dots', 38, 4, 8, 0, 30, 20]],
    bath: [['ring', 82, 8, 11, 0, -30, 30], ['ring', 4, 70, 8, 0, 24, -24], ['star', 44, 7, 4, 0, 24, 24], ['wave', 40, 83, 22, 0, -30, 10], ['ring', 90, 66, 6, 0, -24, -20]]
  };

  /* ---------- build the chapters ---------- */
  const slides = [];
  const dots = [];
  const lines = [];
  const minis = [];
  data.forEach((p, i) => {
    const colour = p.bg || p.color || '#ffd3e6', accent = p.accent || '#ff3d8b', ink = p.ink || '#15131a';
    const slide = el('article', { class: 'wc-ch', 'aria-label': `Chapter ${i + 1} of ${N}: ${p.title}` });
    slide.style.setProperty('--i', i);
    slide.style.setProperty('--bg', colour);
    slide.style.setProperty('--ac', accent);
    slide.style.setProperty('--ink', ink);
    slide.style.setProperty('--bg-on', onColour(accent));
    slide.style.setProperty('--paper', '#fffaf0');
    // keep the stage's own colour and text readable while this chapter is the active one
    slide.dataset.deco = p.deco || '';

    const deco = el('div', { class: 'wc-deco', 'aria-hidden': 'true' });
    (DECO[p.deco] || []).forEach(([shape, x, y, size, turn, px, py], k) => {
      const d = el('span');
      d.style.cssText = `left:${x}%;top:${y}%;--s:${size};--r:${turn}deg;--px:${px};--py:${py};--d:${k}`;
      d.innerHTML = SVG[shape] || '';
      deco.append(d);
    });


    const go = el('button', { type: 'button', class: 'wc-go' }, `Explore Website`, el('i', { 'aria-hidden': 'true' }));
    go.lastChild.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 17 17 7m-8 0h8v8"/></svg>';
    go.setAttribute('aria-label', `Explore Website: ${p.title}`);
    go.addEventListener('click', () => openPreview(i, go));
    const info = el('div', { class: 'wc-info' },
      el('h3', { class: 'wc-name', text: p.title }),
      el('p', { class: 'wc-kind' }, el('span', { text: p.kind || 'Website' }), p.year ? el('small', { text: p.year }) : ''),
      el('p', { class: 'wc-desc', text: p.desc || '' }),
      go);

    // the website picture: a live page shown small, or a tall screenshot, scrolled by the visitor's own scrolling
    const wview = el('div', { class: 'wc-wview' });
    wview.style.setProperty('--c', colour);
    const s = { slide, wview, p, mode: p.mode === 'shot' || !p.url ? 'shot' : 'live', frame: null, img: null, docMax: 0, loaded: false };
    if (p.sample) slide.append();
    const win = el('div', { class: 'wc-win' }, el('div', { class: 'wc-wbar' }, el('i'), el('i'), el('i'), el('span', { text: hostOf(p) })), wview);
    const wrap = el('div', { class: 'wc-view-wrap' }, win, p.sample ? el('em', { class: 'wc-sticker', text: 'Sample' }) : '');
    slide.append(deco, info, wrap);
    stack.append(slide);
    slides.push(s);

    // chapter dots
    const dot = el('button', { type: 'button', class: 'wc-pb', 'aria-label': `Chapter ${i + 1}: ${p.title}` }, pad(i + 1), el('small', { text: p.title }));
    dot.addEventListener('click', () => goTo(i));
    dots.push(dot);
    progress.append(dot);
    if (i < N - 1) { const l = el('i', { class: 'wc-pl', 'aria-hidden': 'true' }); lines.push(l); progress.append(l); }
  });

  /* The picture of each website is only made when its chapter is near, so nothing loads before it is wanted. */
  function ensure(i) {
    const s = slides[i];
    if (!s || s.loaded) return;
    s.loaded = true;
    const { p, wview } = s;
    if (s.mode === 'shot' || (!isLocal(p.url) && (p.thumb || p.shot))) {
      s.mode = 'shot';
      s.img = el('img', { src: p.shot || p.thumb || '', alt: '', loading: 'lazy', draggable: false });
      wview.append(s.img);
    } else if (isLocal(p.url)) {
      // a page from this site can be shown for real, scaled down, with its own scroll driven from here
      const f = el('iframe', { class: 'wc-mini', src: p.url, tabindex: -1, title: '' });
      f.setAttribute('aria-hidden', 'true');
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.inert = true;
      f.addEventListener('load', () => {
        try { const w = f.contentWindow; s.docMax = Math.max(0, w.document.documentElement.scrollHeight - w.innerHeight); drive(s, lastLp); } catch { s.docMax = 0; }
      });
      s.frame = f;
      wview.append(f);
    } else {
      wview.append(el('i', { class: 'wc-initial', text: (p.title || '?').charAt(0), style: 'position:absolute;inset:0;display:grid;place-items:center;font:400 5rem/1 var(--chunk)' }));
    }
    fitMini(s);
  }
  function fitMini(s) {
    if (!s.frame) return;
    const w = s.wview.clientWidth, h = s.wview.clientHeight;
    if (!w || !h) return;
    const k = w / 1280;
    s.frame.style.height = `${h / k}px`;
    s.frame.style.transform = `scale(${k})`;
  }
  const ro = 'ResizeObserver' in window ? new ResizeObserver((es) => es.forEach((e) => { const s = slides.find((x) => x.wview === e.target); if (s) fitMini(s); })) : null;
  slides.forEach((s) => ro && ro.observe(s.wview));

  // moves the page inside a chapter's picture: lp runs 0 to 1 over the time the chapter is on screen
  let lastLp = 0.5;
  function drive(s, lp) {
    if (s.img) {
      const maxY = Math.max(0, s.img.offsetHeight - s.wview.clientHeight);
      s.img.style.translate = `0 ${(-lp * maxY).toFixed(1)}px`;
    } else if (s.frame && s.docMax) {
      try { s.frame.contentWindow.scrollTo(0, lp * s.docMax); } catch { /* cross-origin: stays still */ }
    }
  }

  /* ---------- which chapter is active ---------- */
  let active = -1;
  const step = () => innerHeight * 0.9;
  function setActive(i) {
    active = i;
    slides.forEach((s, k) => {
      s.slide.classList.toggle('is-in', k <= i);
      s.slide.inert = k !== i || previewing;
      dots[k].toggleAttribute('aria-current', false);
      if (k === i) dots[k].setAttribute('aria-current', 'step'); else dots[k].removeAttribute('aria-current');
    });
    const p = data[i];
    pin.style.setProperty('--ink-ch', p.ink || '#15131a');
    pin.style.setProperty('--ac-ch', p.accent || '#ff3d8b');
    pin.style.setProperty('--bg-ch', p.bg || p.color || '#ffd3e6');
    [i - 1, i, i + 1].forEach(ensure);
  }
  function update() {
    if (calm.matches) return;
    const r = section.getBoundingClientRect();
    // carried away (menu, dock) while a website was open: let the page go again
    if (previewing && (r.bottom < 0 || r.top > innerHeight)) closePreview();
    const st = step();
    const raw = clamp(-r.top, 0, st * (N - 1) + st) / st;       // chapters scrolled so far (it can run on after the last)
    const idx = clamp(Math.round(raw), 0, N - 1);
    if (idx !== active) setActive(idx);
    const sp = clamp(raw - idx, -0.5, 0.5);
    const s = slides[idx];
    s.slide.style.setProperty('--sp', sp.toFixed(3));
    // each chapter's website scrolls from its top to its bottom while the chapter is on screen
    lastLp = idx === 0 ? clamp(raw / 0.5, 0, 1) : clamp(raw - (idx - 0.5), 0, 1);
    drive(s, lastLp);
    lines.forEach((l, k) => l.style.setProperty('--f', clamp(raw - k, 0, 1).toFixed(3)));
  }
  function goTo(i) {
    const top = section.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + i * step() + 1, behavior: smooth() });
  }

  /* ---------- the website preview ---------- */
  let previewing = false, current = -1, trigger = null, frameTimer;
  const progressBar = () => { load.classList.remove('go'); void load.offsetWidth; load.classList.add('go'); };
  function openPreview(i, from) {
    const p = data[i];
    if (!p || previewing) return;
    previewing = true; current = i; trigger = from;
    // the colour of the preview grows from the button that was pressed
    const a = pin.getBoundingClientRect(), b = from.getBoundingClientRect();
    preview.style.setProperty('--ox', `${b.left + b.width / 2 - a.left}px`);
    preview.style.setProperty('--oy', `${b.top + b.height / 2 - a.top}px`);
    const shotMode = p.mode === 'shot' || !p.url;
    view.dataset.mode = shotMode ? 'shot' : 'live';
    address.textContent = hostOf(p);
    if (p.live || (!isLocal(p.url) && p.url)) { openLive.href = p.live || p.url; openLive.hidden = false; } else openLive.hidden = true;
    progressBar();
    shot.scrollTop = 0;
    clearTimeout(frameTimer);
    if (shotMode) { frame.src = 'about:blank'; shotImg.src = p.shot || p.thumb || ''; }
    else frameTimer = setTimeout(() => { frame.src = p.url; }, calm.matches ? 0 : 350);
    html.classList.add('wc-locked');
    section.classList.add('is-previewing');
    preview.classList.add('open');
    stack.inert = true; progress.inert = true;
    setTimeout(() => back.focus({ preventScroll: true }), calm.matches ? 0 : 450);
  }
  function closePreview() {
    if (!previewing) return false;
    previewing = false;
    preview.classList.remove('open');
    section.classList.remove('is-previewing');
    html.classList.remove('wc-locked');
    stack.inert = false; progress.inert = false;
    if (active >= 0) slides.forEach((s, k) => { s.slide.inert = k !== active; });
    clearTimeout(frameTimer);
    setTimeout(() => { if (!previewing) frame.src = 'about:blank'; }, 800);
    if (trigger) trigger.focus({ preventScroll: true });
    return true;
  }
  back.addEventListener('click', closePreview);
  next.addEventListener('click', () => {
    closePreview();
    (section.nextElementSibling || section).scrollIntoView({ behavior: smooth(), block: 'start' });
  });
  reload.addEventListener('click', () => {
    const p = data[current];
    if (!p) return;
    progressBar(); shot.scrollTop = 0;
    if (view.dataset.mode === 'live') { const u = p.url; frame.src = 'about:blank'; setTimeout(() => { frame.src = u; }, 60); }
  });
  frame.addEventListener('load', () => { if (frame.getAttribute('src') !== 'about:blank') load.classList.add('go'); });
  // Escape closes the preview; Tab stays inside it
  document.addEventListener('keydown', (e) => {
    if (!previewing) return;
    if (e.key === 'Escape') { e.preventDefault(); closePreview(); return; }
    if (e.key !== 'Tab') return;
    const items = [reload, openLive.hidden ? null : openLive, view.dataset.mode === 'shot' ? shot : frame, back, next].filter(Boolean);
    const at = items.indexOf(document.activeElement);
    const to = e.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at === items.length - 1 ? 0 : at + 1);
    if (at === -1 || at === 0 && e.shiftKey || at === items.length - 1 && !e.shiftKey) { e.preventDefault(); items[at === -1 ? 0 : to].focus({ preventScroll: true }); }
  });
  // a failsafe: a jump to another part of the page must never leave it locked
  addEventListener('hashchange', closePreview);
  addEventListener('pagehide', () => html.classList.remove('wc-locked'));

  /* ---------- start ---------- */
  if (calm.matches) {
    section.classList.add('calm');
    slides.forEach((s, k) => { s.slide.classList.add('is-in'); ensure(k); });
  } else {
    setActive(0);
    scrollers.push(update);
    addEventListener('resize', () => { slides.forEach(fitMini); update(); });
    update();
    requestScroll();
  }
})();
