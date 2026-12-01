/* The price list: pick a service and a size, or read the whole table. Both feed one order slip. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, clamp, blip, confetti } = B;
  const P = BLAN.pricing, C = BLAN.contact;

  const money = new Intl.NumberFormat(P.locale, { style: 'currency', currency: P.currency, maximumFractionDigits: 0 });
  const fmt = (n) => money.format(n).replace(/ /g, ' ');
  const section = $('#pricing'), body = $('#priceBody');

  let service = 0;
  let tier = Math.max(0, P.tiers.findIndex((t) => t.pick));
  const order = []; // { s: service index, t: tier index, qty }
  const extras = new Set();

  $('#priceSample').hidden = !P.sample;

  /* ---------- service menu ---------- */
  const menu = $('#services');
  P.services.forEach((s, i) => {
    const b = el('button', { type: 'button', class: 'dish' },
      el('img', { src: s.imgs[0], alt: '', loading: 'lazy' }),
      el('span', {}, el('b', { text: s.name }), el('small', { text: `from ${fmt(Math.min(...s.plans.map((p) => p.price)))}` })),
      el('i', { text: '→', 'aria-hidden': 'true' }));
    b.style.setProperty('--c', s.color);
    b.addEventListener('click', () => { service = i; show(true); });
    menu.append(b);
  });

  /* ---------- package sizes ---------- */
  const sizes = $('#sizes');
  const sizeInputs = P.tiers.map((t, i) => {
    const input = el('input', { type: 'radio', name: 'size', value: String(i), checked: i === tier });
    const price = el('small');
    const label = el('label', {}, input, el('span', {}, el('b', { text: t.name }), price));
    if (t.pick) label.append(el('em', { text: 'Blan’s pick' }));
    input.addEventListener('change', () => { tier = i; show(false); });
    sizes.append(label);
    return { input, price };
  });

  // The big number counts from the old price to the new one.
  const priceNode = $('#offerPrice');
  let shown = 0, frame = 0;
  function roll(to) {
    cancelAnimationFrame(frame);
    if (calm.matches || !shown) { shown = to; priceNode.textContent = fmt(to); return; }
    const from = shown, start = performance.now();
    const step = (now) => {
      const k = clamp((now - start) / 420, 0, 1), eased = 1 - (1 - k) ** 3;
      shown = Math.round((from + (to - from) * eased) / 1000) * 1000;
      if (k === 1) shown = to;
      priceNode.textContent = fmt(shown);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  const art = $('#offerArt');
  function show(newService) {
    const s = P.services[service], plan = s.plans[tier];
    section.style.setProperty('--c', s.color);
    $$('.dish', menu).forEach((b, i) => b.setAttribute('aria-pressed', i === service));
    if (newService || !art.children.length) {
      art.replaceChildren(...s.imgs.map((src) => el('img', { src, alt: '' })));
    }
    // A bigger package fans out more pieces of work.
    [...art.children].forEach((img, i) => img.classList.toggle('in', i <= tier));
    art.dataset.count = tier + 1;
    $('#offerName').textContent = s.name;
    $('#offerLine').textContent = s.line;
    sizeInputs.forEach((x, i) => { x.input.checked = i === tier; x.price.textContent = fmt(s.plans[i].price); });
    $('#includes').replaceChildren(...plan.includes.map((t) => el('li', { text: t })));
    $('#offerMeta').textContent = `about ${plan.days} working days · ${plan.revisions} revision${plan.revisions > 1 ? 's' : ''}`;
    roll(plan.price);
  }

  /* ---------- the full table ---------- */
  const table = $('#matrix');
  table.append(el('caption', { class: 'sr', text: 'All services and package prices. Press a price to add it to your order.' }));
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col', text: 'Service' }),
    ...P.tiers.map((t) => el('th', { scope: 'col' }, el('b', { text: t.name }), el('small', { text: t.line }))))));
  const tbody = el('tbody');
  P.services.forEach((s, i) => {
    const row = el('tr', {}, el('th', { scope: 'row' }, el('img', { src: s.imgs[0], alt: '', loading: 'lazy' }), el('span', { text: s.name })));
    row.style.setProperty('--c', s.color);
    s.plans.forEach((plan, t) => {
      const b = el('button', { type: 'button', 'aria-label': `Add ${s.name}, ${P.tiers[t].name}, ${fmt(plan.price)}` },
        el('b', { text: fmt(plan.price) }), el('small', { text: `${plan.days} days · ${plan.revisions} rev.` }), el('i', { text: '+', 'aria-hidden': 'true' }));
      b.addEventListener('click', () => add(i, t, b));
      const cell = el('td', {}, b);
      cell.dataset.tier = P.tiers[t].name;
      row.append(cell);
    });
    tbody.append(row);
  });
  table.append(tbody);

  $$('.view-switch button').forEach((b) => b.addEventListener('click', () => {
    body.dataset.view = b.dataset.view;
    $$('.view-switch button').forEach((n) => n.setAttribute('aria-pressed', n === b));
    B.requestScroll();
  }));

  /* ---------- order slip ---------- */
  const lines = $('#slipLines'), total = $('#slipTotal'), status = $('#slipStatus');
  $('#slipDate').textContent = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());

  P.addons.forEach((a) => {
    const input = el('input', { type: 'checkbox', value: a.id });
    input.addEventListener('change', () => { input.checked ? extras.add(a.id) : extras.delete(a.id); render(); });
    $('#addons').append(el('label', {}, input,
      el('span', {}, el('b', { text: a.name }), el('small', { text: a.percent ? `+${a.percent}%` : `+${fmt(a.price)}` }))));
  });

  const subtotal = () => order.reduce((n, l) => n + P.services[l.s].plans[l.t].price * l.qty, 0);
  const extraCost = (a) => (a.percent ? Math.round(subtotal() * a.percent / 100) : a.price);
  // Extras only count once there is something to add them to.
  const grandTotal = () => (order.length ? subtotal() + P.addons.filter((a) => extras.has(a.id)).reduce((n, a) => n + extraCost(a), 0) : 0);

  function stepper(line, index, delta, label, text) {
    const b = el('button', { type: 'button', text, 'aria-label': `${label} ${P.services[line.s].name}` });
    b.addEventListener('click', () => {
      line.qty += delta;
      if (line.qty < 1) order.splice(index, 1);
      line.qty = Math.min(line.qty, 20);
      render();
      // Rebuilding the list would drop keyboard focus, so hand it back.
      const again = lines.children[Math.min(index, order.length - 1)]?.querySelectorAll('button')[delta > 0 ? 1 : 0];
      (again || $('#addBtn')).focus({ preventScroll: true });
    });
    return b;
  }

  function render() {
    lines.replaceChildren(...order.map((l, i) => {
      const s = P.services[l.s];
      const li = el('li', {},
        el('div', {}, el('b', { text: s.name }), el('small', { text: `${P.tiers[l.t].name} · ${fmt(s.plans[l.t].price * l.qty)}` })),
        el('span', { class: 'qty' }, stepper(l, i, -1, 'One less', '−'), el('output', { text: String(l.qty) }), stepper(l, i, 1, 'One more', '+')));
      li.style.setProperty('--c', s.color);
      return li;
    }));
    if (!order.length) lines.append(el('li', { class: 'empty' }, el('img', { src: 'assets/mascot/think.webp', alt: '' }), el('p', { text: 'Your slip is blank. Add a service to start.' })));
    total.textContent = fmt(grandTotal());
    $('#sendOrder').disabled = $('#copyOrder').disabled = !order.length;
    const wa = $('#waOrder');
    if (wa) wa.href = `https://wa.me/${C.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(summary())}`;
    if (wa) wa.toggleAttribute('aria-disabled', !order.length);
  }

  function add(s, t, from) {
    const found = order.find((l) => l.s === s && l.t === t);
    if (found) found.qty = Math.min(found.qty + 1, 20); else order.push({ s, t, qty: 1 });
    render();
    lines.lastElementChild?.scrollIntoView({ block: 'nearest' });
    status.textContent = `${P.services[s].name} (${P.tiers[t].name}) added. Estimate ${fmt(grandTotal())}.`;
    blip(660, 0.12);
    const r = from.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top, 28);
    $('#slip').classList.remove('printed'); void $('#slip').offsetWidth; $('#slip').classList.add('printed');
  }
  // On phones the slip sits further down, so the button itself confirms the tap.
  const addBtn = $('#addBtn');
  let confirming;
  addBtn.addEventListener('click', () => {
    add(service, tier, addBtn);
    clearTimeout(confirming);
    addBtn.firstChild.textContent = 'Added to your slip ';
    confirming = setTimeout(() => { addBtn.firstChild.textContent = 'Add to order '; }, 1500);
  });

  function summary() {
    const rows = order.map((l) => `- ${P.services[l.s].name}, ${P.tiers[l.t].name} x${l.qty}: ${fmt(P.services[l.s].plans[l.t].price * l.qty)}`);
    const plus = P.addons.filter((a) => extras.has(a.id)).map((a) => `- ${a.name}: ${fmt(extraCost(a))}`);
    return ['Hi Blancanvas, I would like to order:', ...rows, ...(plus.length ? ['', 'Extras:', ...plus] : []), '', `Estimate: ${fmt(grandTotal())}`,
      ...(P.sample ? ['(sample prices)'] : [])].join('\n');
  }

  $('#sendOrder').addEventListener('click', () => {
    status.textContent = 'Your mail app should open with the order ready to send.';
    location.href = `mailto:${C.email}?subject=${encodeURIComponent('Order request')}&body=${encodeURIComponent(summary())}`;
  });
  $('#copyOrder').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(summary()); status.textContent = 'Order copied. Paste it into any chat.'; }
    catch { status.textContent = 'Copying is blocked here. Use “Send this order” instead.'; }
  });

  // A WhatsApp button appears only when a real number is configured.
  if (!/x/i.test(C.whatsapp) && /\d{8,}/.test(C.whatsapp.replace(/\D/g, ''))) {
    const wa = el('a', { id: 'waOrder', class: 'wa-order', target: '_blank', rel: 'noopener', text: 'Order via WhatsApp' });
    wa.addEventListener('click', (e) => { if (!order.length) { e.preventDefault(); status.textContent = 'Add a service first.'; } });
    $('#slipActions').prepend(wa);
  }

  show(true);
  render();
})();
