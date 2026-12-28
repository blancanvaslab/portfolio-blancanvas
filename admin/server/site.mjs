/* The content of the site besides the projects: js/site-data.js, one key for every part listed in admin/kit.mjs.
   Everything is checked against the fields described there, by the dashboard, the publishing steps, the build and the tests. */
import { SECTIONS } from '../kit.mjs';
import { bad, https, need, text } from './portfolio.mjs';

export const SITE_FILE = 'js/site-data.js';
const HEAD = `/* THE CONTENT OF THE SITE besides the projects (js/projects-data.js), read by js/content.js.
   Written by the dashboard (admin.blancanvas.id). It is strict JSON between the = and the last ;, so it can also be edited by hand;
   node build.mjs checks it. What each part may hold: admin/kit.mjs. */
window.BLAN_SITE = `;
export const serializeSite = (site) => `${HEAD}${JSON.stringify({ version: 1, ...site }, null, 2)};\n`;
export function parseSite(source) {
  const from = source.indexOf('window.BLAN_SITE = ');
  if (from < 0) throw new Error(`${SITE_FILE}: data tidak ditemukan`);
  const { version, ...site } = JSON.parse(source.slice(source.indexOf('{', from), source.lastIndexOf('}') + 1));
  return site;
}

/* in the drafts a part is "site.contact"; the id of a project never has a dot */
export const siteId = (name) => `site.${name}`;
export const sectionOf = (id) => (typeof id === 'string' && id.startsWith('site.') && Object.hasOwn(SECTIONS, id.slice(5)) ? id.slice(5) : null);

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
/* highlighted words stand between two asterisks: *Web Design* */
const marked = (t, at) => { const parts = t.split('*'); return parts.length % 2 && parts.every((x, i) => !(i % 2) || x.trim()) ? t : bad(`${at}: tanda * untuk stabilo harus berpasangan, contoh *Web Design*`); };
const KINDS = {
  words: (f) => (v, at) => { const t = (f.must ? need(f.max) : text(f.max))(v, at); return f.marks ? marked(t, at) : t; },   // the English; the Indonesian is in `tr` of the part
  text: (f) => (f.must ? need(f.max) : text(f.max)),
  email: (f) => (v, at) => (/^[^\s@<>"'?&]+@[^\s@<>"'?&]+\.[a-z]{2,}$/i.test(need(f.max)(v, at)) ? v : bad(`${at}: alamat email tidak valid`)),
  phone: () => (v, at) => (typeof v === 'string' && /^\+[1-9][\d\s-]{7,24}$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, '')) ? v : bad(`${at}: tulis dengan kode negara, contoh +62 812-3456-7890`)),
  url: () => https,
  choice: (f) => (v, at) => (f.options.some((o) => o.value === v) ? v : bad(`${at}: pilihan tidak dikenal`)),
  period: () => (v, at) => {
    const m = /^(0[1-9]|1[0-2]),(\d\d) - (?:(0[1-9]|1[0-2]),(\d\d)|present)$/.exec(v);
    if (!m) bad(`${at}: tulis seperti 08,24 - 11,24 atau 12,26 - present`);
    const now = new Date(Date.now() + 14 * 36e5), end = m[3] ? m[4] * 12 + +m[3] : (now.getUTCFullYear() - 2000) * 12 + now.getUTCMonth() + 1;   // the first place on earth where a new month starts
    return end >= m[2] * 12 + +m[1] ? v : bad(`${at}: selesai sebelum mulai`);
  },
  tags: (f) => (v, at) => {
    if (!Array.isArray(v) || v.length > f.max) bad(`${at}: paling banyak ${f.max}`);
    const out = v.map((x) => need(f.each)(typeof x === 'string' ? x.trim() : x, at));
    return new Set(out).size === out.length ? out : bad(`${at}: ada yang tertulis dua kali`);
  },
  flag: (f) => (v = f.def, at) => (typeof v === 'boolean' ? v : bad(`${at}: data tidak valid`)),
  pictures: (f) => (v, at) => {
    if (!Array.isArray(v) || v.length !== f.count || !v.every((p) => p)) bad(`${at}: upload ${f.count} gambar`);
    return v.map((p) => (typeof p === 'string' && p.length < 200 && /^assets\/(?:[\w-]+\/)*[\w-][\w .-]*\.(?:webp|jpe?g|png|gif)$/.test(p) && !p.includes('..') ? p : bad(`${at}: gambar tidak dikenal`)));
  },
  list: (f) => (v, at) => {
    if (!Array.isArray(v) || v.length > f.max) bad(`${at}: paling banyak ${f.max}`);
    if (v.length < (f.min || 0)) bad(`${at}: minimal ${f.min}`);
    return v.map((x, i) => fieldsOf(f.fields, x, `${at}, ${f.item} ${i + 1}`));
  },
};
function fieldsOf(fields, v, at) {
  if (!isObject(v)) bad(`${at}: data tidak valid`);
  const out = {}, given = new Set();   // values that come with a choice
  for (const [k, f] of Object.entries(fields)) {
    out[k] = KINDS[f.type](f)(typeof v[k] === 'string' ? v[k].trim() : v[k], `${at}, ${f.label}`);
    if (f.type === 'flag' && out[k] === f.def) delete out[k];   // the usual value is not written down
    if (f.type !== 'choice') continue;
    f.options.forEach((o) => Object.keys(o.with || {}).forEach((x) => given.add(x)));
    Object.assign(out, f.options.find((o) => o.value === out[k]).with);
  }
  for (const k of Object.keys(v)) if (!Object.hasOwn(fields, k) && !given.has(k)) bad(`${at}: kolom "${k}" tidak dikenal`);
  return out;
}
/* the English texts of a part that have an Indonesian version */
const norm = (t) => t.replace(/\s+/g, ' ').trim();
const wordsIn = (fields, v) => Object.entries(fields).flatMap(([k, f]) => (f.type === 'words' ? [norm(v[k])] : f.type === 'tags' ? v[k].map(norm) : f.type === 'list' ? v[k].flatMap((x) => wordsIn(f.fields, x)) : []));
const markedIn = (fields, v) => Object.entries(fields).flatMap(([k, f]) => (f.type === 'words' && f.marks ? [norm(v[k])] : f.type === 'list' ? v[k].flatMap((x) => markedIn(f.fields, x)) : []));
/* `tr` maps an English text of the part to its Indonesian version, like the projects do; js/i18n.js reads it. What no text uses any more is dropped. */
export function checkSection(name, v) {
  const { fields, label } = SECTIONS[name];
  if (!isObject(v)) bad(`${label}: data tidak valid`);
  const { tr = {}, ...rest } = v, out = fieldsOf(fields, rest, label);
  if (!isObject(tr)) bad(`${label}: terjemahan tidak valid`);
  const kept = [...new Set(wordsIn(fields, out))].filter((en) => en && Object.hasOwn(tr, en)).map((en) => [en, text()(tr[en], `${label}, bahasa Indonesia`).trim()]).filter(([, id]) => id);
  const withMarks = markedIn(fields, out);
  for (const [en, id] of kept) if (withMarks.includes(en)) marked(id, `${label}, bahasa Indonesia`);
  return { ...out, tr: Object.fromEntries(kept) };
}
/* the pictures of a part, as paths in the repository; `mapPictures` gives the part with every picture replaced by `to(path)` */
export const mapPictures = (name, entry, to) => {
  const walk = (fields, v) => ({ ...v, ...Object.fromEntries(Object.entries(fields).filter(([, f]) => /^(pictures|list)$/.test(f.type)).map(([k, f]) => [k, f.type === 'list' ? v[k].map((x) => walk(f.fields, x)) : v[k].map(to)])) });
  return walk(SECTIONS[name].fields, entry);
};
export const sitePictures = (name, entry) => { const all = new Set(); if (entry) mapPictures(name, entry, (p) => { all.add(p); return p; }); return [...all]; };
export const allPictures = (site) => Object.keys(SECTIONS).flatMap((name) => sitePictures(name, site?.[name]));
/* the whole file: every part is there, and nothing else */
export function checkSite(site) {
  for (const k of Object.keys(site)) if (!Object.hasOwn(SECTIONS, k)) bad(`${SITE_FILE}: bagian "${k}" tidak dikenal`);
  return Object.fromEntries(Object.keys(SECTIONS).map((k) => [k, checkSection(k, site[k])]));
}
