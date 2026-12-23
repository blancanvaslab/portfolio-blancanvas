import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { searchPages, renderSearchPage, searchSitemap, searchRobots, site } from '../search-pages.mjs';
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

test('placeholder notes are excluded from metadata without changing visible text', async () => {
  const pages = await searchPages([{
    slug: 'example', category: 'feed', title: 'Example', description: '',
    notes: [['Brief', 'Placeholder: write the brief here.']], files: []
  }]);
  const record = pages.get('/feed-works/example');
  assert.match(record.description, /Placeholder:/);
  assert.equal(record.searchDescription, 'Example in the Blancanvas Feed Design portfolio.');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const rendered = renderSearchPage(html, record);
  const head = rendered.split('</head>')[0];
  assert.ok(!head.includes('Placeholder:'));
  assert.ok(rendered.includes('Placeholder: write the brief here.'));
});

test('unknown and non-read routes are rejected', async () => {
  const invoke = async (method, url) => {
    let status;
    await handler({ method, url }, { writeHead: (s) => { status = s; }, end() {} });
    return status;
  };
  assert.equal(await invoke('GET', '/api/search?path=/admin'), 404);
  assert.equal(await invoke('POST', '/api/search?kind=sitemap'), 405);
});
