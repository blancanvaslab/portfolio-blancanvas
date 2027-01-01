import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script, runInNewContext } from 'node:vm';
import { pageDates, searchPages, renderHome, renderSearchPage, searchSitemap, searchRobots, versioned } from './search-pages.mjs';
import { writeFile } from 'node:fs/promises';
import { ARCHIVE_FILE, DATA_FILE, checkPortfolio, parse, parseArchive, picturesOf } from './admin/server/portfolio.mjs';
import { all as smallCopies, script as smallScript } from './small-copies.mjs';
import { SITE_FILE, allPictures, checkSite, parseSite } from './admin/server/site.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const publicEntries = ['index.html', 'assets', 'css', 'js', 'favicon.ico',
  '1b4161af13dd5c647be859087cbbd8ef.txt', 'google450767374bb841eb.html',
  'google905f9bb73b58b372.html'];   // the second one belongs to the dashboard's own Google account (admin/README.md): without it Indexing loses Search Console
const mediaExtension = /\.(?:avif|gif|ico|jpe?g|png|svg|webp|mp4|webm|mov|m4v)$/i;
const localMediaReference = /(?:["'`(])(?:\.\.\/|\.\/|\/)?(assets\/[^"'`\n]*\.(?:avif|gif|ico|jpe?g|png|svg|webp|mp4|webm|mov|m4v))(?:[?#][^"'`\n]*)?(?:["'`)])/gi;
const localMedia = new Set([
  ...['lockers', 'cabinet', 'pencil', 'tube', 'cap', 'plane', 'pad', 'bolt'].map((name) => `assets/loader/${name}.webp`),
  'assets/loader/runner.png',
  'assets/favicon.png', 'favicon.ico', 'assets/share.jpg',   // share.jpg: the picture of a shared link (og:image)
  // the pictures of the four real sites in Web Chapters (made by tools/shot-sites.mjs)
  ...['cuthief', 'pigogo', 'slownobi', 'chickenrekt'].map((name) => `assets/chapters/${name}.webp`),
  // hero: smaller copies of Blan, his blink and the door view, picked by srcset (the full-size originals stay on the CDN)
  ...['blan-380', 'blan-560', 'blan-680', 'blink-380', 'blink-560', 'blink-680', 'invite-418', 'invite-616', 'invite-747', 'door-640'].map((name) => `assets/hero/${name}.webp`),
]);
// the catalog's thumbnails and crops (assets/catalog/) are small local copies, and the real projects' pictures live in assets/projects/<folder>/; every file in those folders is public; so are the poses of the job cards (assets/roles/) and the service card pictures in assets/services/brief/ (made by tools/brief-cards.mjs)
const isLocal = (reference) => localMedia.has(reference) || reference.startsWith('assets/catalog/') || reference.startsWith('assets/projects/') || reference.startsWith('assets/services/brief/') || reference.startsWith('assets/roles/');
function checkMedia(source, filename) {
  for (const [, reference] of source.matchAll(localMediaReference)) {
    if (!isLocal(reference)) throw new Error(`Unexpected local media in ${filename}: ${reference}. Use the public URL from media-manifest.json.`);
  }
}
for (const reference of localMedia) {
  if (!statSync(join(root, reference), { throwIfNoEntry: false })?.isFile()) throw new Error(`Missing loading screen asset: ${reference}`);
}

const html = await readFile(join(root, 'index.html'), 'utf8');
checkMedia(html, 'index.html');
const references = new Set();
for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["'](?:\.\/|\/)?((?:assets|css|js)\/[^"'?#]+)(?:[?#][^"']*)?["']/gi)) {
  references.add(match[1]);
}

for (const reference of references) {
  const file = statSync(join(root, reference), { throwIfNoEntry: false });
  if (!file?.isFile()) throw new Error(`Missing file referenced by index.html: ${reference}`);
}

const scripts = await readdir(join(root, 'js'), { recursive: true, withFileTypes: true });
for (const entry of scripts) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
  const filename = join(entry.parentPath, entry.name);
  const source = await readFile(filename, 'utf8');
  new Script(source, { filename });
}

// Prevent new local media references from silently undoing the CDN migration.
for (const directory of ['js', 'css', 'assets/sites']) {
  const entries = await readdir(join(root, directory), { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(js|css|html)$/.test(entry.name)) continue;
    const filename = join(entry.parentPath, entry.name);
    const source = await readFile(filename, 'utf8');
    checkMedia(source, filename);
  }
}
for (const reference of references) {
  if (mediaExtension.test(reference) && !isLocal(reference)) throw new Error(`Unexpected local media reference in index.html: ${reference}`);
}

// The projects: valid, complete, and every picture they name is really there (js/projects-data.js, written by the dashboard)
const portfolio = parse(await readFile(join(root, DATA_FILE), 'utf8'));
const archive = parseArchive(await readFile(join(root, ARCHIVE_FILE), 'utf8').catch(() => ''));
checkPortfolio(portfolio, archive);
for (const project of [...portfolio.projects, ...archive.projects]) {
  const names = await readdir(join(root, project.folder || 'assets')).catch(() => []);
  for (const picture of picturesOf(project)) {
    // the exact name, capitals included: the web server is case-sensitive, this computer may not be
    const there = project.folder ? names.includes(picture.slice(project.folder.length)) : statSync(join(root, picture), { throwIfNoEntry: false })?.isFile();
    if (!there) throw new Error(`${project.title}: missing picture ${picture}`);
  }
}

// The other content of the site (js/site-data.js, written by the dashboard)
for (const picture of allPictures(checkSite(parseSite(await readFile(join(root, SITE_FILE), 'utf8'))))) {
  const names = await readdir(join(root, dirname(picture))).catch(() => []);
  if (!names.includes(picture.split('/').pop()) || !isLocal(picture)) throw new Error(`${SITE_FILE}: missing picture ${picture}`);
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const entry of publicEntries) {
  await cp(join(root, entry), join(output, entry), {
    recursive: true,
    filter: (source) => !mediaExtension.test(source) || isLocal(relative(root, source)),
  });
}
// The phone copies of the feed covers (tools/feed-covers.mjs): copies of a picture that changed since are left out, so the phone shows the new master.
const covers = { window: {} };
runInNewContext(await readFile(join(root, 'js/feed-covers.js'), 'utf8'), covers);
const fresh = Object.entries(covers.window.BLAN_FEED_COVERS).filter(([master, { bytes, srcset }]) => statSync(join(root, decodeURI(master)), { throwIfNoEntry: false })?.size === bytes
  && srcset.split(', ').every((one) => statSync(join(root, one.split(' ')[0]), { throwIfNoEntry: false })?.isFile()));
const sheets = Object.entries(covers.window.BLAN_FEED_SHEETS || {}).filter(([, { file, posts }]) => statSync(join(root, file), { throwIfNoEntry: false })?.isFile()
  && posts.every(([post, bytes]) => statSync(join(root, decodeURI(post)), { throwIfNoEntry: false })?.size === bytes));
await writeFile(join(output, 'js/feed-covers.js'), `window.BLAN_FEED_COVERS = ${JSON.stringify(Object.fromEntries(fresh))};\nwindow.BLAN_FEED_SHEETS = ${JSON.stringify(Object.fromEntries(sheets))};\n`);
// Small copies of the project pictures, for phones (small-copies.mjs)
await mkdir(join(output, 'small'));
const small = await smallCopies(root, (name, bytes) => writeFile(join(output, 'small', name), bytes));
await writeFile(join(output, 'js/small-copies.js'), smallScript(small));
// Which commit this site was built from: the dashboard reads it to know when a published change is really live.
await writeFile(join(output, 'version.json'), `${JSON.stringify({ commit: process.env.VERCEL_GIT_COMMIT_SHA || null })}\n`);
// The home page tells who made the site; the search pages are drawn on request (api/search.mjs), here only to see that every one can be.
await writeFile(join(output, 'index.html'), await versioned(await renderHome(html)));
const pages = await searchPages();
for (const record of pages.values()) renderSearchPage(html, record);
const dates = await pageDates();
for (const [path, at] of Object.entries(dates)) if (Number.isNaN(Date.parse(at)) || Date.parse(at) > Date.now() + 864e5) throw new Error(`content/updated.json: ${path} has no real date`);
searchSitemap(pages, dates);
await writeFile(join(output, 'robots.txt'), searchRobots);
console.log(`Blancanvas built successfully. Checked ${references.size} HTML references, made small copies of ${Object.keys(small).length} pictures.`);
