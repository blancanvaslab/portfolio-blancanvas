/* The five project worlds. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, pick, clamp, blip, confetti, openFile } = B;
  const W = BLAN.worlds;

  const fileButton = (world, i, label = 'Open the story') => {
    const b = el('button', { type: 'button', class: 'pill pill-ink', text: label });
    b.addEventListener('click', () => openFile(world, i));
    return b;
  };

  /* ---- The Design Deck: its numbers are worked out from the projects of the portfolio pages (BLAN.catalog.projects), never typed in ----
     A design is one picture of a project: every post of a feed, every story of a set (a cover that is only added in front of the posts is not a design of
     its own), and one per website. So the numbers follow whatever is in js/content.js (or saved in the project storage) by themselves. */
  const published = () => {
    const out = [];
    for (const p of BLAN.catalog?.projects || []) {
      const files = (p.category === 'web' ? p.files.slice(0, 1) : p.files.filter((f) => f.id !== 'cover'));
      const seen = new Set();
      for (const f of files) {
        if (!f || seen.has(f.asset)) continue;
        seen.add(f.asset);
        out.push({ category: p.category, project: p.id || p.title, brand: '' });
      }
    }
    return out;
  };
  const measure = (designs, field) => {
    const names = new Set(designs.map((d) => d[field]).filter(Boolean));
    return names.size;
  };
  const deckStats = (p) => {
    const mine = () => { const all = published(); return p.category === 'all' ? all : all.filter((d) => d.category === p.category); };
    const row = (label, kind) => ({
      label,
      read: () => {
        const all = published(), own = mine();
        const n = kind === 'designs' ? own.length : measure(own, kind), total = kind === 'designs' ? all.length : measure(all, kind);
        // Projects and brands show N/A when the portfolio does not say; a design count of zero is still a real count.
        if (kind !== 'designs' && (!total || (own.length && !n))) return { value: 'N/A', ratio: 0 };
        return { value: String(n), ratio: total ? Math.min(1, n / total) : 0 };
      }
    });
    return [row('Design Count', 'designs'), row('Projects', 'project'), row('Brands', 'brand')];
  };
  /* The Design Deck: four boarding-pass tickets. No flipping: everything is printed on the front, and the numbers are read from BLAN.portfolio. */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const ring = () => {
    // the same hand-drawn loop as the footer line
    const s = svg('svg', { class: 'tk-ring', viewBox: '0 0 200 60', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    s.append(svg('path', { pathLength: '1', d: 'M30 9C62 -1 150 0 182 14c20 10 14 33-24 42C118 65 52 62 22 48 -2 36 4 14 44 6c34-6 98-4 130 6 22 7 24 22-4 31' }));
    return s;
  };
  const pointer = () => {
    const s = svg('svg', { class: 'tk-ico', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    s.append(svg('path', { d: 'M5 3.5 5 19.5 9.2 16 11.8 21.4 14.6 20.1 12 14.8 17.6 14.6Z' }));
    return s;
  };
  const deckHand = $('#deckCards');
  const tickets = BLAN.deck.map((p, i) => {
    const stats = deckStats(p);
    const values = stats.slice(0, 2).map(({ label, read }) => {
      const dd = el('dd');
      return { dd, read, node: el('div', {}, el('dt', { text: label === 'Design Count' ? 'Design count' : label }), dd) };
    });
    const more = el('button', { type: 'button', class: 'tk-btn', text: p.button });
    // each ticket opens its own catalog page (js/catalog.js): feed, instastory, web or everything
    const page = BLAN.catalog.pages[{ feed: 'feed', story: 'instastory', web: 'web', all: 'all' }[p.category] || 'all'];
    const target = page.path || `/work/${page.slug}`;
    more.setAttribute('aria-label', `${p.button}: ${p.to}`);
    more.addEventListener('click', () => (B.go ? B.go(target) : location.assign(BLAN.address.full(target))));
    const t = el('article', { class: 'tkt', 'aria-label': `${p.from}: ${p.to}` },
      el('div', { class: 'tk-paper' },
        el('div', { class: 'tk-top' },
          el('header', {}, el('b', { class: 'tk-brand', text: 'Blancanvas' }), el('span', { class: 'tk-badge', text: p.badge })),
          el('div', { class: 'tk-route' },
            el('div', { class: 'tk-end' }, el('b', { text: p.from }), el('small', { text: p.fromSub })),
            el('div', { class: 'tk-mid' }, pointer(), el('p', { text: p.note })),
            el('div', { class: 'tk-end tk-right' }, el('b', { class: 'tk-hl' }, el('span', { text: p.to }), ring()), el('small', { text: p.toSub })))),
        el('div', { class: 'tk-stub' }, el('dl', {}, ...values.map((v) => v.node)), more)));
    t.style.setProperty('--tint', p.tint);
    t.style.setProperty('--i', i);
    // The slot is the outer wrapper: it is the grid item and carries the scroll motion (js/deckdeal.js); the ticket keeps its own rotation, hover and print-in.
    const slot = el('div', { class: 'tk-slot' }, t);
    slot.style.order = i;
    deckHand.append(slot);
    return { t, slot, values };
  });
  const refreshTickets = () => tickets.forEach(({ values }) => values.forEach(({ dd, read }) => { dd.textContent = read().value; }));
  refreshTickets();
  addEventListener('blancanvas:portfolio', refreshTickets);
  // The loops are drawn each time the tickets scroll into view.
  B.replay(deckHand, 0.25);
  $('#deckShuffle').addEventListener('click', () => {
    const before = tickets.map(({ slot }) => +slot.style.order);
    let next;
    do { next = [...before].sort(() => Math.random() - 0.5); } while (next.every((v, i) => v === before[i]));
    deckHand.classList.add('gather');
    setTimeout(() => {
      tickets.forEach(({ slot }, i) => { slot.style.order = next[i]; });
      // Keep reading and keyboard order in step with what is on screen.
      [...tickets].sort((x, y) => x.slot.style.order - y.slot.style.order).forEach(({ slot }) => deckHand.append(slot));
      deckHand.classList.remove('gather');
      deckHand.scrollTo({ left: 0, behavior: calm.matches ? 'auto' : 'smooth' }); // on a phone, back to the first ticket
    }, calm.matches ? 0 : 420);
  });

  /* ==================== DESIGNED TO DISAPPEAR.: the Instagram Story spotlight ====================
     The pictures are every story of the real projects (BLAN.worlds.mags, made from REAL_STORIES in js/content.js). They are only looked at: nothing here
     can be clicked. One story stands upright in the middle, with two at each side on a desktop and one at each side on phones and tablets.
     One clock drives everything: a story is held for HOLD seconds while the line under it fills, then the row slides one place in SLIDE seconds and the title
     changes halfway. A card's look comes from u, how many places it is from the middle (0 in the middle, -1 and 1 beside it, -2 and 2 at the outside). */
  (() => {
    const show = $('#storyShow'), now = $('#storyNow');
    const all = (W.mags.collections || []).flatMap((c) => [c.cover, ...c.stories].filter(Boolean).map((s) => ({ src: s.img, title: s.title, project: c.brand })));
    const order = W.mags.order || [], place = (s) => { const i = order.indexOf(s.src); return i < 0 ? order.length : i; };
    const shots = all.sort((x, y) => place(x) - place(y));
    if (!show || !now || !shots.length) return;
    const HOLD = 3.1, SLIDE = 0.9, EACH = HOLD + SLIDE, LEAST = 6;   // seconds; the fewest cards a row of five needs to slide without a gap
    // how a card looks 0, 1, 2 and 3 places from the middle: its size and how dark it is; the overlap on a desktop
    const SIZE = [1, 0.78, 0.6, 0.46], DARK = [0, 0.42, 0.68, 0.85], OVER = 0.08;
    // a small collection goes round more than once, always in whole rounds, so the order never breaks at the seam
    const list = Array.from({ length: Math.ceil(LEAST / shots.length) }, () => shots).flat(), N = list.length;
    const cards = list.map(({ src }) => {
      const img = el('img', { alt: '', width: 1125, height: 2000, decoding: 'async', draggable: false }), dark = el('i', { class: 'st-dark' });
      return { src, img, dark, node: el('div', { class: 'st-card' }, img, dark) };
    });
    show.append(...cards.map((c) => c.node));
    const title = el('strong'), project = el('span'), words = el('p', {}, title, project), fill = el('b');
    now.append(words, el('i', { class: 'st-line' }, fill));

    const at = (steps, far) => { const i = Math.min(Math.floor(far), steps.length - 2); return steps[i] + (steps[i + 1] - steps[i]) * (far - i); };
    let X = null, reach = 2, time = 0, before = 0, frame = 0, seen = false, near = false, drawn = null, told = -1;
    // a story gets its picture when it is one place away from being seen, and none does before the visitor is near this section
    const load = (c) => { if (c.src) BLAN.fit(c.img, c.src, '(max-width: 760px) min(56vw, 215px), (pointer: coarse) 35vw, 24vw'); c.src = ''; };

    // where the places are on this screen. Desktop: one tight, straight row, each card tucked OVER of its own width behind the one before it.
    // Phones and tablets: three cards side by side, the outer two turned a little, with one even gap, as wide as the window allows
    function measure() {
      const w = show.offsetWidth, cw = cards[0].node.offsetWidth;
      if (!w || !cw) return;
      reach = BLAN.compact.matches ? 1 : 2;
      const half = cw * (0.5 + SIZE[1]), gap = clamp(w * 0.47 - half, cw * 0.045, cw * 0.3);
      X = [0];
      for (let i = 1; i < 4; i++) X[i] = X[i - 1] + cw * (SIZE[i - 1] + SIZE[i]) / 2 + (reach === 1 ? gap : -cw * SIZE[i] * OVER);
      drawn = null;
      draw();
    }
    function draw() {
      if (!X) return;
      const turn = Math.floor(time / EACH), into = time - turn * EACH, t = clamp((into - HOLD) / SLIDE, 0, 1);
      const pos = turn + (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
      if (pos !== drawn) {                              // the cards rest while a story is held
        drawn = pos;
        cards.forEach((c, i) => {
          const u = (((i - pos) % N) + N * 1.5) % N - N / 2, far = Math.abs(u), off = far >= reach + 0.999;
          if (near && u > -reach - 1 && u < reach + 2) load(c);
          c.node.style.visibility = off ? 'hidden' : '';
          if (off) return;
          const way = Math.sign(u);
          c.node.style.transform = `translate(${(way * at(X, far)).toFixed(2)}px, 0) ${reach === 1 ? `perspective(1200px) rotateY(${(u * -14).toFixed(3)}deg) rotate(${(u * 1.8).toFixed(3)}deg) ` : ''}scale(${at(SIZE, far).toFixed(4)})`;
          c.node.style.opacity = clamp(reach + 1 - far, 0, 1).toFixed(3);
          c.node.style.zIndex = 400 - Math.round(far * 100);   // the nearer card is always in front
          c.dark.style.opacity = at(DARK, far).toFixed(3);
        });
        words.style.opacity = Math.abs(1 - 2 * t).toFixed(3);
      }
      const main = (turn + (t >= 0.5 ? 1 : 0)) % N;
      if (main !== told) { told = main; title.textContent = list[main].title; project.textContent = list[main].project; }
      fill.style.transform = `scaleX(${(t >= 0.5 ? 0 : Math.min(into / HOLD, 1)).toFixed(4)})`;
      fill.style.opacity = (1 - Math.min(t * 2, 1)).toFixed(3);
    }
    function tick(stamp) {
      frame = requestAnimationFrame(tick);
      time = (time + clamp(stamp - before, 0, 100) / 1000) % (EACH * N);
      before = stamp;
      draw();
    }
    function run() {
      cancelAnimationFrame(frame); frame = 0;
      now.classList.toggle('is-still', calm.matches);
      if (calm.matches) { time = 0; draw(); return; }   // reduced motion: the same row, standing still on the first story
      if (seen) { before = performance.now(); frame = requestAnimationFrame(tick); }
    }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(show);
    const coming = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near = true; coming.disconnect(); drawn = null; draw(); }, { rootMargin: '1200px 0px' });
    coming.observe(show);
    new ResizeObserver(measure).observe(show);
    BLAN.compact.addEventListener('change', measure);
    calm.addEventListener('change', run);
    measure();
    run();
  })();
})();
