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
  const api = { order };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.BlanFeedFiles = api;
})();
