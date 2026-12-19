/* Life in the "Behind the Canvas" scene: depth that follows the pointer, and a canvas you can poke. */
(() => {
  const B = window.Blancanvas;
  const { $, $$, calm, blip, confetti } = B;

  /* ---------- depth ---------- */
  $$('#behind-canvas .meet-stage').forEach((stage) => {
    const scene = stage.closest('section');
    scene.addEventListener('pointermove', (e) => {
      if (calm.matches || e.pointerType === 'touch') return;
      const r = scene.getBoundingClientRect();
      stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    scene.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });
  });

  /* ---------- poke the canvas ---------- */
  const home = $('#homeArt');
  home.addEventListener('click', () => {
    home.classList.remove('hop'); void home.offsetWidth; home.classList.add('hop');
    blip(520, 0.16);
    const r = home.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.4, 50);
  });
})();
