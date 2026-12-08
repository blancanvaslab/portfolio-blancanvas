/* THE PAGE TRANSITION: one loading screen for every change of page, in either direction. js/catalog.js (the router) is its only caller,
   so a click and the history event it causes can never start two of them.
     B.pageload.run(draw)   covers the screen at once, calls draw() underneath, lifts after 3.25s and then calls what draw() returned
     B.pageload.pending()   true while the screen is up but the new page has not been drawn yet
   A new run() replaces the one on screen and its timers. Nothing is ever waited for: pictures keep loading with their placeholders.
   Styles and the timeline: css/transition.css. */
(() => {
  const B = window.Blancanvas;
  if (!B) return;
  const { el } = B;
  const TOTAL = 3250, PAINT = 40;      // PAINT: the cover is on screen before the page underneath is touched
  const NS = 'http://www.w3.org/2000/svg';
  const SCROLLS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
  let box = null, held = [], timers = [], draw = null, after = null;

  const underline = () => {
    const s = document.createElementNS(NS, 'svg');
    Object.entries({ class: 'pageload-line', viewBox: '8 0 559 40', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' }).forEach(([k, v]) => s.setAttribute(k, v));
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M10 17C120 6 344 5 565 9C446 16 230 18 102 24C87 25 91 28 150 30L139 35');
    s.append(p);
    return s;
  };
  const screen = () => el('div', { class: 'pageload' },
    el('div', { class: 'pageload-mark' },
      el('p', { class: 'pageload-word', 'aria-hidden': 'true' }, ...[...'blancanvas'].map((c, i) => { const s = el('span', { text: c }); s.style.setProperty('--n', String(i)); return s; })),
      underline()),
    el('p', { class: 'sr', role: 'status', text: 'Loading the page' }));

  // the page underneath cannot be scrolled or used meanwhile; everything here is undone by lift()
  const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
  const keys = (e) => { if (SCROLLS.has(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); } };

  function lift() {
    timers.forEach(clearTimeout); timers = [];
    removeEventListener('keydown', keys, true);
    held.forEach((n) => { n.inert = false; }); held = [];
    box?.remove(); box = null;
  }
  function paintPage() {
    const fn = draw;
    draw = null;
    if (fn) after = fn() || null;
  }
  function finish() {
    paintPage();
    const then = after;
    after = null;
    lift();
    then?.();
  }

  function run(next) {
    lift();
    draw = next; after = null;
    // a menu or a preview left open would lie above the cover
    document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.classList.remove('closing'); });
    box = screen();
    ['wheel', 'touchmove'].forEach((t) => box.addEventListener(t, swallow, { passive: false }));
    held = [...document.body.children].filter((n) => !n.inert && n.tagName !== 'SCRIPT' && n.tagName !== 'DIALOG');
    held.forEach((n) => { n.inert = true; });
    document.body.append(box);
    addEventListener('keydown', keys, true);
    timers = [setTimeout(paintPage, PAINT), setTimeout(finish, TOTAL)];
  }
  addEventListener('pageshow', (e) => { if (e.persisted && box) finish(); });

  B.pageload = { run, pending: () => !!draw };
})();
