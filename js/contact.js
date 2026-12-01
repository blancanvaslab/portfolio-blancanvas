/* The postcard, the Contact us lines, the business card and every other place contact data appears. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, blip, confetti } = B;
  const C = BLAN.contact;
  // Values still holding sample text are shown, tagged, and never turned into live links.
  const isSample = (v) => !v || /example\.com|xxxx|yourhandle|yourname|^Your /i.test(v);

  const channels = [
    { name: 'Email', value: C.email, href: `mailto:${C.email}`, color: '#ff4b2b' },
    { name: 'WhatsApp', value: C.whatsapp, href: `https://wa.me/${C.whatsapp.replace(/\D/g, '')}`, color: '#17a862' },
    { name: 'Phone', value: C.phone, href: `tel:${C.phone.replace(/[^\d+]/g, '')}`, color: '#ffc414' },
    ...C.socials.map((s, i) => ({ name: s.name, value: s.handle, href: s.url, color: ['#ff77b7', '#2845f0', '#8fb8f2'][i % 3], external: true }))
  ];

  const link = (c, ...kids) => {
    const live = c.href && !isSample(c.value);
    const a = el(live ? 'a' : 'span', {}, ...kids);
    if (live) {
      a.href = c.href;
      if (c.external || c.href.startsWith('https')) { a.target = '_blank'; a.rel = 'noopener'; }
    }
    return a;
  };

  async function copy(text, button) {
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied!'; }
    catch { button.textContent = 'Select it'; }
    setTimeout(() => { button.textContent = 'Copy'; }, 1600);
  }

  channels.forEach((c) => {
    const body = link(c,
      el('b', { text: c.name }),
      el('span', { class: 'line-value', text: c.value }),
      el('i', { text: '↗', 'aria-hidden': 'true' }));
    body.className = 'line-main';
    const button = el('button', { type: 'button', class: 'line-copy', text: 'Copy', 'aria-label': `Copy ${c.name}` });
    button.addEventListener('click', () => copy(c.value, button));
    const li = el('li', { class: 'line' }, body, button);
    if (isSample(c.value)) li.append(el('em', { class: 'sample', text: 'sample' }));
    li.style.setProperty('--c', c.color);
    $('#lines').append(li);
  });

  channels.slice(0, 2).forEach((c) => $('#menuContact').append(link(c, `${c.name}: ${c.value}`)));
  channels.forEach((c) => $('#footContact').append(el('li', {}, link(c, `${c.name}: ${c.value}`))));

  $('#postAddress').replaceChildren(...C.address.map((line) => el('span', { text: line })));
  $('#bizBack').append(
    el('strong', { text: 'Blancanvas' }),
    ...[C.email, C.whatsapp, ...C.address].map((t) => el('span', { text: t })),
    el('small', { class: 'hand', text: 'blank canvas, endless possibilities' }));
  const card = $('#bizcard');
  card.addEventListener('click', () => {
    card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true');
  });

  /* ---------- studio facts + live clock ---------- */
  const clock = el('dd', { class: 'clock' });
  $('#facts').append(
    el('dt', { text: 'Find us' }), el('dd', { text: C.address.join(', ') }),
    el('dt', { text: 'Open hours' }), el('dd', {}, ...C.hours.map(([d, h]) => el('span', {}, el('b', { text: d }), ` ${h}`))),
    el('dt', { text: `Time in ${C.city}` }), clock);
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: C.timezone }).format(new Date());
  };
  try { tick(); setInterval(tick, 1000); } catch { clock.textContent = 'ask us'; }

  /* ---------- the postcard ---------- */
  ['a poster', 'packaging', 'an identity', 'a character', 'editorial', 'something odd'].forEach((n) => {
    $('#needs').append(el('label', {}, el('input', { type: 'checkbox', name: 'need', value: n }), el('span', { text: n })));
  });

  const form = $('#letter'), flyer = $('#flyer'), out = $('#letterStatus');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name')).trim(), idea = String(data.get('idea')).trim();
    const needs = data.getAll('need').join(', ') || 'a chat';
    const url = `mailto:${C.email}?subject=${encodeURIComponent(`A postcard from ${name}`)}&body=${encodeURIComponent(`Dear Blancanvas,\n\nI need ${needs}.\n\nThe idea: ${idea}\n\nFrom ${name}\n`)}`;
    form.classList.remove('stamped'); flyer.classList.remove('takeoff'); void form.offsetWidth;
    form.classList.add('stamped'); flyer.classList.add('takeoff');
    blip(140, 0.18, 'square', 0.5);
    const r = $('.stamp', form).getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height / 2, 60);
    out.textContent = 'Stamped! Your mail app should open with the postcard ready to send.';
    setTimeout(() => { location.href = url; }, calm.matches ? 0 : 900);
  });
})();
