/* SCROLL MOTION: Lenis smooths the wheel, GSAP's ticker drives it, and ScrollTrigger adds the gentle reveals.
   - Lenis and GSAP live in js/vendor/ (Lenis 1.1.20, GSAP and ScrollTrigger 3.12.5), so the site still needs nothing from the network.
   - Touch screens keep their own native scrolling, which is already smooth and inertial.
   - Reduced motion: none of this runs, and the page scrolls exactly as the browser does by default.
   - The pinned sections, the dock, the progress ring and every scroll-linked effect keep reading the real scroll position,
     because Lenis moves the actual window scroll on every frame. */
(() => {
  const B = window.Blancanvas;
  if (!B || !window.Lenis || !window.gsap || !window.ScrollTrigger || B.calm.matches) return;
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  if (window.__blanReload) ScrollTrigger.clearScrollMemory('manual');   // a refresh starts at the top: ScrollTrigger must not put the page back (see the head of index.html)

  /* ---------- places that must keep their own scrolling: dialogs, open previews, and any box that scrolls on its own ---------- */
  const ownScroll = (node) => {
    for (let n = node; n && n !== document.documentElement && n !== document.body; n = n.parentElement) {
      if (n.hasAttribute?.('data-lenis-prevent') || n.tagName === 'DIALOG' || n.id === 'wcPreview') return true;
      const o = getComputedStyle(n).overflowY;
      if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) return true;
    }
    return false;
  };

  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, anchors: false, prevent: ownScroll });
  window.lenis = lenis;
  if (window.__blanReload) lenis.scrollTo(0, { immediate: true, force: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ---------- the page stands still while a dialog or a website preview is open ---------- */
  const html = document.documentElement;
  const syncLock = () => {
    const locked = html.classList.contains('wc-locked') || !!document.querySelector('dialog[open]');
    if (locked) lenis.stop(); else lenis.start();
  };
  new MutationObserver(syncLock).observe(html, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
  document.addEventListener('close', syncLock, true);
  syncLock();

  /* ---------- every smooth jump in the site (dock, menu, buttons, links) goes through this one controller ----------
     B.nav.busy is true from the moment a jump starts until it arrives or the visitor takes over. The pinned Web Chapters section reads it
     and lets the page pass: it only holds the page for the visitor's own scrolling. A new jump replaces the one before it (Lenis
     retargets from where the page is), and on arrival the target is measured again, so a layout that moved on the way is corrected. */
  let navBusy = false;
  // when a jump ends, whatever followed it (the pinned stage) gets one more look at the final position
  const nav = (B.nav = { get busy() { return navBusy; }, set busy(v) { const was = navBusy; navBusy = !!v; if (was && !navBusy) B.requestScroll?.(); } });
  let navToken = 0;
  const glide = (where, smooth) => {
    const where$ = typeof where === 'function' ? where : () => where;
    const token = ++navToken;
    const go = (again) => {
      const top = Math.max(0, where$()), dist = Math.abs(top - lenis.scroll);
      nav.busy = !!smooth || again;
      lenis.scrollTo(top, {
        force: true, immediate: !smooth && !again, duration: again ? 0.4 : Math.min(2.2, Math.max(0.9, 0.7 + dist / 3200)), easing: (t) => 1 - Math.pow(1 - t, 4),
        onComplete: () => {
          if (token !== navToken) return;
          if (!again && Math.abs(Math.max(0, where$()) - lenis.scroll) > 2) { go(true); return; }   // the layout moved on the way: one more measured step
          nav.busy = false;
        }
      });
      if (!smooth && !again) nav.busy = false;
    };
    go(false);
  };
  // the visitor taking over (wheel, touch, keys) ends the jump; so does the page coming to rest
  const stopNav = () => { if (nav.busy) { nav.busy = false; navToken++; } };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, stopNav, { passive: true, capture: true }));
  lenis.on('scroll', () => { if (nav.busy && !lenis.isScrolling) nav.busy = false; });
  const nativeScrollTo = window.scrollTo.bind(window);
  window.scrollTo = function (a, b) {
    const o = typeof a === 'object' && a !== null ? a : { left: a, top: b };
    // Lenis itself moves the page through window.scrollTo (instant), so only the site's own smooth jumps are taken over
    if (o.top == null || o.behavior !== 'smooth' || (o.left != null && o.left !== 0 && o.left !== window.scrollX)) return nativeScrollTo.apply(window, arguments);
    glide(o.top, true);
  };
  const nativeIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (arg) {
    const o = typeof arg === 'object' && arg !== null ? arg : {};
    const block = o.block || 'start';
    // only the page's own scroll is handled here; boxes that scroll on their own keep the browser's behaviour
    if (o.behavior !== 'smooth' || (block !== 'start' && block !== 'center') || o.inline === 'center' || this.closest('dialog') || ownScroll(this.parentElement)) return nativeIntoView.apply(this, arguments);
    const el = this;
    glide(() => { const r = el.getBoundingClientRect(); return block === 'center' ? r.top + lenis.scroll - (innerHeight - r.height) / 2 : r.top + lenis.scroll; }, true);
  };
  // links to a place on the page: the same glide, and the address bar still follows
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.target === '_blank') return;
    const hash = a.getAttribute('href');
    const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!target) return;
    e.preventDefault();
    glide(() => target.getBoundingClientRect().top + lenis.scroll, true);
    history.pushState(null, '', hash);
  });

  /* ---------- gentle reveals: a heading eases up into place the first time it comes into view (the headings of A Few Feed Faves, Story Time!, Behind the Canvas, Where I've Been, Build Your Brief and Let's Make Something. belong to js/sectionflow.js) ---------- */
  const heads = [...document.querySelectorAll('.world-head:not(#posters .world-head):not(#mags .world-head)')];
  const reveals = heads.map((el) => {
    const tw = gsap.fromTo(el, { opacity: 0, translate: '0 44px' }, { opacity: 1, translate: '0 0px', duration: 1.05, ease: 'power3.out', clearProps: 'translate,opacity', paused: true });
    const r = { el, tw, shown: false };
    // plays when the heading's top reaches 88% of the window, again each time it comes back
    r.play = () => { if (!r.shown) { r.shown = true; tw.restart(); } };
    // resets only when it is wholly out of sight (with a margin), so the edge of the window never makes it flicker
    r.reset = () => { if (r.shown) { r.shown = false; tw.pause(0); } };
    ScrollTrigger.create({ trigger: el, start: 'top 88%', end: 'bottom top', onEnter: r.play, onEnterBack: r.play });
    return r;
  });
  const gone = new IntersectionObserver((list) => list.forEach((e) => { if (!e.isIntersecting) reveals.find((r) => r.el === e.target)?.reset(); }), { rootMargin: '120px 0px' });
  reveals.forEach((r) => gone.observe(r.el));
  // after a refresh, a resize or a return from the cache: whatever is on screen must be showing, wherever the page was left
  const sync = () => reveals.forEach((r) => { const t = r.el.getBoundingClientRect(); if (t.top < innerHeight * 0.88 && t.bottom > 0) r.play(); });
  let syncTimer = 0;
  const syncSoon = () => { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 120); };
  ScrollTrigger.addEventListener('refresh', syncSoon);
  addEventListener('pageshow', syncSoon);

  // pinned heights depend on the window and on the fonts: measure again once everything has settled
  const settle = () => { ScrollTrigger.refresh(); lenis.resize(); syncSoon(); };
  addEventListener('load', settle);
  document.fonts?.ready.then(settle);
})();
