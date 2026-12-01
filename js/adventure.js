/* The adventure: a title card and four full-screen chapters, each staged differently. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, clamp, scrollers } = B;
  const section = $('#adventure'), pin = $('.adventure-pin', section), reel = $('#reel'), hud = $('#hud');
  const fill = $('#hudFill'), marker = $('#hudBlan');

  const deco = (cls, text) => el('span', { class: cls, text, 'aria-hidden': 'true' });
  const sticker = (n, cls) => el('img', { class: `prop ${cls}`, src: `assets/stickers/s${n}.webp`, alt: '', loading: 'lazy' });
  const tool = (n, cls) => el('img', { class: `prop ${cls}`, src: `assets/tools/${n}.webp`, alt: '', loading: 'lazy' });

  // One stage design per chapter.
  const STAGES = [
    { id: 'blank', extras: () => [deco('ghost', 'BLANK'), deco('rope', ''), tool('pencil', 'p1')] },
    { id: 'spark', extras: () => [deco('ghost', 'spark!'), deco('stars', '✦ ✧ ✦ ✧ ✦'), sticker(2, 'p1'), sticker(3, 'p2')] },
    { id: 'mess', extras: () => [deco('ghost', 'MESS MESS MESS'), deco('yell y1', 'oops!'), deco('yell y2', 'again!'), deco('yell y3', 'more tape?'), tool('scissors', 'p1'), tool('tube', 'p2'), tool('splat', 'p3')] },
    { id: 'wow', extras: () => {
      const cta = el('a', { class: 'btn btn-ink act-cta', href: '#pricing', text: 'Start yours →' });
      return [deco('ghost', 'EXTRA!'), deco('burst', ''), sticker(9, 'p1'), sticker(1, 'p2'), sticker(8, 'p3'), cta];
    } }
  ];

  BLAN.adventure.forEach((s, i) => {
    const stage = STAGES[i % STAGES.length];
    reel.append(el('li', { class: `act act-${stage.id}` },
      el('figure', { class: 'act-art' }, el('img', { src: s.img, alt: s.alt, loading: 'lazy' })),
      el('div', { class: 'act-text' },
        el('span', { class: 'act-num', text: `0${i + 1}` }),
        el('h3', { text: s.title }),
        el('p', { text: s.text })),
      ...stage.extras()));
  });

  const acts = $$('.act', reel);
  const pinned = matchMedia('(min-width: 761px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  let travel = 0;

  // Where the page must scroll to show chapter i.
  const topOf = (i) => section.offsetTop + (i / (acts.length - 1)) * (section.offsetHeight - innerHeight);
  const goTo = (i) => scrollTo({ top: topOf(i), behavior: calm.matches ? 'auto' : 'smooth' });

  const stops = ['Start', ...BLAN.adventure.map((s) => s.title)].map((label, i) => {
    const b = el('button', { type: 'button', class: 'stop' }, el('span', { text: label }));
    b.style.setProperty('--at', i / (acts.length - 1));
    b.addEventListener('click', () => goTo(i));
    hud.append(b);
    return b;
  });

  function measure() {
    section.classList.toggle('pinned', pinned.matches);
    if (!pinned.matches) {
      section.style.height = '';
      reel.style.transform = '';
      acts.forEach((a) => a.style.removeProperty('--off'));
      return;
    }
    travel = (acts.length - 1) * pin.clientWidth;
    section.style.height = `${travel * 0.8 + innerHeight}px`;
    B.requestScroll();
  }

  scrollers.push(() => {
    if (!pinned.matches) return;
    const r = section.getBoundingClientRect();
    const t = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    const at = t * (acts.length - 1);
    reel.style.transform = `translate3d(${-t * travel}px, 0, 0)`;
    // --off runs from 1 (waiting on the right) through 0 (centred) to -1 (gone left).
    acts.forEach((a, i) => a.style.setProperty('--off', clamp(i - at, -1, 1).toFixed(3)));
    fill.style.transform = `scaleX(${t})`;
    marker.style.left = `${t * 100}%`;
    stops.forEach((s, i) => s.toggleAttribute('aria-current', Math.round(at) === i));
  });

  // Keyboard focus can land inside an off-screen chapter: scroll the page there instead of the box.
  reel.addEventListener('focusin', (e) => {
    if (!pinned.matches) return;
    pin.scrollLeft = 0;
    const i = acts.indexOf(e.target.closest('.act'));
    if (i >= 0) scrollTo({ top: topOf(i) });
  });

  pinned.addEventListener('change', measure);
  addEventListener('resize', measure);
  addEventListener('load', measure);
  measure();
})();
