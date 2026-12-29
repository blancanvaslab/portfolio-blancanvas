import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

export const site = 'https://www.blancanvas.id';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pagePath = (page) => page.path || `/work/${page.slug}`;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// words that were really written: the sample text of an unfinished field is not (the same rule as js/catalog.js)
const written = (...texts) => texts.filter((text) => text && !/^\s*Placeholder:/i.test(text));
const notesOf = (thing) => written(...(thing.notes || []).map((note) => note[1]));
// Some projects keep their public description in the story notes instead.
const projectSummary = (project, label) => written(project.description)[0] || notesOf(project).join(' ') || `${project.title} in the Blancanvas ${label} portfolio.`;

/* WHO MADE WHAT, for search engines and AI (JSON-LD). Everything comes from what the owner fills in on the dashboard, so nothing is typed twice:
   the maker from Behind The Canvas and the contact details, the works from the projects. Only what visitors can see is told. */
const PERSON = { '@id': `${site}/#person` };
const absolute = (asset) => new URL(asset, `${site}/`).href;
const maker = ({ about, contact } = {}) => [
  { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Blancanvas', creator: PERSON },
  { '@type': 'Person', ...PERSON, name: about?.name || 'Blancanvas', alternateName: 'Blancanvas', jobTitle: about?.role || undefined, url: `${site}/`,
    workLocation: contact?.location ? { '@type': 'Place', name: contact.location } : undefined, sameAs: (contact?.socials || []).map((s) => s.url) }
];
const work = (project, label, path) => ({ '@type': 'CreativeWork', '@id': `${site + path}#work`, name: project.title, url: site + path, genre: label, creator: PERSON });
const LD = /<script type="application\/ld\+json">[\s\S]*?<\/script>/;
const withData = (html, graph) => html.replace(LD, () => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`);
/* the home page as it is sent: index.html with the maker in its data */
export async function renderHome(html) {
  const context = {};
  context.window = context;
  runInNewContext(await readFile(new URL('./js/site-data.js', import.meta.url), 'utf8'), context);
  return withData(html, maker(context.BLAN_SITE));
}

export async function searchPages(given = null) {
  const context = {};
  context.window = context;
  // the same scripts, in the same order, as the page itself
  for (const file of ['js/feed-files.js', 'js/projects-data.js', 'js/site-data.js', 'js/content.js']) {
    runInNewContext(await readFile(new URL(`./${file}`, import.meta.url), 'utf8'), context, { filename: file });
  }
  const { pages, categories } = context.BLAN.catalog;
  const projects = given || context.BLAN.catalog.projects;
  const records = new Map();
  const { about, contact } = context.BLAN_SITE || {}, people = maker({ about, contact }), by = about?.name ? `${about.name} (Blancanvas)` : 'Blancanvas';
  // `more`: facts (one line under the description), texts ([name, ...paragraphs] of the designs, the same words as in View Detail) and graph (JSON-LD)
  const add = (path, canonical, title, description, links = [], heading = title, more = {}) => {
    if (records.has(path)) throw new Error(`Duplicate search path: ${path}`);
    records.set(path, { path, canonical, title, description, links, heading, ...more });
  };
  const valid = (s) => { if (!slugPattern.test(s)) throw new Error(`Invalid public slug: ${s}`); };
  for (const page of Object.values(pages)) {
    valid(page.slug);
    const base = pagePath(page);
    const members = page.slug === 'all' ? projects : projects.filter((p) => pages[categories[p.category]] === page);
    const slugIn = (p) => (page.slug === 'all' && p.allSlug) || p.slug;   // two categories may share a slug (js/content.js)
    // a project has one address on every page (js/catalog.js)
    const links = members.map((p) => [`${pagePath(pages[categories[p.category]])}/${p.slug}`, p.title]);
    const kind = page.slug === 'all' ? 'design' : page.label;
    add(base, base, `${page.label} · Blancanvas`, page.body, links, page.headline, {
      facts: members.length ? `${members.length} ${kind} ${members.length > 1 ? 'projects' : 'project'} by ${by}: ${[...new Set(members.map((p) => p.title))].join(', ')}.` : '',
      graph: [...people, { '@type': 'CollectionPage', '@id': site + base, url: site + base, name: page.label, description: page.body, author: PERSON,
        hasPart: members.map((p) => { const own = pages[categories[p.category]]; return work(p, own.label, `${pagePath(own)}/${p.slug}`); }) }]
    });
    for (const project of members) {
      valid(project.slug);
      const path = `${base}/${slugIn(project)}`;
      if (records.has(path)) continue; // The all-work router selects the first matching slug.
      const canonical = `${pagePath(pages[categories[project.category]])}/${project.slug}`;
      const category = pages[categories[project.category]];
      const summary = projectSummary(project, category.label);
      const front = project.files.find((f) => f.id === project.cover) || project.files[0];
      const texts = project.files.map((f) => [f.headline || f.title, ...written(f.description), ...notesOf(f), ...written(f.remarks)]).filter((t) => t.length > 1);
      const more = {
        facts: [`${category.label} by ${by}.`, project.stamp && `${project.stamp}.`, project.sector && `Industry: ${project.sector}.`, project.tools?.length && `Made with ${project.tools.join(', ')}.`, ...written(project.remarks)].filter(Boolean).join(' '),
        texts,
        graph: [...people, { ...work(project, category.label, canonical), description: summary, mainEntityOfPage: site + canonical,
          keywords: [project.sector, project.stamp].filter(Boolean).join(', ') || undefined, image: front?.asset && absolute(front.asset),
          about: project.category === 'web' && project.live ? { '@type': 'WebSite', name: project.title, url: project.live } : undefined,
          hasPart: project.files.filter((f) => f.headline && f.asset).map((f) => ({ '@type': 'VisualArtwork', name: f.headline, image: absolute(f.asset), creator: PERSON })) },
        { '@type': 'BreadcrumbList', itemListElement: [['Blancanvas', '/'], [category.label, pagePath(category)], [project.title, canonical]]
          .map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + at })) }]
      };
      add(path, canonical, `${project.title} · ${category.label} · Blancanvas`, summary,
        project.files.map((file) => [`${path}/${file.id}`, file.title]), project.title, more);
      for (const file of project.files) {
        valid(file.id);
        // The current catalog opens one project dialog for file addresses too.
        // Consolidate these aliases with the project rather than indexing duplicate views.
        add(`${path}/${file.id}`, canonical, `${project.title} · ${category.label} · Blancanvas`,
          summary, [[path, project.title]], project.title, more);
      }
    }
  }
  return records;
}

export function renderSearchPage(html, record) {
  if (!record) return html;
  const canonical = site + record.canonical;
  const meta = (value) => escapeHtml(value);
  // Real links and headings are present in the initial response. The existing router replaces
  // this content with its interactive view when JavaScript starts.
  const fallback = `<div class="cat-view"><header class="cf-head"><h1 class="display cf-title">${meta(record.heading || record.title)}</h1><p class="cf-desc">${meta(record.description)}</p></header><div class="cat-sent">${record.facts ? `<p>${meta(record.facts)}</p>` : ''}${(record.texts || []).map(([name, ...told]) => `<section><h2>${meta(name)}</h2>${told.map((t) => `<p>${meta(t)}</p>`).join('')}</section>`).join('')}<ul>${record.links.map(([url, title]) => `<li><a href="${meta(url)}">${meta(title)}</a></li>`).join('')}</ul></div></div>`;
  const home = [
    html.match(/<title>([\s\S]*?)<\/title>/)[1],
    ...['<link rel="canonical" href="([^"]*)"', '<meta property="og:url" content="([^"]*)"',
      '<meta property="og:title" content="([^"]*)"', '<meta property="og:description" content="([^"]*)"',
      '<meta name="description" content="([^"]*)"'].map((pattern) => html.match(new RegExp(pattern))[1])
  ];
  const restore = `<script>window.BLANCANVAS_HOME_META=${JSON.stringify(home).replace(/</g, '\\u003c')};</script>`;
  return (record.graph ? withData(html, record.graph) : html)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${meta(record.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, (_, a, b) => a + meta(record.description) + b)
    .replace(/(<link rel="canonical" href=")[^"]*(">)/, (_, a, b) => a + meta(canonical) + b)
    .replace(/(<meta property="og:url" content=")[^"]*(">)/, (_, a, b) => a + meta(canonical) + b)
    .replace(/(<meta property="og:title" content=")[^"]*(">)/, (_, a, b) => a + meta(record.title) + b)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, (_, a, b) => a + meta(record.description) + b)
    .replace('</head>', restore + '\n</head>')
    .replace('<html lang="en">', '<html lang="en" class="is-catalog is-web">')
    .replace('<div class="catalog" id="catalog" tabindex="-1"></div>',
      () => `<div class="catalog" id="catalog" tabindex="-1">${fallback}</div>`);
}

// when each page last changed (content/updated.json, written with every publish); a page without a date simply has none
export const pageDates = async () => JSON.parse(await readFile(new URL('./content/updated.json', import.meta.url), 'utf8').catch(() => '{}'));
export function searchSitemap(records, dates = {}) {
  const changed = (path) => (Number.isNaN(Date.parse(dates[path])) ? '' : `<lastmod>${new Date(dates[path]).toISOString()}</lastmod>`);
  const urls = ['/', ...Array.from(records.values()).filter((r) => r.path === r.canonical).map((r) => r.path)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((path) => `  <url><loc>${escapeHtml(site + path)}</loc>${changed(path)}</url>`).join('\n')}\n</urlset>\n`;
}

export const searchRobots = `User-agent: *\n\nSitemap: ${site}/sitemap.xml\n`;
