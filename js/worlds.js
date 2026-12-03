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

  /* ==================== POSTERS: throw the stack ==================== */
  (() => {
    const stack = $('#stack'), info = $('#stackInfo'), list = W.posters.projects;
    let order = list.map((_, i) => i), busy = false;
    const cards = list.map((p, i) => {
      const c = el('figure', { class: 'poster', tabIndex: -1 },
        el('img', { src: p.img, alt: p.alt, loading: 'lazy', draggable: false }));
      stack.append(c);
      draggable(c, {
        move: (dx, dy) => {
          if (order[0] !== i) return;
          c.classList.add('held');
          c.style.transform = `translate(${dx}px, ${dy * 0.35}px) rotate(${dx / 14}deg)`;
        },
        end: (dx, dy, moved, cancelled) => {
          if (order[0] !== i) return;
          c.classList.remove('held');
          if (!moved) return openFile('posters', i);
          if (!cancelled && Math.abs(dx) > Math.min(110, c.offsetWidth * 0.3)) throwTop(Math.sign(dx));
          else lay();
        }
      });
      return c;
    });
    function lay() {
      order.forEach((id, depth) => {
        const c = cards[id];
        const tilt = [-2, 5, -7, 9][depth % 4];
        c.style.zIndex = list.length - depth;
        c.style.transform = `translate(${depth * 12}px, ${depth * -10}px) rotate(${tilt}deg) scale(${1 - depth * 0.03})`;
        c.tabIndex = depth === 0 ? 0 : -1;
        c.setAttribute('aria-hidden', depth !== 0);
      });
      const i = order[0], p = list[i];
      info.replaceChildren(
        el('p', { class: 'count', text: `${i + 1}/${list.length}` }),
        el('h3', { text: p.title }),
        el('p', { class: 'hand', text: p.mood }),
        el('p', { text: p.spark }),
        fileButton('posters', i));
    }
    function throwTop(dir = 1) {
      if (busy) return;
      busy = true;
      const c = cards[order[0]];
      c.style.transform = `translate(${dir * 120}%, 4%) rotate(${dir * 24}deg)`;
      blip(520, 0.18, 'sine', 0.4);
      setTimeout(() => { order.push(order.shift()); lay(); busy = false; }, calm.matches ? 0 : 260);
    }
    function back() { if (busy) return; order.unshift(order.pop()); lay(); }
    $('#stackNext').addEventListener('click', () => throwTop(1));
    $('#stackPrev').addEventListener('click', back);
    stack.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') throwTop(1);
      else if (e.key === 'ArrowLeft') back();
      else if (e.key === 'Enter') openFile('posters', order[0]);
      else return;
      e.preventDefault();
      setTimeout(() => cards[order[0]].focus({ preventScroll: true }), 300);
    });
    lay();
  })();

  /* ==================== IDENTITY: the messy desk ==================== */
  (() => {
    const desk = $('#deskTop'), btn = $('#tidyBtn');
    // x/y are % of the desk, so the mess survives any screen size.
    const wide = [[2, 8, -7], [36, 34, 4], [64, 4, 9]];
    const narrow = [[1, 1, -5], [9, 35, 4], [3, 68, -3]];
    const neat = [[1.5, 20, 0], [34.5, 20, 0], [67.5, 20, 0]];
    const neatNarrow = [[5, 1, 0], [5, 34, 0], [5, 67, 0]];
    const small = matchMedia('(max-width: 760px)');
    let tidy = false, z = 5;
    const items = W.desk.projects.map((p, i) => {
      const card = el('figure', { class: 'photo' },
        el('i', { class: 'tape', 'aria-hidden': 'true' }),
        el('img', { src: p.img, alt: p.alt, loading: 'lazy', draggable: false }),
        el('figcaption', {}, el('b', { text: p.title }), fileButton('desk', i, 'Read')));
      desk.append(card);
      let from;
      draggable(card, {
        start: () => { from = [card.offsetLeft, card.offsetTop]; card.style.zIndex = ++z; },
        move: (dx, dy) => {
          card.classList.add('held');
          card.style.left = `${clamp(from[0] + dx, -card.offsetWidth * 0.3, desk.clientWidth - card.offsetWidth * 0.7) / desk.clientWidth * 100}%`;
          card.style.top = `${clamp(from[1] + dy, -30, desk.clientHeight - card.offsetHeight * 0.6) / desk.clientHeight * 100}%`;
        },
        end: (dx, dy, moved) => { card.classList.remove('held'); if (!moved) openFile('desk', i); }
      });
      return card;
    });
    // Loose bits that are only there to be pushed around.
    [['s7', 28, 4], ['s3', 56, 76], ['s1', 90, 66]].forEach(([s, x, y]) => {
      const t = el('img', { class: 'trinket', src: `assets/stickers/${s}.webp`, alt: '', draggable: false, loading: 'lazy' });
      t.style.left = `${x}%`; t.style.top = `${y}%`;
      desk.append(t);
      let from;
      draggable(t, {
        start: () => { from = [t.offsetLeft, t.offsetTop]; t.style.zIndex = ++z; },
        move: (dx, dy) => {
          t.style.left = `${clamp(from[0] + dx, 0, desk.clientWidth - t.offsetWidth) / desk.clientWidth * 100}%`;
          t.style.top = `${clamp(from[1] + dy, 0, desk.clientHeight - t.offsetHeight) / desk.clientHeight * 100}%`;
        }
      });
    });
    function arrange() {
      const set = small.matches ? (tidy ? neatNarrow : narrow) : (tidy ? neat : wide);
      items.forEach((c, i) => {
        c.style.left = `${set[i][0]}%`; c.style.top = `${set[i][1]}%`;
        c.style.setProperty('--rot', `${set[i][2]}deg`);
      });
      desk.classList.toggle('tidy', tidy);
    }
    btn.addEventListener('click', () => {
      tidy = !tidy;
      btn.textContent = tidy ? 'Make a mess' : 'Tidy up';
      btn.setAttribute('aria-pressed', tidy);
      arrange();
    });
    small.addEventListener('change', arrange);
    arrange();
  })();

  /* ==================== CARD DECKS ==================== */
  // One deck builder serves both hands. `extras` lets a deck bring its own back-of-card stats and button.
  const dealDeck = (handId, shuffleId, list, extras = {}) => {
    const hand = $(handId);
    const painters = [];
    const cards = list.map((p, i) => {
      const stats = el('dl', { class: 'stats' });
      if (extras.stats) {
        extras.stats(p).forEach(({ label, read }) => {
          const fill = el('i'), text = el('span');
          const bar = el('dd', {}, fill, text);
          painters.push(() => {
            const { value, ratio } = read();
            bar.style.setProperty('--v', ratio);
            text.textContent = value;
            bar.setAttribute('aria-label', value === 'N/A' ? 'Not available' : `${value}, ${Math.round(ratio * 100)} percent of the portfolio`);
          });
          stats.append(el('dt', { text: label }), bar);
        });
      } else {
        for (const [k, v] of Object.entries(p.stats)) {
          const bar = el('dd', { 'aria-label': `${v} out of 100` }, el('i'), el('span', { text: v }));
          bar.style.setProperty('--v', v / 100);
          stats.append(el('dt', { text: k }), bar);
        }
      }
      const front = el('button', { type: 'button', class: 'face front', 'aria-label': `Flip ${p.title}'s card` },
        el('img', { src: p.img, alt: p.alt, loading: 'lazy' }),
        el('span', { class: 'name' }, el('b', { text: p.title }), el('small', { text: p.mood })),
        el('i', { class: 'sheen', 'aria-hidden': 'true' }));
      const flipBack = el('button', { type: 'button', class: 'pill', text: 'Flip back' });
      const back = el('div', { class: 'face back' },
        el('h3', { text: p.title }), el('p', { text: p.spark }), stats,
        el('div', { class: 'back-actions' }, extras.action ? extras.action(p, i) : fileButton('creatures', i, 'Full story'), flipBack));
      back.inert = true;
      const inner = el('div', { class: 'card-inner' }, front, back);
      const card = el('div', { class: 'card' }, inner);
      card.style.order = i;
      card.style.setProperty('--fan', i - (list.length - 1) / 2);
      extras.decorate?.(card, p);
      const flip = (on) => {
        card.classList.toggle('flipped', on);
        front.inert = on; back.inert = !on;
        (on ? flipBack : front).focus({ preventScroll: true });
      };
      front.addEventListener('click', () => flip(true));
      flipBack.addEventListener('click', () => flip(false));
      card.addEventListener('pointermove', (e) => {
        if (calm.matches || e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--rx', `${-y * 12}deg`);
        card.style.setProperty('--ry', `${x * 14}deg`);
        card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
      hand.append(card);
      return card;
    });
    $(shuffleId).addEventListener('click', () => {
      const before = cards.map((c) => +c.style.order);
      let next;
      do { next = [...before].sort(() => Math.random() - 0.5); } while (next.every((v, i) => v === before[i]));
      hand.classList.add('gather');
      setTimeout(() => {
        cards.forEach((c, i) => {
          c.style.order = next[i];
          c.style.setProperty('--fan', next[i] - (list.length - 1) / 2);
          c.classList.remove('flipped');
          c.querySelector('.front').inert = false; c.querySelector('.back').inert = true;
        });
        // Keep keyboard and reading order in step with what is on screen.
        [...cards].sort((a, b) => a.style.order - b.style.order).forEach((c) => hand.append(c));
        hand.classList.remove('gather');
      }, calm.matches ? 0 : 420);
    });
    return () => painters.forEach((paint) => paint());
  };

  /* ---- The Design Deck: its numbers come straight from BLAN.portfolio.designs, never typed in ---- */
  const tidy = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  // Every published design counted once, however many times it is listed.
  const published = () => {
    const seen = new Map();
    for (const d of BLAN.portfolio?.designs || []) {
      if (!d || typeof d !== 'object') continue;
      const category = tidy(d.category);
      const key = d.id != null && tidy(d.id) ? `id:${tidy(d.id)}` : `${category}|${tidy(d.project)}|${tidy(d.title)}|${tidy(d.img)}`;
      if (key.replace(/[|:]/g, '') && !seen.has(key)) seen.set(key, { category, project: tidy(d.project), brand: tidy(d.brand) });
    }
    return [...seen.values()];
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
    more.addEventListener('click', () => $('#posters').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }));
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
    t.style.order = i;
    deckHand.append(t);
    return { t, values };
  });
  const refreshTickets = () => tickets.forEach(({ values }) => values.forEach(({ dd, read }) => { dd.textContent = read().value; }));
  refreshTickets();
  addEventListener('blancanvas:portfolio', refreshTickets);
  // The loops are drawn the first time the tickets scroll into view.
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { deckHand.classList.add('drawn'); io.disconnect(); } }, { threshold: 0.25 }).observe(deckHand);
  $('#deckShuffle').addEventListener('click', () => {
    const before = tickets.map(({ t }) => +t.style.order);
    let next;
    do { next = [...before].sort(() => Math.random() - 0.5); } while (next.every((v, i) => v === before[i]));
    deckHand.classList.add('gather');
    setTimeout(() => {
      tickets.forEach(({ t }, i) => { t.style.order = next[i]; });
      // Keep reading and keyboard order in step with what is on screen.
      [...tickets].sort((x, y) => x.t.style.order - y.t.style.order).forEach(({ t }) => deckHand.append(t));
      deckHand.classList.remove('gather');
    }, calm.matches ? 0 : 420);
  });

  dealDeck('#cards', '#shuffleBtn', W.creatures.projects);

  /* ==================== EDITORIAL: page turning ==================== */
  (() => {
    const book = $('#book'), note = $('#bookNote'), list = W.mags.projects;
    const prev = $('#pagePrev'), next = $('#pageNext');
    const page = (i) => el('div', { class: 'spread-text' },
      el('p', { class: 'hand', text: `inside issue 0${i + 1}` }),
      el('h3', { text: list[i].title.split(': ')[1] }),
      el('p', { text: list[i].spark }),
      el('p', { text: list[i].magic }));
    let turned = 0;
    const left = el('div', { class: 'base-left' }, page(0));
    const right = el('div', { class: 'base-right' },
      el('p', { class: 'display', text: 'fin.' }), el('p', { text: 'That’s every issue. Turn back for another read.' }));
    book.append(left, right);
    const leaves = list.map((p, i) => {
      const front = el('div', { class: 'leaf-face leaf-front' }, el('img', { src: p.img, alt: p.alt, loading: 'lazy', draggable: false }));
      const back = el('div', { class: 'leaf-face leaf-back' },
        i + 1 < list.length ? page(i + 1) : el('div', { class: 'spread-text' }, el('p', { class: 'hand', text: 'the end' }), el('h3', { text: 'Close the mag' })));
      const leaf = el('div', { class: 'leaf' }, front, back);
      book.append(leaf);
      return leaf;
    });
    function render() {
      leaves.forEach((l, i) => {
        const done = i < turned;
        l.classList.toggle('turned', done);
        l.style.zIndex = done ? i + 1 : list.length - i + 1;
        l.setAttribute('aria-hidden', i !== turned);
      });
      prev.disabled = turned === 0;
      next.disabled = turned === list.length;
      if (turned < list.length) {
        const p = list[turned];
        note.replaceChildren(el('h3', { text: p.title }), el('p', { class: 'hand', text: p.mood }),
          el('p', { class: 'note-spark', text: p.spark }), fileButton('mags', turned));
      } else {
        note.replaceChildren(el('h3', { text: 'The end' }), el('p', { text: 'Turn back to reread.' }));
      }
    }
    const go = (d) => { turned = clamp(turned + d, 0, list.length); blip(700, 0.12, 'sine', 0.5); render(); };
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
    book.addEventListener('click', (e) => {
      if (swiped) { swiped = false; return; }
      const r = book.getBoundingClientRect();
      const single = matchMedia('(max-width: 760px)').matches;
      if (single) go(turned === list.length ? -list.length : 1);
      else go(e.clientX > r.left + r.width / 2 ? 1 : -1);
    });
    render();
  })();
})();
