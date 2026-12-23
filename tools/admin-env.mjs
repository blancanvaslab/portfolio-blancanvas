#!/usr/bin/env node
/** Makes fresh random secrets for the dashboard: `node tools/admin-env.mjs` writes .env.local (this computer), `node tools/admin-env.mjs production` writes
    .env.admin-production, to copy into Vercel. Both files are ignored by git. Nothing secret is printed, and an existing file is never overwritten. */
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const live = process.argv[2] === 'production', name = live ? '.env.admin-production' : '.env.local';
const secret = () => randomBytes(36).toString('base64url');
const lines = [`ADMIN_DATA_KEY=${secret()}`, `ADMIN_SESSION_SECRET=${secret()}`, `ADMIN_SETUP_TOKEN=${secret()}`, ''];
try {
  await writeFile(join(import.meta.dirname, '..', name), lines.join('\n'), { flag: 'wx', mode: 0o600 });
  console.log(`${name} dibuat. Buka file itu untuk melihat ADMIN_SETUP_TOKEN (dipakai sekali saat setup). Jangan kirim isinya lewat chat.`);
} catch (e) {
  if (e.code !== 'EEXIST') throw e;
  console.error(`${name} sudah ada dan tidak diubah.`); process.exitCode = 1;
}
