/* Projects saved in the project storage (read through /api/content). Runs after js/content.js and the list from /api/content, before any scene is built.
   With no saved list (window.BLAN_PROJECTS is null or missing) nothing is changed. BlanProjects.snapshot turns js/content.js into the
   same kind of list, so importing and applying it gives exactly the site that was there before. */
(() => {
  const clone = (x) => JSON.parse(JSON.stringify(x));

  function snapshot(B) {
    const posters = B.worlds.posters, books = B.worlds.mags.collections, sites = B.chapters.projects, all = B.catalog.projects;
    const ring = posters.ring || posters.projects.map((_, i) => i);
    return clone(all.map((c) => {
      const record = { id: c.id, category: c.category, visible: true, featured: false, surfaces: { catalog: c } };
      if (c.category === 'feed') {
        const i = posters.projects.findIndex((p) => p.title === c.title);
        record.surfaces.show = posters.projects[i];
        record.featured = ring.includes(i);
      }
      if (c.category === 'story') record.surfaces.book = books.find((b) => b.brand === c.title);
      if (c.category === 'web') record.surfaces.chapter = sites.find((s) => s.title === c.title);
      return record;
    }));
  }

  function apply(B, projects) {
    const of = (category) => projects.filter((p) => p.category === category && p.visible);
    const feed = of('feed'), story = of('story'), web = of('web');
    B.worlds.posters.projects = feed.map((p) => p.surfaces.show);
    B.worlds.posters.ring = feed.map((p, i) => (p.featured ? i : -1)).filter((i) => i >= 0);
    B.worlds.mags.collections = story.map((p) => p.surfaces.book);
    B.chapters.projects = web.map((p) => p.surfaces.chapter).filter(Boolean);   // a site may be in the catalog only
    B.catalog.projects = [...feed, ...story, ...web].map((p) => p.surfaces.catalog);
  }

  window.BlanProjects = { snapshot, apply };
  if (Array.isArray(window.BLAN_PROJECTS) && window.BLAN) apply(window.BLAN, clone(window.BLAN_PROJECTS));
})();
