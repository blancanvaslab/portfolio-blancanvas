/* Indexing from start to end, with stand-ins for the site, Google and IndexNow. Nothing here reaches the internet. */
import test, { after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = 'https://www.blancanvas.id', LONG = 'kata '.repeat(45);
const page = (path, about = LONG, more = '') => `<html><head><title>${path === '/' ? 'Blancanvas' : `Judul ${path} · Blancanvas`}</title><meta name="description" content="Tentang ${path}"><link rel="canonical" href="${SITE}${path}">${more}</head><body><p>Bingkai yang sama</p><div class="cat-view"><header class="x"><h1>J</h1><p>${about}</p></header><ul><li>a</li></ul></div></body></html>`;
const WORK = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite"},{"@type":"CreativeWork"}]}</script>';
const web = { pages: { '/': page('/', LONG, WORK), '/feed-works': page('/feed-works', 'Placeholder: write'), '/feed-works/a': page('/feed-works/a', LONG, WORK), '/feed-works/b': page('/feed-works/b') }, lost: [], robots: 'User-agent: *\n\nUser-agent: GPTBot\nDisallow: /feed-works/b\n', states: {}, quota: false, now: 202, sent: [], maps: 0, asked: 0 };
const server = createServer(async (req, res) => {
  let body = ''; for await (const p of req) body += p;
  const say = (code, out, type = 'text/html') => { res.writeHead(code, { 'content-type': type }); res.end(typeof out === 'string' ? out : JSON.stringify(out)); };
  if (req.url === '/token') { assert.match(body, /jwt-bearer/); return say(200, { access_token: 't', expires_in: 3600 }); }
  if (req.url === '/inspect') { web.asked++; const u = JSON.parse(body).inspectionUrl; return web.quota ? say(429, {}) : say(200, { inspectionResult: { inspectionResultLink: 'https://search.google.com/x', indexStatusResult: web.states[u.slice(SITE.length)] || { verdict: 'NEUTRAL', coverageState: 'Discovered - currently not indexed' } } }); }
  if (req.url.startsWith('/maps/')) { assert.equal(req.method, 'PUT'); web.maps++; return say(200, ''); }
  if (req.url === '/indexnow') { web.sent.push(JSON.parse(body).urlList); return say(web.now, ''); }
  if (req.url === '/sitemap.xml') return Object.keys(web.pages).length ? say(200, Object.keys(web.pages).map((p) => `<loc>${SITE}${p}</loc>`).join('')) : say(500, '');
  if (req.url === '/robots.txt') return say(200, web.robots);
  return web.pages[req.url] && !web.lost.includes(req.url) ? say(200, web.pages[req.url]) : say(404, 'x');
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
after(() => { server.closeAllConnections(); server.close(); });
const at = `http://127.0.0.1:${server.address().port}`, { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
for (const k of ['VERCEL', 'BLOB_READ_WRITE_TOKEN', 'BLOB_STORE_ID', 'GOOGLE_SERVICE_ACCOUNT']) delete process.env[k];
Object.assign(process.env, { ADMIN_DATA_DIR: await mkdtemp(join(tmpdir(), 'blan-index-')), ADMIN_DATA_KEY: 'k'.repeat(40), LIVE_URL: at, INDEXING_TOKEN_URL: `${at}/token`, INDEXING_INSPECT_URL: `${at}/inspect`, INDEXING_SITEMAPS_URL: `${at}/maps`, INDEXING_INDEXNOW_URL: `${at}/indexnow` });
const run = await import('../admin/server/indexing/run.mjs');
const { shutOut } = await import('../admin/server/indexing/pages.mjs');
const finish = async () => { let v; for (let i = 0; i < 30; i++) { v = run.view(await run.advance()); if (v.run.state !== 'running') return v; } throw new Error('never done'); };
const of = (v, path) => v.pages.find((p) => p.url === SITE + path);

test('every page is looked at; without the Google key the rest still works', async () => {
  await run.start();
  await assert.rejects(run.start(), { status: 409 });
  const v = await finish();
  assert.equal(v.run.state, 'done'); assert.equal(v.connected, false); assert.equal(v.pages.length, 4);
  assert.deepEqual([of(v, '/').title, of(v, '/feed-works/a').title], ['Beranda', 'Judul /feed-works/a']);
  assert.equal(of(v, '/').google.state, 'off'); assert.match(of(v, '/').google.link, /search-console\/inspect\?resource_id=/);
  assert.deepEqual([of(v, '/feed-works/a').aeo.state, of(v, '/feed-works/a').geo.state], ['ok', 'ok']);
  assert.match(of(v, '/feed-works').aeo.text, /2 kata|3 kata/); assert.match(of(v, '/feed-works').aeo.text, /Placeholder/);
  assert.equal(of(v, '/feed-works').geo.state, 'lack');
  assert.equal(of(v, '/feed-works/b').geo.state, 'failed'); assert.match(of(v, '/feed-works/b').geo.text, /GPTBot/);
  assert.equal(web.sent[0].length, 4); assert.equal(web.asked + web.maps, 0);
  assert.ok(!JSON.stringify(v).includes('User-agent'));
});

test('with the key: the sitemap is handed in, each status is told apart, and unchanged pages are not sent again', async () => {
  process.env.GOOGLE_SERVICE_ACCOUNT = JSON.stringify({ client_email: 'a@b.c', private_key: privateKey });
  web.states = { '/': { verdict: 'PASS', coverageState: 'Submitted and indexed', lastCrawlTime: '2026-12-01T00:00:00Z' }, '/feed-works/b': { verdict: 'NEUTRAL', coverageState: 'Excluded by ‘noindex’ tag' } };
  web.sent = [];
  await run.start();
  const v = await finish();
  assert.deepEqual(['/', '/feed-works/a', '/feed-works/b'].map((p) => of(v, p).google.state), ['ok', 'wait', 'failed']);
  assert.equal(web.maps, 1); assert.equal(v.sitemap.state, 'ok');
  assert.equal(web.sent.length, 0); assert.equal(of(v, '/').bing.state, 'same');
});

test('a failure names the page and the reason, and only the pages not in order are looked at again', async () => {
  web.pages['/feed-works/a'] = page('/feed-works/a', `${LONG} baru`, WORK); web.lost = ['/feed-works/b']; web.now = 429;
  await run.start();
  let v = await finish();
  assert.match(of(v, '/feed-works/b').aeo.text, /HTTP 404/); assert.equal(of(v, '/feed-works/b').fixes.filter((f) => /Projects apakah/.test(f)).length, 1); assert.deepEqual(of(v, '/').fixes, []); assert.equal(of(v, '/feed-works/b').bing.state, 'failed');
  assert.equal(of(v, '/feed-works/a').bing.state, 'failed'); assert.match(of(v, '/feed-works/a').bing.text, /Terlalu banyak/);
  web.lost = []; web.now = 200; web.sent = []; web.asked = 0; web.maps = 0; web.quota = true;
  await run.recheck();
  await assert.rejects(run.recheck(), { status: 409 });
  v = await finish();
  assert.deepEqual(web.sent.map((l) => [...l].sort()), [[`${SITE}/feed-works/a`, `${SITE}/feed-works/b`]]); assert.equal(web.maps, 0);
  assert.ok(!v.run.urls.includes(`${SITE}/`)); assert.equal(web.asked, v.run.urls.length);
  assert.equal(of(v, '/feed-works/a').bing.state, 'ok'); assert.match(of(v, '/feed-works/a').google.text, /Kuota/);
  web.quota = false;
});

test('once a day by itself: not sooner, not twice, and a page that got indexed leaves the list', async () => {
  const id = run.view(await run.recheck(true)).run.id;
  assert.notEqual(run.view(await run.status()).run.state, 'running');   // everything was looked at just now
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 25 * 36e5 });
  try {
    web.states['/feed-works/a'] = { verdict: 'PASS', coverageState: 'Submitted and indexed' };
    const s = run.view(await run.recheck(true));
    assert.notEqual(s.run.id, id); assert.equal(s.run.by, 'daily');
    assert.equal(run.view(await run.recheck(true)).run.id, s.run.id);
    const v = await finish();
    assert.equal(of(v, '/feed-works/a').google.state, 'ok');
    assert.equal(run.view(await run.recheck(true)).run.id, s.run.id);
  } finally { mock.timers.reset(); }
  await run.recheck();
  assert.ok(!(await finish()).run.urls.includes(`${SITE}/feed-works/a`));
});

test('after a publish: the changed pages, the removed one too, also when a run is busy', async () => {
  const p = (slug, title = slug) => ({ id: `feed-${slug}`, category: 'feed', slug, title }), before = { projects: [p('a'), p('b')], site: {} }, next = { projects: [p('a', 'baru')], site: {} };
  delete web.pages['/feed-works/b']; web.sent = [];
  await run.start(); await run.advance();
  await run.afterPublish(before, before);
  await run.afterPublish(before, next);
  assert.equal(run.view(await run.status()).waiting, 8);
  let v = await finish();
  assert.equal(v.run.by, 'publish'); assert.equal(v.waiting, 0);
  assert.deepEqual(v.run.urls, [`${SITE}/feed-works/a`, `${SITE}/feed-works`]);   // the Indonesian ones are not on this small site
  assert.ok(web.sent.at(-1).includes(`${SITE}/feed-works/b`)); assert.equal(of(v, '/feed-works/b'), undefined);
});

test('stopping, an unreadable sitemap, and two tabs at once', async () => {
  await run.start(); await run.advance(); await run.stop();
  assert.equal((await run.advance()).run.state, 'stopped');
  const keep = web.pages; web.pages = {};
  await run.start();
  const v = await finish();
  assert.equal(v.run.state, 'failed'); assert.match(v.run.error, /sitemap/);
  web.pages = keep; web.maps = 0;
  await run.start();
  await Promise.all([run.advance(), run.advance()]);
  assert.equal(web.maps, 1);
  assert.equal((await finish()).run.state, 'done');
});

test('every failure comes with what to do about it', async () => {
  const { fixOf } = await import('../admin/server/indexing/fixes.mjs');
  const { readFile } = await import('node:fs/promises');
  const [pages, google, now, job] = await Promise.all(['pages', 'google', 'indexnow', 'run'].map((f) => readFile(new URL(`../admin/server/indexing/${f}.mjs`, import.meta.url), 'utf8')));
  const texts = [...`${google}${now}`.matchAll(/(?:refuse\(|\? |: |\['failed', )(['`])([A-Z][^'`]{12,})\1/g), ...pages.matchAll(/(?:broken\(|\? |: |text: )(['`])((?:Halaman|Alamat|Diblokir)[^'`]*)/g), ...job.matchAll(/(['`])(T(?:erjadi kesalahan|idak dikirim)[^'`]*)/g)].map((m) => m[2].replace('${res.status}', '404')).filter((t) => !/^Bearer/.test(t));
  assert.ok(texts.length > 25, `${texts.length} reasons found`);
  const none = 'x', own = fixOf('aeo', none);
  for (const t of texts) assert.ok(fixOf('google', t) !== fixOf('google', none), `no advice for: ${t}`);
  assert.match(own, /developer/);
  assert.match(fixOf('aeo', 'Halaman tidak bisa dibuka (HTTP 404)'), /Projects/); assert.match(fixOf('aeo', 'Halaman tidak bisa dibuka (HTTP 503)'), /beberapa menit/);
  assert.match(fixOf('google', 'Google tidak menemukan halaman ini (404)'), /Request indexing/);
  assert.match(fixOf('google', 'Halaman ini dialihkan ke alamat lain', true), /bacaan lamanya.*Request indexing/); assert.match(fixOf('google', 'Halaman ini dialihkan ke alamat lain'), /developer/);
  assert.match(fixOf('geo', 'Diblokir untuk GPTBot'), /kode website/);
});

test('dates: only the changed pages move, and a page that is gone loses its date', async () => {
  const { datesAfter } = await import('../admin/server/indexing/dates.mjs');
  const p = (slug, title = slug) => ({ id: `feed-${slug}`, category: 'feed', slug, title }), site = {}, old = '2026-01-01T00:00:00Z', at = '2026-02-02T00:00:00Z';
  const dates = { '/': old, '/feed-works': old, '/web-works': old, '/feed-works/a': old, '/feed-works/b': old, '/feed-works/c': old };
  assert.deepEqual(datesAfter(dates, { projects: [p('a'), p('b'), p('c')], site }, { projects: [p('a', 'baru'), p('c')], site }, at), { '/': old, '/web-works': old, '/feed-works/c': old, ...Object.fromEntries(['/feed-works', '/all-works', '/feed-works/a'].flatMap((x) => [[x, at], [`/id${x}`, at]])) });
  assert.deepEqual(datesAfter(dates, { projects: [p('a'), p('b'), p('c')], site }, { projects: [p('c'), p('b'), p('a')], site }, at), dates);
});

test('robots.txt: a robot follows its own group, and the longest rule wins', () => {
  const r = 'User-agent: *\nDisallow: /a\nAllow: /a/b\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /*.pdf$\n';
  assert.deepEqual([shutOut(r, 'Bingbot', '/a/c'), shutOut(r, 'Bingbot', '/a/b/c'), shutOut(r, 'ClaudeBot', '/a/c'), shutOut(r, 'GPTBot', '/x.pdf'), shutOut(r, 'GPTBot', '/x.pdf/y'), shutOut('', 'GPTBot', '/')], [true, false, false, true, false, false]);
});
