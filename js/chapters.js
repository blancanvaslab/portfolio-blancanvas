/* WEB CHAPTERS. On phones it is a one-screen slider turned with two arrows (or a sideways swipe) and the page scrolls straight past;
   everywhere else it is the pinned scroll described below. Three jobs:
   1. Build one chapter per project in BLAN.chapters.projects (js/content.js), 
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

  const pin = $('#wcPin'), stack = $('#wcStack');
  const preview = $('#wcPreview'), view = $('#wcView'), frame = $('#wcFrame'), shot = $('#wcShot'), shotImg = $('#wcShotImg');
  const WHOLE = '(max-width: 760px) min(92vw, 300px), 92vw';   // a whole page in the preview: how wide it is on the screen (BLAN.fit)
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
    // on a phone or tablet the site opens in the same popup as on the Web Design page (the whole page as a picture, scrolling by touch) instead of a frame
    go.addEventListener('click', () => { if (window.BLAN.compact.matches && window.Blancanvas?.openProject?.(p.title)) return; openPreview(i, go); });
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
  });

  /* The picture of each website is only made when its chapter is near, so nothing loads before it is wanted. */
  function ensure(i) {
    const s = slides[i];
    if (!s || s.loaded) return;
    s.loaded = true;
    const { p, wview } = s;
    if (s.mode === 'shot' || (!isLocal(p.url) && (p.thumb || p.shot))) {
      s.mode = 'shot';
      s.img = BLAN.fit(el('img', { alt: '', loading: 'lazy', draggable: false }), p.shot || p.thumb || '', '(max-width: 760px) min(92vw, 300px), 50vw');
      wview.append(s.img);
    } else if (isLocal(p.url)) {
      // a page from this site can be shown for real, scaled down, with its own scroll driven from here
      const f = el('iframe', { class: 'wc-mini', src: p.url, tabindex: -1, title: '' });
      f.setAttribute('aria-hidden', 'true');
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.inert = true;
      f.addEventListener('load', () => {
        try { const w = f.contentWindow; s.docMax = Math.max(0, w.document.documentElement.scrollHeight - w.innerHeight); drive(s, s.lp || 0); } catch { s.docMax = 0; }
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
  function drive(s, lp) {
    if (s.img) {
      const maxY = Math.max(0, s.img.offsetHeight - s.wview.clientHeight);
      s.img.style.translate = `0 ${(-lp * maxY).toFixed(1)}px`;
    } else if (s.frame && s.docMax) {
      try { s.frame.contentWindow.scrollTo(0, lp * s.docMax); } catch { /* cross-origin: stays still */ }
    }
  }

  /* ---------- the depth rail ----------
     The chapters sit side by side on one rail, a stage wide each. pos says where the rail is: 0 is the first chapter alone, 1 the
     second, and so on. Scrolling does not scrub pos: it TRIGGERS a move. A deliberate push (wheel, swipe or key) starts one glide to
     the next chapter, TIME long, on one smootherstep curve, and everything that moves in it reads the same pos, so nothing can drift
     apart: the whole rail shifts (the old chapter leaves left, the new one enters from the right), the website pictures dip to
     about 95.5% and come back, the words trail by up to about 10px, and the stage colour is a blend of the two chapters' colours.
       - Input is gathered first (about half a wheel notch, or 40px of swipe) so a nudge does nothing.
       - After a move the input must go quiet, or visibly start over, before it can trigger again, so a trackpad's momentum tail never
         skips a chapter. The same push arriving while a move runs is ignored; nothing is queued.
       - Pushing the other way mid-move turns round from where the picture is now.
       - Before the first and after the last chapter the page simply scrolls on.
     The section is as tall as the stage plus a catch zone. The stage stays put across the whole zone (position: sticky), so while a
     chapter is held the page can be moved within the zone without anything being seen to move: that is how it stops exactly on
     arrival, and how it lets go with no dead scrolling on the way out. */
  const TIME = 1400, LAG = 10, DIP = 0.045, NEED_WHEEL = 45, NEED_TOUCH = 40;
  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const VARS = ['--pos', '--sc', '--lagx', '--sp'];
  const pct = (n) => `${(n * 100).toFixed(1)}%`;
  const mix = (a, b, f) => (f <= 0.001 ? a : f >= 0.999 ? b : `color-mix(in srgb, ${a}, ${b} ${pct(f)})`);
  const tone = (d, key, alt) => d[key] || (alt ? d[alt] : '');
  let pos = 0, cur = 0, tween = null, raf = 0, active = -1, lastMix = '';
  /* On a phone the page itself moves (native touch scrolling, momentum and all), so no input is intercepted there at all: the stage is
     sticky and the chapter position is a pure function of how far the page has scrolled through the section. Each chapter rests for a
     stretch of scrolling (DWELL) and then glides to the next over the rest of its step, so stopping anywhere settles near a chapter,
     a flick can never skip one, reversing is just scrolling back, and nothing is timed or locked. The wheel/keyboard rail below is the
     desktop path and is left as it was. */
  const nativeMQ = matchMedia('(hover: none) and (pointer: coarse), (max-width: 760px)');
  const DWELL = 0.4;
  /* Phones get no pinned scroll at all: the section is one screen, the arrows (or a sideways swipe) turn the chapter, and scrolling
     up or down simply goes on to the next section. Reduced motion keeps the arrows and switches without gliding. */
  const phoneMQ = window.BLAN.compact;
  let slider = phoneMQ.matches;
  const wantsNative = () => !slider && nativeMQ.matches && !calm.matches;
  let native = wantsNative(), stepPx = 0, lastT = -1;
  const posAt = (offset) => {
    const t = clamp(offset / stepPx, 0, N - 1), k = Math.min(N - 1, Math.floor(t)), f = t - k;
    return k >= N - 1 ? N - 1 : k + smootherstep(clamp((f - DWELL) / (1 - DWELL), 0, 1));
  };

  function setActive(i) {
    active = i;
    slides.forEach((s, k) => { s.slide.classList.toggle('is-in', k <= i); });
    syncInert();
    [i - 1, i, i + 1].forEach(ensure);
  }
  function syncInert() { slides.forEach((s, k) => { s.slide.inert = k !== active || previewing || !!tween; }); }
  function colours() {
    const a = Math.min(N - 1, Math.floor(pos)), b = Math.min(N - 1, a + 1), f = pos - a;
    const key = `${a}|${b}|${f.toFixed(3)}`;
    if (key === lastMix) return;
    lastMix = key;
    const A = data[a], B = data[b];
    pin.style.setProperty('--ink-ch', mix(A.ink || '#15131a', B.ink || '#15131a', f));
    pin.style.setProperty('--ac-ch', mix(A.accent || '#ff3d8b', B.accent || '#ff3d8b', f));
    const bg = mix(tone(A, 'bg', 'color') || '#ffd3e6', tone(B, 'bg', 'color') || '#ffd3e6', f);
    pin.style.setProperty('--bg-ch', bg);
    section.style.setProperty('--bg-ch', bg);   // the wavy edge above the section is part of the same page
  }
  function paint(s, v) {
    const key = v.join(',');
    if (s.key === key) return;
    s.key = key;
    VARS.forEach((n, j) => s.slide.style.setProperty(n, v[j]));
    s.slide.style.visibility = v[4];
  }
  function clearPaint() {
    slides.forEach((s) => { s.key = ''; VARS.forEach((n) => s.slide.style.removeProperty(n)); s.slide.style.removeProperty('visibility'); });
    ['--ink-ch', '--ac-ch', '--bg-ch'].forEach((n) => pin.style.removeProperty(n));
    section.style.removeProperty('--bg-ch');
    lastMix = '';
  }
  function render() {
    if (calm.matches && !slider) return;
    const idx = clamp(Math.round(pos), 0, N - 1);
    if (idx !== active) setActive(idx);
    colours();
    ctl.style.setProperty('--p', pos.toFixed(3));
    const bump = Math.sin(Math.PI * (pos - Math.floor(pos)));        // 0 at rest, 1 half way through a move
    slides.forEach((s, k) => {
      const d = k - pos, near = Math.abs(d) < 1;
      paint(s, [pos.toFixed(4), (1 - DIP * (near ? bump : 0)).toFixed(4), `${(d * LAG).toFixed(2)}px`, clamp(pos - k, -0.5, 0.5).toFixed(3), near ? 'visible' : 'hidden']);
      // the page inside each picture lies at its top at rest and slides on as its chapter leaves
      if (near) { s.lp = clamp(pos - k, 0, 1); drive(s, s.lp); }
    });
  }
  function frameLoop(now) {
    raf = 0;
    if (!tween) return;
    const p = clamp((now - tween.t0) / tween.dur, 0, 1);
    pos = tween.from + (tween.to - tween.from) * smootherstep(p);
    if (p >= 1) { pos = tween.to; cur = tween.to; tween = null; syncInert(); }
    render();
    if (tween) raf = requestAnimationFrame(frameLoop);
  }
  function glide(from, to, dir) {
    // a turn-round from the middle of a move covers only the distance left, so it keeps the same pace
    tween = { from, to, dir, t0: performance.now(), dur: TIME * clamp(Math.abs(to - from), 0.5, 1) };
    syncInert();
    if (!raf) raf = requestAnimationFrame(frameLoop);
  }
  /* returns: 'go' (a move started or turned round), 'busy' (same direction while moving: ignored), 'edge' (nothing further that way) */
  function fire(dir) {
    if (!tween) {
      const to = cur + dir;
      if (to < 0 || to > N - 1) return 'edge';
      glide(pos, to, dir);
      return 'go';
    }
    if (dir === tween.dir) return 'busy';
    const back = tween.dir > 0 ? tween.to - 1 : tween.to + 1;          // the chapter it was leaving
    cur = back;
    glide(pos, back, dir);
    return 'go';
  }
  function jump(i) { tween = null; cur = i; pos = i; syncInert(); render(); }

  /* ---------- the phone slider: ← progress → under Explore Website ---------- */
  const STEP_TIME = 600;
  const arrow = (dir, text) => {
    const b = el('button', { type: 'button', class: 'wc-arrow', 'aria-label': text, text: dir < 0 ? '←' : '→' });
    b.addEventListener('click', () => step(dir));
    return b;
  };
  const prevCh = arrow(-1, 'Previous website'), nextCh = arrow(1, 'Next website');
  const said = el('span', { class: 'sr', 'aria-live': 'polite' });
  const ctl = el('div', { class: 'wc-ctl', role: 'group', 'aria-label': 'Choose a website' },
    prevCh, el('span', { class: 'wc-track', 'aria-hidden': 'true' }, el('i')), nextCh, said);
  stack.after(ctl);
  const marks = (i) => {
    prevCh.setAttribute('aria-disabled', String(i <= 0));
    nextCh.setAttribute('aria-disabled', String(i >= N - 1));
  };
  marks(0);
  function step(dir) {
    const to = clamp((tween ? tween.to : cur) + dir, 0, N - 1);
    if (to === (tween ? tween.to : cur)) return;
    marks(to);
    said.textContent = `Website ${to + 1} of ${N}: ${data[to].title}`;
    ensure(to);
    if (calm.matches) { jump(to); return; }
    tween = { from: pos, to, dir, t0: performance.now(), dur: STEP_TIME };
    syncInert();
    if (!raf) raf = requestAnimationFrame(frameLoop);
  }
  // a sideways swipe does the same as the arrows; up and down is left entirely to the page
  let sx = 0, sy = 0, swiping = false;
  pin.addEventListener('touchstart', (e) => { swiping = slider && !previewing && e.touches.length === 1 && !e.target.closest('.wc-ctl'); if (swiping) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  pin.addEventListener('touchend', (e) => {
    if (!swiping) return;
    swiping = false;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  // puts the arrows right under the longest chapter's button, and lets the stage grow on a phone too short for all of it
  function layout() {
    if (!slider || !section.getClientRects().length) { pin.style.removeProperty('--wc-need'); return; }
    // layout positions, not on-screen ones, so a chapter that is mid-animation measures the same (sideways phones centre the words: half height)
    const low = Math.max(...slides.map((s) => { const i = s.slide.querySelector('.wc-info'); return i.offsetTop + i.offsetHeight * (getComputedStyle(i).translate.includes('-50%') ? 0.5 : 1); }));
    pin.style.setProperty('--ctl-top', `${Math.round(low + 14)}px`);
    const space = parseFloat(getComputedStyle(ctl).marginTop) || 0;   // extra air above the arrows, set in the CSS
    pin.style.setProperty('--wc-need', `${Math.round(low + 14 + space + 44 + 48)}px`);   // 48: room under the arrows
  }

  /* ---------- holding the page while the chapters are being moved through ---------- */
  let carried = false, inside = false, engaged = false, side = 'top', engagedAt = 0, prevOffset = -1;
  const zone = () => Math.max(0, section.offsetHeight - pin.offsetHeight);
  const heldOffset = () => (side === 'top' ? 0 : zone());
  const holdTop = () => section.getBoundingClientRect().top + scrollY;
  const moveTo = (offset) => {
    const y = holdTop() + offset;
    if (window.lenis) window.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
  };
  // The catalog pages hide this section. A hidden box measures 0 everywhere, which reads exactly like "held at the top of the screen",
  // so nothing here may hold, move or measure the page unless the section is really rendered.
  const shown = () => section.getClientRects().length > 0;
  const standDown = () => { closePreview(); inside = engaged = false; prevOffset = null; tween = null; acc = 0; syncInert(); };
  const busyElsewhere = () => previewing || html.classList.contains('wc-locked') || !!document.querySelector('dialog[open]');
  // wheel gathering
  let acc = 0, lastWheel = 0, lastAbs = 0, lastDir = 0, needQuiet = false, strictQuiet = false, quietDir = 0;
  function engage(from) {
    engaged = true; side = from; engagedAt = performance.now();
    acc = 0; needQuiet = true; strictQuiet = true; quietDir = from === 'top' ? 1 : -1;       // the push that brought us here must not also move a chapter
    jump(from === 'top' ? 0 : N - 1);
    moveTo(heldOffset());
  }
  function release() { engaged = false; }
  function leave(dir) {                                                  // let go and let the page carry on, with no dead scroll left
    engaged = false; acc = 0;
    moveTo(dir > 0 ? zone() : 0);
  }
  function update() {
    if (calm.matches && !slider) return;
    if (!shown()) { standDown(); return; }
    const r = section.getBoundingClientRect();
    // carried away (menu) while a website was open: let the page go again
    if (previewing && (r.bottom < 0 || r.top > innerHeight)) closePreview();
    if (slider) return;                                                   // the page is never held or moved here
    if (native) {                                                         // scroll-linked: read once, derive everything from the offset
      if (!stepPx) measure();
      if (Math.abs(pin.offsetHeight * 0.85 - stepPx) > 0.5) return;      // the window just changed size: the observer below re-measures and carries the progress over
      lastT = -r.top / stepPx;
      const p = posAt(-r.top);
      if (p !== pos) { pos = p; cur = Math.round(p); render(); }
      return;
    }
    const offset = -r.top, z = zone();
    // a jump made by the site's own navigation (navbar, menu) passes straight through: the chapters hold the page only for the visitor's own scrolling
    if (window.Blancanvas.nav?.busy) {
      inside = engaged = false; acc = 0; prevOffset = offset;
      // the sticky stage would stand still while the page passes through the catch zone, which reads as a stop: during the jump it travels with the page
      // (a transform only; the section's height and the pin's space are untouched)
      pin.style.translate = `0 ${-clamp(offset, 0, z)}px`; carried = true;
      return;
    }
    if (carried) { pin.style.removeProperty('translate'); carried = false; }
    const now = offset >= -0.5 && offset <= z + 0.5;
    if (now && !inside) {
      inside = true;
      // (prevOffset null = the section has just reappeared, so the nearer end is the one the visitor left from)
      if (!previewing) engage(prevOffset === null ? (offset < z / 2 ? 'top' : 'bottom') : prevOffset < 0 || (prevOffset <= z && offset < z / 2) ? 'top' : 'bottom');
    } else if (!now) {
      inside = false; engaged = false;
    } else if (engaged && Math.abs(offset - heldOffset()) > 1.5) {
      if (performance.now() - engagedAt < 250) moveTo(heldOffset());     // still settling on arrival
      else engaged = false;                                               // moved by something else (scrollbar): do not fight it
    }
    prevOffset = offset;
  }
  const sameRail = (e) => !native && !slider && engaged && shown() && !busyElsewhere() && !e.ctrlKey;
  addEventListener('wheel', (e) => {
    // every wheel event is noted, held or not, so "how long has it been quiet" is always true to life
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    const dy = e.deltaY * unit, abs = Math.abs(dy), t = performance.now();
    const gap = t - lastWheel, spike = abs > lastAbs * 1.8 && abs > 25;
    lastWheel = t; lastAbs = abs;
    if (!sameRail(e) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !dy) return;
    const dir = dy > 0 ? 1 : -1;
    if (dir !== lastDir || gap > 200) acc = 0;
    lastDir = dir;
    if (needQuiet) {
      if (gap > 120 || (spike && !strictQuiet) || (dir !== quietDir && !strictQuiet)) needQuiet = false;
      else { e.preventDefault(); e.stopImmediatePropagation(); return; }   // still the tail of the last push
    }
    if (!tween && (cur + dir < 0 || cur + dir > N - 1)) { leave(dir); return; }   // before the first / after the last: the page goes on
    e.preventDefault(); e.stopImmediatePropagation();
    acc += abs;
    const need = tween ? (dir !== tween.dir ? NEED_WHEEL * 1.8 : Infinity) : NEED_WHEEL;
    if (acc >= need) { acc = 0; if (fire(dir) === 'go') { needQuiet = true; strictQuiet = false; quietDir = dir; } }
  }, { passive: false, capture: true });
  // touch: one swipe, one chapter
  let tY = 0, tX = 0, tMode = '', tDone = false;
  addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { tMode = 'ignore'; return; } tY = e.touches[0].clientY; tX = e.touches[0].clientX; tMode = ''; tDone = false; }, { passive: true, capture: true });
  addEventListener('touchmove', (e) => {
    if (!sameRail(e) || tMode === 'ignore' || tMode === 'native') return;
    const y = e.touches[0].clientY, x = e.touches[0].clientX, dy = tY - y, dx = tX - x;
    if (!tMode) {
      if (Math.abs(dy) < 3 && Math.abs(dx) < 3) return;
      if (Math.abs(dx) > Math.abs(dy)) { tMode = 'native'; return; }
      const dir = dy > 0 ? 1 : -1;
      if (!tween && (cur + dir < 0 || cur + dir > N - 1)) { tMode = 'native'; leave(dir); return; }
      tMode = 'own';
    }
    e.preventDefault();
    if (tDone) return;
    const dir = dy > 0 ? 1 : -1;
    if (Math.abs(dy) >= NEED_TOUCH) { tDone = true; fire(dir); }
  }, { passive: false, capture: true });
  // keyboard
  document.addEventListener('keydown', (e) => {
    if (!sameRail(e) || e.defaultPrevented || e.altKey || e.metaKey) return;
    const t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') dir = e.shiftKey ? -1 : 1;
    if (!dir) return;
    if (!tween && (cur + dir < 0 || cur + dir > N - 1)) { leave(dir); return; }
    e.preventDefault();
    if (!e.repeat) fire(dir);
  });
  // reduced motion switched on while the page is open: drop the painted values so the plain stacked layout shows
  calm.addEventListener && calm.addEventListener('change', () => { if (calm.matches && !slider) { tween = null; clearPaint(); } });

  /* ---------- the website preview ---------- */
  let previewing = false, current = -1, trigger = null, frameTimer;
  const progressBar = () => { load.classList.remove('go'); void load.offsetWidth; load.classList.add('go'); };
  function openPreview(i, from) {
    const p = data[i];
    if (!p || previewing) return;
    previewing = true; current = i; trigger = from;
    if (slider) moveTo(0);               // the preview fills the screen, so the section has to start at its top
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
    if (shotMode) { frame.src = 'about:blank'; BLAN.fit(shotImg, p.shot || p.thumb || '', WHOLE); }
    else frameTimer = setTimeout(() => {
      const show = (off) => {
        if (!previewing || data[current] !== p) return;
        if (off) { view.dataset.mode = 'shot'; frame.src = 'about:blank'; BLAN.fit(shotImg, p.shot || p.thumb, WHOLE); load.classList.add('go'); } else frame.src = p.url;   // a website that is off shows its picture
      };
      if (isLocal(p.url) || !(p.shot || p.thumb)) show(false); else window.BLAN.siteOff(p.url, show);
    }, calm.matches ? 0 : 350);
    html.classList.add('wc-locked');
    section.classList.add('is-previewing');
    preview.classList.add('open');
    stack.inert = true;
    setTimeout(() => back.focus({ preventScroll: true }), calm.matches ? 0 : 450);
  }
  function closePreview() {
    if (!previewing) return false;
    previewing = false;
    preview.classList.remove('open');
    section.classList.remove('is-previewing');
    html.classList.remove('wc-locked');
    stack.inert = false;
    if (active >= 0) slides.forEach((s, k) => { s.slide.inert = k !== active; });
    clearTimeout(frameTimer);
    setTimeout(() => { if (!previewing) frame.src = 'about:blank'; }, 800);
    if (trigger) trigger.focus({ preventScroll: true });
    return true;
  }
  back.addEventListener('click', closePreview);
  next.addEventListener('click', () => {
    closePreview();
    release();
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

  // the length of one step is a share of the stage's own height (100svh, which does not change when a phone's toolbar slides away)
  function measure() { stepPx = pin.offsetHeight * 0.85; }
  function setMode() {
    const was = slider;
    slider = phoneMQ.matches;
    section.classList.toggle('wc-slider', slider);
    if (was !== slider) { closePreview(); clearPaint(); active = -1; }
    const want = wantsNative();
    if (was === slider && want === native && section.classList.contains('wc-native') === native) return;
    native = want; engaged = false; inside = false; prevOffset = -1; tween = null; acc = 0; tDone = true;
    section.classList.toggle('wc-native', native);
    measure();
    if (native) { pos = -1; update(); } else jump(clamp(Math.round(pos), 0, N - 1));
    marks(cur);
    layout();
    update();
  }
  [nativeMQ, phoneMQ].forEach((q) => q.addEventListener && q.addEventListener('change', setMode));

  /* ---------- start ---------- */
  if (calm.matches && !slider) {
    section.classList.add('calm');
    slides.forEach((s, k) => { s.slide.classList.add('is-in'); ensure(k); });
  } else {
    section.classList.toggle('wc-native', native);
    section.classList.toggle('wc-slider', slider);
    measure();
    setActive(0);
    render();
    scrollers.push(update);
    addEventListener('resize', () => { slides.forEach(fitMini); layout(); update(); });
    layout();
    document.fonts?.ready.then(layout);
    if ('ResizeObserver' in window) { const words = new ResizeObserver(layout); slides.forEach((s) => words.observe(s.slide.querySelector('.wc-info'))); }
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      if (!shown()) return;
      const before = stepPx; measure();
      if (before === stepPx) return;
      // the window really changed (turned sideways, resized): keep the same progress through the chapters instead of the same pixel offset
      if (native && before && lastT > 0 && lastT < N) moveTo(lastT * stepPx);
      update();
    }).observe(pin);
    update();
    requestScroll();
  }
})();
