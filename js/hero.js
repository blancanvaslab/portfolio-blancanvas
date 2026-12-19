/* Scene 1: an artboard with an entrance. A greeting you can play with, Blan, and a door left ajar. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, el, calm, pick, clamp, blip } = B;

  const hero = $('#canvas'), door = $('#heroDoor'), go = $('#heroGo');
  const bubble = $('#heroBubble'), blan = $('#heroBlan'), base = $('.m-base', blan), blink = $('.m-blink', blan);

  /* ---------- headline letters: they hop on hover, drag them and they spring home ---------- */
  const INKS = ['#2845f0', '#ff4b2b', '#15131a', '#17a862'];
  let n = 0;
  // one word -> one span per letter. It can be run again with another text (the language switch): the old letters, with their listeners, are dropped with it
  const letters = (word, text) => {
    word.textContent = '';
    [...text].forEach((c, i) => {
      const s = el('span', { class: 'ch', text: c });
      const note = 220 + n++ * 28;
      s.style.setProperty('--i', i);
      word.append(s);
      let start = null;
      const recolour = () => s.style.setProperty('--ink-ch', pick(INKS.filter((k) => k !== s.style.getPropertyValue('--ink-ch'))));
      s.addEventListener('pointerdown', (e) => {
        start = [e.clientX, e.clientY];
        s.setPointerCapture(e.pointerId);
        s.classList.add('held');
        recolour();
        blip(note);
      });
      s.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start[0], dy = e.clientY - start[1];
        s.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 8}deg)`;
      });
      const drop = () => { if (!start) return; start = null; s.classList.remove('held'); s.style.transform = ''; };
      s.addEventListener('pointerup', drop);
      s.addEventListener('pointercancel', drop);
    });
  };
  const words = $$('[data-letters]', hero).map((word) => { const en = word.textContent; letters(word, en); return [word, en]; });
  const relabel = () => { n = 0; words.forEach(([word, en]) => letters(word, window.Blancanvas.lang ? window.Blancanvas.lang.t(en) : en)); };
  addEventListener('blancanvas:lang', relabel);
  if (window.Blancanvas.lang && window.Blancanvas.lang.get() === 'id') relabel();

  /* ---------- Blan: one voice, a few poses ---------- */
  // Poses with smaller copies pick one by srcset, the rest are small already and come straight from the CDN.
  const CDN = 'https://img.adhityaalba.com/blancanvas/assets-mascot-';
  const POSES = {
    jeans: { srcset: `assets/hero/blan-380.webp 380w, assets/hero/blan-560.webp 560w, assets/hero/blan-680.webp 680w, ${CDN}jeans.webp 941w`, sizes: base.sizes },
    invite: { srcset: `assets/hero/invite-418.webp 418w, assets/hero/invite-616.webp 616w, assets/hero/invite-747.webp 747w, ${CDN}invite.webp 1034w`,
      sizes: '(max-width: 480px) calc((100vw - 224px) * 1.1), (max-width: 1100px) 220px, min(19.5vw, 500px)' }
  };
  const poseImage = (img, name) => {
    const set = POSES[name];
    if (set) { img.sizes = set.sizes; img.srcset = set.srcset; } else { img.removeAttribute('srcset'); img.removeAttribute('sizes'); }
    img.src = `${CDN}${name}.webp`;
    return img;
  };
  // Warm the other poses once the page is idle, so they never compete with the first screen.
  const warm = () => ['wave', 'wave-b', 'invite'].forEach((name) => poseImage(new Image(), name));
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);
  const pose = (name) => {
    if ((blan.dataset.pose || 'jeans') === name) return;
    poseImage(base, name);
    blan.dataset.pose = name;
    blink.hidden = name !== 'jeans';
  };
  const HELLO = bubble.textContent.trim();
  let waving, hushing, opening = false;
  // Say something; with `ms`, drift back to the greeting afterwards.
  const speak = (text, ms) => {
    clearTimeout(hushing);
    if (ms) hushing = setTimeout(() => speak(HELLO), ms);
    if (bubble.textContent === text) return;
    bubble.textContent = text;
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  };

  const LINES = ['Hi! I’m Blan. I live here.', 'Make yourself at home.', 'The good stuff is through that door.', 'You poked me. I respect that.'];
  let line = 0;
  blan.addEventListener('click', () => {
    if (opening) return;
    clearTimeout(waving);
    let f = 0;
    speak(LINES[line++ % LINES.length], 4200);
    blip(360 + (line % 4) * 80, 0.1);
    const frame = () => {
      pose(f % 2 ? 'wave-b' : 'wave');
      if (++f < 8 && !calm.matches) waving = setTimeout(frame, 210);
      else waving = setTimeout(() => pose('jeans'), 1400);
    };
    frame();
  });

  /* ---------- the way in ---------- */
  // Reach for the door or the button and Blan holds out a hand.
  [door, go].forEach((way) => {
    const eager = () => { if (opening) return; clearTimeout(waving); pose('invite'); speak('Ooh, yes. Come in!'); };
    const back = () => { if (opening) return; pose('jeans'); speak(HELLO); };
    way.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') eager(); });
    way.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') back(); });
    way.addEventListener('focus', () => { if (way.matches(':focus-visible')) eager(); });
    way.addEventListener('blur', back);
  });

  let leaving, resting;
  const close = () => {
    clearTimeout(leaving); clearTimeout(resting);
    if (!opening) return;
    opening = false;
    hero.classList.remove('opening');
    pose('jeans');
    speak(HELLO);
  };
  // Open the door first, then walk through to the work.
  function enter(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm.matches) return; // plain link behaviour
    e.preventDefault();
    if (opening) return;
    opening = true;
    clearTimeout(waving);
    hero.classList.add('opening');
    pose('invite');
    speak('Follow me!');
    blip(520, 0.14);
    leaving = setTimeout(() => {
      $('#designdeck').scrollIntoView({ behavior: 'smooth' });
      resting = setTimeout(close, 2200);
    }, 620);
  }
  door.addEventListener('click', enter);
  go.addEventListener('click', enter);
  // Once the entrance is out of sight, the door goes back to ajar.
  new IntersectionObserver(([entry]) => { if (entry.intersectionRatio < 0.05) close(); }, { threshold: 0.05 }).observe(hero);

  /* ---------- the selected layer: pull a corner to stretch it, let go and it snaps back ---------- */
  const layer = $('#heroPick'), size = $('#pickSize');
  const measure = (sx = 1, sy = 1) => {
    size.textContent = `${Math.round(layer.offsetWidth * sx)} × ${Math.round(layer.offsetHeight * sy)}`;
  };
  new ResizeObserver(() => measure()).observe(layer);
  $$('.grip', layer).forEach((grip) => {
    let from = null;
    grip.addEventListener('pointerdown', (e) => {
      const r = layer.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      from = { cx, cy, dx: Math.max(20, Math.abs(e.clientX - cx)), dy: Math.max(20, Math.abs(e.clientY - cy)) };
      grip.setPointerCapture(e.pointerId);
      layer.classList.add('stretching');
      e.preventDefault();
      blip(300);
    });
    grip.addEventListener('pointermove', (e) => {
      if (!from) return;
      const sx = clamp(Math.abs(e.clientX - from.cx) / from.dx, 0.6, 1.3);
      const sy = clamp(Math.abs(e.clientY - from.cy) / from.dy, 0.55, 1.7);
      layer.style.setProperty('--sx', sx.toFixed(3));
      layer.style.setProperty('--sy', sy.toFixed(3));
      measure(sx, sy);
      if (!opening) speak('Hey! Mind the proportions!');
    });
    const release = () => {
      if (!from) return;
      from = null;
      layer.classList.remove('stretching');
      layer.style.removeProperty('--sx');
      layer.style.removeProperty('--sy');
      measure();
      if (!opening) speak('Phew. Back to perfect.', 2600);
      blip(520);
    };
    grip.addEventListener('pointerup', release);
    grip.addEventListener('pointercancel', release);
  });

  /* ---------- the swatch card remixes the greeting and the door ---------- */
  const MOODS = [
    { name: 'Blancanvas Blue', pick: '#2845f0', bang: '#ff4b2b', door: '#ff4b2b', edge: '#c92f14' },
    { name: 'Door Tomato', pick: '#e8381a', bang: '#2845f0', door: '#2845f0', edge: '#1a2fae' },
    { name: 'Fresh Leaf', pick: '#0e8a52', bang: '#ff4b2b', door: '#ffc414', edge: '#d39b00' },
    { name: 'Grape Pop', pick: '#6b2fe0', bang: '#f59e00', door: '#17a862', edge: '#0d7a46' }
  ];
  let mood = 0;
  $('#heroSwatch').addEventListener('click', () => {
    const m = MOODS[++mood % MOODS.length];
    for (const [key, value] of [['--pick', m.pick], ['--bang', m.bang], ['--door', m.door], ['--door-edge', m.edge]]) hero.style.setProperty(key, value);
    $('#swatchName').textContent = m.name;
    $('#swatchHex').textContent = m.pick.toUpperCase();
    $$('.ch', hero).forEach((s) => s.style.removeProperty('--ink-ch'));
    if (!opening) speak(`${m.name}? Good taste.`, 2600);
    blip(440 + (mood % 4) * 90, 0.12);
  });

  /* ---------- the sticky note: Blan's own notes, one for each part of the site (the first one is in index.html) ---------- */
  const NOTES = [
    ['The canvas was blank for about five minutes.', 'Blan, allegedly', 'Then I found the colour swatches.'],
    ['I shuffled the deck. Now I want to open everything.', 'Blan, easily distracted', 'Go on. Pick a ticket.'],
    ['I said one more scroll. That was three grids ago.', 'Blan, still scrolling', 'Pick a grid. You’re already here.'],
    ['This one’s a page-turner. Literally.', 'Blan, in story mode', 'Go ahead. Flip a page.']
  ];
  let note = 0;
  $('#heroNote').addEventListener('click', (e) => {
    const [text, by, reply] = NOTES[++note % NOTES.length];
    $('#noteText').textContent = text;
    $('#noteBy').textContent = by;
    const card = e.currentTarget;
    card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip');
    if (!opening) speak(reply, 2600);
    blip(260 + (note % 4) * 60, 0.1);
  });

  /* ---------- rulers ---------- */
  const [across, down] = [$('.ruler-x', hero), $('.ruler-y', hero)];
  const number = (ruler, length, side) => {
    ruler.querySelectorAll('b').forEach((b) => b.remove());
    for (let v = 0; v < length; v += 100) {
      const b = el('b', { text: String(v) });
      b.style[side] = `${v}px`;
      ruler.append(b);
    }
  };
  new ResizeObserver(() => {
    number(across, across.clientWidth, 'left');
    number(down, down.clientHeight, 'top');
  }).observe(hero);

  if (!matchMedia('(pointer: fine)').matches || window.BLAN.compact.matches) return;
  /* ---------- the rulers follow the pointer; the view behind the door drifts and Blan leans ---------- */
  const view = $('.door-view', hero);
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.classList.add('tracking');
    across.style.setProperty('--mx', `${e.clientX - r.left}px`);
    down.style.setProperty('--my', `${e.clientY - r.top - down.offsetTop}px`);
    if (calm.matches) return;
    const k = e.clientX / innerWidth - 0.5, j = e.clientY / innerHeight - 0.5;
    blan.style.setProperty('--lean', `${(k * 2.4).toFixed(2)}deg`);
    blan.style.setProperty('--shift', `${(k * 12).toFixed(1)}px`);
    view.style.setProperty('--vx', `${(k * -14).toFixed(1)}px`);
    view.style.setProperty('--vy', `${(j * -10).toFixed(1)}px`);
  });
  hero.addEventListener('pointerleave', () => hero.classList.remove('tracking'));

  /* ---------- out of sight, nothing runs: the endless loops pause with the hero or the tab ---------- */
  let inView = true;
  const rest = () => hero.classList.toggle('idle', !inView || document.hidden);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; rest(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', rest);
})();
