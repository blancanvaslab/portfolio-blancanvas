/* The dashboard from end to end, over real HTTP, with the storage in a temporary folder and a GitHub that lives in memory. Nothing here reaches the internet. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { deflateSync, crc32 } from 'node:zlib';
import { runInNewContext } from 'node:vm';
import { TOTP, Secret } from 'otpauth';
import { isPublic, stills } from '../admin/server/shot.mjs';
import { fakeGitHub } from './helpers/fake-github.mjs';
import { SITE_FILE, checkSite, parseSite, serializeSite } from '../admin/server/site.mjs';
import { checkEntry, DATA_FILE, checkPortfolio, parse, parseArchive, serialize, serializeArchive } from '../admin/server/portfolio.mjs';

const root = new URL('..', import.meta.url), read = (p) => readFile(new URL(p, root), 'utf8');
const dir = await mkdtemp(join(tmpdir(), 'blan-admin-'));
const secret = () => randomBytes(24).toString('hex'), TOKEN = secret(), PASSWORD = `uji ${secret()}`;
// a fixed copy of the projects: the owner's own data changes with every publish and must never decide whether these tests pass
const SITE = { contact: { email: 'halo@contoh.id', whatsapp: '+62 812-0000-1111', socials: [{ name: 'Instagram', handle: '@contoh', url: 'https://www.instagram.com/contoh/' }], location: 'Madiun', timezone: 'Asia/Jakarta', timeLabel: 'WIB', tr: {} }, experience: { jobs: [{ company: 'Studio Uji', role: 'Designer', period: '01,24 - 03,25', art: 'ui', about: 'Made things.', skills: ['Drawing', 'UI'], address: '' }], tr: { Drawing: 'Menggambar', 'Made things.': 'Membuat banyak hal.' } },
  brief: { services: [{ name: 'Poster', line: 'Big ones.', icon: 'poster', deliverables: ['One file'], packages: false, imgs: ['a', 'b', 'c'].map((n) => `assets/services/brief/${n}.webp`), look: 'feed', concept: true }], packages: [{ name: 'Basic', line: 'Six', includes: ['6 posts'] }], tr: { 'Big ones.': 'Yang besar.' } },
  about: { note: 'Hi there.', body: 'I like *posters* a lot.', name: 'Nama Uji', role: 'Designer', tr: { 'I like *posters* a lot.': 'Aku suka *poster*.' } } };
const gh = await fakeGitHub({ [SITE_FILE]: serializeSite(SITE), [DATA_FILE]: await read('tests/helpers/projects-data.js'), 'content/archive.json': serializeArchive({ version: 1, projects: [] }), 'js/other.js': 'one' });
Object.assign(process.env, { ADMIN_DATA_DIR: dir, ADMIN_DATA_KEY: secret(), ADMIN_SESSION_SECRET: secret(), ADMIN_SETUP_TOKEN: TOKEN, GITHUB_TEST_TOKEN: 'test-token', GITHUB_API_URL: gh.url, GITHUB_RAW_URL: `${gh.url}/raw`, LIVE_URL: gh.url });
for (const k of ['VERCEL', 'BLOB_READ_WRITE_TOKEN', 'BLOB_STORE_ID', 'ADMIN_REQUIRED_CHECKS']) delete process.env[k];
const { default: handler } = await import('../api/admin.mjs');
const store = await import('../admin/server/store.mjs');
const server = createServer(handler);
let site, cookie = '', shared;
before(async () => { await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); site = `http://127.0.0.1:${server.address().port}`; });
after(async () => { server.closeAllConnections(); server.close(); await gh.close(); });

async function call(act, body, { headers = {}, raw = false, keep = true } = {}) {
  const res = await fetch(`${site}/api/admin?do=${act}`, body === undefined ? { headers: { cookie, ...headers } } : { method: 'POST', headers: { cookie, origin: site, 'x-admin': '1', ...headers }, body: raw ? body : JSON.stringify(body) });
  const set = res.headers.getSetCookie()[0];
  if (set && keep) cookie = set.split(';')[0];
  const type = res.headers.get('content-type');
  return { status: res.status, set, headers: res.headers, body: type.startsWith('application/json') ? await res.json() : type.startsWith('image/') ? Buffer.from(await res.arrayBuffer()) : await res.text() };
}
const ok = async (...a) => { const r = await call(...a); assert.equal(r.status, 200, JSON.stringify(r.body)?.slice(0, 300)); return r.body; };
const code = (step = 0) => new TOTP({ secret: Secret.fromBase32(shared) }).generate({ timestamp: Date.now() + step * 30000 });
const forget = () => store.update('attempts', () => []);
function png(w, h, tone) {   // a real, tiny picture of any size
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.alloc((w + 1) * h, tone))), chunk('IEND', Buffer.alloc(0))]);
}
const upload = async (w, h, tone) => { const u = await ok('upload', png(w, h, tone), { raw: true }); return { key: u.key, w: u.w, h: u.h }; };
const item = async (id) => (await ok('list')).projects.find((p) => p.id === id);
async function turn(until, n = 12) { let j; for (let i = 0; i < n; i++) { j = (await ok('advance', {})).job; if (until(j)) return j; } return j; }
const is = (...s) => (j) => s.includes(j.state) && (j.state !== 'confirm' || j.others);

test('texts without an Indonesian version are named, picture by picture; the name of the project is not', async () => {
  const { withoutId } = await import('../admin/server/portfolio.mjs');
  const entry = { title: 'Klien', description: 'All  of it', remarks: '', posts: ['b.png', 'a.png'], details: { 'a.png': { headline: 'Matcha Whisp', spark: 'One' }, 'b.png': { headline: 'Two', magic: ' ' } }, tr: { 'All of it': 'Semuanya', 'Matcha Whisp': 'Matcha Whisp', Two: ' ' } };
  assert.deepEqual(withoutId(entry), [{ file: 'b.png', fields: ['Judul'] }, { file: 'a.png', fields: ['The Idea'] }]);
  assert.deepEqual(withoutId({ title: 'Web', description: 'Hi', files: [] }), [{ file: '', fields: ['Deskripsi'] }]);
});

test('nothing is open before the owner exists, and the setup asks for its own code', async () => {
  for (const act of ['list', 'project&id=feed-circle-phones', 'section&name=contact', 'job', 'indexing', 'image&key=x', 'preview&id=feed-circle-phones', 'preview&id=site.contact']) assert.equal((await call(act)).status, 401, act);
  for (const act of ['save', 'save-section', 'archive', 'restore', 'delete', 'undelete', 'discard', 'keep', 'publish', 'advance', 'confirm', 'retry', 'cancel', 'indexing-start', 'indexing-advance', 'indexing-stop', 'upload', 'shot', 'warm', 'logout']) assert.equal((await call(act, {})).status, 401, act);
  assert.equal((await call('session')).body.setup, true);
  assert.equal((await call('setup-start', { token: 'salah', password: PASSWORD })).status, 401);
  assert.equal((await call('setup-start', { token: TOKEN, password: 'pendek' })).status, 400);
  assert.equal((await call('login', { username: 'alfianrhmnsyah', password: PASSWORD, code: '000000' })).status, 401);
  await forget();
});

let recovery;
test('setup: password, QR, one valid code, recovery codes once; then it is closed', async () => {
  const s = await ok('setup-start', { token: TOKEN, password: PASSWORD });
  assert.match(s.qr, /^data:image\/png;base64,/);
  shared = s.secret.replace(/ /g, '');
  assert.ok(!Buffer.from(s.ticket).toString().includes(shared));
  assert.equal((await call('setup-finish', { token: TOKEN, ticket: s.ticket, code: '12' })).status, 401);
  const done = await call('setup-finish', { token: TOKEN, ticket: s.ticket, code: code(-1) });
  assert.equal(done.status, 200);
  recovery = done.body.recovery;
  assert.equal(new Set(recovery).size, 10);
  assert.match(done.set, /HttpOnly/i); assert.match(done.set, /SameSite=Strict/i);
  assert.equal((await call('session')).body.owner, 'alfianrhmnsyah');
  assert.equal((await call('setup-start', { token: TOKEN, password: PASSWORD })).status, 403);
  assert.equal((await call('setup-finish', { token: TOKEN, ticket: s.ticket, code: code() })).status, 403);
  // what is stored gives nothing away
  for (const f of await readdir(join(dir, 'state'))) { const raw = (await readFile(join(dir, 'state', f))).toString('latin1'); for (const x of [shared, PASSWORD, recovery[0], 'alfianrhmnsyah']) assert.ok(!raw.includes(x), f); }
  const owner = await store.load('owner');
  assert.ok(owner.password.startsWith('scrypt$131072$') && !JSON.stringify(owner).includes(PASSWORD) && !JSON.stringify(owner).includes(recovery[0]));
});

test('sign-in needs name, password and code; a code works once; tries are limited, also at the same moment', async () => {
  const good = { username: 'alfianrhmnsyah', password: PASSWORD }, old = cookie;
  await ok('logout', {});
  cookie = old; assert.equal((await call('list')).status, 401, 'a signed-out cookie is worthless'); cookie = '';
  const now = code();
  assert.equal((await call('login', { ...good, password: 'salah sekali ya', code: now })).status, 401);
  assert.equal((await call('login', { ...good, username: 'orang', code: now })).status, 401);
  assert.equal((await call('login', { ...good, code: '' })).status, 401);
  const used = code();
  await ok('login', { ...good, code: used });
  const again = await call('login', { ...good, code: used }, { keep: false });
  assert.equal(again.status, 401, 'the same code twice');
  assert.equal((await ok('login', { ...good, code: recovery[0].toLowerCase() })).recoveryLeft, 9);
  assert.equal((await call('login', { ...good, code: recovery[0] }, { keep: false })).status, 401);
  await forget();
  const many = await Promise.all(Array.from({ length: 9 }, () => call('login', { ...good, code: '111111' }, { keep: false })));
  assert.deepEqual(many.map((r) => r.status).sort(), [401, 401, 401, 401, 401, 429, 429, 429, 429]);
  assert.equal((await call('login', { ...good, code: code(1) }, { keep: false })).status, 429, 'even the right code waits');
  await forget();
});

test('requests from another site or another address are refused', async () => {
  assert.equal((await call('archive', { id: 'x' }, { headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('archive', { id: 'x' }, { headers: { 'x-admin': '' } })).status, 403);
  assert.equal((await call('session', undefined, { headers: { 'x-forwarded-host': 'www.blancanvas.id' } })).status, 404);
  const page = await call('page');
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
});

const gallery = (category, slug, extra = {}) => ({ category, slug, title: `Uji ${slug}`, sector: 'Test', folder: 'assets/projects/new/', cover: '', posts: [], sizes: {}, spark: 'Because', mess: '', magic: '', tools: ['Adobe Photoshop'], remarks: '', details: {}, tr: { Because: 'Karena' }, ...extra });
const load = (html) => { const c = { }; c.window = c; const [, json] = html.match(/<script>window\.BLAN_PORTFOLIO = (.*?);<\/script>/s); c.BLAN_PORTFOLIO = JSON.parse(json); return c; };
const pages = async (c) => { for (const f of ['js/feed-files.js', 'js/content.js']) runInNewContext(await read(f), c); return c.BLAN; };

test('pictures grouped in the dashboard are one carousel on the site', async () => {
  const names = ['c.png', 'a.png', 'b.png'], uploads = {}; for (const [i, n] of names.entries()) uploads[n] = await upload(1080, 1350, 40 + i);
  const entry = gallery('feed', 'uji-carousel', { posts: names, carousels: [['a.png', 'b.png']], cover: 'c.png', sizes: Object.fromEntries(names.map((n) => [n, [1080, 1350]])), details: { 'a.png': { headline: 'Swipe' } } });
  const { id } = await ok('save', { entry, uploads });
  assert.deepEqual((await ok(`project&id=${id}`)).entry.carousels, [['a.png', 'b.png']]);
  const p = (await pages(load(await ok(`preview&id=${id}&view=detail`)))).catalog.projects.find((x) => x.id === id);
  assert.deepEqual([...p.files].map((f) => [f.file, f.slide ?? 0, f.slides ?? 0]), [['c.png', 0, 0], ['a.png', 1, 2], ['b.png', 2, 2]]);
  for (const carousels of [[['a.png']], [['b.png', 'a.png']], [['c.png', 'b.png']], [['x.png', 'a.png']], [['a.png', 'b.png'], ['a.png', 'b.png']]]) assert.equal((await call('save', { entry: { ...entry, slug: 'uji-salah', carousels }, uploads })).status, 400, JSON.stringify(carousels));
  assert.equal((await call('save', { entry: { ...gallery('story', 'uji-salah'), posts: names, carousels: [['a.png', 'b.png']] }, uploads })).status, 400, 'a feed only');
  await ok('discard', { id });
});

test('feed, story and web: save, edit, preview, and nothing public before publishing', async () => {
  const start = gh.refs.develop, names = ['FEED 02.png', 'FEED 10.png', 'FEED 01.png'];
  for (const category of ['feed', 'story']) {
    const uploads = {}; for (const [i, n] of names.entries()) uploads[n] = await upload(1080, category === 'feed' ? 1350 : 1920, i + (category === 'feed' ? 1 : 5));
    const entry = gallery(category, `uji-${category}`, { posts: names, cover: 'FEED 10.png', sizes: Object.fromEntries(names.map((n) => [n, [uploads[n].w, uploads[n].h]])), type: 'challenge', ...(category === 'feed' ? { live: 'https://www.instagram.com/p/uji/' } : {}),
      details: { 'FEED 02.png': category === 'feed' ? { headline: 'Two', description: 'One paragraph', spark: 'S', mess: 'M', magic: '' } : { headline: 'Two', description: 'One paragraph', tools: [] } } });
    const one = await ok('save', { entry, uploads });
    assert.equal(one.id, `${category}-uji-${category}`);
    const back = await ok(`project&id=${one.id}`);
    assert.equal(back.entry.folder, `assets/projects/${category}-uji-${category}/`);
    assert.deepEqual((await call(`image&key=${uploads['FEED 01.png'].key}`)).body.subarray(0, 4), Buffer.from('89504e47', 'hex'));
    assert.equal((await call('save', { id: one.id, rev: 0, entry: back.entry, uploads })).status, 409, 'an older tab does not overwrite');
    await ok('save', { id: one.id, rev: one.rev, entry: { ...back.entry, title: 'Judul baru' }, uploads });
    const b = await pages(load(await ok(`preview&id=${one.id}&view=detail`)));
    const p = b.catalog.projects.find((x) => x.id === one.id);
    assert.equal(p.live, category === 'feed' ? 'https://www.instagram.com/p/uji/' : '', 'the link is optional'); assert.equal(p.title, 'Judul baru'); assert.equal(p.stamp, 'Design Challenge');
    assert.equal(p.files.length, 3, 'a cover that is also in the gallery is there once');
    assert.equal(p.files.find((f) => f.id === p.cover).file, 'FEED 10.png');
    assert.deepEqual([p.files[0].file, p.files[0].headline], ['FEED 02.png', 'Two'], 'the order is the one that was chosen by hand');
    assert.equal(p.files[0].description, 'One paragraph');
    assert.deepEqual(JSON.parse(JSON.stringify(p.files[0].notes)), category === 'feed' ? [['The idea', 'S'], ['The challenge', 'M']] : [], 'every text that is filled in is shown, next to the description');
    assert.ok(p.files.every((f) => f.asset.startsWith('/api/admin?do=image&key=')));
    assert.deepEqual([...new Set(p.files.map((f) => `${f.width}x${f.height}`))], [category === 'feed' ? '1080x1350' : '1080x1920']);
  }
  const uploads = { 'homepage.png': await upload(1280, 800, 9), 'full-page.png': await upload(1280, 3000, 10) }, asset = (n) => `assets/projects/uji-web/${n}`;
  const web = { category: 'web', slug: 'uji-web', title: 'Uji Web', live: 'https://example.com/', description: 'A site', tr: {}, files: [['homepage', 'homepage.png', 800], ['full-page', 'full-page.png', 3000]].map(([id, n, h]) => ({ id, title: id, asset: asset(n), thumb: asset(n), tw: 1280, alt: 'x', width: 1280, height: h })),
    chapter: { kind: 'Website', deco: '', bg: '#ffffff', accent: '#000000', ink: '#000000', desc: '', url: 'https://example.com/', mode: 'live', thumb: 'assets/x.webp', shot: 'assets/x.webp' } };
  const w = await ok('save', { entry: web, uploads });
  const b = await pages(load(await ok(`preview&id=${w.id}&view=home`)));
  assert.equal(b.chapters.projects.at(-1).desc, 'A site');
  assert.match(b.chapters.projects.at(-1).thumb, /^\/api\/admin\?do=image/);
  assert.equal(gh.refs.develop, start); assert.equal(gh.refs.main, start);
  for (const p of (await ok('list')).projects.filter((x) => x.slug.startsWith('uji-'))) { assert.equal(p.status, 'draft'); assert.equal(p.change, 'new'); }
});

test('one project in three categories: the same slug, separate folders and addresses', async () => {
  const made = [];
  for (const category of ['feed', 'story']) {
    const uploads = { '01.png': await upload(1080, 1350, category === 'feed' ? 21 : 22) };
    const { id } = await ok('save', { entry: gallery(category, 'uji-kembar', { posts: ['01.png'], cover: '01.png', sizes: { '01.png': [1080, 1350] } }), uploads });
    assert.equal(id, `${category}-uji-kembar`); made.push((await ok(`project&id=${id}`)).entry);
  }
  const web = { category: 'web', slug: 'uji-kembar', title: 'Uji', live: 'https://example.com/', description: '', tr: {}, files: [{ id: 'homepage', title: 'Homepage', asset: 'assets/projects/uji-kembar/homepage.png', thumb: 'assets/projects/uji-kembar/homepage.png', tw: 1280, alt: 'x', width: 1280, height: 800 }] };
  const { id } = await ok('save', { entry: web, uploads: { 'homepage.png': await upload(1280, 800, 23) } }); made.push((await ok(`project&id=${id}`)).entry);
  assert.deepEqual(made.map((p) => p.folder || p.files[0].asset), ['assets/projects/feed-uji-kembar/', 'assets/projects/story-uji-kembar/', 'assets/projects/web-uji-kembar/homepage.png']);
  assert.equal((await call('save', { entry: gallery('story', 'uji-kembar'), uploads: {} })).status, 400, 'twice in one category is still refused');
  const now = parse(gh.text(DATA_FILE, 'develop')).projects;
  checkPortfolio({ projects: [...now, ...made] });
  assert.throws(() => checkPortfolio({ projects: [...now, ...made, { ...made[1], id: 'story-uji-kembar-2' }] }), /sudah dipakai/);
  const c = {}; c.window = c; c.BLAN_PORTFOLIO = { projects: [...now, ...made] };
  const all = (await pages(c)).catalog.projects, there = all.map((p) => p.allSlug || p.slug);
  assert.equal(new Set(there).size, all.length, 'every project has its own address on /all-works');
  for (const p of made) await ok('discard', { id: p.id });
  const long = await ok('save', { entry: gallery('story', 'a'.repeat(60)), uploads: {} }); await ok('discard', { id: long.id });
});

test('bad input is refused', async () => {
  const no = async (entry, uploads = {}) => assert.equal((await call('save', { entry, uploads })).status, 400);
  await no(gallery('feed', 'Bukan Slug')); await no(gallery('feed', 'circle-phones')); await no(gallery('lain', 'x')); await no({ ...gallery('feed', 'x'), extra: 1 });
  await no(gallery('feed', 'x', { posts: ['FEED 01.png'] })); await no(gallery('feed', 'x', { posts: ['../../x.png'] })); await no(gallery('feed', 'x', { title: ' ' }));
  await no({ category: 'web', slug: 'x', title: 'X', live: 'javascript:alert(1)', files: [] });
  assert.equal((await call('upload', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), { raw: true })).status, 415);
  assert.equal((await call('upload', Buffer.alloc(4 * 1024 * 1024 + 1), { raw: true })).status, 413);
  const heavy = (head, size) => Buffer.concat([head, Buffer.alloc(size - head.length)]), pic = png(1080, 1350, 3), gif = Buffer.from('47494638396164006400800000', 'hex');
  const sent = async (act, body) => { const u = await call(act, body, { raw: true }); if (u.status === 200) await store.dropUpload(u.body.key); return u.status; };
  assert.equal(await sent('upload', heavy(pic, 1e6)), 200, 'a picture of 1 MB');
  assert.equal(await sent('upload', heavy(pic, 1e6 + 1)), 413, 'a picture above 1 MB');
  assert.equal(await sent('upload&page=1', heavy(pic, 2e6)), 200, 'a full page of 2 MB');
  assert.equal(await sent('upload&page=1', heavy(pic, 2e6 + 1)), 413, 'a full page above 2 MB');
  assert.equal(await sent('upload', heavy(gif, 3e6)), 200, 'an animation keeps its size');
  for (const live of ['javascript:alert(1)', 'http://instagram.com/p/x', 'https://x.com/"><script>']) await no(gallery('feed', 'x', { live }));
  const same = await ok('project&id=feed-circle-phones');
  assert.equal((await ok('save', { id: same.entry.id, rev: 0, entry: same.entry, uploads: {} })).rev, 0, 'saving without a change makes no draft');
  assert.equal((await call('save', { id: same.entry.id, rev: 0, entry: { ...same.entry, category: 'story' }, uploads: {} })).status, 400, 'a published category stays');
  assert.equal((await call('save', { id: same.entry.id, rev: 0, entry: { ...same.entry, slug: 'microboy-store' }, uploads: {} })).status, 400, 'not the address of another project');
  const moved = await ok('save', { id: same.entry.id, rev: 0, entry: { ...same.entry, slug: 'alamat-baru' }, uploads: {} }), there = await ok('project&id=feed-circle-phones');
  assert.deepEqual([moved.id, there.entry.slug, there.address, there.entry.folder], [same.entry.id, 'alamat-baru', 'circle-phones', same.entry.folder], 'a published address may change; the project and its pictures stay');
  await ok('discard', { id: moved.id });
});

test('publish: only the chosen project, one commit, checks first, Merged is not yet Live', async () => {
  const head = gh.refs.develop;
  await ok('publish', { ids: ['feed-uji-feed'] });
  assert.equal((await call('publish', { ids: ['web-uji-web'] })).status, 409, 'one publish at a time');
  let j = await turn(is('checks'), 6);
  assert.equal(j.state, 'checks');
  assert.equal(gh.commits.get(gh.refs.develop).parents[0], head, 'exactly one commit');
  assert.equal(gh.refs.main, head, 'main waits for the checks');
  const data = parse(gh.text(DATA_FILE, 'develop'));
  assert.ok(data.projects.some((p) => p.id === 'feed-uji-feed') && !data.projects.some((p) => p.slug === 'uji-web' || p.slug === 'uji-story'));
  assert.deepEqual(gh.bytes('assets/projects/feed-uji-feed/FEED 01.png', 'develop'), png(1080, 1350, 3));
  gh.checks[gh.refs.develop] = { checks: 'success', Vercel: 'pending' };
  assert.equal((await turn(is('merged'), 2)).state, 'checks');
  gh.pass();
  j = await turn(is('merged'));
  assert.equal(j.state, 'merged'); assert.equal(gh.refs.main, j.merge);
  gh.site = head; assert.equal((await turn(is('live'), 2)).state, 'merged', 'the site still answers with the old version');
  assert.equal((await item('feed-uji-feed')).status, 'published');
  gh.site = j.merge; assert.equal((await turn(is('live'))).state, 'live');
  const { run } = await store.load('indexing');
  assert.equal(run.by, 'publish'); assert.ok(run.only.includes('https://www.blancanvas.id/feed-works/uji-feed') && !run.only.some((u) => u.includes('uji-web')), 'only what was published goes to Indexing');
  assert.equal(gh.pulls.length, 1); assert.equal((await item('feed-uji-feed')).change, '');
});

test('checks that fail: nothing is merged, and a retry makes no second commit or pull request', async () => {
  const main = gh.refs.main;
  await ok('publish', { ids: ['story-uji-story'] });
  await turn(is('checks'), 6);
  const commit = gh.refs.develop, n = gh.log('develop').length;
  gh.checks[commit] = { checks: 'failure', Vercel: 'success' };
  let j = await turn(is('failed'));
  assert.equal(j.state, 'failed'); assert.equal(j.error.reason, 'checks'); assert.equal(gh.refs.main, main);
  assert.equal(j.checks.find((c) => c.name === 'checks').state, 'failure');
  await ok('retry', {});
  assert.deepEqual(gh.reruns, [100]);
  gh.pass();
  j = await turn(is('merged'));
  assert.equal(j.state, 'merged'); assert.equal(gh.refs.develop, commit); assert.equal(gh.log('develop').length, n); assert.equal(gh.pulls.length, 2);
  gh.site = j.merge; await turn(is('live'));
});

test('other work on develop is shown and must be agreed to, for exactly that commit', async () => {
  gh.push('develop', 'Ubah halaman lain', { 'js/other.js': 'two' });
  await ok('publish', { ids: ['web-uji-web'] });
  let j = await turn(is('confirm'));
  assert.equal(j.state, 'confirm'); assert.deepEqual(j.others.commits.map((c) => c.title), ['Ubah halaman lain']);
  assert.ok(j.others.files.some((f) => f.name === 'js/other.js' && !f.shared));
  gh.pass(); assert.equal((await turn(is('merged'), 3)).state, 'confirm', 'passing checks do not replace the confirmation');
  const old = j.head; gh.push('develop', 'Satu lagi', { 'js/other.js': 'three' });
  await ok('confirm', { head: old });
  gh.pass(); j = await turn(is('confirm'), 3);
  assert.equal(j.state, 'confirm'); assert.equal(j.others.commits.length, 2, 'a newer commit asks again');
  await ok('confirm', { head: j.head });
  j = await turn(is('merged')); assert.equal(j.state, 'merged'); assert.equal(gh.text('js/other.js'), 'three');
  gh.site = j.merge; await turn(is('live'));
});

test('archive and restore keep the data; the rules of the public site hold', async () => {
  const before = (await ok('project&id=web-uji-web')).entry;
  await ok('archive', { id: 'web-uji-web' });
  assert.equal((await item('web-uji-web')).change, 'archive');
  const b = await pages(load(await ok('preview&id=web-uji-web&view=catalog'))); assert.ok(!b.catalog.projects.some((p) => p.id === 'web-uji-web'));
  await ok('publish', { ids: ['web-uji-web'] }); await turn(is('checks'), 6); gh.pass(); let j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  assert.ok(!gh.text(DATA_FILE).includes('uji-web')); assert.deepEqual(parseArchive(gh.text('content/archive.json')).projects[0], before);
  assert.ok(gh.bytes('assets/projects/web-uji-web/homepage.png'), 'the pictures stay');
  assert.equal((await item('web-uji-web')).status, 'archived');
  // editing an archived project does not bring it back; a restore can be taken back
  await ok('save', { id: 'web-uji-web', rev: 0, entry: { ...before, title: 'Diedit di arsip' }, uploads: {} });
  assert.deepEqual([(await item('web-uji-web')).status, (await item('web-uji-web')).change], ['archived', 'save']);
  assert.ok((await pages(load(await ok('preview&id=web-uji-web&view=detail')))).catalog.projects.some((p) => p.id === 'web-uji-web'), 'its preview still opens');
  await ok('discard', { id: 'web-uji-web' });
  await ok('restore', { id: 'web-uji-web' }); await ok('archive', { id: 'web-uji-web' }); assert.equal((await item('web-uji-web')).change, '');
  await ok('restore', { id: 'web-uji-web' });
  await ok('publish', { ids: ['web-uji-web'] }); await turn(is('checks'), 6); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  assert.deepEqual(parse(gh.text(DATA_FILE)).projects.find((p) => p.id === 'web-uji-web'), before); assert.equal(parseArchive(gh.text('content/archive.json')).projects.length, 0);
  // archive, then restore before publishing: nothing is left to publish
  await ok('archive', { id: 'web-uji-web' }); await ok('restore', { id: 'web-uji-web' }); assert.equal((await item('web-uji-web')).change, '');
  // the fifth card of "A Few Feed Faves" is refused before anything is sent
  const f = await ok('project&id=feed-uji-feed'), tip = gh.refs.develop; await ok('save', { id: f.entry.id, rev: f.rev, entry: { ...f.entry, showcase: true }, uploads: {} });
  assert.match((await call('publish', { ids: ['feed-uji-feed'] })).body.error, /paling banyak empat/); assert.equal(gh.refs.develop, tip);
  await ok('discard', { id: 'feed-uji-feed' });
});

test('a draft that was never published can be put aside without reaching the repository', async () => {
  const d = await ok('save', { entry: gallery('feed', 'uji-rahasia'), uploads: {} }), tip = gh.refs.develop;
  await ok('archive', { id: d.id });
  assert.equal((await item(d.id)).status, 'archived'); assert.equal((await call('publish', { ids: [d.id] })).status, 409);
  await ok('restore', { id: d.id }); assert.equal((await item(d.id)).status, 'draft');
  assert.match((await call('publish', { ids: [d.id] })).body.error, /galeri masih kosong/);
  await ok('discard', { id: d.id }); assert.equal(await item(d.id), undefined); assert.equal(gh.refs.develop, tip);
});

test('delete: a draft goes at once, a published project only after Publish, and it can be taken back until then', async () => {
  const tip = gh.refs.develop, pic = await upload(1080, 1350, 77);
  const d = await ok('save', { entry: gallery('feed', 'uji-hapus', { posts: ['FEED 01.png'], cover: 'FEED 01.png', sizes: { 'FEED 01.png': [1080, 1350] } }), uploads: { 'FEED 01.png': pic } });
  await ok('delete', { id: d.id });
  assert.equal(await item(d.id), undefined); assert.equal((await call(`image&key=${pic.key}`)).status, 404, 'its upload is gone too'); assert.equal(gh.refs.develop, tip);
  assert.equal((await call('delete', { id: 'feed-tidak-ada' })).status, 404);
  // marked, refused for editing, taken back with the waiting change still there
  const id = 'story-uji-story', p = await ok(`project&id=${id}`), extra = await upload(1080, 1920, 78);
  const name = p.entry.posts[0], e = await ok('save', { id, rev: p.rev, entry: { ...p.entry, title: 'Judul menunggu' }, uploads: { [name]: extra } });
  await ok('delete', { id }); await ok('delete', { id });
  assert.equal((await item(id)).change, 'delete');
  for (const act of ['archive', 'restore']) assert.equal((await call(act, { id })).status, 409);
  assert.equal((await call('save', { id, rev: (await item(id)).rev, entry: p.entry, uploads: {} })).status, 409);
  assert.ok(!(await pages(load(await ok(`preview&id=${id}&view=catalog`)))).catalog.projects.some((x) => x.id === id));
  assert.equal(gh.refs.develop, tip, 'nothing is sent before Publish');
  await ok('undelete', { id });
  const back = await ok(`project&id=${id}`); assert.equal(back.entry.title, 'Judul menunggu'); assert.ok(back.rev > e.rev); assert.equal(back.uploads[name].key, extra.key);
  await ok('discard', { id }); await ok('delete', { id }); await ok('undelete', { id }); assert.equal((await item(id)).change, '');
  // published: gone from both lists; the picture files stay
  const n = parse(gh.text(DATA_FILE)).projects.length; await ok('delete', { id });
  await ok('publish', { ids: [id] }); await turn(is('checks'), 6);
  assert.match(gh.log('develop')[0], /^Portfolio: Hapus /); assert.equal(await item(id), undefined); assert.deepEqual((await ok('list')).removed.map((x) => x.id), [id]);
  assert.equal(parse(gh.text(DATA_FILE)).projects.length, n, 'the site keeps it until the merge');
  gh.pass(); const j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  const dates = JSON.parse(gh.text('content/updated.json')), moved = Object.keys(dates).filter((p) => dates[p] === j.at).sort();   // the sitemap's dates come in the same commit
  const lists = ['/all-works', { feed: '/feed-works', story: '/story-works', web: '/web-works' }[p.entry.category]]; assert.deepEqual(moved, [...lists, ...lists.map((x) => `/id${x}`)].sort()); assert.ok(!Object.keys(dates).some((x) => x.endsWith(`/${p.entry.slug}`)));
  assert.equal(parse(gh.text(DATA_FILE)).projects.length, n - 1); assert.ok(!gh.text('content/archive.json').includes(id)); assert.ok(gh.bytes(`${p.entry.folder}${name}`));
  assert.deepEqual((await ok('list')).removed, []);
  // the last ones a section needs cannot be deleted
  const stories = parse(gh.text(DATA_FILE)).projects.filter((x) => x.category === 'story').map((x) => x.id), at = gh.refs.develop;
  for (const x of stories) await ok('delete', { id: x });
  assert.match((await call('publish', { ids: stories })).body.error, /Minimal satu proyek Instastory/); assert.equal(gh.refs.develop, at);
  for (const x of stories) await ok('undelete', { id: x });
});

const edit = async (id, title) => { const p = await ok(`project&id=${id}`); return ok('save', { id, rev: p.rev, entry: { ...p.entry, title }, uploads: p.uploads }); };
test('a project changed on develop meanwhile is not overwritten silently', async () => {
  await edit('feed-uji-feed', 'Dari dashboard');
  const data = parse(gh.text(DATA_FILE, 'develop')); data.projects.find((p) => p.id === 'feed-uji-feed').title = 'Dari orang lain';
  gh.push('develop', 'Edit langsung', { [DATA_FILE]: serialize(data) });
  assert.equal((await item('feed-uji-feed')).clash, true); assert.equal((await call('publish', { ids: ['feed-uji-feed'] })).status, 409);
  await ok('keep', { id: 'feed-uji-feed' }); assert.equal((await item('feed-uji-feed')).clash, false);
  await ok('publish', { ids: ['feed-uji-feed'] }); let j = await turn(is('confirm')); await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  assert.equal(parse(gh.text(DATA_FILE)).projects.find((p) => p.id === 'feed-uji-feed').title, 'Dari dashboard');
});

test('review, branch rules, conflicts and a failed deployment are told apart', async () => {
  await edit('feed-uji-feed', 'Review'); gh.review = 'REVIEW_REQUIRED';
  await ok('publish', { ids: ['feed-uji-feed'] }); await turn(is('checks'), 6); gh.pass();
  let j = await turn((x) => x.waits === 'review'); assert.equal(j.state, 'merge'); assert.equal(j.waits, 'review'); const main = gh.refs.main;
  gh.review = 'APPROVED'; gh.blocked = true; j = await turn((x) => x.waits === 'blocked'); assert.equal(j.waits, 'blocked'); assert.equal(gh.refs.main, main);
  gh.blocked = false; gh.review = null;
  // main changes the same file in another way
  const data = parse(gh.text(DATA_FILE)); data.projects[0].title = 'Langsung di main'; gh.push('main', 'hotfix', { [DATA_FILE]: serialize(data) });
  j = await turn(is('failed')); assert.equal(j.error.reason, 'conflict'); assert.deepEqual(j.error.files, [DATA_FILE]);
  const tip = gh.refs.develop; await ok('retry', {}); assert.equal((await turn(is('failed'))).error.reason, 'conflict'); assert.equal(gh.refs.develop, tip);
  // someone solves it on develop; the same publish goes on
  const mine = parse(gh.text(DATA_FILE, 'develop')); mine.projects[0].title = 'Langsung di main';
  const solved = gh.push('develop', 'Selesaikan konflik', { [DATA_FILE]: serialize(mine) }); gh.commits.get(solved).parents.push(gh.refs.main);
  await ok('retry', {}); j = await turn(is('confirm')); await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); assert.equal(j.state, 'merged');
  gh.checks[j.merge] = { Vercel: 'failure' }; j = await turn(is('failed')); assert.equal(j.error.reason, 'deploy');
  await ok('retry', {}); gh.checks[j.merge] = { Vercel: 'success' }; gh.site = gh.push('main', 'lebih baru', { 'js/other.js': 'four' }); assert.equal((await turn(is('live'))).state, 'live', 'a newer deployment that contains it counts');
});

test('interruptions: a push at the same moment, GitHub down, a crash after the commit, two tabs', async () => {
  gh.refs.develop = gh.refs.main;
  await edit('feed-uji-feed', 'Balapan'); let raced = 0;
  gh.beforeMove = () => { if (!raced++) gh.push('develop', 'Didorong bersamaan', { 'js/other.js': 'five' }); };
  await ok('publish', { ids: ['feed-uji-feed'] });
  gh.down = true; let j = (await ok('advance', {})).job; assert.equal(j.state, 'commit'); assert.ok(j.trouble); gh.down = false;
  await Promise.all([1, 2, 3].map(() => ok('advance', {})));
  j = await turn(is('confirm')); gh.beforeMove = null;
  const mark = `Blancanvas-Publish: ${j.id}`; assert.equal(gh.log('develop').filter((m) => m.includes(mark)).length, 1); assert.equal(gh.text('js/other.js', 'develop'), 'five', 'the other push is kept');
  // as if the server stopped right after the commit, before it could write that down
  await store.update('job', (x) => ({ ...x, state: 'commit', commit: undefined, others: null }));
  j = await turn(is('confirm')); assert.equal(gh.log('develop').filter((m) => m.includes(mark)).length, 1); assert.equal(gh.pulls.filter((p) => p.state === 'open').length, 1);
  assert.equal((await ok('cancel', {})).job.state, 'stopped');
  assert.equal((await item('feed-uji-feed')).waiting, true);
  await ok('publish', { ids: [], release: true }); j = await turn(is('confirm')); await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; assert.equal((await turn(is('live'))).state, 'live');
});

test('a picture replaced under the same name is a change; Live also works when the site does not name its commit', async () => {
  const p = await ok('project&id=feed-uji-feed'), up = await upload(1080, 1350, 77);
  const d = await ok('save', { id: p.entry.id, rev: 0, entry: p.entry, uploads: { 'FEED 01.png': up } });
  assert.equal(d.rev, 1); assert.equal((await item('feed-uji-feed')).change, 'save');
  await ok('publish', { ids: ['feed-uji-feed'] }); await turn(is('checks'), 6); gh.pass(); let j = await turn(is('merged'));
  assert.deepEqual(gh.bytes('assets/projects/feed-uji-feed/FEED 01.png'), png(1080, 1350, 77));
  gh.site = null; gh.served = gh.text(DATA_FILE); assert.equal((await turn(is('live'), 2)).state, 'merged', 'the deployment is not done yet');
  gh.checks[j.merge] = { Vercel: 'success' }; gh.served = 'old'; assert.equal((await turn(is('live'), 2)).state, 'merged', 'an old copy is not Live');
  gh.served = gh.text(DATA_FILE); assert.equal((await turn(is('live'))).state, 'live');
});

test('contact: draft, preview, checks, publish, clash; the projects are left alone', async () => {
  const id = 'site.contact', part = async () => (await ok('list')).sections.find((x) => x.id === id), projects = gh.text(DATA_FILE), start = await ok('section&name=contact');
  assert.deepEqual(start.entry, SITE.contact); assert.equal((await part()).change, '');
  assert.equal((await call('section&name=salah')).status, 404); assert.equal((await call('section&name=__proto__')).status, 404);
  const save = (entry, rev = 0) => call('save-section', { id, rev, entry }), E = SITE.contact;
  for (const wrong of [{ ...E, email: 'bukan email' }, { ...E, email: 'a@b.id?cc=x@y.id' }, { ...E, whatsapp: '0812 3456 7890' }, { ...E, whatsapp: 'Coming Soon' }, { ...E, socials: [] }, { ...E, socials: [{ ...E.socials[0], url: 'javascript:alert(1)' }] },
    { ...E, socials: [{ ...E.socials[0], name: ' ' }] }, { ...E, socials: Array(9).fill(E.socials[0]) }, { ...E, timezone: 'Mars/Base' }, { ...E, lain: 1 }, { ...E, tr: [] }, { ...E, tr: { Madiun: 5 } }, null, []]) assert.equal((await save(wrong)).status, 400, JSON.stringify(wrong));
  assert.equal((await save(E)).body.rev, 0, 'nothing changed: no draft');
  const next = { ...E, whatsapp: '+62 899-1234-5678', timezone: 'Asia/Makassar', location: 'Based  in Madiun', tr: { 'Based in Madiun': 'Berbasis di Madiun', 'Teks lama': 'dibuang' }, socials: [{ name: 'TikTok', handle: '</script>', url: 'https://www.tiktok.com/@contoh' }, ...E.socials] };
  assert.equal((await save(next)).body.rev, 1); assert.equal((await save(next)).status, 409, 'another tab');
  next.tr = { 'Based in Madiun': 'Berbasis di Madiun' };
  assert.equal((await ok('section&name=contact')).entry.timeLabel, 'WITA', 'the label follows the time zone'); assert.deepEqual((await ok('section&name=contact')).entry.tr, next.tr, 'only the texts in use keep a translation');
  const html = (await ok(`preview&id=${id}`)), shown = html.match(/window\.BLAN_SITE = (.*?);<\/script>/)[1];
  assert.equal(JSON.parse(shown).contact.socials[0].handle, '</script>'); assert.ok(html.includes('"/#contact"')); assert.ok(html.includes('js/projects-data.js'));
  assert.equal(gh.text(SITE_FILE, 'develop'), serializeSite(SITE), 'nothing is public before Publish');
  for (const act of ['archive', 'restore', 'delete']) assert.equal((await call(act, { id })).status, 400, act);
  assert.ok(!(await ok('list')).projects.some((p) => p.id === id));
  // published together with a project, in one commit
  const p = await ok('project&id=feed-uji-feed'); await ok('save', { id: p.entry.id, rev: p.rev, entry: { ...p.entry, title: 'Bareng Kontak' }, uploads: {} });
  await ok('publish', { ids: [id, 'feed-uji-feed'] }); let j = await turn(is('checks', 'confirm')); assert.equal(j.state, 'checks');
  assert.match(gh.log('develop')[0], /Kontak \(Konten situs\)/); assert.equal((await part()).waiting, true); assert.equal((await part()).change, '');
  gh.pass(); j = await turn(is('merged')); gh.site = null; gh.checks[j.merge] = { Vercel: 'success' }; gh.served = gh.text(DATA_FILE); assert.equal((await turn(is('live'), 2)).state, 'merged', 'the old contact data is still served');
  gh.site = j.merge; assert.equal((await turn(is('live'))).state, 'live');
  assert.deepEqual(parseSite(gh.text(SITE_FILE)).contact, { ...next, timeLabel: 'WITA' }); checkSite(parseSite(gh.text(SITE_FILE)));
  assert.equal(parse(gh.text(DATA_FILE)).projects.length, parse(projects).projects.length);
  // alone, after somebody changed the same part on develop
  await save({ ...next, location: 'Solo' }); gh.push('develop', 'Edit langsung', { [SITE_FILE]: serializeSite({ ...SITE, contact: { ...next, timeLabel: 'WITA', location: 'Kudus', tr: {} } }) });
  assert.equal((await part()).clash, true); assert.equal((await call('publish', { ids: [id] })).status, 409);
  await ok('keep', { id }); const before = gh.text(DATA_FILE, 'develop'); await ok('publish', { ids: [id] }); j = await turn(is('confirm')); await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  assert.equal(parseSite(gh.text(SITE_FILE)).contact.location, 'Solo'); assert.equal(gh.text(DATA_FILE), before); assert.ok(JSON.parse(gh.text('content/updated.json'))['/'], 'the home page has its date');
  await save({ ...next, location: 'Batal' }); await ok('discard', { id }); assert.equal((await ok('section&name=contact')).entry.location, 'Solo');
});

test('jobs: periods, poses, skills and their Indonesian; published without touching the contact details', async () => {
  const id = 'site.experience', E = SITE.experience, J = E.jobs[0], save = (jobs, tr = E.tr, rev = 0) => call('save-section', { id, rev, entry: { jobs, tr } });
  assert.deepEqual((await ok('section&name=experience')).entry, E);
  for (const wrong of [{ period: '13,24 - 01,25' }, { period: '1,24 - 3,25' }, { period: '03,25 - 01,24' }, { period: '03,25' }, { period: '01,24 - Present' }, { period: '01,98 - present' }, { period: '' }, { art: 'tidak-ada' }, { art: '../x' }, { role: '' }, { company: '' }, { about: '' },
    { skills: 'Drawing' }, { skills: ['a', 'a'] }, { skills: ['a', ''] }, { skills: ['1', '2', '3', '4', '5', '6', '7'] }, { extra: 'x' }]) assert.equal((await save([{ ...J, ...wrong }])).status, 400, JSON.stringify(wrong));
  assert.equal((await save([])).status, 400);
  for (const { img } of (await ok('session')).sections.experience.fields.jobs.fields.art.options) assert.ok(existsSync(new URL(`.${img}`, root)), img);
  const jobs = [{ ...J, company: 'Baru', period: '12,25 - present', art: 'print', skills: ['Sketching'], address: 'Solo' }, J];
  assert.equal((await save(jobs, { ...E.tr, Sketching: 'Membuat sketsa', Lama: 'x' })).body.rev, 1);
  const html = await ok(`preview&id=${id}`); assert.ok(html.includes('"/#journey"')); assert.equal(JSON.parse(html.match(/window\.BLAN_SITE = (.*?);<\/script>/)[1]).experience.jobs.length, 2);
  const contact = parseSite(gh.text(SITE_FILE)).contact;
  await ok('publish', { ids: [id] }); let j = await turn(is('confirm', 'checks')); if (j.state === 'confirm') await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  const now = parseSite(gh.text(SITE_FILE)); assert.deepEqual(now.experience, { jobs, tr: { ...E.tr, Sketching: 'Membuat sketsa' } }); assert.deepEqual(now.contact, contact);
});

test('a part can be switched off: the site file says so only while it is off, and its content stays', () => {
  const off = checkSite({ ...SITE, brief: { ...SITE.brief, shown: false } }).brief, on = checkSite({ ...SITE, brief: { ...SITE.brief, shown: true } }).brief;
  assert.equal(off.shown, false); assert.deepEqual(off.services, SITE.brief.services); assert.ok(!('shown' in on)); assert.deepEqual(on, checkSite(SITE).brief);
  assert.throws(() => checkSite({ ...SITE, brief: { ...SITE.brief, shown: 'no' } }));
});
test('services: their pictures are uploaded, shown in the preview and published with the data', async () => {
  const id = 'site.brief', E = SITE.brief, V = E.services[0], open = await ok('section&name=brief');
  assert.deepEqual(open.entry, E); assert.equal(Object.keys(open.pictures).length, 3);
  const save = (service, uploads = {}, rev = 0) => call('save-section', { id, rev, uploads, entry: { ...E, services: [{ ...V, ...service }] } });
  for (const wrong of [{ imgs: V.imgs.slice(1) }, { imgs: ['', '', ''] }, { imgs: [...V.imgs.slice(1), 'https://x.id/a.webp'] }, { imgs: [...V.imgs.slice(1), 'assets/../api/x.webp'] }, { imgs: [...V.imgs.slice(1), 'assets/services/brief/lain.webp'] },
    { concept: 'ya' }, { icon: 'x' }, { look: 'x' }, { packages: 1 }, { name: '' }]) assert.equal((await save(wrong)).status, 400, JSON.stringify(wrong));
  const bytes = await png(720, 900), up = await ok('upload', bytes, { raw: true }), name = `${up.key.slice(0, 16)}.${up.ext}`, path = `assets/services/brief/${name}`, imgs = [path, V.imgs[1], V.imgs[2]], uploads = { [name]: { key: up.key, w: up.w, h: up.h } };
  assert.equal((await save({ imgs }, uploads)).body.rev, 1);
  const again = await ok('section&name=brief'); assert.match(again.pictures[path], /do=image&key=/); assert.deepEqual(again.uploads, uploads);
  const shown = JSON.parse((await ok(`preview&id=${id}`)).match(/window\.BLAN_SITE = (.*?);<\/script>/)[1]); assert.match(shown.brief.services[0].imgs[0], /do=image&key=/); assert.equal(shown.experience.jobs.length > 0, true);
  // a picture that is no longer used leaves the private storage
  assert.equal((await save({ name: 'Poster A' }, {}, 1)).body.rev, 2); assert.equal((await call(`image&key=${up.key}`)).status, 404);
  const up2 = await ok('upload', await png(721, 900), { raw: true }), n2 = `${up2.key.slice(0, 16)}.${up2.ext}`, p2 = `assets/services/brief/${n2}`;
  assert.equal((await save({ name: 'Poster A', imgs: [p2, V.imgs[1], V.imgs[2]] }, { [n2]: { key: up2.key, w: 721, h: 900 } }, 2)).body.rev, 3);
  await ok('publish', { ids: [id] }); let j = await turn(is('confirm', 'checks')); if (j.state === 'confirm') await ok('confirm', { head: j.head }); gh.pass(); j = await turn(is('merged')); gh.site = j.merge; await turn(is('live'));
  const now = parseSite(gh.text(SITE_FILE)); assert.deepEqual(now.brief.services[0].imgs[0], p2); assert.ok(gh.text(p2), 'the picture is in the same commit'); assert.equal((await ok('section&name=brief')).rev, 0);
});

test('profile: highlights come in pairs, in both languages', async () => {
  const id = 'site.about', E = SITE.about, save = (more, rev = 0) => call('save-section', { id, rev, entry: { ...E, ...more } });
  assert.deepEqual((await ok('section&name=about')).entry, E);
  for (const wrong of [{ body: 'I like *posters a lot.' }, { body: 'I like ** a lot.' }, { body: 'x* *' }, { tr: { [E.body]: 'Aku suka *poster.' } }, { name: '' }, { role: ' ' }, { note: 'x'.repeat(161) }, { art: 'x.webp' }]) assert.equal((await save(wrong)).status, 400, JSON.stringify(wrong));
  assert.equal((await save({ body: '*Posters* and *<b>web</b>*', tr: { '*Posters* and *<b>web</b>*': '*Poster* dan web' } })).body.rev, 1);
  const html = await ok(`preview&id=${id}`); assert.ok(html.includes('"/#behind-canvas"')); assert.ok(!html.includes('<b>web</b>'), 'nothing typed becomes part of the page source');
  await ok('discard', { id });
});

test('a link of one picture: https only, only for a picture of the gallery, kept apart from the texts', () => {
  const entry = { id: 'feed-uji-link', ...gallery('feed', 'uji-link', { posts: ['a.png', 'b.png'], cover: 'a.png', live: 'https://www.instagram.com/klien', links: { 'b.png': 'https://www.instagram.com/p/abc/' } }) };
  assert.deepEqual(checkEntry(entry).links, { 'b.png': 'https://www.instagram.com/p/abc/' });
  assert.deepEqual(checkEntry(entry).details, {});
  for (const links of [{ 'b.png': 'http://www.instagram.com/p/abc/' }, { 'b.png': 'javascript:alert(1)' }, { 'c.png': 'https://www.instagram.com/p/abc/' }, []]) assert.throws(() => checkEntry({ ...entry, links }), /link|data tidak valid/);
});

test('screenshots: of a page drawn on one canvas, each scene is kept once, when it stands still', () => {
  const scene = (...at) => Array.from({ length: 96 }, (_, i) => at[Math.floor(i / 24)]), blank = scene(90, 90, 90, 90);
  const a = scene(0, 200, 0, 200), ab = scene(60, 140, 120, 90), b = scene(200, 0, 200, 0), bc = scene(220, 90, 20, 60), c = scene(20, 20, 250, 250);
  const list = [a, a, ab, b, b, b, bc, c, c, blank, blank].map((look, i) => ({ y: i * 200, look }));
  const kept = stills(list, 800, 20);
  assert.deepEqual(kept.map((x) => x.look), [a, b, c]);
  assert.equal(stills(list, 800, 2).length, 2);
  assert.equal(stills([list[0]], 800, 20).length, 1);
});
test('screenshots: only public web addresses, only from the dashboard itself', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::', 'x', '']) assert.equal(isPublic(ip), false, ip);
  for (const ip of ['8.8.8.8', '172.15.0.1', '2606:4700::1111']) assert.equal(isPublic(ip), true, ip);
  for (const url of ['', 'bukan link', 'file:///etc/passwd', 'ftp://8.8.8.8', 'javascript:alert(1)', 'http://127.0.0.1', 'http://2130706433', 'http://localhost', 'http://[::1]', 'http://169.254.169.254/latest', 'https://a:b@8.8.8.8', 'https://8.8.8.8:8080']) assert.equal((await call('shot', { url })).status, 400, url);
  assert.equal((await call('shot', { url: 'http://127.0.0.1', cover: true })).status, 400);   // taking only the cover again follows the same rules
  assert.equal((await call('shot', { url: 'https://8.8.8.8' }, { headers: { origin: 'https://evil.example' } })).status, 403);
});

test('uploads that nothing needs any more are removed, and the published data is valid', async () => {
  assert.deepEqual(await readdir(join(dir, 'uploads')), []);
  checkPortfolio(parse(gh.text(DATA_FILE)), parseArchive(gh.text('content/archive.json')));
});
