/* The Contact us page (a travel-widget for sending an idea) and every other place contact data appears. */
(() => {
  const B = window.Blancanvas;
  const { $, el, calm, blip } = B;
  const C = BLAN.contact;
  // A value that is not ready yet is shown but never turned into a link.
  const isSoon = (v) => !v || /coming soon/i.test(v);

  // The phone number is shown with its last six digits hidden.
  const mask = (number) => {
    let hidden = 0;
    return [...number].reverse().map((ch) => (/\d/.test(ch) && hidden++ < 6 ? 'X' : ch)).reverse().join('');
  };
  // Shown in this order everywhere: Email, the first social account, WhatsApp, the other accounts. `private` channels keep their address out of the page.
  const [first, ...others] = C.socials.map((s) => ({ name: s.name, value: s.handle, href: s.url, external: true }));
  const channels = [
    { name: 'Email', value: C.email, href: `mailto:${C.email}` }, first,
    { name: 'WhatsApp', value: mask(C.whatsapp), href: `https://wa.me/${C.whatsapp.replace(/\D/g, '')}`, external: true, private: true }, ...others
  ].filter(Boolean);
  const isLive = (c) => !!c.href && !isSoon(c.value);

  const visit = (c) => window.open(c.href, '_blank', 'noopener');
  // A private channel opens from a click or the Enter key, so no address shows on hover or in the page.
  const keyed = (node) => node.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !node.hasAttribute('href')) { e.preventDefault(); node.click(); } });

  const link = (c, ...kids) => {
    const a = el(isLive(c) ? 'a' : 'span', {}, ...kids);
    if (isLive(c) && c.private) {
      a.setAttribute('role', 'link');
      a.tabIndex = 0;
      a.addEventListener('click', () => visit(c));
      keyed(a);
    } else if (isLive(c)) {
      a.href = c.href;
      if (c.external) { a.target = '_blank'; a.rel = 'noopener'; }
    }
    return a;
  };

  async function copy(text, button) {
    const label = button.dataset.label || (button.dataset.label = button.textContent);
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied!'; blip(720, 0.1); }
    catch { button.textContent = 'Copy blocked'; }
    clearTimeout(button.timer);
    button.timer = setTimeout(() => { button.textContent = label; }, 1600);
  }

  /* ---------- the widget: one channel at a time, sent by sliding the plane ---------- */
  const REST = 0.2, FAR = 0.9; // where the plane waits, and how far counts as sent

  const track = $('#send'), pill = $('#sendPill'), label = $('#sendLabel'), ticket = $('#ticket'), copyBtn = $('#copyBtn');
  let current = 0, drag = null, slid = false, landing, nudging;
  const isMail = (c) => c.name === 'Email';
  const waiting = (c) => (isMail(c) ? 'Slide to send' : 'Slide to open');
  const setPlane = (p) => track.style.setProperty('--p', p.toFixed(3));

  const tabs = channels.map((c, i) => {
    const tab = el('button', { type: 'button', text: c.name });
    if (!isLive(c)) tab.classList.add('soon');
    tab.addEventListener('click', () => show(i));
    $('#speed').append(el('li', {}, tab));
    return tab;
  });

  function show(i, animate = true) {
    current = i;
    const c = channels[i], live = isLive(c);
    clearTimeout(landing);
    clearTimeout(nudging);
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === i));
    $('#callName').textContent = c.name;
    $('#callValue').textContent = c.value;
    $('#callState').textContent = live ? 'On the line' : 'Coming soon';
    ticket.classList.toggle('soon', !live);
    track.classList.toggle('off', !live);
    track.classList.remove('sent');
    label.textContent = live ? waiting(c) : 'Not connected yet';
    ['href', 'target', 'rel', 'role', 'tabindex', 'aria-disabled'].forEach((k) => pill.removeAttribute(k));
    pill.setAttribute('aria-label', !live ? `${c.name} is not connected yet` : isMail(c) ? 'Send us an email' : `Open ${c.name}`);
    if (!live) pill.setAttribute('aria-disabled', 'true');
    else if (c.private) { pill.setAttribute('role', 'link'); pill.tabIndex = 0; }
    else {
      pill.href = c.href;
      if (c.external) { pill.target = '_blank'; pill.rel = 'noopener'; }
    }
    // copying a private channel would hand over the full address
    copyBtn.hidden = !live || !!c.private;
    copyBtn.textContent = copyBtn.dataset.label = isMail(c) ? 'Copy address' : 'Copy link';
    clearTimeout(copyBtn.timer);
    setPlane(live ? REST : 0);
    if (animate && !calm.matches) { ticket.classList.remove('flip'); void ticket.offsetWidth; ticket.classList.add('flip'); }
  }

  // The plane reaches the far end, then glides back.
  function arrive() {
    clearTimeout(landing);
    setPlane(1);
    track.classList.add('sent');
    label.textContent = 'Opening…';
    blip(660, 0.14);
    landing = setTimeout(() => show(current, false), 1500);
  }

  pill.addEventListener('pointerdown', (e) => {
    clearTimeout(nudging);
    slid = false;
    if (e.button > 0 || !isLive(channels[current])) return;
    const room = track.clientWidth - pill.offsetWidth * (1 - REST); // distance left to travel, roughly
    drag = { x: e.clientX, room: Math.max(60, room), p: REST, moved: false };
    pill.setPointerCapture(e.pointerId);
  });
  pill.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    track.classList.add('dragging');
    drag.p = Math.max(0, Math.min(1, REST + dx / drag.room));
    setPlane(drag.p);
  });
  const release = (e) => {
    if (!drag) return;
    const { moved, p } = drag;
    drag = null;
    track.classList.remove('dragging');
    if (!moved) return;
    slid = true;
    const c = channels[current];
    if (e.type === 'pointerup' && p >= FAR) {
      arrive();
      if (c.external) visit(c);
      else location.href = c.href;
    } else setPlane(REST);
  };
  pill.addEventListener('pointerup', release);
  pill.addEventListener('pointercancel', release);
  // Only sliding sends it. A click or a tap (detail > 0) just makes the plane roll forward a little and back;
  // the Enter key and screen readers, which cannot slide, still open the channel.
  const nudge = () => {
    if (calm.matches || track.classList.contains('sent')) return;
    setPlane(REST + 0.1);
    nudging = setTimeout(() => setPlane(REST), 180);
  };
  pill.addEventListener('click', (e) => {
    const c = channels[current];
    if (e.detail > 0) {
      e.preventDefault();
      if (!slid && isLive(c)) nudge();
      return;
    }
    if (!isLive(c)) return;
    arrive();
    if (c.private) visit(c);
  });
  pill.addEventListener('auxclick', (e) => e.preventDefault()); // the middle button would open the link as well
  keyed(pill);
  pill.addEventListener('dragstart', (e) => e.preventDefault());

  $('#swapBtn').addEventListener('click', () => { show((current + 1) % channels.length); blip(420, 0.08); });
  copyBtn.addEventListener('click', () => { const c = channels[current]; copy(isMail(c) ? c.value : c.href, copyBtn); });
  show(0, false);

  // The About card links to the LinkedIn profile.
  channels.filter((c) => isLive(c) && c.name.toLowerCase() === 'linkedin')
    .forEach((c) => $('#cvLinks').append(link(c, c.name, el('i', { text: '↗', 'aria-hidden': 'true' }))));


  /* ---------- where we are, and both clocks ---------- */
  // the place under TO is written in index.html ("Blancanvas"); the studio's city stands on the loading screen
  const place = $('#studioPlace');
  if (place) place.textContent = C.location;   // the loading screen may be gone already
  const face = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: C.timezone });
  const tick = () => { $('#studioTime').textContent = `${face.format(new Date()).replace(',', '')} ${C.timeLabel}`; };
  try { tick(); setInterval(tick, 1000); } catch { $('.studio-time').hidden = true; }
})();
