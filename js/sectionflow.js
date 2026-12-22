/* SECTION FLOW: scroll-bound hand-overs between neighbouring sections.
     1  TRACE THE JOURNEY      Behind the Canvas  <->  Where I've Been
     2  ASSEMBLE THE BRIEF     Where I've Been    <->  Build Your Brief
     3  OPEN THE INVITATION    Build Your Brief   <->  Let's Make Something.
     4  UNFOLD INTO THE COLLECTION   A Few Feed Faves  <->  Story Time!        (page order: feed first, stories after)
     5  SHIFT THE FRAME              Story Time!       <->  Web Chapters
     6  MAKE THE MARK                Web Chapters  ->  torn running text  ->  Behind the Canvas
   Every state is a pure function of the scroll position, so nothing plays once and nothing is timed: scrolling back retraces the same
   values, a reload or an anchor jump lands in the right state, and a change of direction half way simply reverses.
   Only outer wrappers are touched, and only with transform, opacity and (for the two "reveal along a row" cases) clip-path. No layout box,
   section height or scroll range changes. The settled state is "no inline style at all", so nothing is left behind.
   Each property has one owner, and that owner is this file:
     #posters                                                          (none: js/swipe.js owns everything inside it)
     #mags head, tabs, .book-stage                                    arriving state from the feed, leaving state towards Web Chapters (multiplied)
     #chapters .wc-stack, .wc-head                                    arriving state only (the depth rail inside is untouched)
     #behind-canvas .meet-stage                                               arriving state (Make the Mark) and leaving state (Trace the Journey)
     #behind-canvas .about                                                    leaving state only; its parts (title, note, body, id, links) arrive one by one
     #journey title, intro, hint, #slidebar                           arriving state only
     #journey cards                                                   the one timed piece: revealed top-down like a ticket, each time they come back into view
     #services head parts, #offer, #matrixWrap, #serviceMenu, #slip      arriving state only (nothing of the brief itself ever leaves)
     #services .brief-note                                            arriving state, then a leaving state (the two are multiplied)
     #contact title words, note, board parts, #send                  arriving state only
   A wrapper that holds a focused text field (or the call to action while it is pressed) is never moved: it keeps its place until the field
   loses focus, then eases once to where the scroll position says it belongs. */
(() => {
  const B = window.Blancanvas;
  if (!B) return;
  const { calm, clamp } = B;
  const q = (s, r = document) => r.querySelector(s);
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const blan = q('#behind-canvas'), journey = q('#journey'), pricing = q('#services'), contact = q('#contact');
  const posters = q('#posters'), mags = q('#mags'), chapters = q('#chapters');
  if (!blan || !journey || !pricing || !contact || !posters || !mags || !chapters) return;

  const small = window.BLAN.compact;
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);          // smootherstep: no kink where the motion meets the settled state
  const win = (p, from, to) => ease(clamp((p - from) / (to - from), 0, 1));
  const ac = new AbortController();
  const on = (t, ev, fn, o) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });

  /* ---------- the headline of the last section is split into its words (typography and line structure stay as they are) ---------- */
  const title = q('.contact-title', contact);
  const atoms = [];
  if (title) {
    [...title.childNodes].forEach((n) => {                         // text becomes word + space pieces, so every word can wrap exactly as before
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((s) => { if (s) frag.append(document.createTextNode(s)); });
      n.replaceWith(frag);
    });
    [...title.childNodes].forEach((n) => {
      const word = n.nodeType === 3 && n.textContent.trim(), tag = n.nodeType === 1;
      if (!word && !tag) return;
      const w = document.createElement('span'), i = document.createElement('span');
      w.className = 'cf-w' + (tag && n.tagName === 'EM' ? ' cf-em' : ''); i.className = 'cf-i';
      n.replaceWith(w); i.append(n); w.append(i);
      atoms.push({ i, from: 0, to: 0.27, last: '' });
    });
  }

  /* ---------- the moving parts ----------
     in:  [progress, from, to]   the window of that progress in which the element arrives (0 hidden/offset ... 1 settled)
     y, x, op                    where it starts: vertical and horizontal distance, opacity
     clip                        also reveal it along its row, left to right
     rz                          the tilt it starts with, in degrees
     out: progress               1 while settled ... 0 when gone;  oy, oop: where it ends up (a lag, a dim)
     guard                       never move it while a text field inside it has focus */
  const items = [];
  const add = (el, o) => { if (!el) return; if (o.origin) el.style.transformOrigin = o.origin; items.push({ el, o, last: '', frozen: false, timer: 0 }); };

  // 4 · A Few Feed Faves is not handled here: js/swipe.js drives its own pinned stage, its entrance and its exit (the sheets gather into a pile)
  // 4 and 5 · Story Time!: it settles in from just above its place and a little smaller; towards Web Chapters it slides sideways instead
  add(q('#mags .world-head'), { in: ['magsIn', 0, 0.5], y: -16, op: 0.35, out: 'magsOut', ox: -26, oop: 0.7, keepX: true });
  add(q('#bookTabs'), { in: ['magsIn', 0.08, 0.55], y: -18, op: 0.4, out: 'magsOut', ox: -34, oop: 0.65, keepX: true });
  add(q('#mags .book-stage'), { in: ['magsIn', 0.05, 0.8], y: -34, sc: 0.965, op: 0.7, origin: '50% 0', out: 'magsOut', ox: -56, oop: 0.6, keepX: true });
  // 5 · Web Chapters comes forward out of depth (uniform scale only, so every frame keeps its proportions)
  add(q('#chapters .wc-stack'), { in: ['chIn', 0, 0.8], sc: 0.955, op: 0.55, origin: '50% 45%' });
  add(q('#chapters .wc-head'), { in: ['chIn', 0.25, 0.85], x: -26, op: 0, keepX: true });
  // 6 · Behind the Canvas is completed in reading order: the portrait steps in from its side, the headline is unmasked along its line, the rest is drawn in below it
  add(q('.about-title', blan), { in: ['blanIn', 0.10, 0.40], x: -18, clip: true, keepX: true });
  add(q('.about-note', blan), { in: ['blanIn', 0.22, 0.50], y: 10, clip: 'down' });
  add(q('.about-body', blan), { in: ['blanIn', 0.30, 0.58], y: 10, clip: 'down' });
  add(q('.about-id', blan), { in: ['blanIn', 0.40, 0.66], clip: true });
  add(q('.cv-links', blan), { in: ['blanIn', 0.50, 0.78], y: 10, op: 0 });
  // 1 · Behind the Canvas steps back: the stage sinks away (smaller, lagging, dimmed) while its text drifts at its own speed, which gives the hand-over depth
  add(q('.meet-stage', blan), { in: ['blanIn', 0.02, 0.55], x: -28, op: 0.55, keepX: true, out: 'blan', oy: 70, osc: 0.92, oop: 0.3, origin: '50% 100%' });
  add(q('.about', blan), { out: 'blan', oy: 40, oop: 0.35 });
  // 1 · Where I've Been arrives: the title rises out of a mask, its support follows, the cards are dealt separately (below)
  add(q('.journey-title', journey), { in: ['journey', 0.04, 0.40], y: 70, rz: 3, op: 0, clip: 'down' });
  add(q('.journey-intro', journey), { in: ['journey', 0.16, 0.48], y: 34, op: 0 });
  add(q('.journey-meta', journey), { in: ['journey', 0.24, 0.56], y: 24, op: 0 });
  add(q('#slidebar', journey), { in: ['journey', 0.62, 0.98], y: 0, op: 1, clip: true });
  // 2 · Build Your Brief: heading, then the main surface, then the pieces aligned round it
  add(q('.price-head .display', pricing), { in: ['pricing', 0.02, 0.30], y: 30, op: 0 });
  add(q('#briefIntro', pricing), { in: ['pricing', 0.10, 0.38], y: 22, op: 0 });
  add(q('.price-peek', pricing), { in: ['pricing', 0.12, 0.42], y: 24, op: 0 });
  add(q('#offer', pricing), { in: ['pricing', 0.22, 0.62], y: 44, op: 0, guard: true });
  add(q('#matrixWrap', pricing), { in: ['pricing', 0.22, 0.62], y: 44, op: 0, guard: true });
  add(q('#serviceMenu', pricing), { in: ['pricing', 0.38, 0.74], y: 14, x: -22, op: 0, guard: true });
  add(q('#serviceDrop', pricing), { in: ['pricing', 0.30, 0.66], y: 14, op: 0, guard: true });
  add(q('#slip', pricing), { in: ['pricing', 0.42, 0.80], y: 14, x: 22, op: 0, guard: true });
  // 2 and 3 · the closing line arrives with the brief, and is the only part of it that lets go on the way to the invitation
  add(q('.brief-note', pricing), { in: ['pricing', 0.62, 0.92], y: 10, op: 0, out: 'lead', oy: -8, oop: 0.35 });
  // 3 · Let's Make Something.: headline words, then the supporting line, then the board, then the call to action settles
  add(q('.contact-note', contact), { in: ['contact', 0.30, 0.58], y: 14, op: 0 });
  add(q('.isle', contact), { in: ['contact', 0.34, 0.62], y: 12, op: 0 });
  ['.route', '.ticket', '#speed'].forEach((s, n) => add(q(s, contact), { in: ['contact', 0.34 + n * 0.04, 0.64 + n * 0.04], y: 14, op: 0 }));
  add(q('#send', contact), { in: ['contact', 0.56, 0.90], y: 16, op: 1, guard: true, press: true });

  /* ---------- the experience cards: a ticket coming out of a machine ----------
     Played in time, once each time the row comes into view: it is ready again only after the row has left the screen completely (up or down), so small
     scrolls around the cards never restart it. Each card that is on screen is
     revealed from the top down (a clip on its front face), sliding down about 20 px into place; the date shows first, then the character and the role,
     and a thin line of light rides the edge of the reveal and is gone when the card is open. The cards go one after the other from left to right.
     The animation lives on the front face and the card itself, so the flip (transform on .job-inner) and the dragging are untouched. */
  const track = q('#jobs', journey), deck = track ? all('.job', track) : [];
  const REVEAL = 560, GAP = 90, RISE = 20;
  let armed = true, shows = [];
  const hide = (on) => deck.forEach((c) => { c.style.opacity = on ? '0' : ''; });
  const drop = () => { shows.forEach((a) => a.cancel()); shows = []; };
  function reveal() {
    armed = false;
    const view = { l: 0, r: innerWidth, t: 0, b: innerHeight };
    const seen = (c) => { const r = c.getBoundingClientRect(); return r.right > view.l && r.left < view.r && r.bottom > view.t && r.top < view.b; };
    const ease = 'cubic-bezier(.22, .8, .24, 1)';
    let n = 0;
    deck.slice().sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left).forEach((card) => {
      const turned = card.classList.contains('flipped'), face = q(turned ? '.job-back' : '.job-front', card);   // a card left turned over reveals its back
      card.style.opacity = '';
      if (!face || !seen(card)) return;                              // a card off to the side just stays as it is
      const delay = n++ * GAP, h = face.offsetHeight;
      const go = (node, frames, opts) => { const an = node.animate(frames, { fill: 'backwards', easing: ease, ...opts }); shows.push(an); return an; };
      go(card, [{ translate: `0 -${RISE}px` }, { translate: '0 0' }], { duration: REVEAL, delay });
      go(face, [{ clipPath: 'inset(0 0 100% 0 round 28px)' }, { clipPath: 'inset(0 0 0% 0 round 28px)' }], { duration: REVEAL, delay });
      // the date first, then the character and the role
      const date = !turned && q('.job-front > .job-when', card), fig = !turned && q('.job-figure', card), info = !turned && q('.job-info', card);
      if (date) go(date, [{ opacity: 0 }, { opacity: 1 }], { duration: REVEAL * 0.3, delay, easing: 'ease-out' });
      [fig, info].forEach((node) => node && go(node, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: REVEAL * 0.5, delay: delay + REVEAL * 0.3, easing: 'ease-out' }));
      // the line of light on the edge of the reveal
      const line = document.createElement('span');
      line.className = 'job-scan'; line.setAttribute('aria-hidden', 'true');
      face.append(line);
      const sweep = go(line, [
        { translate: '0 -3px', opacity: 1 },
        { translate: `0 ${h - 3}px`, opacity: 1, offset: 0.92 },
        { translate: `0 ${h - 3}px`, opacity: 0 },
      ], { duration: REVEAL, delay, easing: 'linear' });
      sweep.finished.then(() => line.remove(), () => line.remove());
    });
  }
  if (track && deck.length && 'IntersectionObserver' in window && track.animate) {
    const showUp = new IntersectionObserver(([e]) => {
      if (calm.matches) return;
      if (!e.isIntersecting) { drop(); hide(true); armed = true; }               // gone from the screen: ready for the next time
      else if (armed && e.intersectionRatio >= 0.2) reveal();
    }, { threshold: [0, 0.2] });
    if (!calm.matches) hide(true);                                               // waiting, unseen, until the row shows
    showUp.observe(track);
    ac.signal.addEventListener('abort', () => { showUp.disconnect(); drop(); hide(false); });
  }
  calm.addEventListener?.('change', () => { if (calm.matches) { armed = false; drop(); hide(false); } }, { signal: ac.signal });

  const typing = (n) => !!n && !!n.matches && n.matches('input, textarea, select, [contenteditable]');
  let pressed = false;

  /* Which word of the headline waits for which: in reading order, a little later for each new line (read from layout, motion switched off). */
  function sequence() {
    if (!atoms.length) return;
    const prev = atoms.map((a) => a.i.style.transform);
    atoms.forEach((a) => { a.i.style.transform = ''; });
    const tops = [];
    atoms.forEach((a, n) => {
      const t = Math.round(a.i.parentNode.offsetTop);
      let k = tops.findIndex((x) => Math.abs(x - t) < 6);
      if (k < 0) { tops.push(t); k = tops.length - 1; }
      a.from = n * 0.075 + k * 0.05; a.to = a.from + 0.27;
      a.i.style.transform = prev[n];
    });
    schedule();
  }

  function paint(it, a, l, k) {
    const { el, o } = it, ta = 1 - a, tl = 1 - l, mob = small.matches;
    let tf = '', op = '', cp = '';
    if (ta > 0.0005 || tl > 0.0005) {
      const kx = o.keepX ? (mob ? 0.5 : 1) : (mob ? 0 : 1);
      const x = ((o.x || 0) * ta + (o.ox || 0) * tl) * kx, y = ((o.y || 0) * ta + (o.oy || 0) * tl) * k;
      tf = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const rz = (o.rz || 0) * ta * k;
      if (Math.abs(rz) > 0.02) tf += ` rotate(${rz.toFixed(2)}deg)`;
      const sc = (1 - (1 - (o.sc || 1)) * ta * k) * (1 - (1 - (o.osc || 1)) * tl * k);
      if (Math.abs(sc - 1) > 0.0002) tf += ` scale(${sc.toFixed(4)})`;
      const oa = o.op === undefined ? 1 : o.op + (1 - o.op) * a, ol = o.oop === undefined ? 1 : o.oop + (1 - o.oop) * l;
      if (oa * ol < 0.9995) op = (oa * ol).toFixed(3);
      if (o.clip && ta > 0.0005) cp = o.clip === 'down' ? `inset(-28px -28px ${(ta * 100).toFixed(2)}% -28px)` : `inset(-28px ${(ta * 100).toFixed(2)}% -28px -28px)`;
    }
    const sig = tf + '|' + op + '|' + cp;
    if (sig === it.last) return;
    it.last = sig;
    el.style.transform = tf; el.style.opacity = op; el.style.clipPath = cp;
  }

  let queued = 0, poll = 0;
  function update() {
    queued = 0;
    if (calm.matches) {                                            // reduced motion: the settled layout, with no inline state anywhere
      items.forEach((it) => { it.last = ''; const s = it.el.style; s.transform = ''; s.opacity = ''; s.clipPath = ''; s.transition = ''; });
      atoms.forEach((a) => { a.last = ''; a.i.style.transform = ''; });
      return;
    }
    const vh = innerHeight, k = small.matches ? 0.5 : 1;
    const top = (s) => s.getBoundingClientRect().top;               // sections are never transformed, so this is pure layout
    const jt = top(journey), pt = top(pricing), ct = top(contact), st = top(posters), mt = top(mags), wt = top(chapters), bt = top(blan);
    const P = {
      blan: 1 - clamp((vh - jt) / vh, 0, 1),                         // 1 while Where I've Been is still below the fold, 0 once it has taken the page
      journey: clamp((vh * 0.97 - jt) / (vh * 0.9), 0, 1),
      pricing: clamp((vh * 0.97 - pt) / (vh * 0.9), 0, 1),
      lead: 1 - clamp((vh * 0.8 - ct) / (vh * 0.6), 0, 1),
      contact: clamp((vh * 0.97 - ct) / (vh * 0.9), 0, 1),
      pHead: clamp((st + vh * 0.30) / (vh * 0.28), 0, 1),            // the feed's heading, as the section's top edge passes the window's top
      postersOut: clamp((mt - vh * 0.08) / (vh * 0.84), 0, 1),       // 1 until Story Time! rises, 0 once it has taken the page
      magsIn: clamp((vh * 0.97 - mt) / (vh * 0.9), 0, 1),
      magsOut: 1 - clamp((vh * 0.97 - wt) / (vh * 0.9), 0, 1),
      chIn: clamp((vh * 0.97 - wt) / (vh * 0.9), 0, 1),
      blanIn: clamp((vh * 0.97 - bt) / (vh * 0.9), 0, 1),
    };
    const held = document.activeElement;
    let hold = false;
    items.forEach((it) => {
      const { el, o } = it;
      if ((o.press && pressed) || (o.guard && typing(held) && el.contains(held))) { it.frozen = hold = true; return; }
      if (it.frozen) {                                               // released: ease once to where the scroll says, then hand back
        it.frozen = false;
        el.style.transition = 'transform .4s cubic-bezier(.2,.7,.2,1), opacity .4s linear';
        clearTimeout(it.timer); it.timer = setTimeout(() => { el.style.transition = ''; }, 460);
      }
      const a = o.in ? win(P[o.in[0]], o.in[1], o.in[2]) : 1;
      const l = o.out ? ease(P[o.out]) : 1;
      paint(it, a, l, k);
    });
    clearTimeout(poll);
    if (hold) poll = setTimeout(schedule, 200);                     // while something is held, look again now and then: the focus may leave without a scroll
    atoms.forEach((a) => {
      const t = 1 - win(P.contact, a.from, a.to);
      const tf = t > 0.0005 ? `translate3d(0, ${(t * 120).toFixed(2)}%, 0)` : '';
      if (tf !== a.last) { a.last = tf; a.i.style.transform = tf; }
    });
  }
  function schedule() { if (!queued) queued = requestAnimationFrame(update); }

  on(window, 'scroll', schedule, { passive: true });
  on(window, 'resize', sequence);
  on(window, 'load', sequence);
  on(document, 'focusout', () => setTimeout(schedule, 0));
  on(contact, 'pointerdown', () => { pressed = true; });
  on(window, 'pointerup', () => { pressed = false; schedule(); });
  on(window, 'pointercancel', () => { pressed = false; schedule(); });
  small.addEventListener?.('change', sequence, { signal: ac.signal });
  calm.addEventListener?.('change', schedule, { signal: ac.signal });
  let ro = null;
  if ('ResizeObserver' in window) { ro = new ResizeObserver(sequence); [journey, pricing, contact, posters, mags, chapters, blan].forEach((e) => ro.observe(e)); }
  document.fonts?.ready.then(sequence);
  on(window, 'pageshow', schedule);                                // back from the back/forward cache: read the position again
  on(window, 'pagehide', (e) => { if (e.persisted) return; cancelAnimationFrame(queued); clearTimeout(poll); ro?.disconnect(); dealer?.disconnect(); items.forEach((it) => clearTimeout(it.timer)); ac.abort(); });
  sequence();
})();
