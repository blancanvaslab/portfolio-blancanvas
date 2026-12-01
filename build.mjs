import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const publicEntries = ['index.html', 'assets', 'css', 'js'];

const html = await readFile(join(root, 'index.html'), 'utf8');
const references = new Set();
for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["'](?:\.\/|\/)?((?:assets|css|js)\/[^"'?#]+)(?:[?#][^"']*)?["']/gi)) {
  references.add(match[1]);
}

for (const reference of references) {
  const file = statSync(join(root, reference), { throwIfNoEntry: false });
  if (!file?.isFile()) throw new Error(`Missing file referenced by index.html: ${reference}`);
}

const scripts = await readdir(join(root, 'js'), { recursive: true, withFileTypes: true });
for (const entry of scripts) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
  const filename = join(entry.parentPath, entry.name);
  const source = await readFile(filename, 'utf8');
  new Script(source, { filename });
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const entry of publicEntries) {
  await cp(join(root, entry), join(output, entry), { recursive: true });
}
console.log(`Blancanvas built successfully. Checked ${references.size} HTML references.`);
