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

  /* ---------- every smooth jump in the site (dock, menu, buttons) glides with Lenis instead of the browser's own smooth scroll ---------- */
  const glide = (top, smooth) => {
    const dist = Math.abs(top - lenis.scroll);
    lenis.scrollTo(top, { force: true, immediate: !smooth, duration: Math.min(2.2, Math.max(0.9, 0.7 + dist / 3200)), easing: (t) => 1 - Math.pow(1 - t, 4) });
  };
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
    const r = this.getBoundingClientRect();
    const top = block === 'center' ? r.top + lenis.scroll - (innerHeight - r.height) / 2 : r.top + lenis.scroll;
    glide(Math.max(0, top), true);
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
    glide(Math.max(0, target.getBoundingClientRect().top + lenis.scroll), true);
    history.pushState(null, '', hash);
  });

  /* ---------- gentle reveals: a heading eases up into place the first time it comes into view (the headings of Nice to Feed You, Story Time!, Behind the Canvas, Where I've Been, Build Your Brief and Let's Make Something. belong to js/sectionflow.js) ---------- */
  const heads = document.querySelectorAll('.world-head:not(#posters .world-head):not(#mags .world-head)');
  heads.forEach((el) => {
    gsap.fromTo(el, { opacity: 0, translate: '0 44px' }, {
      opacity: 1, translate: '0 0px', duration: 1.05, ease: 'power3.out', clearProps: 'translate,opacity',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // pinned heights depend on the window and on the fonts: measure again once everything has settled
  const settle = () => { ScrollTrigger.refresh(); lenis.resize(); };
  addEventListener('load', settle);
  document.fonts?.ready.then(settle);
})();
