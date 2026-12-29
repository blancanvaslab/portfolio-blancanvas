import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

export const site = 'https://www.blancanvas.id';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pagePath = (page) => page.path || `/work/${page.slug}`;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Some projects keep their public description in the story notes instead.
const projectSummary = (project, fallback) => project.description ||
  (Array.isArray(project.notes) ? project.notes.map((note) => note[1]).filter(Boolean).join(' ') : '') || fallback;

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
  const add = (path, canonical, title, description, links = [], heading = title, searchDescription = description) => {
    if (records.has(path)) throw new Error(`Duplicate search path: ${path}`);
    records.set(path, { path, canonical, title, description, searchDescription, links, heading });
  };
  const valid = (s) => { if (!slugPattern.test(s)) throw new Error(`Invalid public slug: ${s}`); };
  for (const page of Object.values(pages)) {
    valid(page.slug);
    const base = pagePath(page);
    const members = page.slug === 'all' ? projects : projects.filter((p) => pages[categories[p.category]] === page);
    const slugIn = (p) => (page.slug === 'all' && p.allSlug) || p.slug;   // two categories may share a slug (js/content.js)
    // a project has one address on every page (js/catalog.js)
    const links = members.map((p) => [`${pagePath(pages[categories[p.category]])}/${p.slug}`, p.title]);
    add(base, base, `${page.label} · Blancanvas`, page.body, links, page.headline);
    for (const project of members) {
      valid(project.slug);
      const path = `${base}/${slugIn(project)}`;
      if (records.has(path)) continue; // The all-work router selects the first matching slug.
      const canonical = `${pagePath(pages[categories[project.category]])}/${project.slug}`;
      const category = pages[categories[project.category]];
      const summary = projectSummary(project, category.body);
      const searchDescription = /\bPlaceholder:\s*write\b/i.test(summary)
        ? `${project.title} in the Blancanvas ${category.label} portfolio.` : summary;
      add(path, canonical, `${project.title} · ${category.label} · Blancanvas`, summary,
        project.files.map((file) => [`${path}/${file.id}`, file.title]), project.title, searchDescription);
      for (const file of project.files) {
        valid(file.id);
        // The current catalog opens one project dialog for file addresses too.
        // Consolidate these aliases with the project rather than indexing duplicate views.
        add(`${path}/${file.id}`, canonical, `${project.title} · ${category.label} · Blancanvas`,
          summary, [[path, project.title]], project.title, searchDescription);
      }
    }
  }
  return records;
}

export function renderSearchPage(html, record) {
  if (!record) return html;
  const canonical = site + record.canonical;
  const searchDescription = record.searchDescription ?? record.description;
  const meta = (value) => escapeHtml(value);
  // Real links and headings are present in the initial response. The existing router replaces
  // this content with its interactive view when JavaScript starts.
  const fallback = `<div class="cat-view"><header class="cf-head"><h1 class="display cf-title">${meta(record.heading || record.title)}</h1><p class="cf-desc">${meta(record.description)}</p></header><ul>${record.links.map(([url, title]) => `<li><a href="${meta(url)}">${meta(title)}</a></li>`).join('')}</ul></div>`;
  const home = [
    html.match(/<title>([\s\S]*?)<\/title>/)[1],
    ...['<link rel="canonical" href="([^"]*)"', '<meta property="og:url" content="([^"]*)"',
      '<meta property="og:title" content="([^"]*)"', '<meta property="og:description" content="([^"]*)"',
      '<meta name="description" content="([^"]*)"'].map((pattern) => html.match(new RegExp(pattern))[1])
  ];
  const restore = `<script>window.BLANCANVAS_HOME_META=${JSON.stringify(home).replace(/</g, '\\u003c')};</script>`;
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${meta(record.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, (_, a, b) => a + meta(searchDescription) + b)
    .replace(/(<link rel="canonical" href=")[^"]*(">)/, (_, a, b) => a + meta(canonical) + b)
    .replace(/(<meta property="og:url" content=")[^"]*(">)/, (_, a, b) => a + meta(canonical) + b)
    .replace(/(<meta property="og:title" content=")[^"]*(">)/, (_, a, b) => a + meta(record.title) + b)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, (_, a, b) => a + meta(searchDescription) + b)
    .replace('</head>', restore + '\n</head>')
    .replace('<html lang="en">', '<html lang="en" class="is-catalog is-web">')
    .replace('<div class="catalog" id="catalog" tabindex="-1"></div>',
      () => `<div class="catalog" id="catalog" tabindex="-1">${fallback}</div>`);
}

export function searchSitemap(records) {
  const urls = ['/', ...Array.from(records.values()).filter((r) => r.path === r.canonical).map((r) => r.path)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((path) => `  <url><loc>${escapeHtml(site + path)}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export const searchRobots = `User-agent: *\n\nSitemap: ${site}/sitemap.xml\n`;
