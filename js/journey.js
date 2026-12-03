/* "Where I've Been": a sideways slider with one portrait card per job. A tap turns a card over. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, clamp, blip } = B;
  const X = BLAN.experience;
  const track = $('#jobs'), last = $('.job-next', track);
  const bar = $('#slidebar'), range = $('#jobsRange'), prev = $('#jobsPrev'), next = $('#jobsNext');

  /* ---------- dates: "02,25 - 11,26" becomes a little timeline with the length worked out ---------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function when(period) {
    const m = period.match(/(\d{1,2})\s*,\s*(\d{2})\s*[-–]\s*(?:(present)|(\d{1,2})\s*,\s*(\d{2}))/i);
    // Anything written another way is shown exactly as typed.
    if (!m || m[1] < 1 || m[1] > 12 || (!m[3] && (m[4] < 1 || m[4] > 12))) return el('p', { class: 'job-when plain', text: period });
    const [m1, y1] = [Number(m[1]), Number(m[2])];
    const now = new Date(), ongoing = Boolean(m[3]);
    // Still working there: the end is this month, so the length grows by itself.
    const [m2, y2] = ongoing ? [now.getMonth() + 1, now.getFullYear() - 2000] : [Number(m[4]), Number(m[5])];
    const months = (y2 - y1) * 12 + (m2 - m1) + 1;
    const years = Math.floor(months / 12), rest = months % 12;
    const length = [years && `${years} yr${years > 1 ? 's' : ''}`, rest && `${rest} mo${rest > 1 ? 's' : ''}`].filter(Boolean).join(' ') || '1 mo';
    const point = (month, year) => el('span', { class: 'when-point' },
      el('b', { text: MONTHS[month - 1] }), el('strong', { text: String(2000 + year) }));
    const end = ongoing
      ? el('span', { class: 'when-point' }, el('b', { text: 'Until' }), el('strong', { text: 'PRESENT' }))
      : point(m2, y2);
    return el('p', { class: 'job-when' },
      point(m1, y1),
      el('span', { class: 'when-line' }, el('span', { class: 'sr', text: ' to ' }), el('em', { text: length })),
      end);
  }

  X.jobs.forEach((job, i) => {
    const toBack = el('button', { type: 'button', class: 'job-turn', 'aria-label': `About my role at ${job.company}` },
      el('i', { text: '↻', 'aria-hidden': 'true' }));
    const toFront = el('button', { type: 'button', class: 'job-turn', 'aria-label': `Back to the ${job.company} card` },
      el('span', { text: 'Back' }), el('i', { text: '↺', 'aria-hidden': 'true' }));
    const pose = `https://img.adhityaalba.com/blancanvas/assets-roles-${job.art}.webp`;

    const front = el('div', { class: 'job-face job-front' },
      when(job.period),
      el('img', { class: 'job-figure', src: pose, alt: '', loading: 'lazy', draggable: false }),
      el('div', { class: 'job-info' },
        el('h3', { text: job.company }),
        el('p', { class: 'job-role', text: job.role })),
      toBack);
    const back = el('div', { class: 'job-face job-back' },
      el('p', { class: 'job-kicker', text: 'About This Role' }),
      el('h4', { text: job.role }),
      el('p', { class: 'job-where', text: job.company }),
      when(job.period),
      el('p', { class: 'job-about', text: job.about }),
      job.skills?.length ? el('ul', { class: 'job-skills', 'aria-label': 'Skills' }, ...job.skills.map((s) => el('li', { text: s }))) : '',
      job.address && job.address !== '-' ? el('p', { class: 'job-place', text: job.address }) : '',
      toFront);
    back.inert = true;

    const card = el('article', { class: 'job job-card' }, el('div', { class: 'job-inner' }, front, back));
    card.style.setProperty('--i', i);

    function turn(flipped, moveFocus) {
      card.classList.toggle('flipped', flipped);
      front.inert = flipped;
      back.inert = !flipped;
      // Keyboard visitors follow the card to the button on the side now facing them.
      if (moveFocus) (flipped ? toFront : toBack).focus({ preventScroll: true });
      blip(flipped ? 600 : 420, 0.1);
    }
    card.addEventListener('click', (e) => {
      // Selecting the description to copy it should not turn the card away.
      if (!e.target.closest('button') && String(getSelection()).trim()) return;
      turn(!card.classList.contains('flipped'), card.contains(document.activeElement));
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.classList.contains('flipped')) turn(false, true);
    });
    track.insertBefore(card, last);
  });
  last.style.setProperty('--i', X.jobs.length);
  // The track was snapped to the only card in the page source; start at the newest job instead.
  track.scrollLeft = 0;

  /* ---------- sliding: drag, swipe, arrows and the slide bar all move the same track ---------- */
  const cards = $$('.job', track);
  const room = () => track.scrollWidth - track.clientWidth;
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const glide = () => (calm.matches ? 'auto' : 'smooth');

  function sync() {
    const max = room(), at = max > 0 ? clamp(track.scrollLeft / max, 0, 1) : 0;
    bar.hidden = max <= 1;
    range.value = Math.round(at * 1000);
    bar.style.setProperty('--at', at);
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
  }
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  new ResizeObserver(sync).observe(track);

  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: glide() }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: glide() }));

  // While a finger or mouse holds the bar, cards follow it exactly instead of snapping.
  range.addEventListener('input', () => { track.classList.add('free'); track.scrollLeft = (range.value / 1000) * room(); });
  range.addEventListener('change', () => track.classList.remove('free'));

  let drag = null, swallow = false;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, from: track.scrollLeft, moved: false };
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; track.setPointerCapture(e.pointerId); track.classList.add('free', 'dragging'); }
    track.scrollLeft = drag.from - dx;
  });
  const release = () => {
    if (!drag) return;
    // A drag ends with a click event, which must not flip the card under the pointer.
    swallow = drag.moved;
    drag = null;
    track.classList.remove('free', 'dragging');
    setTimeout(() => { swallow = false; }, 0);
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);

  /* Cards slide in from the right the first time they come into view. */
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    track.classList.add('seen');
    seen.disconnect();
  }, { threshold: 0.15 });
  seen.observe(track);
  sync();
})();
