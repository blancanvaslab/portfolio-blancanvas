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

  /* ---------- choosing a service: a side panel on a computer, a dropdown on phones and tablets (css decides which one shows).
     Both are drawn from P.services and both only call pick(): `service` is the one state. Picking never adds anything to the brief. ---------- */
  const menu = $('#serviceMenu'), mark = $('.rule-mark', menu);
  const drop = $('#serviceDrop'), trigger = $('#sdTrigger'), panel = $('#sdPanel'), list = $('#sdList'), value = $('#sdValue');
  const num = (i) => String(i + 1).padStart(2, '0');
  function pick(i) {
    if (i === service) return;
    service = i; pkg = 0; amount = 1;
    show(true);
  }
  // flat, chunky icons that take the row's colour; "cut" parts are drawn in the background colour
  const GLYPHS = ['feed', 'carousel', 'story', 'banner', 'poster', 'card', 'website', 'monthly', 'custom'];   // the names of the icons below, in the same order
  const ICONS = [
    '<rect x="6" y="2" width="12" height="20" rx="3.5"/><rect class="cut" x="8.4" y="5.6" width="3.3" height="3.3" rx="1"/><rect class="cut" x="12.3" y="5.6" width="3.3" height="3.3" rx="1"/><rect class="cut" x="8.4" y="9.7" width="3.3" height="3.3" rx="1"/><rect class="cut" x="12.3" y="9.7" width="3.3" height="3.3" rx="1"/><rect class="cut" x="9.5" y="16.6" width="5" height="1.8" rx=".9"/>',
    '<rect class="soft" x="1.5" y="6" width="6.5" height="12" rx="2.2"/><rect class="soft" x="16" y="6" width="6.5" height="12" rx="2.2"/><rect x="6.5" y="3" width="11" height="18" rx="3"/><circle class="cut" cx="12" cy="9.5" r="2.4"/><rect class="cut" x="9.3" y="14" width="5.4" height="1.9" rx=".95"/>',
    '<rect x="6" y="2" width="12" height="20" rx="3.5"/><path class="cut" d="M13.4 5.6 8.6 12.6h3l-.9 5.8 4.8-7h-3z"/>',
    '<rect x="1.5" y="5" width="21" height="14" rx="3.5"/><circle class="cut" cx="7.4" cy="11.4" r="2.5"/><path class="cut" d="M3.6 16.6c.6-2 2-3 3.8-3s3.2 1 3.8 3z"/><rect class="cut" x="12.6" y="8.6" width="7" height="2.2" rx="1.1"/><rect class="cut" x="12.6" y="12.6" width="4.6" height="2.2" rx="1.1"/>',
    '<rect x="4" y="2" width="16" height="20" rx="3"/><path class="cut" d="M12 5.6l1.7 3.5 3.6 1.7-3.6 1.7L12 16l-1.7-3.5-3.6-1.7 3.6-1.7z"/><rect class="cut" x="8" y="18" width="8" height="1.8" rx=".9"/>',
    '<rect class="soft" x="1.5" y="3.5" width="16" height="11" rx="2.8"/><rect x="6.5" y="9" width="16" height="11.5" rx="2.8"/><circle class="cut" cx="11" cy="13.7" r="1.7"/><rect class="cut" x="14.2" y="12.4" width="5.6" height="1.7" rx=".85"/><rect class="cut" x="14.2" y="15.6" width="3.6" height="1.7" rx=".85"/>',
    '<rect x="1.5" y="3.5" width="21" height="17" rx="3.5"/><circle class="cut" cx="5.6" cy="7.2" r="1.1"/><circle class="cut" cx="9" cy="7.2" r="1.1"/><rect class="cut" x="4" y="10.4" width="16" height="7.4" rx="1.8"/>',
    '<rect x="2.5" y="4.5" width="19" height="17.5" rx="3.5"/><rect x="6.6" y="1.5" width="2.8" height="5.4" rx="1.4"/><rect x="14.6" y="1.5" width="2.8" height="5.4" rx="1.4"/><path class="cutl" d="m7.6 14.4 3 3 5.8-6.2" stroke-width="2.4"/>',
    '<path d="M3.5 20.5l1.1-5.2L15.2 4.7a2.2 2.2 0 0 1 3.1 0l1 1a2.2 2.2 0 0 1 0 3.1L8.7 19.4z"/><path class="cutl" d="m6.9 14.1 3 3" stroke-width="1.6"/><path d="M6 1.8l.9 2 2 .9-2 .9L6 7.6l-.9-2-2-.9 2-.9z"/>'
  ];
  const icon = (i) => {
    const ico = el('span', { class: 'rule-ico', 'aria-hidden': 'true' });
    ico.innerHTML = `<svg viewBox="0 0 24 24" focusable="false">${ICONS[GLYPHS.indexOf(P.services[i].icon)] || ''}</svg>`;
    return ico;
  };
  const rules = P.services.map((s, i) => {
    const b = el('button', { type: 'button', class: 'rule-item' }, icon(i), el('span', { text: s.name }));
    b.addEventListener('click', () => pick(i));
    menu.append(b);
    return b;
  });
  const options = P.services.map((s, i) => {
    const o = el('li', { role: 'option', tabindex: '-1', id: `sd-${i}` },
      icon(i), el('span', { text: s.name }),
      el('i', { class: 'sd-check', 'aria-hidden': 'true' }));
    o.addEventListener('click', () => { pick(i); closeDrop(true); });
    list.append(o);
    return o;
  });
  // the yellow pill slides to the chosen row; it is only measured while the panel is on screen
  function placeMark() {
    const row = rules[service];
    if (!row.offsetHeight) return;
    mark.style.height = `${row.offsetHeight}px`;
    mark.style.translate = `0 ${row.offsetTop}px`;
    if (!mark.classList.contains('set')) { void mark.offsetWidth; mark.classList.add('set'); }
  }
  if ('ResizeObserver' in window) new ResizeObserver(placeMark).observe(menu);

  /* the dropdown: opens over the page (never locks it), on the side of the trigger with more room */
  const isOpen = () => trigger.getAttribute('aria-expanded') === 'true';
  function fitDrop() {
    const r = trigger.getBoundingClientRect();
    const below = innerHeight - r.bottom - 32, above = r.top - 84 - 24;   // 32 and 24: the gap and the panel's own padding; 84: the top bar
    const up = below < Math.min(list.scrollHeight, 320) && above > below;
    drop.classList.toggle('up', up);
    list.style.maxHeight = `${Math.max(120, Math.floor(up ? above : below))}px`;
  }
  function openDrop() {
    drop.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
    fitDrop();
    const o = options[service];
    list.scrollTop = o.offsetTop - (list.clientHeight - o.offsetHeight) / 2;
    o.focus({ preventScroll: true });
    addEventListener('scroll', fitDrop, { passive: true });
    addEventListener('resize', fitDrop);
  }
  function closeDrop(refocus) {
    if (!isOpen()) return;
    drop.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    removeEventListener('scroll', fitDrop);
    removeEventListener('resize', fitDrop);
    if (refocus) trigger.focus({ preventScroll: true });
  }
  trigger.addEventListener('click', () => (isOpen() ? closeDrop(false) : openDrop()));
  trigger.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openDrop(); } });
  list.addEventListener('keydown', (e) => {
    const i = options.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); options[clamp(to, 0, options.length - 1)].focus(); }
    else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); pick(i); closeDrop(true); }
    else if (e.key === 'Tab') closeDrop(true);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); closeDrop(true); } });
  // a tap outside closes it; a swipe that scrolls the page is not a tap
  let down = null;
  addEventListener('pointerdown', (e) => { down = drop.contains(e.target) ? null : [e.clientX, e.clientY]; }, { passive: true });
  addEventListener('pointercancel', () => { down = null; }, { passive: true });
  addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10) closeDrop(false); down = null; }, { passive: true });
  window.BLAN.compact.addEventListener('change', () => closeDrop(false));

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
  /* the three preview cards take turns in front. A new service fades the old set out first and stops its timer. */
  const stage = el('div', { class: 'art-stage' }), still = matchMedia('(prefers-reduced-motion: reduce)');
  const tag = el('span', { class: 'art-tag', text: 'Concept Sample' });      // only on services whose pictures are examples, not client work
  art.append(stage, tag);
  let front = 0, spin = 0, swapTimer = 0, onScreen = true;
  const placeCards = () => {
    const n = stage.children.length;
    [...stage.children].forEach((c, i) => { c.dataset.p = n < 3 ? (i === front ? 0 : 1) : ((i - front + 4) % 3) - 1; });
  };
  const startSpin = () => {
    clearInterval(spin);
    if (still.matches || stage.children.length < 2) return;
    spin = setInterval(() => { if (document.hidden || !onScreen) return; front = (front + 1) % stage.children.length; placeCards(); }, 2800);
  };
  function swapArt(s) {
    clearInterval(spin); clearTimeout(swapTimer);
    const build = async () => {
      const cards = s.imgs.map((src) => el('img', { src, alt: '' }));
      if (s.look === 'mix') {   // every card takes the format of its picture, so the pictures are measured first
        await Promise.all(cards.map((c) => c.decode().catch(() => {})));
        if (s !== P.services[service]) return;   // another service was picked meanwhile
        cards.forEach((c) => { const r = c.naturalWidth / c.naturalHeight; c.dataset.shape = r < .68 ? 'story' : r > 1.1 ? 'web' : 'feed'; });
      }
      front = 0; tag.hidden = !s.concept; stage.dataset.look = s.look; stage.replaceChildren(...cards); placeCards(); stage.classList.remove('swap'); startSpin();
    };
    if (!stage.children.length) return build();
    stage.classList.add('swap');
    swapTimer = setTimeout(build, 260);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; }).observe(art);
  function show(newService) {
    const s = P.services[service], monthly = isMonthly(s);
    rules.forEach((b, i) => b.setAttribute('aria-pressed', i === service));
    options.forEach((o, i) => o.setAttribute('aria-selected', i === service));
    value.replaceChildren(icon(service), el('span', { text: s.name }));
    placeMark();
    if (newService || !stage.children.length) swapArt(s);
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
    const what = el('td', { class: 'what' }, ...(isMonthly(s) ? P.packages.map((p) => el('span', {}, el('b', {}, p.name, ': '), p.line)) : s.deliverables.map((d) => el('span', { text: d }))));
    what.dataset.tier = 'What you get';
    const add = el('td', { class: 'add' });
    add.dataset.tier = 'Add';
    if (isMonthly(s)) {
      P.packages.forEach((p, k) => {
        const b = el('button', { type: 'button', 'aria-label': `Add ${s.name}, ${p.name}` }, el('b', { text: p.name }), el('i', { text: '+', 'aria-hidden': 'true' }));
        b.addEventListener('click', () => addLine(i, k, 1, b));
        add.append(b);
      });
    } else {
      const b = el('button', { type: 'button', 'aria-label': `Add ${s.name} to brief` }, el('b', { text: 'Add to Brief' }), el('i', { text: '+', 'aria-hidden': 'true' }));
      b.addEventListener('click', () => addLine(i, -1, 1, b));
      add.append(b);
    }
    tbody.append(el('tr', {}, el('th', { scope: 'row' }, el('img', { class: 'icon', src: BLAN.briefIcons[s.icon][0], alt: '', loading: 'lazy', style: `--tile: ${BLAN.briefIcons[s.icon][1]}` }), el('span', { text: s.name })), what, add));
  });
  table.append(tbody);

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
  /* WhatsApp bold is one asterisk on each side. Labels, service names and package lines follow the active language through Blancanvas.lang.t (the same
     dictionary as the page); what the person typed is never translated. Indents are plain spaces. */
  function message() {
    const T = (x) => (window.Blancanvas?.lang ? window.Blancanvas.lang.t(x, 'brief') : x);
    const brandName = brand.value.trim();
    const gap = ['', ''];                                   // sections are parted by two empty lines
    const out = [`👋 *${T('Hi Blancanvas!')}*`, T('I would like to start a project. Here is my brief:')];
    if (brandName || due) {
      out.push('');
      if (brandName) out.push(`*${T('Brand / Business')}* : ${brandName}`);
      if (due) out.push(`*${T('Preferred deadline')}* : ${when(due)}`);
    }
    out.push(...gap, `*📦 ${T('Selected services')}:*`);
    order.forEach((l, i) => {
      const s = P.services[l.s], plan = planOf(l);
      const unit = l.p >= 0 ? ` ${T(unitWord(l))}` : '';
      out.push(`*${String(i + 1).padStart(2, '0')}. ${T(s.name)}${plan ? ` — ${T(plan.name)}` : ''} (x${l.qty}${unit})*`);
      out.push(`    *→ ${T('Pack Include')} ←*`, ...needsOf(l).map((d) => `    - ${T(d)}`));
      const note = (l.note || '').trim();
      if (note) out.push(...gap, `*📋 ${T('Notes')}:*`, note);
      if (i < order.length - 1) out.push(...gap);
    });
    const extra = notes.value.trim();
    if (extra) out.push(...gap, `*📝 ${T('Additional requirements')}:*`, extra);
    out.push(...gap, `${T('Looking forward to hearing from you. Thank you!')} 🙏`);
    return out.join('\n');
  }

  const number = C.whatsapp.replace(/\D/g, '');
  const live = !/x/i.test(C.whatsapp) && /\d{8,}/.test(number);
  sendBtn.addEventListener('click', () => {
    if (!order.length) { status.textContent = 'Add a service first.'; return; }
    if (!live) { status.textContent = 'WhatsApp is not set up yet. Use Copy Brief and paste it into any chat.'; return; }
    // The number stays out of the page: the chat only opens on click, with the message ready but not sent.
    // api.whatsapp.com/send is the page wa.me hands off to; wa.me itself swaps every emoji (4-byte characters) for U+FFFD on that hand-off, so the link goes there directly.
    window.open(`https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(message())}`, '_blank', 'noopener');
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

  // The loop round "let's make it happen." is drawn each time the line scrolls into view.
  B.replay($('#briefIntro'), 0.8);

  show(true);
  render();
})();
