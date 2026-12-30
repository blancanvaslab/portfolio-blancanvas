/* SMALL COPIES of the project pictures, so a phone never has to download the full-size ones. Made from the originals while the site is built (build.mjs), for every
   picture there is, also the ones the dashboard has just published; nothing of it is kept in Git. The local server (tools/serve.mjs) makes them when they are asked for.
   The page finds them through js/small-copies.js: { "<picture>": [name, width of the original, width of a copy, …] }, used by BLAN.fit in js/core.js.
   A copy is named after the contents of its picture (/small/<name>-<width>.webp), so a browser may keep it for good: a changed picture has another name. */
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const FOLDERS = ['assets/projects', 'assets/chapters'];
const WIDTHS = [400, 640, 1100, 1600], QUALITY = 80;
const TALL = { from: 3, widths: [900, 1600], quality: 72 };   // the picture of a whole web page: at least 3 times as high as it is wide
const sharp = async () => (await import('sharp')).default;
const kind = (width, height) => (height >= width * TALL.from ? TALL : { widths: WIDTHS, quality: QUALITY });

export async function pictures(root) {
  const found = [];
  for (const folder of FOLDERS) for (const f of await readdir(join(root, folder), { recursive: true, withFileTypes: true }).catch(() => [])) {
    if (f.isFile() && /\.(jpe?g|png|webp)$/i.test(f.name)) found.push(join(f.parentPath, f.name).slice(root.length).replace(/^[\\/]/, '').replaceAll('\\', '/'));
  }
  return found.sort();
}
/* what copies a picture gets; null for an animation, which would stop moving */
export async function plan(root, asset) {
  const bytes = await readFile(join(root, asset)), { width, height, pages = 1, orientation = 1 } = await (await sharp())(bytes).metadata();
  if (pages > 1 || !width || !height) return null;
  const [w, h] = orientation > 4 ? [height, width] : [width, height], { widths, quality } = kind(w, h);
  return { bytes, width: w, quality, widths: [...new Set(widths.map((x) => Math.min(x, w)))], name: createHash('sha256').update(bytes).update(`${widths} ${quality}`).digest('hex').slice(0, 12) };
}
export const draw = async ({ bytes, quality }, width) => (await sharp())(bytes).rotate().resize({ width }).webp({ quality, smartSubsample: true }).toBuffer();
export const script = (map) => `window.BLAN_SMALL = ${JSON.stringify(map)};\n`;

/* all of them, a few at a time: save(file name, bytes). A copy that is hardly smaller than the picture itself is left out. */
export async function all(root, save) {
  const queue = await pictures(root), map = {};
  const work = async () => {
    for (let asset; (asset = queue.shift());) {
      const p = await plan(root, asset); if (!p) continue;
      const widths = [];
      for (const width of p.widths) { const out = await draw(p, width); if (out.length < p.bytes.length * .9) { await save(`${p.name}-${width}.webp`, out); widths.push(width); } }
      if (widths.length) map[asset] = [p.name, p.width, ...widths];
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
  return Object.fromEntries(Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1)));
}
