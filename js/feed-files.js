/* HOW A PROJECT'S POSTS ARE PUT IN ORDER (used by the real feed and story projects in js/content.js, and tested by tests/feed-files.test.mjs).
   A post is a picture whose file name holds its number: "FEED 01.jpg", "Feed 02.png", "feed 03.webp", "IGS 10.webp" (any prefix). Capital letters do not matter, and the
   numbers are compared as numbers (so 9 comes before 10, whatever the zeros). A post that is a carousel (or a story sequence) is one group of files: the
   slide number is the second number in the name ("FEED 03 - 1", "Feed 03_2", "IGS 03 slide 3"). A name with no number goes to the end, in alphabetical order.
   BlanFeedFiles.order(names, words) returns [{ name, post, slide, slides, label }] in the order the visitor sees them (post by post, slide by slide).
   `words` names the parts in the label: { post: 'Post', slide: 'slide' } for a feed (the default), { post: 'Story', slide: 'frame' } for Instagram Stories. */
(() => {
  const read = (name) => {
    const base = String(name).replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '');
    const found = base.match(/\d+/g) || [];
    return { name: String(name), base, post: found.length ? parseInt(found[0], 10) : Infinity, slide: found.length > 1 ? parseInt(found[1], 10) : 1 };
  };
  function order(names, words = {}) {
    const noun = words.post || 'Post', part = words.slide || 'slide';
    const list = names.map(read).sort((a, b) => a.post - b.post || a.slide - b.slide || a.base.localeCompare(b.base, 'en', { numeric: true, sensitivity: 'base' }));
    const pad = (n) => String(n).padStart(2, '0');
    // the slides of one post are kept together; a post with a single file is not a carousel
    const size = new Map();
    list.forEach((f) => size.set(f.post, (size.get(f.post) || 0) + 1));
    const seen = new Map();
    return list.map((f, i) => {
      const slide = (seen.set(f.post, (seen.get(f.post) || 0) + 1), seen.get(f.post));
      const slides = size.get(f.post);
      const post = Number.isFinite(f.post) ? pad(f.post) : null;
      const label = post ? (slides > 1 ? `${noun} ${post} · ${part} ${slide} of ${slides}` : `${noun} ${post}`) : f.base;
      return { name: f.name, post: Number.isFinite(f.post) ? f.post : null, slide, slides, label, index: i };
    });
  }
  /* The labels of a gallery whose order is already decided (js/projects-data.js, `posts`): neighbours with the same number are one carousel or sequence. The
     number in the file name is shown while the gallery still runs in number order; after a manual reorder the posts are numbered by their place.
     `sets` is the owner's own grouping ([[name, name], …], made in the dashboard): then the file names say nothing about it any more. */
  function arrange(names, words = {}, sets = null) {
    const noun = words.post || 'Post', part = words.slide || 'slide', pad = (n) => String(n).padStart(2, '0');
    const groups = [], setOf = new Map();
    (sets || []).forEach((set, i) => set.forEach((name) => setOf.set(name.toLowerCase(), i)));
    const together = (a, b) => (sets ? setOf.has(b.name.toLowerCase()) && setOf.get(a.name.toLowerCase()) === setOf.get(b.name.toLowerCase()) : Number.isFinite(b.post) && a.post === b.post);
    names.map(read).forEach((f) => {
      const last = groups[groups.length - 1];
      if (last && together(last[0], f)) last.push(f); else groups.push([f]);
    });
    const inOrder = !sets && groups.every((g, i) => !i || g[0].post > groups[i - 1][0].post || g[0].post === Infinity);
    let index = 0;
    return groups.flatMap((g, k) => g.map((f, n) => {
      const post = !inOrder ? pad(k + 1) : Number.isFinite(f.post) ? pad(f.post) : null;
      const label = post ? (g.length > 1 ? `${noun} ${post} · ${part} ${n + 1} of ${g.length}` : `${noun} ${post}`) : f.base;
      return { name: f.name, slide: n + 1, slides: g.length, label, index: index++ };
    }));
  }
  const api = { order, arrange };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.BlanFeedFiles = api;
})();
