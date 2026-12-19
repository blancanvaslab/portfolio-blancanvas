/* PAGE LOADING. js/catalog.js (the router) is the only caller. There is no loading screen between pages: moving to another page draws it at once
     B.pageload.light(draw)   puts the page in place (draw() returns what to do once the visitor can see it), with a thin bar along the top for as
                              long as a picture on screen is still on its way. Nothing is covered, held back or locked.
   Pictures are never waited for before showing a page: whatever is still on its way keeps a placeholder and the top bar.
   Styles: css/transition.css. (The first loading screen of the whole site is js/loader.js and is not touched by this.) */
(() => {
  const B = window.Blancanvas;
  if (!B) return;
  const { el } = B;
  const GIVE_UP = 12000;               // the bar does not outlive a picture that never answers
  let bar = null, barTimers = [], waiting = 0;

  /* ---------- the top bar ---------- */
  function drop() {
    barTimers.forEach(clearTimeout); barTimers = [];
    waiting++;
    document.querySelectorAll('.pl-wait').forEach((n) => n.classList.remove('pl-wait'));
    bar?.remove(); bar = null;
  }
  function raise() {
    drop();
    bar = el('div', { class: 'pagebar', 'aria-hidden': 'true' });
    document.body.append(bar);
  }
  // stays until the pictures on screen are in, then runs to the end and goes
  function settle() {
    const mine = waiting;
    const done = () => {
      if (mine !== waiting || !bar) return;
      bar.classList.add('is-done');
      barTimers.push(setTimeout(drop, 420));
    };
    const missing = [...document.querySelectorAll('main img')].filter((img) => {
      if (img.complete) return false;
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    });
    let left = missing.length;
    if (!left) { barTimers.push(setTimeout(done, 0)); return; }
    missing.forEach((img) => {
      if (!img.closest('.is-loading')) img.classList.add('pl-wait');   // the archive's pictures bring their own placeholder
      const one = () => { img.classList.remove('pl-wait'); if (!--left) done(); };
      img.addEventListener('load', one, { once: true });
      img.addEventListener('error', one, { once: true });
    });
    barTimers.push(setTimeout(done, GIVE_UP));
  }

  /* ---------- moving to another page ---------- */
  // no cover, no pause: the page the visitor is on stays in view, the new one is put in place as soon as the router has drawn it, and the bar
  // runs along the top only while a picture on screen is still on its way
  function light(next) {
    shut();
    raise();
    next()?.();
    settle();
  }
  // a menu or a preview left open would lie above the new page and keep the focus from it
  function shut() { document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.classList.remove('closing'); }); }
  addEventListener('pageshow', (e) => { if (e.persisted) drop(); });

  B.pageload = { light, pending: () => false };
})();
