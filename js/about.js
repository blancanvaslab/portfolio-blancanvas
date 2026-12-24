/* "Behind the Canvas": the note, the profile paragraph, the name and the role, from BLAN.about (js/site-data.js, written by the dashboard).
   In the paragraph, words between two asterisks get the white highlight: *Web Design*. */
(() => {
  const { $, el } = window.Blancanvas;
  const A = BLAN.about, box = $('#behind-canvas'), body = $('.about-body', box);
  $('.about-note', box).textContent = A.note;
  $('.about-name', box).textContent = A.name;
  $('.about-role', box).textContent = A.role;
  $('.about-id', box).classList.toggle('long', A.name.length > 27);   // a longer name than fits on one line may wrap

  // js/i18n.js leaves this paragraph alone (data-own): the Indonesian version has its own highlights, so it is written whole
  const write = () => body.replaceChildren(...(window.Blancanvas.lang?.t(A.body, 'about') || A.body).split(/\*([^*]+)\*/).map((t, i) => (i % 2 ? el('mark', { text: t }) : t)));
  addEventListener('blancanvas:lang', write);
  write();
})();
