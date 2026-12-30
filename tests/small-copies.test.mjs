/* The small copies of the project pictures (small-copies.mjs), and what the pages do with the list of them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { all, script } from '../small-copies.mjs';
import { searchPages, renderSearchPage } from '../search-pages.mjs';

test('every picture gets copies no wider than itself, and a changed picture gets other names', async () => {
  const root = await mkdtemp(join(tmpdir(), 'blan-small-')), folder = join(root, 'assets/projects/uji');
  await mkdir(folder, { recursive: true });
  const noise = (width, height, seed) => sharp(Buffer.from(Array.from({ length: width * height * 3 }, (_, i) => (i * 7919 * seed) % 251)), { raw: { width, height, channels: 3 } }).jpeg({ quality: 100 }).toBuffer();
  await writeFile(join(folder, 'FEED 01.jpg'), await noise(800, 1000, 1));
  await writeFile(join(folder, 'full-page.jpg'), await noise(1000, 3200, 2));
  await writeFile(join(folder, 'notes.txt'), 'x');
  const run = async () => { const saved = new Map(), map = await all(root, async (name, bytes) => saved.set(name, bytes)); return { saved, map }; };
  const { saved, map } = await run(), feed = map['assets/projects/uji/FEED 01.jpg'], whole = map['assets/projects/uji/full-page.jpg'];
  assert.deepEqual(feed.slice(1), [800, 400, 640, 800]);
  assert.deepEqual(whole.slice(1), [1000, 900, 1000]);
  assert.equal(saved.size, 5);
  for (const [name, width, ...widths] of Object.values(map)) for (const w of widths) { const m = await sharp(saved.get(`${name}-${w}.webp`)).metadata(); assert.equal(m.width, w); assert.equal(m.format, 'webp'); assert.ok(w <= width); }
  await writeFile(join(folder, 'FEED 01.jpg'), await noise(800, 1000, 3));
  assert.notEqual((await run()).map['assets/projects/uji/FEED 01.jpg'][0], feed[0]);
  assert.match(script(map), /^window\.BLAN_SMALL = \{.*\};\n$/);
});

test('a portfolio page does not ask for the pictures of the home page first', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8'), pages = await searchPages(), page = renderSearchPage(html, pages.get('/web-works'));
  assert.doesNotMatch(page, /<link rel="preload" as="image"/);
  for (const [img] of page.matchAll(/<img [^>]*>/g)) assert.match(img, /loading="/);
});
