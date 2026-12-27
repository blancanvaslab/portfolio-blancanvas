#!/usr/bin/env node
/** Small copies of the Feed covers for the covers of "A Few Feed Faves" on phones: `node tools/feed-covers.mjs` (needs cwebp and magick: brew install webp imagemagick).
    Every feed project gets them, so any choice made in the dashboard has its copies. The masters are only read. Run it again after a cover changed;
    It also puts all posts of a project side by side in one small picture, for the pale wall of posts behind the covers.
    a cover without copies, or with copies of an older picture (build.mjs compares the size of the file), is simply shown from its master. */
import { execFileSync } from 'node:child_process';
import { statSync, writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_FILE, parse } from '../admin/server/portfolio.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const WIDTHS = [360, 540, 720, 840];   // a cover is about 250 CSS px wide on a phone, on screens of 1.5x to 3x
const covers = {}, sheets = {}, folder = mkdtempSync(join(tmpdir(), 'feed-'));
for (const p of parse(readFileSync(DATA_FILE, 'utf8')).projects.filter((x) => x.category === 'feed' && x.cover)) {
  const master = p.folder + p.cover;
  const files = WIDTHS.map((w) => {
    const file = `assets/catalog/${p.id}-cover-${w}.webp`;
    execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-sharp_yuv', '-resize', String(w), '0', master, '-o', file]);
    return `${file} ${w}w`;
  });
  covers[encodeURI(master)] = { bytes: statSync(master).size, srcset: files.join(', ') };
  const solid = (post) => Number(execFileSync('magick', [post, '-resize', '64x64', '-alpha', 'on', '-format', '%[fx:mean.a]', 'info:'])) > .6;   // a mostly see-through picture would be an empty place in the wall
  const posts = p.posts.map((name) => p.folder + name).filter(solid);
  if (!posts.length) continue;
  const file = `assets/catalog/${p.id}-sheet.webp`, plain = join(folder, `${p.id}.png`);
  execFileSync('magick', [...posts.flatMap((post) => ['(', post, '-auto-orient', '-resize', '224x280^', '-gravity', 'center', '-extent', '224x280', ')']), '+append', '-strip', plain]);
  execFileSync('cwebp', ['-quiet', '-q', '66', '-m', '6', '-sharp_yuv', plain, '-o', file]);
  sheets[p.id] = { file, posts: posts.map((post) => [encodeURI(post), statSync(post).size]) };
  console.log(p.title, `sheet ${Math.round(statSync(file).size / 1024)} KB,`, files.map((f) => `${Math.round(statSync(f.split(' ')[0]).size / 1024)} KB`).join(', '));
}
writeFileSync('js/feed-covers.js', `/* THE PHONE COPIES OF THE FEED COVERS (js/swipe.js), by the address of the master. Made by tools/feed-covers.mjs: do not edit by hand. */
window.BLAN_FEED_COVERS = ${JSON.stringify(covers, null, 2)};
/* All posts of a project side by side in one small picture: the file, and the address and size of every post in it, from left to right. */
window.BLAN_FEED_SHEETS = ${JSON.stringify(sheets, null, 1)};
`);
