/* Shared helpers, navigation, the corner guide, project files, confetti, sound. */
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
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- sound: tiny synth blips, off until asked ---------- */
  let audio, soundOn = false;
  function blip(freq = 440, dur = 0.09, type = 'triangle', slide = 1.6) {
    if (!soundOn) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + dur);
  }
  $('#soundBtn').addEventListener('click', (e) => {
    soundOn = !soundOn;
    e.currentTarget.setAttribute('aria-pressed', soundOn);
    e.currentTarget.textContent = `Sound: ${soundOn ? 'on' : 'off'}`;
    blip(520, 0.14);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('button') && e.target.closest('button').id !== 'soundBtn') blip(300 + Math.random() * 240);
  });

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
  function blinkLoop() {
    $$('.m-blink').forEach((n) => n.classList.add('shut'));
    setTimeout(() => {
      $$('.m-blink').forEach((n) => n.classList.remove('shut'));
      setTimeout(blinkLoop, 1800 + Math.random() * 3200);
    }, 130);
  }
  setTimeout(blinkLoop, 1500);

  /* ---------- navigation: burger menu, section navigator, quick links ---------- */
  const scenes = $$('main > section');
  const menu = $('#menu'), menuList = $('#menuList'), menuImg = $('#menuImg'), menuNote = $('#menuNote');
  const pad = (n) => String(n).padStart(2, '0');
  const menuLinks = scenes.map((s, i) => {
    const { name, swatch } = s.dataset;
    const [img, note] = BLAN.menu[s.id];
    const a = el('a', { href: `#${s.id}` }, el('small', { text: pad(i + 1) }), el('span', { text: name }));
    const show = () => {
      menuImg.src = img;
      menuNote.textContent = note;
      menuImg.classList.remove('swap'); void menuImg.offsetWidth; menuImg.classList.add('swap');
      // The whole menu takes the colour of the place under the pointer.
      const dark = ['pricing', 'journey', 'blan', 'creatures', 'designdeck'].includes(s.id);
      menu.style.setProperty('--bg', swatch);
      menu.style.setProperty('--fg', dark ? 'var(--paper)' : 'var(--ink)');
    };
    a.addEventListener('pointerenter', show);
    a.addEventListener('focus', show);
    a.addEventListener('click', () => menu.close());
    const li = el('li', {}, a);
    li.style.setProperty('--i', i);
    menuList.append(li);
    $('#footMap').append(el('li', {}, el('a', { href: `#${s.id}` },
      el('b', { class: 'stop-num', text: pad(i + 1), 'aria-hidden': 'true' }), el('span', { class: 'stop-name', text: name }))));
    return { a, show };
  });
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

  let at = 0;
  function openMenu() {
    menuLinks.forEach((l, i) => l.a.toggleAttribute('aria-current', i === at));
    menu.showModal();
    menuLinks[at].a.focus({ preventScroll: true });
    menuLinks[at].show();
  }
  $('#menuBtn').addEventListener('click', openMenu);
  $('#dockNow').addEventListener('click', openMenu);
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  const dock = $('#dock'), prevBtn = $('#dockPrev'), nextBtn = $('#dockNext');
  const quick = $$('.quick a');
  const smooth = () => (calm.matches ? 'auto' : 'smooth');
  const go = (i) => scenes[clamp(i, 0, scenes.length - 1)].scrollIntoView({ behavior: smooth() });
  // "Previous" first returns to the top of the current section, then steps back.
  prevBtn.addEventListener('click', () => go(scenes[at].getBoundingClientRect().top < -80 ? at : at - 1));
  nextBtn.addEventListener('click', () => go(at + 1));
  $('#dockTop').addEventListener('click', () => scrollTo({ top: 0, behavior: smooth() }));
  function markPlace(i) {
    at = i;
    $('#dockNum').textContent = `${pad(i + 1)}/${scenes.length}`;
    $('#dockName').textContent = scenes[i].dataset.name;
    $('#dockNow').setAttribute('aria-label', `${scenes[i].dataset.name}, section ${i + 1} of ${scenes.length}. Open the menu`);
    nextBtn.disabled = i === scenes.length - 1;
    dock.classList.toggle('at-home', i === 0);
    // Each quick link covers every section up to the next one.
    let active = -1;
    quick.forEach((a, k) => { if (i >= scenes.findIndex((s) => `#${s.id}` === a.hash)) active = k; });
    // The two pages about the designer sit among the work sections, so no link lights up there.
    if (['blan', 'journey'].includes(scenes[i].id)) active = -1;
    quick.forEach((a, k) => a.toggleAttribute('aria-current', k === active));
  }
  markPlace(0);

  /* ---------- the corner guide ---------- */
  const buddy = $('#buddy'), bubble = $('#buddyBubble'), bImg = $('#buddyImg');
  let current = 'canvas', quiet, clicks = 0, lineAt = 0;
  function setHead(name) {
    const h = BLAN.heads[name];
    bImg.src = `assets/mascot/${name}.webp`;
    bImg.style.width = `${(h.w / h.s) * 100}%`;
    bImg.style.left = `${(-h.x / h.s) * 100}%`;
  }
  function say(text, ms = innerWidth < 760 ? 2600 : 3800) {
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(quiet);
    quiet = setTimeout(() => bubble.classList.remove('show'), ms);
  }
  function enter(id) {
    if (id === current) return;
    current = id;
    markPlace(scenes.findIndex((n) => n.id === id));
    const g = BLAN.guide[id];
    buddy.hidden = !g;
    if (buddy.hidden) return;
    lineAt = 0;
    setHead(g.img);
    say(g.lines[0]);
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
    lineAt = (lineAt + 1) % g.lines.length;
    setHead(g.img); say(g.lines[lineAt]);
  });

  /* ---------- scroll bookkeeping ---------- */
  const scrollers = [];
  let queued = false;
  function onScroll() {
    queued = false;
    const mid = innerHeight * 0.5;
    const s = scenes.find((n) => { const r = n.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (s) enter(s.id);
    // The guide and the navigator step aside when the footer arrives.
    const atEnd = $('.footer').getBoundingClientRect().top < innerHeight - 90;
    buddy.classList.toggle('away', atEnd);
    dock.classList.toggle('away', atEnd);
    prevBtn.disabled = scrollY < 10;
    const span = document.documentElement.scrollHeight - innerHeight;
    $('#dockRing').style.strokeDashoffset = 100 - (span > 0 ? (scrollY / span) * 100 : 0);
    // The top bar takes the colour of whatever is underneath, so it stays readable.
    const under = scenes.find((n) => { const r = n.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
    document.body.classList.toggle('on-dark', !!under && ['pricing', 'journey', 'blan', 'creatures', 'designdeck'].includes(under.id));
    scrollers.forEach((f) => f());
  }
  const requestScroll = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', requestScroll, { passive: true });
  addEventListener('resize', requestScroll);
  addEventListener('load', requestScroll);

  /* ---------- project file ---------- */
  const file = $('#file');
  let openAt = null;
  function openFile(worldId, i) {
    const w = BLAN.worlds[worldId];
    const n = w.projects.length;
    i = (i + n) % n;
    openAt = [worldId, i];
    const p = w.projects[i];
    file.style.setProperty('--world', w.color);
    const img = $('#fileImg'); img.src = p.img; img.alt = p.alt;
    $('#fileKind').textContent = `${w.kind} · ${i + 1} of ${n}`;
    $('#fileTitle').textContent = p.title;
    $('#fileMood').textContent = p.mood;
    $('#fileStory').replaceChildren(...[['The spark', p.spark], ['The mess', p.mess], ['The magic', p.magic]]
      .flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
    if (!file.open) file.showModal();
    file.scrollTop = 0;
  }
  $('#filePrev').addEventListener('click', () => openFile(openAt[0], openAt[1] - 1));
  $('#fileNext').addEventListener('click', () => openFile(openAt[0], openAt[1] + 1));
  file.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') openFile(openAt[0], openAt[1] - 1);
    if (e.key === 'ArrowRight') openFile(openAt[0], openAt[1] + 1);
  });

  /* ---------- secret word ---------- */
  let typed = '';
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, textarea') || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed !== 'blan' || calm.matches) return;
    for (let i = 0; i < 28; i++) {
      const s = el('img', { class: 'rain', src: `assets/stickers/s${1 + (i % 9)}.webp`, alt: '' });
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

  window.Blancanvas = { $, $$, el, calm, pick, clamp, blip, confetti, openFile, say, scrollers, requestScroll };
  requestScroll();
  // the loop is drawn the first time the footer's line scrolls into view
  const footLine = document.querySelector('.foot-mark');
  if (footLine) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { footLine.classList.add('drawn'); io.disconnect(); } }, { threshold: 0.6 }).observe(footLine);
})();
