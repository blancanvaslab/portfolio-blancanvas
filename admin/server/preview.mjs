/* The preview: the real page (index.html with its own scripts and styles), given the project list as it would be after publishing this draft.
   Only the signed-in owner can open it, and nothing is written anywhere. */
import { readFile } from 'node:fs/promises';
import { all, current, deployed, pictureAddress, published, uploadUrl } from './drafts.mjs';
import { SECTIONS } from '../kit.mjs';
import { SITE_FILE, mapPictures, sectionOf } from './site.mjs';
import { DATA_FILE, applyChange, picturesOf } from './portfolio.mjs';

const PAGES = { feed: '/feed-works', story: '/story-works', web: '/web-works' };
/* `path` is what the page reads as its address; `file` is the data script that is replaced by `name` = `data` */
async function page(path, file, name, data) {
  const html = await readFile(new URL('../../index.html', import.meta.url), 'utf8'), tag = `<script src="${file}"></script>`;
  if (!html.includes(tag)) throw new Error(`index.html: ${file} is not where the preview expects it`);
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
  return html
    // the page reads its address to know what to show; this happens before any of its own scripts
    .replace('<base href="/">', () => `<base href="/"><meta name="robots" content="noindex"><script>history.replaceState(null, '', ${JSON.stringify(path)});</script>`)
    .replace(tag, () => `<script>window.${name} = ${json};</script>`);
}
export async function preview(id, view) {
  const [now, drafts] = await Promise.all([published(), all()]);
  if (sectionOf(id)) {
    const name = sectionOf(id), site = { ...(now.work.site || (await deployed()).site), ...(drafts[id] ? { [name]: drafts[id].entry } : {}) }, uploads = drafts[id]?.uploads || {}, where = await pictureAddress(now.workSha);
    for (const part of Object.keys(site)) site[part] = mapPictures(part, site[part], (path) => { const u = part === name && uploads[path.split('/').pop()]; return u ? uploadUrl(u.key) : where(path); });
    return page(`/#${SECTIONS[name].at}`, SITE_FILE, 'BLAN_SITE', { version: 1, ...site });
  }
  const draft = drafts[id], entry = draft?.entry || current(now.work, id);
  if (!entry) throw Object.assign(new Error('Proyek tidak ditemukan'), { status: 404 });
  const address = await pictureAddress(now.workSha);
  const away = now.work.archived.some((p) => p.id === id);   // an archived project is shown as it would look when it is put back
  const lists = draft || away ? applyChange({ projects: now.work.projects, archived: now.work.archived }, { entry, action: away ? 'restore' : draft.action }) : now.work;
  const projects = lists.projects.map((p) => {
    const uploads = p.id === id ? draft?.uploads || {} : {};
    const url = (path) => { const plain = decodeURI(path), u = uploads[plain.split('/').pop()]; return u ? uploadUrl(u.key) : address(plain); };
    if (p.category === 'web') return { ...p, files: p.files.map((f) => ({ ...f, asset: url(f.asset), thumb: url(f.thumb) })), ...(p.chapter ? { chapter: { ...p.chapter, thumb: url(p.chapter.thumb), shot: url(p.chapter.shot) } } : {}) };
    const cover = p.cover || p.posts[0];
    if (!cover) return null;   // nothing to show yet
    return { ...p, cover, urls: Object.fromEntries(picturesOf(p).map((path) => [path.slice(p.folder.length), url(path)])) };
  }).filter((p) => p && (p.category !== 'web' || p.files.length));
  const shown = projects.some((p) => p.id === id);
  const path = view === 'home' ? '/' : PAGES[entry.category] + (view === 'detail' && shown ? `/${entry.slug}` : '');
  return page(path, DATA_FILE, 'BLAN_PORTFOLIO', { version: 1, projects });
}
