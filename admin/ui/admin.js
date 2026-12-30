/* The dashboard in the browser. It only shows and collects; every rule is checked again on the server (admin/server/). Texts are never put in as HTML. */
(() => {
  'use strict';
  const app = document.getElementById('app'), toasts = document.getElementById('toasts');
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k in n && !['list', 'form'].includes(k) && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
    return n;
  };
  const toast = (text, bad = false) => { const t = el('p', { class: bad ? 'toast bad' : 'toast', text }); toasts.append(t); setTimeout(() => t.remove(), bad ? 9000 : 4500); };
  const when = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  let me = null, data = null, dirty = false, leaveEditor = null;

  /* ---------- talking to the server ---------- */
  async function api(act, body, { raw = false, quiet = false, at = 'admin', whole = false, signal } = {}) {   // whole: the answer is a file
    const res = await fetch(`/api/${at}?do=${act}`, body === undefined ? { cache: 'no-store' } : { method: 'POST', signal, headers: { 'x-admin': '1', 'content-type': raw ? 'application/octet-stream' : 'application/json' }, body: raw ? body : JSON.stringify(body) })
      .catch(() => { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); });
    if (res.ok && whole) return res;
    const out = await res.json().catch(() => ({}));
    if (res.status === 401 && me && !quiet) { await signInAgain(); return api(act, body, { raw, at, whole, signal }); }   // the session ended: what is on screen stays
    if (!res.ok) throw Object.assign(new Error(out.error || 'Terjadi kesalahan'), { status: res.status });
    return out;
  }
  const safely = (fn, button) => async (...a) => {
    if (button?.disabled) return;
    if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
    try { await fn(...a); } catch (e) { toast(e.message, true); } finally { if (button) { button.disabled = false; button.removeAttribute('aria-busy'); } }
  };
  const btn = (text, fn, cls = '', props = {}) => { const b = el('button', { type: 'button', class: `btn ${cls}`, ...props }, text); b.addEventListener('click', safely((e) => fn(e, b), b)); return b; };
  const about = (before, name) => [`${before} `, el('span', { class: 'which', text: name }), '?'];   // a question about one project: its name stands out
  function ask(title, body, yes, danger = false, no = 'Batal') {
    return new Promise((done) => {
      const d = el('dialog', { class: 'ask' }, el('h2', {}, title), ...[body].flat().map((b) => (typeof b === 'string' ? el('p', { text: b }) : b)),
        el('div', { class: 'row end' }, el('button', { type: 'button', class: 'btn', text: no, onclick: () => d.close('') }), el('button', { type: 'button', class: `btn ${danger ? 'danger' : 'main'}`, text: yes, onclick: () => d.close('yes') })));
      d.addEventListener('close', () => { d.remove(); done(d.returnValue === 'yes'); });
      document.body.append(d); d.showModal();
    });
  }
  /* A dropdown that opens under its field, in the look of "Proyek baru" (the system's own menu covers the field on a Mac).
     Works like a select: arrows, Home, End, Enter, Escape, or typing the first letters. */
  let choices = 0;
  function choice(label, options, value, pick, hint) {
    const id = `choice-${++choices}`;
    let now = Math.max(0, options.findIndex(([v]) => v === value)), at = now, typed = '', last = 0;
    const shown = el('span', { class: 'choice-now', id: `${id}-now`, text: options[now][1] });
    const items = options.map(([v, t], i) => el('li', { id: `${id}-${i}`, role: 'option', 'aria-selected': String(i === now), 'data-value': v, text: t, onpointermove: () => aim(i), onclick: () => take(i) }));
    const list = el('ul', { class: 'choice-list', role: 'listbox', id: `${id}-list`, 'aria-labelledby': `${id}-label`, hidden: true, onmousedown: (e) => e.preventDefault() }, items);   // the field keeps the focus
    const aim = (i, show) => { at = i; items.forEach((x, n) => x.classList.toggle('at', n === i)); b.setAttribute('aria-activedescendant', items[i].id); if (show) items[i].scrollIntoView({ block: 'nearest' }); };
    const open = (on) => { list.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) { list.scrollIntoView({ block: 'nearest' }); aim(now, true); } else b.removeAttribute('aria-activedescendant'); };
    const take = (i) => { open(false); if (i === now) return; items[now].setAttribute('aria-selected', 'false'); now = i; items[i].setAttribute('aria-selected', 'true'); shown.textContent = options[i][1]; pick(options[i][0]); };
    const keys = (e) => {
      const shut = list.hidden, end = items.length - 1, k = e.key;
      if (e.metaKey || e.ctrlKey) return;
      if (k === 'ArrowDown' || k === 'ArrowUp') { if (shut) open(true); else aim(Math.min(end, Math.max(0, at + (k === 'ArrowDown' ? 1 : -1))), true); }
      else if (k === 'Enter' || (k === ' ' && !typed)) { if (shut) open(true); else take(at); }
      else if (!shut && (k === 'Home' || k === 'End')) aim(k === 'Home' ? 0 : end, true);
      else if (!shut && k === 'Escape') open(false);
      else if (k.length === 1) {
        typed = (Date.now() - last > 700 ? '' : typed) + k.toLowerCase(); last = Date.now();
        const hit = options.findIndex(([, t]) => t.toLowerCase().startsWith(typed));
        if (hit >= 0) { if (shut) open(true); aim(hit, true); }
        setTimeout(() => { if (Date.now() - last >= 700) typed = ''; }, 720);
      } else return;
      e.preventDefault();
    };
    const b = el('button', { type: 'button', class: 'choice-field', id, role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${id}-list`, 'aria-labelledby': `${id}-label ${id}-now`,
      onclick: () => { b.focus(); open(list.hidden); }, onblur: () => open(false), onkeydown: keys }, shown);
    return el('div', { class: 'field' }, hint ? el('div', { class: 'label-row' }, el('label', { for: id, id: `${id}-label` }, el('span', { text: label })), tip(label, hint)) : el('label', { for: id, id: `${id}-label` }, el('span', { text: label })), el('div', { class: 'choice' }, b, list));
  }
  /* A small "i" beside a name, with what there is to explain: on hover, on focus, and on a tap. The text is placed by hand, so no edge of the screen or of a popup cuts it off. */
  let tips = 0, shown = null;
  function tip(about, ...lines) {
    const id = `tip-${++tips}`;
    let pinned = false;
    const show = () => {
      if (shown && shown !== root) shown.hide();
      shown = root; root.classList.add('open'); b.setAttribute('aria-expanded', 'true');
      const at = b.getBoundingClientRect(), w = text.offsetWidth, h = text.offsetHeight, up = at.top - h - 10;
      text.style.left = `${Math.max(12, Math.min(at.left - 10, document.documentElement.clientWidth - w - 12))}px`;
      text.style.top = `${up >= 8 ? up : at.bottom + 10}px`;
    };
    const hide = () => { pinned = false; if (shown === root) shown = null; root.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); };
    const b = el('button', { type: 'button', class: 'tip-dot', 'aria-label': `Penjelasan ${about}`, 'aria-expanded': 'false', 'aria-describedby': id,
      onclick: () => { if (pinned) hide(); else { pinned = true; show(); } }, onfocus: () => { if (b.matches(':focus-visible')) show(); }, onblur: hide,
      onkeydown: (e) => { if (e.key === 'Escape' && shown === root) { e.preventDefault(); e.stopPropagation(); hide(); } } });
    const text = el('div', { class: 'tip-text', role: 'tooltip', id }, lines.map((t) => el('p', {}, t)));
    const root = el('div', { class: 'tip', onpointerenter: (e) => { if (e.pointerType === 'mouse') show(); }, onpointerleave: (e) => { if (e.pointerType === 'mouse' && !pinned) hide(); } }, b, text);
    root.hide = hide;
    return root;
  }
  document.addEventListener('pointerdown', (e) => { if (shown && !shown.contains(e.target)) shown.hide(); });
  document.addEventListener('scroll', () => shown?.hide(), { capture: true, passive: true });
  const heading = (tag, title, ...lines) => (lines.some(Boolean) ? el('div', { class: 'label-row' }, el(tag, { text: title }), tip(title, ...lines)) : el(tag, { text: title }));
  /* the name of a field above its input; with something to explain, the "i" stands beside the label, not inside it */
  let named = 0;
  const labelled = (label, input, hint, more) => {
    const name = el('span', {}, label, more);
    if (!hint) return [el('label', {}, name, input)];
    input.id ||= `field-${++named}`;
    return [el('div', { class: 'label-row' }, el('label', { for: input.id }, name), tip(label, hint)), input];
  };
  const mark = () => el('span', { class: 'brand' }, el('span', { class: 'wm', role: 'img', 'aria-label': 'blancanvas' }), el('b', { text: 'Dashboard' }));

  /* ---------- sign-in and setup ---------- */
  const line = (label, props, hint) => { const input = el('input', { required: true, ...props }); return { input, node: el('label', { class: 'field' }, el('span', { text: label }), input, hint && el('small', { text: hint })) }; };
  function signForm(done) {
    const u = line('Username', { name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' }), p = line('Password', { type: 'password', name: 'password', autocomplete: 'current-password' });
    const c = line('Kode authenticator', { name: 'code', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false', maxlength: '24' }, 'Enam angka dari aplikasi authenticator. Ponsel hilang? Isi satu recovery code.');
    const note = el('p', { class: 'wrong', role: 'alert' }), go = el('button', { class: 'btn main wide', text: 'Masuk' });
    return el('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault(); note.textContent = ''; go.disabled = true;
      try {
        const out = await api('login', { username: u.input.value, password: p.input.value, code: c.input.value }, { quiet: true });
        if (out.recoveryLeft !== undefined) toast(`Masuk dengan recovery code. Sisa ${out.recoveryLeft} kode.`);
        await done();
      } catch (x) { note.textContent = x.message; c.input.value = ''; c.input.focus(); } finally { go.disabled = false; }
    } }, u.node, p.node, c.node, note, go);
  }
  let again = null;
  function signInAgain() {
    again ??= new Promise((done) => {
      const d = el('dialog', { class: 'ask' }, el('h2', { text: 'Sesi berakhir' }), el('p', { text: 'Masuk lagi untuk melanjutkan. Isian di halaman ini tetap ada.' }), signForm(async () => { again = null; d.close(); d.remove(); done(); }));
      d.addEventListener('cancel', (e) => e.preventDefault());
      document.body.append(d); d.showModal();
    });
    return again;
  }
  /* the line at the bottom, with the hand-drawn loop of the website's footer; it is drawn again every time the line comes into view */
  const seen = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('drawn', e.isIntersecting)), { threshold: .6 });
  function sign() {
    const make = (tag, props) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); return n; };
    const ring = make('svg', { viewBox: '0 0 200 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    ring.append(make('path', { pathLength: '1', d: 'M30 9C62 -1 150 0 182 14c20 10 14 33-24 42C118 65 52 62 22 48 -2 36 4 14 44 6c34-6 98-4 130 6 22 7 24 22-4 31' }));
    const words = el('span', {}, 'Nothing’s free', ring);
    seen.disconnect(); seen.observe(words);
    return el('footer', { class: 'sign' }, 'Built on ideas, powered by effort. ', words, ', dude! - ', el('i', { text: 'blancanvas' }));
  }
  const gate = (...kids) => app.replaceChildren(el('main', { class: 'gate' }, el('div', { class: 'card' }, mark(), ...kids), sign()));
  function setupView() {
    const t = line('Kode setup', { type: 'password', autocomplete: 'off' }, /^(localhost|127\.)/.test(location.hostname) ? 'Nilai ADMIN_SETUP_TOKEN di file .env.local.' : 'Nilai ADMIN_SETUP_TOKEN yang kamu simpan di Vercel.');
    const a = line('Password baru', { type: 'password', autocomplete: 'new-password', minlength: '12', maxlength: '200' }, 'Minimal 12 karakter. Pakai password yang belum pernah dipakai di tempat lain.'), b = line('Ulangi password', { type: 'password', autocomplete: 'new-password' });
    const note = el('p', { class: 'wrong', role: 'alert' }), go = el('button', { class: 'btn main wide', text: 'Lanjut' });
    gate(el('h1', { text: 'Setup akun owner' }), el('p', { class: 'soft', text: 'Langkah 1 dari 3. Username kamu: alfianrhmnsyah' }), el('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault(); note.textContent = '';
      if (a.input.value !== b.input.value) { note.textContent = 'Kedua password belum sama.'; return; }
      go.disabled = true;
      try { scan(t.input.value, await api('setup-start', { token: t.input.value, password: a.input.value })); } catch (x) { note.textContent = x.message; } finally { go.disabled = false; }
    } }, el('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'alfianrhmnsyah', class: 'sr', tabindex: '-1', 'aria-hidden': 'true', readonly: '' }), t.node, a.node, b.node, note, go));
  }
  function scan(token, { ticket, secret, qr }) {
    const c = line('Kode dari aplikasi', { inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9 ]{6,7}', maxlength: '7' }), note = el('p', { class: 'wrong', role: 'alert' }), go = el('button', { class: 'btn main wide', text: 'Selesaikan setup' });
    gate(el('h1', { text: 'Scan QR' }), el('p', { class: 'soft', text: 'Langkah 2 dari 3. Buka Google Authenticator, 1Password, atau aplikasi sejenis, lalu scan kode ini.' }),
      el('img', { class: 'qr', src: qr, alt: 'Kode QR untuk aplikasi authenticator', width: '220', height: '220' }), el('details', {}, el('summary', { text: 'Tidak bisa scan?' }), el('p', { class: 'soft', text: 'Masukkan kunci ini secara manual:' }), el('code', { class: 'key', text: secret })),
      el('form', { class: 'stack', onsubmit: async (e) => {
        e.preventDefault(); note.textContent = ''; go.disabled = true;
        try { codes((await api('setup-finish', { token, ticket, code: c.input.value })).recovery); } catch (x) { note.textContent = x.message; c.input.select(); } finally { go.disabled = false; }
      } }, c.node, note, go));
    c.input.focus();
  }
  function codes(list) {
    const text = `Recovery codes Dashboard Blancanvas\nSetiap kode hanya bisa dipakai satu kali.\n\n${list.join('\n')}\n`, ok = el('button', { type: 'button', class: 'btn main wide', text: 'Masuk ke dashboard', disabled: true, onclick: () => begin() });
    gate(el('h1', { text: 'Simpan recovery codes' }), el('p', { class: 'soft', text: 'Langkah 3 dari 3. Kode ini hanya tampil sekali. Pakai salah satunya kalau ponselmu hilang.' }), el('ul', { class: 'codes' }, list.map((c) => el('li', {}, el('code', { text: c })))),
      el('div', { class: 'row' }, btn('Salin', async () => { await navigator.clipboard.writeText(text); toast('Recovery codes disalin'); }), btn('Unduh .txt', () => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: 'blancanvas-recovery-codes.txt' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); })),
      el('label', { class: 'check' }, el('input', { type: 'checkbox', onchange: (e) => { ok.disabled = !e.target.checked; } }), 'Sudah kusimpan di tempat aman'), ok);
  }

  /* ---------- the frame of the dashboard ---------- */
  const STATUS = { draft: 'Draft', published: 'Published', archived: 'Archived' };
  const CHANGE = { new: 'Proyek baru', save: 'Ada perubahan', archive: 'Akan diarsipkan', restore: 'Akan dipulihkan', delete: 'Akan dihapus' };
  const RUNNING = ['commit', 'pr', 'confirm', 'checks', 'merge', 'merged'];
  const running = () => data?.job && RUNNING.includes(data.job.state);
  const JOB = { commit: 'Menyimpan perubahan', pr: 'Menyiapkan rilis', confirm: 'Butuh konfirmasimu', checks: 'Sedang diperiksa', merge: 'Siap dirilis', merged: 'Sebentar lagi tayang', live: 'Sudah tayang', failed: 'Gagal dipublish', stopped: 'Dihentikan' };
  const go = (hash) => { location.hash = hash; };
  function frame(...kids) {
    const j = data?.job, waiting = data ? [...data.projects, ...data.sections].filter((p) => p.change).length : 0;
    const news = () => j && (running() || j.state === 'failed') ? el('i', { class: `dot ${j.state}`, title: JOB[j.state] }) : waiting ? el('em', { class: 'num', text: String(waiting) }) : '';
    // on phones the links sit in a menu behind one button; on wider screens they stand in the bar
    const menu = el('button', { type: 'button', class: 'menu-btn', 'aria-label': 'Menu', 'aria-expanded': 'false', 'aria-controls': 'links', onclick: () => shut(menu.getAttribute('aria-expanded') === 'true') }, el('span', { class: 'bars', 'aria-hidden': 'true' }), news());
    const shut = (yes) => { menu.setAttribute('aria-expanded', String(!yes)); };
    app.replaceChildren(el('header', { class: 'top', onkeydown: (e) => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { shut(true); menu.focus(); } } }, el('a', { href: '#/', class: 'home' }, mark()), menu, el('div', { class: 'links', id: 'links' },
      el('nav', { 'aria-label': 'Utama' }, el('a', { href: '#/', 'aria-current': /^#\/(p\/|new\/|$)/.test(location.hash || '#/') ? 'page' : null, text: 'Projects' }),
        Object.keys(me.sections).length > 0 && el('a', { href: '#/content', 'aria-current': /^#\/content/.test(location.hash) ? 'page' : null, text: 'Konten' }),
        el('a', { href: '#/publish', 'aria-current': location.hash === '#/publish' ? 'page' : null }, 'Publish', news()),
        el('a', { href: '#/indexing', 'aria-current': location.hash === '#/indexing' ? 'page' : null, text: 'Indexing' })),
      btn('Keluar', async () => { if (!await (dirty ? ask('Keluar tanpa menyimpan?', 'Perubahan di editor belum disimpan dan akan hilang.', 'Keluar', true, 'Tidak') : ask('Yakin mau keluar?', 'Untuk masuk lagi, kamu perlu password dan kode authenticator.', 'Keluar', true, 'Tidak'))) return; await api('logout', {}); dirty = false; clearTimeout(timer); clearTimeout(indexTimer); location.replace('/admin'); }, 'quiet'))), el('main', {}, ...kids), sign());
  }
  const refresh = async () => { data = await api('list'); return data; };

  /* ---------- the list ---------- */
  const look = { q: '', cat: '', status: '' }, phone = matchMedia('(max-width: 760px)');
  let saved = '';   // the project that was just saved: the list always shows it, whatever the filters were
  async function listView() {
    if (!data) frame(el('p', { class: 'boot', text: 'Memuat proyek…' }));
    await refresh();
    const q = () => look.q.trim().toLowerCase(), fits = (p) => (!look.cat || p.category === look.cat) && (!look.status || p.status === look.status) && (!q() || `${p.title} ${p.sector} ${p.slug} ${me.categories[p.category]}`.toLowerCase().includes(q()));
    if (data.projects.some((p) => p.id === saved && !fits(p))) Object.assign(look, { q: '', cat: '', status: '' });
    saved = '';
    const rows = el('ul', { class: 'rows' }), count = el('p', { class: 'soft', role: 'status' });
    const made = new Map(), rowOf = (p) => made.get(p.id) || made.set(p.id, row(p)).get(p.id);   // a filter shows the same rows again, their pictures already loaded
    const draw = () => {
      const room = scrollY > 0 ? innerHeight - rows.getBoundingClientRect().top : 0;   // a shorter list must not pull a scrolled page up
      const list = data.projects.filter(fits)
        .sort((a, b) => (b.change ? 1 : 0) - (a.change ? 1 : 0) || (a.change && b.change ? b.at.localeCompare(a.at) : 0));
      count.textContent = `${list.length} proyek`;
      rows.replaceChildren(...(list.length ? list.map(rowOf) : [el('li', { class: 'empty' }, el('p', { text: data.projects.length ? 'Tidak ada proyek yang cocok dengan filter ini.' : 'Belum ada proyek.' }), (look.q || look.cat || look.status) && btn('Hapus filter', () => { Object.assign(look, { q: '', cat: '', status: '' }); listView(); }))]));
      rows.style.minHeight = room > 0 ? `${room}px` : '';
    };
    // on phones a filter is a dropdown, on wider screens a row of buttons
    const tabs = (name, all, options) => phone.matches ? choice(all, [['', `Semua ${all.toLowerCase()}`], ...options], look[name], (v) => { look[name] = v; draw(); }) : el('div', { class: `seg by-${name}`, role: 'group', 'aria-label': all }, [['', 'Semua'], ...options].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(look[name] === k), text: t, onclick: (e) => { look[name] = k; e.target.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target))); draw(); } })));
    const menu = el('details', { class: 'pick' }, el('summary', { class: 'btn main', text: 'Proyek baru' }), el('div', {}, Object.entries(me.categories).map(([k, t]) => el('a', { href: `#/new/${k}`, text: t }))));
    const filters = el('div', { class: 'tools filters' });
    frame(el('div', { class: 'head' }, el('h1', { text: 'Projects' })),
      !data.git && el('p', { class: 'note', text: 'GitHub App belum terhubung. Draft dan preview bisa dipakai, Publish belum aktif.' }),
      el('div', { class: 'tools' }, el('input', { type: 'search', placeholder: 'Cari nama, industry, atau alamat', 'aria-label': 'Cari proyek', value: look.q, oninput: (e) => { look.q = e.target.value; draw(); } }), menu), filters, count, rows);
    const fill = () => filters.replaceChildren(tabs('status', 'Status', Object.entries(STATUS)), tabs('cat', 'Kategori', Object.entries(me.categories)));
    fill(); phone.onchange = fill;
    draw();
  }
  const BIN = 'M134 60 144 30Q154 0 186 0H264Q296 0 306 30L316 60H405Q450 60 450 105V135Q450 150 435 150H20Q0 150 0 130V105Q0 60 45 60ZM166 60H284L278 41Q275 30 263 30H187Q175 30 172 41Z'
    + 'M34 182H416L392 470Q387 512 348 512H102Q63 512 58 470ZM120 227V437a15 15 0 0 0 30 0V227a15 15 0 0 0-30 0ZM210 227V437a15 15 0 0 0 30 0V227a15 15 0 0 0-30 0ZM300 227V437a15 15 0 0 0 30 0V227a15 15 0 0 0-30 0Z';
  function bin() {
    const make = (tag, props) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); return n; };
    const svg = make('svg', { viewBox: '0 0 450 512', 'aria-hidden': 'true' });
    svg.append(make('path', { d: BIN, 'fill-rule': 'evenodd' }));
    return svg;
  }
  /* line icons for the buttons of a project; each stands next to its word */
  const ICONS = { edit: ['M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8.5 19 4 20z', 'M14 6.5l3.5 3.5'], eye: ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
    archive: ['M3 4h18v5H3z', 'M5 9v11h14V9', 'M10 13h4'], pictures: ['M8 3h13v13H8z', 'M16 20H4V8'], back: ['M4 9h10a6 6 0 0 1 0 12H8', 'M8.5 4.5 4 9l4.5 4.5'],
    camera: ['M3 7.5h4L8.8 5h6.4L17 7.5h4V19H3z', 'M12 9.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z'], down: ['M12 4v11', 'M7.5 11 12 15.5 16.5 11', 'M4 20h16'] };
  function icon(name) {
    const make = (tag, props) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); return n; };
    const svg = make('svg', { viewBox: '0 0 24 24', class: 'line', 'aria-hidden': 'true' });
    svg.append(...ICONS[name].map((d) => make('path', { d })));
    return svg;
  }
  const chip = (p) => el('span', { class: `chip ${p.status}`, text: STATUS[p.status] });
  /* an industry is stored in any capitals; the list always reads "Food and Beverage" */
  const calm = (t) => t.trim().split(/\s+/).map((w, i) => (/.&./.test(w) ? w.toUpperCase() : i && /^(and|dan|of|for|the)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
  function row(p) {
    const does = (sign, text, title, fn) => btn([icon(sign), text], fn, 'soft-btn', { title });
    const act = p.status === 'archived' ? (p.change === 'restore' ? does('back', 'Batal restore', 'Biarkan proyek ini di arsip', () => change(p, 'archive')) : does('back', 'Restore', 'Tampilkan lagi di website', () => change(p, 'restore')))
      : p.change === 'archive' ? does('back', 'Batal arsip', 'Biarkan proyek ini tampil di website', () => change(p, 'restore')) : does('archive', 'Archive', 'Sembunyikan dari website tanpa menghapusnya', () => change(p, 'archive'));
    const look = does('eye', 'Preview', 'Lihat tampilannya di website', () => previewBox(p.id, p.category));
    return el('li', { class: 'project' }, el('a', { class: 'thumb', href: `#/p/${p.id}`, tabindex: '-1', 'aria-hidden': 'true' }, p.thumb && el('img', { src: p.thumb, alt: '', loading: 'lazy', decoding: 'async' }), p.count > 0 && el('b', { class: 'many', title: `${p.count} gambar` }, icon('pictures'), String(p.count))),
      el('div', { class: 'info' }, el('a', { class: 'name', href: `#/p/${p.id}`, text: p.title }), p.sector && el('p', { class: 'soft', text: calm(p.sector) }),
        el('p', { class: 'marks' }, el('span', { class: `chip kind-${p.category}`, text: me.categories[p.category] }), chip(p), p.change && el('span', { class: `chip ${p.change === 'delete' ? 'clash' : 'change'}`, text: CHANGE[p.change] }), p.clash && el('span', { class: 'chip clash', text: 'Berubah di develop' }), p.waiting && !p.change && el('span', { class: 'chip change', text: 'Di develop, belum live' }), p.change && el('small', { class: 'soft', text: when(p.at) }))),
      el('div', { class: 'row acts' }, ...(p.change === 'delete' ? [look, does('back', 'Batal hapus', 'Jangan hapus proyek ini', () => keepProject(p))] : [el('a', { class: 'btn soft-btn', href: `#/p/${p.id}`, title: 'Ubah isi proyek' }, icon('edit'), 'Edit'), look, act, btn(bin(), () => remove(p), 'soft-btn danger-text icon', { 'aria-label': `Hapus ${p.title}`, title: 'Hapus' })])));
  }
  /* never at once: the owner is asked first, and a published project also waits for Publish */
  async function remove(p) {
    const draft = p.status === 'draft' && p.change === 'new' || p.shelved;
    if (!await ask(about('Yakin hapus', p.title), draft ? 'Draft ini belum pernah terbit. Teks dan gambarnya langsung dihapus permanen.'
      : ['Situs belum berubah sampai kamu menekan Publish. Sebelum itu, penghapusan masih bisa dibatalkan.', `Setelah dipublish, proyek hilang dari situs dan dashboard.${p.status === 'archived' ? '' : ' Kalau hanya mau menyembunyikannya, pakai Archive.'}`], 'Hapus', true, 'Tidak')) return;
    await api('delete', { id: p.id });
    toast(draft ? 'Draft dihapus' : 'Ditandai untuk dihapus. Tekan Publish supaya berlaku di situs.');
    await listView();
  }
  async function keepProject(p) {
    await api('undelete', { id: p.id });
    toast(`${p.title} batal dihapus`);
    await listView();
  }
  async function change(p, action) {
    if (action === 'archive' && !p.shelved && p.status === 'published' && !await ask(about('Arsipkan', p.title), 'Proyek hilang dari situs setelah perubahan ini dipublish. Data dan gambarnya tetap tersimpan dan bisa dipulihkan.', 'Arsipkan')) return;
    await api(action, { id: p.id });
    toast(p.status === 'draft' || p.shelved ? (action === 'archive' ? 'Draft disimpan di arsip dashboard' : 'Draft dipulihkan') : 'Tersimpan. Tekan Publish supaya berlaku di situs.');
    await listView();
  }

  /* ---------- the preview ---------- */
  function previewBox(id, category) {
    const shot = el('iframe', { title: 'Preview', class: 'shot' }), stage = el('div', { class: 'stage' }, shot);
    let view = 'detail', phone = innerWidth < 700;
    const seg = (options, now, pick) => el('div', { class: 'seg', role: 'group' }, options.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(k === now), text: t, onclick: (e) => { e.target.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target))); pick(k); } })));
    const fit = () => {   // the page is drawn at a real screen size and scaled down to the space there is
      const w = phone ? 390 : 1440, h = phone ? 844 : 900, k = Math.min(1, (stage.clientWidth - 24) / w, (stage.clientHeight - 24) / h);
      Object.assign(shot.style, { width: `${w}px`, height: `${h}px`, transform: `translate(-50%, -50%) scale(${k})` });
    };
    const load = () => { fit(); shot.src = `/api/admin?do=preview&id=${encodeURIComponent(id)}&view=${view}&t=${Date.now()}`; };
    const d = el('dialog', { class: 'preview', 'aria-label': 'Preview' }, el('header', {}, seg(category ? [['detail', 'View Detail'], ['catalog', me.categories[category]], ['home', 'Beranda']] : [['detail', 'Beranda']], view, (k) => { view = k; load(); }), seg([['d', 'Desktop'], ['m', 'HP']], phone ? 'm' : 'd', (k) => { phone = k === 'm'; load(); }), btn('Tutup', () => d.close())), stage);
    const watch = new ResizeObserver(fit); watch.observe(stage);
    d.addEventListener('close', () => { watch.disconnect(); d.remove(); });
    document.body.append(d); d.showModal(); load();
  }

  /* ---------- the editor ---------- */
  const slugOf = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  const fresh = (category) => (category === 'web' ? { category, slug: '', title: '', live: '', description: '', files: [], tr: {} }
    : { category, slug: '', title: '', sector: '', ...(category === 'feed' ? { showcase: false } : {}), folder: 'assets/projects/new/', cover: '', posts: [], sizes: {}, spark: '', mess: '', magic: '', description: '', tools: [], remarks: '', details: {}, tr: {} });
  const plain = (t) => t.replace(/\s+/g, ' ').trim();
  const base = (path) => decodeURI(path).split('/').pop();

  async function editView(id, category) {
    if (!data) await refresh();
    const got = id ? await api(`project&id=${encodeURIComponent(id)}`) : { entry: fresh(category), uploads: {}, pictures: {}, rev: 0, isNew: true };
    const { entry, uploads, pictures } = got, info = data.projects.find((p) => p.id === id);
    if (info?.change === 'delete') {
      dirty = false;
      return frame(el('div', { class: 'head' }, el('div', {}, el('a', { class: 'back', href: '#/', text: '← Projects' }), el('h1', { text: info.title }))),
        el('div', { class: 'note bad' }, el('p', { text: 'Proyek ini akan dihapus dari situs setelah dipublish. Batalkan dulu kalau mau mengeditnya.' }), el('div', { class: 'row' }, btn('Batal hapus', async () => { await api('undelete', { id }); toast(`${info.title} batal dihapus`); await refresh(); await editView(id); }))));
    }
    const web = entry.category === 'web', story = entry.category === 'story';
    let rev = got.rev, slugTouched = !!entry.slug, edits = 0;
    dirty = false;
    const touch = () => { dirty = true; edits++; state.textContent = 'Belum disimpan'; };
    const state = el('span', { class: 'soft', role: 'status', text: info?.change ? `Draft tersimpan ${when(info.at)}` : id ? 'Sama dengan versi terbit' : '' });

    /* one text with its Indonesian version. The Indonesian text belongs to the field, so it stays when the English is edited. */
    const pairs = new Map();
    /* a reminder beside the name of a field: what to write there */
    const ASK = { spark: 'mau bikin apa, dan kenapa?', mess: 'apa yang susah dipecahkan?', magic: 'solusinya apa, dan efeknya?' };
    function words(holder, key, label, { area = false, max = 1500, hint = '', on } = {}) {
      const pair = { label, en: () => holder[key] || '', id: entry.tr?.[plain(holder[key] || '')] || '' };
      pairs.set(`${pairs.size}`, pair);
      const make = (value, input, props = {}) => el(area ? 'textarea' : 'input', { maxlength: String(max), ...(area ? { rows: '3' } : { type: 'text' }), oninput: (e) => { input(e.target.value); touch(); grow(e.target); }, ...props });
      const en = make(0, (v) => { holder[key] = v; on?.(v); }), idn = make(0, (v) => { pair.id = v; }, { lang: 'id', placeholder: 'Kosong: teks Inggris yang tampil' });
      en.value = holder[key] || ''; idn.value = pair.id;
      const node = el('div', { class: 'field' }, labelled(label, en, hint, ASK[key] && el('span', { class: 'recall', text: ` (${ASK[key]})` })), el('label', { class: 'idn' }, el('span', { text: `${label}, bahasa Indonesia` }), idn));
      node.forget = () => { pair.off = true; };
      return node;
    }
    const grow = (t) => { if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; } };
    const simple = (label, value, set, props = {}, hint) => el('div', { class: 'field' }, labelled(label, el('input', { type: 'text', ...props, value: value || '', oninput: (e) => { set(e.target.value); touch(); } }), hint));
    /* the language switch sits on every box with texts to translate; they all move together */
    const langs = [];
    let withId = false;
    function langSwitch() {
      const seg = el('div', { class: 'seg by-lang', role: 'group', 'aria-label': 'Bahasa teks' }, [[false, 'English'], [true, '+ Indonesia']].map(([on, t]) => el('button', { type: 'button', 'aria-pressed': String(on === withId), text: t, onclick: (e) => {
        const was = e.target.getBoundingClientRect().top;
        withId = on;
        form.classList.toggle('with-id', on);
        for (const s of langs) [...s.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === on)));
        form.querySelectorAll('textarea').forEach(grow);
        scrollBy(0, e.target.getBoundingClientRect().top - was);   // fields opened above it: the switch stays under the finger
      } })));
      langs.push(seg);
      return seg;
    }
    const textBox = (title, ...kids) => el('section', { class: 'box' }, el('div', { class: 'box-head' }, el('h2', { text: title }), langSwitch()), ...kids);
    const box = (title, hint, ...kids) => el('section', { class: 'box' }, heading('h2', title, hint), ...kids);

    /* ---- the basics ---- */
    const slugInput = el('input', { type: 'text', value: entry.slug, maxlength: '60', autocapitalize: 'none', spellcheck: 'false', oninput: (e) => { entry.slug = e.target.value; slugTouched = true; showLink(); touch(); } });
    const paths = { feed: '/feed-works/', story: '/story-works/', web: '/web-works/' };
    const slugLink = el('small', {}), slugWarn = el('div', { role: 'status' }), showLink = () => {
      slugLink.textContent = `Link proyek: blancanvas.id${paths[entry.category]}${entry.slug || '…'}`;
      const moved = !!got.address && entry.slug !== got.address;   // a published address that changes: said once, right under the field
      if (moved !== !!slugWarn.firstChild) slugWarn.replaceChildren(...(moved ? [el('div', { class: 'note slug-note' }, el('p', {}, el('b', { text: 'Link lama akan mati. ' }), `Setelah dipublish, blancanvas.id${paths[entry.category]}${got.address} tidak bisa dibuka lagi. Kirim link baru ke semua orang yang sudah menerima link lama.`))] : []));
    };
    slugInput.id = 'slug'; showLink();
    /* Industry: one of the four main ones, or Other: typed by hand and never added to the list. Always in capitals; a project that is only opened keeps what it has. */
    function industryField() {
      const now = (entry.sector || '').trim().toUpperCase(), known = ['COFFEE AND BEVERAGE', 'FOOD AND BEVERAGE', 'ONLINE GAMES', 'RE-COMMERCE'], byHand = !!now && !known.includes(now);
      const own = el('input', { type: 'text', class: 'caps', maxlength: '80', autocapitalize: 'characters', placeholder: 'Contoh: FASHION', value: byHand ? now : '', oninput: (e) => {
        const t = e.target, at = t.selectionStart, big = t.value.toUpperCase();
        if (!e.isComposing && big !== t.value) { t.value = big; t.setSelectionRange(at, at); }   // the caret stays where the owner is typing
        entry.sector = big.trim(); touch();
      } });
      const other = el('label', { class: 'field', hidden: !byHand }, el('span', { text: 'Tulis industry' }), own);
      const pick = (v) => { const more = v === '+'; other.hidden = !more; entry.sector = more ? own.value.trim().toUpperCase() : v; touch(); if (more) own.focus(); };
      return [choice('Industry', [['', 'Pilih industry'], ...known.map((s) => [s, s]), ['+', 'Other (isi sendiri)']], byHand ? '+' : now, pick), other];
    }
    const full = (v) => (/^[a-z]+:/i.test(v.trim()) ? v.trim() : `https://${v.trim()}`);   // a link pasted without https://
    const basics = box('Informasi proyek', '',
      words(entry, 'title', 'Project Name', { max: 120, on: (v) => { if (got.isNew && !slugTouched) { entry.slug = slugOf(v); slugInput.value = entry.slug; showLink(); } } }),
      !web && industryField(),
      simple(web ? 'Alamat website' : 'Link sosmed atau website klien (opsional)', entry.live, (v) => { if (v.trim()) entry.live = full(v); else delete entry.live; },
        { type: 'url', placeholder: web ? 'https://' : 'https://www.instagram.com/namaklien', maxlength: '400' }, web ? 'Dibuka langsung di View Detail.' : 'Akun atau website klien. Jadi tombol "Visit client" di View Detail. Link ke postingannya sendiri diisi lewat tombol caption di bawah gambarnya.'),
      choice('Project Type', [['', 'Tanpa label'], ...Object.entries(me.types)], entry.type || '', (v) => { if (v) entry.type = v; else delete entry.type; touch(); }),
      el('div', { class: 'field' }, el('div', { class: 'label-row' }, el('label', { for: 'slug' }, el('span', { text: 'Alamat (slug)' })), tip('Alamat (slug)', 'Bagian akhir dari link proyek ini di website. Link inilah yang bisa kamu kirim ke orang lain.', `Contoh: "kopi-senja" jadi blancanvas.id${paths[entry.category]}kopi-senja`, 'Terisi otomatis dari nama proyek, jadi biasanya tidak perlu diubah.', 'Setelah proyek terbit, alamat ini masih bisa diganti, tapi link lama yang sudah dibagikan tidak bisa dibuka lagi.')), slugInput, slugLink, slugWarn),
      entry.category === 'feed' && el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: !!entry.showcase, onchange: (e) => { entry.showcase = e.target.checked; touch(); } }), 'Tampilkan di "A Few Feed Faves" (Maks. 4 proyek)'));

    /* ---- pictures ---- */
    const view = (name) => pictures[name] || '';
    const prints = new Map();   // what was uploaded here, so the same picture is recognised under another name
    const keep = (name, f) => { uploads[name] = { key: f.up.key, w: f.up.w, h: f.up.h }; pictures[name] = `/api/admin?do=image&key=${f.up.key}`; prints.set(f.print, name); touch(); };
    const picker = (many, take, text) => { const i = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', multiple: many, class: 'sr', onchange: async (e) => { const files = [...e.target.files]; e.target.value = ''; await take(files); } }); return el('label', { class: 'btn' }, text, i); };

    const gallery = el('div'), sortRow = el('div', { class: 'row' });
    const forAll = el('div', { class: 'for-all' });
    let busy = 0, busySet = false;   // uploads under way, and whether the last one is for a carousel
    const noun = story ? { post: 'Story', slide: 'frame' } : { post: 'Post', slide: 'slide' };
    /* A feed gallery is shown design by design: a carousel is one design with several pictures. The file names say which belong together until the owner
       groups them by hand; from then on `entry.carousels` does. */
    const carousels = entry.category === 'feed', MOST = 20;   // as many slides as Instagram takes
    const units = () => {
      const out = [];
      BlanFeedFiles.arrange(entry.posts, noun, entry.carousels).forEach((f) => {
        if (carousels && f.slide > 1) out[out.length - 1].names.push(f.name);
        else out.push({ names: [f.name], label: carousels && f.slides > 1 ? f.label.split(' · ')[0] : f.label });
      });
      return out;
    };
    const sets = () => units().map((u) => u.names);
    const told = (name) => !!entry.details[name];
    /* the address of the upload of one picture, apart from its texts: a picture with a link may still use the shared texts */
    const setLink = (name, v = '') => {
      const links = { ...entry.links }, box = panels.get(name)?.url;
      if (v) links[name] = v; else delete links[name];
      if (Object.keys(links).length) entry.links = links; else delete entry.links;
      if (box && box !== document.activeElement) box.value = v;
    };
    // two pictures trade their texts and links: the texts of a carousel are those of its first picture, whichever that is
    const trade = (a, b) => {
      const x = entry.details[a], y = entry.details[b], p = panels.get(a), q = panels.get(b);
      for (const [n, d, panel, link] of [[a, y, q, entry.links?.[b]], [b, x, p, entry.links?.[a]]]) {
        if (d) entry.details[n] = d; else delete entry.details[n];
        if (panel) { panel.name = n; panels.set(n, panel); } else panels.delete(n);
        setLink(n, link);
      }
    };
    /* Feed: the gallery has a section for single posts and one for carousels, and the site shows them in that order */
    const lone = (u) => u.length < 2, inSections = (list) => (carousels ? [...list.filter(lone), ...list.filter((u) => !lone(u))] : list);
    const settle = (list) => {
      const many = list.filter((u) => !lone(u));
      entry.posts = list.flat();
      delete entry.carousels;
      if (carousels && JSON.stringify(sets().filter((u) => u.length > 1)) !== JSON.stringify(many)) entry.carousels = many;   // only when the names say something else
      return many;
    };
    if (carousels && sets().some((u, i, all) => i && lone(u) && !lone(all[i - 1]))) settle(inSections(sets()));
    const put = (list) => {
      const many = settle(inSections(list));
      for (const u of many) { const from = !told(u[0]) && u.find(told); if (from) trade(from, u[0]); const linked = !entry.links?.[u[0]] && u.find((n) => entry.links?.[n]); if (linked) { setLink(u[0], entry.links[linked]); setLink(linked); } }
      touch(); drawGallery(); drawPosts();
    };
    const byName = () => {
      const best = BlanFeedFiles.order(entry.posts).map((f) => f.name);
      return carousels ? inSections(sets().sort((a, b) => best.indexOf(a[0]) - best.indexOf(b[0]))) : [best];
    };
    const sorted = () => { if (carousels) put(byName()); else { entry.posts = byName().flat(); touch(); drawGallery(); drawPosts(); } };
    const numbered = () => byName().flat().every((n, i) => n === entry.posts[i]);
    /* `set`: the files become one carousel together, or more slides of the carousel that holds the picture `into` */
    async function addPosts(files, set = false, into = '') {
      if (!files.length) return;
      const home = () => sets().find((u) => u.includes(into)) || [];
      if (set) {
        files = files.slice().sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }));
        if (!into && files.length < 2) return toast('Pilih minimal 2 gambar untuk satu carousel', true);
        if (home().length + files.length > MOST) return toast(`Satu carousel paling banyak ${MOST} slide`, true);
      }
      busy++; busySet = set; drawGallery();
      const inOrder = numbered(), done = [], replaced = [];
      try {
        const queue = files.slice();
        await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) { const f = queue.shift(); try { done.push([files.indexOf(f), await send(f)]); } catch (e) { toast(e.message, true); } } }));
        done.sort((a, b) => a[0] - b[0]);
        const batch = new Set(), list = sets(), added = [], own = home().map((n) => n.toLowerCase());
        /* Feed: a new picture never replaces another one by itself, because "cover.jpg" of one post is not "cover.jpg" of the next. Only where it could be a
           new version (the same name among the single posts, or among the slides of this carousel) the owner is asked. */
        const twins = into ? own : set ? [] : list.filter((u) => u.length < 2).map((u) => u[0].toLowerCase());
        const same = carousels ? done.filter(([, f]) => twins.some((n) => n === `${f.stem}.${f.ext}`.toLowerCase() || n === `${f.stem}.${f.was}`.toLowerCase())).map(([, f]) => f.stem) : [];
        const swap = !carousels || (same.length > 0 && await ask('Ganti gambar yang lama?', [`${same.length > 1 ? `${same.length} gambar` : `"${same[0]}"`} punya nama yang sama dengan gambar di ${into ? 'carousel ini' : 'galeri'}.`, `Pilih Ganti kalau ini revisinya. Kalau gambarnya berbeda, tambahkan sebagai ${into ? 'slide' : 'post'} baru.`], 'Ganti', false, into ? 'Tambah slide baru' : 'Tambah post baru'));
        const used = (n) => batch.has(n.toLowerCase()) || (carousels && !(swap && twins.includes(n.toLowerCase())) && entry.posts.some((p) => p.toLowerCase() === n.toLowerCase()));
        for (const [, f] of done) {
          let name = `${f.stem}.${f.ext}`;
          for (let n = 2; used(name); n++) name = `${f.stem} copy${n > 2 ? String.fromCharCode(96 + n) : ''}.${f.ext}`;
          batch.add(name.toLowerCase());
          // a picture that got another file type here still takes the place of the one it was before
          const before = !set && swap && f.saved && f.was !== f.ext && !entry.posts.some((p) => p.toLowerCase() === name.toLowerCase()) ? entry.posts.findIndex((p) => p.toLowerCase() === `${f.stem}.${f.was}`.toLowerCase() && (!carousels || twins.includes(p.toLowerCase()))) : -1;
          if (before >= 0) {
            const old = entry.posts[before];
            entry.posts[before] = name;
            for (const u of [...list, ...(entry.carousels || [])]) if (u.includes(old)) u[u.indexOf(old)] = name;
            if (told(old)) { entry.details[name] = entry.details[old]; delete entry.details[old]; }
            if (panels.has(old)) { const kept = panels.get(old); kept.name = name; panels.set(name, kept); panels.delete(old); }
            if (entry.links?.[old]) { setLink(name, entry.links[old]); setLink(old); }
            if (entry.cover === old) entry.cover = name;
            delete entry.sizes?.[old];
          }
          const there = entry.posts.find((p) => p.toLowerCase() === name.toLowerCase());
          if (there) { name = there; replaced.push(name); } else { entry.posts.push(name); added.push(name); }
          // the cover was uploaded on its own before: the same picture in the gallery takes its place, so it is shown once
          if (prints.get(f.print) === entry.cover && !entry.posts.includes(entry.cover)) entry.cover = name;
          keep(name, f); (entry.sizes ||= {})[name] = [f.up.w, f.up.h];
        }
        if (set && added.length) { const at = list.find((u) => u.includes(into)); if (at) at.push(...added); else list.push(added); put(list); }
        else if (carousels && added.length) {   // from the "Single feed" box: every picture is a post of its own, whatever its file name says
          list.push(...added.map((n) => [n]));
          if (inOrder && list.every((u) => u.length < 2)) { const best = BlanFeedFiles.order(entry.posts).map((f) => f.name); list.sort((x, y) => best.indexOf(x[0]) - best.indexOf(y[0])); }
          put(list);
        }
        else if (inOrder && !carousels) entry.posts = BlanFeedFiles.order(entry.posts).map((f) => f.name);
        if (!entry.cover && entry.posts.length) entry.cover = entry.posts[0];
        const lighter = done.filter(([, f]) => f.saved).length;
        const made = set && !into && added.length && units().find((u) => u.names[0] === added[0]);
        if (done.length) toast(`${made ? `${made.label}: carousel ${added.length} slide` : `${done.length} gambar terupload`}${lighter ? `, ${lighter} dikompres otomatis, tetap HD` : ''}${replaced.length ? `, ${replaced.length} menggantikan gambar bernama sama (${replaced.join(', ')})` : ''}`);
      } finally { busy--; drawGallery(); drawPosts(); }
    }
    /* the order is changed by dragging: a line shows where the card will land. The arrows are for touch screens, and for the keyboard (they show on focus). */
    const dragging = (name, i, on) => {
      const off = (li) => li.classList.remove('to-before', 'to-after');
      return { draggable: true,
        ondragstart: (e) => { on.start(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', name); e.currentTarget.classList.add('lifted'); },
        ondragover: (e) => { const from = on.from(); if (from < 0 || !on.may(from)) return; e.preventDefault(); if (from !== i) e.currentTarget.classList.add(from < i ? 'to-after' : 'to-before'); },
        ondragleave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) off(e.currentTarget); },
        ondrop: (e) => { const from = on.from(); off(e.currentTarget); if (from < 0 || !on.may(from)) return; e.preventDefault(); e.stopPropagation(); on.start(-1); if (from !== i) on.drop(from, i); },
        ondragend: (e) => { on.start(-1); e.currentTarget.classList.remove('lifted'); } };
    };
    const arrows = (what, back, forth, go) => [['←', 'depan', back, -1], ['→', 'belakang', forth, 1]].map(([text, to, can, step]) => el('button', { type: 'button', class: 'arrow', 'aria-label': `Geser ${what} ke ${to}`, text, disabled: !can, onclick: () => go(step) }));
    const howTo = () => [el('span', { class: 'by-drag', text: 'Seret gambar untuk mengubah urutan.' }), el('span', { class: 'by-arrow', text: 'Pakai panah untuk mengubah urutan.' })];
    const move = (from, to, byKey) => { const list = sets(); if (to < 0 || to >= list.length || from === to) return; list.splice(to, 0, ...list.splice(from, 1)); put(list); if (byKey) { const b = [...gallery.querySelectorAll('.pic')[to].querySelectorAll('.arrow')]; if (to < from) b.reverse(); (b.reverse().find((x) => !x.disabled) || b[0]).focus(); } };
    const remove = async (names) => {
      const own = names.filter(told).length;
      if ((names.length > 1 || own) && !await ask(names.length > 1 ? 'Hapus carousel ini?' : 'Hapus gambar ini?', `${names.length > 1 ? `${names.length} slide dihapus dari galeri` : `${names[0]} dihapus dari galeri`}${own ? ', termasuk caption khususnya' : ''}.`, 'Hapus', true)) return;
      const list = sets().filter((u) => u[0] !== names[0]);
      for (const n of names) { delete entry.details[n]; setLink(n); delete entry.sizes?.[n]; }
      if (names.includes(entry.cover)) entry.cover = list[0]?.[0] || '';
      put(list);
    };
    /* making a carousel: the pictures are pressed in the order of the slides */
    let picks = null;
    const picked = () => sets().filter((u) => picks.includes(u[0])).sort((a, b) => picks.indexOf(a[0]) - picks.indexOf(b[0]));
    const picking = (on) => { picks = on ? [] : null; drawGallery(); const y = gallery.getBoundingClientRect().top; if (on && y < 90) scrollBy(0, y - 90); gallery.querySelector(on ? '.pic.choose button' : '.make')?.focus({ preventScroll: true }); };
    function join() {
      const chosen = picked(), whole = chosen.flat(), all = sets();
      if (whole.length > MOST) return toast(`Satu carousel paling banyak ${MOST} slide`, true);
      const at = all.findIndex((u) => picks.includes(u[0])), rest = all.filter((u) => !picks.includes(u[0]));
      rest.splice(at, 0, whole);
      picks = null; put(rest);
      toast(`Carousel dibuat, ${whole.length} slide`);
      gallery.querySelectorAll('.pic')[sets().findIndex((u) => u.includes(whole[0]))]?.querySelector('.slides')?.focus();
    }
    /* the slides of one carousel: their order, taking one out, adding more, taking it apart */
    function slidesOf(head) {
      const strip = el('ol', { class: 'pics feed' }), title = el('h2', { id: 'slides-title' }), tally = el('span', { class: 'soft' });
      const now = () => sets().find((u) => u.includes(head)) || [];
      const change = (next, out = []) => {
        const list = sets(), at = list.findIndex((u) => u.includes(head)), old = list[at][0];
        if (next[0] !== old) trade(old, next[0]);   // the texts stay with the carousel
        list.splice(at, 1, next, ...out.map((n) => [n]));
        head = next[0]; put(list);
        if (next.length < 2) d.close(); else draw();
      };
      const shift = (i, to, byKey) => { const next = now().slice(); next.splice(to, 0, ...next.splice(i, 1)); change(next); if (!byKey || !strip.children[to]) return; const b = strip.children[to].querySelectorAll('.arrow'); (b[to > i ? 1 : 0].disabled ? b[to > i ? 0 : 1] : b[to > i ? 1 : 0]).focus(); };
      let from = -1;
      function draw() {
        const names = now(), i = sets().findIndex((u) => u.includes(head));
        title.textContent = `Atur slide: ${units()[i]?.label || ''}`; tally.textContent = `${names.length} slide`;
        strip.replaceChildren(...names.map((name, n) => el('li', { class: 'pic', ...dragging(name, n, { start: (x) => { from = x; }, from: () => from, may: () => true, drop: (a, b) => shift(a, b) }) },
          el('div', { class: 'art feed' }, el('img', { src: view(name), alt: '', draggable: 'false' }), el('b', { class: 'nth', text: String(n + 1) })), el('small', { title: name, text: name }),
          el('div', { class: 'mini two' }, arrows(`slide ${n + 1}`, n > 0, n < names.length - 1, (step) => shift(n, n + step, true)),
            el('button', { type: 'button', class: 'as-cover', 'aria-label': `Keluarkan slide ${n + 1} dari carousel`, text: 'Keluarkan', onclick: () => change(names.filter((x) => x !== name), [name]) })))));
      }
      const d = el('dialog', { class: 'own set', 'aria-labelledby': 'slides-title' }, el('header', {}, title, tally, tip('Atur slide', howTo(), 'Slide yang dikeluarkan kembali jadi single feed di galeri.')),
        el('div', { class: 'set-body' }, strip),
        el('footer', {}, el('div', { class: 'row' }, picker(true, async (files) => { tally.textContent = 'Mengupload…'; await addPosts(files, true, head); draw(); }, 'Tambah slide'),
          btn('Pisahkan semua', () => { const list = sets(), at = list.findIndex((u) => u.includes(head)); list.splice(at, 1, ...list[at].map((n) => [n])); put(list); d.close(); toast('Carousel dipisah jadi single feed'); }, 'quiet')), btn('Selesai', () => d.close(), 'main')));
      d.addEventListener('close', () => { d.remove(); [...gallery.querySelectorAll('.pic')][sets().findIndex((u) => u.includes(head))]?.querySelector('button:not(:disabled)')?.focus(); });
      document.body.append(d); d.showModal(); draw(); d.querySelector('footer .main').focus();
    }
    let dragged = -1;
    const capOf = (name) => (told(name) ? 'Edit caption' : 'Isi caption');
    function drawGallery() {
      if (web) return drawWeb();
      const all = units(), apart = entry.cover && !entry.posts.some((n) => n.toLowerCase() === entry.cover.toLowerCase());
      // A box to upload: wide when there is nothing yet, else a card of the size of a picture after the last one. A file may also be dropped anywhere around it.
      const over = (node, on) => node.classList.toggle('over', on);
      const dropBox = (some, take, text, note) => el(some ? 'li' : 'div', { class: some ? `drop tile art ${entry.category}` : 'drop' },
        el('p', { text: some ? 'Seret ke sini, atau' : 'Seret gambar ke sini, atau' }), picker(true, take, text), some && note && el('small', { text: note }));
      const zoneOf = (drop, take, ...kids) => el('div', { ondragover: (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); over(drop, true); } }, ondragleave: () => over(drop, false), ondrop: (e) => { over(drop, false); if (e.dataTransfer.files.length) { e.preventDefault(); take([...e.dataTransfer.files]); } } }, ...kids);
      const waiting = (drop) => { drop.querySelector('p').textContent = 'Mengupload…'; };
      const isCover = (u) => u.names.some((n) => n.toLowerCase() === (entry.cover || '').toLowerCase());
      const face = (u) => [el('div', { class: `art ${entry.category}` }, el('img', { src: view(u.names[0]), alt: '', loading: 'lazy', draggable: 'false' }), !picks && isCover(u) && el('b', { text: 'Cover' }), u.names.length > 1 && el('i', { text: `${u.names.length} slide` })),
        el('strong', { text: u.label }), el('small', { title: u.names.join('\n'), text: u.names[0] })];
      const card = (u, i) => {
        const cover = isCover(u), many = u.names.length > 1, what = many ? u.label : u.names[0];
        const near = (k) => !!all[k] && (!carousels || lone(all[k].names) === !many);   // a card moves within its own section
        return el('li', { class: `pic${cover ? ' is-cover' : ''}`, ...dragging(u.names[0], i, { start: (x) => { dragged = x; }, from: () => dragged, may: near, drop: (a, b) => move(a, b) }) },
          face(u),
          el('div', { class: 'mini' }, many && el('button', { type: 'button', class: 'as-cover slides', 'aria-haspopup': 'dialog', text: 'Atur slide', onclick: () => slidesOf(u.names[0]) }),
            el('button', { type: 'button', class: 'as-cover', text: cover ? 'Cover saat ini' : 'Jadikan cover', disabled: cover, onclick: () => { entry.cover = u.names[0]; touch(); drawGallery(); drawPosts(); } }),
            el('button', { type: 'button', class: 'cap', 'aria-haspopup': 'dialog', 'aria-label': `Caption ${what}`, text: capOf(u.names[0]), onclick: () => ownWords(u.names[0]) }),
            el('button', { type: 'button', class: 'del', title: 'Hapus', 'aria-label': `Hapus ${what} dari galeri`, onclick: () => remove(u.names) }, bin()), arrows(what, near(i - 1), near(i + 1), (step) => move(i, i + step, true))));
      };
      const top = [];
      if (picks) {
        const tell = el('p', { role: 'status' }), go = btn('Jadikan carousel', join, 'main');
        const cards = all.map((u) => {
          const nth = el('b', { class: 'nth' }), b = el('button', { type: 'button', onclick: () => { picks = picks.includes(u.names[0]) ? picks.filter((n) => n !== u.names[0]) : [...picks, u.names[0]]; mark(); } }, face(u), nth);
          return { u, nth, b, li: el('li', { class: 'pic choose' }, b) };
        });
        // a carousel that is chosen brings all its slides, so the next number counts them
        const mark = () => {
          let n = 0; const at = new Map(picked().map((u) => { const first = n + 1; n += u.length; return [u[0], u.length > 1 ? `${first}–${n}` : String(first)]; }));
          cards.forEach(({ u, nth, b }) => { const t = at.get(u.names[0]); nth.textContent = t || ''; nth.hidden = !t; b.setAttribute('aria-pressed', String(!!t)); });
          tell.textContent = !n ? 'Klik gambar sesuai urutan slide-nya.' : picks.length < 2 ? 'Pilih minimal satu gambar lagi.' : `${n} slide dipilih.`; go.disabled = picks.length < 2;
        };
        top.push(el('div', { class: 'order choosing' }, tell, el('div', { class: 'row' }, btn('Batal', () => picking(false)), go)), el('ol', { class: `pics ${entry.category}` }, cards.map((c) => c.li))); mark();
      } else {
        const list = (cards, drop) => (cards.length ? el('ol', { class: `pics ${entry.category}` }, cards, drop) : drop);
        if (carousels) {
          const section = (set, name, about, text, extra) => {
            const mine = (u) => lone(u) !== set, now = sets().filter(mine), best = byName().filter(mine);
            const take = (files) => addPosts(files, set), drop = dropBox(now.length > 0, take, text);
            if (busy && busySet === set) waiting(drop);
            const sort = now.some((u, i) => u[0] !== best[i][0]) && btn('Urutkan ulang', () => put([...sets().filter((u) => !mine(u)), ...best]));
            return el('section', { class: 'kind', 'aria-label': name }, el('div', { class: 'order' }, heading('h3', name, about, howTo()), el('div', { class: 'row' }, sort, extra)),
              zoneOf(drop, take, list(all.map((u, i) => mine(u.names) && card(u, i)).filter(Boolean), drop)));
          };
          top.push(section(false, 'Single feed', 'Satu gambar jadi satu post.', 'Pilih gambar'),
            section(true, 'Carousel', 'Beberapa gambar jadi satu post. Tampil setelah single feed di website.', 'Pilih slide', all.length > 1 && all.some((u) => lone(u.names)) && btn('Buat dari single feed', () => picking(true), 'make')));
        } else {
          const some = all.length > 0, drop = dropBox(some, (files) => addPosts(files), some ? 'Tambah file' : 'Pilih banyak file', 'Nama: IGS 08\nSequence: IGS 03 - 1');
          if (busy) waiting(drop);
          sortRow.replaceChildren(...(all.length > 1 && !numbered() ? [btn('Urutkan ulang', sorted)] : []));
          top.push(zoneOf(drop, (files) => addPosts(files), list(all.map(card), drop)));
        }
      }
      gallery.replaceChildren(...top, ...(picks ? [] : [forAll]),
        el('div', { class: 'cover-row' }, apart && el('div', { class: `art ${entry.category}` }, el('img', { src: view(entry.cover), alt: 'Cover' })), el('div', {}, el('p', { text: apart ? `Cover terpisah: ${entry.cover}. Tampil sebagai pembuka View Detail.` : 'Mau cover di luar galeri?' }), picker(false, async ([file]) => {
          if (!file) return;
          try {
            const f = await send(file), known = prints.get(f.print); let name = `${f.stem}.${f.ext}`;
            const post = entry.posts.find((p) => p === known || p.toLowerCase() === name.toLowerCase());
            if (post) { entry.cover = post; touch(); toast('Gambar itu sudah ada di galeri, jadi dipakai sebagai cover tanpa ditampilkan dua kali.'); } else { entry.cover = name; keep(name, f); (entry.sizes ||= {})[name] = [f.up.w, f.up.h]; }
            drawGallery(); drawPosts();
          } catch (e) { toast(e.message, true); }
        }, 'Upload cover terpisah'))));
    }
    /* Screenshots made by the server from the address above; they go in as if they were uploaded, and can be saved on the computer in a folder of their own */
    let shooting = false;
    const address = () => { const url = (entry.live || '').trim(); if (!url) { toast('Isi dulu Alamat website di atas.', true); basics.querySelector('input[type=url]').focus(); } return url; };
    async function shootSite() {
      const url = address(); if (!url) return;
      if (entry.files.length && !await ask('Ganti gambar yang sekarang?', 'Homepage dan Full page diganti dengan screenshot baru dari website.', 'Ganti')) return;
      const note = () => gallery.querySelector('.shot-note');
      const from = Date.now(); let count = 0, cut = false;
      const tell = () => { note().textContent = `Mengambil screenshot… ${Math.round((Date.now() - from) / 1000)} detik${count ? ` · ${count} bagian` : ''}`; }, clock = setInterval(tell, 1000);
      busy++; shooting = true; drawWeb(); tell();
      try {
        const screens = [], picture = async (id, list, by, most) => setPicture(id, new File([await joined(list, by, most)], `${id}.webp`, { type: 'image/webp' }));
        let first;
        for await (const [about, bytes] of incoming(await api('shot', { url }, { at: 'shot', whole: true }))) {
          if (about.done) { cut = about.cut; break; }
          const piece = { ...about, art: await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' })) };
          if (!about.cover) { screens.push(piece); count = screens.length; tell(); }
          else { first = Promise.resolve(first).then(() => picture('homepage', [piece], piece.art.width / piece.wide, me.limits.picture)).then(() => { drawWeb(); tell(); }); first.catch(() => {}); }   // the Homepage is there while the rest is still being taken; it comes again at the end when a loading screen was on it
        }
        await first;
        if (!count) throw new Error(first ? 'Website ini terlalu berat, jadi baru Homepage yang jadi. Coba lagi, atau upload Full page manual.' : 'Screenshot terputus. Coba lagi.');
        await picture('full-page', screens, screens[0].scale, me.limits.page);
        for (const x of screens) x.art.close();
        toast(cut ? 'Screenshot jadi, tapi bagian paling bawah tidak ikut karena halamannya sangat panjang atau berat.' : 'Screenshot jadi. Cek hasilnya, lalu Save Draft.');
      } finally { clearInterval(clock); busy--; shooting = false; drawWeb(); }
    }
    const folderName = () => `${entry.slug || slugOf(entry.title || '') || 'website'}-screenshot`;
    async function saveShots() {
      const files = await Promise.all(entry.files.map(async (f) => { const name = base(f.asset), res = await fetch(view(name)); if (!res.ok) throw new Error('Gambar tidak bisa diambil. Coba lagi.'); return [`${folderName()}/${name}`, new Uint8Array(await res.arrayBuffer())]; }));
      const a = el('a', { href: URL.createObjectURL(zipOf(files)), download: `${folderName()}.zip` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    async function setPicture(id, file) {
      const f = await send(file, id !== 'homepage'), n = `${id}.${f.ext}`, asset = `assets/projects/${entry.slug || 'new'}/${n}`, title = id === 'homepage' ? 'Homepage (cover)' : 'Full page';
      keep(n, f);
      const next = { id, title, asset, thumb: asset, tw: f.up.w, alt: id === 'homepage' ? `The top of the ${entry.title || 'website'} homepage` : `The whole ${entry.title || 'website'} from top to bottom`, width: f.up.w, height: f.up.h, format: id === 'homepage' ? 'Website · desktop' : 'Website · full page' };
      entry.files = [...entry.files.filter((x) => x.id !== id), next].sort((a, b) => (a.id === 'homepage' ? -1 : 1) - (b.id === 'homepage' ? -1 : 1));
    }
    function drawWeb() {
      const slot = (id, title, hint) => {
        const at = entry.files.find((f) => f.id === id), name = at && base(at.asset);
        return el('div', { class: 'slot' }, el('div', { class: 'art web' }, at ? el('img', { src: view(name) || `/${at.asset}`, alt: '' }) : el('span', { text: 'Belum ada gambar' })), el('strong', { text: title }), el('small', { text: at ? `${at.width} × ${at.height}` : hint }),
          el('div', { class: 'row' }, picker(false, async ([file]) => {
            if (!file) return;
            const put = async (f) => { await setPicture(id, f); drawWeb(); };
            try { if (id === 'homepage' && !moving(await file.arrayBuffer())) await coverBox({ file }, put); else await put(file); } catch (e) { toast(e.message, true); }
          }, at ? 'Ganti' : 'Upload'), at && id === 'homepage' && btn([icon('camera'), 'Ambil ulang'], async () => { const url = address(); if (url) await coverBox({ url }, async (f) => { await setPicture(id, f); drawWeb(); }); }, 'again', { disabled: shooting, title: 'Ambil cover saja dari website. Full page tidak berubah.' }), at && id !== 'homepage' && btn('Hapus', () => { entry.files = entry.files.filter((x) => x.id !== id); touch(); drawWeb(); }, 'quiet')));
      };
      const mine = entry.files.length > 0 && entry.files.every((f) => view(base(f.asset)).startsWith('/api/'));   // uploaded here and not published yet: the files can be saved
      gallery.replaceChildren(el('div', { class: 'shots' }, el('div', { class: 'row' }, btn([icon('camera'), 'Ambil screenshot'], shootSite, '', { disabled: shooting }), mine && btn([icon('down'), 'Download'], saveShots, '', { title: 'Simpan kedua gambar di komputer' })), el('p', { class: 'soft shot-note' })), el('div', { class: 'slots' }, slot('homepage', 'Homepage (cover)', 'Wajib. Bagian atas halaman, misalnya 1280 × 800.'), slot('full-page', 'Full page', 'Opsional. Seluruh halaman, dipakai di HP dan Web Chapters.')));
    }

    /* ---- the texts: a list (all pictures together, then every picture), and a popup with the picture beside its fields ---- */
    const panels = new Map();   // the fields of a picture stay as they were typed while the editor is open
    const forget = (panel) => panel.node.querySelectorAll('.field').forEach((f) => f.forget?.());
    const ALL = '';   // the key of the texts for all pictures
    /* a story is told in one paragraph, so The Idea, The Challenge and The Solution are for feeds. A story that already has such a text keeps its field; the old sample text is emptied. */
    const PARTS = [['spark', 'The Idea'], ['mess', 'The Challenge'], ['magic', 'The Solution']];
    if (story) for (const [k] of PARTS) if (/^Placeholder:/.test(entry[k] || '')) entry[k] = '';
    const parts = (holder, on) => PARTS.filter(([k]) => !story || (holder[k] || '').trim()).map(([k, t]) => words(holder, k, t, { area: true, on }));
    const paragraph = (holder, on) => words(holder, 'description', 'Deskripsi satu paragraf', { area: true, on, hint: story ? 'Tampil di bawah judul.' : 'Tampil di bawah judul, sebelum The Idea, The Challenge, dan The Solution.' });
    function panelOf(name) {
      if (name === ALL && !panels.has(ALL)) {
        const on = () => sync();
        panels.set(ALL, { name, node: el('div', { class: 'stack' }, story && paragraph(entry, on), parts(entry, on), !story && paragraph(entry, on),
          simple('Tools', (entry.tools || []).join(', '), (v) => { entry.tools = v.split(',').map((t) => t.trim()).filter(Boolean); on(); }, { maxlength: '400' }, 'Pisahkan dengan koma.'), words(entry, 'remarks', 'Notes', { area: true, on })) });
      }
      if (panels.has(name)) return panels.get(name);
      const d = entry.details[name] || { headline: '', ...(story ? { description: '' } : { spark: '', mess: '', magic: '' }) }, panel = { name };
      // texts of its own exist as soon as one field is filled in, and are gone when all are empty
      const on = () => { if (Object.values(d).some((v) => (typeof v === 'string' ? v.trim() : v?.length))) entry.details[panel.name] = d; else delete entry.details[panel.name]; panel.changed?.(); sync(); };
      panel.node = el('div', { class: 'stack' }, words(d, 'headline', 'Judul', { max: 160, on }), paragraph(d, on),
        simple(`Link ${story ? 'story' : 'postingan'} (opsional)`, entry.links?.[name], (v) => setLink(panel.name, v.trim() && full(v)), { type: 'url', placeholder: story ? 'https://www.instagram.com/stories/…' : 'https://www.instagram.com/p/…', maxlength: '400' }, `Langsung ke ${story ? 'story ini' : 'postingan ini'} di sosmed klien. Jadi tombol "See it live".`), parts(d, on),
        simple('Tools khusus', (d.tools || []).join(', '), (v) => { const t = v.split(',').map((x) => x.trim()).filter(Boolean); if (t.length) d.tools = t; else delete d.tools; on(); }, { maxlength: '400' }, 'Kosong: memakai Tools dari Caption Bersama.'), words(d, 'remarks', 'Notes khusus', { area: true, on, hint: 'Kosong: memakai Notes dari Caption Bersama.' }));
      panel.url = panel.node.querySelector('input[type=url]');
      panels.set(name, panel);
      return panel;
    }
    function ownWords(name) {
      const fromGallery = name !== ALL;
      const all = units(), posts = all.map((u) => u.names[0]), n = posts.length;   // a carousel has one text for all its slides
      let at = name === ALL ? -1 : posts.indexOf(name), panel;   // -1: all pictures
      const title = el('h2', { id: 'own-title' }), count = el('span', { class: 'soft' }), img = el('img', { alt: '' }), file = el('small'), status = el('p', { role: 'status' }), side = el('div', { class: 'own-fields' });
      const back = btn('Pakai Caption Bersama', async () => {
        if (!await ask('Pakai Caption Bersama?', 'Caption khusus gambar ini dihapus dari draft.', 'Hapus caption khusus', true)) return;
        const now = posts[at]; forget(panel); panels.delete(now); delete entry.details[now]; touch(); sync(); show(at); side.querySelector('input')?.focus();
      }, 'quiet danger-text');
      const far = (t) => el('span', { class: 'far', text: t });   // left out on a phone
      const prev = btn(['←', far(' Sebelumnya')], () => show(at - 1), '', { 'aria-label': 'Gambar sebelumnya' }), next = btn([far('Berikutnya '), '→'], () => show(at + 1), '', { 'aria-label': 'Gambar berikutnya' }), lang = langSwitch();
      const none = el('p', { class: 'soft', text: 'Belum ada gambar' });
      const mark = () => { if (at < 0) { status.textContent = 'Dipakai semua gambar di proyek ini yang tidak punya caption khusus. Kolom kosong tidak tampil.'; back.hidden = true; return; } const own = told(posts[at]), it = all[at].names.length > 1 ? 'Carousel' : 'Gambar'; status.textContent = own ? `${it} ini memakai caption khusus.` : `${it} ini memakai Caption Bersama. Isi salah satu kolom (selain link) untuk memberinya caption sendiri.`; back.hidden = !own; };
      function show(i) {
        if (i < -1 || i >= n) return;
        if (panel) panel.changed = null;
        at = i; const post = at < 0 ? entry.cover || posts[0] || '' : posts[at]; panel = panelOf(at < 0 ? ALL : post); panel.changed = mark;
        title.replaceChildren(...(at < 0 ? ['Caption Bersama'] : [far('Caption khusus: '), all[at].label])); count.textContent = at >= 0 && n > 1 ? `${at + 1} / ${n}` : '';
        if (post) img.src = view(post); img.hidden = !post; none.hidden = !!post; file.textContent = at < 0 ? `${entry.posts.length} gambar` : all[at].names.length > 1 ? `Carousel, ${all[at].names.length} slide` : post; file.hidden = !post;
        prev.disabled = at < 0; next.disabled = at === n - 1;
        side.replaceChildren(panel.node); side.scrollTop = 0; panel.node.querySelectorAll('textarea').forEach(grow); mark();
      }
      const d = el('dialog', { class: 'own', 'aria-labelledby': 'own-title' }, el('header', {}, title, count, lang),
        el('div', { class: 'own-body' }, el('div', { class: 'own-art' }, img, none, file), el('div', { class: 'own-side' }, el('div', { class: 'own-state' }, status, back), side)),
        el('footer', {}, el('div', { class: 'row' }, n > 0 && [prev, next]), btn('Selesai', () => d.close(), 'main')));
      d.addEventListener('close', () => { panel.changed = null; langs.splice(langs.indexOf(lang), 1); d.remove();
        (gallery.querySelectorAll('.cap')[fromGallery ? Math.max(at, 0) : at] || forAll.querySelector('button')).focus(); });
      form.append(d); d.showModal(); show(at); side.querySelector('input, textarea')?.focus();
    }
    /* what the page says about the captions: the button under every picture, and the card of the shared one */
    function sync() {
      const all = units(), left = all.filter((u) => !told(u.names[0])).length, one = story ? 'story' : 'post';
      gallery.querySelectorAll('.cap').forEach((b, i) => { b.textContent = capOf(all[i].names[0]); });
      const full = [['spark', 'Idea'], ['mess', 'Challenge'], ['magic', 'Solution'], ['description', 'Deskripsi'], ['tools', 'Tools'], ['remarks', 'Notes']].filter(([k]) => (Array.isArray(entry[k]) ? entry[k].length : (entry[k] || '').trim())).map(([, t]) => t);
      const [who, has, open] = ['.who', '.has', 'b'].map((q) => forAll.querySelector(q));
      who.textContent = all.length && !left ? `Semua ${one} sudah punya caption sendiri` : left === all.length ? `Satu caption untuk semua ${one}` : `Dipakai ${left} dari ${all.length} ${one}, yang belum punya caption sendiri`;
      has.textContent = full.length ? `Terisi: ${full.join(', ')}` : 'Belum diisi'; open.textContent = full.length ? 'Edit' : 'Isi';
    }
    function drawPosts() {
      for (const [name, panel] of panels) if (name !== ALL && !entry.posts.includes(name)) { forget(panel); panels.delete(name); }
      // the shared caption: a card of its own with a pile of pictures, so it is not taken for one of them
      const pile = [...new Set([entry.cover, ...entry.posts].filter(Boolean))].slice(0, 3).reverse();
      forAll.replaceChildren(el('button', { type: 'button', class: 'own-all', 'aria-haspopup': 'dialog', onclick: () => ownWords(ALL) }, el('span', { class: 'pile' }, pile.map((x) => el('img', { src: view(x), alt: '' }))), el('span', { class: 'own-what' }, el('strong', { text: 'Caption Bersama' }), el('span', { class: 'who' }), el('small', { class: 'has' })), el('b')));
      sync();
    }

    /* ---- words of the project ---- */
    const text = web && textBox('Teks', words(entry, 'description', 'Deskripsi', { area: true }));
    const chapter = web && el('div');
    const drawChapter = () => {
      const c = entry.chapter, color = (k, label) => el('label', { class: 'field' }, el('span', { text: label }), el('input', { type: 'color', value: c[k], oninput: (e) => { c[k] = e.target.value; touch(); } }));
      chapter.replaceChildren(box('Web Chapters', 'Section di beranda yang menampilkan website satu per satu. Memakai deskripsi dan gambar Full page di atas.', el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: !!c, onchange: (e) => { if (e.target.checked) entry.chapter = { kind: 'Website', deco: '', bg: '#f5ecdc', accent: '#2845f0', ink: '#17161a', desc: '', url: entry.live || 'https://', mode: 'live', thumb: 'assets/chapters/x.webp', shot: 'assets/chapters/x.webp' }; else delete entry.chapter; touch(); drawChapter(); } }), 'Tampilkan di Web Chapters'),
        ...(c ? [simple('Jenis website', c.kind, (v) => { c.kind = v; }, { maxlength: '80' }), el('div', { class: 'colors' }, color('bg', 'Latar'), color('accent', 'Aksen'), color('ink', 'Teks')),
          choice('Preview website', [['live', 'Website langsung'], ['shot', 'Gambar Full page (kalau website menolak ditampilkan)']], c.mode, (v) => { c.mode = v; touch(); })] : [])));
    };

    /* ---- saving: Save Draft goes back to the list, Preview and Publish save quietly and go on ---- */
    async function save(quiet) {
      if (busy) throw new Error('Tunggu sampai upload selesai');
      if (!entry.title.trim()) throw new Error('Isi Project Name dulu');
      const lost = [...pairs.values()].find((p) => !p.off && p.id.trim() && !plain(p.en()));   // the site is kept under the English text
      if (lost) throw new Error(`"${lost.label}" baru ada dalam bahasa Indonesia. Isi versi Inggrisnya dulu.`);
      const tr = {};
      for (const p of pairs.values()) if (!p.off && plain(p.en()) && p.id.trim()) tr[plain(p.en())] = p.id.trim();
      // pictures whose words were never opened keep their translations
      for (const d of [entry, ...Object.values(entry.details || {})]) for (const v of Object.values(d)) if (typeof v === 'string' && entry.tr?.[plain(v)] && !tr[plain(v)] && ![...pairs.values()].some((p) => !p.off && plain(p.en()) === plain(v))) tr[plain(v)] = entry.tr[plain(v)];
      const before = edits, out = await api('save', { id, rev, entry: { ...entry, tr }, uploads });
      const first = !id;
      id = out.id; rev = out.rev; entry.tr = tr;
      if (!quiet) {
        toast(out.rev ? 'Draft tersimpan. Situs belum berubah.' : 'Tidak ada perubahan dari versi terbit.');
        if (first) { history.replaceState(null, '', `#/p/${id}`); here = location.hash; }   // Back opens the draft, not an empty form
        if (edits !== before) return id;   // typed while it was being saved: stay, so nothing is lost
        dirty = false; saved = id; go('#/');
        return id;
      }
      dirty = false;
      await refresh();
      state.textContent = out.rev ? `Draft tersimpan ${when(new Date().toISOString())}` : 'Sama dengan versi terbit';
      if (first) { history.replaceState(null, '', `#/p/${id}`); here = location.hash; await editView(id); }
      return id;
    }
    const discard = info?.change && btn(info.change === 'new' ? 'Hapus draft' : 'Buang perubahan', async () => {
      if (!await ask(about(info.change === 'new' ? 'Hapus draft' : 'Buang perubahan', entry.title), info.change === 'new' ? 'Teks dan gambar draft ini dihapus permanen dan tidak bisa dikembalikan.' : 'Draft dihapus permanen. Versi yang sudah terbit tidak berubah.', 'Hapus', true)) return;
      await api('discard', { id }); dirty = false; data = null; toast('Draft dihapus'); if (info.change === 'new') go('#/'); else await editView(id);
    }, 'quiet danger-text');
    if (web) api('warm', {}, { at: 'shot', quiet: true }).catch(() => {});   // the server's browser needs some seconds to get ready
    const form = el('div', { class: 'editor' }, basics, story ? el('section', { class: 'box' }, el('div', { class: 'order' }, heading('h2', `Galeri ${me.categories.story}`, 'Satu gambar jadi satu story.', howTo()), sortRow), gallery) : (web ? el('section', { class: 'box' }, heading('h2', 'Gambar', 'Ambil screenshot membuka website di kolom "Alamat website", lalu memotret bagian atas (Homepage) dan seluruh halaman (Full page).', 'Download menyimpan kedua gambar sebagai ZIP berisi satu folder. Tombolnya ada selama gambar belum terbit.'), gallery) : box(`Galeri ${me.categories[entry.category]}`, '', gallery)), text, chapter);
    frame(el('div', { class: 'head' }, el('div', {}, el('a', { class: 'back', href: '#/', text: '← Projects' }), el('h1', { text: id ? entry.title : `${me.categories[entry.category]} baru` }), info && el('p', { class: 'marks' }, chip(info), el('span', { class: 'soft', text: me.categories[entry.category] })))),
      got.clash && el('div', { class: 'note bad' }, el('p', { text: 'Proyek ini berubah di develop sejak draft dibuat. Pilih versi yang mau dipakai.' }), el('div', { class: 'row' }, btn('Pakai draft-ku', async () => { await api('keep', { id }); toast('Draft-mu akan menggantikan versi di develop'); await refresh(); await editView(id); }), btn('Pakai versi develop', async () => { if (await ask('Pakai versi develop?', 'Draft ini dihapus permanen.', 'Hapus draft', true)) { await api('discard', { id }); await refresh(); await editView(id); } }))),
      form, el('div', { class: 'bar' }, state, el('div', { class: 'row' }, discard, btn('Preview', async () => { if (dirty || !id) await save(true); previewBox(id, entry.category); }), btn('Save Draft', () => save()), btn('Publish', async () => { if (dirty || !id) await save(true); chosen = new Set([id]); go('#/publish'); }, 'main'))));
    drawGallery(); if (web) drawChapter(); else drawPosts();
    form.querySelectorAll('textarea').forEach(grow);
  }

  /* ---------- uploading a picture ---------- */
  const tidy = (name) => { const dot = name.lastIndexOf('.'), stem = (dot > 0 ? name.slice(0, dot) : name).replace(/(\s*\(\d+\))+$/, '').normalize('NFKD').replace(/[^A-Za-z0-9 _.-]+/g, ' ').replace(/\.{2,}/g, '.').replace(/\s+/g, ' ').replace(/^[^A-Za-z0-9]+|[ .]+$/g, '').slice(0, 100); return [stem || 'gambar', dot > 0 ? name.slice(dot + 1).toLowerCase() : '']; };
  /* an animation: it would lose its movement when it is drawn again */
  function moving(bytes) {
    const head = new Uint8Array(bytes, 0, Math.min(4096, bytes.byteLength)), says = (from, t) => [...t].every((c, i) => head[from + i] === c.charCodeAt(0));
    return says(0, 'GIF') || (says(8, 'WEBP') && says(12, 'VP8X') && (head[20] & 2) > 0);
  }
  /* The size limit of the portfolio (1 MB a picture, 2 MB a full page screenshot; set on the server). A bigger picture is saved again here: the same number of pixels, at the best quality that fits. */
  async function fitted(file, bytes, most) {
    if (file.size <= most) return bytes;
    if (moving(bytes)) {
      if (file.size > me.limits.file) throw new Error(`${file.name}: animasi maksimal 4 MB, dan tidak bisa dikompres otomatis tanpa menghilangkan gerakannya.`);
      return bytes;
    }
    const art = await createImageBitmap(new Blob([bytes])).catch(() => { throw new Error(`${file.name}: gambar ini tidak bisa dibaca browser. Pakai JPG, PNG, atau WebP.`); });
    try {
      return await (await squeeze(art.width, art.height, (pen, c) => pen.drawImage(art, 0, 0, c.width, c.height), most, file.name)).arrayBuffer();
    } finally { art.close(); }
  }
  /* a picture drawn in a canvas, saved at the highest quality that stays under the limit; `draw` gets the pen, the canvas and the scale */
  async function squeeze(width, height, draw, most, name, steps = [.95, .92, .89, .86, .83, .8, .77]) {
    const c = el('canvas'), pen = c.getContext('2d');
    const write = async (q) => {
      const out = await new Promise((r) => c.toBlob(r, 'image/webp', q));
      if (!out || out.type === 'image/webp') return out;
      // Safari cannot write WebP
      pen.globalCompositeOperation = 'destination-over'; pen.fillStyle = '#fff'; pen.fillRect(0, 0, c.width, c.height); pen.globalCompositeOperation = 'source-over';
      return new Promise((r) => c.toBlob(r, 'image/jpeg', q));
    };
    try {
      // 16383 is the longest side WebP allows; far more than 60 million pixels is more than a browser handles well
      for (let scale = Math.min(1, 16383 / Math.max(width, height), Math.sqrt(6e7 / (width * height))), size = 0; scale > .05; scale *= size ? Math.min(.92, Math.sqrt(most / size)) : .7) {   // only when even the lowest quality does not fit does the picture get smaller
        c.width = Math.round(width * scale); c.height = Math.round(height * scale);
        pen.imageSmoothingQuality = 'high'; draw(pen, c, scale);
        let best = null; size = 0;
        for (let lo = 0, hi = steps.length - 1; lo <= hi;) {   // the best step that fits, found in three tries
          const mid = (lo + hi) >> 1, out = await write(steps[mid]);
          if (!out) { size = 0; break; }   // too many pixels for this device
          size = out.size;
          if (size <= most) { best = out; hi = mid - 1; } else lo = mid + 1;
        }
        if (best) return best;
      }
    } finally { c.width = c.height = 0; }
    throw new Error(`${name}: gambar terlalu besar untuk diproses browser.`);
  }
  async function send(file, page = false) {
    const original = await file.arrayBuffer(), print = [...new Uint8Array(await crypto.subtle.digest('SHA-256', original))].join();
    const bytes = await fitted(file, original, page ? me.limits.page : me.limits.picture);
    const up = await api(page ? 'upload&page=1' : 'upload', bytes, { raw: true }).catch((e) => { throw new Error(`${file.name}: ${e.message}`); });
    const [stem, ext] = tidy(file.name), kind = ext === 'jpeg' && up.ext === 'jpg' ? 'jpeg' : up.ext;
    return { stem, ext: kind, was: ext, print, up, saved: bytes === original ? 0 : file.size - bytes.byteLength };
  }

  /* the server's answer while it is still coming in: a line of JSON, then as many bytes as it says */
  async function* incoming(res) {
    const reader = res.body.getReader(); let rest = new Uint8Array(0);
    const more = async () => { const { done, value } = await reader.read().catch(() => ({ done: true })); if (done) return false; const all = new Uint8Array(rest.length + value.length); all.set(rest); all.set(value, rest.length); rest = all; return true; };
    for (;;) {
      let end; while ((end = rest.indexOf(10)) < 0) if (!await more()) { yield [{ done: true, cut: true }]; return; }
      const about = JSON.parse(new TextDecoder().decode(rest.subarray(0, end)));
      while (rest.length < end + 1 + about.size) if (!await more()) { yield [{ done: true, cut: true }]; return; }
      const bytes = rest.slice(end + 1, end + 1 + about.size); rest = rest.slice(end + 1 + about.size);
      yield [about, bytes];
    }
  }
  /* screens of a website, one below the other, as one picture */
  function joined(screens, by, most) {
    const last = screens.at(-1), wide = last.wide * by, high = (last.y + last.high) * by;
    return squeeze(Math.round(wide), Math.round(high), (pen, c, scale) => { for (const x of screens) pen.drawImage(x.art, 0, Math.round(x.y * by * scale), c.width, Math.round((x.y + x.high) * by * scale) - Math.round(x.y * by * scale)); }, most, 'Screenshot', [.86, .8, .74]);
  }
  /* The cover of a Web project before it is put in place: move and zoom the picture inside the 16:10 frame of the site. With `file` that is one picture; with `url` the
     server opens the website and sends its first screen at several moments, so a loading screen can be passed over. `use` gets the finished file; until then nothing changes. */
  function coverBox({ file, url }, use) {
    const W = 2560, H = 1600, MOST = 4, quit = new AbortController(), from = Date.now(), moments = [];
    let now = null, x = 0, y = 0, zoom = 1, chosen = false, clock;
    const c = el('canvas', { width: W / 2, height: H / 2, tabindex: '0', role: 'img', 'aria-label': 'Bagian gambar yang jadi cover. Geser dengan tombol panah.' }), pen = c.getContext('2d');
    const size = el('input', { type: 'range', min: '1', max: String(MOST), step: '0.01', value: '1', disabled: true, oninput: () => { chosen = true; scale(+size.value); } });
    const strip = el('div', { class: 'moments', role: 'group', 'aria-label': 'Pilihan gambar', hidden: true }), note = el('p', { class: 'soft', role: 'status' }), ready = btn('Pakai gambar ini', finish, 'main', { disabled: true });
    const part = () => { const k = Math.min(now.art.width / W, now.art.height / H) / zoom; return [W * k, H * k]; };   // how much of the picture is in the frame
    const draw = () => {
      if (!now) return;
      const [w, h] = part(); x = Math.max(0, Math.min(now.art.width - w, x)); y = Math.max(0, Math.min(now.art.height - h, y));
      pen.imageSmoothingQuality = 'high'; pen.clearRect(0, 0, c.width, c.height); pen.drawImage(now.art, x, y, w, h, 0, 0, c.width, c.height);
    };
    const move = (dx, dy) => { if (!now) return; const [w, h] = part(), b = c.getBoundingClientRect(); x -= dx * w / b.width; y -= dy * h / b.height; chosen = true; draw(); };
    const scale = (to, ax = .5, ay = .5) => { if (!now) return; const [w, h] = part(); x += w * ax; y += h * ay; zoom = Math.max(1, Math.min(MOST, to)); const [w2, h2] = part(); x -= w2 * ax; y -= h2 * ay; size.value = String(zoom); draw(); };
    const show = (m, keep) => {
      now = m; if (!keep) { zoom = 1; size.value = '1'; x = (m.art.width - part()[0]) / 2; y = 0; }
      size.disabled = false; ready.disabled = false; draw();
      for (const one of moments) one.button?.setAttribute('aria-pressed', String(one === m));
    };
    const fingers = new Map(), spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); });
    c.addEventListener('pointermove', (e) => {
      const was = fingers.get(e.pointerId); if (!was) return;
      const before = fingers.size === 2 && spread(); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      move((e.clientX - was[0]) / fingers.size, (e.clientY - was[1]) / fingers.size);
      if (before) scale(zoom * spread() / before);
    });
    for (const end of ['pointerup', 'pointercancel']) c.addEventListener(end, (e) => fingers.delete(e.pointerId));
    c.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] }[e.key];
      if (step) { e.preventDefault(); move(...step); } else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); chosen = true; scale(zoom + (e.key === '-' ? -.1 : .1)); }
    });
    async function finish() {
      const [w, h] = part(), { art } = now;
      quit.abort(); clearInterval(clock); note.textContent = 'Menyimpan…';
      try {
        // the whole picture as it was chosen stays the file it is
        const whole = file && w > art.width - 1 && h > art.height - 1, wide = Math.min(W, Math.round(w));
        await use(whole ? file : new File([await squeeze(wide, Math.round(wide * H / W), (p, to) => p.drawImage(art, x, y, w, h, 0, 0, to.width, to.height), me.limits.picture, file?.name || 'Cover')], 'homepage.webp'));
        d.close();
      } catch (e) { note.textContent = e.message; }
    }
    /* a moment that looks like the one before it takes its place, so what is left to choose from is really different */
    const add = (art) => {
      const s = el('canvas', { width: 32, height: 20 }), p = s.getContext('2d', { willReadFrequently: true }); p.imageSmoothingQuality = 'high'; p.drawImage(art, 0, 0, 32, 20);
      const look = p.getImageData(0, 0, 32, 20).data, last = moments.at(-1);
      let sum = 0, far = 0; if (last) look.forEach((v, i) => { const off = Math.abs(v - last.look[i]); sum += off; far = Math.max(far, off); });
      if (last && sum / look.length < 1.5 && far < 40) { last.art.close(); Object.assign(last, { art, look }); if (now === last) show(last, true); last.paint(); return; }
      const small = el('canvas', { width: 256, height: 160 }), m = { art, look, paint: () => { const q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(m.art, 0, 0, 256, 160); } };
      m.button = el('button', { type: 'button', 'aria-label': `Pilihan ${moments.length + 1}`, 'aria-pressed': 'false', onclick: () => { chosen = true; show(m); } }, small);
      moments.push(m); m.paint(); strip.append(m.button); strip.hidden = moments.length < 2;
      if (!chosen) { show(m); strip.scrollLeft = strip.scrollWidth; }   // the newest one, until the owner picks
    };
    const d = el('dialog', { class: 'ask crop', tabindex: '-1', 'aria-label': url ? 'Ambil ulang cover' : 'Atur cover' }, el('h2', { text: url ? 'Ambil ulang cover' : 'Atur cover' }), c, strip,
      el('label', { class: 'zoom' }, 'Perbesar', size), note, el('div', { class: 'row end' }, el('button', { type: 'button', class: 'btn', text: 'Batal', onclick: () => d.close() }), ready));
    const HELP = 'Geser gambar untuk mengatur posisinya.';
    async function fill() {
      if (file) { show({ art: await createImageBitmap(file).catch(() => { throw new Error(`${file.name}: gambar ini tidak bisa dibaca browser. Pakai JPG, PNG, atau WebP.`); }) }); note.textContent = HELP; return; }
      const tell = () => { note.textContent = `${moments.length ? 'Masih mengambil gambar berikutnya' : 'Membuka website'}… ${Math.round((Date.now() - from) / 1000)} detik`; };
      tell(); clock = setInterval(tell, 1000);
      try {
        for await (const [about, bytes] of incoming(await api('shot', { url, cover: true }, { at: 'shot', whole: true, signal: quit.signal }))) {
          if (about.done || quit.signal.aborted) break;
          const art = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }));
          if (quit.signal.aborted) { art.close(); break; }
          add(art);
        }
      } finally { clearInterval(clock); }
      if (quit.signal.aborted) return;
      if (!moments.length) throw new Error('Screenshot terputus. Coba lagi.');
      note.textContent = moments.length > 1 ? `Pilih gambar yang pas. ${HELP}` : HELP;
    }
    return new Promise((done, failed) => {
      let problem;
      d.addEventListener('close', () => { quit.abort(); clearInterval(clock); for (const m of moments.length ? moments : [now]) m?.art.close(); d.remove(); if (problem) failed(problem); else done(); });
      document.body.append(d); d.showModal(); d.focus();
      fill().catch((e) => { if (quit.signal.aborted) return; problem = e; d.close(); });
    });
  }
  /* a ZIP of a few files, stored as they are (pictures do not get smaller) */
  function zipOf(files) {
    const crc = (bytes) => { let c = -1; for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 && 0xEDB88320); } return ~c >>> 0; };
    const pack = (...pairs) => { const v = new DataView(new ArrayBuffer(pairs.reduce((n, [size]) => n + size, 0))); let at = 0; for (const [size, n] of pairs) { if (size === 2) v.setUint16(at, n, true); else v.setUint32(at, n, true); at += size; } return v.buffer; };
    const now = new Date(), time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const body = [], index = []; let at = 0, size = 0;
    for (const [path, bytes] of files) {
      const name = new TextEncoder().encode(path), about = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc(bytes)], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0]];
      body.push(pack([4, 0x04034b50], ...about), name, bytes);
      index.push(pack([4, 0x02014b50], [2, 20], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), name);
      at += 30 + name.length + bytes.length; size += 46 + name.length;
    }
    return new Blob([...body, ...index, pack([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0])], { type: 'application/zip' });
  }

  /* ---------- the other parts of the site: the list and the form follow admin/kit.mjs ---------- */
  let picsId = 0;
  async function contentView() {
    await refresh();
    frame(el('div', { class: 'head' }, el('h1', { text: 'Konten' })), el('ul', { class: 'rows' }, data.sections.map((s) => el('li', { class: 'project part' },
      el('div', { class: 'info' }, el('a', { class: 'name', href: `#/content/${s.name}`, text: s.title }), el('p', { class: 'soft', text: s.about }),
        (s.off || s.change || s.waiting) && el('p', { class: 'marks' }, s.off && el('span', { class: 'chip', text: 'Disembunyikan' }), s.change && el('span', { class: 'chip change', text: CHANGE.save }), s.clash && el('span', { class: 'chip clash', text: 'Berubah di develop' }), s.waiting && !s.change && el('span', { class: 'chip change', text: 'Di develop, belum live' }), s.change && el('small', { class: 'soft', text: when(s.at) }))),
      el('div', { class: 'row acts' }, el('a', { class: 'btn soft-btn', href: `#/content/${s.name}` }, icon('edit'), 'Edit'), btn([icon('eye'), 'Preview'], () => previewBox(s.id), 'soft-btn'))))));
  }
  async function sectionView(name, opened = []) {   // opened: which folded items were open before a save
    await refresh();
    const { fields, label } = me.sections[name], got = await api(`section&name=${name}`), { id, entry } = got, info = data.sections.find((s) => s.name === name);
    const uploads = got.uploads, pictures = got.pictures;
    let rev = got.rev, busy = 0;
    dirty = false;
    const state = el('span', { class: 'soft', role: 'status', text: info.change ? `Draft tersimpan ${when(info.at)}` : 'Sama dengan versi terbit' });
    const touch = () => { dirty = true; state.textContent = 'Belum disimpan'; };
    const TYPE = { email: 'email', phone: 'tel', url: 'url' };
    /* the Indonesian version belongs to the field, so it stays when the English is edited; `tr` is written again on every save */
    const idn = new Map(), idOf = (holder, key) => { if (!idn.has(holder)) idn.set(holder, {}); return (idn.get(holder)[key] ??= entry.tr?.[plain(holder[key] || '')] || ''); };
    const pairsOf = (fs, holder) => Object.entries(fs).flatMap(([k, f]) => (f.type === 'words' ? [[plain(holder[k] || ''), idOf(holder, k).trim()]] : f.type === 'tags' ? tagPairs(f, holder, k) : f.type === 'list' ? holder[k].flatMap((x) => pairsOf(f.fields, x)) : []));
    /* tags: two lines with commas, matched one by one; the Indonesian line shows the English where there is no translation */
    const split = (t) => t.split(',').map(plain).filter(Boolean), tagText = new Map();
    const tagOf = (holder, key) => { if (!tagText.has(holder)) tagText.set(holder, {}); return (tagText.get(holder)[key] ??= (holder[key] || []).some((t) => entry.tr?.[plain(t)]) ? holder[key].map((t) => entry.tr[plain(t)] || t).join(', ') : ''); };
    function tagPairs(f, holder, key) {
      const en = holder[key] || [], ids = split(tagOf(holder, key));
      if (ids.length && ids.length !== en.length) throw new Error(`${f.label}: ada ${en.length} dalam bahasa Inggris dan ${ids.length} dalam bahasa Indonesia. Samakan jumlahnya, atau kosongkan yang Indonesia.`);
      return en.map((t, i) => [plain(t), ids[i] && ids[i] !== plain(t) ? ids[i] : '']);
    }
    const tidyPeriod = (v) => { const m = /^(\d{1,2})\s*[,./]\s*(\d{2})\s*[-–—]\s*(?:(\d{1,2})\s*[,./]\s*(\d{2})|present)$/i.exec(v.trim()), two = (n) => n.padStart(2, '0'); return m ? `${two(m[1])},${m[2]} - ${m[3] ? `${two(m[3])},${m[4]}` : 'present'}` : v.trim(); };
    /* a choice between pictures or icons */
    const flat = (shape) => { const n = el('i', { class: 'pose-ico', 'aria-hidden': 'true' }); n.innerHTML = `<svg viewBox="0 0 24 24">${shape}</svg>`; return n; };
    function imageChoice(f, holder, key) {
      const id = `pics-${++picsId}`;
      return el('fieldset', { class: 'field poses' }, el('legend', {}, heading('span', f.label, f.hint)), el('div', { class: 'pose-row' }, f.options.map((o) => el('label', { class: 'pose' }, el('input', { type: 'radio', class: 'sr', name: id, value: o.value, checked: o.value === holder[key], onchange: () => { holder[key] = o.value; touch(); } }), o.svg ? flat(o.svg) : el('img', { src: o.img, alt: '', loading: 'lazy' }), el('span', { text: o.label })))));
    }
    /* a fixed number of pictures, each in its own place; an upload gets a new file name, so a visitor never sees an old copy */
    function slots(f, holder, key) {
      const row = el('div', { class: 'trio' }), waiting = new Set();
      const take = async (i, file) => {
        if (!file) return;
        busy++; waiting.add(i); draw();
        try {
          const { up, saved } = await send(file), name = `${up.key.slice(0, 16)}.${up.ext}`, path = f.folder + name;
          uploads[name] = { key: up.key, w: up.w, h: up.h }; pictures[path] = `/api/admin?do=image&key=${up.key}`; holder[key][i] = path; touch();
          if (saved) toast(`Gambar dikompres, ${(saved / 1e6).toFixed(1).replace('.', ',')} MB lebih ringan`);
        } catch (e) { toast(e.message, true); } finally { busy--; waiting.delete(i); draw(); }
      };
      const draw = () => row.replaceChildren(...f.slots.map((t, i) => { const src = pictures[holder[key][i]]; return el('div', { class: 'trio-one' }, el('div', { class: 'art feed' }, src && el('img', { src, alt: '' }), el('b', { text: t })),
        el('label', { class: 'btn' }, waiting.has(i) ? 'Mengupload…' : src ? 'Ganti' : 'Upload', el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', class: 'sr', disabled: waiting.has(i), 'aria-label': `${src ? 'Ganti' : 'Upload'} gambar ${t.toLowerCase()}`, onchange: (e) => take(i, e.target.files[0]) }))); }));
      draw();
      return el('div', { class: 'field', role: 'group', 'aria-label': f.label }, f.hint ? el('div', { class: 'label-row' }, el('span', { class: 'field-name', text: f.label }), tip(f.label, f.hint)) : el('span', { class: 'field-name', text: f.label }), row);
    }
    function field(f, holder, key) {
      if (f.type === 'list') return listOf(f, holder[key]);
      if (f.type === 'pictures') return slots(f, holder, key);
      if (f.toggle) {
        holder[key] ??= f.def;
        return el('div', { class: 'switch-row' }, el('label', { class: 'switch' }, el('input', { type: 'checkbox', role: 'switch', checked: holder[key], onchange: (e) => { holder[key] = e.target.checked; touch(); } }), f.label), f.hint && tip(f.label, f.hint));
      }
      if (f.type === 'flag') return el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: holder[key], onchange: (e) => { holder[key] = e.target.checked; touch(); } }), f.label);
      if (f.type === 'words') {
        idOf(holder, key);
        /* highlights: the chosen words get an asterisk on each side, or lose them; the line below shows the result */
        const withMarks = (n) => {
          if (!f.marks) return [n];
          const shown = el('p', { class: 'marks-view', 'aria-hidden': 'true' }), show = () => shown.replaceChildren(...n.value.split(/\*([^*]+)\*/).map((t, i) => (i % 2 ? el('mark', { text: t }) : t)));
          n.addEventListener('input', show); show();
          const mark = () => {
            const v = n.value; let a = n.selectionStart, b = n.selectionEnd;
            while (a < b && /\s/.test(v[a])) a++; while (b > a && /\s/.test(v[b - 1])) b--;
            const left = v.lastIndexOf('*', a - 1), right = v.indexOf('*', b), inside = a > 0 && left >= 0 && right >= 0 && (v.slice(0, a).split('*').length - 1) % 2 === 1 && !v.slice(a, b).includes('*');
            if (inside) { n.setRangeText('', right, right + 1); n.setRangeText('', left, left + 1); n.setSelectionRange(a - 1, b - 1); }   // highlighted already: take it away
            else {
              const words = v.slice(a, b).replace(/\*/g, '');
              if (!words) { toast('Pilih dulu kata yang mau di-stabilo.', true); n.focus(); return; }
              const whole = v.slice(a, b);
              n.setRangeText(/^\*[^*]+\*$/.test(whole) ? words : `*${words}*`, a, b, 'select');
            }
            n.dispatchEvent(new Event('input')); n.focus();
          };
          return [n, el('div', { class: 'row mark-row' }, btn('Stabilo', mark, 'soft-btn', { onmousedown: (e) => e.preventDefault() }), tip('Stabilo', 'Pilih kata, lalu tekan Stabilo. Tekan lagi untuk menghapus.')), shown];
        };
        const make = (value, set, props) => { const n = el(f.area ? 'textarea' : 'input', { maxlength: String(f.max || 1500), ...(f.area ? { rows: '3' } : { type: 'text' }), ...props, oninput: (e) => { set(e.target.value); touch(); } }); n.value = value; return n; };
        const lang = (cls, title, n, hint) => { const [box, ...more] = withMarks(n); return el('div', { class: cls }, labelled(title, box, hint), ...more); };
        return el('div', { class: 'field' }, lang('field-one', f.label, make(holder[key] || '', (v) => { holder[key] = v; }), f.hint),
          lang('idn', `${f.label}, bahasa Indonesia`, make(idOf(holder, key), (v) => { idn.get(holder)[key] = v; }, { lang: 'id', placeholder: 'Kosong: teks Inggris yang tampil' })));
      }
      if (f.type === 'tags') {
        tagOf(holder, key);
        const line = (value, set, props) => el('input', { type: 'text', maxlength: '400', value, ...props, oninput: (e) => { set(e.target.value); touch(); } });
        return el('div', { class: 'field' }, labelled(f.label, line((holder[key] || []).join(', '), (v) => { holder[key] = split(v); }), f.hint),
          el('label', { class: 'idn' }, el('span', { text: `${f.label}, bahasa Indonesia` }), line(tagOf(holder, key), (v) => { tagText.get(holder)[key] = v; }, { lang: 'id', placeholder: 'Urutan sama. Kosong: teks Inggris yang tampil' })));
      }
      if (f.type === 'choice' && (f.options[0].img || f.options[0].svg)) return imageChoice(f, holder, key);
      if (f.type === 'choice') return choice(f.label, f.options.map((o) => [o.value, o.label]), holder[key], (v) => { holder[key] = v; touch(); }, f.hint);
      const input = el('input', { type: TYPE[f.type] || 'text', maxlength: String(f.max || 400), value: holder[key] || '', autocapitalize: TYPE[f.type] ? 'none' : null, placeholder: f.type === 'url' ? 'https://' : null, oninput: (e) => { holder[key] = e.target.value; touch(); },
        onchange: (e) => { const v = e.target.value.trim(); if (f.type === 'period') e.target.value = holder[key] = tidyPeriod(v); if (f.type === 'url' && v && !/^[a-z]+:/i.test(v)) e.target.value = holder[key] = `https://${v}`; } });
      return el('div', { class: 'field' }, labelled(f.label, input, f.hint));
    }
    function listOf(f, items) {
      const open = new Set(items.filter((x, i) => opened[i])), nameOf = (x) => { const [first, ...more] = f.fold.map((k) => x[k]); return [el('b', { text: first || `${f.item} baru` }), el('small', { class: 'soft', text: more.filter(Boolean).join(' · ') })]; };
      const rows = el('div', { class: 'items' }), add = btn(`+ Tambah ${f.item.toLowerCase()}`, () => { const fresh = Object.fromEntries(Object.entries(f.fields).map(([k, x]) => [k, /^(tags|list)$/.test(x.type) ? [] : x.type === 'flag' ? false : x.type === 'pictures' ? Array(x.count).fill('') : x.type === 'choice' ? x.options[0].value : ''])); items.push(fresh); open.add(fresh); touch(); draw(); rows.lastElementChild.querySelector('.field input')?.focus(); });
      const move = (i, to) => { items.splice(to, 0, ...items.splice(i, 1)); touch(); draw(); rows.children[to].querySelector(to < i ? '.up:not(:disabled), .down' : '.down:not(:disabled), .up').focus(); };
      const folded = (x, i) => {
        const title = el('span', {}, nameOf(x)), body = el('div', { class: 'fold-body' });
        const fill = () => { if (!body.children.length) { body.append(...Object.entries(f.fields).map(([k, x2]) => field(x2, x, k))); requestAnimationFrame(() => body.querySelectorAll('textarea').forEach((t) => { t.style.height = `${t.scrollHeight + 2}px`; })); } };
        if (open.has(x)) fill();
        return el('details', { open: open.has(x), ontoggle: (e) => { if (e.target.open) { open.add(x); fill(); } else open.delete(x); }, oninput: () => title.replaceChildren(...nameOf(x)), onchange: () => title.replaceChildren(...nameOf(x)) }, el('summary', {}, title), body);
      };
      const draw = () => {
        rows.replaceChildren(...items.map((x, i) => el('fieldset', { class: f.fold ? 'item fold' : 'item', 'aria-label': f.fold ? `${f.item} ${i + 1}` : null }, !f.fold && el('legend', { text: `${f.item} ${i + 1}` }),
          el('div', { class: 'item-acts row' }, btn('↑', () => move(i, i - 1), 'soft-btn up', { 'aria-label': `Naikkan ${f.item.toLowerCase()} ${i + 1}`, title: 'Naikkan' }), btn('↓', () => move(i, i + 1), 'soft-btn down', { 'aria-label': `Turunkan ${f.item.toLowerCase()} ${i + 1}`, title: 'Turunkan' }),
            btn(bin(), () => { items.splice(i, 1); touch(); draw(); add.focus(); }, 'soft-btn danger-text icon', { 'aria-label': `Hapus ${f.item.toLowerCase()} ${i + 1}`, title: 'Hapus' })),
          f.fold ? folded(x, i) : Object.entries(f.fields).map(([k, x2]) => field(x2, x, k)))));
        rows.querySelectorAll('.item').forEach((n, i) => { n.querySelector('.up').disabled = i === 0; n.querySelector('.down').disabled = i === items.length - 1; n.querySelector('.icon').disabled = items.length <= (f.min || 0); });
        add.disabled = items.length >= f.max;
      };
      draw();
      return el('section', { class: 'box' }, heading('h2', f.label, f.hint), rows, el('div', { class: 'row' }, add));
    }
    async function save(quiet) {
      if (busy) throw new Error('Tunggu sampai upload selesai.');
      const out = await api('save-section', { id, rev, uploads, entry: { ...entry, tr: Object.fromEntries(pairsOf(fields, entry).filter(([en, t]) => en && t)) } });
      rev = out.rev; dirty = false;
      await refresh();
      if (!quiet) { toast(rev ? 'Draft tersimpan. Situs belum berubah.' : 'Tidak ada perubahan dari versi terbit.'); await sectionView(name, [...document.querySelectorAll('.fold details')].map((d) => d.open)); }
    }
    // single fields share a box; a list has its own. The order is the order of the kit
    const boxes = [];
    for (const [k, f] of Object.entries(fields)) {
      const node = field(f, entry, k);
      if (f.type === 'list') boxes.push(node); else if (f.toggle) boxes.push(el('section', { class: 'box' }, node)); else if (boxes.at(-1)?.matches('.plain')) boxes.at(-1).append(node); else boxes.push(el('section', { class: 'box plain' }, node));
    }
    const drop = (ask1, words, yes) => async () => { if (await ask(ask1, words, yes, true)) { await api('discard', { id }); dirty = false; toast('Draft dihapus'); await sectionView(name); } };
    frame(el('div', { class: 'head' }, el('div', {}, el('a', { class: 'back', href: '#/content', text: '← Konten' }), el('h1', { text: label }))),
      got.clash && el('div', { class: 'note bad' }, el('p', { text: 'Bagian ini berubah di develop sejak draft dibuat. Pilih versi yang mau dipakai.' }), el('div', { class: 'row' }, btn('Pakai draft-ku', async () => { await api('keep', { id }); toast('Draft-mu akan menggantikan versi di develop'); await sectionView(name); }), btn('Pakai versi develop', drop('Pakai versi develop?', 'Draft ini dihapus permanen.', 'Hapus draft')))),
      el('div', { class: 'editor with-id' }, boxes), el('div', { class: 'bar' }, state, el('div', { class: 'row' }, info.change && btn('Buang perubahan', drop(about('Buang perubahan', label), 'Draft dihapus permanen. Versi yang sudah terbit tidak berubah.', 'Hapus'), 'quiet danger-text'),
        btn('Preview', async () => { if (dirty) await save(true); state.textContent = rev ? `Draft tersimpan ${when(new Date().toISOString())}` : 'Sama dengan versi terbit'; previewBox(id); }), btn('Save Draft', () => save()), btn('Publish', async () => { if (dirty) await save(true); chosen = new Set([id]); go('#/publish'); }, 'main'))));
  }

  /* ---------- publish ---------- */
  let chosen = null, timer = 0;
  /* taking a waiting change back: the request that does it, and what the question says about it. Archive, delete and restore only take the mark off (edited words stay); an edit or a new draft is gone for good */
  const UNDO = {
    archive: ['restore', 'Tidak jadi diarsipkan'], delete: ['undelete', 'Tidak jadi dihapus'], restore: ['archive', 'Tetap di arsip'],
    save: ['discard', 'Hasil edit dihapus permanen, kembali ke versi terakhir yang dipublish'], new: ['discard', 'Draft baru dihapus permanen, termasuk gambarnya']
  };
  async function undo(list) {
    const kinds = Object.keys(UNDO).filter((k) => list.some((p) => p.change === k)), lost = kinds.some((k) => UNDO[k][0] === 'discard');
    if (!await ask(`Batalkan ${list.length} perubahan?`, kinds.map((k) => el('p', {}, el('b', { text: `${UNDO[k][1]}: ` }), list.filter((p) => p.change === k).map((p) => p.title).join(', '))), 'Ya, batalkan', lost, 'Tidak')) return;
    try {
      for (const p of list) await api(UNDO[p.change][0], { id: p.id });
      await refresh();
      const left = [...data.projects, ...data.sections].filter((p) => p.change && list.some((x) => x.id === p.id));
      toast(left.length ? `Dibatalkan. Hasil edit masih tersimpan: ${left.map((p) => p.title).join(', ')}` : `${list.length} perubahan dibatalkan`);
    } finally { chosen = new Set(); await publishView(); chosen = null; }   // what is left is not ticked by itself
  }
  async function publishView() {
    await refresh();
    const all = [...data.projects, ...data.sections], list = all.filter((p) => p.change), ready = list.filter((p) => !p.clash), wait = [...all.filter((p) => p.waiting && !p.change), ...data.removed.map((p) => ({ title: `${p.title} (dihapus)` }))];
    const picked = new Set(ready.filter((p) => !chosen || chosen.has(p.id)).map((p) => p.id));
    // texts without an Indonesian version: shown under the project and asked about once, but the owner may publish anyway
    const lacking = (p) => (p.noId || []).map((x) => `${x.file ? `${x.file.replace(/\.[^.]+$/, '')}: ` : ''}${x.fields.join(', ')}`);
    const noId = (p) => { const l = lacking(p); return l.length ? el('div', { class: 'no-id' }, el('p', {}, el('b', { text: 'Belum ada bahasa Indonesia. ' }), 'Di halaman Indonesia, teks ini tampil dalam bahasa Inggris:'), el('ul', {}, l.slice(0, 4).map((t) => el('li', { text: t })), l.length > 4 && el('li', { text: `dan ${l.length - 4} gambar lain` })), el('a', { href: `#/p/${p.id}`, text: 'Lengkapi' })) : ''; };
    const send = btn('Publish', async () => {
      const bare = ready.filter((p) => picked.has(p.id) && p.noId?.length);
      if (bare.length && !await ask('Publish tanpa bahasa Indonesia?', `Teks Indonesia belum lengkap di ${bare.map((p) => p.title).join(', ')}. Yang kosong akan tampil dalam bahasa Inggris. Kamu bisa melengkapinya nanti.`, 'Tetap publish', false, 'Lengkapi dulu')) return;
      data.job = (await api('publish', { ids: [...picked] })).job; chosen = null; await publishView();
    }, 'main');
    const back = btn('Batalkan', () => undo(ready.filter((p) => picked.has(p.id))));
    const sync = () => { back.disabled = !picked.size || running(); send.textContent = picked.size ? `Publish ${picked.size} perubahan` : 'Publish'; send.disabled = !picked.size || !data.publish || running(); };
    frame(el('div', { class: 'head' }, el('h1', { text: 'Publish' })), !data.publish && el('p', { class: 'note', text: 'Publish belum aktif. Hubungkan GitHub App dulu; langkahnya ada di admin/README.md.' }), data.job && jobCard(data.job),
      el('section', { class: 'box' }, el('h2', { text: 'Perubahan yang belum dipublish' }), list.length ? el('ul', { class: 'changes' }, list.map((p) => el('li', {}, el('label', { class: 'check' }, el('input', { type: 'checkbox', disabled: p.clash, checked: picked.has(p.id), onchange: (e) => { if (e.target.checked) picked.add(p.id); else picked.delete(p.id); sync(); } }), el('span', {}, el('b', { text: p.title }), el('small', { class: p.change === 'delete' ? 'danger-text' : 'soft', text: `${me.categories[p.category] || 'Konten'} · ${CHANGE[p.change]} · ${when(p.at)}` }))), p.clash ? el('a', { href: p.name ? `#/content/${p.name}` : `#/p/${p.id}`, text: 'Pilih versi' }) : btn('Preview', () => previewBox(p.id, p.category), 'quiet'), noId(p)))) : el('p', { class: 'soft', text: 'Tidak ada. Edit proyek atau konten lalu tekan Save Draft.' }),
        list.length ? el('div', { class: 'row end' }, back, send) : ''),
      wait.length && !running() ? el('section', { class: 'box' }, el('h2', { text: 'Sudah disimpan, belum tayang' }), el('p', { text: wait.map((p) => p.title).join(', ') }), el('div', { class: 'row end' }, btn('Lanjutkan rilis', async () => { data.job = (await api('publish', { ids: [], release: true })).job; await publishView(); }, '', { disabled: !data.publish }))) : '');
    sync();
    if (running()) poll(); else clearTimeout(timer);
  }
  const ORDER = [['commit', 'Perubahan disimpan'], ['pr', 'Rilis disiapkan'], ['checks', 'Pemeriksaan'], ['merge', 'Rilis disetujui'], ['live', 'Tayang di blancanvas.id']];
  const CHECKS = { checks: ['Pemeriksaan isi website', 'Sedang diperiksa'], Vercel: ['Menyiapkan website', 'Sedang diproses'] };   // the required checks in plain words; one that is not listed keeps its own name
  const WAITS = { review: 'Rilis ini perlu disetujui dulu di GitHub.', changes: 'Pemeriksa meminta perubahan di GitHub.', blocked: 'Rilis ditahan oleh aturan di GitHub. Buka untuk melihat syaratnya.', github: 'Memastikan perubahan ini bisa dirilis.' };
  function jobCard(j) {
    const at = { commit: 0, pr: 1, confirm: 1, checks: 2, merge: 3, merged: 4, live: 5 }[j.state === 'failed' ? j.failedAt : j.state] ?? 0;
    const link = (url, t) => (/^https:\/\//.test(url || '') ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: t }) : t);
    const swap = (r) => { data.job = r.job; return publishView(); };
    const what = j.items.length ? j.items.map((i) => i.title).join(', ') : 'Rilis perubahan yang sudah disimpan';
    return el('section', { class: `box job ${j.state}` }, el('div', { class: 'head' }, el('div', {}, el('h2', { text: what }), el('p', { class: 'soft', text: when(j.at) })), el('strong', { class: `chip job-${j.state}`, role: 'status', text: j.state === 'merge' && ['review', 'changes'].includes(j.waits) ? 'Menunggu persetujuan' : JOB[j.state] })),
      j.state !== 'stopped' && el('ol', { class: 'steps' }, ORDER.map(([k, t], i) => el('li', { class: i < at ? 'done' : i === at && j.state === 'failed' ? 'bad' : i === at ? 'now' : '' }, t))),
      j.trouble && el('p', { class: 'note bad', text: j.trouble }), j.state === 'merge' && j.waits && el('p', { class: 'note', text: WAITS[j.waits] + (j.said ? ` (${j.said})` : '') }, j.pr && j.waits !== 'github' && [' ', link(j.pr.url, 'Buka di GitHub')]),
      j.state === 'merged' && el('p', { class: 'soft', text: 'Rilis sudah disetujui. Website sedang diperbarui. Statusnya berubah sendiri begitu sudah tayang.' }),
      j.state === 'live' && j.indexing && el('p', { class: 'soft' }, 'Halaman yang berubah masuk ke Indexing otomatis. ', el('a', { href: '#/indexing', text: 'Lihat statusnya' })),
      j.state === 'confirm' && j.others && el('div', { class: 'note' }, el('h3', { text: `${j.others.total} perubahan lain akan ikut tayang` }), el('ul', { class: 'commits' }, j.others.commits.map((c) => el('li', {}, link(c.url, c.title), el('small', { class: 'soft', text: `${c.author} · ${when(c.at)}` })))),
        el('details', {}, el('summary', { text: `${j.others.files.length}${j.others.files.length >= 300 ? '+' : ''} file berubah` }), el('ul', { class: 'files' }, j.others.files.map((f) => el('li', { text: `${f.name}${f.shared ? ' (termasuk perubahanmu)' : ''}` })))),
        el('div', { class: 'row' }, btn('Hentikan', async () => swap(await api('cancel', {}))), btn('Setuju, lanjutkan', async () => swap(await api('confirm', { head: j.head })), 'main'))),
      j.checks && ['checks', 'merge', 'failed'].includes(j.state) && el('ul', { class: 'checks' }, j.checks.filter((c) => c.required).map((c) => el('li', { class: c.state }, el('i', { 'aria-hidden': 'true' }), el('span', {}, CHECKS[c.name]?.[0] || c.name, el('small', { class: 'soft' }, c.state === 'success' ? 'Selesai' : c.state === 'pending' ? CHECKS[c.name]?.[1] || 'Sedang diperiksa' : ['Gagal', c.says && ` · ${c.says}`, c.url && [' · ', link(c.url, 'Lihat detail')]]))))),
      j.state === 'failed' && el('div', { class: 'note bad' }, el('p', { text: j.error.message }), j.error.files?.length && el('ul', { class: 'files' }, j.error.files.map((f) => el('li', { text: f }))), j.error.url && el('p', {}, link(j.error.url, 'Lihat detail')),
        el('div', { class: 'row' }, btn('Coba lagi', async () => swap(await api('retry', {})), 'main'), j.pr && link(j.pr.url, 'Buka di GitHub'))),
      ['checks', 'merge'].includes(j.state) && el('div', { class: 'row end' }, btn('Hentikan', async () => { if (await ask('Hentikan publish?', 'Perubahanmu tetap tersimpan, tetapi belum tayang. Kamu bisa melanjutkannya kapan saja.', 'Hentikan')) swap(await api('cancel', {})); }, 'quiet')),
      j.state === 'stopped' && el('p', { class: 'soft', text: j.commit ? 'Perubahanmu sudah disimpan. Tekan Lanjutkan rilis kapan pun kamu siap.' : 'Belum ada yang disimpan.' }));
  }
  function poll() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!running()) return;
      if (data.job.state === 'confirm' && data.job.others) { if (location.hash === '#/publish') timer = setTimeout(poll, 15000); return; }   // waiting for the owner
      const before = JSON.stringify(data.job), state = data.job.state;
      try { data.job = (await api('advance', {})).job; } catch (e) { if (e.status !== 409) toast(e.message, true); }
      if (data.job.state === 'live' && state !== 'live') { toast('Perubahan sudah tayang.'); if (data.job.indexing) { indexed = await api('indexing'); indexPoll(); } }
      if (JSON.stringify(data.job) !== before && location.hash === '#/publish') await publishView(); else if (JSON.stringify(data.job) !== before && /^(#\/)?$/.test(location.hash)) await listView();
      poll();
    }, data.job.state === 'commit' || data.job.state === 'pr' ? 300 : 4000);
  }

  /* ---------- indexing ---------- */
  let indexed = null, indexTimer = 0, indexDraw = null, indexShow = 'todo';   // indexed: what the server last said (admin/server/indexing/run.mjs)
  const ENGINES = [['google', 'GSC', 'Sudah masuk indeks Google?'], ['aeo', 'AEO', 'Teksnya cukup jadi jawaban?'], ['geo', 'GEO', 'AI paham ini karya siapa?'], ['bing', 'Bing', 'Alamatnya sudah dikirim?']];
  const SAYS = { google: { ok: 'terindeks', wait: 'belum terindeks', failed: 'gagal', off: 'belum tersambung' }, aeo: { ok: 'teksnya cukup', lack: 'teksnya masih kurang', failed: 'gagal' }, geo: { ok: 'datanya lengkap', lack: 'belum punya data untuk AI', failed: 'gagal' },
    bing: { ok: 'terkirim', same: 'terkirim', local: 'tidak dikirim dari localhost', failed: 'gagal' } };
  const RUN = { running: 'Sedang berjalan', done: 'Selesai', failed: 'Berhenti karena error', stopped: 'Dihentikan' };
  const BY = { hand: 'Index manual', again: 'Refresh status', publish: 'Otomatis setelah publish', daily: 'Otomatis harian' };
  const away = (url, text, cls = '') => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: cls || null, text });
  /* the name of a page; an Indonesian page (its name ends in " (ID)", admin/server/indexing/pages.mjs) starts with an ID mark */
  const pageName = (name) => (name.endsWith(' (ID)') ? [el('span', { class: 'in-id', title: 'Versi bahasa Indonesia', text: 'ID' }), ' ', name.slice(0, -5)] : [name]);
  const failedAt = (p) => ENGINES.filter(([k]) => p[k]?.state === 'failed'), needs = (p) => ENGINES.some(([k]) => ['failed', 'wait', 'lack'].includes(p[k]?.state));
  const indexStart = async (what) => { indexed = await api(`indexing-${what}`, {}); indexDraw?.(); indexPoll(); };
  /* once a day the pages not in order yet are looked at again; the server knows whether it is time */
  async function indexDaily() {
    if (!me || indexed?.run?.state === 'running') return;
    const s = await api('indexing-recheck', { daily: true }, { quiet: true }).catch(() => null);
    if (s?.run?.state === 'running') { indexed = s; indexDraw?.(); indexPoll(); }
  }
  setInterval(indexDaily, 36e5);
  function indexDone() {
    const { by } = indexed.run, left = indexed.pages.filter(needs).length;
    if (by === 'daily' && location.hash !== '#/indexing') return;   // nobody asked for it on this page
    toast(by === 'again' || by === 'daily' ? `Status diperbarui. ${left ? `${left} halaman belum beres.` : 'Semua halaman beres.'}` : 'Indexing selesai.');
  }

  /* how the whole site stands, page by page as last looked at: a run for a few pages changes only those pages in it */
  function engineBar([key, name, about], pages, total) {
    const count = {};
    for (const p of pages) if (p[key]) { const k = p[key].state === 'same' ? 'ok' : p[key].state; count[k] = (count[k] || 0) + 1; }   // sent now or before: sent
    const part = Object.keys(SAYS[key]).filter((k) => count[k]), off = key === 'google' && !indexed.connected, none = total - part.reduce((n, k) => n + count[k], 0);
    const words = off ? 'Belum tersambung' : [...part.map((k) => `${count[k]} ${SAYS[key][k]}`), ...(none ? [`${none} belum dicek`] : [])].join(' · ');
    return el('li', {}, el('div', { class: 'eng-head' }, el('b', { text: name }), !off && el('span', { text: `${count.ok || 0}/${total}` })),
      el('div', { class: 'meter', 'aria-hidden': 'true' }, !off && part.map((k) => { const i = el('i', { class: `is-${k}` }); i.style.width = `${count[k] / total * 100}%`; return i; })),
      el('small', { class: 'soft', text: words }), el('small', { class: 'soft eng-about', text: about }));
  }
  function siteCard() {
    const { pages, run } = indexed, total = new Set([...pages.map((p) => p.url), ...(run?.urls || [])]).size, times = pages.map((p) => p.at).filter(Boolean).sort(), [first, last] = [when(times[0]), when(times.at(-1))];
    return pages.length > 0 && el('section', { class: 'box job indexing whole' }, el('div', {}, el('h2', { text: `Semua halaman · ${total}` }), el('p', { class: 'soft', text: first === last ? `Dicek ${last}` : `Hasil cek terakhir tiap halaman, dari ${first} sampai ${last}` })),
      el('ul', { class: 'engines' }, ENGINES.map((e) => engineBar(e, pages, total))));
  }
  /* the pages of the last run by name; a run past every page needs no names */
  function runNames(run, pages) {
    if (run.by === 'hand' || !run.urls.length) return null;
    const line = (u) => {
      const p = pages.get(u), waits = run.state !== 'done' && run.left.includes(u), open = p ? ENGINES.filter(([k]) => ['failed', 'wait', 'lack'].includes(p[k]?.state)) : [];
      const state = waits || !p ? 'off' : failedAt(p).length ? 'failed' : open.length ? 'wait' : 'ok';
      return el('li', { class: `is-${state}` }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', {}, pageName(p?.title || u.replace(/^https:\/\/[^/]+/, ''))), ` · ${state === 'off' ? (run.state === 'running' ? 'menunggu giliran' : 'belum dicek') : open.length ? open.map(([k, n]) => `${n} ${SAYS[k][p[k].state]}`).join(', ') : 'beres'}`));
    };
    return el('ul', { class: 'said' }, run.urls.map(line));
  }
  function runCard() {
    const { run, sitemap, waiting } = indexed, pages = new Map(indexed.pages.map((p) => [p.url, p]));
    if (!run) return el('section', { class: 'box' }, el('h2', { text: 'Belum pernah dijalankan' }), el('p', { class: 'soft', text: 'Tekan Index Manual untuk memproses semua halaman. Setelah itu, setiap proyek yang dipublish masuk ke sini otomatis.' }));
    const total = run.urls.length, through = total - run.left.length, next = run.left[0], live = run.state === 'running';
    const now = run.step === 'start' ? 'Membaca daftar halaman dan mengirim sitemap' : run.step === 'send' ? 'Mengirim halaman yang berubah ke Bing' : ['Sedang dicek: ', pageName(pages.get(next)?.title || next.replace(/^https:\/\/[^/]+/, ''))];
    const MAP = { ok: 'Sitemap terkirim ke Google', local: 'Sitemap tidak dikirim dari localhost', failed: `Sitemap gagal dikirim: ${sitemap?.text}` };
    return el('section', { class: 'box job indexing' }, el('div', { class: 'head' }, el('div', {}, el('p', { class: 'soft', text: live ? 'Proses sekarang' : 'Proses terakhir' }), el('h2', { text: BY[run.by] + (total ? ` · ${total} halaman` : '') }), el('p', { class: 'soft', text: when(run.doneAt || run.at) })), el('strong', { class: `chip run-${run.state}`, text: RUN[run.state] })),
      live && el('div', { class: 'going' }, el('p', {}, el('b', {}, now), total > 0 && el('span', { text: `${through} dari ${total} halaman` })), el('progress', { max: total || 1, value: total ? through : null, 'aria-label': 'Kemajuan indexing' })),
      run.state === 'failed' && el('p', { class: 'note bad', text: run.error }),
      runNames(run, pages),
      sitemap && MAP[sitemap.state] && (sitemap.state === 'failed' || ['hand', 'publish'].includes(run.by)) && el('p', { class: sitemap.state === 'failed' ? 'note bad' : 'soft', text: MAP[sitemap.state] }),
      run.gone.length > 0 && el('p', { class: 'soft', text: `${run.gone.length} halaman sudah tidak ada di website: ${run.gone.map((u) => u.replace(/^https:\/\/[^/]+/, '')).join(', ')}` }),
      waiting > 0 && el('p', { class: 'soft', text: `${waiting} halaman dari publish terbaru menunggu giliran` }),
      live && el('div', { class: 'row end' }, btn('Hentikan', async () => { indexed = await api('indexing-stop', {}); indexDraw?.(); }, 'quiet')));
  }
  const inRun = (p) => { const { run } = indexed; return !!run && run.by !== 'hand' && run.step !== 'start' && run.urls.includes(p.url) && !run.left.includes(p.url); };
  function pageRow(p) {
    const line = ([k, name]) => { const r = p[k]; return r && el('li', { class: `is-${r.state}` }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { text: `${name}: ` }), r.text || (SAYS[k][r.state] || '').replace(/^./, (c) => c.toUpperCase()), k === 'google' && r.crawled && el('small', { class: 'soft', text: ` · dibaca ${when(r.crawled)}` }))); };
    const bad = failedAt(p);
    return el('li', { class: 'page-row' }, el('div', { class: 'info' }, el('p', { class: 'marks' }, el('b', { class: 'name' }, pageName(p.title)), inRun(p) && el('span', { class: 'chip run-done', text: 'Baru dicek' }), bad.length > 0 && el('span', { class: 'chip clash', text: `Gagal: ${bad.map(([, n]) => n).join(', ')}` })), away(p.url, p.url.replace(/^https:\/\/(www\.)?/, ''), 'soft page-link'), el('ul', { class: 'said' }, ENGINES.map(line)), p.fixes.map((text) => el('p', { class: 'fix' }, el('b', { text: 'Cara memperbaiki: ' }), text)), p.at && el('p', { class: 'soft looked', text: `Dicek ${when(p.at)}` })),
      el('div', { class: 'row acts' }, p.google?.link && away(p.google.link, 'Buka di GSC', 'btn soft-btn')));
  }
  async function indexingView() {
    if (!indexed) frame(el('p', { class: 'boot', text: 'Memuat indexing…' }));
    indexed = await api('indexing');
    const all = btn('Index Manual', () => indexStart('start'), 'main'), card = el('div', {}), list = el('ul', { class: 'rows' }), again = btn('Refresh Status', () => indexStart('recheck'));
    const tabs = el('div', { class: 'seg', role: 'group', 'aria-label': 'Halaman yang ditampilkan' }), tip = el('p', { class: 'soft tip' }), box = el('section', {}, el('div', { class: 'tools list-tools' }, tabs), tip, list);
    const said = el('p', { class: 'sr', role: 'status' });
    let last = '';
    frame(el('div', { class: 'head' }, el('div', {}, el('h1', { text: 'Indexing' }), el('p', { class: 'soft', text: 'Status setiap halaman di GSC, AEO, GEO, dan Bing.' })), el('div', { class: 'row' }, again, all)),
      !indexed.connected && el('p', { class: 'note', text: 'Google Search Console belum tersambung, jadi status indeks Google belum bisa dibaca. Langkahnya ada di admin/README.md. Tombol "Buka di GSC" tetap bisa dipakai.' }),
      said, card, el('details', { class: 'legend' }, el('summary', { text: 'Panduan dan arti warna' }), el('ul', { class: 'said' }, [
        ['ok', 'Hijau', 'beres. Di GSC artinya sudah terindeks, di Bing artinya alamatnya sudah terkirim.'], ['lack', 'Kuning', 'halamannya bisa dibuka, tetapi belum terindeks Google (GSC), teksnya kurang (AEO), atau datanya belum ada (GEO).'],
        ['off', 'Abu-abu', 'tidak ada yang dikerjakan: belum tersambung, belum dicek, atau tidak dikirim dari localhost.'], ['failed', 'Merah', 'gagal. Alasan dan link halamannya ada di tab Gagal.']
      ].map(([k, name, text]) => el('li', { class: `is-${k}` }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { text: `${name}: ` }), text)))),
        el('ul', { class: 'said' }, [
          ['Refresh Status', 'mengecek ulang halaman yang belum beres atau gagal. Berjalan otomatis sekali sehari saat dashboard dibuka.'], ['Index Manual', 'mengecek semua halaman.'],
          ['AEO dan GEO', 'mengukur kesiapan halaman, bukan apakah AI sudah menyebutnya.']
        ].map(([name, text]) => el('li', {}, el('span', {}, el('b', { text: `${name}: ` }), text))))), box);
    indexDraw = () => {
      if (!card.isConnected) return;
      const busy = indexed.run?.state === 'running', todo = indexed.pages.filter(needs), bad = todo.filter((p) => failedAt(p).length),
        groups = [['todo', 'Belum beres', todo.filter((p) => !failedAt(p).length)], ['bad', 'Gagal', bad], ['done', 'Beres', indexed.pages.filter((p) => !needs(p))]];   // every page is in one of them
      all.disabled = busy; again.hidden = !indexed.pages.length; again.disabled = busy || !todo.length; again.textContent = todo.length ? `Refresh Status (${todo.length})` : 'Refresh Status'; box.hidden = !indexed.pages.length;
      said.textContent = indexed.run ? `Indexing: ${RUN[indexed.run.state]}` : '';
      card.replaceChildren(...[siteCard(), runCard()].filter(Boolean));
      const key = JSON.stringify([indexShow, indexed.pages, indexed.run?.id, indexed.run?.left]);
      if (key === last) return;   // the list stays as it is, with the focus where it was
      last = key;
      const focus = tabs.contains(document.activeElement) ? indexShow : '';
      tabs.replaceChildren(...groups.map(([k, t, of]) => el('button', { type: 'button', 'data-k': k, 'aria-pressed': String(indexShow === k), text: `${t} (${of.length})`, onclick: () => { indexShow = k; indexDraw(); } })));
      if (focus) tabs.querySelector(`[data-k="${focus}"]`).focus();
      // what a publish just changed comes first
      const found = groups.find(([k]) => k === indexShow)[2], first = (p) => indexed.run?.by === 'publish' && inRun(p), at = (p) => indexed.run.urls.indexOf(p.url), shown = [...found.filter(first).sort((a, b) => at(a) - at(b)), ...found.filter((p) => !first(p))];
      tip.textContent = `${indexed.sitemap?.state === 'ok' ? 'Google sudah menerima daftar halaman ini, jadi kamu tinggal menunggu. ' : ''}Kalau mau minta didahulukan, tekan "Buka di GSC", lalu "Request indexing".`;
      tip.hidden = indexShow !== 'todo' || !shown.some((p) => p.google?.state === 'wait');
      list.replaceChildren(...(shown.length ? shown.map((p) => pageRow(p)) : [el('li', { class: 'empty' }, el('p', { text: { todo: 'Tidak ada yang belum beres.', bad: 'Tidak ada yang gagal.', done: 'Belum ada halaman yang beres.' }[indexShow] }))]));
    };
    indexDraw();
  }
  function indexPoll() {
    clearTimeout(indexTimer);
    if (indexed?.run?.state !== 'running') return;
    indexTimer = setTimeout(async () => {
      let wait = 250;
      try { const id = indexed?.run?.id; indexed = await api('indexing-advance', {}); if (indexed.run?.busy) wait = 2500; if (indexed.run?.id === id && indexed.run.state === 'done') indexDone(); indexDraw?.(); } catch (e) { wait = 8000; if (e.status !== 409) toast(e.message, true); }
      if (indexed.run?.state === 'running') { clearTimeout(indexTimer); indexTimer = setTimeout(indexPoll, wait); }
    }, 50);
  }

  /* ---------- where to go ---------- */
  let here = null;
  async function route() {
    const hash = location.hash || '#/';
    if (dirty && here !== null && hash !== here) {
      const to = hash;
      history.replaceState(null, '', here);
      if (!await ask('Tinggalkan editor?', 'Perubahan yang belum disimpan akan hilang.', 'Tinggalkan', true)) return;
      dirty = false; location.hash = to; return;
    }
    here = hash;
    scrollTo(0, 0);
    try {
      let m;
      if ((m = hash.match(/^#\/p\/([a-z0-9-]+)$/))) await editView(m[1]);
      else if ((m = hash.match(/^#\/new\/([a-z]+)$/)) && me.categories[m[1]]) await editView('', m[1]);
      else if (hash === '#/publish') await publishView();
      else if (hash === '#/indexing') await indexingView();
      else if (hash === '#/content') await contentView();
      else if ((m = hash.match(/^#\/content\/([a-z]+)$/)) && me.sections[m[1]]) await sectionView(m[1]);
      else await listView();
      if (running()) poll();
      if (!indexed && hash !== '#/indexing') indexed = await api('indexing').catch(() => null);   // a run that was left halfway goes on, whatever page is open
      indexPoll();
    } catch (e) { frame(el('div', { class: 'empty' }, el('p', { text: e.message }), btn('Coba lagi', () => route()), el('a', { href: '#/', text: 'Kembali ke Projects' }))); }
  }
  addEventListener('hashchange', route);
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  document.addEventListener('click', (e) => { const open = document.querySelector('.menu-btn[aria-expanded="true"]'); if (open && !open.contains(e.target)) open.setAttribute('aria-expanded', 'false'); });   // a tap on a link or anywhere else closes the menu
  document.addEventListener('click', (e) => document.querySelectorAll('details.pick[open]').forEach((d) => { if (!d.contains(e.target) || e.target.closest('a')) d.open = false; }));

  async function begin() {
    const s = await api('session', undefined, { quiet: true });
    if (s.owner) { me = s; await route(); return indexDaily(); }
    if (!s.configured) return gate(el('h1', { text: 'Belum dikonfigurasi' }), el('p', { class: 'soft', text: 'Isi environment variables dashboard di server dulu. Langkahnya ada di admin/README.md.' }));
    if (s.setup) return setupView();
    return gate(el('h1', { text: 'Masuk' }), signForm(begin));
  }
  begin().catch((e) => gate(el('p', { class: 'wrong', text: e.message }), btn('Coba lagi', () => location.reload())));
})();
