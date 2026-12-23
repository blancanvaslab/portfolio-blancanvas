/* The preview: the real page (index.html with its own scripts and styles), given the project list as it would be after publishing this draft.
   Only the signed-in owner can open it, and nothing is written anywhere. */
import { readFile } from 'node:fs/promises';
import { all, current, pictureAddress, published, uploadUrl } from './drafts.mjs';
import { applyChange, picturesOf } from './portfolio.mjs';

const PAGES = { feed: '/feed-works', story: '/story-works', web: '/web-works' };
export async function preview(id, view) {
  const [now, drafts] = await Promise.all([published(), all()]);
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
  const json = JSON.stringify({ version: 1, projects }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
  const html = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
  const tag = '<script src="js/projects-data.js"></script>';
  if (!html.includes(tag)) throw new Error('index.html: the project list is not where the preview expects it');
  return html
    // the page reads its address to know what to show; this happens before any of its own scripts
    .replace('<base href="/">', () => `<base href="/"><meta name="robots" content="noindex"><script>history.replaceState(null, '', ${JSON.stringify(path)});</script>`)
    .replace(tag, () => `<script>window.BLAN_PORTFOLIO = ${json};</script>`);
}
