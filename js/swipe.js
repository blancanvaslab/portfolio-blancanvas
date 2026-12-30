/* A FEW FEED FAVES (the "A Few Feed Faves" section): a contact sheet.
   - All posts of the feed projects stand side by side in one pale wall (small pictures of js/feed-covers.js, made by tools/feed-covers.mjs). Four of them, the
     covers of the showcase feeds (js/projects-data.js, "showcase"), are circled with a marker and come up large, in their own colours.
   - The first time it is seen the wall runs past like a feed under a thumb and stops, the headline takes its place, and the marker goes to work.
   - Every load of the page deals the wall anew: another pattern for the large covers, each of them in another place than before, other posts around them.
   - Later the marker goes round one of the favourites again, in turns. A pale post shows its colours under the pointer; a click or tap circles it too, a second
     one takes that back.
   - With reduced motion everything is in its place from the start. Without the small pictures (a new project) the wall simply has fewer different posts. */
(() => {
  const B = window.Blancanvas;
  const section = document.getElementById('posters'), stage = document.getElementById('ffStage');
  if (!B || !section || !stage || !window.BLAN) return;
  const { el, calm, clamp } = B;
  const W = BLAN.worlds.posters;
  const ring = W.ring.length ? W.ring : W.projects.map((_, i) => i);
  const picks = [...new Set(ring)].map((i) => W.projects[i]).filter(Boolean).slice(0, 4);
  if (!picks.length) return;
  const PHONE = '(max-width: 600px), (pointer: coarse) and (max-height: 500px)';
  const upright = matchMedia('(max-width: 700px), (max-aspect-ratio: 1/1)');
  const words = stage.querySelector('.ff-words'), title = stage.querySelector('.ff-title'), twice = stage.querySelector('.ff-twice');

  /* ---------- the plan ----------
     Lying: the wall is as high as the section and counts its columns from the right edge; the words stand to the left of the favourites. Upright: the words,
     the wall with `cols` columns, and the way on below it. faves: the patterns, of which every load shows another one;
     each has the column and row of the upper left post under a cover (a cover is two by two posts large), from top to bottom, the order they are circled in.
     All plans have the same number of patterns. */
  const PLANS = {
    wide: { high: 900, cell: 150, top: 88, rows: 4, clear: 5, of: 10, faves: [
      [[5, 0], [7, 0], [6, 2], [8, 2]], [[6, 0], [8, 0], [5, 2], [7, 2]], [[5, 0], [8, 0], [5, 2], [7, 2]],
      [[5, 0], [8, 0], [6, 2], [8, 2]], [[5, 0], [7, 0], [5, 2], [8, 2]], [[6, 0], [8, 0], [5, 2], [8, 2]]], words: [48, 548], letters: 124 },
    slim: { cols: 4, rows: 6, faves: [
      [[0, 0], [2, 1], [0, 3], [2, 4]], [[2, 0], [0, 1], [2, 3], [0, 4]], [[0, 0], [2, 1], [2, 3], [0, 4]],
      [[2, 0], [0, 1], [0, 3], [2, 4]], [[0, 0], [2, 2], [0, 3], [2, 4]], [[2, 0], [0, 2], [2, 3], [0, 4]]], top: 86, letters: .2 },
    tab: { cols: 6, rows: 5, faves: [
      [[3, 0], [0, 1], [4, 2], [1, 3]], [[0, 0], [3, 1], [1, 2], [4, 3]], [[1, 0], [4, 0], [0, 2], [3, 3]],
      [[0, 0], [4, 1], [2, 2], [0, 3]], [[2, 0], [0, 1], [4, 2], [1, 3]], [[1, 0], [4, 1], [0, 2], [3, 3]]], top: 100, letters: .15 },
  };
  const FROM = [[-1, 1], [1, -1], [-1, -1], [1, 1]];       // which of the four posts under a cover is the one that gets circled

  /* ---------- the deal: another one on every load, and never the last one again ---------- */
  const LAST = 'blan-feed-wall';
  let last = {};
  try { last = JSON.parse(sessionStorage.getItem(LAST)) || {}; } catch { /* no storage: any deal will do */ }
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const pattern = any(PLANS.wide.faves.map((_, k) => k).filter((k) => k !== last.pattern));
  const orders = (list) => (list.length < 2 ? [list] : list.flatMap((one, k) => orders(list.filter((_, n) => n !== k)).map((rest) => [one, ...rest])));
  const dealt = orders(picks), moved = dealt.filter((o) => o.every((p, k) => p.id !== last.order?.[k]));
  picks.splice(0, picks.length, ...any(moved.length ? moved : dealt));
  const shift = Math.floor(Math.random() * 997);           // where the row of pale posts begins
  try { sessionStorage.setItem(LAST, JSON.stringify({ pattern, order: picks.map((p) => p.id) })); } catch { /* as above */ }

  /* ---------- the posts ---------- */
  const live = new Set(BLAN.catalog.projects.flatMap((p) => (p.files || []).map((f) => f.asset)));
  const sheets = Object.values(window.BLAN_FEED_SHEETS || {}).map((s) => ({ ...s, all: s.posts.map(([post], n) => ({ post, n, of: s.posts.length, file: new URL(s.file, document.baseURI).href })).filter((p) => live.has(p.post)) })).filter((s) => s.all.length);
  // one post of every project in turn, so neighbours are of different brands
  const posts = [];
  for (let n = 0; sheets.some((s) => s.all[n]); n++) sheets.forEach((s) => { if (s.all[n]) posts.push(s.all[n]); });
  const covers = new Set(picks.flatMap((p) => [p.card, encodeURI(p.card)]));
  const rest4 = posts.filter((p) => !covers.has(p.post));  // the favourites stand in the wall only once
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let step = 7; while (rest4.length && gcd(step, rest4.length) > 1) step++;      // goes through all of them before one comes back
  const picture = (p) => {
    const small = window.BLAN_FEED_COVERS?.[encodeURI(p.card)] || window.BLAN_FEED_COVERS?.[p.card];
    const img = el('img', { class: 'ff-img', alt: `${p.title}, ${p.sector || 'Feed Design'}`, width: 1080, height: 1350, decoding: 'async', draggable: false });
    img.dataset.src = p.card;
    return el('picture', {}, small || BLAN.copies(p.card) ? el('source', { media: PHONE, sizes: '(max-width: 600px) 50vw, 220px', 'data-set': small?.srcset || BLAN.copies(p.card) }) : '', img);
  };
  const faves = picks.map((p, i) => ({ i, box: el('figure', { class: 'ff-fave' }, picture(p)), loop: null }));
  const roll = el('div', { class: 'ff-roll', 'aria-hidden': 'true' }), wall = el('div', { class: 'ff-wall' }, roll, ...faves.map((f) => f.box));
  stage.prepend(wall);

  /* ---------- the marker ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  let ids = 0;
  // a loose line around a box of w by h, drawn as a ribbon that gets thicker and thinner; a mask along its middle lets it appear like ink
  function marker(w, h, { out, turns = 2, thick, seed = 0, square = 3.6, start = -2.2 }) {
    const a = w / 2 + out, b = h / 2 + out, fine = 180, N = Math.round(fine * (turns + .14)), mid = [];
    const wave = (t, k) => Math.sin(t * 1.3 + seed * 2.1 + k) * .5 + Math.sin(t * 2.7 + seed * 1.3 + k * 2) * .3;
    for (let n = 0; n < N; n++) {
      const t = start + (n / fine) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), lap = n / (N - 1);
      const grow = 1 + (lap - .5) * .045 * (seed % 2 ? 1 : -1), loose = out * (out < 0 ? -.3 : square > 6 ? .26 : .5);
      mid.push([Math.sign(c) * Math.abs(c) ** (2 / square) * a * grow + wave(t, 0) * loose, Math.sign(s) * Math.abs(s) ** (2 / square) * b * grow + wave(t, 4) * loose]);
    }
    const left = [], right = [];
    mid.forEach(([x, y], n) => {
      const p = mid[Math.max(0, n - 1)], q = mid[Math.min(N - 1, n + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
      const end = Math.min(1, Math.sqrt(n / 14), (N - 1 - n) / 26), k = thick / 2 * end * (1 + wave(n / 25, 7) * .42);      // both ends run out softly
      left.push([x + nx * k, y + ny * k]); right.unshift([x - nx * k, y - ny * k]);
    });
    const path = (list) => 'M' + list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
    const svg = document.createElementNS(NS, 'svg'), id = `ff-ink-${++ids}`, far = Math.abs(out) * 3 + thick;
    svg.setAttribute('class', 'ff-loop'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); svg.style.cssText = 'inset:0;width:100%;height:100%';
    svg.innerHTML = `<mask id="${id}" maskUnits="userSpaceOnUse" x="${-w / 2 - far}" y="${-h / 2 - far}" width="${w + far * 2}" height="${h + far * 2}"><path pathLength="1" stroke-width="${thick * 1.9}" d="${path(mid)}"/></mask><path mask="url(#${id})" d="${path([...left, ...right])}Z"/>`;
    svg.ink = svg.querySelector('mask path');
    return svg;
  }
  const draw = (svg, time) => { if (!svg || calm.matches) return; svg.ink.getAnimations().forEach((a) => a.cancel()); svg.ink.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: time, easing: 'cubic-bezier(.45, .05, .35, 1)', fill: 'backwards' }); };
  const hide = (svg) => { svg.ink.style.strokeDashoffset = 1; }, show = (svg) => { svg.ink.style.strokeDashoffset = 0; };

  /* ---------- the sizes ---------- */
  let state = calm.matches ? 'done' : 'before', opened = calm.matches, inked = calm.matches, rolling = false, cell = [0, 0], reach = 0, nearby = false, ringed = null;
  const mine = new Set();                                  // the posts the visitor circled, by their number
  const art = (node, p) => { node.style.setProperty('--art', nearby ? `url("${p.file}")` : 'none'); node.style.setProperty('--spot', p.of > 1 ? `${p.n / (p.of - 1) * 100}%` : '0'); node.style.setProperty('--many', `${p.of * 100}%`); };
  function layout() {
    const wide = stage.clientWidth;
    if (!wide) return;                                     // a portfolio page is open: this section is not on the screen
    const lying = !upright.matches, plan = lying ? PLANS.wide : wide > 600 ? PLANS.tab : PLANS.slim, across = wide / 1440;
    const u = lying ? Math.max(.6, clamp(innerHeight / plan.high, across * .74, across)) : clamp(wide / 390, 1, 1.5);
    stage.style.setProperty('--u', `${u}px`);
    const cw = lying ? plan.cell * u : wide / plan.cols, ch = cw * 1.25, pad = cw * .155;
    // the words
    const room = lying ? wide - plan.clear * cw - plan.words[0] * across - 34 * u : wide - (wide > 600 ? 80 : 44);
    let px = lying ? plan.letters * u : wide * plan.letters;
    words.style.width = `${room}px`; words.style.left = `${lying ? plan.words[0] * across : wide > 600 ? 40 : 22}px`;
    for (let k = 0; k < 24; k++) { title.style.fontSize = `${px}px`; if (title.scrollWidth <= room + 1 && title.offsetHeight <= (lying ? 400 * u : 9999)) break; px *= .95; }
    let first, cols, rows, high;
    if (lying) {
      first = plan.top * u; high = Math.max(plan.high * u, first + plan.rows * ch + 62);
      words.style.top = `${first + Math.max(0, (plan.rows * ch - words.offsetHeight) * .15)}px`;
      cols = Math.ceil(wide / cw); rows = [-Math.ceil(first / ch), Math.ceil((high - first) / ch)];
    } else {
      // the headline above the wall, the rest below it
      words.style.top = `${plan.top}px`;
      const body = title.nextElementSibling; body.style.marginTop = '';
      first = plan.top + title.offsetHeight + 30 * u; cols = plan.cols; rows = [0, plan.rows];
      body.style.marginTop = `${plan.rows * ch + 52 * u}px`;
      high = plan.top + words.offsetHeight + 70;
    }
    if (lying) title.nextElementSibling.style.marginTop = '';
    stage.style.height = `${high}px`;
    wall.style.clipPath = lying ? '' : `inset(${first - 16 * u}px 0 0)`;             // upright the feed runs under the headline, not over it
    const left = wide - cols * cw;                         // the wall ends flush with the right edge
    // the wall
    cell = [cw, ch]; reach = (rows[1] - rows[0]) * ch;
    const cells = []; let n = 0;
    const under = new Map(), below = new Map();             // the post that gets circled, and all four posts a large cover stands on
    faves.forEach((f) => {
      const [c, r] = plan.faves[pattern][f.i], col = lying ? cols - plan.of + c : c, [sx, sy] = FROM[(f.i + pattern) % 4];
      f.at = [left + col * cw, first + r * ch]; f.w = cw * 2 - pad * 2; f.h = f.w * 1.25;
      under.set(`${col + (sx > 0 ? 1 : 0)},${r + (sy > 0 ? 1 : 0)}`, picks[f.i]);
      for (const x of [0, 1]) for (const y of [0, 1]) below.set(`${col + x},${r + y}`, f);
      f.box.style.width = `${f.w}px`; f.box.style.height = `${f.h}px`; f.box.style.left = `${f.at[0] + pad}px`; f.box.style.top = `${f.at[1] + ch - f.h / 2}px`;
      f.box.style.setProperty('--mat', `${pad - Math.max(1.5, cw * .018)}px`); f.box.style.setProperty('--dx', `${sx * cw / 2}px`); f.box.style.setProperty('--dy', `${sy * ch / 2}px`); f.box.style.setProperty('--lean', f.i % 2 ? '1.1deg' : '-1.1deg');
      f.loop?.remove(); f.loop = marker(f.w, f.h, { out: pad * .98, thick: Math.max(3.4, cw * .036), seed: (f.i + pattern) % 4 + 1, square: 6.4 }); f.box.append(f.loop);
      if (state !== 'done' && !f.on) hide(f.loop);
      f.box.classList.toggle('is-small', state !== 'done' && !f.on);
    });
    for (let r = rows[0]; r < rows[1]; r++) for (let c = 0; c < cols; c++) {
      const cover = under.get(`${c},${r}`), p = (cover && posts.find((o) => o.post === cover.card || o.post === encodeURI(cover.card))) || rest4[(n * step + shift) % rest4.length];
      n++;
      if (!p) continue;
      const node = el('div', { class: 'ff-post' });
      node.style.cssText = `left:${left + c * cw}px;top:${first + r * ch}px;width:${cw + .5}px;height:${ch + .5}px;--gap:${Math.max(1.5, cw * .018)}px;--late:${((c * .045) + (r - rows[0]) * .05).toFixed(2)}s`;
      node.dataset.n = `${c},${r}`; node.p = p; art(node, p);
      node.below = below.get(node.dataset.n);
      if (node.below && (node.below.on || state === 'done')) node.classList.add('is-under');
      node.clear = lying && c < cols - plan.clear;       // here the words will stand
      if (node.clear && opened) node.classList.add('is-gone');
      if (mine.has(node.dataset.n)) circle(node);
      cells.push(node);
    }
    roll.replaceChildren(...cells);
    ringed?.remove(); ringed = marker(twice.offsetWidth, twice.offsetHeight * .92, { out: px * .17, thick: Math.max(3.4, px * .05), seed: 6, square: 3.3, start: -2.7 });
    twice.append(ringed); if (!inked) hide(ringed);
    stage.classList.toggle('is-before', state === 'before');
  }
  function circle(node) { node.classList.add('is-mine'); node.append(marker(cell[0], cell[1], { out: cell[0] * -.045, thick: Math.max(2.6, cell[0] * .03), square: 6.4, seed: node.dataset.n.length + parseInt(node.dataset.n, 10), turns: 1.1 })); return node.querySelector('.ff-loop'); }

  /* ---------- the motion ---------- */
  let seen = false, turn = 0, next = 0, over = false;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  async function play() {
    state = 'running'; rolling = true;
    // the feed runs past and stops
    const more = [1, 2].flatMap((k) => [...roll.children].map((c) => { const copy = c.cloneNode(false); copy.style.top = `${parseFloat(c.style.top) - reach * k}px`; return copy; }));
    roll.append(...more);
    const run = roll.animate([{ transform: `translateY(${reach * 2}px)` }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.12, .55, .12, 1)' });
    await wait(820);
    opened = true;
    [...roll.children].forEach((c, i) => { if ((more.includes(c) ? roll.children[i % (roll.children.length / 3)] : c).clear) c.classList.add('is-gone'); });
    await wait(330); stage.classList.remove('is-before');
    await run.finished.catch(() => {}); more.forEach((c) => c.remove());
    rolling = false; layoutLater();
    inked = true; show(ringed); draw(ringed, 800); await wait(560);
    for (const f of faves) {
      await inSight(f.box);                                // on a phone the wall is higher than the screen
      show(f.loop); draw(f.loop, 520);
      await Promise.all([wait(430), Promise.race([f.box.querySelector('img').decode().catch(() => {}), wait(2500)])]);   // it comes up with its picture, never empty
      f.on = true; f.box.classList.remove('is-small'); [...roll.children].forEach((c) => { if (c.below === f) c.classList.add('is-under'); }); await wait(230);
    }
    await wait(500); state = 'done'; rest();
  }
  const inSight = (node) => new Promise((done) => new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); done(); } }, { threshold: .45 }).observe(node));
  let late = false;
  const layoutLater = () => { if (late) { late = false; layout(); } };
  function again(f) { f.box.classList.remove('is-nudged'); void f.box.offsetWidth; f.box.classList.add('is-nudged'); draw(f.loop, 900); }
  const rest = () => { clearInterval(turn); if (calm.matches) return; turn = setInterval(() => { if (!seen || over || document.hidden) return; const k = next++ % (faves.length + 1); if (faves[k]) again(faves[k]); else draw(ringed, 900); }, 2800); };
  faves.forEach((f) => f.box.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || state !== 'done') return; over = true; again(f); }));
  faves.forEach((f) => f.box.addEventListener('pointerleave', () => { over = false; }));
  wall.addEventListener('click', (e) => {
    if (!opened || rolling) return;
    const f = faves.find((o) => o.box.contains(e.target)), node = e.target.closest('.ff-post');
    if (f) return f.on || state === 'done' ? again(f) : undefined;
    if (!node) return;
    if (mine.delete(node.dataset.n)) { node.classList.remove('is-mine'); node.replaceChildren(); } else { mine.add(node.dataset.n); draw(circle(node), 480); }
  });

  /* ---------- start ---------- */
  layout();
  let sized = '';
  const fit = () => { const n = `${stage.clientWidth}/${upright.matches ? 0 : innerHeight}`; if (n === sized) return; sized = n; if (rolling) late = true; else layout(); };   // upright, the height does not matter (a phone's address bar comes and goes)
  new ResizeObserver(fit).observe(stage);
  addEventListener('resize', fit);
  calm.addEventListener?.('change', () => { if (calm.matches) { state = 'done'; opened = inked = true; clearInterval(turn); layout(); } else rest(); });
  const again2 = () => { if (rolling) late = true; else layout(); };
  document.fonts?.ready.then(again2);
  new MutationObserver(again2).observe(title, { characterData: true, subtree: true });         // the language switch rewrites these texts

  // the pictures are fetched well before the section is reached, so none of them comes in empty
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect(); nearby = true;
    [...roll.children].forEach((c) => art(c, c.p));
    stage.querySelectorAll('source[data-set]').forEach((o) => { o.srcset = o.dataset.set; });
    stage.querySelectorAll('img[data-src]').forEach((o) => { o.src = o.dataset.src; });
  }, { rootMargin: '250% 0px' }).observe(stage);
  new IntersectionObserver((es) => {
    const e = es[es.length - 1];
    seen = e.isIntersecting;
    if (seen && state === 'before' && e.intersectionRect.height > innerHeight * .35) play();
  }, { threshold: [0, .1, .2, .3, .4, .5] }).observe(stage);
})();
