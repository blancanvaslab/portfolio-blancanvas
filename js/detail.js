/* THE NOTES OF A PROJECT DETAIL VIEW: one component for every detail view ("A Few Feed Faves" on the home page, and the Feed and Instastory
   pages), so they always read in the same order:
     Industry, Project name, Description (only if written), The idea, The challenge, The solution (only if written), Tools (only if listed), Find it online (See it live and Visit client, each only with its address), Notes (only if written).
   A part with nothing in it is left out whole: no heading, no number, no rule, no gap. The numbers follow the parts that are shown.
   Tools, Find it online and Notes are plain labels, without numbers.

   Blancanvas.detail.notes({ industry, fallbackKind, title, titleId, description, live, client, entries: [[label, text]], tools: [name], remark, stamp })
   returns the elements to put into a `.fs-notes` column. Data fields in js/content.js: sector (Industry), notes (The idea / The challenge / The solution),
   tools (a list of names), remarks (the Notes text). */
(() => {
  const B = window.Blancanvas;
  if (!B) return;
  const { el } = B;
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');
  const pad = (n) => String(n).padStart(2, '0');

  // a dot on air for the upload of this design, the arrow of "View larger" for the client
  const ICON = { live: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="9" opacity=".45"/><circle class="on-air" cx="12" cy="12" r="9"/>', client: '<path d="M6 18 18 6M8 6h10v10"/>' };
  const icon = (name) => Object.assign(el('i', { 'aria-hidden': 'true' }), { innerHTML: `<svg viewBox="0 0 24 24">${ICON[name]}</svg>` });
  const link = (to, words, name) => (/^https:\/\//.test(to || '') ? el('a', { class: `is-${name}`, href: to, target: '_blank', rel: 'noopener noreferrer' }, el('span', { text: words }), icon(name)) : '');

  function notes(d) {
    const links = [link(d.live, 'See it live', 'live'), link(d.client, 'Visit client', 'client')].filter(Boolean);   // the upload of this design; the client's account or website
    const entries = (d.entries || []).map(([k, v]) => [clean(k), clean(v)]).filter(([k, v]) => k && v);
    const tools = (Array.isArray(d.tools) ? d.tools : clean(d.tools).split(',')).map(clean).filter(Boolean);
    const remark = clean(d.remark), words = clean(d.description);
    const rows = [
      ...entries.map(([k, v], n) => el('li', {}, el('b', { text: pad(n + 1) }), el('h3', { text: k }), el('p', { text: v }))),
      tools.length ? el('li', { class: 'fs-plain' }, el('h3', { text: 'Tools' }), el('ul', { class: 'fs-tools' }, ...tools.map((t) => el('li', { text: t })))) : '',
      links.length ? el('li', { class: 'fs-plain' }, el('h3', { text: 'Find it online' }), el('p', { class: 'fs-links' }, ...links)) : '',
      remark ? el('li', { class: 'fs-plain' }, el('h3', { text: 'Notes' }), el('p', { text: remark })) : '',
    ].filter(Boolean);
    return [
      clean(d.stamp) ? el('p', { class: 'fs-stamp', text: d.stamp }) : '',   // the Project Type, above the industry
      el('p', { class: 'fs-kind', text: clean(d.industry) || d.fallbackKind || '' }),
      d.carousel ? el('p', { class: 'fs-many', text: `Carousel · ${d.carousel} slides` }) : '',
      el('h2', { class: 'fs-title', id: d.titleId || '', tabindex: '-1', text: d.title || '' }),
      words ? el('p', { class: 'fs-desc', text: words }) : '',
      rows.length ? el('ol', { class: 'fs-entries' }, ...rows) : '',
    ].filter(Boolean);
  }

  B.detail = { notes };
})();
