/* OPEN TABS. Three jobs:
   1. The pinned scroll: while the visitor scrolls through the tall section, numbers are set on it (--er, --zs, --ty) and CSS turns the
      monitor to face them and moves the camera in. It stops on a close-up that still shows the desk. Then the browser opens ("ready").
   2. The browser: a start page of project cards, and a view that shows one project (an iframe, or a scrollable screenshot).
   3. The preview lock: while a project is open the page cannot scroll, so the site inside the monitor gets the wheel and the
      touch. "Back to Projects" and "Exit Section" are the two ways out.
   Projects live in BLAN.screen.projects (js/content.js). */
(() => {
  const { $, el, calm, clamp, scrollers, requestScroll } = window.Blancanvas;
  const section = $('#screen');
  if (!section) return;
  const projects = (window.BLAN && BLAN.screen && BLAN.screen.projects) || [];

  const browser = $('#scrBrowser'), glass = $('#scrGlass'), grid = $('#scrGrid');
  const view = $('#scrView'), frame = $('#scrFrame'), shot = $('#scrShot'), shotImg = $('#scrShotImg'), hintEl = $('#scrHint');
  const address = $('#scrAddress'), load = $('#scrLoad'), openLive = $('#scrOpen'), reload = $('#scrReload');
  const back = $('#scrBack'), navBack = $('#scrNavBack'), exit = $('#scrExit');
  const html = document.documentElement;
  const smooth = () => (calm.matches ? 'auto' : 'smooth');
  const isLocal = (u) => !!u && !/^(https?:)?\/\//i.test(u);
  const hostOf = (p) => p.host || (isLocal(p.url) ? 'blancanvas.id' : (() => { try { return new URL(p.url).host; } catch { return p.url || ''; } })());
  const minis = [];

  /* ---------- the start page ---------- */
  projects.forEach((p, i) => {
    const thumb = el('span', { class: 'scr-thumb' });
    thumb.style.setProperty('--c', p.color || '#ddd');
    if (p.thumb || p.shot) {
      thumb.append(el('img', { src: p.thumb || p.shot, alt: '', loading: 'lazy', draggable: false }));
    } else if (p.mode !== 'shot' && isLocal(p.url)) {
      // a page from this site can be shown, scaled down, as its own picture
      const mini = el('iframe', { class: 'scr-mini', src: p.url, loading: 'lazy', tabindex: -1, title: '' });
      mini.setAttribute('aria-hidden', 'true');
      mini.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      mini.inert = true;
      thumb.append(mini);
      minis.push({ thumb, mini });
    } else {
      thumb.append(el('i', { class: 'scr-initial', text: (p.title || '?').trim().charAt(0) }));
    }
    if (p.sample) thumb.append(el('em', { class: 'scr-tag', text: 'Sample' }));
    const card = el('button', { type: 'button', class: 'scr-card', 'aria-label': `${p.title}. ${p.kind || ''}. Open the website preview` }, thumb,
      el('span', { class: 'scr-meta' }, el('b', { text: p.title }), el('small', { text: [p.kind, p.year].filter(Boolean).join(' · ') }), p.desc ? el('p', { text: p.desc }) : ''));
    card.addEventListener('click', () => openProject(i));
    grid.append(card);
  });
  const fitMinis = () => minis.forEach(({ thumb, mini }) => { const w = thumb.clientWidth; if (w) mini.style.transform = `scale(${w / 1280})`; });
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(fitMinis); minis.forEach(({ thumb }) => ro.observe(thumb)); }
  addEventListener('resize', fitMinis);

  /* ---------- the page view ---------- */
  let current = -1, hintTimer, frameTimer;
  const hint = (text, ms = 3600) => {
    hintEl.textContent = text;
    hintEl.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hintEl.classList.remove('show'), ms);
  };
  const progress = () => { load.classList.remove('go'); void load.offsetWidth; load.classList.add('go'); };
  // While a project is open the page itself cannot scroll. The gutter stays reserved, so nothing shifts sideways.
  const lock = (on) => html.classList.toggle('scr-locked', on);

  function openProject(i) {
    const p = projects[i];
    if (!p) return;
    current = i;
    const shotMode = p.mode === 'shot' || !p.url;
    view.dataset.mode = shotMode ? 'shot' : 'live';
    address.textContent = hostOf(p);
    progress();
    if (p.live || (!isLocal(p.url) && p.url)) { openLive.href = p.live || p.url; openLive.hidden = false; } else openLive.hidden = true;
    reload.disabled = false;
    navBack.disabled = false;
    section.classList.add('is-viewing');
    browser.classList.add('viewing');
    lock(true);
    shot.scrollTop = 0;
    clearTimeout(frameTimer);
    if (shotMode) {
      frame.src = 'about:blank';
      shotImg.src = p.shot || p.thumb || '';
    } else {
      // start loading once the window has begun to slide in
      frameTimer = setTimeout(() => { frame.src = p.url; }, calm.matches ? 0 : 220);
    }
    hint('Scroll the website. The page waits until you go back or exit.');
    // keyboard users land on the way back out
    setTimeout(() => back.focus({ preventScroll: true }), 60);
  }

  function closeProject() {
    if (current < 0) return false;
    current = -1;
    browser.classList.remove('viewing');
    section.classList.remove('is-viewing');
    lock(false);
    navBack.disabled = true;
    reload.disabled = true;
    openLive.hidden = true;
    address.textContent = 'Start page';
    hintEl.classList.remove('show');
    clearTimeout(frameTimer);
    // stop the page once the window has slid away
    setTimeout(() => { if (current < 0) frame.src = 'about:blank'; }, 450);
    return true;
  }

  back.addEventListener('click', () => { closeProject(); const first = grid.querySelector('.scr-card'); if (first) first.focus({ preventScroll: true }); });
  navBack.addEventListener('click', closeProject);
  reload.addEventListener('click', () => {
    const p = projects[current];
    if (!p) return;
    progress();
    shot.scrollTop = 0;
    if (view.dataset.mode === 'live') { const u = p.url; frame.src = 'about:blank'; setTimeout(() => { frame.src = u; }, 60); }
  });
  // Exit Section: let go of the lock, then carry on down the page.
  exit.addEventListener('click', () => {
    closeProject();
    (section.nextElementSibling || section).scrollIntoView({ behavior: smooth(), block: 'start' });
  });
  section.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current >= 0) closeProject(); });
  // a failsafe: a menu jump or a link that carries the visitor away must never leave the page locked
  addEventListener('hashchange', closeProject);
  addEventListener('pagehide', () => lock(false));

  /* ---------- the pinned scroll ---------- */
  const rig = $('.scr-rig'), frame0 = $('.scr-frame'), setEl = $('.scr-set');
  const root = section.style;
  // The monitor shows a page laid out at a fixed "screen size" (vw by vh), shrunk by k to fit the glass. The camera ends on a close-up
  // (zFinal) that still shows the desk, with the monitor placed so the screen and the desk both sit inside the window.
  let zFinal = 1.25, cy = 0, oy = 0, fitW = 0, fitH = 0, lastKey = '';
  function fit() {
    const w = innerWidth, h = innerHeight;
    // on a phone the address bar comes and goes: only refit for a real change of shape
    if (fitW && w === fitW && Math.abs(h - fitH) < 120) return;
    fitW = w; fitH = h;
    const vw = w <= 640 ? 400 : 900;
    const gw = glass.clientWidth, gh = glass.clientHeight;
    if (!gw || !gh) return;
    const k = gw / vw;
    root.setProperty('--vw', vw);
    root.setProperty('--vh', (gh / k).toFixed(2));
    root.setProperty('--k', k.toFixed(5));
    const fw = frame0.offsetWidth, fh = frame0.offsetHeight;
    oy = rig.offsetTop + fh / 2;
    // from the middle of the screen down past the front edge of the desk and a little of its legs, so the section ends on wall and legs, not on the desk top
    const deskOff = setEl.offsetTop - oy + fw * 0.2;
    const top = 84, bottom = clamp(h * 0.075, 46, 76) + 34;
    const targetW = (w <= 640 ? 0.94 : w <= 1000 ? 0.8 : 0.66) * w;
    const fitsTall = (h - top - bottom) / (fh / 2 + deskOff);
    zFinal = clamp(Math.min(targetW / fw, fitsTall), 1.05, 2.2);
    const cyTop = top + (fh * zFinal) / 2, cyBottom = h - bottom - deskOff * zFinal;
    cy = cyTop <= cyBottom ? (cyTop + cyBottom) / 2 : cyTop;
    lastKey = '';
  }
  const ANIM = 1.3; // the camera moves over this many screen heights; the rest of the section is a rest at the end
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let ready = null;
  const setReady = (on) => {
    if (on === ready) return;
    ready = on;
    section.classList.toggle('ready', on);
    browser.inert = !on;
  };
  function update() {
    fit();
    const r = section.getBoundingClientRect();
    // if the visitor has been carried away (menu, dock) while a project was open, release the lock
    if (current >= 0 && (r.bottom < 0 || r.top > innerHeight)) closeProject();
    let a;
    if (calm.matches) { a = 1; section.classList.add('calm'); } else a = clamp((-r.top) / (innerHeight * ANIM), 0, 1);
    // first the monitor turns to face the visitor, then the camera keeps going until the close-up
    const er = ease(clamp(a / 0.55, 0, 1));
    const zp = ease(clamp((a - 0.2) / 0.7, 0, 1));
    const key = `${er.toFixed(4)}|${zp.toFixed(4)}|${zFinal}|${cy}|${oy}`;
    if (key !== lastKey) {
      lastKey = key;
      root.setProperty('--er', er.toFixed(4));
      // an even pace of zoom: the scale grows as a power, so each scroll step feels the same
      root.setProperty('--zs', Math.pow(zFinal, zp).toFixed(4));
      root.setProperty('--ty', `${((cy - oy) * zp).toFixed(2)}px`);
    }
    // a little hysteresis, so it does not flicker at the threshold
    setReady(calm.matches ? true : ready ? a > 0.8 : a > 0.93);
  }
  scrollers.push(update);
  addEventListener('resize', update);
  addEventListener('load', () => { fitW = 0; update(); });
  update();
  requestScroll();
})();
