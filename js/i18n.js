/* Language switch (ID | EN). The address says the language: English at /…, Indonesian at /id/… (js/lang.js). Pressing the switch changes the address too.
   Text is swapped in place, on the nodes already on the page, so nothing reloads: the scroll position, the brief and every form field stay as they are. */
(function () {
  'use strict';
  const { t, toId, own, norm, label, PLACEHOLDERS } = BLAN.words, { bare, full } = BLAN.address;
  const root = document.documentElement;
  let lang = BLAN.lang;
  try { localStorage.removeItem('blan-lang'); } catch (e) { /* ignore: a language saved by an older version is dropped so the address alone decides */ }
  const original = new WeakMap();   // text node -> its English text, while it is shown in Indonesian
  const wrote = new WeakMap();      // text node -> the Indonesian text we put there

  function translate(node) {
    const raw = node.nodeValue;
    if (wrote.get(node) === raw) return;            // our own write
    const key = norm(raw);
    if (!key || !/[A-Za-z]/.test(key)) return;
    const id = own(key, node) || toId(key);
    if (!id) return;
    const lead = /^\s*/.exec(raw)[0], tail = /\s*$/.exec(raw)[0];
    original.set(node, raw);
    const out = lead + id + tail;
    wrote.set(node, out);
    node.nodeValue = out;
  }
  const skip = (n) => { const p = n.parentElement; return !p || p.closest('[data-own]') || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName); };
  function walk(from, fn) {
    const w = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = w.nextNode())) if (!skip(n)) nodes.push(n);
    nodes.forEach(fn);
  }
  function restore(node) {
    if (original.has(node) && wrote.get(node) === node.nodeValue) node.nodeValue = original.get(node);
    original.delete(node); wrote.delete(node);
  }

  const phOriginal = new WeakMap();
  const holders = (from) => (from.nodeType === 1 ? [...(from.matches('[placeholder]') ? [from] : []), ...from.querySelectorAll('[placeholder]')] : []);
  const phSet = (e) => {
    const v = e.getAttribute('placeholder');
    if (lang === 'id' && PLACEHOLDERS[v]) { phOriginal.set(e, v); e.setAttribute('placeholder', PLACEHOLDERS[v]); }
    else if (lang !== 'id' && phOriginal.has(e)) { e.setAttribute('placeholder', phOriginal.get(e)); phOriginal.delete(e); }
  };
  // the labels nobody sees: for screen readers and picture search
  const NAMES = ['aria-label', 'alt', 'title'], named = new WeakMap();   // element -> { attribute: [English, Indonesian] }
  const relabel = (e, k) => {
    const v = e.getAttribute(k), was = named.get(e)?.[k];
    if (!v || v === was?.[1] || e.closest('[data-own]')) return;
    const id = label(v);
    if (!id) return;
    named.set(e, { ...named.get(e), [k]: [v, id] }); e.setAttribute(k, id);
  };
  const labels = (from) => { if (from.nodeType === 1) for (const e of [from, ...from.querySelectorAll('[aria-label], [alt], [title]')]) for (const k of NAMES) {
    if (lang === 'id') relabel(e, k); else { const was = named.get(e)?.[k]; if (was && e.getAttribute(k) === was[1]) e.setAttribute(k, was[0]); }
  } };
  // links to the site's own pages lead to the same language
  const isPage = (path) => /^\/($|[?#]|(feed|story|web|all)-works(\/|$))/.test(bare(path));
  const links = (from) => (from.nodeType === 1 ? [...(from.matches('a[href^="/"]') ? [from] : []), ...from.querySelectorAll('a[href^="/"]')] : [])
    .forEach((a) => { const at = a.getAttribute('href'); if (isPage(at) && full(at) !== at) a.setAttribute('href', full(at)); });
  const observer = new MutationObserver((list) => {
    if (lang !== 'id') return;
    for (const m of list) {
      if (m.type === 'attributes') relabel(m.target, m.attributeName);
      else if (m.type === 'characterData') { if (!skip(m.target)) translate(m.target); }
      else m.addedNodes.forEach((a) => { if (a.nodeType === 3) { if (!skip(a)) translate(a); } else if (a.nodeType === 1) { walk(a, translate); holders(a).forEach(phSet); labels(a); links(a); } });
    }
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: NAMES });

  function paint() {
    root.lang = lang;
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.querySelectorAll('.lang-switch').forEach((w) => { w.dataset.active = lang; });
  }
  function set(next) {
    if (next === lang) return;
    BLAN.lang = lang = next;
    observer.takeRecords();
    walk(document.body, lang === 'id' ? translate : restore);
    holders(document.body).forEach(phSet);
    labels(document.body);
    links(document.body);
    if (isPage(location.pathname)) history.replaceState(history.state, '', full(location.pathname) + location.search + location.hash);
    paint();
    dispatchEvent(new Event('blancanvas:lang'));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lang]');
    if (b) set(b.dataset.lang);
  });
  if (lang === 'id') { walk(document.body, translate); holders(document.body).forEach(phSet); labels(document.body); links(document.body); }
  paint();
  root.classList.remove('is-id');   // css/base.css: until here the page was still in English underneath
  window.Blancanvas = window.Blancanvas || {};
  window.Blancanvas.lang = { get: () => lang, set, t: (text, part) => (lang === 'id' ? t(text, part) : text) };
  if (lang === 'id') dispatchEvent(new Event('blancanvas:lang'));   // scripts that built their own text (the headline letters) follow a saved choice too
})();
