/* PUBLISH: takes the chosen drafts through Git to the live site, one safe step at a time.
     commit   one commit on develop with only the chosen projects (js/projects-data.js, content/archive.json and their pictures) and parts of the site (js/site-data.js),
              and the date of every page it changes (content/updated.json, for the sitemap)
     pr       the open pull request develop -> main is used again, or one is opened
     confirm  when develop carries other changes too, the owner sees them and agrees first (for exactly that commit)
     checks   every required check must have passed on exactly that commit
     review   waits when the repository asks for a review or blocks the merge
     merge    GitHub merges that exact commit, or refuses; branch protection always applies
     merged   the site is being deployed;  live: the site answers with a commit that contains the merge, and the changed pages go to Indexing (indexing/run.mjs)
   The state is kept in the private storage, so closing the browser loses nothing: the dashboard asks for the next step whenever it is open.
   A step that runs twice does no harm: the commit carries the publish's id and is looked for before another one is made. */
import { randomBytes } from 'node:crypto';
import * as drafts from './drafts.mjs';
import * as github from './github.mjs';
import * as store from './store.mjs';
import { DATES_FILE, datesAfter, parseDates, serializeDates } from './indexing/dates.mjs';
import { afterPublish } from './indexing/run.mjs';
import { ARCHIVE_FILE, CATEGORIES, DATA_FILE, applyChange, checkEntry, checkPortfolio, fingerprint, picturesOf, serialize, serializeArchive } from './portfolio.mjs';

import { SECTIONS } from '../kit.mjs';
import { SITE_FILE, checkSection, checkSite, sectionOf, serializeSite, sitePictures } from './site.mjs';

const SITE = (!process.env.VERCEL && process.env.LIVE_URL) || 'https://www.blancanvas.id';
const DONE = ['live', 'stopped', 'failed'];
const REQUIRED = () => (process.env.ADMIN_REQUIRED_CHECKS || 'checks,Vercel').split(',').map((s) => s.trim()).filter(Boolean);
const TRAILER = 'Blancanvas-Publish';
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const stop = (reason, message, more = {}) => { throw Object.assign(new Error(message), { stop: { reason, message, ...more } }); };
const VERB = { new: 'Tambah', save: 'Perbarui', archive: 'Arsipkan', restore: 'Pulihkan', delete: 'Hapus' };

/* a change is about a project, or about another part of the site (admin/kit.mjs) */
const nameOf = (d) => (sectionOf(d.id) ? SECTIONS[sectionOf(d.id)].label : d.entry.title);
const kindOf = (i) => CATEGORIES[i.category] || 'Konten situs';
const pathsOf = (i) => (sectionOf(i.id) ? sitePictures(sectionOf(i.id), i.entry) : picturesOf(i.entry));
const put = (lists, d) => (sectionOf(d.id) ? { ...lists, site: { ...lists.site, [sectionOf(d.id)]: d.entry } } : { ...lists, ...applyChange(lists, d) });
const checkAll = (lists, items) => { checkPortfolio(lists, { projects: lists.archived }); if (items.some((i) => sectionOf(i.id))) checkSite(lists.site); };

export const status = () => store.load('job');

/* publishing is off outside the real dashboard, unless it is switched on by hand (tests) */
export const allowed = () => github.configured() && (!process.env.VERCEL || process.env.VERCEL_ENV === 'production');

/* ---------- start ---------- */
export async function start(ids, { release = false } = {}) {
  if (!allowed()) fail('Publish belum aktif: hubungkan GitHub App dulu (lihat admin/README.md)', 503);
  if (!Array.isArray(ids) || ids.length > 30 || (!ids.length && !release)) fail('Pilih perubahan yang mau dipublish');
  const [mine, now] = await Promise.all([drafts.all(), drafts.published()]);
  if (!now.work.ready) fail('Branch develop belum memuat file data dashboard. Rilis dulu versi dashboard ini ke develop dan main.', 409);
  let lists = { projects: now.work.projects, archived: now.work.archived, site: now.work.site };
  const items = [...new Set(ids)].map((id) => {
    const d = mine[id];
    if (!d || d.shelved) fail('Ada pilihan yang tidak punya perubahan. Muat ulang daftar.', 409);
    const before = drafts.current(now.work, id);
    if (d.base !== fingerprint(before)) fail(`"${nameOf(d)}" sudah berubah sejak draft ini dibuat. Buka lagi untuk memilih versi yang dipakai.`, 409);
    if (sectionOf(id)) checkSection(sectionOf(id), d.entry); else if (d.action !== 'delete') checkEntry(d.entry);
    lists = put(lists, d);
    return { id, title: nameOf(d), category: sectionOf(id) ? 'site' : d.entry.category, action: before ? d.action : 'new', entry: d.entry, uploads: d.uploads, base: d.base, rev: d.rev };
  });
  checkAll(lists, items);
  const job = { id: `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`, at: new Date().toISOString(), state: items.length ? 'commit' : 'pr', items, blobs: {} };
  await store.update('job', (old) => { if (old && !DONE.includes(old.state)) fail('Masih ada publish yang berjalan. Tunggu sampai selesai atau hentikan dulu.', 409); return job; });
  return job;
}

/* ---------- one worker at a time ---------- */
async function hold(work, { wait = false } = {}) {
  const me = randomBytes(6).toString('hex');
  let job;
  for (const until = Date.now() + 8000; ;) {
    let mine = false;
    job = await store.update('job', (j) => { mine = !!j && !(j.lease && j.lease.until > Date.now()); return mine ? { ...j, lease: { me, until: Date.now() + 70000 } } : undefined; });
    if (mine) break;
    if (!job || !wait) return job;   // somebody else is on it: just say how things stand
    if (Date.now() > until) fail('Publish sedang memproses satu langkah. Coba lagi sebentar.', 409);
    await new Promise((r) => setTimeout(r, 400));
  }
  // saved after every step that changed something outside, still holding the lease
  const keep = (lease) => store.update('job', (j) => (j?.lease?.me === me && j.id === job.id ? { ...job, ...(lease ? { lease: j.lease } : { lease: null }) } : undefined));
  try { await work(job, () => keep(true)); } finally { await keep(false); }
  return store.load('job');
}

/* ---------- the steps: each answers true to go on, false to wait ---------- */
const steps = {
  async commit(job, saved) {
    const mark = `${TRAILER}: ${job.id}`;
    for (let round = 0; ; round++) {
      const parent = await github.head(github.WORK);
      const [recent, base, before] = await Promise.all([github.compare(github.LIVE, parent), github.commit(parent), drafts.listsAt(parent)]);
      const made = recent.commits.find((c) => c.commit.message.includes(mark)) || (base.message?.includes(mark) ? { sha: parent } : null);
      if (made) { job.commit = made.sha; break; }
      let lists = { projects: before.projects, archived: before.archived, site: before.site };
      for (const item of job.items) {
        const now = drafts.current(before, item.id);
        if (fingerprint(now) !== item.base) stop('changed', `"${item.title}" berubah saat publish dimulai. Buka lagi, pilih versi yang dipakai, lalu publish lagi.`);
        lists = put(lists, item);
      }
      checkAll(lists, job.items);
      const tree = [{ path: DATA_FILE, mode: '100644', type: 'blob', content: serialize({ version: 1, projects: lists.projects }) }];
      if (fingerprint(lists.archived) !== fingerprint(before.archived)) tree.push({ path: ARCHIVE_FILE, mode: '100644', type: 'blob', content: serializeArchive({ version: 1, projects: lists.archived }) });
      if (fingerprint(lists.site) !== fingerprint(before.site)) tree.push({ path: SITE_FILE, mode: '100644', type: 'blob', content: serializeSite(lists.site) });
      const dates = parseDates(await github.fileAt(DATES_FILE, parent)), dated = datesAfter(dates, before, lists, job.at);
      if (serializeDates(dated) !== serializeDates(dates)) tree.push({ path: DATES_FILE, mode: '100644', type: 'blob', content: serializeDates(dated) });
      const started = Date.now();
      for (const item of job.items) for (const path of pathsOf(item)) {
        const up = item.uploads[path.split('/').pop()];
        if (!up) continue;
        if (!job.blobs[up.key]) {
          if (Date.now() - started > 25000) { await saved(); return false; }   // the rest at the next turn
          const bytes = await store.loadUpload(up.key);
          if (!bytes) stop('upload', `Gambar "${path.split('/').pop()}" tidak ada lagi di penyimpanan. Upload ulang lalu publish lagi.`);
          job.blobs[up.key] = await github.makeBlob(bytes);
        }
        tree.push({ path, mode: '100644', type: 'blob', sha: job.blobs[up.key] });
      }
      await saved();
      const made2 = await github.makeTree(base.tree.sha, tree);
      if (made2 === base.tree.sha) { job.commit = null; break; }   // develop already looks exactly like this
      const title = job.items.length === 1 ? `Portfolio: ${VERB[job.items[0].action]} ${job.items[0].title} (${kindOf(job.items[0])})` : `Portfolio: perbarui ${job.items.length} ${job.items.some((i) => sectionOf(i.id)) ? 'bagian' : 'proyek'}`;
      const lines = job.items.map((i) => `- ${VERB[i.action]}: ${i.title} (${kindOf(i)})`).join('\n');
      const sha = await github.makeCommit(`${title}\n\n${lines}\n\n${mark}\n`, made2, parent);
      try { await github.moveBranch(github.WORK, sha); } catch (e) {
        if (e.code === 422 && round < 4) continue;   // someone pushed to develop just now: start again from there
        throw e;
      }
      job.commit = sha;
      break;
    }
    job.state = 'pr';
    await saved();
    await settle(job);
    return true;
  },

  async pr(job, saved) {
    const ahead = await github.compare(github.LIVE, github.WORK);
    if (!ahead.ahead_by) { job.merge = job.commit || await github.head(github.LIVE); job.state = 'merged'; return true; }
    const body = `${job.items.length ? `Dikirim dari dashboard Blancanvas:\n\n${job.items.map((i) => `- ${VERB[i.action]}: ${i.title} (${kindOf(i)})`).join('\n')}` : 'Rilis perubahan yang sudah ada di develop, dari dashboard Blancanvas.'}\n\nDi-merge otomatis setelah semua check wajib lulus.`;
    let pr = await github.openPull();
    if (!pr) pr = await github.makePull(job.items.length === 1 ? `Portfolio: ${job.items[0].title}` : 'Portfolio: rilis dari develop', body)
      .catch(async (e) => (e.code === 422 && await github.openPull()) || Promise.reject(e));
    job.pr = { number: pr.number, url: pr.html_url };
    job.state = 'confirm';
    await saved();
    return true;
  },

  async confirm(job) {
    const tip = await github.head(github.WORK), all = await github.compare(github.LIVE, tip);
    const own = new Set(job.items.flatMap((i) => [DATA_FILE, ARCHIVE_FILE, SITE_FILE, DATES_FILE, ...pathsOf(i)]));
    const others = all.commits.filter((c) => c.sha !== job.commit);
    job.head = tip;
    if (others.length && job.confirmed !== tip) {
      job.others = { total: all.total_commits - (job.commit ? 1 : 0), commits: others.map((c) => ({ sha: c.sha.slice(0, 7), title: c.commit.message.split('\n')[0].slice(0, 160), author: c.commit.author?.name || '', at: c.commit.author?.date || '', url: c.html_url })).reverse(),
        files: (all.files || []).map((f) => ({ name: f.filename, how: f.status, shared: own.has(f.filename) })) };
      return false;   // until `confirm` is called for this very commit
    }
    job.others = null;
    job.state = 'checks';
    return true;
  },

  async checks(job) {
    const pr = await github.pull(job.pr.number);
    if (pr.merged) { job.merge = pr.mergeCommit?.oid; job.state = 'merged'; return true; }
    if (pr.state !== 'OPEN') stop('closed', 'Rilis ini ditutup di GitHub sebelum selesai. Tekan Coba lagi untuk memulai yang baru.');
    if (pr.headRefOid !== job.head) { job.state = 'confirm'; return true; }   // develop moved on: look at it again
    if (pr.mergeable === 'CONFLICTING') await conflict();
    const [required, found] = await Promise.all([github.requiredChecks(), github.reports(job.head)]);
    const names = [...new Set([...REQUIRED(), ...required])];
    job.checks = [...names.map((name) => {
      const mine = found.filter((r) => r.name === name);
      const state = !mine.length ? 'pending' : mine.some((r) => r.state === 'failure') ? 'failure' : mine.some((r) => r.state === 'pending') ? 'pending' : 'success';
      const told = mine.find((r) => r.state === state) || {};
      return { name, required: true, state, says: mine.length ? told.says : 'menunggu check ini muncul', url: told.url || '', rerun: told.rerun || null };
    }), ...found.filter((r) => !names.includes(r.name)).map((r) => ({ ...r, required: false }))];
    const wrong = job.checks.filter((c) => c.required && c.state === 'failure');
    if (wrong.length && !(job.again > Date.now())) stop('checks', 'Pemeriksaan gagal, jadi website tidak berubah. Alasannya ada di daftar pemeriksaan.');
    if (job.checks.some((c) => c.required && c.state !== 'success')) return false;
    job.state = 'merge';
    return true;
  },

  async merge(job, saved) {
    const pr = await github.pull(job.pr.number);
    if (pr.merged) { job.merge = pr.mergeCommit?.oid; job.state = 'merged'; return true; }
    if (pr.state !== 'OPEN') stop('closed', 'Rilis ini ditutup di GitHub sebelum selesai. Tekan Coba lagi untuk memulai yang baru.');
    if (pr.headRefOid !== job.head) { job.state = 'confirm'; return true; }
    job.waits = '';
    if (pr.mergeable === 'CONFLICTING') await conflict();
    if (pr.reviewDecision === 'CHANGES_REQUESTED') { job.waits = 'changes'; return false; }
    if (pr.reviewDecision === 'REVIEW_REQUIRED') { job.waits = 'review'; return false; }
    if (pr.mergeable !== 'MERGEABLE') { job.waits = 'github'; return false; }   // GitHub is still working it out
    if (pr.mergeStateStatus === 'BEHIND') stop('behind', 'Rilis ini perlu disesuaikan dulu dengan isi website terbaru. Tekan Coba lagi untuk memperbaruinya.');
    if (pr.mergeStateStatus === 'BLOCKED') { job.waits = 'blocked'; return false; }
    try {
      job.merge = (await github.mergePull(job.pr.number, job.head, `Merge develop into main (#${job.pr.number})`)).sha;
    } catch (e) {
      if (e.code === 409) { job.state = 'confirm'; return true; }   // the branch moved in this very moment
      if (e.code === 405) { job.waits = 'blocked'; job.said = e.said; return false; }
      throw e;
    }
    job.state = 'merged'; job.mergedAt = new Date().toISOString();
    await saved();
    return true;
  },

  async merged(job) {
    const site = await fetch(`${SITE}/version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const on = /^[0-9a-f]{40}$/.test(site?.commit || '') ? site.commit : null;
    if (on && (on === job.merge || ['ahead', 'identical'].includes((await github.compare(job.merge, on).catch(() => null))?.status))) {
      return live(job);
    }
    const vercel = (await github.reports(job.merge)).filter((r) => r.name === 'Vercel');
    if (!on && vercel.some((r) => r.state === 'success')) {   // the site does not say which commit it is: Vercel is done, and the data it serves is the merged data
      const equal = await Promise.all([DATA_FILE, ...(job.items.some((i) => sectionOf(i.id)) ? [SITE_FILE] : [])].map(async (file) => {
        const [served, merged] = await Promise.all([fetch(`${SITE}/${file}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null), github.fileAt(file, job.merge)]);
        return served !== null && served === merged;
      }));
      if (equal.every(Boolean)) { return live(job); }
    }
    const wrong = vercel.find((r) => r.state === 'failure');
    if (wrong && !(job.again > Date.now())) stop('deploy', 'Rilis sudah disetujui, tetapi website gagal diperbarui. Yang tayang masih versi sebelumnya.', { url: wrong.url });
    return false;
  },
};
async function live(job) {
  job.state = 'live'; job.liveAt = new Date().toISOString();
  try {   // the site is live whatever happens here
    const [first] = (await github.commit(job.merge)).parents;   // what was live before this release
    await afterPublish(await drafts.listsAt(first?.sha || first), await drafts.listsAt(job.merge));
    job.indexing = true;
  } catch (e) { console.error('publish: indexing', e.message); }
  return false;
}
async function conflict() {
  const base = (await github.compare(github.LIVE, github.WORK)).merge_base_commit.sha;
  const [ours, theirs] = await Promise.all([github.compare(base, github.WORK), github.compare(base, github.LIVE)]);
  const names = new Set((ours.files || []).map((f) => f.filename));
  stop('conflict', 'Ada bagian yang juga diubah langsung di website, jadi keduanya tidak bisa digabung otomatis.', { files: (theirs.files || []).map((f) => f.filename).filter((f) => names.has(f)) });
}

/* the commit is on develop: its drafts are done. A draft that was edited after Publish was pressed stays, on top of what is now on develop. */
async function settle(job) {
  const uploads = job.items.map((i) => i.uploads);
  await store.update('drafts', (all) => {
    if (!all) return undefined;
    for (const item of job.items) {
      const d = all[item.id];
      if (d && item.action === 'delete') { uploads.push(d.uploads, d.was?.uploads); delete all[item.id]; }   // nothing is left to edit
      else if (d && d.rev === item.rev) delete all[item.id]; else if (d) d.base = fingerprint(item.entry);
    }
    return all;
  });
  for (const u of uploads) await drafts.dropUnused(u);
}

/* ---------- what the dashboard calls ---------- */
export async function advance() {
  const now = await status();
  if (!now || DONE.includes(now.state)) return now;
  return hold(run);
}
async function run(job, saved) {
  const until = Date.now() + 20000;
  try {
    while (steps[job.state] && Date.now() < until) if (!await steps[job.state](job, saved)) break;
    job.trouble = '';
  } catch (e) {
    if (e.stop || e.status === 400) { job.failedAt = job.state; job.state = 'failed'; job.error = e.stop || { reason: 'data', message: e.message }; return; }
    console.error('publish:', job.state, e.message);
    if (e.code && e.code < 500 && ![403, 408, 429].includes(e.code)) { job.failedAt = job.state; job.state = 'failed'; job.error = { reason: 'github', message: `GitHub menolak langkah ini: ${e.said || e.message}` }; return; }
    job.trouble = e.code === 403 ? `GitHub menolak akses: ${e.said}. Periksa izin GitHub App.` : 'GitHub sedang tidak bisa dihubungi. Dashboard mencoba lagi otomatis.';
  }
}
export const confirm = (head) => hold(async (job, saved) => {
  if (job.state !== 'confirm' || !job.others) return;
  if (job.head !== head) fail('Ada perubahan baru lagi. Periksa daftar yang terbaru dulu.', 409);
  job.confirmed = head;
  await saved();
  await run(job, saved);
}, { wait: true });
export const retry = () => hold(async (job, saved) => {
  if (job.state !== 'failed') return;
  const { reason } = job.error, from = job.failedAt;
  job.error = null; job.trouble = '';
  if (reason === 'checks') {
    // GitHub's own checks can be run again; nothing is committed. Others (Vercel) are read again.
    for (const c of job.checks.filter((x) => x.state === 'failure' && x.rerun)) await github.rerun(c.rerun).catch((e) => console.error('rerun:', e.message));
    job.again = Date.now() + 20000;
  }
  if (reason === 'behind') await github.updatePull(job.pr.number);
  if (reason === 'deploy') job.again = Date.now() + 20000;
  job.state = reason === 'deploy' ? 'merged' : from === 'commit' && !job.commit ? 'commit' : 'pr';
  await saved();
  await run(job, saved);
}, { wait: true });
export const cancel = () => hold(async (job) => { if (['merged', 'live'].includes(job.state)) fail('Rilis sudah disetujui, tidak bisa dihentikan'); job.state = 'stopped'; }, { wait: true });

/* what the browser gets: never the uploads or the project data */
export const view = (job) => job && { ...job, items: job.items.map(({ id, title, category, action }) => ({ id, title, category, action })), blobs: undefined, lease: undefined, busy: !!(job.lease && job.lease.until > Date.now()) };
