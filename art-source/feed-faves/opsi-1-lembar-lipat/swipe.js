/* A FEW FEED FAVES (the "A Few Feed Faves" section): one printed sheet, folded like a leporello.
   - Every panel holds the cover of one showcase feed (js/projects-data.js, "showcase"); the headline is printed under them in one go, right across the
     folds. The last panel leads to the catalog. The covers are only looked at.
   - The sheet behaves like paper: a panel keeps its length, so when one opens the others have to fold up. `focus` is the place on the sheet that lies
     open. On a wide window it follows the pointer, and moves on by itself when the pointer is elsewhere; on an upright window the sheet hangs down and
     the scroll opens it, panel by panel. The first time it is seen it springs open from a closed stack.
   - A script moves it only while something changes and only while it is in sight. Reduced motion shows the sheet open, and still. */
(() => {
  const B = window.Blancanvas;
  const section = document.getElementById('posters'), stage = document.getElementById('ffStage'), end = document.getElementById('ffEnd');
  if (!B || !section || !stage || !end || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring.length ? W.ring : W.projects.map((_, i) => i);
  const picks = [...new Set(ring)].map((i) => W.projects[i]).filter(Boolean).slice(0, 4);
  if (!picks.length) return;
  const COVERS = 4, N = COVERS + 1;                      // with fewer projects the covers start again
  const PHONE = '(max-width: 600px), (pointer: coarse) and (max-height: 500px)';
  const upright = matchMedia('(max-aspect-ratio: 1/1)');
  const source = section.querySelector('.ff-sr'), body = end.querySelector('.ff-body'), foot = end.querySelector('.ff-foot');

  /* ---------- the panels ---------- */
  // phones get the small copies (js/feed-covers.js); every other screen, and a cover without copies, the master
  const cover = (p, own) => {
    const small = window.BLAN_FEED_COVERS?.[encodeURI(p.card)];
    const img = el('img', { class: 'ff-img', alt: own ? `${p.title}, ${p.sector || 'Feed Design'}` : '', width: 1080, height: 1350, decoding: 'async', draggable: false });
    img.dataset.src = p.card;
    return el('figure', { class: 'ff-cover', ...(own ? {} : { 'aria-hidden': 'true' }) }, el('picture', {}, small ? el('source', { media: PHONE, sizes: '(max-width: 600px) 52vw, 260px', 'data-set': small.srcset }) : '', img));
  };
  const panels = Array.from({ length: N }, (_, i) => {
    const type = el('div', { class: 'ff-type' }), shade = el('i', { class: 'ff-shade', 'aria-hidden': 'true' }), dim = shade.cloneNode();
    const box = el('li', { class: 'ff-panel' }, shade, i < COVERS ? cover(picks[i % picks.length], i < picks.length) : end, type, dim);
    return { box, type, shade, dim };
  });
  const sheet = el('ul', { class: 'ff-sheet' }, ...panels.map((p) => p.box));
  stage.replaceChildren(sheet);

  /* ---------- the headline ----------
     Lying: every panel shows its own part of the same long line. Upright: one word on each of the first three panels, as wide as the space beside the cover.
     The text is read from the page, so the language switch can translate it; the last two words are blue. */
  let flat = 0, size = 0;                                // the width of a panel and the length that is folded, both lying flat
  function print() {
    const words = source.textContent.trim().split(/\s+/), first = words.slice(0, -2).join(' '), last = words.slice(-2);
    const word = (...kids) => el('span', { class: 'ff-word', 'aria-hidden': 'true' }, ...kids);
    const blue = (text) => el('b', { text });
    panels.forEach((p) => p.type.replaceChildren());
    if (upright.matches) {
      [first, blue(last[0]), blue(last[1])].forEach((text, i) => {
        const w = word(text), { type } = panels[i];
        type.append(w);
        const room = type.clientWidth * .9, px = Math.min(100 * room / w.offsetWidth, type.clientHeight * .8);
        w.style.fontSize = `${px}px`;
        w.style.left = `${(type.clientWidth - w.offsetWidth) / 2}px`;
      });
      panels[3].type.append(body);
    } else {
      end.prepend(body);
      const lines = panels.map((p) => { const w = word(`${first} `, blue(last.join(' '))); p.type.append(w); return w; });
      const edge = flat * .05, most = panels[0].type.clientHeight * 1.18, whole = lines[0].offsetWidth / 100, black = lines[0].querySelector('b').offsetLeft / 100, tinted = whole - black;
      let px = Math.min((flat * N - edge * 2) / whole, most), left = (flat * N - whole * px) / 2, push = 0;
      // the blue words start just behind the nearest fold, so that no fold splits their first letter; not where that would make the line much smaller
      const k = Math.round((left + black * px) / flat), fit = Math.min((flat * (N - k) - edge * 1.7) / tinted, (flat * k - edge) / black, most);
      if (k > 0 && k < N && fit > px * .88) { px = fit; left = Math.max(edge, (flat * k - black * px) * .6); push = flat * k + edge * .7 - left - black * px; }
      lines.forEach((w, i) => { w.style.fontSize = `${px}px`; w.style.left = `${left - i * flat}px`; w.querySelector('b').style.marginLeft = `${push}px`; });
    }
  }

  /* ---------- the folding ----------
     The folds stand in a zigzag, in front and behind in turn. Near the focus the zigzag is flattened, so that panel lies open; how deep the other folds
     go is worked out from the length the whole sheet has to take up. */
  const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
  const state = { focus: 2.5, open: calm.matches ? 1 : 0 };
  let room = 0, eye = 0, far = 1900;
  function fold() {
    const up = upright.matches, take = room * (.1 + .9 * state.open);
    const zig = Array.from({ length: N + 1 }, (_, k) => (k % 2 ? -1 : 1) * (1 - (1 - smooth((Math.abs(k - state.focus) - .3) / 1.3)) * (calm.matches ? 0 : clamp(state.open, 0, 1))) / 2);   // closed, and with reduced motion: every fold is as deep as the others
    const rise = zig.slice(1).map((z, i) => z - zig[i]);
    let low = 0, high = size * .995 / Math.max(...rise.map(Math.abs));
    for (let n = 0; n < 18; n++) { const d = (low + high) / 2; if (rise.reduce((sum, r) => sum + Math.sqrt(size * size - (r * d) ** 2), 0) > take) low = d; else high = d; }
    const deep = (low + high) / 2, long = rise.map((r) => Math.sqrt(size * size - (r * deep) ** 2));
    // what stands in front looks bigger, so the sheet is moved until what is seen of it is in the middle
    const deepAt = zig.map((z) => (z - .22) * deep);
    let at = (eye - long.reduce((a, b) => a + b, 0)) / 2;
    for (let n = 0; n < 3; n++) {
      let x = at, from = Infinity, to = -Infinity;
      deepAt.forEach((z, i) => { const s = (x - eye / 2) * far / (far - z); from = Math.min(from, s); to = Math.max(to, s); x += long[i] || 0; });
      at -= (from + to) / 2;
    }
    panels.forEach((p, i) => {
      const dz = rise[i] * deep, z = deepAt[i], turn = Math.atan2(up ? dz : -dz, long[i]);
      p.box.style.transform = up ? `translate3d(0, ${at.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${turn.toFixed(5)}rad)` : `translate3d(${at.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${turn.toFixed(5)}rad)`;
      const steep = Math.abs(dz) / size;
      const dark = dz > 0 ? steep * .1 : steep * .4;    // the light comes from one side
      p.shade.style.opacity = dark.toFixed(3);
      p.dim.style.opacity = (dark * .28).toFixed(3);
      at += long[i];
    });
  }

  /* ---------- the motion ---------- */
  const want = { focus: 2.5, open: state.open }, speed = { focus: 0, open: 0 };
  let seen = false, running = 0, then = 0, turn = 0, held = false;
  function tick(now) {
    const dt = Math.min(.032, (now - then) / 1000 || .016); then = now;
    let busy = false;
    [['focus', held || upright.matches ? 60 : 16, held || upright.matches ? 15 : 7.4], ['open', 34, 7.6]].forEach(([key, pull, brake]) => {
      speed[key] += ((want[key] - state[key]) * pull - speed[key] * brake) * dt;
      state[key] += speed[key] * dt;
      if (Math.abs(want[key] - state[key]) > .0008 || Math.abs(speed[key]) > .002) busy = true; else { state[key] = want[key]; speed[key] = 0; }
    });
    fold();
    running = busy && seen ? requestAnimationFrame(tick) : 0;
  }
  const go = () => { if (!running && seen && !calm.matches) { then = performance.now(); running = requestAnimationFrame(tick); } };
  const aim = (focus) => { want.focus = clamp(focus, .5, N - .5); go(); };
  // by itself: one panel after the other, there and back
  let step = 1;
  const next = () => {
    if (!seen || held || calm.matches || upright.matches || document.hidden) return;
    const at = clamp(Math.round(want.focus - .5), 0, N - 1);
    if (at + step < 0 || at + step >= N) step = -step;
    aim(at + step + .5);
  };
  const rest = () => { clearInterval(turn); turn = setInterval(next, 2600); };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || upright.matches || calm.matches) return;
    held = true;
    const { left, width } = stage.getBoundingClientRect();
    aim((e.clientX - left - (width - room) / 2) / room * N);
  });
  // on a touch screen lying down, a tap opens the panel it lands on
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || upright.matches || calm.matches) return;
    const i = panels.findIndex((p) => p.box.contains(e.target));
    if (i >= 0) { aim(i + .5); rest(); }
  });
  stage.addEventListener('pointerleave', () => { if (held) { held = false; rest(); } });
  end.addEventListener('focusin', () => { held = true; aim(N - .5); });
  end.addEventListener('focusout', () => { held = false; rest(); });
  // upright: the panel in the middle of the window lies open
  const follow = () => { if (!seen || !upright.matches || calm.matches) return; const r = stage.getBoundingClientRect(); aim((innerHeight * .5 - r.top) / r.height * N); };
  addEventListener('scroll', follow, { passive: true });

  function layout() {
    const box = panels[0].box;
    eye = upright.matches ? stage.clientHeight : stage.clientWidth;
    flat = box.offsetWidth;
    far = parseFloat(getComputedStyle(stage).perspective) || 1900;
    size = upright.matches ? box.offsetHeight : flat;
    room = Math.min(size * N * (upright.matches ? .75 : .76), eye * (upright.matches ? 1 : .955));
    print();
    if (calm.matches) { state.open = want.open = 1; state.focus = want.focus = 2.5; }
    fold();
    follow();
  }
  layout();
  let sized = '';
  new ResizeObserver(() => { const now = `${stage.clientWidth}/${stage.clientHeight}`; if (now !== sized) { sized = now; layout(); } }).observe(stage);
  upright.addEventListener('change', layout);
  calm.addEventListener?.('change', layout);
  document.fonts?.ready.then(layout);
  new MutationObserver(layout).observe(source, { childList: true, characterData: true, subtree: true });   // the language switch rewrites this text

  // the covers are fetched well before the section is reached, so none of them comes in empty
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    sheet.querySelectorAll('source[data-set]').forEach((s) => { s.srcset = s.dataset.set; });
    sheet.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; });
  }, { rootMargin: '250% 0px' }).observe(stage);
  // it rests while it is out of the window, and springs open the first time a good part of it is seen
  new IntersectionObserver((es) => {
    const e = es[es.length - 1];
    seen = e.isIntersecting;
    if (seen && (e.intersectionRatio > .25 || e.intersectionRect.height > innerHeight * .35)) { if (!want.open) { want.open = 1; rest(); } }
    follow(); go();
  }, { threshold: [0, .1, .25, .3, .5] }).observe(stage);
})();
