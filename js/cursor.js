/* Desktop only: a little burst of sparks wherever the mouse clicks, like the arrow snapping. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !mouse.matches || window.BLAN.compact.matches || calm.matches) return;
    const burst = document.createElement('span');
    burst.className = 'snap-spark';
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${e.clientX}px`;
    burst.style.top = `${e.clientY}px`;
    // up and to the left of the arrow tip, away from the rest of the arrow
    for (const angle of [-88, -48, -5]) {
      const spark = document.createElement('i');
      const rad = angle * Math.PI / 180;
      spark.style.setProperty('--a', `${angle}deg`);
      spark.style.setProperty('--x', `${(Math.sin(rad) * 14).toFixed(1)}px`);
      spark.style.setProperty('--y', `${(-Math.cos(rad) * 14).toFixed(1)}px`);
      burst.append(spark);
    }
    // an open pop-up sits above the page, so the sparks go inside it
    (e.target.closest?.('dialog[open]') || document.body).append(burst);
    setTimeout(() => burst.remove(), 500);
  }, true);
})();
