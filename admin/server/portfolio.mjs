/* The portfolio's data files and their rules, shared by the dashboard, the publishing steps, the build and the tests.
     js/projects-data.js    every project the public site shows (the site's only list of projects)
     content/archive.json   projects taken off the site; never sent to visitors, so they can be put back later
   Everything the dashboard sends is checked here: unknown fields are refused and addresses must be https or the site's own files. */
import { createHash } from 'node:crypto';

export const DATA_FILE = 'js/projects-data.js';
export const ARCHIVE_FILE = 'content/archive.json';
export const CATEGORIES = { feed: 'Feed Design', story: 'Instastory Design', web: 'Web Design' };
export const TYPES = { practice: 'Design Practice', challenge: 'Design Challenge', concept: 'Concept Project' };

const HEAD = `/* THE PROJECTS OF THE PORTFOLIO: the one list every page reads (js/content.js builds the pages from it).
   Written by the dashboard (admin.blancanvas.id). It is strict JSON between the = and the last ;, so it can also be edited by hand;
   node build.mjs checks it. Field guide: admin/README.md. */
window.BLAN_PORTFOLIO = `;
export const serialize = (data) => `${HEAD}${JSON.stringify(data, null, 2)};\n`;
export function parse(source) {
  const from = source.indexOf('window.BLAN_PORTFOLIO = ');
  if (from < 0) throw new Error(`${DATA_FILE}: data tidak ditemukan`);
  return JSON.parse(source.slice(source.indexOf('{', from), source.lastIndexOf('}') + 1));
}
export const serializeArchive = (data) => `${JSON.stringify(data, null, 2)}\n`;
export const parseArchive = (source) => (source ? JSON.parse(source) : { version: 1, projects: [] });

// the same project always has the same fingerprint, whatever the order of its fields
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
export const fingerprint = (entry) => (entry ? createHash('sha256').update(JSON.stringify(sorted(entry))).digest('hex').slice(0, 24) : null);

/* ---------- the checks ---------- */
export const bad = (why) => { throw Object.assign(new Error(why), { status: 400 }); };
export const text = (max = 1500) => (v, at) => (typeof v === 'string' && v.length <= max ? v : bad(`${at}: teks tidak valid atau terlalu panjang`));
export const need = (max = 120) => (v, at) => (text(max)(v, at).trim() ? v : bad(`${at}: wajib diisi`));
const yes = (v, at) => (typeof v === 'boolean' ? v : bad(`${at}: harus ya atau tidak`));
const size = (v, at) => (Number.isInteger(v) && v > 0 && v < 40000 ? v : bad(`${at}: ukuran tidak valid`));
const hex = (v, at) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : bad(`${at}: warna harus #rrggbb`));
export const https = (v, at) => { try { const u = new URL(v); if (u.protocol === 'https:' && !u.username && !/["'<>\\\s]/.test(v) && v.length < 500) return v; } catch { /* below */ } return bad(`${at}: harus alamat lengkap yang diawali https://`); };
const one = (...values) => (v, at) => (values.includes(v) ? v : bad(`${at}: pilihan tidak dikenal`));
const list = (check, max) => (v, at) => (Array.isArray(v) && v.length <= max ? v.map((x, i) => check(x, `${at} ${i + 1}`)) : bad(`${at}: daftar tidak valid`));
const shape = (fields, required = []) => (v, at) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) bad(`${at}: data tidak valid`);
  for (const k of required) if (v[k] === undefined) bad(`${at}: ${k} wajib ada`);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Object.hasOwn(fields, k) ? fields[k](x, `${at}: ${k}`) : bad(`${at}: kolom "${k}" tidak dikenal`)]));
};
const map = (keyCheck, check, max) => (v, at) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length > max) bad(`${at}: data tidak valid`);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => { if (['__proto__', 'constructor', 'prototype'].includes(k)) bad(`${at}: nama tidak valid`); return [keyCheck(k, at), check(x, `${at} "${k.slice(0, 40)}"`)]; }));
};

export const slugOk = (v) => typeof v === 'string' && v.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const idOk = (v, at) => (typeof v === 'string' && slugOk(v.slice(v.indexOf('-') + 1)) && /^[a-z0-9-]{1,80}$/.test(v) ? v : bad(`${at}: tidak valid`));   // <category>-<slug>, so it may be longer than a slug
const slug = (v, at) => (slugOk(v) ? v : bad(`${at}: hanya huruf kecil, angka, dan tanda hubung`));
export const fileNameOk = (v) => typeof v === 'string' && v.length <= 120 && /^[A-Za-z0-9][A-Za-z0-9 _.-]*\.(?:jpe?g|png|webp|gif)$/i.test(v) && !v.includes('..');
const fileName = (v, at) => (fileNameOk(v) ? v : bad(`${at}: nama file tidak valid`));
const folder = (v, at) => (typeof v === 'string' && /^assets\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(v) ? v : bad(`${at}: folder tidak valid`));
const picture = (v, at) => (typeof v === 'string' && v.length < 300 && /^assets\/[A-Za-z0-9][A-Za-z0-9 %_./-]*$/.test(v) && !v.includes('..') ? v : bad(`${at}: alamat gambar tidak valid`));

const words = { headline: text(160), description: text(), spark: text(), mess: text(), magic: text(), tools: list(text(60), 20), remarks: text() };
const shared = { id: idOk, category: one('feed', 'story', 'web'), slug, title: need(), type: one('', ...Object.keys(TYPES)), description: text(), tools: list(text(60), 20), remarks: text(), tr: map((k) => k, text(), 300) };
const gallery = { ...shared, live: https, sector: text(80), showcase: yes, folder, cover: (v, at) => (v === '' ? v : fileName(v, at)), posts: list(fileName, 60), carousels: list(list(fileName, 20), 30), sizes: map(fileName, (v, at) => (Array.isArray(v) && v.length === 2 ? v.map((n) => size(n, at)) : bad(`${at}: ukuran tidak valid`)), 61),
  color: hex, ink: hex, accent: hex, spark: text(), mess: text(), magic: text(), details: map(fileName, shape(words), 61), links: map(fileName, https, 61) };
const site = { ...shared, live: https, bg: hex,
  files: list(shape({ id: one('homepage', 'full-page'), title: need(), asset: picture, thumb: picture, tw: size, alt: text(300), width: size, height: size, format: text(80) }, ['id', 'title', 'asset', 'thumb', 'width', 'height']), 2),
  chapter: shape({ kind: text(80), year: text(12), deco: one('', 'thief', 'pig', 'ninja', 'bath', 'bloom', 'kopi', 'orbit', 'clay'), bg: hex, accent: hex, ink: hex, desc: text(), url: https, host: text(120), mode: one('live', 'shot'), thumb: picture, shot: picture, live: https }, ['url', 'thumb', 'shot']) };
const base = ['id', 'category', 'slug', 'title'];

/* One project. `draft: true` lets an unfinished project be saved (no pictures yet); publishing always asks for the whole thing. */
export function checkEntry(v, { draft = false } = {}) {
  const name = typeof v?.title === 'string' && v.title.trim() ? v.title.trim().slice(0, 60) : 'Proyek';
  const entry = v?.category === 'web' ? shape(site, [...base, 'files'])(v, name) : shape(gallery, [...base, 'folder', 'posts', 'details'])(v, name);
  if (entry.category === 'web') {
    if (new Set(entry.files.map((f) => f.id)).size !== entry.files.length) bad(`${name}: gambar ganda`);
    if (!draft && !entry.files.some((f) => f.id === 'homepage')) bad(`${name}: gambar Homepage wajib ada`);
    return entry;
  }
  const lower = entry.posts.map((n) => n.toLowerCase());
  if (new Set(lower).size !== lower.length) bad(`${name}: ada nama file yang sama di galeri`);
  if (!draft && !entry.posts.length) bad(`${name}: galeri masih kosong`);
  if (!draft && !entry.cover) bad(`${name}: cover belum dipilih`);
  // a carousel is two pictures or more that stand next to each other in the gallery, in slide order
  if (entry.carousels && entry.category !== 'feed') bad(`${name}: carousel hanya untuk Feed`);
  for (const set of entry.carousels || []) {
    const at = entry.posts.indexOf(set[0]);
    if (set.length < 2 || at < 0 || set.some((n, i) => entry.posts[at + i] !== n)) bad(`${name}: susunan carousel tidak valid`);
  }
  if (new Set((entry.carousels || []).flat()).size !== (entry.carousels || []).flat().length) bad(`${name}: satu gambar ada di dua carousel`);
  for (const k of Object.keys(entry.details)) if (!lower.includes(k.toLowerCase())) bad(`${name}: caption khusus untuk "${k}" tidak punya gambar`);
  for (const k of Object.keys(entry.links || {})) if (!lower.includes(k.toLowerCase())) bad(`${name}: link untuk "${k}" tidak punya gambar`);
  return entry;
}

/* The texts of a project that have no Indonesian version yet, by the names the dashboard gives them: said before publishing, never a reason to refuse.
   The name of the project is left out (it is the name of a client). A text that is the same in both languages counts as done once it is filled in twice. */
const SAID = { headline: 'Judul', description: 'Deskripsi', spark: 'The Idea', mess: 'The Challenge', magic: 'The Solution', remarks: 'Notes' };
export function withoutId(entry) {
  const tr = entry.tr || {}, plain = (t) => t.replace(/\s+/g, ' ').trim();
  const lacking = (o) => Object.keys(SAID).filter((k) => typeof o[k] === 'string' && plain(o[k]) && !(Object.hasOwn(tr, plain(o[k])) && tr[plain(o[k])].trim())).map((k) => SAID[k]);
  return [['', entry], ...Object.entries(entry.details || {}).sort(([a], [b]) => entry.posts.indexOf(a) - entry.posts.indexOf(b))].map(([file, o]) => ({ file, fields: lacking(o) })).filter((x) => x.fields.length);
}

/* An address belongs to one category: a client's Feed, Instastory and Web projects may share the same slug (/feed-works/x, /story-works/x, /web-works/x). */
export const addressOf = (p) => `${p.category}/${p.slug}`;
export const taken = (p) => `Alamat "${p.slug}" sudah dipakai proyek ${CATEGORIES[p.category]} lain`;

/* The whole public list: every project, and the rules that keep each section of the site working. */
export function checkPortfolio(data, archive = { projects: [] }) {
  if (!data || !Array.isArray(data.projects) || data.projects.length > 300) bad('Daftar proyek tidak valid');
  const projects = data.projects.map((p) => checkEntry(p)), put = archive.projects.map((p) => checkEntry(p));
  const ids = new Set(), slugs = new Set();
  for (const p of [...projects, ...put]) {
    if (ids.has(p.id)) bad(`${p.title}: id ganda`);
    if (slugs.has(addressOf(p))) bad(taken(p));
    ids.add(p.id); slugs.add(addressOf(p));
  }
  const of = (c) => projects.filter((p) => p.category === c);
  if (!of('feed').some((p) => p.showcase)) bad('Minimal satu proyek Feed harus tampil di "A Few Feed Faves"');
  if (of('feed').filter((p) => p.showcase).length > 4) bad('"A Few Feed Faves" memuat paling banyak empat proyek. Matikan salah satu dulu.');
  if (!of('story').length) bad('Minimal satu proyek Instastory harus tampil');
  if (!of('web').some((p) => p.chapter)) bad('Minimal satu proyek Web harus tampil di Web Chapters');
  return projects;
}

/* every picture of a project, as a path in the repository */
export function picturesOf(entry) {
  const plain = (p) => decodeURI(p);
  if (entry.category === 'web') return [...new Set([...entry.files.flatMap((f) => [f.asset, f.thumb]), entry.chapter?.thumb, entry.chapter?.shot].filter(Boolean).map(plain))];
  return [...new Set([...entry.posts, entry.cover].filter(Boolean).map((n) => entry.folder + n))];
}

/* Puts one change into the lists and returns new lists. `action`: save (new or edited), archive, restore or delete. */
export function applyChange({ projects, archived }, { action, entry }) {
  const without = (all) => all.filter((p) => p.id !== entry.id);
  if (action === 'delete') return { projects: without(projects), archived: without(archived) };
  if (action === 'archive') return { projects: without(projects), archived: [...without(archived), entry] };
  const at = projects.findIndex((p) => p.id === entry.id);
  const next = projects.slice();
  if (at >= 0) next[at] = entry;
  else {   // a new or restored project goes after the last one of its kind
    let end = next.findLastIndex((p) => p.category === entry.category) + 1;
    if (!end) end = next.length;
    next.splice(end, 0, entry);
  }
  return { projects: next, archived: without(archived) };
}
