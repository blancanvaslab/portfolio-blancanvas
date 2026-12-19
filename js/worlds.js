/* The five project worlds. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, pick, clamp, blip, confetti, openFile } = B;
  const W = BLAN.worlds;

  const fileButton = (world, i, label = 'Open the story') => {
    const b = el('button', { type: 'button', class: 'pill pill-ink', text: label });
    b.addEventListener('click', () => openFile(world, i));
    return b;
  };

  /* Pointer drag with a small threshold, so taps still count as taps. */
  function draggable(node, { start, move, end }) {
    let o = null, moved = false;
    node.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('button, a')) return;
      o = [e.clientX, e.clientY]; moved = false;
      start?.(e);
    });
    node.addEventListener('pointermove', (e) => {
      if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; node.setPointerCapture(e.pointerId); }
      move(dx, dy, e);
    });
    const up = (e) => {
      if (!o) return;
      const d = [e.clientX - o[0], e.clientY - o[1]];
      o = null;
      end?.(d[0], d[1], moved, e.type === 'pointercancel');
    };
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
  }

  /* ---- The Design Deck: its numbers are worked out from the projects of the portfolio pages (BLAN.catalog.projects), never typed in ----
     A design is one picture of a project: every post of a feed, every story of a set (a cover that is only added in front of the posts is not a design of
     its own), and one per website. So the numbers follow whatever is in js/content.js (or saved in the project storage) by themselves. */
  const published = () => {
    const out = [];
    for (const p of BLAN.catalog?.projects || []) {
      const files = (p.category === 'web' ? p.files.slice(0, 1) : p.files.filter((f) => f.id !== 'cover'));
      const seen = new Set();
      for (const f of files) {
        if (!f || seen.has(f.asset)) continue;
        seen.add(f.asset);
        out.push({ category: p.category, project: p.id || p.title, brand: '' });
      }
    }
    return out;
  };
  const measure = (designs, field) => {
    const names = new Set(designs.map((d) => d[field]).filter(Boolean));
    return names.size;
  };
  const deckStats = (p) => {
    const mine = () => { const all = published(); return p.category === 'all' ? all : all.filter((d) => d.category === p.category); };
    const row = (label, kind) => ({
      label,
      read: () => {
        const all = published(), own = mine();
        const n = kind === 'designs' ? own.length : measure(own, kind), total = kind === 'designs' ? all.length : measure(all, kind);
        // Projects and brands show N/A when the portfolio does not say; a design count of zero is still a real count.
        if (kind !== 'designs' && (!total || (own.length && !n))) return { value: 'N/A', ratio: 0 };
        return { value: String(n), ratio: total ? Math.min(1, n / total) : 0 };
      }
    });
    return [row('Design Count', 'designs'), row('Projects', 'project'), row('Brands', 'brand')];
  };
  /* The Design Deck: four boarding-pass tickets. No flipping: everything is printed on the front, and the numbers are read from BLAN.portfolio. */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const ring = () => {
    // the same hand-drawn loop as the footer line
    const s = svg('svg', { class: 'tk-ring', viewBox: '0 0 200 60', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    s.append(svg('path', { pathLength: '1', d: 'M30 9C62 -1 150 0 182 14c20 10 14 33-24 42C118 65 52 62 22 48 -2 36 4 14 44 6c34-6 98-4 130 6 22 7 24 22-4 31' }));
    return s;
  };
  const pointer = () => {
    const s = svg('svg', { class: 'tk-ico', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    s.append(svg('path', { d: 'M5 3.5 5 19.5 9.2 16 11.8 21.4 14.6 20.1 12 14.8 17.6 14.6Z' }));
    return s;
  };
  const deckHand = $('#deckCards');
  const tickets = BLAN.deck.map((p, i) => {
    const stats = deckStats(p);
    const values = stats.slice(0, 2).map(({ label, read }) => {
      const dd = el('dd');
      return { dd, read, node: el('div', {}, el('dt', { text: label === 'Design Count' ? 'Design count' : label }), dd) };
    });
    const more = el('button', { type: 'button', class: 'tk-btn', text: p.button });
    // each ticket opens its own catalog page (js/catalog.js): feed, instastory, web or everything
    const page = BLAN.catalog.pages[{ feed: 'feed', story: 'instastory', web: 'web', all: 'all' }[p.category] || 'all'];
    const target = page.path || `/work/${page.slug}`;
    more.setAttribute('aria-label', `${p.button}: ${p.to}`);
    more.addEventListener('click', () => (B.go ? B.go(target) : location.assign(target)));
    const t = el('article', { class: 'tkt', 'aria-label': `${p.from}: ${p.to}` },
      el('div', { class: 'tk-paper' },
        el('div', { class: 'tk-top' },
          el('header', {}, el('b', { class: 'tk-brand', text: 'Blancanvas' }), el('span', { class: 'tk-badge', text: p.badge })),
          el('div', { class: 'tk-route' },
            el('div', { class: 'tk-end' }, el('b', { text: p.from }), el('small', { text: p.fromSub })),
            el('div', { class: 'tk-mid' }, pointer(), el('p', { text: p.note })),
            el('div', { class: 'tk-end tk-right' }, el('b', { class: 'tk-hl' }, el('span', { text: p.to }), ring()), el('small', { text: p.toSub })))),
        el('div', { class: 'tk-stub' }, el('dl', {}, ...values.map((v) => v.node)), more)));
    t.style.setProperty('--tint', p.tint);
    t.style.setProperty('--i', i);
    // The slot is the outer wrapper: it is the grid item and carries the scroll motion (js/deckdeal.js); the ticket keeps its own rotation, hover and print-in.
    const slot = el('div', { class: 'tk-slot' }, t);
    slot.style.order = i;
    deckHand.append(slot);
    return { t, slot, values };
  });
  const refreshTickets = () => tickets.forEach(({ values }) => values.forEach(({ dd, read }) => { dd.textContent = read().value; }));
  refreshTickets();
  addEventListener('blancanvas:portfolio', refreshTickets);
  // The loops are drawn each time the tickets scroll into view.
  B.replay(deckHand, 0.25);
  $('#deckShuffle').addEventListener('click', () => {
    const before = tickets.map(({ slot }) => +slot.style.order);
    let next;
    do { next = [...before].sort(() => Math.random() - 0.5); } while (next.every((v, i) => v === before[i]));
    deckHand.classList.add('gather');
    setTimeout(() => {
      tickets.forEach(({ slot }, i) => { slot.style.order = next[i]; });
      // Keep reading and keyboard order in step with what is on screen.
      [...tickets].sort((x, y) => x.slot.style.order - y.slot.style.order).forEach(({ slot }) => deckHand.append(slot));
      deckHand.classList.remove('gather');
      deckHand.scrollTo({ left: 0, behavior: calm.matches ? 'auto' : 'smooth' }); // on a phone, back to the first ticket
    }, calm.matches ? 0 : 420);
  });

  /* ==================== STORY TIME!: a book of Instagram Stories ====================
     Every page is one 9:16 story. Wide screens show a spread (two pages), narrow ones one page at a time, and the book is rebuilt
     when the window crosses that line. The collections live in BLAN.worlds.mags.collections. */
  (() => {
    const book = $('#book'), note = $('#bookNote'), tabs = $('#bookTabs');
    const prev = $('#pagePrev'), next = $('#pageNext');
    const cols = W.mags.collections || [];
    if (!cols.length) return;
    const single = matchMedia('(max-width: 1100px), (pointer: coarse) and (max-width: 1500px)');
    const view = $('#storyView');
    let ci = 0, turned = 0, pages = [], leaves = [], c = cols[0];
    const svg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';

    /* ---- the pages ---- */
    const coverPage = (col) => {
      // a real project: its cover picture is the cover of the book, edge to edge
      if (col.real) {
        const z = el('button', { type: 'button', class: 'page-zoom', 'aria-label': `View the cover of ${col.brand} larger` });
        z.innerHTML = svg;
        z.addEventListener('click', (e) => { e.stopPropagation(); openCover(); });
        return el('div', { class: 'page page-story' }, el('img', { src: col.cover.img, alt: col.cover.alt || `${col.brand}, the cover`, draggable: false }), z);
      }
      const n = col.stories.length;
      return el('div', { class: 'page page-cover' },
        el('p', { class: 'cv-ind', text: col.industry || 'Stories' }),
        el('div', { class: 'cv-mid' }, el('h3', { text: col.brand }), el('p', { class: 'cv-proj', text: col.project })),
        el('p', { class: 'cv-count', text: `${n} ${n === 1 ? 'story' : 'stories'}` }),
        col.sample ? el('p', { class: 'cv-stamp', text: 'Sample' }) : '');
    };
    const storyPage = (col, i) => {
      const s = col.stories[i];
      const zoom = el('button', { type: 'button', class: 'page-zoom', 'aria-label': `View story ${i + 1} of ${col.stories.length} larger` });
      zoom.innerHTML = svg;
      zoom.addEventListener('click', (e) => { e.stopPropagation(); openStory(i); });
      return el('div', { class: 'page page-story' },
        el('img', { src: s.img, alt: s.alt || `${col.brand} story ${i + 1}`, loading: 'lazy', draggable: false }),
        col.sample ? el('span', { class: 'page-tag', text: 'Sample' }) : '', zoom);
    };
    const thanksPage = (col) => el('div', { class: 'page page-thanks' },
      el('p', { class: 'hand', text: 'that was' }), el('h3', { text: col.brand }), el('p', { text: col.project }),
      col.sample ? el('p', { class: 'cv-stamp', text: 'Sample' }) : '');
    const insidePage = (col) => el('div', { class: 'spread-text' },
      el('p', { class: 'hand', text: 'story time with' }),
      el('h3', { class: 'brand-h', text: col.brand }),
      ...(col.project ? [el('p', { text: `${col.project} · ${col.industry}` })] : (col.industry ? [el('p', { text: col.industry })] : [])),
      el('p', { text: col.sample ? 'Sample stories, made as placeholders. Not real client work.' : `${col.stories.length + (col.real ? 1 : 0)} stories.` }));

    function buildPages() {
      const list = [{ k: 'cover' }, ...c.stories.map((_, i) => ({ k: 'story', i }))];
      if (!single.matches && list.length % 2) list.push({ k: 'thanks' });
      return list;
    }
    const make = (pg) => (pg.k === 'cover' ? coverPage(c) : pg.k === 'story' ? storyPage(c, pg.i) : thanksPage(c));

    function mount(keep = 0) {
      c = cols[ci];
      book.replaceChildren();
      book.style.setProperty('--bk', c.color);
      book.style.setProperty('--bk-ink', c.ink || '#fff');
      book.style.setProperty('--bk-ac', c.accent || '#ffc414');
      pages = buildPages();
      const left = single.matches ? null : el('div', { class: 'base-left' }, insidePage(c));
      const right = el('div', { class: 'base-right' },
        el('p', { class: 'display', text: 'fin.' }), el('p', { text: 'That’s every story in this book. Turn back, or pick another one above.' }));
      if (left) book.append(left);
      book.append(right);
      // spread: a leaf carries two pages (front, back); single: a leaf carries one
      const per = single.matches ? 1 : 2;
      const n = Math.ceil(pages.length / per);
      leaves = [];
      for (let l = 0; l < n; l++) {
        const f = pages[l * per], bk = per === 2 ? pages[l * per + 1] : null;
        const leaf = el('div', { class: 'leaf' },
          el('div', { class: 'leaf-face leaf-front' }, make(f)),
          el('div', { class: 'leaf-face leaf-back' }, bk ? make(bk) : ''));
        book.append(leaf);
        leaves.push(leaf);
      }
      turned = clamp(single.matches ? keep : Math.floor(keep / 2), 0, leaves.length);
      render();
    }

    /* ---- what is on show ---- */
    const shownPages = () => {
      if (single.matches) return [pages[turned]].filter(Boolean);
      return [turned > 0 ? pages[2 * turned - 1] : null, pages[2 * turned]].filter(Boolean);
    };
    const keepIndex = () => (single.matches ? turned : turned * 2);
    function render() {
      leaves.forEach((l, i) => {
        const done = i < turned;
        l.classList.toggle('turned', done);
        l.style.zIndex = done ? i + 1 : leaves.length - i + 1;
        l.setAttribute('aria-hidden', i !== turned && i !== turned - 1);
      });
      prev.disabled = turned === 0;
      next.disabled = turned === leaves.length;
      const N = c.stories.length;
      const nums = shownPages().filter((p) => p.k === 'story').map((p) => p.i + 1);
      let count;
      if (turned >= leaves.length) count = 'The end';
      else if (!nums.length) count = `Cover · ${N} ${N === 1 ? 'story' : 'stories'}`;
      else if (nums.length === 1) count = `Story ${nums[0]} of ${N}`;
      else count = `Stories ${nums[0]}–${nums[1]} of ${N}`;
      // The visible caption row is gone; the live region still tells assistive tech which book and page is showing.
      note.replaceChildren(
        el('p', { class: 'sr', text: `${c.brand}: ${c.project}. ${count}.` }),
        el('p', { class: 'note-spark', text: 'Tap the middle of a story to see it big.' }));
      $$('.book-tab', tabs).forEach((t, i) => { t.classList.toggle('pill-ink', i === ci); t.setAttribute('aria-pressed', i === ci); });
    }

    /* ---- the tabs ---- */
    cols.forEach((col, i) => {
      const t = el('button', { type: 'button', class: 'pill book-tab', 'aria-pressed': i === 0 }, el('i', { 'aria-hidden': 'true' }), col.brand);
      t.firstChild.style.background = col.color;
      t.addEventListener('click', () => {
        if (i === ci) return;
        ci = i;
        blip(520, 0.12, 'sine', 0.5);
        book.classList.add('swap');
        setTimeout(() => { mount(0); book.classList.remove('swap'); }, calm.matches ? 0 : 280);
      });
      tabs.append(t);
    });

    const go = (d) => { turned = clamp(turned + d, 0, leaves.length); blip(700, 0.12, 'sine', 0.5); render(); };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    let swiped = false;
    draggable(book, {
      start: () => { swiped = false; },
      move: () => {},
      end: (dx, dy, moved, cancelled) => {
        if (cancelled) return;
        if (moved && Math.abs(dx) > 40) { swiped = true; go(dx < 0 ? 1 : -1); }
      }
    });
    // A click on the middle of a story opens it big. Anywhere else turns the page, as it always did.
    book.addEventListener('click', (e) => {
      if (swiped) { swiped = false; return; }
      const r = book.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (single.matches) {
        const pg = pages[turned];
        const mid = x > r.width * 0.2 && x < r.width * 0.8 && y > r.height * 0.1 && y < r.height * 0.9;
        if (pg && pg.k === 'story' && mid) return openStory(pg.i);
        if (pg && pg.k === 'cover' && c.real && mid) return openCover();
        if (turned === leaves.length) return go(-leaves.length);
        return go(x < r.width * 0.2 ? -1 : 1);
      }
      const right = x > r.width / 2;
      const pg = right ? pages[2 * turned] : (turned > 0 ? pages[2 * turned - 1] : null);
      const px = right ? x - r.width / 2 : x, pw = r.width / 2;
      const mid = px > pw * 0.2 && px < pw * 0.8 && y > r.height * 0.1 && y < r.height * 0.9;
      if (pg && pg.k === 'story' && mid) return openStory(pg.i);
      if (pg && pg.k === 'cover' && c.real && mid) return openCover();
      go(right ? 1 : -1);
    });
    single.addEventListener('change', () => mount(keepIndex()));

    /* ---- the big story ---- */
    let sv = 0;
    // a real project opens the same detail view as the Feed Design projects (the notes beside the picture, every story in order)
    const openCover = () => B.openProject?.(c.id, c.cover.asset);
    function openStory(i) {
      if (c.real && B.openProject) return B.openProject(c.id, c.stories[i].asset);
      const N = c.stories.length;
      sv = (i + N) % N;
      const s = c.stories[sv];
      view.style.setProperty('--world', c.color);
      const img = $('#svImg'); img.src = s.img; img.alt = s.alt || `${c.brand} story ${sv + 1}`;
      $('#svBrand').textContent = c.brand;
      $('#svProject').textContent = c.project;
      $('#svStamp').hidden = !c.sample;
      const dots = $('#svDots');
      if (dots.children.length !== N) {
        dots.replaceChildren(...c.stories.map((_, k) => el('li', {}, el('button', { type: 'button', 'aria-label': `Story ${k + 1}`, onclick: () => openStory(k) }))));
      }
      [...dots.children].forEach((li, k) => li.firstChild.setAttribute('aria-current', String(k === sv)));
      if (!view.open) view.showModal();
    }
    $('#svPrev').addEventListener('click', () => openStory(sv - 1));
    $('#svNext').addEventListener('click', () => openStory(sv + 1));
    view.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') openStory(sv - 1);
      if (e.key === 'ArrowRight') openStory(sv + 1);
    });
    mount(0);
  })();
})();
