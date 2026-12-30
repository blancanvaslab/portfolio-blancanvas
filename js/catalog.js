/* THE CATALOG: the portfolio pages  /feed-works  /story-works  /web-works  /all-works
   One router and one set of views, drawn from BLAN.catalog (js/content.js):
     catalog  ->  the projects               /feed-works                           /web-works
     folder   ->  a project (its popup)      /feed-works/fresli-juice              /web-works/pigogo
   A page with `look: 'slab'` in BLAN.catalog is drawn by js/archive.js; the others keep the folder views below.
   The home page, the Design Deck and the menu stay where they are. The sections of the home page are hidden while a catalog page is open (html.is-catalog),
   and "Let's Make Something" and the footer are the very same elements, so they are never copied.
   A project has one address, /feed-works/<slug> for example, on every page it is listed on. Its card changes the address and opens the popup over the page that
   is there (history.state.over names that page); Close and Back return to it, Forward opens the popup again. The posts inside a project have no address of their own.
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
  const HOME_TITLE = window.BLANCANVAS_HOME_META?.[0] || document.title;
  const pages = C.pages, projects = C.projects;
  const pageOf = (p) => pages[C.categories[p.category]];

  /* ---------- addresses ---------- */
  const { bare, full } = BLAN.address;   // every address is drawn in the language on screen, and read without it (js/lang.js)
  const pagePath = (page) => full(page.path || `/work/${page.slug}`);
  const slugIn = (page, p) => (page.slug === 'all' && p.allSlug) || p.slug;   // how a project was named under /all-works (allSlug: js/content.js); that address moves to its own
  const projectPath = (p) => `${pagePath(pageOf(p))}/${p.slug}`;
  const filePath = (page, p, f) => `${projectPath(p)}/${f.id}`;   // only for the archive's own file links
  // the four pages and their projects, and the addresses they had before (they are still understood and move to the new ones)
  const isWork = (path) => /^\/(feed-works|story-works|web-works|all-works|work|feed-design)(\/|$)/.test(bare(path));
  const OLD_ROOTS = [['/feed-design', 'feed']];
  const projectsOf = (page) => (page.slug === 'all' ? projects : projects.filter((p) => pages[C.categories[p.category]] === page));

  function resolve(path) {
    const clean = bare(path).replace(/\/+$/, '');
    const gone = OLD_ROOTS.find(([root]) => clean === root || clean.startsWith(`${root}/`));
    if (gone) return { redirect: pagePath(pages[gone[1]]) + clean.slice(gone[0].length) };
    // a page is read by its own address (/feed-works) as if it were /work/<slug>, which is how the lines below are written
    const own = Object.values(pages).find((p) => p.path && (clean === p.path || clean.startsWith(`${p.path}/`)));
    const m = (own ? `/work/${own.slug}${clean.slice(own.path.length)}` : clean).match(/^\/work(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (!m) return { redirect: pagePath(own || pages.all) };
    const page = pages[m[1] || 'all'];
    if (!page) return { redirect: pagePath(pages.all) };
    if (!m[1]) return { redirect: pagePath(page) };
    if (page.path && !own) return { redirect: pagePath(page) + clean.slice(`/work/${page.slug}`.length) };   // an old address: same project, same file
    if (!m[2]) return { view: 'catalog', page };
    const project = projectsOf(page).find((p) => slugIn(page, p) === m[2]);
    if (!project) return { redirect: pagePath(page) };
    if (page !== pageOf(project) || (m[3] && page.look !== 'slab')) return { redirect: projectPath(project) };
    if (!m[3]) return { view: 'folder', page, project };
    const file = project.files.find((f) => f.id === m[3]);
    if (!file) return { redirect: projectPath(project) };
    return { view: 'file', page, project, file };
  }

  // one name per page, so a slash, an old address or index.html is never mistaken for a move to somewhere else
  const pageAt = (path) => {
    if (!isWork(path)) return /^\/(index\.html)?$/.test(bare(path)) ? full('/') : path;
    return resolve(path).redirect || full(path).replace(/\/+$/, '');
  };

  // what a page belongs to: one of the four archives, or the home page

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
  function peek(project, host = root) {
    const close = el('button', { type: 'button', class: 'peek-close' }, 'Close ', el('i', { 'aria-hidden': 'true', text: '✕' }));
    const picture = (f) => BLAN.fit(el('img', { class: 'peek-page', alt: f.alt || project.title, width: f.width, height: f.height, decoding: 'async', draggable: false }), f.asset, '(max-width: 760px) min(92vw, 300px), 1100px');
    // the whole page is a big picture: until it is there its place shows the cover, which the card has loaded already
    const whole = (f) => { const img = picture(f), cover = [...root.querySelectorAll('.tile')].find((a) => a.getAttribute('href') === projectPath(project))?.querySelector('img')?.currentSrc; if (cover) img.style.background = `url("${cover}") top / 100% auto no-repeat`; return img; };
    const web = project.category === 'web';
    const full = web && (project.files.find((f) => f.id === 'full-page') || project.files[1] || project.files[0]);
    // the live site runs in the same sandbox as the previews in Web Chapters
    // on a phone or tablet the live site cannot be shown well in a frame (it paints in a corner and will not scroll by touch), so the popup shows the whole-page
    // picture in a scroll area instead; "Visit live site" still opens the real thing
    // the same picture takes the place of a website that is off (or refuses to be shown in a frame) at this moment
    const live = web && project.live && !(window.BLAN?.compact?.matches);
    const pictures = () => el('div', { class: 'peek-stage peek-scroll', tabindex: '0', 'data-lenis-prevent': '', ...(web && project.bg ? { style: `background:${project.bg}` } : {}) },
        ...(web ? [whole(full)] : project.files.map(picture)),
        project.notes ? el('dl', { class: 'peek-notes' }, ...project.notes.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])) : '');
    const frame = live && el('iframe', { class: 'peek-frame', title: `${project.title} website`, sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox', referrerpolicy: 'no-referrer' });
    const stage = live ? el('div', { class: 'peek-stage' }, el('span', { class: 'peek-wait', 'aria-hidden': 'true', text: 'Loading' }), frame) : pictures();
    if (live) BLAN.siteOff(project.live, (off) => {
      if (!stage.isConnected) return;
      if (!off || !full) { frame.src = project.live; return; }
      const shown = pictures(), here = document.activeElement === frame;
      stage.replaceWith(shown);
      if (here) shown.focus({ preventScroll: true });
    });
    const box = el('dialog', { class: `peek peek-${project.category}`, 'aria-label': project.title },
      el('div', { class: 'peek-head' }, el('b', { text: project.title }), close),
      stage,
      el('div', { class: 'peek-about' },
        el('div', { class: 'peek-words' }, el('h2', { text: project.title }), el('p', { text: project.description }),
          project.stamp ? el('small', { class: 'peek-sample', text: project.stamp }) : ''),
        web && project.live ? el('a', { class: 'peek-live', href: project.live, target: '_blank', rel: 'noopener noreferrer' }, 'Visit live site ', el('i', { 'aria-hidden': 'true', text: '↗' })) : ''));
    close.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });   // a press on the dimmed page around it
    box.addEventListener('close', () => box.remove());
    host.append(box);
    box.showModal();
    box.querySelector('.peek-scroll, .peek-frame')?.focus({ preventScroll: true });
  }

  /* Feed and story work opens in the same detail view as "A Few Feed Faves" on the home page (same classes, so the same look, in the colours of
     these pages): the artwork on its artboard, the notes beside it, a way to enlarge it. Previous and Next walk through the designs of this one
     project (a client's collection); a project with a single design has no footer. A carousel is one design: its slides are swiped inside the artboard
     (or moved with the arrows on it), and its words are those of its first slide. */
  function detail(project, host = root, start = '') {
    // the same picture is shown once: a cover that is also a post is not a second slide. The counter, the dots and Previous / Next follow what is listed here.
    const items = project.files.filter((f, i, all) => all.findIndex((g) => g.asset === f.asset) === i);
    const designs = [];
    items.forEach((f) => { if (f.slide > 1 && designs.length && designs[designs.length - 1][0].slides) designs[designs.length - 1].push(f); else designs.push([f]); });
    const nameOf = (d) => d[0].title.split(' · ')[0];
    let pos = 0, at = 0, zoom = 1;
    const pad = (n) => String(n).padStart(2, '0');
    const opener = document.activeElement;
    const uid = `fsc-${Math.random().toString(36).slice(2, 7)}`;
    const art = el('img', { src: 'data:,', alt: '', draggable: false });
    const larger = el('button', { type: 'button', class: 'fs-larger' }, 'View larger ', el('span', { 'aria-hidden': 'true', text: '↗' }));
    const label = el('span', { class: 'fs-label' }), count = el('span', { class: 'fs-count', 'aria-live': 'polite' });
    const close = el('button', { type: 'button', class: 'fs-close', 'data-close': '' }, 'Close ', el('i', { 'aria-hidden': 'true', text: '✕' }));
    const artEl = el('figure', { class: 'fs-art' }, el('div', { class: 'fs-proof' }, ...['r1', 'r2', 'r3', 'r4'].map((r) => el('i', { class: `fs-reg ${r}`, 'aria-hidden': 'true' })), art), larger);
    // the slides of a carousel: a row that scrolls sideways and stops at every slide, so a finger, a trackpad and the arrows all move the same thing
    const strip = el('div', { class: 'fs-strip', tabindex: '0', role: 'group', 'data-lenis-prevent': '' });
    const sprev = el('button', { type: 'button', class: 'fs-slide fs-sprev', 'aria-label': 'Previous slide', text: '←', onclick: () => slideTo(at - 1) }),
      snext = el('button', { type: 'button', class: 'fs-slide fs-snext', 'aria-label': 'Next slide', text: '→', onclick: () => slideTo(at + 1) });
    const tag = el('span', { class: 'fs-of sr', 'aria-live': 'polite' }), sdots = el('div', { class: 'fs-sdots', 'aria-hidden': 'true' });
    const proof = artEl.firstChild;
    proof.append(strip, sprev, snext, sdots, tag);
    const notes = el('div', { class: 'fs-notes', 'data-lenis-prevent': '' });
    const story = el('div', { class: 'fs-story' }, artEl, notes);
    const big = el('img', { src: 'data:,', alt: '', draggable: false }), pan = el('div', { class: 'fsc-pan', tabindex: '0', 'data-lenis-prevent': '', 'aria-label': 'Artwork. Use the buttons to zoom, scroll to move.' }, big);
    const level = el('span', { class: 'fs-zlevel', 'aria-live': 'polite', text: 'Fit' });
    const zbtn = (text, name, fn) => el('button', { type: 'button', 'aria-label': name, text, onclick: fn });
    const zoomView = el('div', { class: 'fs-zoom' },
      el('div', { class: 'fs-zbar', role: 'toolbar', 'aria-label': 'Artwork view' },
        el('button', { type: 'button', class: 'fs-zback', text: BLAN.compact.matches ? '← Back' : '← Back to story', onclick: () => leaveZoom() }), level,
        zbtn('−', 'Zoom out', () => setZoom(zoom - .5)), zbtn('Fit', 'Reset to fit', () => setZoom(1)), zbtn('+', 'Zoom in', () => setZoom(zoom + .5))),
      el('div', { class: 'fsc-stage' }, pan));
    big.addEventListener('load', () => { if (big.naturalWidth > 1) big.style.setProperty('--r', String(big.naturalWidth / big.naturalHeight)); });
    zoomView.hidden = true;
    const prev = el('button', { type: 'button', class: 'fs-nav fs-prev' }, el('span', { class: 'fs-dir', text: '← Previous' }), el('small')),
      next = el('button', { type: 'button', class: 'fs-nav fs-next' }, el('span', { class: 'fs-dir', text: 'Next →' }), el('small'));
    const dots = el('ol', { class: 'fs-dots' });
    const foot = el('nav', { class: 'fs-foot', 'aria-label': `${project.title}: designs` }, prev, dots, next);
    const box = el('dialog', { class: 'fs fsc', 'aria-labelledby': `${uid}-t` },
      el('div', { class: 'fs-shell' }, el('header', { class: 'fs-head' }, label, count, close), el('div', { class: 'fs-body' }, story, zoomView), foot));

    // on the artboard a picture is as large as it is shown there; the large one is only fetched for the enlarged view, over the one that is there already
    const ART = '(max-width: 760px) 230px, 600px';
    let shown = null;
    function enlarge(f) {
      shown = f; big.alt = f.alt || project.title;
      if (zoomView.hidden) return;
      const there = [art, ...strip.children].find((i) => i.dataset.of === f.asset)?.currentSrc, large = BLAN.compact.matches ? BLAN.fit(new Image(), f.asset, 'min(140vw, 533px)') : Object.assign(new Image(), { src: f.asset });   // a computer gets the original
      big.src = there || f.asset;
      large.onload = () => { if (shown === f) big.src = large.currentSrc; };
    }
    const draw = (img, f) => { img.dataset.of = f.asset; return BLAN.fit(img, f.asset, ART); };
    function setZoom(z) {
      zoom = Math.min(2, Math.max(1, z));   // 200% at most: twice the size it has when it fits
      big.style.setProperty('--z', String(zoom));
      pan.classList.toggle('zoomed', zoom > 1);
      level.textContent = zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`;
    }
    function leaveZoom() { zoomView.hidden = true; story.hidden = false; larger.focus({ preventScroll: true }); }
    // which slide is in view: the counter, the dots, the arrows and "View larger" follow it
    function mark(n) {
      const d = designs[pos], f = d[n];
      at = n;
      enlarge(f);
      tag.textContent = `Slide ${n + 1} of ${d.length}`;   // read out only; the dots show it
      sprev.disabled = n === 0; snext.disabled = n === d.length - 1;
      [...sdots.children].forEach((dot, k) => dot.classList.toggle('on', k === n));
    }
    function slideTo(n, still) {
      n = Math.max(0, Math.min(designs[pos].length - 1, n));
      const focused = document.activeElement;
      strip.scrollTo({ left: n * strip.clientWidth, behavior: still || calm.matches ? 'instant' : 'smooth' });
      mark(n);
      if (focused?.disabled) strip.focus({ preventScroll: true });   // the arrow just went away at the first or last slide
    }
    let resting = 0;
    strip.addEventListener('scroll', () => {
      clearTimeout(resting);
      resting = setTimeout(() => { const n = Math.round(strip.scrollLeft / (strip.clientWidth || 1)); if (designs[pos].length > 1 && n !== at && designs[pos][n]) mark(n); }, 60);
    }, { passive: true });
    new ResizeObserver(() => { if (designs[pos].length > 1) strip.scrollTo({ left: at * strip.clientWidth, behavior: 'instant' }); }).observe(strip);
    function show(i, slide = 0) {
      pos = (i + designs.length) % designs.length;
      const d = designs[pos], f = d[0], many = d.length > 1;
      proof.classList.toggle('is-carousel', many);
      proof.style.setProperty('--ar', String((f.width || 4) / (f.height || 5)));
      if (many) { art.removeAttribute('srcset'); art.removeAttribute('data-of'); art.src = 'data:,'; } else draw(art, f);
      art.alt = f.alt || project.title;
      strip.replaceChildren(...(many ? d.map((g, n) => draw(el('img', { loading: Math.abs(n - slide) < 2 ? 'eager' : 'lazy', alt: g.alt || project.title, width: g.width, height: g.height, decoding: 'async', draggable: false }), g)) : []));
      strip.setAttribute('aria-label', `Carousel, ${d.length} slides`);
      sdots.replaceChildren(...(many ? d.map(() => el('i')) : []));
      tag.hidden = !many;
      if (many) slideTo(slide, true); else { at = 0; enlarge(f); }
      const after = designs[(pos + 1) % designs.length][0];   // the next design is fetched ahead, once this one is there
      if (after !== f) { const now = many ? strip.children[slide] : art, ahead = () => { if (box.open && designs[pos] === d) draw(new Image(), after); }; now.decode().then(ahead, () => {}); }
      // a design may have its own words; whatever it leaves out is the project's (its description only when the design tells nothing itself)
      notes.replaceChildren(...B.detail.notes({ industry: f.sector || project.sector, carousel: many ? d.length : 0, fallbackKind: project.category === 'story' ? 'Instastory Design' : 'Feed Design',
        title: f.headline || project.title, titleId: `${uid}-t`, description: f.description || (f.notes?.length ? '' : project.description), stamp: project.stamp, live: f.live, client: project.live,
        entries: f.notes || project.notes, tools: f.tools || project.tools, remark: f.remarks || project.remarks }));
      count.textContent = `${pad(pos + 1)} / ${pad(designs.length)}`;
      prev.lastChild.textContent = nameOf(designs[(pos - 1 + designs.length) % designs.length]);
      next.lastChild.textContent = nameOf(designs[(pos + 1) % designs.length]);
      dots.replaceChildren(...designs.map((g, n) => el('li', {}, el('button', { type: 'button', 'aria-label': `${nameOf(g)}, ${pad(n + 1)} of ${pad(designs.length)}`, 'aria-current': String(n === pos), onclick: () => show(n) }))));
    }
    label.textContent = project.category === 'story' ? 'Inside the stories' : 'Inside the feed';
    larger.addEventListener('click', () => { setZoom(1); story.hidden = true; zoomView.hidden = false; enlarge(shown); pan.focus({ preventScroll: true }); });
    pan.addEventListener('click', () => setZoom(zoom === 1 ? 2 : 1));
    prev.addEventListener('click', () => show(pos - 1));
    next.addEventListener('click', () => show(pos + 1));
    foot.hidden = count.hidden = designs.length < 2;
    close.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => {
      if (!zoomView.hidden || e.altKey || e.ctrlKey || e.metaKey || items.length < 2) return;
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      if (designs[pos][at + step]) slideTo(at + step); else show(pos + step);   // through the slides first, then on to the next design
    });
    // Escape steps back from the enlarged view first; a second Escape closes the dialog
    box.addEventListener('cancel', (e) => { if (!zoomView.hidden) { e.preventDefault(); leaveZoom(); } });
    box.addEventListener('close', () => { box.remove(); opener?.focus?.({ preventScroll: true }); });
    host.append(box);
    box.showModal();
    // drawn once it is open, because a carousel can only be put at a slide when it has a size
    const first = Math.max(0, start ? designs.findIndex((d) => d.some((f) => f.asset === start)) : 0);
    show(first, Math.max(0, designs[first].findIndex((f) => f.asset === start)));
    notes.querySelector('.fs-title')?.focus({ preventScroll: true });
  }

  // the home page (Web Chapters on a phone) opens a project in this same detail view: by its id or its name, at one picture if the address of that
  // picture is given. On the home page the catalog is hidden, so the dialog sits in the body; the page behind is locked and the focus comes back.
  B.openProject = (key, asset = '') => {
    const p = projects.find((x) => x.id === key || x.title === key);
    if (!p) return false;
    const opener = document.activeElement, lock = document.documentElement;
    if (p.category === 'web') peek(p, document.body); else detail(p, document.body, asset);   // a website opens in the same popup as on the Web Design page
    lock.classList.add('ss-lock');
    document.querySelector('body > dialog.fsc[open], body > dialog.peek[open]')?.addEventListener('close', () => { lock.classList.remove('ss-lock'); opener?.focus?.({ preventScroll: true }); }, { once: true });
    return true;
  };

  // one card: the cover picture with the project's name under it
  function tile(project, ctx, i) {
    const cover = project.files.find((f) => f.id === project.cover) || project.files[0], web = project.category === 'web', first = web && BLAN.compact.matches ? 2 : 6;
    const set = BLAN.copies(cover.asset), rest = '(max-width: 980px) 46vw, 32vw';
    // the browser picks by screen: the small copy, or the full picture where the card needs more pixels (large and retina screens)
    const a = el('a', { class: `tile tile-${project.category}`, href: projectPath(project) },
      el('span', { class: 'tile-shot', style: `--ar: ${cover.width || 4} / ${cover.height || 3}${cover.bg ? `; --pad: ${cover.bg}` : ''}` }, el('img', { loading: i < first ? 'eager' : 'lazy', fetchPriority: i < first ? 'high' : 'auto',
        sizes: set ? `(max-width: 600px) ${web ? 'min(92vw, 360px)' : 'min(46vw, 210px)'}, ${rest}` : `(max-width: 600px) ${web ? 92 : 46}vw, ${rest}`,
        srcset: set || `${cover.thumb} ${cover.tw || 560}w, ${cover.asset} ${cover.width || 1280}w`, src: cover.asset, alt: '', width: cover.width, height: cover.height, decoding: 'async', draggable: false }),
        project.files.some((f) => f.slides) ? el('span', { class: 'tile-carousel' }, el('span', { text: 'Carousel' })) : ''),
      el('strong', { class: 'tile-name', title: project.title, text: project.title }));
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('data-peek', '');
    a.addEventListener('click', (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();   // the router leaves a handled click alone
      openCard(project, ctx);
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
  let backing = false;                     // going back was asked for and the browser has not answered yet
  let drawnKey;                            // the history entry whose page is on screen
  let here = pageAt(location.pathname);    // the page of the last navigation
  const skip = document.querySelector('.skip');
  const skipHome = skip && { href: skip.getAttribute('href'), text: skip.textContent };
  const menu = document.getElementById('menu');
  // canonical address and the sharing details follow the view
  const SITE = 'https://www.blancanvas.id';
  const metas = ['link[rel="canonical"]', 'meta[property="og:url"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="description"]']
    .map((q) => { const n = document.head.querySelector(q); return n && { n, key: n.tagName === 'LINK' ? 'href' : 'content' }; });
  const homeMeta = window.BLANCANVAS_HOME_META?.slice(1) || metas.map((m) => m && m.n.getAttribute(m.key));
  const describe = (values) => metas.forEach((m, i) => { if (m) m.n.setAttribute(m.key, values[i]); });

  const t = (text) => (BLAN.lang === 'id' ? BLAN.words.t(text) : text);
  const alternates = [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')];
  const languages = (path) => alternates.forEach((n) => { n.href = SITE + full(path, n.hreflang === 'id' ? 'id' : 'en'); });
  function headOfHome() {
    const [title, about] = C.homeId, address = SITE + full('/');
    document.title = BLAN.lang === 'id' ? title : HOME_TITLE;
    describe(BLAN.lang === 'id' ? [address, address, title, about, about] : homeMeta);
    languages('/');
  }
  // the title and the details of a page, or of the project that is open on it
  function headOf(page, project) {
    const [name, words] = page.search?.[BLAN.lang] || [t(page.label), t(page.body)];
    document.title = project ? `${t(project.title)} · ${t(page.label)} · Blancanvas` : `${name} · Blancanvas`;
    const canonicalPage = project ? pageOf(project) : page;
    // the same description as the page is sent with (projectSummary in search-pages.mjs)
    const written = (text) => text && !/^\s*Placeholder:/i.test(text);
    const about = !project ? words : t([project.description].find(written)) || (project.notes || []).map((note) => note[1]).filter(written).map(t).join(' ')
      || (BLAN.lang === 'id' ? `${t(project.title)}, karya ${t(canonicalPage.label)} dari Blancanvas.` : `${project.title} in the Blancanvas ${canonicalPage.label} portfolio.`);
    const address = SITE + (project ? projectPath(project) : pagePath(page));
    describe([address, address, document.title, about, about]);
    languages(project ? projectPath(project) : pagePath(page));
  }

  /* ---------- the popup of the project in the address ---------- */
  let drawn = null;                        // the catalog page on screen
  let popup = null;                        // the popup that belongs to the address; null as soon as the router itself closes it
  // the page an address wants on screen: a project opened from its card stays on the page of that card
  const under = (r) => (r.project && stateAt().over && resolve(stateAt().over).page) || r.page;
  function present(project, page) {
    (project.category === 'web' ? peek : detail)(project);
    const box = popup = root.querySelector('dialog[open]');
    box?.addEventListener('close', () => {
      if (drawn === page) root.querySelector(`a.tile[href="${projectPath(project)}"]`)?.focus({ preventScroll: true });   // the card of this project, however it was opened
      if (popup !== box) return;           // Back, or a move to another page
      popup = null;
      // opened by its own address: closing it leaves the visitor on the page itself, with the address of the page
      const stay = () => { const { over, ...state } = stateAt(); history.replaceState(state, '', here = pagePath(page)); headOf(page); };
      const { over, card, k } = stateAt();
      if (!over) { stay(); return; }
      // opened from its card: back to that entry. A website in the popup may have added entries of its own, so the entry is named where the browser can do that.
      backing = true;
      if (card && window.navigation?.traverseTo) { const t = navigation.traverseTo(card); t.committed.catch(() => {}); t.finished.catch(() => {}); } else history.back();
      setTimeout(() => { if (backing && stateAt().k === k) { backing = false; stay(); } }, 800);   // it only went back inside that website
    });
  }
  function openCard(project, page) {
    if (backing || popup) return;          // one popup at a time; the one before may still be on its way out
    const k = stateAt().k || newKey(), y = Math.round(scrollY);
    left.set(k, y);
    history.replaceState({ ...stateAt(), k, y }, '');
    drawnKey = newKey();
    history.pushState({ y, k: drawnKey, over: pagePath(page), card: window.navigation?.currentEntry?.key }, '', here = projectPath(project));
    headOf(pageOf(project), project);
    present(project, page);
  }
  // Back and Forward between a page and a project opened on it: only the popup comes and goes, the page stays as it is
  function turn() {
    const r = isWork(location.pathname) ? resolve(location.pathname) : {};
    if (!drawn || !r.page || drawn !== under(r) || html.classList.contains('is-slab')) return false;
    here = pageAt(location.pathname); drawnKey = stateAt().k;
    const box = popup; popup = null; box?.close();
    headOf(r.page, r.project);
    if (r.project) { present(r.project, drawn); return true; }
    const y = left.get(drawnKey) ?? stateAt().y;
    if (y !== undefined && Math.abs(scrollY - y) > 2) jump(y);
    return true;
  }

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
    // the address of one project (also one opened in a new tab) shows its page with the project's popup on top, the same as a click on its card
    const opens = r.project && !(r.page.look === 'slab' && B.archive) ? r.project : null;
    const own = r.page;
    if (opens) r = { view: 'catalog', page: under(r) };
    drawn = r.page;
    root.querySelector('dialog[open]')?.close();   // an open "View larger" must let go of the page before it is replaced
    const slab = r.page.look === 'slab' && B.archive;
    html.classList.add('is-catalog');
    html.classList.toggle('is-slab', !!slab);
    const web = !slab && !!B.archive;   // white pages with the same floating navbar as the slab archive
    html.classList.toggle('is-web', web);
    restoration('manual');
    if (skip) { skip.setAttribute('href', '#catalog'); skip.textContent = 'Skip to the work'; }
    const paths = { page: pagePath(r.page), project: (p) => projectPath(p), file: (p, f) => filePath(r.page, p, f) };
    const built = slab ? B.archive.view(r, projectsOf(r.page), paths)
      : catalogView(r.page);
    if (slab || web) B.archive.nav(r, paths); else B.archive?.nav(null);
    built.view.classList.add(`kind-${r.view}`);
    if (popped || first || covered) built.view.classList.add('no-anim');   // it is already in place when it comes into view
    root.replaceChildren(built.view);
    root.dataset.view = r.view;
    headOf(own, opens);
    if (built.count) roll(built.count, popped || first || covered);
    if (entering) settle(); else window.lenis?.resize();
    jump(y);
    if (first && y > 0) addEventListener('load', () => { if (Math.abs(scrollY - y) > 2) jump(y); }, { once: true });
    // coming back: the card that was opened gets the focus again; otherwise the heading does
    const back = focus && (focus = full(focus)) && [...built.view.querySelectorAll('a[href]')].find((a) => a.getAttribute('href') === focus);
    if (back && !popped && y === 0) { back.scrollIntoView({ block: 'center', behavior: 'instant' }); window.lenis?.resize(); jump(scrollY); }
    markMenu();
    const at = back && !popped && y === 0 ? Math.round(scrollY) : y;
    return () => {
      if (Math.abs(scrollY - at) > 2) { window.lenis?.resize(); jump(at); }   // pictures may have made the page taller since
      (back || built.view.querySelector('h1'))?.focus({ preventScroll: true });
      if (opens && resolve(location.pathname).project === opens) present(opens, r.page);
    };
  }

  function leave(url, y) {
    if (!html.classList.contains('is-catalog')) return null;
    drawn = null;
    root.querySelector('dialog[open]')?.close();
    html.classList.remove('is-catalog', 'is-slab', 'is-web');
    B.archive?.nav(null);
    restoration('auto');
    headOfHome();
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
    here = to;
    popup = null;
    if (!B.pageload) { arrive(options)?.(); return; }
    B.pageload.light(() => arrive(options));
  }
  const pending = () => !!B.pageload?.pending();

  function go(path, { replace = false, from = '', focus = '' } = {}) {
    const url = new URL(full(path), location.origin);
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

  addEventListener('popstate', () => {
    backing = false;
    // an entry of before the language was changed: the visitor keeps the language on screen
    const at = pageAt(location.pathname);
    if ((isWork(location.pathname) || at === full('/')) && full(location.pathname) !== location.pathname) history.replaceState(history.state, '', full(location.pathname) + location.search + location.hash);
    const to = pageAt(location.pathname);
    if (to === here) return;                 // a place on the same page: the browser handles it
    restoration('manual');                   // or the browser would scroll the page being left before it is covered
    if (!pending() && drawnKey) left.set(drawnKey, Math.round(scrollY));   // the page has not moved yet: this is where it was left
    if (turn()) return;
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
    const home = pageAt(url.pathname) === full('/') && html.classList.contains('is-catalog');   // from a catalog page back to the home page
    if (url.origin !== location.origin || !(isWork(url.pathname) || home)) return;
    e.preventDefault(); e.stopPropagation();
    closeMenu();
    // "Back" links return through the history when the page before was the one they name, so the scroll position comes back with it
    const back = a.dataset.back;
    if (back && stateAt().prev && full(stateAt().prev) === full(back)) { if (!backing) { backing = true; history.back(); } return; }
    go(url.pathname + url.hash, { replace: a.dataset.step === 'replace', from: root.contains(a) ? a.getAttribute('href') : '', focus: a.dataset.focus });
  }, true);

  // a link is activated with Space as well when it sits on a file card
  root.addEventListener('keydown', (e) => {
    if (e.key === ' ' && e.target.matches?.('a.gcard, a.arc-file, a.slab')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- the menu: the four pages are listed there (js/core.js builds them); the page you are on is marked ---------- */
  function markMenu() {
    if (!menu) return;
    const here = html.classList.contains('is-catalog') ? drawn?.slug : null;
    menu.querySelectorAll('a[data-catalog]').forEach((a) => a.toggleAttribute('data-here', a.dataset.catalog === here));
  }
  document.getElementById('menuBtn')?.addEventListener('click', () => {
    if (!html.classList.contains('is-catalog')) return;
    menu.querySelectorAll('a[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
    const here = menu.querySelector('a[data-here]');
    if (here) { here.setAttribute('aria-current', 'page'); here.focus({ preventScroll: true }); }
  });

  // the other language: the same page under its other address (js/i18n.js has changed the address bar)
  addEventListener('blancanvas:lang', () => {
    here = pageAt(location.pathname);
    const r = isWork(location.pathname) ? resolve(location.pathname) : null;
    if (r?.page) headOf(r.page, r.project); else if (here === full('/')) headOfHome();
  });

  /* ---------- first load: a direct link, a refresh ---------- */
  if (isWork(location.pathname)) {
    if (!stateAt().k) history.replaceState({ ...stateAt(), k: newKey() }, '');
    drawnKey = stateAt().k;
    const after = show(new URL(location.href), { y: savedY(drawnKey) ?? stateAt().y ?? 0, first: true });
    if (after) setTimeout(after, 300);   // the project of the address opens on top once the page is in place
  }
})();
