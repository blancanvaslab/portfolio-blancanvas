/* A FEW FEED FAVES (the "A Few Feed Faves" section): two columns of Instagram grids that drift in opposite directions beside a big headline.
   - The feeds are 4:5 pictures that fill their cards to the edge (assets/feed/fave-*.webp are the original grids with their outer frame cut away,
     whole tiles and their text kept). The left column rises, the right one falls, each on a loop that never jumps: the list is repeated until it is
     taller than the window, and the loop moves by exactly the height of one copy. Only the first copy can take the keyboard focus; the copies are
     hidden from assistive technology. A card opens the project's detail view (the one of the portfolio pages).
   - The drift waits while a card is hovered or focused and while the section is off screen. Reduced motion shows the first copy of each list, still.
   - The headline uses the letters of "Hello, Creativity!" (same face, same hop, grab and spring, same drop-in the first time it is seen), on three lines. */
(() => {
  const B = window.Blancanvas;
  const row = document.getElementById('ssRow');
  const section = document.getElementById('posters');
  if (!B || !row || !section || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring || W.projects.map((_, i) => i);
  const picks = ring.filter((i, k) => W.projects[i] && ring.indexOf(i) === k).slice(0, 4);
  const N = picks.length;
  if (!N) return;
  const pad = (n) => String(n).padStart(2, '0');
  const fine = matchMedia('(pointer: fine) and (hover: hover)');

  /* ---------- the two columns ---------- */
  const originals = [];                                                    // one button per project: the only ones in the focus order
  function card(pi, i, clone) {
    const p = W.projects[pi], sector = p.sector || 'Feed Design';
    const src = p.card || p.img;
    const img = el('img', { class: 'ff-img', src, alt: '', loading: i < 2 && !clone ? 'eager' : 'lazy', decoding: 'async', draggable: false, width: 1080, height: 1350 });
    const btn = el('button', { type: 'button', class: 'ff-btn', 'aria-label': `${p.title}, ${sector} (${i + 1} of ${N}). Open the story` },
      img,
      el('span', { class: 'ff-chip', 'aria-hidden': 'true', text: p.title }),
      el('span', { class: 'ff-go', 'aria-hidden': 'true', text: '↗' }));
    if (clone) { btn.tabIndex = -1; btn.setAttribute('aria-hidden', 'true'); } else originals[i] = btn;
    btn.addEventListener('click', () => openStory(pi, originals[i] || btn));
    return el('li', { class: clone ? 'ff-card ff-clone' : 'ff-card' }, btn);
  }
  const cols = [0, 1].map((c) => {
    const mine = picks.map((pi, i) => ({ pi, i })).filter((x) => x.i % 2 === c);
    const track = el('ul', { class: 'ff-track', 'aria-label': c ? 'Feed designs, second column' : 'Feed designs, first column' });
    const first = mine.map((x) => card(x.pi, x.i, false));
    track.append(...first);
    return { mine, track, first, box: el('div', { class: `ff-col ${c ? 'ff-col-down' : 'ff-col-up'}` }, track) };
  });
  row.classList.add('ff-cols');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Feed designs');
  row.replaceChildren(...cols.map((c) => c.box));

  // repeat each column's list until it is taller than the window, and measure the height of one copy: the loop moves by exactly that
  function loops() {
    const h = row.clientHeight || innerHeight;
    cols.forEach((c) => {
      c.track.replaceChildren(...c.first);
      const one = c.first[0].offsetHeight ? c.track.offsetHeight : 0;
      const gap = parseFloat(getComputedStyle(c.track).rowGap) || 0;
      const set = one + gap;
      if (!set) return;
      const copies = Math.max(2, Math.ceil(h / set) + 1);
      for (let k = 1; k < copies; k++) c.track.append(...c.mine.map((x) => card(x.pi, x.i, true)));
      c.box.style.setProperty('--set', `${set.toFixed(2)}px`);
      c.box.style.setProperty('--dur', `${(set / 30).toFixed(1)}s`);          // about 30 px a second
    });
  }
  loops();
  let rl = 0;
  const relayout = () => { cancelAnimationFrame(rl); rl = requestAnimationFrame(loops); };
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(row); else addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);
  addEventListener('load', relayout);

  // the drift waits while the section is off screen (and, in the stylesheet, while a card is hovered or focused)
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; section.classList.toggle('is-off', !inView); }, { threshold: 0 }).observe(section);
  }
  // the first time the section is seen, the headline's letters drop in (the same entrance as "Hello, Creativity!")
  if (!('IntersectionObserver' in window) || calm.matches) section.classList.add('is-in');
  else {
    const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { section.classList.add('is-in'); seen.disconnect(); } }, { threshold: 0.2 });
    seen.observe(section);
  }

  /* ---------- the headline: the letters of "Hello, Creativity!" ----------
     The same face (Bricolage Grotesque at 800, tight) and the same letters: they hop on hover (.ch:hover in css/hero.css), take hold when pressed and
     spring home when let go, change colour each time they are grabbed, and drop in one after another when the section first comes into view. The
     text is read from the page, so the language switch can translate it; it is set on three lines: everything before the last two words, then
     each of the last two. */
  const title = section.querySelector('#ssTitle');
  const src = title?.querySelector('.ff-sr'), out = title?.querySelector('.ff-letters');
  const INKS = ['#2845f0', '#ff4b2b', '#15131a', '#17a862'];
  let heard = 0;
  function build() {
    if (!src || !out) return;
    const words = src.textContent.trim().split(/\s+/).filter(Boolean);
    const lines = words.length > 2 ? [words.slice(0, -2).join(' '), words[words.length - 2], words[words.length - 1]] : words;
    let n = 0;
    out.replaceChildren(...lines.map((text) => el('span', { class: 'ff-line' }, ...[...text].map((c) => {
      if (c === ' ') return el('span', { class: 'ff-gap', text: ' ' });
      const s = el('span', { class: 'ch', text: c });
      s.style.setProperty('--i', String(n++));
      const note = 220 + heard++ * 28;
      let start = null;
      s.addEventListener('pointerdown', (e) => {
        start = [e.clientX, e.clientY];
        s.setPointerCapture(e.pointerId);
        s.classList.add('held');
        s.style.setProperty('--ink-ch', B.pick(INKS.filter((k) => k !== s.style.getPropertyValue('--ink-ch'))));
        B.blip?.(note);
      });
      s.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start[0], dy = e.clientY - start[1];
        s.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 8}deg)`;
      });
      const drop = () => { if (!start) return; start = null; s.classList.remove('held'); s.style.transform = ''; };
      s.addEventListener('pointerup', drop);
      s.addEventListener('pointercancel', drop);
      return s;
    }))));
  }
  if (title) {
    build();
    new MutationObserver(() => build()).observe(src, { childList: true, characterData: true, subtree: true });   // the language switch rewrites this text
  }

  // the story dialog below used to pause an autoplay; this section has none, but the dialog keeps the two hooks
  /* ---------- a card opens the project's detail view ----------
     The same view as on the portfolio pages (js/catalog.js, B.openProject): the cover first, then every post in order, with the project's notes beside it. */
  function openStory(pi) {
    const html = document.documentElement;
    const opener = document.activeElement;
    if (!B.openProject || !B.openProject(W.projects[pi].title)) return;
    html.classList.add('ss-lock');
    const box = document.querySelector('body > dialog.fsc[open]');
    box?.addEventListener('close', () => { html.classList.remove('ss-lock'); opener?.focus?.({ preventScroll: true }); }, { once: true });
  }
})();
