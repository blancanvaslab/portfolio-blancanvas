/* The dashboard. It edits a copy of the project list and saves the whole list; the server checks every field again. */
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v !== undefined) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(Boolean));
    return n;
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const CATS = { feed: 'Feed Design', story: 'Instastory Design', web: 'Web Design' };
  const DECO = ['thief', 'pig', 'ninja', 'bath', 'bloom', 'kopi', 'orbit', 'clay', ''];
  let data = { rev: 0, projects: [] }, tab = 'feed', draft = null, busy = false;

  const say = (message, bad) => { const s = $('#status'); s.textContent = message; s.classList.toggle('bad', !!bad); };

  async function call(route, options = {}) {
    const res = await fetch(`/api/admin?r=${route}`, { ...options, headers: { 'x-admin': '1', ...options.headers } });
    if (res.status === 401) { location.reload(); throw new Error('Sesi berakhir'); }
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || `Gagal (${res.status})`);
    return out;
  }

  async function save(projects, message) {
    const out = await call('data', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rev: data.rev, projects }) });
    data = out.data;
    say(`${message} Website publik memperbarui paling lambat ±5 menit (muat ulang halaman).`);
    render();
  }

  const ask = (text) => new Promise((done) => {
    const d = $('#confirm');
    $('#confirmText').textContent = text;
    d.returnValue = 'no';
    d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true });
    d.showModal();
  });
  const run = async (job) => { if (busy) return; busy = true; try { await job(); } catch (e) { say(e.message, true); } busy = false; };

  /* ---------- the list ---------- */
  const coverOf = (p) => p.surfaces.catalog.files.find((f) => f.id === p.surfaces.catalog.cover) || p.surfaces.catalog.files[0];

  function move(p, step) {
    const list = clone(data.projects), same = list.filter((x) => x.category === p.category);
    const a = same.findIndex((x) => x.id === p.id), b = a + step;
    if (b < 0 || b >= same.length) return;
    const i = list.indexOf(same[a]), j = list.indexOf(same[b]);
    [list[i], list[j]] = [list[j], list[i]];
    run(() => save(list, 'Urutan disimpan.'));
  }

  function render() {
    $('#tabs').replaceChildren(...Object.entries(CATS).map(([key, label]) => el('button', {
      type: 'button', class: 'btn tab', 'aria-pressed': String(key === tab), text: `${label} (${data.projects.filter((p) => p.category === key).length})`, onclick: () => { tab = key; render(); },
    })));
    const rows = data.projects.filter((p) => p.category === tab);
    $('#list').replaceChildren(...rows.map((p, i) => {
      const c = p.surfaces.catalog;
      return el('li', { class: p.visible ? 'item' : 'item off' },
        el('img', { src: coverOf(p).thumb, alt: '', loading: 'lazy' }),
        el('div', { class: 'who' }, el('b', { text: c.title }),
          el('small', { text: [p.visible ? 'Tampil' : 'Disembunyikan', p.featured && p.visible ? 'di A Few Feed Faves' : '', `${c.files.length} gambar`].filter(Boolean).join(' · ') })),
        el('div', { class: 'acts' },
          el('button', { type: 'button', class: 'btn', text: '↑', 'aria-label': `Naikkan ${c.title}`, disabled: i === 0, onclick: () => move(p, -1) }),
          el('button', { type: 'button', class: 'btn', text: '↓', 'aria-label': `Turunkan ${c.title}`, disabled: i === rows.length - 1, onclick: () => move(p, 1) }),
          el('button', { type: 'button', class: 'btn', text: p.visible ? 'Sembunyikan' : 'Tampilkan', onclick: () => run(() => save(data.projects.map((x) => (x.id === p.id ? { ...x, visible: !x.visible } : x)), p.visible ? 'Project disembunyikan.' : 'Project ditampilkan.')) }),
          el('button', { type: 'button', class: 'btn', text: 'Edit', onclick: () => edit(p) }),
          el('button', { type: 'button', class: 'btn danger', text: 'Hapus', onclick: async () => {
            if (!(await ask(`Hapus project "${c.title}" beserta gambar yang diunggah lewat dashboard? Tindakan ini tidak bisa dibatalkan.`))) return;
            run(() => save(data.projects.filter((x) => x.id !== p.id), 'Project dihapus.'));
          } })));
    }));
  }

  /* ---------- the editor: one form for the fields, mapped to every place the project appears ---------- */
  function toForm(p) {
    const c = p.surfaces.catalog, s = p.surfaces.show || {}, b = p.surfaces.book || {}, w = p.surfaces.chapter || {};
    return {
      name: c.title || '', category: p.category, visible: p.visible, featured: p.featured, sample: !!c.sample,
      short: p.category === 'feed' ? c.description || '' : p.category === 'story' ? b.project || '' : w.kind || '',
      detail: c.description || '',
      sector: c.sector || '', mood: s.mood || c.mood || '', spark: s.spark || '', mess: s.mess || '', magic: s.magic || '',
      industry: b.industry || '', color: b.color || '#1d4bff', ink: (p.category === 'web' ? w.ink : b.ink) || (p.category === 'web' ? '#15131a' : '#ffffff'),
      accent: (p.category === 'web' ? w.accent : b.accent) || '#ffc414', bg: w.bg || '#ffd3e6', deco: w.deco ?? 'orbit', url: w.url || c.live || '',
    };
  }

  function fieldList(cat) {
    const list = [
      ['name', 'Nama project', 'text'], ['category', 'Kategori', 'select', CATS],
      ['visible', 'Tampilkan di website', 'check'], ['sample', 'Tandai sebagai contoh konsep', 'check'],
    ];
    if (cat === 'feed') list.push(['featured', 'Tampil di A Few Feed Faves (maks. 4)', 'check'], ['short', 'Deskripsi singkat', 'area'], ['spark', 'Detail: The spark', 'area'], ['mess', 'Detail: The mess', 'area'], ['magic', 'Detail: The magic', 'area'], ['sector', 'Bidang (mis. Coffee & culture)', 'text'], ['mood', 'Mood', 'text']);
    if (cat === 'story') list.push(['short', 'Deskripsi singkat (judul kampanye)', 'text'], ['detail', 'Deskripsi detail', 'area'], ['industry', 'Industri', 'text'], ['color', 'Warna buku', 'color'], ['ink', 'Warna teks', 'color'], ['accent', 'Warna aksen', 'color']);
    if (cat === 'web') list.push(['short', 'Deskripsi singkat (jenis website)', 'text'], ['detail', 'Deskripsi detail', 'area'], ['url', 'Alamat website (https://)', 'text'], ['bg', 'Warna latar', 'color'], ['accent', 'Warna aksen', 'color'], ['ink', 'Warna teks', 'color'], ['deco', 'Dekorasi', 'select', Object.fromEntries(DECO.map((d) => [d, d || 'tanpa']))]);
    return list;
  }

  function drawFields() {
    const v = draft.form;
    $('#fields').replaceChildren(...fieldList(v.category).map(([key, label, type, options]) => {
      const id = `f-${key}`;
      let input;
      if (type === 'area') input = el('textarea', { id, rows: '3', maxlength: '1200' });
      else if (type === 'select') input = el('select', { id }, ...Object.entries(options).map(([value, text]) => el('option', { value, text })));
      else input = el('input', { id, type: type === 'check' ? 'checkbox' : type, maxlength: type === 'text' ? '200' : false });
      if (type === 'check') input.checked = !!v[key]; else input.value = v[key];
      input.addEventListener(type === 'select' || type === 'check' ? 'change' : 'input', () => {
        v[key] = type === 'check' ? input.checked : input.value;
        if (key === 'category') { drawFields(); drawShots(); }
      });
      return el('div', { class: `f f-${type}` }, el('label', { for: id, text: label }), input);
    }));
  }

  function drawShots() {
    const files = draft.files;
    $('#imageHint').textContent = { feed: 'Cover tampil di A Few Feed Faves dan folder Feed Design. Disarankan 800×1192.', story: 'Urutan gambar = urutan halaman buku Story Time. Disarankan 720×1280.', web: 'Gambar pertama: homepage (16:10). Gambar kedua: halaman penuh yang tinggi, dipakai di Web Chapters.' }[draft.form.category];
    $('#shots').replaceChildren(...files.map((f, i) => el('li', { class: 'shot' },
      el('img', { src: f.thumb, alt: '' }),
      el('label', { text: 'Judul' }, el('input', { value: f.title, maxlength: '120', oninput: (e) => { f.title = e.target.value; } })),
      el('label', { text: 'Teks alternatif' }, el('input', { value: f.alt || '', maxlength: '400', oninput: (e) => { f.alt = e.target.value; draft.imagesChanged = true; } })),
      el('label', { class: 'radio' }, el('input', { type: 'radio', name: 'cover', checked: draft.cover === f.id, onchange: () => { draft.cover = f.id; draft.imagesChanged = true; } }), document.createTextNode(' Cover')),
      el('div', { class: 'acts' },
        el('button', { type: 'button', class: 'btn', text: '↑', 'aria-label': 'Naikkan gambar', disabled: i === 0, onclick: () => { [files[i - 1], files[i]] = [files[i], files[i - 1]]; draft.imagesChanged = true; drawShots(); } }),
        el('button', { type: 'button', class: 'btn', text: '↓', 'aria-label': 'Turunkan gambar', disabled: i === files.length - 1, onclick: () => { [files[i + 1], files[i]] = [files[i], files[i + 1]]; draft.imagesChanged = true; drawShots(); } }),
        el('label', { class: 'btn file', text: 'Ganti' }, el('input', { type: 'file', accept: 'image/webp,image/png,image/jpeg', onchange: (e) => addImages([...e.target.files], i) })),
        el('button', { type: 'button', class: 'btn danger', text: 'Hapus', onclick: async () => {
          if (!(await ask(`Hapus gambar "${f.title}" dari project ini?`))) return;
          files.splice(i, 1);
          if (draft.cover === f.id) draft.cover = files[0]?.id;
          draft.imagesChanged = true;
          drawShots();
        } })))));
  }

  /* Pictures are redrawn in the browser (which also drops camera data) into a display copy and a small thumbnail. */
  async function shrink(bitmap, maxWidth, maxHeight) {
    const k = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
    const canvas = el('canvas', { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.75, 0.6]) {
      const out = await new Promise((r) => canvas.toBlob(r, 'image/webp', quality));
      if (out && out.size <= 3.8 * 1024 * 1024) return { blob: out, width: canvas.width, height: canvas.height };
    }
    throw new Error('Gambar terlalu besar');
  }
  const send = (blob) => call('upload', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: blob });

  function addImages(list, replace) {
    return run(async () => {
      for (const file of list) {
        if (!/^image\/(webp|png|jpeg)$/.test(file.type) || file.size > 25 * 1024 * 1024) throw new Error(`${file.name}: pilih WebP, PNG, atau JPEG di bawah 25 MB`);
        say(`Mengunggah ${file.name}…`);
        const bitmap = await createImageBitmap(file);
        const big = await shrink(bitmap, 1600, 4800), small = await shrink(bitmap, 560, 2400);
        const [asset, thumb] = [(await send(big.blob)).url, (await send(small.blob)).url];
        const title = file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').slice(0, 100) || 'Gambar';
        const old = replace === undefined ? null : draft.files[replace];
        const next = { id: old?.id || `img-${Date.now().toString(36)}-${draft.files.length}`, title: old?.title || title, asset, thumb, tw: small.width, alt: old?.alt || '', width: big.width, height: big.height, format: `${CATS[draft.form.category]} · ${big.width}×${big.height}` };
        if (old) draft.files[replace] = next; else draft.files.push(next);
        draft.cover ||= next.id;
        draft.imagesChanged = true;
        drawShots();
      }
      say('Gambar terunggah. Tekan Simpan untuk menerapkannya.');
      $('#formError').textContent = '';
    });
  }

  function edit(p) {
    const fresh = !p;
    p = p ? clone(p) : { id: '', category: tab, visible: true, featured: false, surfaces: { catalog: { files: [] } } };
    const files = clone(p.surfaces.catalog.files || []);
    draft = { fresh, original: p, form: toForm(p), start: toForm(p), files, cover: p.surfaces.catalog.cover || files[0]?.id, imagesChanged: false };
    $('#editorTitle').textContent = fresh ? 'Project baru' : `Edit: ${p.surfaces.catalog.title}`;
    $('#formError').textContent = '';
    drawFields();
    drawShots();
    $('#editor').showModal();
  }

  const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';

  /* Only what was changed is written into the project, so an untouched project stays exactly as it was. */
  function build() {
    const { fresh, original, form: v, start, files, cover, imagesChanged } = draft;
    const moved = fresh || v.category !== original.category;
    const changed = (k) => moved || v[k] !== start[k];
    const p = clone(original);
    p.category = v.category; p.visible = v.visible; p.featured = v.category === 'feed' && v.featured;
    const s = p.surfaces, c = s.catalog;
    if (moved) {
      delete s.show; delete s.book; delete s.chapter; delete c.sector; delete c.mood; delete c.notes; delete c.live;
      const base = slugify(v.name);
      let slug = base, n = 2;
      while (data.projects.some((x) => x.id !== original.id && x.category === v.category && x.surfaces.catalog.slug === slug)) slug = `${base}-${n++}`;
      const id = original.id || `${v.category}-${slug}-${Date.now().toString(36)}`;
      Object.assign(p, { id });
      Object.assign(c, { id, slug, category: v.category, year: null });
      if (v.category === 'feed') s.show = { handle: slug, tint: '#ffd23f' };
      if (v.category === 'story') s.book = { stories: [] };
      if (v.category === 'web') s.chapter = { mode: 'live' };
    }
    if (changed('name')) { c.title = v.name; if (s.show) s.show.title = v.name; if (s.book) s.book.brand = v.name; if (s.chapter) s.chapter.title = v.name; }
    if (changed('sample')) for (const x of [c, s.show, s.book, s.chapter]) if (x) x.sample = v.sample;

    if (v.category === 'feed') {
      if (changed('short')) c.description = v.short;
      if (changed('sector')) { c.sector = v.sector; s.show.sector = v.sector; }
      if (changed('mood')) { s.show.mood = v.mood; c.mood = v.mood; }
      for (const k of ['spark', 'mess', 'magic']) if (changed(k)) s.show[k] = v[k];
      if (['spark', 'mess', 'magic'].some(changed)) c.notes = [['The spark', v.spark], ['The mess', v.mess], ['The magic', v.magic]].filter(([, t]) => t);
    }
    if (v.category === 'story') {
      if (changed('short')) s.book.project = v.short;
      if (changed('detail')) c.description = v.detail;
      for (const k of ['industry', 'color', 'ink', 'accent']) if (changed(k)) s.book[k] = v[k];
    }
    if (v.category === 'web') {
      // some sites are in the catalog only: they have no Web Chapters entry to write to
      if (changed('detail')) c.description = v.detail;
      if (changed('url')) c.live = v.url.trim();
      if (s.chapter) {
        if (changed('short')) s.chapter.kind = v.short;
        if (changed('detail')) s.chapter.desc = v.detail;
        if (changed('url')) s.chapter.url = v.url.trim();
        for (const k of ['bg', 'accent', 'ink', 'deco']) if (changed(k)) s.chapter[k] = v[k];
      }
    }

    c.files = files;
    const front = files.find((f) => f.id === cover) || files[0];
    if (cover && (imagesChanged || c.cover)) c.cover = front?.id;
    if (front && (imagesChanged || moved)) {
      if (s.show) Object.assign(s.show, { img: front.asset, w: front.width, h: front.height, alt: front.alt || v.name });
      if (s.book) s.book.stories = files.map((f) => ({ img: f.asset, alt: f.alt || f.title }));
      if (s.chapter) { const tall = files.find((f) => f.id === 'full-page') || files[1] || front; s.chapter.thumb = s.chapter.shot = tall.asset; }
    }
    return p;
  }

  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const error = $('#formError');
    if (!draft.form.name.trim()) { error.textContent = 'Nama project wajib diisi.'; return; }
    if (!draft.files.length) { error.textContent = 'Tambahkan minimal satu gambar.'; return; }
    if (draft.form.category === 'web' && !/^https:\/\//.test(draft.form.url.trim())) { error.textContent = 'Alamat website harus diawali https://'; return; }
    run(async () => {
      const p = build();
      const list = draft.fresh ? [...data.projects, p] : data.projects.map((x) => (x.id === draft.original.id ? p : x));
      try { await save(list, 'Project disimpan.'); } catch (x) { error.textContent = x.message; throw x; }
      tab = p.category;
      $('#editor').close();
      render();
    });
  });
  $('#upload').addEventListener('change', (e) => { addImages([...e.target.files]).then(() => { e.target.value = ''; }); });
  $('#editor [data-close]').addEventListener('click', () => $('#editor').close());
  $('#add').addEventListener('click', () => edit(null));
  $('#logout').addEventListener('click', () => run(async () => { await call('logout', { method: 'POST' }); location.reload(); }));
  $('#doImport').addEventListener('click', () => run(async () => {
    await save(window.BlanProjects.snapshot(window.BLAN), 'Semua project diimpor.');
    $('#import').hidden = true;
    $('#manage').hidden = false;
  }));

  run(async () => {
    const out = await call('data');
    if (!out.ready) { say('Penyimpanan belum dikonfigurasi di server. Lihat admin/README.md.', true); return; }
    if (out.data) data = out.data;
    $('#import').hidden = !!out.data;
    $('#manage').hidden = !out.data;
    say(out.data ? `${data.projects.length} project.` : 'Belum diimpor.');
    render();
  });
})();
