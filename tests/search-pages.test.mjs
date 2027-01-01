import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { searchPages, renderHome, renderSearchPage, searchSitemap, searchRobots, site, versioned } from '../search-pages.mjs';
import handler from '../api/search.mjs';

test('canonical routes are unique and sitemap excludes aliases', async () => {
  const pages = await searchPages();
  const xml = searchSitemap(pages);
  const slug = [...pages.keys()].map((k) => k.match(/^\/web-works\/([^/]+)$/)?.[1]).find(Boolean);   // any web project: the owner may remove each of them
  assert.ok(pages.has(`/web-works/${slug}`));
  assert.equal(pages.get(`/all-works/${slug}`).canonical, `/web-works/${slug}`);
  assert.ok(xml.includes(site + `/web-works/${slug}</loc>`));
  assert.ok(!xml.includes(site + `/all-works/${slug}</loc>`));
  assert.equal(pages.get(`/web-works/${slug}/homepage`).canonical, `/web-works/${slug}`);
  assert.ok(!xml.includes(site + `/web-works/${slug}/homepage</loc>`));
  assert.ok(searchRobots.includes(site + '/sitemap.xml'));
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(urls).size, urls.length);
});

test('the project list alone controls discovery', async () => {
  const pages = await searchPages([{ slug: 'test-project', category: 'web', title: 'Test', description: 'Example', files: [{ id: 'home', title: 'Home' }] }]);
  assert.ok(pages.has('/web-works/test-project/home'));
  assert.ok(!searchSitemap(pages).includes('cuthief'));
});

test('metadata escapes content and preserves home restoration', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const page = renderSearchPage(html, { title: '<Test> $&', description: '"A & B"', canonical: '/web-works', links: [['/web-works', '<Test>']] });
  assert.ok(page.includes('<title>&lt;Test&gt; $&amp;</title>'));
  assert.ok(page.includes('https://www.blancanvas.id/web-works'));
  assert.ok(page.includes('BLANCANVAS_HOME_META'));
  assert.ok(!page.includes('<title><Test>'));
});

test('the scripts with the content are sent with the version of their content, so no old copy is used', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8'), pages = await searchPages(), path = [...pages.keys()].find((k) => /^\/web-works\/[^/]+$/.test(k));
  const ask = (path) => new Promise((done) => handler({ method: 'GET', url: `/api/search?path=${path}` }, { writeHead() {}, end: done }));
  for (const page of [await versioned(await renderHome(html)), await ask('/id'), await ask(path), await ask(`/id${path}`)]) for (const file of ['feed-files', 'projects-data', 'site-data', 'content', 'lang']) assert.match(page, new RegExp(`<script src="js/${file}\\.js\\?v=[0-9a-f]{10}">`));
});

test('every page has an English and an Indonesian address, each in one language and naming the other', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8'), pages = await searchPages(), xml = searchSitemap(pages);
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(site.length)), en = urls.filter((u) => !/^\/id(\/|$)/.test(u));
  assert.deepEqual(urls.filter((u) => !en.includes(u)).sort(), en.map((u) => (u === '/' ? '/id' : `/id${u}`)).sort());
  const draw = async (path) => (['/', '/id'].includes(path) ? renderHome(html, path === '/id' ? 'id' : 'en') : renderSearchPage(html, pages.get(path)));
  for (const path of en) for (const [at, lang] of [[path, 'en'], [path === '/' ? '/id' : `/id${path}`, 'id']]) {
    const page = await draw(at), of = (l) => page.match(new RegExp(`hreflang="${l}" href="([^"]*)"`))[1].slice(site.length);
    assert.match(page, new RegExp(`<html lang="${lang}"`)); assert.ok(page.includes(`<link rel="canonical" href="${site}${at}">`), at);
    assert.deepEqual([of('en'), of('id'), of('x-default')], [path, path === '/' ? '/id' : `/id${path}`, path]);
    assert.ok(!page.includes('undefined'), at);
  }
  for (const [path, title, own] of [['/feed-works', 'Instagram Feed Design', 'A Feed of Ideas.'], ['/id/feed-works', 'Jasa Desain Feed Instagram', 'Feed Penuh Ide.'], ['/id/web-works', 'Jasa Pembuatan Website', 'Website yang punya cerita']]) {
    const page = await draw(path);
    assert.ok(page.includes(`<title>${title} · Blancanvas</title>`)); assert.ok(page.includes(`cf-title">${own}</h1>`));
    assert.equal(/href="\/feed-works\//.test(page), path === '/feed-works', 'links stay in the language');
  }
  const home = await draw('/id'), meta = JSON.parse(home.match(/BLANCANVAS_HOME_META=(\[.*?\]);<\/script>/)[1]);
  assert.ok(home.includes('<title>Blancanvas — Portofolio Desain Grafis &amp; Web</title>'));
  assert.equal(meta[0], 'Blancanvas — Graphic & Web Design Portfolio');   // set as text, so without &amp;
  // the English words go along, for the scripts of the page (js/lang.js)
  const sent = JSON.parse(home.match(/BLANCANVAS_SENT=(\[.*?\]);<\/script>/)[1]);
  assert.ok(sent.length > 20 && sent.every(([id, was]) => id && was));
});

test('sample text is never sent', async () => {
  const pages = await searchPages([{
    slug: 'example', category: 'feed', title: 'Example', description: '',
    notes: [['Brief', 'Placeholder: write the brief here.']], files: []
  }]);
  const record = pages.get('/feed-works/example');
  assert.equal(record.description, 'Example in the Blancanvas Feed Design portfolio.');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const rendered = renderSearchPage(html, record);
  assert.ok(!rendered.includes('Placeholder:'));
});

test('a page is sent with the words of its designs and says who made it', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const data = (page) => JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const pages = await searchPages([{ slug: 'a', category: 'feed', title: 'A </script>', description: '', sector: 'Coffee', tools: ['Figma'], cover: 'post-01',
    files: [{ id: 'post-01', title: 'Post 01', headline: 'Two cups', asset: 'assets/projects/a/FEED%2001.jpg', notes: [['The idea', 'Coffee for <two>.'], ['The challenge', 'Placeholder: write']] }] }]);
  const page = renderSearchPage(html, pages.get('/feed-works/a'));
  assert.ok(page.includes('<h2>Two cups</h2><p>Coffee for &lt;two&gt;.</p></section>'));
  assert.ok(page.includes('Industry: Coffee. Made with Figma.'));
  const graph = data(page), person = graph.find((x) => x['@type'] === 'Person'), work = graph.find((x) => x['@type'] === 'CreativeWork');
  assert.equal(work.name, 'A </script>'); assert.equal(work.creator['@id'], person['@id']); assert.equal(work.image, `${site}/assets/projects/a/FEED%2001.jpg`);
  assert.deepEqual(data(renderSearchPage(html, pages.get('/feed-works'))).at(-1).hasPart.map((w) => w.url), [`${site}/feed-works/a`]);
  assert.ok(data(await renderHome(html)).some((x) => x['@type'] === 'Person' && x.sameAs.length));
});

test('a project has one address, and only published ones are found', async () => {
  const feed = (slug) => ({ slug, category: 'feed', title: slug, description: 'Example', files: [{ id: 'post-01', title: 'Post 01' }] });
  const pages = await searchPages([feed('fresli-juice'), feed('other')]);
  assert.match(pages.get('/feed-works/fresli-juice').title, /^fresli-juice · /);
  for (const path of ['/feed-works/fresli-juice', '/feed-works/fresli-juice/post-01', '/all-works/fresli-juice']) assert.equal(pages.get(path).canonical, '/feed-works/fresli-juice');
  for (const page of ['/feed-works', '/all-works']) assert.deepEqual(pages.get(page).links.map((l) => l[0]), ['/feed-works/fresli-juice', '/feed-works/other']);
  assert.equal(searchSitemap(pages).match(/fresli-juice/g).length, 2);   // English and Indonesian
  assert.equal((await searchPages([feed('other')])).has('/feed-works/fresli-juice'), false);   // archived or removed: not in the published list
  const { rewrites, trailingSlash } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(trailingSlash, false);
  const mixed = await searchPages([feed('same'), { ...feed('same'), id: 'w', category: 'web', allSlug: 'w' }]);
  assert.deepEqual(mixed.get('/all-works').links.map((l) => l[0]), ['/feed-works/same', '/web-works/same']);
  assert.equal(mixed.get('/all-works/w').canonical, '/web-works/same');
  assert.ok(rewrites.filter((r) => /^\/(id|\w+-works)/.test(r.source)).every((r) => r.destination.startsWith('/api/search')));   // every address is checked, so an unknown one is a 404
});

test('the sitemap tells when a page changed, and nothing when that is not known', async () => {
  const pages = await searchPages(), xml = searchSitemap(pages, { '/': '2026-12-29T08:59:44Z', '/feed-works': 'kemarin' });
  assert.ok(xml.includes(`<loc>${site}/</loc><lastmod>2026-12-29T08:59:44.000Z</lastmod>`));
  assert.equal(xml.match(/<lastmod>/g).length, 1);
  const { pageDates } = await import('../search-pages.mjs'), dates = await pageDates(), real = searchSitemap(pages, dates);
  assert.equal(real.match(/<lastmod>/g).length, real.match(/<loc>/g).length, 'every page has a date');
});

test('unknown and non-read routes are rejected', async () => {
  const invoke = async (method, url) => {
    let status;
    await handler({ method, url }, { writeHead: (s) => { status = s; }, end() {} });
    return status;
  };
  assert.equal(await invoke('GET', '/api/search?path=/admin'), 404);
  assert.equal(await invoke('GET', '/api/search?path=/id/admin'), 404);
  assert.equal(await invoke('GET', '/api/search?path=/id'), 200);
  assert.equal(await invoke('POST', '/api/search?kind=sitemap'), 405);
});
