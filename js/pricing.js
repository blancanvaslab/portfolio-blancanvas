/* The brief builder: pick what you need, set how many, and watch your project brief fill up. Both views feed one brief.
   Nothing here talks about money: prices are agreed privately in chat. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, clamp, blip, confetti } = B;
  const P = BLAN.brief, C = BLAN.contact;
  const body = $('#priceBody');
  const LIMIT = 99, MONTHS = 12;

  let service = 0;
  let pkg = 0;
  let amount = 1;   // how many, or how many months for a monthly package
  const order = []; // { s: service index, p: package index or -1, qty, note }

  const isMonthly = (s) => Boolean(s.packages);
  const planOf = (l) => (l.p >= 0 ? P.packages[l.p] : null);
  const unitWord = (l) => (l.p >= 0 ? (l.qty === 1 ? 'month' : 'months') : '');
  const detailOf = (l) => {
    const s = P.services[l.s];
    return l.p >= 0 ? `${planOf(l).name} package · ${l.qty} ${unitWord(l)}` : '';
  };
  const needsOf = (l) => (l.p >= 0 ? planOf(l).includes : P.services[l.s].deliverables);

  /* ---------- service menu ---------- */
  const menu = $('#services');
  P.services.forEach((s, i) => {
    const b = el('button', { type: 'button', class: 'dish' },
      el('img', { class: 'icon', src: s.icon, alt: '', loading: 'lazy', style: `--tile: ${s.tint}` }),
      el('span', {}, el('b', { text: s.name })),
      el('i', { text: '→', 'aria-hidden': 'true' }));
    b.addEventListener('click', () => { service = i; pkg = 0; amount = 1; show(true); });
    menu.append(b);
  });

  /* ---------- monthly package choices (only shown for Monthly Packages) ---------- */
  const sizes = $('#sizes');
  const sizeInputs = P.packages.map((p, i) => {
    const input = el('input', { type: 'radio', name: 'size', value: String(i), checked: i === pkg });
    const label = el('label', {}, input, el('span', {}, el('b', { text: p.name }), el('small', { text: p.line })));
    input.addEventListener('change', () => { pkg = i; show(false); });
    sizes.append(label);
    return input;
  });

  /* ---------- the middle panel ---------- */
  const art = $('#offerArt'), qtyNum = $('#qtyNum'), qtyLess = $('#qtyLess'), qtyMore = $('#qtyMore');
  function show(newService) {
    const s = P.services[service], monthly = isMonthly(s);
    $$('.dish', menu).forEach((b, i) => b.setAttribute('aria-pressed', i === service));
    if (newService || !art.children.length) art.replaceChildren(...s.imgs.map((src) => el('img', { src, alt: '' })));
    [...art.children].forEach((img) => img.classList.add('in'));
    art.dataset.count = art.children.length;
    $('#offerName').textContent = s.name;
    $('#offerLine').textContent = s.line;
    sizes.hidden = !monthly;
    sizeInputs.forEach((input, i) => { input.checked = i === pkg; });
    const items = monthly ? P.packages[pkg].includes : s.deliverables;
    $('#includes').replaceChildren(...items.map((t) => el('li', { text: t })));
    $('#offerLabel').textContent = monthly ? 'Package duration' : 'Quantity';
    qtyNum.textContent = monthly ? `${amount} ${amount === 1 ? 'month' : 'months'}` : String(amount);
    qtyNum.classList.toggle('long', monthly);
    $('#offerMeta').textContent = monthly ? 'Pick a package, then how many months.' : '';
  }
  const bump = (delta) => {
    const monthly = isMonthly(P.services[service]);
    amount = clamp(amount + delta, 1, monthly ? MONTHS : LIMIT);
    show(false);
  };
  qtyLess.addEventListener('click', () => bump(-1));
  qtyMore.addEventListener('click', () => bump(1));

  /* ---------- the all-services view ---------- */
  const table = $('#matrix');
  table.append(el('caption', { class: 'sr', text: 'All services. Press a button to add one to your brief.' }));
  table.append(el('thead', {}, el('tr', {},
    el('th', { scope: 'col', text: 'Service' }),
    el('th', { scope: 'col' }, el('b', { text: 'What you get' })),
    el('th', { scope: 'col' }, el('b', { text: 'Add' })))));
  const tbody = el('tbody');
  P.services.forEach((s, i) => {
    const what = el('td', { class: 'what' }, ...(isMonthly(s) ? P.packages.map((p) => el('span', {}, el('b', { text: `${p.name}: ` }), p.line)) : s.deliverables.map((d) => el('span', { text: d }))));
    what.dataset.tier = 'What you get';
    const add = el('td', { class: 'add' });
    add.dataset.tier = 'Add';
    if (isMonthly(s)) {
      P.packages.forEach((p, k) => {
        const b = el('button', { type: 'button', 'aria-label': `Add Monthly Packages, ${p.name}` }, el('b', { text: p.name }), el('i', { text: '+', 'aria-hidden': 'true' }));
        b.addEventListener('click', () => addLine(i, k, 1, b));
        add.append(b);
      });
    } else {
      const b = el('button', { type: 'button', 'aria-label': `Add ${s.name} to brief` }, el('b', { text: 'Add to Brief' }), el('i', { text: '+', 'aria-hidden': 'true' }));
      b.addEventListener('click', () => addLine(i, -1, 1, b));
      add.append(b);
    }
    tbody.append(el('tr', {}, el('th', { scope: 'row' }, el('img', { class: 'icon', src: s.icon, alt: '', loading: 'lazy', style: `--tile: ${s.tint}` }), el('span', { text: s.name })), what, add));
  });
  table.append(tbody);

  $$('.view-switch button').forEach((b) => b.addEventListener('click', () => {
    body.dataset.view = b.dataset.view;
    $$('.view-switch button').forEach((n) => n.setAttribute('aria-pressed', n === b));
    B.requestScroll();
  }));

  /* ---------- the project brief (the slip) ---------- */
  const lines = $('#slipLines'), count = $('#slipCount'), status = $('#slipStatus');
  const brand = $('#briefBrand'), deadline = $('#briefDeadline'), notes = $('#briefNotes');
  let due = ''; // the preferred deadline as YYYY-MM-DD, or nothing
  const sendBtn = $('#sendOrder'), copyBtn = $('#copyOrder'), resetBtn = $('#resetBrief');
  $('#slipDate').textContent = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());

  function stepper(line, index, delta, label, text) {
    const b = el('button', { type: 'button', text, 'aria-label': `${label} ${P.services[line.s].name}` });
    b.addEventListener('click', () => {
      line.qty = clamp(line.qty + delta, 1, line.p >= 0 ? MONTHS : LIMIT);
      render();
      // Rebuilding the list would drop keyboard focus, so hand it back.
      lines.children[index]?.querySelectorAll('.qty button')[delta > 0 ? 1 : 0]?.focus({ preventScroll: true });
    });
    return b;
  }
  function remove(index) {
    order.splice(index, 1);
    render();
    (lines.children[Math.min(index, order.length - 1)]?.querySelector('.drop') || $('#addBtn')).focus({ preventScroll: true });
    blip(300, 0.08);
  }

  // The notes box starts as one line and grows with what is typed.
  const fit = (box) => { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight + 2, 110)}px`; };
  function render() {
    lines.replaceChildren(...order.map((l, i) => {
      const s = P.services[l.s];
      const gone = el('button', { type: 'button', class: 'drop', text: '×', 'aria-label': `Remove ${s.name}` });
      gone.addEventListener('click', () => remove(i));
      // A box for notes about this one: size, theme, the words on it, anything you already know.
      const note = el('textarea', { class: 'line-note', rows: '1', maxlength: '300', placeholder: 'Notes: size, theme, text…', 'aria-label': `Notes for ${s.name}` });
      note.value = l.note || '';
      note.addEventListener('input', () => { l.note = note.value; fit(note); });
      return el('li', {},
        el('div', {}, el('b', { text: s.name }), detailOf(l) ? el('small', { text: detailOf(l) }) : ''),
        el('span', { class: 'qty' }, stepper(l, i, -1, 'One less', '−'), el('output', { text: String(l.qty) }), stepper(l, i, 1, 'One more', '+'), gone),
        note);
    }));
    if (!order.length) lines.append(el('li', { class: 'empty' }, el('img', { src: 'https://img.adhityaalba.com/blancanvas/assets-mascot-think.webp', alt: '' }), el('p', { text: 'Your brief is blank. Add a service to get started!' })));
    $$('.line-note', lines).forEach(fit);
    count.textContent = String(order.length);
    sendBtn.disabled = copyBtn.disabled = !order.length;
    resetBtn.disabled = !order.length && !brand.value && !due && !notes.value;
  }

  function addLine(s, p, qty, from) {
    const found = order.find((l) => l.s === s && l.p === p);
    const cap = p >= 0 ? MONTHS : LIMIT;
    if (found) found.qty = Math.min(found.qty + qty, cap); else order.push({ s, p, qty, note: '' });
    render();
    lines.lastElementChild?.scrollIntoView({ block: 'nearest' });
    const name = P.services[s].name;
    status.textContent = `${name}${p >= 0 ? ` (${P.packages[p].name})` : ''} added. ${order.length} selected.`;
    blip(660, 0.12);
    const r = from.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top, 28);
    $('#slip').classList.remove('printed'); void $('#slip').offsetWidth; $('#slip').classList.add('printed');
  }
  // On phones the brief sits further down, so the button itself confirms the tap.
  const addBtn = $('#addBtn');
  let confirming;
  addBtn.addEventListener('click', () => {
    addLine(service, isMonthly(P.services[service]) ? pkg : -1, amount, addBtn);
    clearTimeout(confirming);
    addBtn.firstChild.textContent = 'Added to your brief ';
    confirming = setTimeout(() => { addBtn.firstChild.textContent = 'Add to Brief '; }, 1500);
  });
  [brand, notes].forEach((f) => f.addEventListener('input', render));

  /* ---------- the message ---------- */
  const when = (iso) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00`));
  function message() {
    const out = ['Hi Blancanvas! I would like to start a project. Here is my brief:', ''];
    if (brand.value.trim()) out.push(`Brand / Business: ${brand.value.trim()}`);
    if (due) out.push(`Preferred deadline: ${when(due)}`);
    if (brand.value.trim() || due) out.push('');
    out.push('Selected services:');
    order.forEach((l, i) => {
      const s = P.services[l.s];
      const head = l.p >= 0 ? `${s.name}, ${planOf(l).name} package for ${l.qty} ${unitWord(l)}` : `${s.name} x${l.qty}`;
      out.push(`${i + 1}. ${head}`, ...needsOf(l).map((d) => `   - ${d}`));
      if ((l.note || '').trim()) out.push(`   Notes: ${l.note.trim().replace(/\s*\n\s*/g, ' ')}`);
    });
    if (notes.value.trim()) out.push('', 'Additional requirements:', notes.value.trim());
    out.push('', 'Looking forward to hearing from you. Thank you!');
    return out.join('\n');
  }

  const number = C.whatsapp.replace(/\D/g, '');
  const live = !/x/i.test(C.whatsapp) && /\d{8,}/.test(number);
  sendBtn.addEventListener('click', () => {
    if (!order.length) { status.textContent = 'Add a service first.'; return; }
    if (!live) { status.textContent = 'WhatsApp is not set up yet. Use Copy Brief and paste it into any chat.'; return; }
    // The number stays out of the page: the chat only opens on click, with the message ready but not sent.
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
    status.textContent = 'WhatsApp should open with your brief ready to send.';
  });
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message()); status.textContent = 'Brief copied. Paste it into any chat.'; }
    catch { status.textContent = 'Copying is blocked here. Use Send via WhatsApp instead.'; }
  });
  resetBtn.addEventListener('click', () => {
    order.length = 0;
    brand.value = notes.value = '';
    setDue('');
    render();
    status.textContent = 'Brief cleared.';
    blip(260, 0.1);
  });

  /* ---------- the calendar for the preferred deadline ---------- */
  const pop = $('#datePop'), grid = $('#dpGrid'), monthSel = $('#dpMonth'), yearSel = $('#dpYear');
  const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  let view = { y: 0, m: 0 }, picked = '';
  const thisYear = new Date().getFullYear();
  NAMES.forEach((n, i) => monthSel.append(el('option', { value: String(i), text: n.slice(0, 3) })));
  for (let y = thisYear; y <= thisYear + 3; y++) yearSel.append(el('option', { value: String(y), text: String(y) }));

  function setDue(value) {
    due = value;
    $('#deadlineText').textContent = value ? when(value) : 'Pick a date';
    deadline.classList.toggle('set', Boolean(value));
    render();
  }
  function drawMonth() {
    monthSel.value = String(view.m); yearSel.value = String(view.y);
    const first = new Date(view.y, view.m, 1), lead = (first.getDay() + 6) % 7; // weeks start on Monday
    const days = new Date(view.y, view.m + 1, 0).getDate(), t = today();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(el('span', { class: 'out' }));
    for (let d = 1; d <= days; d++) {
      const date = new Date(view.y, view.m, d), key = iso(date), past = date < t;
      const b = el('button', { type: 'button', text: String(d), 'aria-label': when(key), 'aria-pressed': String(key === picked) });
      if (past) b.disabled = true;
      if (key === picked) b.classList.add('on');
      if (key === iso(t)) b.classList.add('today');
      b.addEventListener('click', () => { picked = key; drawMonth(); });
      cells.push(b);
    }
    while (cells.length % 7) cells.push(el('span', { class: 'out' }));
    grid.replaceChildren(...cells);
    $('#dpPrev').disabled = view.y === thisYear && view.m <= new Date().getMonth();
  }
  const moveMonth = (delta) => {
    const d = new Date(view.y, view.m + delta, 1);
    if (d.getFullYear() < thisYear || d.getFullYear() > thisYear + 3) return;
    view = { y: d.getFullYear(), m: d.getMonth() };
    drawMonth();
  };
  deadline.addEventListener('click', () => {
    picked = due;
    const start = due ? new Date(`${due}T12:00:00`) : new Date();
    view = { y: Math.max(start.getFullYear(), thisYear), m: start.getMonth() };
    drawMonth();
    pop.showModal();
    (grid.querySelector('.on, .today:not(:disabled), button:not(:disabled)') || $('#dpNo')).focus({ preventScroll: true });
  });
  $('#dpPrev').addEventListener('click', () => moveMonth(-1));
  $('#dpNext').addEventListener('click', () => moveMonth(1));
  monthSel.addEventListener('change', () => { view.m = Number(monthSel.value); drawMonth(); });
  yearSel.addEventListener('change', () => { view.y = Number(yearSel.value); drawMonth(); });
  $('#dpOk').addEventListener('click', () => { setDue(picked); pop.close(); deadline.focus({ preventScroll: true }); blip(520, 0.1); });
  $('#dpNo').addEventListener('click', () => { pop.close(); deadline.focus({ preventScroll: true }); });
  $('#dpClear').addEventListener('click', () => { picked = ''; setDue(''); pop.close(); deadline.focus({ preventScroll: true }); });

  // The loop round "let's make it happen." is drawn the first time the line scrolls into view.
  const intro = $('#briefIntro');
  if (intro) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { intro.classList.add('drawn'); io.disconnect(); } }, { threshold: 0.8 }).observe(intro);

  show(true);
  render();
})();
