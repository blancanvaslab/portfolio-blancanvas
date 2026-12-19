/* Shared helpers, navigation, the corner guide, project files, confetti. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k in n && k !== 'list') n[k] = v;
      else n.setAttribute(k, v);
    }
    n.append(...kids);
    return n;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* "compact" = the phone experience, on phones and tablets (any orientation, with or without a trackpad). Keep it identical to the
     media query in the CSS files and in js/loader.js. A computer with a mouse stays on the desktop layout unless its window is phone-narrow. */
  window.BLAN.compact = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1500px)');
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- sound: there is none any more. `blip` stays as a quiet no-op so every interaction keeps calling it harmlessly ---------- */
  const blip = () => {};

  /* ---------- confetti: paint flecks ---------- */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  const COLORS = ['#2845f0', '#ff4b2b', '#ffc414', '#ff77b7', '#17a862', '#8fb8f2'];
  let bits = [], running = false;
  function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 90) {
    if (calm.matches) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * d; cv.height = innerHeight * d;
    cx.setTransform(d, 0, 0, d, 0, 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 10;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 4 + Math.random() * 9,
        c: pick(COLORS), life: 70 + Math.random() * 50, spin: Math.random() * 6, round: Math.random() > 0.5 });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter((b) => b.life-- > 0 && b.y < innerHeight + 40);
    for (const b of bits) {
      b.vy += 0.28; b.vx *= 0.98; b.x += b.vx; b.y += b.vy; b.spin += 0.2;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.spin);
      cx.globalAlpha = Math.min(1, b.life / 30); cx.fillStyle = b.c;
      if (b.round) { cx.beginPath(); cx.arc(0, 0, b.r / 2, 0, 7); cx.fill(); }
      else cx.fillRect(-b.r / 2, -b.r / 5, b.r * 1.4, b.r / 2.2);
      cx.restore();
    }
    if (bits.length) requestAnimationFrame(tick); else running = false;
  }

  /* ---------- blinking: every pose that has a blink layer ---------- */
  // Only while a blink layer is on screen and the tab is in front; it picks up again by itself when either changes.
  const eyes = new Set();
  let blinking = false;
  function blinkLoop() {
    blinking = false;
    if (document.hidden || !eyes.size) return;
    blinking = true;
    eyes.forEach((n) => n.classList.add('shut'));
    setTimeout(() => {
      $$('.m-blink').forEach((n) => n.classList.remove('shut'));
      setTimeout(blinkLoop, 1800 + Math.random() * 3200);
    }, 130);
  }
  let waking = false;
  const wake = () => {
    if (blinking || waking) return;
    waking = true;
    setTimeout(() => { waking = false; blinkLoop(); }, 1500);
  };
  const watcher = new IntersectionObserver((list) => {
    list.forEach((e) => { if (e.isIntersecting) eyes.add(e.target); else eyes.delete(e.target); });
    wake();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  // the blink picture must be decoded before the first blink, or the eyes would flash empty
  Promise.all($$('.m-blink').map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())))
    .then(() => $$('.m-blink').forEach((n) => watcher.observe(n)));

  /* ---------- navigation: burger menu, section navigator, quick links ---------- */
  const scenes = $$('main > section');
  const menu = $('#menu'), menuList = $('#menuList');
  const pad = (n) => String(n).padStart(2, '0');
  /* the menu's artboard backdrop: rulers with numbers, guides at the pointer, a selection box on the row you point at */
  const rulerX = $('.mruler-x', menu), rulerY = $('.mruler-y', menu), tag = $('#menuTag'), box = $('#menuSelect'), boxSize = $('#menuSelectSize');
  let openedAt = 0, frameId = 0, pointer = null;
  const numbered = (ruler, length, side) => {
    ruler.querySelectorAll('b').forEach((b) => b.remove());
    for (let v = 100; v < length; v += 100) { const b = el('b', { text: String(v) }); b.style[side] = `${v}px`; ruler.append(b); }
  };
  const measureRulers = () => { numbered(rulerX, rulerX.clientWidth, 'left'); numbered(rulerY, rulerY.clientHeight, 'top'); };
  new ResizeObserver(() => { if (menu.open) measureRulers(); }).observe(menu);
  menu.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = e;
    if (frameId) return;
    frameId = requestAnimationFrame(() => {
      frameId = 0;
      menu.style.setProperty('--gx', `${pointer.clientX}px`);
      menu.style.setProperty('--gy', `${pointer.clientY}px`);
      tag.textContent = `x ${Math.max(0, Math.round(pointer.clientX - 20))} · y ${Math.max(0, Math.round(pointer.clientY - 94))}`;
      menu.classList.add('tracking');
    });
  });
  menu.addEventListener('pointerleave', () => menu.classList.remove('tracking'));
  // Wait for the rows to finish sliding in before drawing the box around one of them.
  function outline(a) {
    if (!a || !a.matches(':hover, :focus-visible')) { box.classList.remove('on'); return; }
    const wait = Math.max(0, 1300 - (performance.now() - openedAt));
    const place = () => {
      if (!menu.open || !a.matches(':hover, :focus-visible')) return;
      // The frame straightens as you point at it, so measure it unrotated around its centre.
      const t = a.querySelector('.frame-tile'), r = t.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // First appearance: drop it straight onto the frame instead of sliding in from the corner.
      if (!box.classList.contains('on')) { box.classList.add('snap'); void box.offsetWidth; }
      Object.assign(box.style, { left: `${cx - w / 2}px`, top: `${cy - h / 2}px`, width: `${w}px`, height: `${h}px` });
      boxSize.textContent = `${w} × ${h}`;
      void box.offsetWidth;
      box.classList.remove('snap');
      box.classList.add('on');
    };
    if (wait) setTimeout(place, wait); else place();
  }
  // one framed thumbnail in the menu: a place on the home page, or one of the catalog pages
  const frame = ({ href, name, swatch, img, note, fit = false, extra = {} }) => {
    const a = el('a', { href, ...extra },
      el('span', { class: 'frame-name' }, el('small'), el('b', { text: name })),
      el('i', { class: fit || img.includes('/mascot/') || img.includes('/folder-') ? 'frame-tile' : 'frame-tile bleed' }, el('img', { src: img, alt: '', loading: 'lazy', draggable: false }), el('em', { text: note })));
    a.style.setProperty('--sw', swatch);
    const show = () => {
      // The menu's accents take the colour of the place under the pointer.
      menu.style.setProperty('--accent', /^#1[0-9a-f]1[0-9a-f]/i.test(swatch) ? '#ffc414' : swatch);
    };
    a.addEventListener('pointerenter', () => { show(); outline(a); });
    a.addEventListener('focus', () => { show(); outline(a); });
    a.addEventListener('pointerleave', () => outline(null));
    a.addEventListener('blur', () => outline(null));
    a.addEventListener('click', (e) => leaveTo(e, a.hash));
    const li = el('li', {}, a);
    menuList.append(li);
    return { a, li, show };
  };
  const menuLinks = scenes.map((s, i) => {
    const { name, swatch } = s.dataset;
    const [img, note] = BLAN.menu[s.id];
    const place = s.id === 'canvas' ? '/' : `#${s.id}`;   // the top of the home page is the address itself, never #canvas
    const f = frame({ href: place, name, swatch, img, note });
    $('#footMap').append(el('li', {}, el('a', { href: place },
      el('b', { class: 'stop-num', text: pad(i + 1), 'aria-hidden': 'true' }), el('span', { class: 'stop-name', text: name }))));
    return f;
  });
  // The four catalog pages (js/catalog.js) sit right after The Design Deck, whose tickets lead to the same places.
  const afterDeck = menuLinks[scenes.findIndex((s) => s.id === 'work')];
  if (BLAN.catalog && afterDeck) {
    let anchor = afterDeck.li;
    Object.values(BLAN.catalog.pages).forEach((page) => {
      const f = frame({ href: page.path || `/work/${page.slug}`, name: page.label, swatch: page.color, img: page.menu[0], note: page.menu[1], fit: true, extra: { 'data-catalog': page.slug } });
      anchor.after(f.li);
      anchor = f.li;
    });
  }
  // numbers and the order of the slide-in follow what is on screen
  [...menuList.children].forEach((li, n) => { li.querySelector('small').textContent = pad(n + 1); li.style.setProperty('--i', n); });
  // The footer ruler marks where the pointer is, or which section has the keyboard.
  const ruler = $('.foot-ruler');
  const mark = (x, y) => {
    ruler.style.setProperty('--mx', `${x}px`);
    ruler.style.setProperty('--my', `${y}px`);
    ruler.classList.add('tracking');
  };
  ruler.addEventListener('pointermove', (e) => {
    const stop = e.target.closest('li');
    if (stop && e.pointerType === 'mouse') mark(Math.min(e.clientX - ruler.getBoundingClientRect().left, ruler.clientWidth - 3), stop.offsetTop);
  });
  ruler.addEventListener('focusin', (e) => { const stop = e.target.closest('li'); if (stop) mark(stop.offsetLeft, stop.offsetTop); });
  ['pointerleave', 'focusout'].forEach((type) => ruler.addEventListener(type, () => ruler.classList.remove('tracking')));

  let at = 0, leaving = 0, markTimer = 0;
  const markLine = $('.menu-mark', menu);
  function closeMenu(then) {
    if (!menu.open) { then?.(); return; }
    if (menu.classList.contains('closing')) return;
    if (calm.matches) { menu.close(); then?.(); return; }
    menu.classList.add('closing');
    clearTimeout(leaving);
    leaving = setTimeout(() => { menu.close(); menu.classList.remove('closing'); then?.(); }, 440);
  }
  // Slide the menu away, then glide to the chosen place (the page behind a modal cannot scroll while it is open).
  function leaveTo(e, hash) {
    const top = e.currentTarget?.getAttribute?.('href') === '/';   // the Home entry: the top of the page, with a clean address
    const target = top ? $('#canvas') : hash && document.querySelector(hash);
    if (!target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { closeMenu(); return; }
    e.preventDefault();
    if (top) { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); } else history.pushState(null, '', hash);
    // Only once the dialog is gone: closing it hands focus back to the button, which would cancel a smooth scroll.
    closeMenu(() => setTimeout(() => target.scrollIntoView({ behavior: smooth() }), 80));
  }
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href="/"]');
    if (!a || a.target === '_blank' || document.documentElement.classList.contains('is-catalog') || location.pathname !== '/') return;
    e.preventDefault();
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    $('#canvas').scrollIntoView({ behavior: smooth() });
  });
  function openMenu() {
    clearTimeout(leaving); menu.classList.remove('closing');
    openedAt = performance.now(); box.classList.remove('on');
    menuLinks.forEach((l, i) => l.a.toggleAttribute('aria-current', i === at));
    menu.showModal();
    // the watermark's loop is drawn again each time the menu opens
    markLine.classList.remove('drawn'); clearTimeout(markTimer); markTimer = setTimeout(() => markLine.classList.add('drawn'), 900);
    measureRulers();
    menuLinks[at].a.focus({ preventScroll: true });
    menuLinks[at].show();
  }
  $('#menuBtn').addEventListener('click', openMenu);
  $('#dockNow').addEventListener('click', openMenu);
  // The menu slides back out before it closes; other pop-ups close at once.
  const closeNow = (d) => (d === menu ? closeMenu() : d.close());
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => closeNow(b.closest('dialog'))));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) closeNow(d); }));
  menu.addEventListener('cancel', (e) => { e.preventDefault(); closeMenu(); });

  const dock = $('#dock'), prevBtn = $('#dockPrev'), nextBtn = $('#dockNext');
  const quick = $$('.quick a');
  const smooth = () => (calm.matches ? 'auto' : 'smooth');
  const go = (i) => scenes[clamp(i, 0, scenes.length - 1)].scrollIntoView({ behavior: smooth() });
  // "Previous" first returns to the top of the current section, then steps back.
  prevBtn.addEventListener('click', () => go(scenes[at].getBoundingClientRect().top < -80 ? at : at - 1));
  nextBtn.addEventListener('click', () => go(at + 1));
  $('#dockTop').addEventListener('click', () => scrollTo({ top: 0, behavior: smooth() }));
  // A little ruler: one tick per page, the one you are on lit up. Click a tick to go there.
  const ticks = scenes.map((s, i) => {
    const b = el('button', { type: 'button', tabindex: '-1', 'data-name': s.dataset.name, text: '' });
    b.addEventListener('click', () => go(i));
    const li = el('li', {}, b);
    $('#dockRuler').append(li);
    return li;
  });
  function markPlace(i) {
    ticks.forEach((t, k) => t.toggleAttribute('data-here', k === i));
    at = i;
    $('#dockNum').textContent = `${pad(i + 1)}/${scenes.length}`;
    $('#dockName').textContent = scenes[i].dataset.name;
    $('#dockNow').setAttribute('aria-label', `${scenes[i].dataset.name}, section ${i + 1} of ${scenes.length}. Open the menu`);
    nextBtn.disabled = i === scenes.length - 1;
    dock.classList.toggle('at-home', i === 0);
    followScroll();
  }

  /* ---------- the quick links: one black capsule slides under the link for the place you are in ----------
     Work covers the first section down to the one before "Behind the Canvas"; Story, Services and Contact each cover only their own
     section. "Where I've Been" belongs to none of them, so no link is lit there. */
  const quickBox = $('.quick');
  const idAt = (id) => scenes.findIndex((s) => s.id === id);
  // which sections light which link: Work (the hero down to Web Chapters), About, Services, Contact (the invitation and the footer)
  const GROUPS = [['canvas', 'work', 'posters', 'mags', 'chapters'], ['behind-canvas', 'journey'], ['services'], ['contact']];
  const pill = el('span', { class: 'quick-pill', 'aria-hidden': 'true' });
  const mirror = el('span', { class: 'quick-mirror' }, ...quick.map((a) => el('span', { text: a.textContent })));
  pill.append(mirror);
  quickBox.prepend(pill);
  quickBox.classList.add('has-pill');
  let lit = -1, sitting = false, navLock = false, lockTimer = 0, lockMax = 0;
  const moveTo = (k, still) => {
    const a = quick[k];
    if (!a || !a.offsetWidth) return;
    const set = () => {
      pill.style.width = `${a.offsetWidth}px`; pill.style.height = `${a.offsetHeight}px`; pill.style.top = `${a.offsetTop}px`; pill.style.translate = `${a.offsetLeft}px 0`;
      mirror.style.translate = `${-a.offsetLeft}px 0`; mirror.style.top = `${-a.offsetTop}px`;
    };
    if (still) { pill.classList.add('no-anim'); mirror.classList.add('no-anim'); set(); void pill.offsetWidth; pill.classList.remove('no-anim'); mirror.classList.remove('no-anim'); } else set();
  };
  function light(k, still) {
    if (k === lit && !still) return;
    const wasHidden = lit < 0;
    lit = k;
    quick.forEach((a, n) => a.toggleAttribute('aria-current', n === k));
    if (k < 0) { pill.classList.add('off'); return; }
    // coming back from "nothing lit": appear in place, then fade in, instead of sliding in from wherever it last was
    moveTo(k, still || wasHidden || !sitting);
    sitting = true;
    pill.classList.remove('off');
  }
  const unlock = () => { navLock = false; clearTimeout(lockTimer); clearTimeout(lockMax); requestScroll(); };
  // Exactly one link is always lit, read from where the page is: the section on the window's middle line, or Contact once the footer reaches it.
  // In a gap between sections the previous link stays lit; nothing here ever switches the capsule off.
  function groupNow() {
    const mid = innerHeight * 0.5;
    const s = scenes.find((n) => { const r = n.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (s) return GROUPS.findIndex((g) => g.includes(s.id));
    const foot = $('.footer');
    if (foot && foot.getBoundingClientRect().top <= mid) return GROUPS.length - 1;
    return -1;
  }
  function followScroll() {
    if (navLock) return;
    const k = groupNow();
    if (k >= 0) light(k); else if (lit < 0) light(0);
  }
  // a click lights its link at once; the sections crossed on the way there do not
  quick.forEach((a, k) => a.addEventListener('click', () => {
    navLock = true; light(k);
    clearTimeout(lockMax); lockMax = setTimeout(unlock, 4500);
    clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 500); // ends early if nothing starts moving
  }));
  // ...and tracking resumes when the page stops, or at once when the visitor takes over
  addEventListener('scroll', () => { if (navLock) { clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 180); } }, { passive: true });
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, (e) => { if (navLock && !(t === 'keydown' && quickBox.contains(e.target) && (e.key === 'Enter' || e.key === ' '))) unlock(); }, { passive: true }));
  const remeasure = () => { if (lit >= 0) moveTo(lit, true); };
  addEventListener('blancanvas:lang', () => requestAnimationFrame(remeasure));
  new ResizeObserver(remeasure).observe(quickBox);
  document.fonts?.ready.then(remeasure);
  markPlace(0);

  /* ---------- the corner guide ---------- */
  const buddy = $('#buddy'), bubble = $('#buddyBubble'), bImg = $('#buddyImg');
  let current = 'canvas', quiet, clicks = 0, lineAt = 0;
  function setHead(name) {
    const h = BLAN.heads[name];
    bImg.src = `https://img.adhityaalba.com/blancanvas/assets-mascot-${name}.webp`;
    bImg.style.width = `${(h.w / h.s) * 100}%`;
    bImg.style.left = `${(-h.x / h.s) * 100}%`;
  }
  function say(text, ms = BLAN.compact.matches ? 2600 : 3800) {
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(quiet);
    quiet = setTimeout(() => bubble.classList.remove('show'), ms);
  }
  const linesOf = (g) => (g.phone && BLAN.compact.matches ? g.phone : g.lines);
  function enter(id) {
    if (id === current) return;
    current = id;
    markPlace(scenes.findIndex((n) => n.id === id));
    const g = BLAN.guide[id];
    buddy.hidden = !g;
    if (buddy.hidden) return;
    lineAt = 0;
    setHead(g.img);
    say(linesOf(g)[0]);
  }
  $('#buddyBtn').addEventListener('click', () => {
    const g = BLAN.guide[current];
    if (!g) return;
    clicks++;
    if (clicks % 5 === 0) {
      buddy.classList.add('dizzy');
      setTimeout(() => buddy.classList.remove('dizzy'), 900);
      setHead('wow'); say('Okay, okay! Now I’m dizzy.');
      confetti(60, innerHeight - 80, 50);
      return;
    }
    lineAt = (lineAt + 1) % linesOf(g).length;
    setHead(g.img); say(linesOf(g)[lineAt]);
  });

  // on a small phone the bubble lies over the career cards: it leaves as soon as one is touched
  $('#jobs')?.addEventListener('pointerdown', () => bubble.classList.remove('show'));
  $('#chapters')?.addEventListener('pointerdown', () => bubble.classList.remove('show'));

  /* ---------- scroll bookkeeping ---------- */
  const scrollers = [];
  let queued = false;
  function onScroll() {
    queued = false;
    const mid = innerHeight * 0.5;
    const s = scenes.find((n) => { const r = n.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (s) enter(s.id);
    followScroll();                      // the lit link is read from the position every time, so it is right after a refresh, an anchor, a resize or the footer
    // The guide and the navigator step aside when the footer arrives.
    const atEnd = $('.footer').getBoundingClientRect().top < innerHeight - 90;
    buddy.classList.toggle('away', atEnd);
    dock.classList.toggle('away', atEnd);
    prevBtn.disabled = scrollY < 10;
    const span = document.documentElement.scrollHeight - innerHeight;
    $('#dockRing').style.strokeDashoffset = 100 - (span > 0 ? (scrollY / span) * 100 : 0);
    // The top bar takes the colour of whatever is underneath, so it stays readable.
    const under = scenes.find((n) => { const r = n.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
    document.body.classList.toggle('on-dark', !!under && ['services', 'journey', 'behind-canvas', 'work', 'mags'].includes(under.id));
    scrollers.forEach((f) => f());
  }
  const requestScroll = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', requestScroll, { passive: true });
  addEventListener('resize', requestScroll);
  addEventListener('load', requestScroll);
  addEventListener('pageshow', requestScroll);

  /* ---------- project file ---------- */
  const file = $('#file');
  let openAt = null;
  function openFile(worldId, i) {
    const w = BLAN.worlds[worldId];
    const n = w.projects.length;
    i = (i + n) % n;
    openAt = [worldId, i];
    const seq = w.ring || null;      // optional: only these projects are in the story's Previous / Next loop
    const place = seq ? seq.indexOf(i) + 1 : i + 1, total = seq ? seq.length : n;
    const p = w.projects[i];
    file.style.setProperty('--world', w.color);
    const img = $('#fileImg'); img.src = p.img; img.alt = p.alt;
    $('#fileKind').textContent = `${w.kind} · ${place} of ${total}`;
    $('#fileTitle').textContent = p.title;
    $('#fileMood').textContent = p.mood;
    $('#fileStory').replaceChildren(...[['The spark', p.spark], ['The mess', p.mess], ['The magic', p.magic]]
      .flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
    if (!file.open) file.showModal();
    file.scrollTop = 0;
  }
  const step = (d) => {
    const seq = BLAN.worlds[openAt[0]].ring;
    if (!seq) return openFile(openAt[0], openAt[1] + d);
    openFile(openAt[0], seq[(seq.indexOf(openAt[1]) + d + seq.length) % seq.length]);
  };
  $('#filePrev').addEventListener('click', () => step(-1));
  $('#fileNext').addEventListener('click', () => step(1));
  file.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  /* ---------- secret word ---------- */
  let typed = '';
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, textarea') || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed !== 'blan' || calm.matches) return;
    for (let i = 0; i < 28; i++) {
      const s = el('img', { class: 'rain', src: `https://img.adhityaalba.com/blancanvas/assets-stickers-s${1 + (i % 9)}.webp`, alt: '' });
      s.style.left = `${Math.random() * 95}vw`;
      s.style.animationDelay = `${Math.random() * 1.2}s`;
      s.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
      s.addEventListener('animationend', () => s.remove());
      document.body.append(s);
    }
    if (!buddy.hidden) say('You said my name! Sticker weather!');
  });

  // Up, up and away: Blan points the way, then the page follows. Touch screens get a longer look at him.
  $('#rewind').addEventListener('click', (e) => {
    const button = e.currentTarget;
    const wait = calm.matches ? 0 : matchMedia('(hover: none)').matches ? 750 : 260;
    button.classList.add('go');
    blip(520, 0.16);
    clearTimeout(button.timer);
    button.timer = setTimeout(() => {
      scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
      button.timer = setTimeout(() => button.classList.remove('go'), 1300);
    }, wait);
  });

  /* A drawn-in line: it plays when `enter` of the element is on screen and resets once it is wholly out of sight, so it plays again on the next visit.
     Two different limits (enter at a share of the element, reset only at zero) keep it steady at the edge of the window. */
  const replay = (node, enter = 0.6, cls = 'drawn') => {
    if (!node || !('IntersectionObserver' in window)) { node?.classList.add(cls); return; }
    new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= enter) node.classList.add(cls);
      else if (!e.isIntersecting) node.classList.remove(cls);
    }, { threshold: [0, enter] }).observe(node);
  };
  window.Blancanvas = { $, $$, el, calm, pick, clamp, blip, confetti, openFile, say, scrollers, requestScroll, replay };
  requestScroll();
  // the loop is drawn each time the footer's line scrolls into view
  replay(document.querySelector('.foot-mark:not(.menu-mark)'), 0.6);

  /* ---------- arrows and turn marks as drawn icons ----------
     The arrow characters come from whichever font a phone happens to have (thin, or even coloured emoji), so they never matched the
     desktop. Wherever a page writes one of them as text, it is swapped for the same simple line icon on every device. */
  const ICONS = {
    '→': ['M4 12h15', 'm13 6 6 6-6 6'], '←': ['M20 12H5', 'm11 6-6 6 6 6'], '↗': ['M7 17 17 7', 'M8 7h9v9'],
    '↻': ['M20 12a8 8 0 1 1-2.6-5.9', 'M20 4v5.2h-5.2'], '↺': ['M4 12a8 8 0 1 0 2.6-5.9', 'M4 4v5.2h5.2']
  };
  const GLYPH = /([→←↗↻↺])/;
  const drawn = (ch) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'gl'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    ICONS[ch].forEach((d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); });
    return s;
  };
  function iconize(root) {
    const found = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (GLYPH.test(n.nodeValue) && !n.parentElement?.closest('script, style, textarea, input, [data-text]')) found.push(n);
    }
    found.forEach((n) => {
      const parts = document.createDocumentFragment();
      n.nodeValue.split(GLYPH).forEach((bit) => { if (ICONS[bit]) parts.append(drawn(bit)); else if (bit) parts.append(bit); });
      n.replaceWith(parts);
    });
  }
  iconize(document.body);
  let pending = 0;
  new MutationObserver(() => {
    if (pending) return;
    pending = requestAnimationFrame(() => { pending = 0; iconize(document.body); });
  }).observe(document.body, { childList: true, subtree: true });
})();
