import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

export const site = 'https://www.blancanvas.id';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plain = (value) => value.replace(/&(amp|lt|gt|quot|#39|rsquo|nbsp);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", rsquo: '’', nbsp: ' ' })[c]);
const pathOf = (page) => page.path || `/work/${page.slug}`;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// words that were really written: the sample text of an unfinished field is not (the same rule as js/catalog.js)
const written = (...texts) => texts.filter((text) => text && !/^\s*Placeholder:/i.test(text));
const notesOf = (thing) => written(...(thing.notes || []).map((note) => note[1]));
// Some projects keep their public description in the story notes instead.
const projectSummary = (project, label, t) => { const own = [written(project.description)[0], ...notesOf(project)].filter(Boolean), found = written(project.description)[0] ? own.slice(0, 1) : own;
  return (t ? found.map(t) : found).join(' ') || (t ? `${t(project.title)}, karya ${t(label)} dari Blancanvas.` : `${project.title} in the Blancanvas ${label} portfolio.`); };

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
const SCRIPTS = ['js/feed-files.js', 'js/projects-data.js', 'js/site-data.js', 'js/content.js', 'js/lang.js'];
// the same scripts, in the same order, as the page itself
async function content() {
  const context = {};
  context.window = context;
  for (const file of SCRIPTS) {
    runInNewContext(await readFile(new URL(`./${file}`, import.meta.url), 'utf8'), context, { filename: file });
  }
  return context;
}

/* The last step before a page is sent: the scripts with the content get a new address (?v=…) whenever they change. Google keeps old copies of scripts for a long time, and with an
   old list of projects the router (js/catalog.js) does not know a new project and moves on to the list: Search Console then reports "Page with redirect". */
export async function versioned(html) {
  for (const file of SCRIPTS) {
    const print = createHash('sha256').update(await readFile(new URL(`./${file}`, import.meta.url))).digest('hex').slice(0, 10);
    html = html.replace(`<script src="${file}">`, `<script src="${file}?v=${print}">`);
  }
  return html;
}

/* THE TWO LANGUAGES: English at /…, Indonesian at /id/… (js/lang.js). Each page names both, so a search engine shows the one that fits. */
const inId = (path) => `/id${path === '/' ? '' : path}`, enOf = (path) => path.replace(/^\/id(?=\/|$)/, '') || '/';
const withLanguages = (html, path) => html.replace(/(<link rel="alternate" hreflang="(en|id|x-default)" href=")[^"]*(">)/g, (_, a, lang, b) => a + site + (lang === 'id' ? inId(enOf(path)) : enOf(path)) + b);
/* the words of index.html in Indonesian, for readers that run no scripts; js/lang.js puts the English back for the scripts (BLANCANVAS_SENT) and
   js/i18n.js translates again. The loading screen stays as it is. */
function inIndonesian(html, words) {
  const start = html.indexOf('<script src="js/loader.js">'), sent = [], places = new Set(Object.values(words.PLACES));
  let place = '';
  const body = html.slice(start).replace(/<!--[\s\S]*?-->|<(script|style|noscript|textarea|svg)\b[\s\S]*?<\/\1>|<[^>]*>|[^<]+/g, (part) => {
    if (part[0] === '<') {
      const id = part.match(/^<section\b[^>]*\bid="([^"]+)"/)?.[1];
      if (id) place = places.has(`#${id}`) ? `#${id}` : ''; else if (part === '</section>') place = '';
      return part;
    }
    const raw = plain(part), key = words.norm(raw), id = /[A-Za-z]/.test(key) && (words.own(key, place) || words.toId(key));
    if (!id) return part;
    sent.push([words.norm(id), raw.trim()]);
    return part.match(/^\s*/)[0] + escapeHtml(id) + part.match(/\s*$/)[0];
  });
  const loader = html.slice(html.indexOf('<body'), start).replace(/>([^<]*[A-Za-z][^<]*)</g, (all, raw) => { const id = words.LOADER[words.norm(plain(raw))]; return id ? `>${raw.replace(/\S[\s\S]*\S|\S/, () => escapeHtml(id))}<` : all; });
  return (html.slice(0, html.indexOf('<body')) + loader + body).replace('<html lang="en"', '<html lang="id"')
    .replace(/<a\b[^>]*\bhref="\/(?:"|(?:feed|story|web|all)-works[/"])/g, (a) => a.replace(/href="([^"]*)/, (_, at) => `href="${inId(at)}`))
    .replace('<script src="js/lang.js">', () => `<script>window.BLANCANVAS_SENT=${JSON.stringify(sent).replace(/</g, '\\u003c')};</script>\n<script src="js/lang.js">`);
}
const homeOf = (html) => [
  html.match(/<title>([\s\S]*?)<\/title>/)[1],
  ...['<link rel="canonical" href="([^"]*)"', '<meta property="og:url" content="([^"]*)"',
    '<meta property="og:title" content="([^"]*)"', '<meta property="og:description" content="([^"]*)"',
    '<meta name="description" content="([^"]*)"'].map((pattern) => html.match(new RegExp(pattern))[1])
].map(plain);   // the browser sets these as text, so "&amp;" has to be "&" again
// the title, description and address of a page. The English ones of the home page go along: the router puts them back on the way home
const withHead = (html, { title, description, canonical }) => {
  const restore = `<script>window.BLANCANVAS_HOME_META=${JSON.stringify(homeOf(html)).replace(/</g, '\\u003c')};</script>`, address = escapeHtml(site + canonical), [name, about] = [title, description].map(escapeHtml);
  return withLanguages(html, canonical)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${name}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, (_, a, b) => a + about + b)
    .replace(/(<link rel="canonical" href=")[^"]*(">)/, (_, a, b) => a + address + b)
    .replace(/(<meta property="og:url" content=")[^"]*(">)/, (_, a, b) => a + address + b)
    .replace(/(<meta property="og:title" content=")[^"]*(">)/, (_, a, b) => a + name + b)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, (_, a, b) => a + about + b)
    .replace('</head>', () => `${restore}\n</head>`);
};
/* the home page as it is sent: index.html with the maker in its data */
export async function renderHome(html, lang = 'en') {
  const { BLAN, BLAN_SITE } = await content(), page = withData(html, maker(BLAN_SITE));
  if (lang !== 'id') return page;
  const [title, description] = BLAN.catalog.homeId;
  return withHead(inIndonesian(page, BLAN.words), { title, description, canonical: '/id' });
}

export async function searchPages(given = null) {
  const context = await content(), { words } = context.BLAN;
  const { pages, categories } = context.BLAN.catalog;
  const projects = given || context.BLAN.catalog.projects;
  const records = new Map();
  for (const lang of ['en', 'id']) {
  const id = lang === 'id', t = (text) => (id ? words.t(text) : text), pagePath = (page) => (id ? inId(pathOf(page)) : pathOf(page));
  const { about, contact } = context.BLAN_SITE || {}, people = maker({ about, contact }), by = about?.name ? `${about.name} (Blancanvas)` : 'Blancanvas';
  // `more`: facts (one line under the description), texts ([name, ...paragraphs] of the designs, the same words as in View Detail) and graph (JSON-LD)
  const add = (path, canonical, title, description, links = [], heading = title, more = {}) => {
    if (records.has(path)) throw new Error(`Duplicate search path: ${path}`);
    records.set(path, { path, canonical, title, description, links, heading, lang, ...more, ...(id && { words }) });
  };
  const valid = (s) => { if (!slugPattern.test(s)) throw new Error(`Invalid public slug: ${s}`); };
  for (const page of Object.values(pages)) {
    valid(page.slug);
    const base = pagePath(page);
    const members = page.slug === 'all' ? projects : projects.filter((p) => pages[categories[p.category]] === page);
    const slugIn = (p) => (page.slug === 'all' && p.allSlug) || p.slug;   // two categories may share a slug (js/content.js)
    // a project has one address on every page (js/catalog.js)
    const links = members.map((p) => [`${pagePath(pages[categories[p.category]])}/${p.slug}`, p.title]);
    const kind = page.slug === 'all' ? 'design' : page.label, [title, about] = page.search?.[lang] || [t(page.label), t(page.body)], names = [...new Set(members.map((p) => t(p.title)))].join(', ');
    add(base, base, `${title} · Blancanvas`, about, links, t(page.headline), {
      lead: t(page.body),
      facts: !members.length ? '' : id ? `${members.length} proyek ${page.slug === 'all' ? 'desain' : t(page.label)} karya ${by}: ${names}.` : `${members.length} ${kind} ${members.length > 1 ? 'projects' : 'project'} by ${by}: ${names}.`,
      graph: [...people, { '@type': 'CollectionPage', '@id': site + base, url: site + base, name: t(page.label), description: about, inLanguage: lang, author: PERSON,
        hasPart: members.map((p) => { const own = pages[categories[p.category]]; return work(p, t(own.label), `${pagePath(own)}/${p.slug}`); }) }]
    });
    for (const project of members) {
      valid(project.slug);
      const path = `${base}/${slugIn(project)}`;
      if (records.has(path)) continue; // The all-work router selects the first matching slug.
      const canonical = `${pagePath(pages[categories[project.category]])}/${project.slug}`;
      const category = pages[categories[project.category]];
      const label = t(category.label), summary = projectSummary(project, category.label, id && t);
      const front = project.files.find((f) => f.id === project.cover) || project.files[0];
      const texts = project.files.map((f) => [f.headline || f.title, ...written(f.description), ...notesOf(f), ...written(f.remarks)].map(t)).filter((t) => t.length > 1);
      const more = {
        facts: [`${label} ${id ? 'karya' : 'by'} ${by}.`, project.stamp && `${t(project.stamp)}.`, project.sector && `${id ? 'Industri' : 'Industry'}: ${t(project.sector)}.`, project.tools?.length && `${id ? 'Dibuat dengan' : 'Made with'} ${project.tools.join(', ')}.`, ...written(project.remarks).map(t)].filter(Boolean).join(' '),
        texts,
        graph: [...people, { ...work(project, label, canonical), description: summary, inLanguage: lang, mainEntityOfPage: site + canonical,
          keywords: [project.sector, project.stamp].filter(Boolean).join(', ') || undefined, image: front?.asset && absolute(front.asset),
          about: project.category === 'web' && project.live ? { '@type': 'WebSite', name: project.title, url: project.live } : undefined,
          hasPart: project.files.filter((f) => f.headline && f.asset).map((f) => ({ '@type': 'VisualArtwork', name: f.headline, image: absolute(f.asset), creator: PERSON })) },
        { '@type': 'BreadcrumbList', itemListElement: [['Blancanvas', id ? '/id' : '/'], [label, pagePath(category)], [project.title, canonical]]
          .map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + at })) }]
      };
      add(path, canonical, `${t(project.title)} · ${label} · Blancanvas`, summary,
        project.files.map((file) => [`${path}/${file.id}`, t(file.title)]), t(project.title), more);
      for (const file of project.files) {
        valid(file.id);
        // The current catalog opens one project dialog for file addresses too.
        // Consolidate these aliases with the project rather than indexing duplicate views.
        add(`${path}/${file.id}`, canonical, `${t(project.title)} · ${label} · Blancanvas`,
          summary, [[path, t(project.title)]], t(project.title), more);
      }
    }
  }
  }
  return records;
}

export function renderSearchPage(source, record) {
  if (!record) return source;
  const html = record.lang === 'id' ? inIndonesian(source, record.words) : source;
  const meta = (value) => escapeHtml(value);
  // Real links and headings are present in the initial response. The existing router replaces
  // this content with its interactive view when JavaScript starts.
  const fallback = `<div class="cat-view"><header class="cf-head"><h1 class="display cf-title">${meta(record.heading || record.title)}</h1><p class="cf-desc">${meta(record.lead || record.description)}</p></header><div class="cat-sent">${record.facts ? `<p>${meta(record.facts)}</p>` : ''}${(record.texts || []).map(([name, ...told]) => `<section><h2>${meta(name)}</h2>${told.map((t) => `<p>${meta(t)}</p>`).join('')}</section>`).join('')}<ul>${record.links.map(([url, title]) => `<li><a href="${meta(url)}">${meta(title)}</a></li>`).join('')}</ul></div></div>`;
  // the pictures of the home page are hidden here: they wait until somebody goes there, so the projects come first
  const light = html.replace(/\s*<link rel="preload" as="image"[^>]*>/g, '').replace(/<img (?![^>]*\bloading=)/g, '<img loading="lazy" ');
  return withHead(record.graph ? withData(light, record.graph) : light, record)
    .replace(/<html lang="(en|id)">/, '<html lang="$1" class="is-catalog is-web">')
    .replace('<div class="catalog" id="catalog" tabindex="-1"></div>',
      () => `<div class="catalog" id="catalog" tabindex="-1">${fallback}</div>`);
}

// when each page last changed (content/updated.json, written with every publish); a page without a date simply has none
export const pageDates = async () => JSON.parse(await readFile(new URL('./content/updated.json', import.meta.url), 'utf8').catch(() => '{}'));
export function searchSitemap(records, dates = {}) {
  const changed = (path) => (Number.isNaN(Date.parse(dates[path])) ? '' : `<lastmod>${new Date(dates[path]).toISOString()}</lastmod>`);
  const urls = ['/', '/id', ...Array.from(records.values()).filter((r) => r.path === r.canonical).map((r) => r.path)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((path) => `  <url><loc>${escapeHtml(site + path)}</loc>${changed(path)}</url>`).join('\n')}\n</urlset>\n`;
}

export const searchRobots = `User-agent: *\n\nSitemap: ${site}/sitemap.xml\n`;
