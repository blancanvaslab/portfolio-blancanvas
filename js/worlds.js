/* Meet Blan, the orbit and the five project worlds. */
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

  /* ==================== MEET BLAN ==================== */
  (() => {
    const section = $('#blan'), fig = $('#meetFigure'), img = $('#meetImg'), blink = $('#meetBlink');
    const bubble = $('#meetBubble'), shout = $('#moodShout'), moods = $('#moods'), wardrobe = $('#wardrobe');
    let fit = 'jeans', mood = BLAN.moods[0];
    function render() {
      const standing = mood.id === 'cool';
      const name = standing ? fit : mood.img;
      img.src = `assets/mascot/${name}.webp`;
      img.alt = `Blan, mood: ${mood.label}${standing ? `, wearing ${fit === 'jeans' ? 'ripped jeans' : 'cream trousers'}` : ''}`;
      blink.hidden = !standing;
      fig.dataset.mood = mood.id;
      shout.textContent = mood.shout;
      section.style.setProperty('--mood', mood.bg);
      fig.classList.remove('hop'); void fig.offsetWidth; fig.classList.add('hop');
    }
    BLAN.moods.forEach((m, i) => {
      const input = el('input', { type: 'radio', name: 'mood', value: m.id, checked: i === 0 });
      input.addEventListener('change', () => { mood = m; render(); bubble.textContent = m.line; });
      moods.append(el('label', {}, input, el('span', { text: m.label })));
      new Image().src = `assets/mascot/${m.img}.webp`;
    });
    wardrobe.addEventListener('change', (e) => {
      fit = e.target.value;
      mood = BLAN.moods[0];
      $('input[value="cool"]', moods).checked = true;
      render();
      bubble.textContent = fit === 'cream'
        ? 'Cream trousers. I will not be sitting near any paint.'
        : 'Back in the jeans. The rips are where ideas get in.';
    });
    $$('.pin', fig).forEach((p) => p.addEventListener('click', () => { bubble.textContent = p.dataset.note; }));
  })();

  /* ==================== ORBIT ==================== */
  (() => {
    const orbit = $('#orbit'), wrap = $('#planets');
    const ids = Object.keys(W);
    const planets = ids.map((id) => {
      const w = W[id];
      const a = el('a', { class: 'planet', href: `#${id}` },
        el('img', { src: w.thumb, alt: '', loading: 'lazy', draggable: false }),
        el('span', {}, el('b', { text: w.label }), el('small', { text: w.kind })));
      a.style.setProperty('--c', w.color);
      wrap.append(a);
      return a;
    });
    let angle = 0.5, speed = 0.0022, hover = false, visible = false, raf = 0, lastX = null, dragged = 0;
    function place() {
      const rx = orbit.clientWidth * (orbit.clientWidth < 700 ? 0.33 : 0.4), ry = orbit.clientHeight * 0.3;
      planets.forEach((p, i) => {
        const a = angle + (i / planets.length) * Math.PI * 2;
        const depth = (Math.sin(a) + 1) / 2; // 0 back, 1 front
        p.style.transform = `translate(-50%, -50%) translate(${Math.cos(a) * rx}px, ${Math.sin(a) * ry}px) scale(${0.66 + depth * 0.42})`;
        p.style.zIndex = depth > 0.5 ? 4 : 1;
      });
    }
    function loop() {
      if (!visible) { raf = 0; return; }
      if (lastX === null) {
        const target = hover || calm.matches ? 0 : 0.0022;
        speed += (target - speed) * 0.04;
        angle += speed;
      }
      place();
      raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) loop();
    }).observe(orbit);
    addEventListener('resize', place);
    planets.forEach((p) => {
      p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
      p.addEventListener('pointerleave', () => { hover = false; });
      p.addEventListener('focus', () => { hover = true; });
      p.addEventListener('blur', () => { hover = false; });
      p.addEventListener('click', (e) => { if (dragged > 8) e.preventDefault(); });
      p.draggable = false;
    });
    orbit.addEventListener('pointerdown', (e) => { lastX = e.clientX; dragged = 0; speed = 0; });
    addEventListener('pointermove', (e) => {
      if (lastX === null) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX; dragged += Math.abs(dx);
      speed = dx * 0.004;
      angle -= speed * (calm.matches ? 0.5 : 1);
      speed = -speed;
    });
    const release = () => { lastX = null; speed = clamp(speed, -0.09, 0.09); };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    place();
  })();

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

  /* ==================== PACKAGING: vending machine ==================== */
  (() => {
    const shelves = $('#shelves'), keys = $('#keys'), screen = $('#screen'), tray = $('#tray');
    const list = W.snacks.projects;
    let typed = '', busy = false;
    list.forEach((p) => {
      const b = el('button', { type: 'button', class: 'slot', 'aria-label': `${p.code}: ${p.title}` },
        el('span', { class: 'slot-art' }, el('img', { src: p.img, alt: '', loading: 'lazy' })),
        el('span', { class: 'slot-code' }, el('b', { text: p.code }), el('small', { text: p.title })));
      b.dataset.code = p.code;
      b.addEventListener('click', () => vend(p.code));
      shelves.append(b);
    });
    ['A', 'B', '1', '2'].forEach((k) => {
      const b = el('button', { type: 'button', class: 'key', text: k });
      b.addEventListener('click', () => press(k));
      keys.append(b);
    });
    function press(k) {
      if (busy) return;
      if (/[AB]/.test(k)) { typed = k; screen.textContent = `${k} _`; return; }
      if (!typed) { screen.textContent = 'LETTER FIRST!'; return; }
      vend(typed + k);
    }
    function vend(code) {
      const i = list.findIndex((p) => p.code === code);
      if (busy || i < 0) return;
      busy = true; typed = '';
      const p = list[i], slot = $(`.slot[data-code="${code}"]`, shelves);
      screen.textContent = `${code} … whirr`;
      slot.classList.add('vending');
      blip(90, 0.5, 'sawtooth', 1.3);
      setTimeout(() => {
        slot.classList.remove('vending');
        $('.drop', tray)?.remove();
        const drop = el('button', { type: 'button', class: 'drop' },
          el('img', { src: p.img, alt: '' }),
          el('span', {}, el('b', { text: p.title }), el('small', { text: 'tap to read its story' })));
        drop.addEventListener('click', () => openFile('snacks', i));
        tray.append(drop);
        // On phones the tray can sit below the keypad, so bring the snack into view.
        tray.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
        screen.textContent = 'ENJOY!';
        blip(160, 0.15, 'square', 0.6);
        const r = tray.getBoundingClientRect();
        confetti(r.left + r.width / 2, r.top + 20, 40);
        busy = false;
      }, calm.matches ? 0 : 800);
    }
    $('.snacks').addEventListener('keydown', (e) => {
      const k = e.key.toUpperCase();
      if (['A', 'B', '1', '2'].includes(k)) press(k);
    });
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

  /* ==================== CHARACTERS: trading cards ==================== */
  (() => {
    const hand = $('#cards'), list = W.creatures.projects;
    const cards = list.map((p, i) => {
      const stats = el('dl', { class: 'stats' });
      for (const [k, v] of Object.entries(p.stats)) {
        const bar = el('dd', { 'aria-label': `${v} out of 100` }, el('i'), el('span', { text: v }));
        bar.style.setProperty('--v', v / 100);
        stats.append(el('dt', { text: k }), bar);
      }
      const front = el('button', { type: 'button', class: 'face front', 'aria-label': `Flip ${p.title}'s card` },
        el('img', { src: p.img, alt: p.alt, loading: 'lazy' }),
        el('span', { class: 'name' }, el('b', { text: p.title }), el('small', { text: p.mood })),
        el('i', { class: 'sheen', 'aria-hidden': 'true' }));
      const flipBack = el('button', { type: 'button', class: 'pill', text: 'Flip back' });
      const back = el('div', { class: 'face back' },
        el('h3', { text: p.title }), el('p', { text: p.spark }), stats,
        el('div', { class: 'back-actions' }, fileButton('creatures', i, 'Full story'), flipBack));
      back.inert = true;
      const inner = el('div', { class: 'card-inner' }, front, back);
      const card = el('div', { class: 'card' }, inner);
      card.style.order = i;
      card.style.setProperty('--fan', i - (list.length - 1) / 2);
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
    $('#shuffleBtn').addEventListener('click', () => {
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
  })();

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
