/* THE CARD-SLAB ARCHIVE: the look of a catalog page that has `look: 'slab'` in BLAN.catalog (today: Feed Design).
   js/catalog.js owns the addresses, history and scroll; this file only draws:
     view()        the catalog of slabs, a project's files, or one file in an editorial sheet
     nav()         the floating navbar: a way back, the "where am I" capsule (the Menu button is the site's own)
   Styles: css/archive.css. */
(() => {
  const B = window.Blancanvas;
  if (!B || !window.BLAN || !BLAN.catalog) return;
  const { el, calm } = B;
  const pad = (n) => String(n).padStart(2, '0');
  const files = (n) => `${n} ${n === 1 ? 'file' : 'files'}`;
  const coverOf = (p) => p.files.find((f) => f.id === p.cover) || p.files[0];

  // a picture that fails to arrive leaves its name behind instead of an empty box
  const picture = (box, attrs, fallback) => {
    const img = el('img', { ...attrs, decoding: 'async', draggable: false });
    box.classList.add('is-loading');   // a quiet placeholder until the picture is here
    img.addEventListener('load', () => box.classList.remove('is-loading'), { once: true });
    img.addEventListener('error', () => { box.classList.remove('is-loading'); box.classList.add('is-broken'); box.dataset.fallback = fallback; }, { once: true });
    return img;
  };

  /* ---------- the catalog: one collectible slab per project ---------- */
  function slab(page, project, i, paths) {
    const cover = coverOf(project), n = project.files.length;
    const win = el('span', { class: 'slab-window' });
    const img = picture(win, { alt: '', width: cover.width, height: cover.height, loading: i < 3 ? 'eager' : 'lazy' }, project.title);
    img.sizes = '(max-width: 600px) 80vw, (max-width: 1000px) 40vw, 330px';
    img.srcset = `${cover.thumb} ${cover.tw || 560}w, ${cover.asset} ${cover.width}w`;
    img.src = cover.thumb;
    win.append(img);
    const a = el('a', { class: 'slab', href: paths.project(project), 'aria-label': `${project.title}, ${project.sector}, ${files(n)}. Open project` },
      el('span', { class: 'slab-shell', 'aria-hidden': 'true' },
        el('span', { class: 'slab-label' },
          el('span', { class: 'slab-main' },
            el('span', { class: 'slab-cat', text: page.label }),
            el('strong', { class: 'slab-name', text: project.title }),
            el('span', { class: 'slab-serial' }, `BLANC / ${String(i + 1).padStart(3, '0')}`, el('i'))),
          el('span', { class: 'slab-count' }, el('b', { text: pad(n) }), el('span', { text: n === 1 ? 'FILE' : 'FILES' }))),
        win,
        el('span', { class: 'slab-sector', text: project.sector }),
        el('span', { class: 'slab-glare' })));
    a.style.setProperty('--i', String(Math.min(i, 8)));
    return a;
  }

  // one listener for the whole grid: the slab under a mouse leans a little and its acrylic catches the light
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  function tilt(grid) {
    let on = null, raf = 0, x = 0, y = 0;
    const rest = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (!on) return;
      on.classList.remove('is-handled');
      ['--rx', '--ry', '--gx', '--gy'].forEach((p) => on.style.removeProperty(p));
      on = null;
    };
    const paint = () => {
      raf = 0;
      if (!on) return;
      const r = on.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (x - r.left) / r.width)), py = Math.min(1, Math.max(0, (y - r.top) / r.height));
      on.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
      on.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
      on.style.setProperty('--gx', `${Math.round(px * 100)}%`);
      on.style.setProperty('--gy', `${Math.round(py * 100)}%`);
    };
    grid.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !fine.matches || window.BLAN.compact.matches || calm.matches) return;
      const a = e.target.closest('.slab');
      if (a !== on) { rest(); on = a; on?.classList.add('is-handled'); }
      x = e.clientX; y = e.clientY;
      if (on && !raf) raf = requestAnimationFrame(paint);
    });
    grid.addEventListener('pointerleave', rest);
  }

  function catalogView(page, list, paths) {
    const grid = el('ul', { class: 'slabs', 'aria-label': `${page.label} projects` }, ...list.map((p, i) => el('li', {}, slab(page, p, i, paths))));
    tilt(grid);
    return el('div', { class: 'cat-view arc-view arc-catalog', 'data-page': page.slug },
      el('header', { class: 'arc-head' },
        el('h1', { class: 'arc-title', tabindex: '-1', text: page.headline }),
        el('p', { class: 'arc-lead', text: page.body })),
      grid);
  }

  /* ---------- a project: its title and every file ---------- */
  function projectView(project, paths) {
    const n = project.files.length;
    const words = project.title.split(' ');
    const last = words.length > 1 ? words.pop() : '';
    const gallery = el('ul', { class: 'arc-gallery', 'aria-label': `${project.title}: ${files(n)}` }, ...project.files.map((f, i) => {
      const a = el('a', { class: 'arc-file', href: paths.file(project, f), 'aria-label': `${f.title}. Open` });
      const img = picture(a, { alt: f.alt, width: f.width, height: f.height, loading: i < 3 ? 'eager' : 'lazy' }, f.title);
      img.sizes = '(max-width: 900px) 50vw, 440px';
      img.srcset = `${f.thumb} ${f.tw || 560}w, ${f.asset} ${f.width}w`;
      img.src = f.thumb;
      a.style.aspectRatio = `${f.width} / ${f.height}`;
      a.append(img, el('span', { class: 'arc-file-name', 'aria-hidden': 'true', text: f.title }));
      return el('li', {}, a);
    }));
    gallery.style.setProperty('--n', String(Math.min(3, n)));
    gallery.style.setProperty('--n2', String(Math.min(2, n)));
    return el('div', { class: 'cat-view arc-view arc-project' },
      el('header', { class: 'arc-head' },
        el('h1', { class: 'arc-name', tabindex: '-1' }, el('span', { text: words.join(' ') }), last ? ' ' : '', last ? el('em', { text: last }) : ''),
        el('p', { class: 'arc-lead', text: project.description })),
      gallery);
  }

  /* ---------- one file: the editorial sheet ---------- */
  function zoomBox(file) {
    const close = el('button', { type: 'button', class: 'arc-zoom-close', text: 'Close' });
    const img = el('img', { alt: file.alt, width: file.width, height: file.height, draggable: false });
    const box = el('dialog', { class: 'arc-zoom', 'aria-label': `${file.title}, larger view`, 'data-lenis-prevent': '' }, close, img);
    close.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });   // a tap beside the artwork also closes it
    return { box, open: () => { if (!img.getAttribute('src')) img.src = file.asset; box.showModal(); } };
  }

  function fileView(page, project, file) {
    const n = project.files.length, at = project.files.indexOf(file);
    const print = el('figure', { class: 'arc-print' });
    const img = picture(print, { alt: file.alt, width: file.width, height: file.height }, file.title);
    img.src = file.thumb;
    // the small copy is there at once; the large one takes its place as soon as it has arrived
    const big = new Image();
    big.onload = () => { if (img.isConnected) img.src = file.asset; };
    big.src = file.asset;
    print.append(img);
    print.style.setProperty('--ar', String(file.width / file.height));
    const zoom = zoomBox(file);
    const larger = el('button', { type: 'button', class: 'arc-larger', 'aria-haspopup': 'dialog', text: 'View larger' });
    larger.addEventListener('click', zoom.open);
    return el('div', { class: 'cat-view arc-view arc-detail' },
      el('article', { class: 'arc-sheet' },
        el('div', { class: 'arc-top' },
          el('p', { class: 'arc-inside', text: page.inside }),
          el('p', { class: 'arc-pos' }, el('span', { class: 'sr', text: `File ${at + 1} of ${n}: ${file.title}` }), el('span', { 'aria-hidden': 'true', text: `${pad(at + 1)} / ${pad(n)}` }))),
        el('div', { class: 'arc-cols' },
          el('div', { class: 'arc-art' }, print, larger),
          el('div', { class: 'arc-copy' },
            el('p', { class: 'arc-kind', text: page.label }),
            el('h1', { class: 'arc-story-title', tabindex: '-1', text: project.title }),
            project.mood ? el('p', { class: 'arc-mood', text: project.mood }) : '',
            project.notes ? el('ol', { class: 'arc-notes' }, ...project.notes.map(([head, text], i) =>
              el('li', {}, el('span', { 'aria-hidden': 'true', text: pad(i + 1) }), el('div', {}, el('h2', { text: head }), el('p', { text }))))) : el('p', { class: 'arc-plain', text: project.description }),
            project.sample ? el('p', { class: 'arc-stamp', text: 'Concept sample' }) : ''))),
      zoom.box);
  }

  const view = (r, list, paths) => ({ view: r.view === 'catalog' ? catalogView(r.page, list, paths) : r.view === 'folder' ? projectView(r.project, paths) : fileView(r.page, r.project, r.file) });

  /* ---------- the floating navbar ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const arrow = () => {
    const s = document.createElementNS(NS, 'svg');
    Object.entries({ viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }).forEach(([k, v]) => s.setAttribute(k, v));
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M20 12H5M11.5 5.5 5 12l6.5 6.5');
    s.append(p);
    return s;
  };
  const topbar = document.querySelector('.topbar');
  const backText = el('span', { class: 'arc-back-long' });
  const back = el('a', { class: 'arc-back', href: '/' }, arrow(), backText, el('span', { class: 'arc-back-short', 'aria-hidden': 'true', text: 'Back' }));
  const idLeft = el('span'), idRight = el('b');
  const ident = el('p', { class: 'arc-id' }, el('i', { 'aria-hidden': 'true' }), idLeft, el('span', { class: 'sr', text: ': ' }), idRight);
  topbar?.prepend(back, ident);

  function nav(r, paths) {
    if (!r) { back.hidden = ident.hidden = true; return; }
    back.hidden = ident.hidden = false;
    const to = r.view === 'catalog' ? [BLAN.address.full('/#work'), 'The Design Deck'] : r.view === 'folder' ? [paths.page, r.page.label] : [paths.project(r.project), 'All files'];
    back.setAttribute('href', to[0]);
    backText.textContent = to[1];
    back.setAttribute('aria-label', `Back to ${r.view === 'file' ? `all files of ${r.project.title}` : to[1]}`);
    // back through the history when that is where the visitor came from (the scroll position returns with it); the Design Deck is always the section itself
    if (r.view === 'catalog') delete back.dataset.back; else back.dataset.back = to[0];
    back.dataset.focus = r.view === 'folder' ? paths.project(r.project) : r.view === 'file' ? paths.file(r.project, r.file) : '';
    idLeft.textContent = r.view === 'catalog' ? 'Work Archive' : r.page.label;
    idRight.textContent = r.view === 'catalog' ? r.page.label : r.project.title;
  }
  nav(null);

  B.archive = { view, nav };
})();
