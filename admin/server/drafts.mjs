/* Drafts: changes that are not on the site yet. They live only in the private storage (store.mjs) until the owner publishes them.
     { id, action: 'save' | 'archive' | 'restore' | 'delete', entry, uploads: { file name: { key, w, h } }, base, rev, at, shelved, was }
   `base` is the fingerprint of the project on develop when the draft was started (null for a new project): it shows when the project was changed somewhere else meanwhile.
   A part of the site besides the projects (admin/kit.mjs) is drafted in the same way, with the id "site.<name>" and only the action 'save'.
   The published side is read from GitHub (develop, and main for what is live); without GitHub, on this computer, from the files of this folder. */
import { readFile } from 'node:fs/promises';
import { imageSize } from 'image-size';
import * as github from './github.mjs';
import * as store from './store.mjs';
import { SECTIONS } from '../kit.mjs';
import { SITE_FILE, allPictures, checkSection, parseSite, sectionOf, siteId, sitePictures } from './site.mjs';
import { ARCHIVE_FILE, CATEGORIES, DATA_FILE, addressOf, checkEntry, fileNameOk, fingerprint, parse, parseArchive, picturesOf, slugOk, taken, withoutId } from './portfolio.mjs';

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const here = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
export const same = (a, b) => fingerprint(a) === fingerprint(b);

/* ---------- what is published ---------- */
const kept = new Map();   // a commit never changes, so its lists are read once
export async function listsAt(sha) {
  if (!kept.has(sha)) {
    const [data, archive, site] = await Promise.all([github.fileAt(DATA_FILE, sha), github.fileAt(ARCHIVE_FILE, sha), github.fileAt(SITE_FILE, sha)]);
    if (kept.size > 20) kept.clear();
    kept.set(sha, { ready: data !== null, projects: data === null ? [] : parse(data).projects, archived: parseArchive(archive).projects, site: site === null ? null : parseSite(site) });
  }
  return structuredClone(kept.get(sha));
}
let bundled;
export const deployed = async () => (bundled ??= { projects: parse(await here(DATA_FILE)).projects, archived: parseArchive(await here(ARCHIVE_FILE).catch(() => '')).projects, site: parseSite(await here(SITE_FILE)) });
export async function published() {
  if (!github.configured()) {
    bundled = undefined;   // the files of this folder may be edited while the local server runs
    const lists = await deployed();
    return { git: false, work: structuredClone(lists), live: structuredClone(lists) };
  }
  const [workSha, liveSha] = await Promise.all([github.head(github.WORK), github.head(github.LIVE)]);
  const [work, live] = await Promise.all([listsAt(workSha), listsAt(liveSha)]);
  return { git: true, workSha, liveSha, work, live };
}
export const current = (lists, id) => (sectionOf(id) ? lists.site?.[sectionOf(id)] : lists.projects.find((p) => p.id === id) || lists.archived.find((p) => p.id === id)) || null;

/* The address of a published picture: the site's own copy when this deployment has it, otherwise the file on GitHub (the repository is public). */
export async function pictureAddress(workSha) {
  const own = await deployed(), have = new Set([...[...own.projects, ...own.archived].flatMap(picturesOf), ...allPictures(own.site)]);
  return (path) => (have.has(path) || !workSha ? `/${encodeURI(path)}` : `${github.RAW}/${github.REPO}/${workSha}/${encodeURI(path)}`);
}

/* ---------- drafts ---------- */
export const all = async () => (await store.load('drafts')) || {};
const nameOf = (path) => decodeURI(path).split('/').pop();
const frontOf = (p) => (p.category === 'web' ? nameOf(p.files[0]?.asset || '') : p.cover || p.posts[0] || '');
const pathOf = (p, name) => (p.category === 'web' ? decodeURI(p.files.find((f) => nameOf(f.asset) === name)?.asset || '') : p.folder + name);
export const uploadUrl = (key) => `/api/admin?do=image&key=${key}`;

export async function overview() {
  const [now, drafts] = await Promise.all([published(), all()]);
  const address = await pictureAddress(now.workSha);
  const ids = new Set([...now.work.projects, ...now.work.archived, ...Object.values(drafts).filter((d) => !sectionOf(d.id)).map((d) => d.entry)].map((p) => p.id));
  const list = [...ids].map((id) => {
    const d = drafts[id], work = current(now.work, id), live = now.live.projects.find((p) => p.id === id);
    const archived = now.work.archived.some((p) => p.id === id), p = d?.entry || work, front = frontOf(p), up = d?.uploads?.[front];
    return { id, category: p.category, title: p.title, slug: p.slug, sector: p.sector || '', type: p.type || '', showcase: !!p.showcase,
      status: d?.shelved ? 'archived' : !work ? 'draft' : archived ? 'archived' : live ? 'published' : 'draft',
      change: d && !d.shelved ? (!work ? 'new' : archived && d.action === 'archive' ? 'save' : d.action) : '', rev: d?.rev || 0, at: d?.at || '', shelved: !!d?.shelved,
      clash: !!d && !!work && d.base !== fingerprint(work),
      noId: d && !d.shelved && !['delete', 'archive'].includes(d.action) ? withoutId(p) : [],   // texts without an Indonesian version
      waiting: !!work && (archived ? !!live : !same(work, live)),   // on develop already, not on the site yet
      count: p.category === 'web' ? p.files.length : p.posts.length, thumb: up ? uploadUrl(up.key) : front ? address(pathOf(p, front)) : '' };
  });
  // deleted on develop already, not on the site yet
  const removed = now.live.projects.filter((p) => !ids.has(p.id)).map((p) => ({ id: p.id, title: p.title }));
  const sections = Object.entries(SECTIONS).map(([name, { label, about }]) => {
    const d = drafts[siteId(name)], work = current(now.work, siteId(name));
    return { id: siteId(name), name, title: label, about, off: (d?.entry || work)?.shown === false, change: d ? 'save' : '', rev: d?.rev || 0, at: d?.at || '', clash: !!d && d.base !== fingerprint(work), waiting: !same(work, current(now.live, siteId(name))) };
  });
  return { git: now.git, projects: list, removed, sections };
}

function checkUploads(sent = {}) {
  const uploads = {};
  for (const [name, u] of Object.entries(sent)) {
    if (!fileNameOk(name) || !store.uploadKey(u?.key) || !(u.w > 0) || !(u.h > 0)) fail('Data upload tidak valid');
    uploads[name] = { key: u.key, w: Math.round(u.w), h: Math.round(u.h) };
  }
  return uploads;
}

/* ---------- the other parts of the site ---------- */
export async function openSection(name) {
  const id = siteId(name);
  if (!sectionOf(id)) fail('Bagian tidak ditemukan', 404);
  const [now, drafts] = await Promise.all([published(), all()]), d = drafts[id], work = current(now.work, id);
  const entry = d?.entry || work || (await deployed()).site[name], uploads = d?.uploads || {}, address = await pictureAddress(now.workSha);
  const pictures = Object.fromEntries(sitePictures(name, entry).map((path) => { const u = uploads[nameOf(path)]; return [path, u ? uploadUrl(u.key) : address(path)]; }));
  return { id, entry, uploads, pictures, rev: d?.rev || 0, clash: !!d && d.base !== fingerprint(work) };
}
export async function saveSection({ id, rev, entry: given, uploads: sent }) {
  const name = sectionOf(id);
  if (!name) fail('Bagian tidak ditemukan', 404);
  const uploads = checkUploads(sent), entry = checkSection(name, given), work = current((await published()).work, id);
  const onSite = sitePictures(name, work || (await deployed()).site[name]);
  let draft, old = {};
  await store.update('drafts', (drafts) => {
    drafts ||= {};
    const before = drafts[id];
    if ((before?.rev || 0) !== (rev || 0)) fail('Draft ini sudah diubah di tab lain. Muat ulang dulu.', 409);
    // every picture must be on the site already or uploaded with this draft
    const known = new Set([...onSite, ...sitePictures(name, before?.entry).filter((p) => !before.uploads?.[nameOf(p)])]), used = {};
    for (const path of sitePictures(name, entry)) { const n = nameOf(path); if (uploads[n]) used[n] = uploads[n]; else if (!known.has(path)) fail(`Gambar "${n}" belum terupload`); }
    old = before?.uploads || {};
    if (work && same(entry, work) && !Object.keys(used).length) { draft = { id, rev: 0 }; const { [id]: gone, ...rest } = drafts; return rest; }   // nothing differs from what is published
    draft = { id, action: 'save', entry, uploads: used, base: before ? before.base : fingerprint(work), rev: (before?.rev || 0) + 1, at: new Date().toISOString() };
    return { ...drafts, [id]: draft };
  });
  await dropUnused(old);
  return draft;
}
const projectOnly = (id) => { if (sectionOf(id)) fail('Hanya untuk proyek'); };

export async function open(id) {
  projectOnly(id);
  const [now, drafts] = await Promise.all([published(), all()]);
  const d = drafts[id], work = current(now.work, id), entry = d?.entry || work;
  if (!entry) fail('Proyek tidak ditemukan', 404);
  const address = await pictureAddress(now.workSha), uploads = d?.uploads || {};
  const pictures = Object.fromEntries(picturesOf(entry).map((path) => { const n = nameOf(path); return [n, uploads[n] ? uploadUrl(uploads[n].key) : address(path)]; }));
  return { entry, uploads, pictures, rev: d?.rev || 0, isNew: !work, address: work?.slug || '', archived: now.work.archived.some((p) => p.id === id), clash: !!d && !!work && d.base !== fingerprint(work) };
}

/* The parts of an entry the server decides itself: where the pictures go, and the copy of the words that Web Chapters shows. */
function settle(entry, uploads, work) {
  // the folder carries the id, not the slug: projects of two categories may share a slug, never a picture. A published project keeps its folder.
  const kept = work?.category === 'web' && work.files.map((f) => decodeURI(f.asset).match(/^assets\/projects\/[^/]+\//)?.[0]).find(Boolean);
  const own = kept || `assets/projects/${entry.id}/`;
  if (work && entry.category !== work.category) fail('Kategori proyek yang sudah terbit tidak bisa diubah');   // the address may change: the editor warns that the old link stops working
  if (entry.category !== 'web') return { ...entry, folder: work ? work.folder : own };
  const place = (v) => (uploads[nameOf(v)] ? encodeURI(own + nameOf(v)) : v);
  const files = (entry.files || []).map((f) => ({ ...f, asset: place(f.asset), thumb: place(f.thumb) }));
  if (!entry.chapter) return { ...entry, files };
  const tall = (files.find((f) => f.id === 'full-page') || files[0])?.asset;
  return { ...entry, files, chapter: { ...entry.chapter, desc: entry.description || '', url: entry.live || entry.chapter.url, ...(tall ? { thumb: tall, shot: tall } : {}) } };
}

export async function save({ id, rev, entry: given, uploads: sent = {} }) {
  projectOnly(id);
  if (!given || typeof given !== 'object' || !CATEGORIES[given.category]) fail('Kategori tidak dikenal');
  if (!String(given.title || '').trim()) fail('Isi nama proyek dulu');
  if (!slugOk(given.slug)) fail('Alamat (slug) hanya boleh huruf kecil, angka, dan tanda hubung');
  const uploads = checkUploads(sent);
  const now = await published();
  const work = id ? current(now.work, id) : null;
  const everyone = [...now.work.projects, ...now.work.archived];
  let draft, old = {};
  await store.update('drafts', (drafts) => {
    drafts ||= {};
    const before = id ? drafts[id] : null;
    if (id && !work && !before) fail('Proyek tidak ditemukan', 404);
    if (before?.action === 'delete') fail(LEAVING, 409);
    if ((before?.rev || 0) !== (rev || 0)) fail('Draft ini sudah diubah di tab lain. Muat ulang dulu.', 409);
    let key = id;
    if (!key) for (let n = 1; !key || current(now.work, key) || drafts[key]; n++) key = `${given.category}-${given.slug}${n > 1 ? `-${n}` : ''}`;
    if ([...everyone, ...Object.values(drafts).map((d) => d.entry)].some((p) => p.id !== key && p.slug && addressOf(p) === addressOf(given))) fail(taken(given));
    const entry = checkEntry(settle({ ...given, id: key }, uploads, work), { draft: true });
    // every picture must be on the site already or uploaded with this draft
    const known = new Set(work ? picturesOf(work) : []), used = {};
    for (const path of picturesOf(entry)) {
      const n = nameOf(path);
      if (uploads[n]) used[n] = uploads[n]; else if (!known.has(path)) fail(`Gambar "${n}" belum terupload`);
    }
    old = before?.uploads || {};
    const wasArchived = now.work.archived.some((p) => p.id === key);
    // editing keeps what was asked for before; an archived project stays archived until Restore is pressed
    const action = before && work ? before.action : wasArchived ? 'archive' : 'save';
    if (work && same(entry, work) && !Object.keys(used).length && action === (wasArchived ? 'archive' : 'save')) {   // nothing differs from what is published
      draft = { id: key, rev: 0 };
      const { [key]: gone, ...rest } = drafts;
      return rest;
    }
    draft = { id: key, action, entry, uploads: used, base: before ? before.base : fingerprint(work), rev: (before?.rev || 0) + 1, at: new Date().toISOString() };
    return { ...drafts, [key]: draft };
  });
  await dropUnused(old);
  return draft;
}

const LEAVING = 'Proyek ini ditandai untuk dihapus. Tekan Batal hapus dulu.';
/* archive, restore: for a published project a change that waits for Publish; a draft that was never published is only put aside, inside the dashboard */
export async function change(id, action) {
  projectOnly(id);
  const now = await published(), work = current(now.work, id), archived = now.work.archived.some((p) => p.id === id);
  await store.update('drafts', (drafts) => {
    drafts ||= {};
    const d = drafts[id];
    if (d?.action === 'delete') fail(LEAVING, 409);
    if (!work) {
      if (!d) fail('Proyek tidak ditemukan', 404);
      return { ...drafts, [id]: { ...d, shelved: action === 'archive', rev: d.rev + 1, at: new Date().toISOString() } };
    }
    const next = { id, action, entry: d?.entry || work, uploads: d?.uploads || {}, base: d ? d.base : fingerprint(work), rev: (d?.rev || 0) + 1, at: new Date().toISOString() };
    // asking for what is already published takes the waiting change back
    if ((action === 'archive') === archived) {
      if (same(next.entry, work) && !Object.keys(next.uploads).length) { const { [id]: gone, ...rest } = drafts; return rest; }
      next.action = archived ? 'archive' : 'save';
    }
    return { ...drafts, [id]: next };
  });
}
/* delete: a draft that was never published is gone at once; a published project waits for Publish, and until then `keepProject` puts everything back,
   the changes that were waiting (`was`) included. The picture files stay in the repository: other pages may show them. */
export async function remove(id) {
  projectOnly(id);
  const work = current((await published()).work, id);
  if (!work) { if (!(await all())[id]) fail('Proyek tidak ditemukan', 404); return discard(id); }
  await store.update('drafts', (drafts) => {
    drafts ||= {};
    const d = drafts[id];
    if (d?.action === 'delete') return undefined;
    return { ...drafts, [id]: { id, action: 'delete', entry: work, uploads: {}, base: fingerprint(work), rev: (d?.rev || 0) + 1, at: new Date().toISOString(), was: d || null } };
  });
}
export async function keepProject(id) {
  const job = await store.load('job');
  if (job?.state === 'commit' && job.items.some((i) => i.id === id)) fail('Penghapusan ini sedang dipublish', 409);
  await store.update('drafts', (drafts) => {
    const d = drafts?.[id];
    if (d?.action !== 'delete') return undefined;
    if (d.was) return { ...drafts, [id]: { ...d.was, rev: d.rev + 1 } };
    const { [id]: gone, ...rest } = drafts;
    return rest;
  });
}
export async function discard(id) {
  let gone;
  await store.update('drafts', (drafts) => { if (!drafts?.[id]) return undefined; const { [id]: d, ...rest } = drafts; gone = d; return rest; });
  if (gone) await dropUnused({ ...gone.was?.uploads, ...gone.uploads });
}
/* the project was changed on develop after this draft was started: keep the draft anyway */
export async function keepMine(id) {
  const work = current((await published()).work, id);
  await store.update('drafts', (drafts) => (drafts?.[id] ? { ...drafts, [id]: { ...drafts[id], base: fingerprint(work), rev: drafts[id].rev + 1 } } : undefined));
}

/* uploads no draft and no running publish needs any more */
export async function dropUnused(uploads) {
  const [drafts, job] = await Promise.all([all(), store.load('job')]);
  const used = new Set([...Object.values(drafts).flatMap((d) => [d, d.was || {}]), ...(job && !job.commit ? job.items : [])].flatMap((d) => Object.values(d.uploads || {}).map((u) => u.key)));
  await Promise.all(Object.values(uploads || {}).filter((u) => !used.has(u.key)).map((u) => store.dropUpload(u.key).catch((e) => console.error('upload:', e.message))));
}

/* ---------- a picture from the owner's computer ---------- */
const KINDS = { jpg: ['jpg', 'image/jpeg'], png: ['png', 'image/png'], webp: ['webp', 'image/webp'], gif: ['gif', 'image/gif'] };
/* the size limit of the portfolio, in bytes: a picture, a full page screenshot of a website, and any file at all (Vercel refuses request bodies above 4.5 MB; only an animation may be that big) */
export const LIMITS = { picture: 1e6, page: 2e6, file: 4 * 1024 * 1024 };
const moves = (b) => b.toString('latin1', 0, 3) === 'GIF' || (b.toString('latin1', 8, 16) === 'WEBPVP8X' && !!(b[20] & 2));
export async function upload(bytes, page = false) {
  let size;
  try { size = imageSize(bytes); } catch { fail('File ini bukan gambar yang bisa dibaca. Pakai JPG, PNG, WebP, atau GIF.', 415); }
  const kind = KINDS[size.type];   // read from the file itself; its name is not trusted
  if (!kind) fail('Pakai gambar JPG, PNG, WebP, atau GIF.', 415);
  const most = page ? LIMITS.page : LIMITS.picture;
  if (bytes.length > most && !moves(bytes)) fail(`Gambar masih di atas ${most / 1e6} MB. Refresh dashboard, lalu upload lagi supaya dikompres otomatis.`, 413);
  const turned = size.orientation >= 5;
  return { key: await store.saveUpload(bytes, ...kind), ext: kind[0], w: turned ? size.height : size.width, h: turned ? size.width : size.height };
}
export const typeOf = (key) => KINDS[key.split('.').pop()][1];
