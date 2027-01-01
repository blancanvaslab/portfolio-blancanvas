/* INDEXING: one run goes past a list of pages, by hand (every page, or the ones not in order yet), by itself after a publish (the pages it changed),
   and once a day while a dashboard is open (the ones not in order yet).
     start   the live sitemap is read and handed in at Search Console
     pages   a few pages at a time: their status at Google, and how ready they are for answers (AEO) and for AI (GEO)
     send    the new, changed and removed addresses go to IndexNow
     done    a publish that went live meanwhile gets its own run now
   What is known about every page is kept in the private storage beside the run, so the list is there the next time. As with a publish, the open dashboard
   asks for the next step, and closing it loses nothing. */
import { randomBytes } from 'node:crypto';
import * as store from '../store.mjs';
import * as google from './google.mjs';
import { tell } from './indexnow.mjs';
import { fixOf } from './fixes.mjs';
import { addresses, changedAddresses, doors, look } from './pages.mjs';

const FILE = 'indexing', ATONCE = 4;
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const now = () => new Date().toISOString();
const trouble = (e) => { if (!e.told) console.error('indexing:', e.message); return { state: 'failed', text: e.told ? e.message : 'Terjadi kesalahan. Coba lagi sebentar.' }; };
const running = (s) => s?.run?.state === 'running';
const fresh = (by, only = null) => ({ id: randomBytes(6).toString('hex'), at: now(), by, only, state: 'running', step: 'start', urls: [], left: [], gone: [] });

export const status = () => store.load(FILE);

/* past every page */
export const start = () => store.update(FILE, (s) => {
  const all = { pages: {}, queue: [], ...s };
  if (running(all)) fail('Indexing masih berjalan. Tunggu sampai selesai atau hentikan dulu.', 409);
  return { ...all, run: fresh('hand') };
});
/* only past the pages that are not in order yet, to hear whether that has changed: Google never tells by itself.
   daily: asked by every open dashboard, and done once a day at most, also when that run fails */
const DAY = 864e5, open = (p) => ['google', 'aeo', 'geo', 'bing'].some((k) => ['failed', 'wait', 'lack'].includes(p[k]?.state)), old = (at) => !(Date.now() - Date.parse(at) < DAY);
export const recheck = (daily = false) => store.update(FILE, (s) => {
  const urls = Object.keys(s?.pages || {}).filter((u) => open(s.pages[u]));
  if (daily && (running(s) || !urls.some((u) => old(s.pages[u].at)) || (s.run?.by === 'daily' && !old(s.run.at)))) return undefined;
  if (running(s)) fail('Indexing masih berjalan. Tunggu sampai selesai atau hentikan dulu.', 409);
  if (!urls.length) fail('Semua halaman sudah beres.', 409);
  return { queue: [], ...s, run: fresh(daily ? 'daily' : 'again', urls) };
});
/* called when a publish is live; it waits its turn when a run is busy */
export async function afterPublish(before, after) {
  const urls = changedAddresses(before, after);
  if (urls.length) await store.update(FILE, (s) => { const all = { pages: {}, queue: [], ...s }; return running(all) ? { ...all, queue: [...new Set([...all.queue, ...urls])] } : { ...all, run: fresh('publish', urls) }; });
}
export const stop = () => store.update(FILE, (s) => (running(s) ? { ...s, run: { ...s.run, state: 'stopped' } } : undefined));

const steps = {
  async start(s) {
    const { run } = s, live = await addresses(), on = new Set(live);
    run.urls = run.only ? run.only.filter((u) => on.has(u)) : live;
    run.gone = (run.only || Object.keys(s.pages)).filter((u) => !on.has(u));   // taken off the site: the engines hear that too
    run.left = [...run.urls];
    run.doors = await doors();
    if (['hand', 'publish'].includes(run.by) || s.sitemap?.state !== 'ok') s.sitemap = { ...await google.handInSitemap().catch(trouble), at: now() };
    run.step = 'pages';
  },
  async pages(s) {
    const { run } = s, some = run.left.slice(0, ATONCE);
    await Promise.all(some.map(async (url) => {
      const [found, at] = await Promise.all([look(url, run.doors).catch((e) => ({ aeo: trouble(e), geo: trouble(e) })), google.statusOf(url).catch((e) => ({ ...trouble(e), link: google.screenOf(url) }))]);
      s.pages[url] = { ...s.pages[url], ...found, google: at, at: now() };
    }));
    run.left = run.left.slice(some.length);
    if (!run.left.length) run.step = 'send';
  },
  async send(s) {
    const { run } = s, open = run.urls.filter((u) => s.pages[u].aeo.state !== 'failed');   // a page that does not open is not worth a visit
    const changed = open.filter((u) => run.by === 'publish' || s.pages[u].bing?.state === 'failed' || s.pages[u].print !== s.pages[u].sent), list = [...changed, ...run.gone];
    const told = list.length ? await tell(list).catch(trouble) : null;
    for (const u of run.urls) {
      const p = s.pages[u], sent = changed.includes(u);
      p.bing = sent ? { ...told, at: now() } : open.includes(u) ? { state: 'same', at: p.bing?.at || '' } : { state: 'failed', text: 'Tidak dikirim karena halamannya bermasalah' };
      if (sent && told.state === 'ok') p.sent = p.print;
    }
    if (told?.state !== 'failed') for (const u of run.gone) delete s.pages[u];
    run.sent = told?.state === 'ok' ? list.length : 0;
    run.state = 'done'; run.doneAt = now(); delete run.doors;
    if (s.queue.length) { s.run = fresh('publish', s.queue); s.queue = []; }
  }
};

/* one step, by one worker at a time; whoever comes second just hears how things stand */
export async function advance() {
  const me = randomBytes(6).toString('hex');
  let mine = false;
  const s = await store.update(FILE, (v) => { mine = running(v) && !(v.run.lease?.until > Date.now()); return mine ? { ...v, run: { ...v.run, lease: { me, until: Date.now() + 60000 } } } : undefined; });
  if (!mine) return s;
  const { id } = s.run;
  try { await steps[s.run.step](s); } catch (e) { s.run.state = 'failed'; s.run.error = trouble(e).text; }
  s.run.lease = null;
  return store.update(FILE, (v) => {
    if (v.run.id !== id || v.run.lease?.me !== me) return undefined;   // somebody else took over
    if (v.run.state === 'stopped') return { ...v, pages: s.pages, sitemap: s.sitemap, run: { ...s.run, id, state: 'stopped' } };   // stopped halfway: what was found stays
    const extra = v.queue.filter((u) => !s.queue.includes(u) && !(s.run.only || []).includes(u));   // a publish went live during this step
    if (extra.length && s.run.state === 'done') return { ...s, queue: [], run: fresh('publish', extra) };
    return { ...s, queue: [...new Set([...s.queue, ...extra])] };
  });
}

/* what the browser gets; a failure comes with what to do about it, each advice once a page */
const fixes = (p) => [...new Set(['google', 'aeo', 'geo', 'bing'].filter((k) => p[k]?.state === 'failed').map((k) => fixOf(k, p[k].text, ![p.aeo, p.geo].some((x) => !x || x.state === 'failed'))).filter(Boolean))];
export const view = (s) => ({ connected: google.connected(), sitemap: s?.sitemap || null, waiting: s?.queue?.length || 0,
  run: s?.run ? { ...s.run, doors: undefined, only: undefined, lease: undefined, busy: s.run.lease?.until > Date.now() } : null,
  pages: Object.entries(s?.pages || {}).map(([url, p]) => ({ url, title: p.title || url, google: p.google, aeo: p.aeo, geo: p.geo, bing: p.bing || null, at: p.at, fixes: fixes(p) })) });
