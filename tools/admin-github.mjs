#!/usr/bin/env node
/** Prepares the dashboard's production settings for Vercel: `node tools/admin-github.mjs <app id> <installation id> [key.pem]`
    Takes the newest private key of the GitHub App from Downloads or the project folder (or the file named), tries it on GitHub, adds it to .env.admin-production
    and puts the whole file on the clipboard (macOS). Only names are printed, never a value. */
import { spawnSync } from 'node:child_process';
import { chmod, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createAppAuth } from '@octokit/auth-app';

const REPO = 'portfolio-blancanvas', NEEDS = { contents: 'write', pull_requests: 'write', actions: 'write', checks: 'read', statuses: 'read' };
const stop = (why) => { console.error(why); process.exit(1); };
const [appId, installationId, given] = process.argv.slice(2);
if (!/^\d+$/.test(appId || '') || !/^\d+$/.test(installationId || '')) stop('Pakai: node tools/admin-github.mjs <App ID> <Installation ID> [file.pem]');

let key = given;
if (!key) {
  const places = [join(homedir(), 'Downloads'), join(import.meta.dirname, '..')];
  const found = (await Promise.all(places.map(async (d) => (await readdir(d).catch(() => [])).filter((n) => /^blancanvas-dashboard\..*\.pem$/.test(n)).map((n) => join(d, n))))).flat();
  if (!found.length) stop('File private key (blancanvas-dashboard....pem) belum ada di Downloads atau folder project. Buat dulu di halaman GitHub App: Credentials, Key pairs, New key.');
  const dated = await Promise.all(found.map(async (f) => [f, (await stat(f)).mtimeMs]));
  key = dated.sort((a, b) => b[1] - a[1])[0][0];
}
const privateKey = (await readFile(key, 'utf8')).trim();
await chmod(key, 0o600);
const { permissions, repositories } = await createAppAuth({ appId, privateKey, installationId })({ type: 'installation', repositoryNames: [REPO] })
  .then(async (a) => ({ permissions: a.permissions, repositories: a.repositoryNames }))
  .catch((e) => stop(`GitHub menolak kunci ini: ${e.message}`));
const missing = Object.entries(NEEDS).filter(([k, v]) => permissions[k] !== v && permissions[k] !== 'write').map(([k]) => k);
if (missing.length) stop(`Izin GitHub App kurang: ${missing.join(', ')}`);

const file = join(import.meta.dirname, '..', '.env.admin-production');
const kept = (await readFile(file, 'utf8').catch(() => stop('Jalankan node tools/admin-env.mjs production dulu.'))).split('\n').filter((l) => l && !l.startsWith('GITHUB_APP_'));
const text = [...kept, `GITHUB_APP_ID=${appId}`, `GITHUB_APP_INSTALLATION_ID=${installationId}`, `GITHUB_APP_PRIVATE_KEY="${privateKey.replace(/\r?\n/g, '\\n')}"`, ''].join('\n');
await writeFile(file, text, { mode: 0o600 });
const copied = process.platform === 'darwin' && spawnSync('pbcopy', { input: text }).status === 0;
console.log(`Kunci GitHub cocok dan izinnya lengkap (repo: ${(repositories || [REPO]).join(', ')}).\n${copied ? 'Semua variabel sudah tersalin. Tempel di Vercel' : `Salin isi ${file} ke Vercel`}: ${text.match(/^\w+(?==)/gm).join(', ')}`);
