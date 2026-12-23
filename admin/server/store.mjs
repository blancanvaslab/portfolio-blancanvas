/* The dashboard's private storage: the owner's account, drafts, uploads that are not published yet, and the state of a publish.
   On Vercel: a PRIVATE Blob store (BLOB_READ_WRITE_TOKEN). Elsewhere: the folder .admin-data/ (ignored by git), for local use only.
   Nothing in here is ever part of the repository (which is public) or of the site. The small state files are also sealed with ADMIN_DATA_KEY.
   Every state file is changed with `update`: read, change, write only if nobody else wrote in between, and otherwise start again. */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdir, open as openFile, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const localDir = () => process.env.ADMIN_DATA_DIR || join(process.cwd(), '.admin-data');
export const mode = () => (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? 'blob' : process.env.VERCEL ? 'none' : 'local');
export const ready = () => mode() !== 'none' && (process.env.ADMIN_DATA_KEY || '').length >= 32;

const key = () => createHash('sha256').update(process.env.ADMIN_DATA_KEY).digest();
export function seal(text) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function unseal(buf) {
  const d = createDecipheriv('aes-256-gcm', key(), buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8');
}

const blob = () => import('@vercel/blob');
const CLASH = Symbol('clash');

/* ---- one file: { bytes, tag }, or null when it is not there. The tag names the version that was read. ---- */
async function read(name, tagged = false) {
  if (mode() === 'local') {
    const bytes = await readFile(join(localDir(), name)).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
    return bytes && { bytes, tag: createHash('sha256').update(bytes).digest('hex') };
  }
  const { get, head, BlobNotFoundError } = await blob();
  try {
    // the tag is asked for first: if the file changes in between, the write that follows is refused and starts again
    const tag = tagged ? (await head(name)).etag : null;
    const found = await get(name, { access: 'private', useCache: false });
    if (!found?.stream) return null;
    return { bytes: Buffer.from(await new Response(found.stream).arrayBuffer()), tag };
  } catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; }
}
/* tag: the version being replaced, null for "must not exist yet", undefined for "whatever is there" */
async function write(name, bytes, type, tag) {
  if (mode() === 'local') return writeLocal(name, bytes, tag);
  const { put, BlobPreconditionFailedError } = await blob();
  try {
    await put(name, bytes, { access: 'private', addRandomSuffix: false, contentType: type, cacheControlMaxAge: 60, ...(tag ? { ifMatch: tag } : { allowOverwrite: tag === undefined }) });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || (tag === null && await read(name).catch(() => null))) return CLASH;
    throw e;
  }
  return null;
}
async function writeLocal(name, bytes, tag) {
  const file = join(localDir(), name), lock = `${file}.lock`;
  await mkdir(dirname(file), { recursive: true });
  let hold;
  for (let i = 0; !hold; i++) {
    hold = await openFile(lock, 'wx', 0o600).catch((e) => { if (e.code !== 'EEXIST') throw e; });
    if (hold) break;
    const age = await stat(lock).then((s) => Date.now() - s.mtimeMs, () => 0);
    if (age > 5000) await unlink(lock).catch(() => {});   // left behind by a server that was stopped halfway
    if (i > 400) throw new Error('storage is busy');
    await new Promise((r) => setTimeout(r, 15));
  }
  try {
    if (tag !== undefined && ((await read(name))?.tag ?? null) !== tag) return CLASH;
    const temp = `${file}.${randomBytes(4).toString('hex')}.tmp`;
    await writeFile(temp, bytes, { mode: 0o600 });
    await rename(temp, file);
    return null;
  } finally { await hold.close(); await unlink(lock).catch(() => {}); }
}
async function remove(name) {
  if (mode() === 'local') { await unlink(join(localDir(), name)).catch(() => {}); return; }
  const { del } = await blob();
  await del(name);
}

/* ---- sealed state files ---- */
const file = (name) => `state/${name}.bin`;
export async function load(name) {
  const found = await read(file(name));
  return found ? JSON.parse(unseal(found.bytes)) : null;
}
/* `change(value)` returns the new value, or undefined to leave everything as it is. It may run more than once. Answers the value that is now stored. */
export async function update(name, change) {
  for (let i = 0; i < 12; i++) {
    const found = await read(file(name), true);
    const now = found ? JSON.parse(unseal(found.bytes)) : null;
    const next = await change(structuredClone(now));
    if (next === undefined) return now;
    if (await write(file(name), seal(JSON.stringify(next)), 'application/octet-stream', found ? found.tag : null) !== CLASH) return next;
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 60 * (i + 1)));
  }
  throw Object.assign(new Error('Data sedang diubah di tempat lain. Coba lagi.'), { status: 409 });
}

/* ---- uploaded pictures that are not published yet ---- */
export const uploadKey = (v) => typeof v === 'string' && /^[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/.test(v);
export async function saveUpload(bytes, ext, type) {
  const name = `${randomBytes(16).toString('hex')}.${ext}`;
  await write(`uploads/${name}`, bytes, type, null);
  return name;
}
export const loadUpload = async (name) => (uploadKey(name) ? (await read(`uploads/${name}`))?.bytes ?? null : null);
export const dropUpload = async (name) => { if (uploadKey(name)) await remove(`uploads/${name}`); };
