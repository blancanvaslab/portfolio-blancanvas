/* Where the project list and the uploaded pictures are kept.
   On Vercel: a public Blob store (BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID with Vercel's OIDC token). Elsewhere: the folder .admin-data/
   (ignored by git), for local use only. The project list is encrypted with ADMIN_DATA_KEY, so hidden projects cannot be read by anyone
   who finds the file's address. Blob's `list` is never used: it counts against the small "advanced operations" allowance. */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const KEEP = 5;   // the last saved versions of the list are kept as a safety net
export const localDir = () => process.env.ADMIN_DATA_DIR || join(process.cwd(), '.admin-data');
export const mode = () => (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? 'blob' : process.env.VERCEL ? 'none' : 'local');
export const ready = () => mode() !== 'none' && (process.env.ADMIN_DATA_KEY || '').length >= 32;

const key = () => createHash('sha256').update(process.env.ADMIN_DATA_KEY).digest();
function seal(text) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
function open(buf) {
  const d = createDecipheriv('aes-256-gcm', key(), buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8');
}

const blob = () => import('@vercel/blob');

/* ---- small files at fixed names: the list, its backups and the sign-in counters. `read` answers null for a file that is not there. ---- */
async function read(name) {
  if (mode() === 'local') return readFile(join(localDir(), name)).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
  const { head, BlobNotFoundError } = await blob();
  let info;
  try { info = await head(name); } catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; }
  const res = await fetch(`${info.url}?v=${+new Date(info.uploadedAt)}`);   // the version in the address steps past an older cached copy
  if (!res.ok) throw new Error('storage read failed');
  return Buffer.from(await res.arrayBuffer());
}
async function write(name, data, type) {
  if (mode() === 'blob') {
    const { put } = await blob();
    return (await put(name, data, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: type, cacheControlMaxAge: 60 })).url;
  }
  const file = join(localDir(), name);
  await mkdir(join(file, '..'), { recursive: true });
  await writeFile(file, data, { mode: 0o600 });
  return null;
}
async function remove(nameOrUrl) {
  if (mode() === 'blob') { const { del } = await blob(); await del(nameOrUrl); return; }
  await unlink(join(localDir(), nameOrUrl)).catch(() => {});
}

/* ---- the project list: null until the admin has saved for the first time ---- */
const LIST = 'data/projects.bin';
export async function loadData() {
  const found = await read(LIST);
  return found ? JSON.parse(open(found)) : null;
}
export async function saveData(data) {
  const sealed = seal(JSON.stringify(data));
  await write(`data/backup-${data.rev % KEEP}.bin`, sealed, 'application/octet-stream');
  await write(LIST, sealed, 'application/octet-stream');
}

/* ---- uploaded pictures ---- */
export async function saveImage(bytes, ext, type) {
  const name = `uploads/${Date.now().toString(36)}-${randomBytes(9).toString('hex')}.${ext}`;
  const url = await write(name, bytes, type);
  return url || `admin-uploads/${name.slice('uploads/'.length)}`;
}
/* Only pictures this dashboard uploaded can ever be deleted; the site's own pictures are never touched. */
export const isUpload = (url) => /^admin-uploads\/[\w.-]+$/.test(url) || /^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/uploads\/[\w.-]+$/.test(url);
export async function deleteImage(url) {
  if (!isUpload(url)) return;
  await remove(url.startsWith('admin-uploads/') ? `uploads/${url.slice('admin-uploads/'.length)}` : url);
}

/* ---- failed sign-ins per address, within 15 minutes ---- */
const slot = (ip) => `throttle/${createHash('sha256').update(`${ip}|${process.env.ADMIN_DATA_KEY}`).digest('hex').slice(0, 32)}.json`;
export async function failures(ip) {
  const found = await read(slot(ip));
  const times = found ? JSON.parse(found.toString('utf8')) : [];
  return times.filter((t) => t > Date.now() - 15 * 60 * 1000);
}
export const addFailure = async (ip) => write(slot(ip), JSON.stringify([...(await failures(ip)), Date.now()]), 'application/json');
export const clearFailures = async (ip) => { if ((await failures(ip)).length) await remove(slot(ip)); };
