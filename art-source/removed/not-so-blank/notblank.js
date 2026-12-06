/* NOT SO BLANK ANYMORE.: the page around the laptop.
   This file is small and always loaded. The 3D scene (js/notblank-engine.mjs, with its pictures) is fetched only when the visitor gets
   close to the section, once, and kept for every replay. It pauses whenever the section is off screen or the tab is hidden.
   If the scene cannot start (no WebGL), or the visitor prefers reduced motion, the laptop stays a picture: the empty artboard first,
   the real homepage after the button, and nothing moves.
   One timeline of 15 seconds. It starts by itself when the laptop comes into view and holds at 5 s (the button stays visible and works the whole
   time); the button resumes the same timeline to 15 s; "One More Time?" plays all 15 s again without the pause.
   States on the section (data-state): intro (0-5 s, held at 5 s) -> playing (after the click) -> reveal (13.2 s: the ending words) -> end
   (15 s: the replay button is back and the ending holds). */
(() => {
  const B = window.Blancanvas;
  const section = document.getElementById('notblank');
  if (!B || !section) return;
  const stage = document.getElementById('nbStage'), canvas = document.getElementById('nbCanvas');
  const cta = document.getElementById('nbCta'), ctaText = document.getElementById('nbCtaText'), act = section.querySelector('.nb-act');
  const laptopImg = section.querySelector('.nb-laptop');
  const wordsA = section.querySelector('.nb-words-a'), wordsB = section.querySelector('.nb-words-b');
  const ASSETS = { json: 'assets/notblank/layers.json', layers: 'assets/notblank/layers.webp', blank: 'assets/notblank/blank.webp', home: 'assets/notblank/home.webp', env: 'assets/notblank/env.webp' };
  const log = [];
  let engine = null, loading = null, failed = false, keyboard = false;
  B.notblank = { log, get engine() { return engine; } };

  const setState = (s) => {
    section.dataset.state = s;
    const ending = s === 'reveal' || s === 'end';
    wordsA.setAttribute('aria-hidden', ending ? 'true' : 'false');
    wordsB.setAttribute('aria-hidden', ending ? 'false' : 'true');
    // the button is out of reach while the story plays
    const away = s === 'playing' || s === 'reveal';
    act.inert = away;
    if (!away && keyboard && s === 'end') cta.focus({ preventScroll: true });
  };
  const label = (text) => { ctaText.textContent = text; };

  /* ---------- the picture version: renders of the same scene (tools/notblank), swapped by the button ---------- */
  const POSTER = { open: 'assets/notblank/poster-5.webp', home: 'assets/notblank/poster-15.webp' };
  const showStatic = (final) => { laptopImg.src = final ? POSTER.home : POSTER.open; };
  // no 3D: the button swaps the artboard for the finished page, and back
  const playStatic = () => {
    const ending = section.dataset.state === 'end';
    if (ending) { showStatic(false); setState('intro'); label('One More Time?'); return; }
    showStatic(true); setState('end'); label('One More Time?'); log.push(['static-end', performance.now()]);
  };
  if (B.calm.matches) showStatic(false);

  /* ---------- the 3D scene ---------- */
  function onEvent(e) {
    log.push([e.name, performance.now()]);
    if (e.name === 'resume') setState('playing');                       // the visitor pressed the button: the held frame carries on
    else if (e.name === 'reveal') setState('reveal');
    else if (e.name === 'done') { label('One More Time?'); setState('end'); }
    else if (e.name === 'failed') { failed = true; engine = null; section.dataset['3d'] = 'off'; showStatic(false); setState('intro'); }
  }
  function load() {
    if (loading || failed) return loading;
    loading = import(new URL('js/notblank-engine.mjs', document.baseURI).href)
      .then((mod) => mod.create({ canvas, assets: ASSETS, onEvent }))
      .then((eng) => { engine = eng; engine.setVisible(ratio); section.dataset['3d'] = 'on'; return eng; })
        .catch((err) => { failed = true; section.dataset['3d'] = 'off'; showStatic(false); console.warn('Not So Blank Anymore.: the laptop stays a picture.', err); });
    return loading;
  }

  let ratio = 0;
  if (!B.calm.matches) {
    // fetch the scene a little before it is needed; run it only while it is on screen
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) load(); }), { rootMargin: '90% 0px 90% 0px' }).observe(section);
    new IntersectionObserver((es) => es.forEach((e) => { ratio = e.isIntersecting ? e.intersectionRatio : 0; engine?.setVisible(ratio); }), { threshold: [0, 0.02, 0.15, 0.3, 0.5] }).observe(stage);
    addEventListener('pagehide', () => engine?.destroy());
  }

  const start = async () => {
    if (B.calm.matches || failed) return playStatic();
    const eng = engine || (await load());
    if (!eng) return playStatic();
    eng.play();
    // the words hold until the engine says the film really began (after the short blend out of the loop)
  };
  cta.addEventListener('click', start);
  cta.addEventListener('keydown', () => { keyboard = true; });
  cta.addEventListener('pointerdown', () => { keyboard = false; });
  stage.addEventListener('click', () => { const s = section.dataset.state; if ((s === 'intro' || s === 'outro' || s === 'end') && !act.inert) start(); });
})();
