import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (name) => readFile(new URL(name, root));

test('homepage uses stable same-origin PNG and ICO favicon references', async () => {
  const html = (await read('index.html')).toString();
  const icons = [...html.matchAll(/<link\s+rel="icon"[^>]*>/g)].map(([tag]) => tag);
  assert.equal(icons.length, 2);
  assert.ok(icons.some((tag) => tag.includes('type="image/png"') && tag.includes('href="/assets/favicon.png"')));
  assert.ok(icons.some((tag) => tag.includes('type="image/x-icon"') && tag.includes('href="/favicon.ico"')));
});

test('official PNG is square and ICO contains supported square resolutions', async () => {
  const png = await read('assets/favicon.png');
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
  const ico = await read('favicon.ico');
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  const sizes = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++) {
    const offset = 6 + i * 16;
    assert.equal(ico[offset], ico[offset + 1]);
    sizes.push(ico[offset]);
  }
  assert.ok(sizes.includes(48) && sizes.includes(64));
});

test('homepage site identity matches canonical hostname', async () => {
  const html = (await read('index.html')).toString();
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(schema['@type'], 'WebSite');
  assert.equal(schema.name, 'Blancanvas');
  assert.equal(schema.url, 'https://www.blancanvas.id/');
  assert.ok(html.includes('<link rel="canonical" href="https://www.blancanvas.id/">'));
  assert.ok(html.includes('<meta property="og:site_name" content="Blancanvas">'));
});
