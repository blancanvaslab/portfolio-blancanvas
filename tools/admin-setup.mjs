#!/usr/bin/env node
/* Creates the admin's secrets: `node tools/admin-setup.mjs`. You type them here, on your own computer; only hashes and random keys
   are written, to .env.local (ignored by git, readable only by you). Nothing typed or generated is printed. */
import { createInterface } from 'node:readline';
import { randomBytes } from 'node:crypto';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hashSecret } from '../admin/server/auth.mjs';

const file = fileURLToPath(new URL('../.env.local', import.meta.url));
let muted = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => { if (!muted) write(s); };
const ask = (question, secret) => new Promise((done) => {
  rl.question(question, (answer) => { if (secret) { muted = false; process.stdout.write('\n'); } done(answer); });
  muted = !!secret;
});
const fail = (message) => { console.error(message); process.exit(1); };

const username = (await ask('Username admin: ')).trim();
if (!/^[\w.@-]{3,60}$/.test(username)) fail('Username: 3–60 karakter (huruf, angka, . _ - @).');
const password = await ask('Password (minimal 12 karakter, tidak tampil): ', true);
if (password.length < 12) fail('Password minimal 12 karakter.');
if (password !== await ask('Ulangi password: ', true)) fail('Password tidak sama.');
const passcode = await ask('Passcode (6–12 angka, tidak tampil): ', true);
if (!/^\d{6,12}$/.test(passcode)) fail('Passcode harus 6–12 angka.');
if (passcode !== await ask('Ulangi passcode: ', true)) fail('Passcode tidak sama.');
rl.close();

const old = await readFile(file, 'utf8').catch(() => '');
const keep = Object.fromEntries(old.split('\n').map((l) => l.match(/^(\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]));
Object.assign(keep, {
  ADMIN_USERNAME: username,
  ADMIN_PASSWORD_HASH: await hashSecret(password),
  ADMIN_PASSCODE_HASH: await hashSecret(passcode),
  ADMIN_SESSION_SECRET: randomBytes(48).toString('base64url'),
  ADMIN_DATA_KEY: keep.ADMIN_DATA_KEY || randomBytes(48).toString('base64url'),   // never replaced: the saved projects are locked with it
});
await writeFile(file, Object.entries(keep).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
await chmod(file, 0o600);
console.log('Tersimpan di .env.local. Untuk produksi, salin kelima baris ADMIN_* ke Environment Variables di Vercel.');
