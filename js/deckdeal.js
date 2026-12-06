/* THE DESIGN DECK: "Deal & Gather". The tickets are dealt onto the desk as the section arrives, and gathered again as you head back toward the hero.
   One continuous, reversible mapping from scroll position to motion, with nothing timed and nothing that plays once:
   - the heading comes up first (a short rise and a soft fade),
   - the tickets start gathered toward the middle of the deck, a little low, a little turned, each at its own depth, and are dealt outward into their normal layout,
   - once settled they stay exactly where the layout puts them (no transform at all) for the rest of the section.
   Scrolling up retraces the same path, from wherever you are, so a change of direction halfway simply reverses it, and a reload with the deck already
   on screen starts in the right state. Only the outer wrappers (.tk-slot, the heading) are transformed, so each ticket's own hover and shuffle are untouched,
   and no layout box, section height or scroll range ever changes. */
(() => {
  const B = window.Blancanvas;
  const deck = document.getElementById('deckCards');
  if (!B || !deck) return;
  const { calm, clamp } = B;
  const section = deck.closest('section');
  const slots = [...deck.querySelectorAll('.tk-slot')];
  const head = section.querySelector('.world-head');
  if (!slots.length) return;

  // per ticket: how far toward the middle it starts (a share of its distance from the middle), a vertical settle, a turn, a little less size, and its own window of progress
  const CARD = [
    { f: 0.20, y: 30, r: -4.0, s: 0.96, from: 0.00, to: 0.30 },
    { f: 0.26, y: 38, r: 3.5, s: 0.95, from: 0.03, to: 0.36 },
    { f: 0.17, y: 26, r: 3.0, s: 0.97, from: 0.06, to: 0.40 },
    { f: 0.23, y: 34, r: -4.5, s: 0.96, from: 0.02, to: 0.33 },
  ];
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);   // smootherstep: no kink where the motion meets the settled state
  const small = matchMedia('(max-width: 760px)');

  let off = slots.map(() => 0);                              // each slot's centre, measured from the deck's middle, in layout terms
  let queued = 0;

  /* The layout facts are read with the motion switched off, only when sizes change. */
  function calibrate() {
    const prev = slots.map((s) => s.style.transform);
    slots.forEach((s) => { s.style.transform = ''; });
    const d = deck.getBoundingClientRect(), mid = d.left + d.width / 2;
    off = slots.map((s) => { const r = s.getBoundingClientRect(); return (r.left + r.right) / 2 - mid; });
    slots.forEach((s, i) => { s.style.transform = prev[i]; });
    update();
  }

  function update() {
    queued = 0;
    if (calm.matches) {
      slots.forEach((s) => { s.style.transform = ''; s.style.zIndex = ''; });
      if (head) { head.style.transform = ''; head.style.opacity = ''; }
      return;
    }
    const vh = innerHeight, phone = small.matches;
    // the heading leads: it starts as soon as it rises into view and is done before the tickets finish (its place is read from layout, not from its own movement)
    if (head) {
      const top = section.getBoundingClientRect().top + head.offsetTop;
      const h = ease(clamp((vh * 0.94 - top) / (vh * 0.3), 0, 1));
      head.style.opacity = h < 0.999 ? (0.3 + 0.7 * h).toFixed(3) : '';
      head.style.transform = h < 0.999 ? `translate3d(0, ${((1 - h) * 22).toFixed(1)}px, 0)` : '';
    }
    const r = deck.getBoundingClientRect();
    const p = clamp((vh - r.top) / (r.height + vh), 0, 1);     // 0: the deck's top meets the window's bottom; 0.4: it is comfortably in view
    const kx = phone ? 0.3 : 1, ky = phone ? 0.35 : 1, kr = phone ? 0.3 : 1, cap = phone ? 14 : 130;
    slots.forEach((s, i) => {
      const c = CARD[i % CARD.length];
      const a = 1 - ease(clamp((p - c.from) / (c.to - c.from), 0, 1));       // 1 gathered ... 0 dealt
      if (a < 0.0005) { s.style.transform = ''; s.style.zIndex = ''; return; }
      const x = clamp(-off[i] * c.f * a * kx, -cap, cap);
      const y = c.y * a * ky, rot = c.r * a * kr, sc = 1 - (1 - c.s) * a * (phone ? 0.5 : 1);
      s.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      s.style.zIndex = String(2 + ((i * 3) % 4));              // a different depth for each, only while it is gathered
    });
  }
  const schedule = () => { if (!queued) queued = requestAnimationFrame(update); };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', calibrate);
  small.addEventListener?.('change', calibrate);
  calm.addEventListener?.('change', update);
  let lastW = deck.clientWidth;
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (deck.clientWidth !== lastW) { lastW = deck.clientWidth; calibrate(); } else schedule(); }).observe(deck);
  document.fonts?.ready.then(calibrate);
  document.getElementById('deckShuffle')?.addEventListener('click', () => setTimeout(calibrate, 650));   // the tickets swap places: read their positions again
  calibrate();
})();
