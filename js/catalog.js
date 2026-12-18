/* THE CATALOG: the portfolio pages  /feed-design  /work/instastory  /work/web  /work/all
   One router and one set of views, drawn from BLAN.catalog (js/content.js):
     catalog  ->  the projects               /feed-design                          /work/web
     folder   ->  every file in a project    /feed-design/slow-mornings            /work/web/pigogo
     file     ->  one file, large            /feed-design/slow-mornings/overview   /work/web/pigogo/homepage
   A page with `look: 'slab'` in BLAN.catalog is drawn by js/archive.js; the others keep the folder views below.
   The home page, the Design Deck and the menu stay where they are. The sections of the home page are hidden while a catalog page is open (html.is-catalog),
   and "Let's Make Something" and the footer are the very same elements, so they are never copied.
   History: every view is a real address, so a direct link, a refresh and Back / Forward all work. The scroll position of each entry is kept in history.state.
   Loading (js/transition.js), the same for a link, a button, a card and Back / Forward: entering a category, or the home page, from
   outside it shows the wordmark screen; moving about inside a category only shows a thin bar. A jump to a place on the same page, a
   direct link and a refresh show neither. */
(() => {
  const B = window.Blancanvas;
  const C = window.BLAN && BLAN.catalog;
  const root = document.getElementById('catalog');
  if (!B || !C || !root) return;
  const { el, calm } = B;
  const html = document.documentElement;
  const HOME_TITLE = document.title;
  const pages = C.pages, projects = C.projects;
  const pageOf = (p) => pages[C.categories[p.category]];
  const fileCount = (p) => `${p.files.length} ${p.files.length === 1 ? 'file' : 'files'}`;

  /* ---------- addresses ---------- */
  const pagePath = (page) => page.path || `/work/${page.slug}`;
  const projectPath = (page, p) => `${pagePath(page)}/${p.slug}`;
  const filePath = (page, p, f) => `${projectPath(page, p)}/${f.id}`;
  const isWork = (path) => /^\/(work|feed-design)(\/|$)/.test(path);
  const projectsOf = (page) => (page.slug === 'all' ? projects : projects.filter((p) => pages[C.categories[p.category]] === page));

  function resolve(path) {
    const clean = path.replace(/\/+$/, '');
    // a page with an address of its own (/feed-design) is read as if it were /work/<slug>
    const own = Object.values(pages).find((p) => p.path && (clean === p.path || clean.startsWith(`${p.path}/`)));
    const m = (own ? `/work/${own.slug}${clean.slice(own.path.length)}` : clean).match(/^\/work(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (!m) return { redirect: own ? own.path : pagePath(pages.all) };
    const page = pages[m[1] || 'all'];
    if (!page) return { redirect: pagePath(pages.all) };
    if (!m[1]) return { redirect: pagePath(page) };
    if (page.path && !own) return { redirect: page.path + clean.slice(`/work/${page.slug}`.length) };   // an old address: same project, same file
    if (!m[2]) return { view: 'catalog', page };
    const project = projectsOf(page).find((p) => p.slug === m[2]);
    if (!project) return { redirect: pagePath(page) };
    if (!m[3]) return { view: 'folder', page, project };
    const file = project.files.find((f) => f.id === m[3]);
    if (!file) return { redirect: projectPath(page, project) };
    return { view: 'file', page, project, file };
  }

  // one name per page, so a slash, an old address or index.html is never mistaken for a move to somewhere else
  const pageAt = (path) => {
    if (!isWork(path)) return path === '/index.html' ? '/' : path;
    return resolve(path).redirect || path.replace(/\/+$/, '');
  };

  // what a page belongs to: one of the four archives, or the home page
  const categoryOf = (page) => (isWork(page) ? resolve(page).page.slug : 'home');

  /* ---------- the counter: every digit is a drum of numbers that rolls once, then stops ---------- */
  function counter(n) {
    const text = String(n);
    const drums = [...text].map((d, k) => {
      const col = el('span', { class: 'odo-col' }, ...Array.from({ length: 20 }, (_, i) => el('i', { text: String(i % 10) })));
      col.style.setProperty('--to', String(10 + +d));
      col.style.setProperty('--k', String(k));
      return el('span', { class: 'odo-win' }, col);
    });
    const wrap = el('p', { class: 'cat-count' },
      el('span', { class: 'sr', text: `${n} ${n === 1 ? 'project' : 'projects'}` }),
      el('span', { class: 'odo', 'aria-hidden': 'true' }, ...drums),
      el('span', { class: 'cat-count-label', 'aria-hidden': 'true', text: n === 1 ? 'project' : 'projects' }));
    return wrap;
  }
  const roll = (wrap, still) => {
    if (still || calm.matches) { wrap.classList.add('rolled', 'still'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('rolled')));
  };

  /* ---------- the picture grid ---------- */
  /* A project opens over the catalog, not as a page. A website is shown live, with the way to it; feed and story work shows every picture,
     then the notes. The name and the story run along the bottom. The card stays a real link, so a new tab or a shared address still opens
     the project's own page. */
  function peek(project) {
    const close = el('button', { type: 'button', class: 'peek-close' }, 'Close ', el('i', { 'aria-hidden': 'true', text: '✕' }));
    const picture = (f) => el('img', { class: 'peek-page', src: f.asset, alt: f.alt || project.title, width: f.width, height: f.height, decoding: 'async', draggable: false });
    const web = project.category === 'web';
    const full = web && (project.files.find((f) => f.id === 'full-page') || project.files[1] || project.files[0]);
    // the live site runs in the same sandbox as the previews in Web Chapters
    const stage = web && project.live
      ? el('div', { class: 'peek-stage' },
        el('span', { class: 'peek-wait', 'aria-hidden': 'true', text: 'Loading' }),
        el('iframe', { class: 'peek-frame', title: `${project.title} website`, sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox', referrerpolicy: 'no-referrer', src: project.live }))
      : el('div', { class: 'peek-stage peek-scroll', tabindex: '0', 'data-lenis-prevent': '' },
        ...(web ? [picture(full)] : project.files.map(picture)),
        project.notes ? el('dl', { class: 'peek-notes' }, ...project.notes.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])) : '');
    const box = el('dialog', { class: `peek peek-${project.category}`, 'aria-label': project.title },
      el('div', { class: 'peek-head' }, el('b', { text: project.title }), close),
      stage,
      el('div', { class: 'peek-about' },
        el('div', { class: 'peek-words' }, el('h2', { text: project.title }), el('p', { text: project.description }),
          project.sample ? el('small', { class: 'peek-sample', text: 'Concept sample' }) : ''),
        web && project.live ? el('a', { class: 'peek-live', href: project.live, target: '_blank', rel: 'noopener noreferrer' }, 'Visit live site ', el('i', { 'aria-hidden': 'true', text: '↗' })) : ''));
    close.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });   // a press on the dimmed page around it
    box.addEventListener('close', () => box.remove());
    root.append(box);
    box.showModal();
    box.querySelector('.peek-scroll, .peek-frame')?.focus({ preventScroll: true });
  }

  /* Feed and story work opens in the same detail view as "Nice to Feed You" on the home page (same classes, so the same look, in the colours of
     these pages): the artwork on its artboard, the notes beside it, a way to enlarge it. Previous and Next walk through the designs of this one
     project (a client's collection); a project with a single design has no footer. */
  function detail(project) {
    const items = project.files;
    let pos = 0, zoom = 1;
    const pad = (n) => String(n).padStart(2, '0');
    const opener = document.activeElement;
    const uid = `fsc-${Math.random().toString(36).slice(2, 7)}`;
    const art = el('img', { src: 'data:,', alt: '', draggable: false });
    const larger = el('button', { type: 'button', class: 'fs-larger' }, 'View larger ', el('span', { 'aria-hidden': 'true', text: '↗' }));
    const label = el('span', { class: 'fs-label' }), count = el('span', { class: 'fs-count', 'aria-live': 'polite' });
    const close = el('button', { type: 'button', class: 'fs-close', 'data-close': '' }, 'Close ', el('i', { 'aria-hidden': 'true', text: '✕' }));
    const artEl = el('figure', { class: 'fs-art' }, el('div', { class: 'fs-proof' }, ...['r1', 'r2', 'r3', 'r4'].map((r) => el('i', { class: `fs-reg ${r}`, 'aria-hidden': 'true' })), art), larger);
    const notes = el('div', { class: 'fs-notes' });
    const story = el('div', { class: 'fs-story' }, artEl, notes);
    const big = el('img', { src: 'data:,', alt: '', draggable: false }), pan = el('div', { class: 'fsc-pan', tabindex: '0', 'data-lenis-prevent': '', 'aria-label': 'Artwork. Use the buttons to zoom, scroll to move.' }, big);
    const level = el('span', { class: 'fs-zlevel', 'aria-live': 'polite', text: 'Fit' });
    const zbtn = (text, name, fn) => el('button', { type: 'button', 'aria-label': name, text, onclick: fn });
    const zoomView = el('div', { class: 'fs-zoom' },
      el('div', { class: 'fs-zbar', role: 'toolbar', 'aria-label': 'Artwork view' },
        el('button', { type: 'button', class: 'fs-zback', text: '← Back to story', onclick: () => leaveZoom() }), level,
        zbtn('−', 'Zoom out', () => setZoom(zoom / 1.5)), zbtn('Fit', 'Reset to fit', () => setZoom(1)), zbtn('+', 'Zoom in', () => setZoom(zoom * 1.5))),
      el('div', { class: 'fsc-stage' }, pan));
    zoomView.hidden = true;
    const prev = el('button', { type: 'button', class: 'fs-nav fs-prev' }, el('span', { class: 'fs-dir', text: '← Previous' }), el('small')),
      next = el('button', { type: 'button', class: 'fs-nav fs-next' }, el('span', { class: 'fs-dir', text: 'Next →' }), el('small'));
    const dots = el('ol', { class: 'fs-dots' });
    const foot = el('nav', { class: 'fs-foot', 'aria-label': `${project.title}: designs` }, prev, dots, next);
    const box = el('dialog', { class: 'fs fsc', 'aria-labelledby': `${uid}-t` },
      el('div', { class: 'fs-shell' }, el('header', { class: 'fs-head' }, label, count, close), el('div', { class: 'fs-body' }, story, zoomView), foot));

    function setZoom(z) {
      zoom = Math.min(4, Math.max(1, z));
      big.style.setProperty('--z', String(zoom));
      pan.classList.toggle('zoomed', zoom > 1);
      level.textContent = zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`;
    }
    function leaveZoom() { zoomView.hidden = true; story.hidden = false; larger.focus({ preventScroll: true }); }
    function show(i) {
      pos = (i + items.length) % items.length;
      const f = items[pos];
      art.src = f.asset; art.alt = f.alt || project.title; big.src = f.asset; big.alt = art.alt;
      // a design may have its own words; whatever it leaves out is the project's
      notes.replaceChildren(...B.detail.notes({ industry: f.sector || project.sector, fallbackKind: project.category === 'story' ? 'Instastory Design' : 'Feed Design',
        title: f.headline || project.title, titleId: `${uid}-t`, description: f.description || project.description, sample: project.sample,
        entries: f.notes || project.notes, tools: f.tools || project.tools, remark: f.remarks || project.remarks }));
      count.textContent = `${pad(pos + 1)} / ${pad(items.length)}`;
      prev.lastChild.textContent = items[(pos - 1 + items.length) % items.length].title;
      next.lastChild.textContent = items[(pos + 1) % items.length].title;
      dots.replaceChildren(...items.map((g, n) => el('li', {}, el('button', { type: 'button', 'aria-label': `${g.title}, ${pad(n + 1)} of ${pad(items.length)}`, 'aria-current': String(n === pos), onclick: () => show(n) }))));
    }
    label.textContent = project.category === 'story' ? 'Inside the stories' : 'Inside the feed';
    larger.addEventListener('click', () => { setZoom(1); story.hidden = true; zoomView.hidden = false; pan.focus({ preventScroll: true }); });
    pan.addEventListener('click', () => setZoom(zoom === 1 ? 2 : 1));
    prev.addEventListener('click', () => show(pos - 1));
    next.addEventListener('click', () => show(pos + 1));
    foot.hidden = count.hidden = items.length < 2;
    close.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => {
      if (!zoomView.hidden || e.altKey || e.ctrlKey || e.metaKey || items.length < 2) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(pos - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); show(pos + 1); }
    });
    // Escape steps back from the enlarged view first; a second Escape closes the dialog
    box.addEventListener('cancel', (e) => { if (!zoomView.hidden) { e.preventDefault(); leaveZoom(); } });
    box.addEventListener('close', () => { box.remove(); opener?.focus?.({ preventScroll: true }); });
    show(0);
    root.append(box);
    box.showModal();
    notes.querySelector('.fs-title')?.focus({ preventScroll: true });
  }

  // one card: the cover picture with the project's name under it
  function tile(project, ctx, i) {
    const cover = project.files.find((f) => f.id === project.cover) || project.files[0];
    // the browser picks by screen: the small copy, or the full picture where the card needs more pixels (large and retina screens)
    const a = el('a', { class: `tile tile-${project.category}`, href: projectPath(ctx, project) },
      el('span', { class: 'tile-shot', style: `--ar: ${cover.width || 4} / ${cover.height || 3}${cover.bg ? `; --pad: ${cover.bg}` : ''}` }, el('img', { srcset: `${cover.thumb} ${cover.tw || 560}w, ${cover.asset} ${cover.width || 1280}w`,
        sizes: `(max-width: 600px) ${project.category === 'web' ? 92 : 46}vw, (max-width: 980px) 46vw, 32vw`, src: cover.asset, alt: '', width: cover.width, height: cover.height, loading: i < 6 ? 'eager' : 'lazy', decoding: 'async', draggable: false })),
      el('strong', { class: 'tile-name', title: project.title, text: project.title }));
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('data-peek', '');
    a.addEventListener('click', (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();   // the router leaves a handled click alone
      if (project.category === 'web') peek(project); else detail(project);
    });
    return a;
  }

  function catalogView(page) {
    const list = projectsOf(page);
    const head = el('header', { class: 'cat-head' },
      el('h1', { class: 'display cat-title', tabindex: '-1', text: page.headline }),
      el('p', { class: 'cat-lead', text: page.body }));
    const view = el('div', { class: 'cat-view cat-page', 'data-page': page.slug },
      head,
      el('ul', { class: 'tiles', 'aria-label': `${page.label} projects` }, ...list.map((p, i) => el('li', {}, tile(p, page, i)))));
    return { view, count: null };
  }

  /* ---------- a folder opened: the gallery ---------- */
  const backLink = (label, path) => el('a', { class: 'cat-back', href: path, 'data-back': path }, el('span', { 'aria-hidden': 'true', text: '←' }), ` ${label}`);
  const CARD_W = { feed: 440, story: 300, web: 720 };           // the widest a card gets, so a folder with one file is not stretched
  const COLS = { feed: [3, 2, 1], story: [4, 3, 2], web: [2, 1, 1] };  // desktop, tablet, phone

  function card(project, ctx, f, i, cols) {
    const big = f.width;
    const tw = f.tw || 560;
    const img = el('img', { src: f.thumb, alt: f.alt, width: f.width, height: f.height, loading: i < 4 ? 'eager' : 'lazy', decoding: 'async', draggable: false });
    img.srcset = `${f.thumb} ${tw}w, ${f.asset} ${big}w`;
    img.sizes = `(max-width: 640px) ${Math.round(100 / cols[2])}vw, (max-width: 1100px) ${Math.round(100 / cols[1])}vw, ${Math.round(100 / cols[0])}vw`;
    const a = el('a', { class: 'gcard', href: filePath(ctx, project, f), 'aria-label': `${f.title}. ${f.format}. Open` },
      img,
      el('span', { class: 'gc-ov', 'aria-hidden': 'true' },
        el('span', { class: 'gc-text' }, el('b', { text: f.title }), el('small', { text: f.format })),
        el('span', { class: 'gc-go', text: '↗' })),
      el('span', { class: 'gc-badge', 'aria-hidden': 'true', text: '↗' }));
    a.style.aspectRatio = `${f.width} / ${f.height}`;
    if (f.width / f.height < 0.4) a.classList.add('is-tall');
    a.style.setProperty('--i', String(Math.min(i, 8)));
    return a;
  }

  function folderView(ctx, project) {
    const own = pageOf(project);
    const cols = COLS[project.category];
    const n = project.files.length;
    const gallery = el('ul', { class: 'gallery', 'aria-label': `${project.title}: ${fileCount(project)}` },
      ...project.files.map((f, i) => el('li', { class: 'gc-item' }, card(project, ctx, f, i, cols))));
    gallery.style.setProperty('--cols', String(Math.min(cols[0], n)));
    gallery.style.setProperty('--cols-t', String(Math.min(cols[1], n)));
    gallery.style.setProperty('--cols-m', String(Math.min(cols[2], n)));
    gallery.style.setProperty('--cw', `${CARD_W[project.category]}px`);
    const view = el('div', { class: 'cat-view cat-folder' },
      backLink(`Back to ${ctx.label}`, pagePath(ctx)),
      el('header', { class: 'cf-head' },
        el('p', { class: 'cf-cat' }, el('i', { 'aria-hidden': 'true' }), own.label),
        el('h1', { class: 'display cf-title', tabindex: '-1', text: project.title }),
        el('p', { class: 'cf-desc', text: project.description }),
        el('ul', { class: 'cf-meta' },
          el('li', {}, el('b', { text: String(n) }), n === 1 ? ' file' : ' files'),
          project.year ? el('li', { text: String(project.year) }) : '',
          project.sample ? el('li', { class: 'cf-sample', text: 'Concept sample' }) : '',
          project.live ? el('li', {}, el('a', { href: project.live, target: '_blank', rel: 'noopener noreferrer' }, 'Visit live site ', el('span', { 'aria-hidden': 'true', text: '↗' }))) : '')),
      gallery);
    view.style.setProperty('--fc', own.color);
    view.style.setProperty('--fi', own.ink);
    return { view };
  }

  /* ---------- one file, large ---------- */
  function fileView(ctx, project, file) {
    const own = pageOf(project);
    const n = project.files.length, at = project.files.indexOf(file);
    const ratio = file.width / file.height;
    const img = el('img', { class: 'cd-img', src: file.thumb, alt: file.alt, width: file.width, height: file.height, decoding: 'async', draggable: false });
    // the small copy is there at once; the large one takes its place as soon as it has arrived
    const big = new Image();
    big.decoding = 'async';
    big.onload = () => { if (img.isConnected) img.src = file.asset; };
    big.src = file.asset;
    const art = el('figure', { class: 'cd-art' }, img);
    art.style.setProperty('--ar', String(ratio));
    art.classList.toggle('is-tall', ratio < 0.4);
    const step = (d) => el('a', { class: 'pill cd-step', href: filePath(ctx, project, project.files[at + d]), 'data-step': 'replace', rel: d < 0 ? 'prev' : 'next' },
      d < 0 ? el('span', { 'aria-hidden': 'true', text: '←' }) : '', d < 0 ? ' Previous' : 'Next ', d > 0 ? el('span', { 'aria-hidden': 'true', text: '→' }) : '');
    const dead = (d) => el('span', { class: 'pill cd-step is-off', 'aria-disabled': 'true' }, d < 0 ? '← Previous' : 'Next →');
    const prev = at > 0 ? step(-1) : dead(-1), next = at < n - 1 ? step(1) : dead(1);
    const notes = project.notes ? el('dl', { class: 'cd-notes' }, ...project.notes.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])) : '';
    const view = el('div', { class: 'cat-view cat-file' },
      el('div', { class: 'cd-bar' },
        backLink(`Back to ${project.title}`, projectPath(ctx, project)),
        n > 1 ? el('p', { class: 'cd-pos', 'aria-label': `File ${at + 1} of ${n}` }, el('b', { text: String(at + 1) }), ` / ${n}`) : ''),
      el('div', { class: 'cd-grid' },
        art,
        el('div', { class: 'cd-info' },
          el('p', { class: 'cf-cat' }, el('i', { 'aria-hidden': 'true' }), `${own.label} · ${project.title}`),
          el('h1', { class: 'display cd-title', tabindex: '-1', text: file.title }),
          el('p', { class: 'cd-format', text: file.format }),
          el('p', { class: 'cd-desc', text: project.description }),
          notes,
          project.sample ? el('p', { class: 'cd-sample', text: 'Concept sample, not a client project.' }) : '',
          project.live ? el('a', { class: 'cd-live', href: project.live, target: '_blank', rel: 'noopener noreferrer' }, 'Visit live site ', el('span', { 'aria-hidden': 'true', text: '↗' })) : '',
          n > 1 ? el('nav', { class: 'cd-nav', 'aria-label': 'Files in this folder' }, prev, next) : '')));
    view.style.setProperty('--fc', own.color);
    view.style.setProperty('--fi', own.ink);
    view.dataset.step = JSON.stringify([at > 0 ? filePath(ctx, project, project.files[at - 1]) : '', at < n - 1 ? filePath(ctx, project, project.files[at + 1]) : '']);
    return { view };
  }

  /* ---------- the router ---------- */
  const stateAt = () => (history.state && typeof history.state === 'object' ? history.state : {});
  const jump = (y) => {
    if (window.lenis) window.lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo({ top: y, behavior: 'instant' });
  };
  /* While the catalog is in play the router alone puts the page where it belongs. ScrollTrigger (js/motion.js) remembers its own copy of
     history.scrollRestoration and writes it back on every refresh, so it has to be told too; otherwise the browser restores the position
     a second time, with an animation that swallows the visitor's first scroll. */
  const restoration = (mode) => {
    history.scrollRestoration = mode;
    if (window.lenis) window.ScrollTrigger?.clearScrollMemory(mode);
  };
  // each catalog entry gets a key, so the position it was left at is known again after Back or Forward
  const left = new Map();
  const newKey = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  let drawnKey;                            // the history entry whose page is on screen
  let here = pageAt(location.pathname);    // the page of the last navigation
  const skip = document.querySelector('.skip');
  const skipHome = skip && { href: skip.getAttribute('href'), text: skip.textContent };
  const menu = document.getElementById('menu');
  // canonical address and the sharing details follow the view
  const SITE = 'https://www.blancanvas.id';
  const metas = ['link[rel="canonical"]', 'meta[property="og:url"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="description"]']
    .map((q) => { const n = document.head.querySelector(q); return n && { n, key: n.tagName === 'LINK' ? 'href' : 'content' }; });
  const homeMeta = metas.map((m) => m && m.n.getAttribute(m.key));
  const describe = (values) => metas.forEach((m, i) => { if (m) m.n.setAttribute(m.key, values[i]); });

  const settle = () => {
    window.lenis?.resize();
    window.ScrollTrigger?.refresh();
    window.dispatchEvent(new Event('resize'));
  };

  /* draws the page of an address; returns what is still to be done once the loading screen has lifted */
  function show(url, { y = 0, popped = false, first = false, covered = false, focus = '' } = {}) {
    if (!isWork(url.pathname)) return leave(url, popped ? y : undefined);
    y = y || 0;
    let r = resolve(url.pathname);
    if (r.redirect) { history.replaceState(stateAt(), '', r.redirect); r = resolve(r.redirect); }
    const entering = !html.classList.contains('is-catalog');
    root.querySelector('dialog[open]')?.close();   // an open "View larger" must let go of the page before it is replaced
    const slab = r.page.look === 'slab' && B.archive;
    html.classList.add('is-catalog');
    html.classList.toggle('is-slab', !!slab);
    const web = !slab && !!B.archive;   // white pages with the same floating navbar as the slab archive
    html.classList.toggle('is-web', web);
    restoration('manual');
    if (skip) { skip.setAttribute('href', '#catalog'); skip.textContent = 'Skip to the work'; }
    const paths = { page: pagePath(r.page), project: (p) => projectPath(r.page, p), file: (p, f) => filePath(r.page, p, f) };
    const built = slab ? B.archive.view(r, projectsOf(r.page), paths)
      : r.view === 'catalog' ? catalogView(r.page) : r.view === 'folder' ? folderView(r.page, r.project) : fileView(r.page, r.project, r.file);
    if (slab || web) B.archive.nav(r, paths); else B.archive?.nav(null);
    built.view.classList.add(`kind-${r.view}`);
    if (popped || first || covered) built.view.classList.add('no-anim');   // it is already in place when it comes into view
    root.replaceChildren(built.view);
    root.dataset.view = r.view;
    document.title = r.view === 'catalog' ? `${r.page.label} · Blancanvas`
      : r.view === 'folder' ? `${r.project.title} · ${r.page.label} · Blancanvas` : `${r.file.title} · ${r.project.title} · Blancanvas`;
    const about = r.view === 'catalog' ? r.page.body : r.project.description;
    const address = SITE + (r.view === 'catalog' ? pagePath(r.page) : r.view === 'folder' ? projectPath(r.page, r.project) : filePath(r.page, r.project, r.file));
    describe([address, address, document.title, about, about]);
    if (built.count) roll(built.count, popped || first || covered);
    if (entering) settle(); else window.lenis?.resize();
    jump(y);
    if (first && y > 0) addEventListener('load', () => { if (Math.abs(scrollY - y) > 2) jump(y); }, { once: true });
    // coming back: the card that was opened gets the focus again; otherwise the heading does
    const back = focus && [...built.view.querySelectorAll('a[href]')].find((a) => a.getAttribute('href') === focus);
    if (back && !popped && y === 0) { back.scrollIntoView({ block: 'center', behavior: 'instant' }); window.lenis?.resize(); jump(scrollY); }
    markMenu();
    const at = back && !popped && y === 0 ? Math.round(scrollY) : y;
    return () => {
      if (Math.abs(scrollY - at) > 2) { window.lenis?.resize(); jump(at); }   // pictures may have made the page taller since
      (back || built.view.querySelector('h1'))?.focus({ preventScroll: true });
    };
  }

  function leave(url, y) {
    if (!html.classList.contains('is-catalog')) return null;
    root.querySelector('dialog[open]')?.close();
    html.classList.remove('is-catalog', 'is-slab', 'is-web');
    B.archive?.nav(null);
    restoration('auto');
    document.title = HOME_TITLE;
    describe(homeMeta);
    if (skip && skipHome) { skip.setAttribute('href', skipHome.href); skip.textContent = skipHome.text; }
    root.replaceChildren();
    delete root.dataset.view;
    // Back / Forward return to where the visitor was; a new visit goes to the place named in the address, or the top
    const target = y === undefined && url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
    const where = () => (target ? Math.max(0, Math.round(target.getBoundingClientRect().top + scrollY)) : y || 0);
    window.lenis?.resize();   // the page is long again
    jump(where());
    settle();                 // only now: the pinned sections must measure from where the visitor really is
    markMenu();
    return () => { if (Math.abs(scrollY - where()) > 2) { window.lenis?.resize(); jump(where()); } };
  }

  // draws whatever the address says now (it may have changed again since the loading screen came up)
  function arrive(options) {
    drawnKey = stateAt().k;
    return show(new URL(location.href), options());
  }
  // moves to the page the address now names, with the loading that fits: from one category to another, or inside one
  function move(to, options) {
    const entering = categoryOf(to) !== categoryOf(here);
    here = to;
    if (!B.pageload) { arrive(options)?.(); return; }
    const covered = entering || B.pageload.covering();
    B.pageload[entering ? 'run' : covered ? 'redraw' : 'light'](() => arrive(() => ({ ...options(), covered })));
  }
  const pending = () => !!B.pageload?.pending();

  function go(path, { replace = false, from = '', focus = '' } = {}) {
    const url = new URL(path, location.origin);
    const to = pageAt(url.pathname);
    if (to === here) return;                 // already there (or on the way): nothing to load
    restoration('manual');   // set before pushState: the entry being left must not be restored by the browser either
    if (!pending()) {                        // remember where the page on screen is being left
      const k = stateAt().k || newKey(), y = Math.round(scrollY);
      left.set(k, y);
      history.replaceState({ ...stateAt(), k, y, f: from }, '');
    }
    const keep = replace ? stateAt().prev : location.pathname;
    history[replace ? 'replaceState' : 'pushState']({ y: 0, prev: keep, k: newKey() }, '', url.pathname + url.hash);
    move(to, () => ({ y: 0, focus }));
  }
  B.go = go;

  let backing = false;                       // a Back link was used and the browser has not answered yet
  addEventListener('popstate', () => {
    backing = false;
    const to = pageAt(location.pathname);
    if (to === here) return;                 // a place on the same page: the browser handles it
    restoration('manual');                   // or the browser would scroll the page being left before it is covered
    if (!pending() && drawnKey) left.set(drawnKey, Math.round(scrollY));   // the page has not moved yet: this is where it was left
    move(to, () => ({ y: left.get(stateAt().k) ?? stateAt().y, popped: true, focus: stateAt().f || '' }));
  });
  // a refresh comes back to the same place (a browser may ignore history writes while the page is closing, so this is kept in sessionStorage)
  const SAVED = 'blan-catalog-y';
  addEventListener('pagehide', () => {
    try { if (html.classList.contains('is-catalog')) sessionStorage.setItem(SAVED, JSON.stringify([stateAt().k, Math.round(scrollY)])); } catch { /* storage is off: the page opens at the top */ }
  });
  const savedY = (k) => {
    try { const [key, y] = JSON.parse(sessionStorage.getItem(SAVED)) || []; return key === k ? y : undefined; } catch { return undefined; }
  };

  /* every link into the catalog, and every link from a catalog page to the home page, is handled here (before the site's other link handlers) */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-peek')) return;   // data-peek: opens a popup itself
    const raw = a.getAttribute('href');
    const closeMenu = () => { if (menu?.open) menu.querySelector('[data-close]')?.click(); };
    if (raw.startsWith('#')) {
      if (!html.classList.contains('is-catalog')) return;
      e.preventDefault(); e.stopPropagation();
      const id = decodeURIComponent(raw.slice(1));
      const wait = menu?.open ? 520 : 0;
      closeMenu();
      if (id === 'catalog') {   // every other place, "Contact" included, is on the home page
        const there = document.getElementById(id);
        setTimeout(() => { there?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); if (id === 'catalog') root.querySelector('h1')?.focus({ preventScroll: true }); }, wait);
      } else go(`/${raw}`);
      return;
    }
    let url;
    try { url = new URL(a.href, location.href); } catch { return; }
    const home = pageAt(url.pathname) === '/' && html.classList.contains('is-catalog');   // from a catalog page back to the home page
    if (url.origin !== location.origin || !(isWork(url.pathname) || home)) return;
    e.preventDefault(); e.stopPropagation();
    closeMenu();
    // "Back" links return through the history when the page before was the one they name, so the scroll position comes back with it
    const back = a.dataset.back;
    if (back && stateAt().prev === back) { if (!backing) { backing = true; history.back(); } return; }
    go(url.pathname + url.hash, { replace: a.dataset.step === 'replace', from: root.contains(a) ? a.getAttribute('href') : '', focus: a.dataset.focus });
  }, true);

  // a link is activated with Space as well when it sits on a file card
  root.addEventListener('keydown', (e) => {
    if (e.key === ' ' && e.target.matches?.('a.gcard, a.arc-file, a.slab')) { e.preventDefault(); e.target.click(); }
    if (root.dataset.view === 'file' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const [p, n] = JSON.parse(root.querySelector('.cat-file')?.dataset.step || '["",""]');
      const to = e.key === 'ArrowLeft' ? p : n;
      if (to) { e.preventDefault(); go(to, { replace: true }); }
    }
  });
  addEventListener('keydown', (e) => {
    if (root.dataset.view !== 'file' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest?.('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
    const [p, n] = JSON.parse(root.querySelector('.cat-file')?.dataset.step || '["",""]');
    const to = e.key === 'ArrowLeft' ? p : n;
    if (to) { e.preventDefault(); go(to, { replace: true }); }
  });

  /* ---------- the menu: the four pages are listed there (js/core.js builds them); the page you are on is marked ---------- */
  function markMenu() {
    if (!menu) return;
    const here = html.classList.contains('is-catalog') ? (resolve(location.pathname).page || {}).slug : null;
    menu.querySelectorAll('a[data-catalog]').forEach((a) => a.toggleAttribute('data-here', a.dataset.catalog === here));
  }
  document.getElementById('menuBtn')?.addEventListener('click', () => {
    if (!html.classList.contains('is-catalog')) return;
    menu.querySelectorAll('a[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
    const here = menu.querySelector('a[data-here]');
    if (here) { here.setAttribute('aria-current', 'page'); here.focus({ preventScroll: true }); }
  });

  /* ---------- first load: a direct link, a refresh ---------- */
  if (isWork(location.pathname)) {
    if (!stateAt().k) history.replaceState({ ...stateAt(), k: newKey() }, '');
    drawnKey = stateAt().k;
    show(new URL(location.href), { y: savedY(drawnKey) ?? stateAt().y ?? 0, first: true });
  }
})();
