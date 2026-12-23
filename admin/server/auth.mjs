/* The one owner account: first setup, sign-in, sessions and the limit on attempts. Everything is decided here, on the server.
     password      only its scrypt hash is kept (Node's own crypto, OWASP's settings)
     authenticator TOTP by the otpauth library; its secret is kept sealed, and a code works once
     recovery      ten single-use codes, shown once; only their keyed hashes are kept
     session       iron-session: a sealed, HttpOnly, Secure, SameSite=Strict cookie of 8 hours. Signing out, or a new setup, ends every session.
   The setup is only open to someone who knows ADMIN_SETUP_TOKEN, and each token works for one finished setup. */
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getIronSession, sealData, unsealData } from 'iron-session';
import { Secret, TOTP } from 'otpauth';
import QRCode from 'qrcode';
import * as store from './store.mjs';

export const USERNAME = 'alfianrhmnsyah';
const HOURS = 8, WINDOW = 15 * 60 * 1000, PER_ADDRESS = 5, EVERYONE = 40;
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const hashing = promisify(scrypt);
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const keyed = (what, value) => createHmac('sha256', process.env.ADMIN_DATA_KEY).update(`${what}:${value}`).digest('hex');

export const configured = () => store.ready() && (process.env.ADMIN_SESSION_SECRET || '').length >= 32;
const setupToken = () => { const t = process.env.ADMIN_SETUP_TOKEN || ''; return t.length >= 24 ? t : ''; };

/* ---- password ---- */
async function hashPassword(password) {
  const salt = randomBytes(16);
  return `scrypt$${COST.N}$${salt.toString('base64url')}$${(await hashing(password.normalize('NFKC'), salt, 32, COST)).toString('base64url')}`;
}
async function passwordMatches(password, stored) {
  const [, n, salt, hash] = stored.split('$');
  const got = await hashing(String(password).normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, { ...COST, N: +n });
  return timingSafeEqual(got, Buffer.from(hash, 'base64url'));
}
let decoy;   // the same work is done when there is no account or the name is wrong, so the time taken tells nothing
function checkPassword(v) {
  if (typeof v !== 'string' || v.length < 12) fail('Password minimal 12 karakter');
  if (v.length > 200) fail('Password terlalu panjang');
  if (new Set(v).size < 6 || v.toLowerCase().includes(USERNAME)) fail('Password terlalu mudah ditebak. Pakai beberapa kata acak.');
}

/* ---- authenticator ---- */
const totp = (secret) => new TOTP({ issuer: 'Blancanvas Admin', label: USERNAME, algorithm: 'SHA1', digits: 6, period: 30, secret: Secret.fromBase32(secret) });
const codeOk = (secret, token, after) => {
  const clean = String(token || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(clean)) return null;
  const t = totp(secret), delta = t.validate({ token: clean, window: 1 });
  if (delta === null) return null;
  const step = Math.floor(Date.now() / 30000) + delta;
  return step > (after ?? -1) ? step : null;   // a code that was used once is not taken again
};
const plainCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const recoveryCodes = () => Array.from({ length: 10 }, () => new Secret({ size: 10 }).base32.match(/.{4}/g).join('-'));   // 80 random bits each

/* ---- attempts: counted before the check, so many tries at the same moment cannot slip past ---- */
const blocked = new Map();   // on this server only: spares the storage while an address is locked out
async function attempt(address) {
  const now = Date.now(), who = keyed('address', address).slice(0, 24);
  const locked = () => fail('Terlalu banyak percobaan. Coba lagi dalam 15 menit.', 429);
  if ((blocked.get(who) || 0) > now) locked();
  let over = false;
  await store.update('attempts', (all) => {
    const fresh = (all || []).filter(([t]) => t > now - WINDOW);
    over = fresh.filter(([, w]) => w === who).length >= PER_ADDRESS || fresh.length >= EVERYONE;
    return over ? undefined : [...fresh, [now, who]];
  });
  if (over) { blocked.set(who, now + 60 * 1000); locked(); }
  return () => store.update('attempts', (all) => (all || []).filter(([, w]) => w !== who));
}

/* ---- session ---- */
const local = (req) => !process.env.VERCEL && !req.headers['x-forwarded-proto'];
const options = (req) => ({ password: process.env.ADMIN_SESSION_SECRET, cookieName: local(req) ? 'blan-admin' : '__Host-blan-admin', ttl: HOURS * 3600,
  cookieOptions: { httpOnly: true, secure: !local(req), sameSite: 'strict', path: '/' } });
export async function signedIn(req, res) {
  if (!configured()) return false;
  const s = await getIronSession(req, res, options(req));
  if (!s.owner || !s.started || Date.now() - s.started > HOURS * 3600 * 1000) return false;
  const owner = await store.load('owner');
  return !!owner && s.owner === owner.session;   // a sign-out or a new setup changes owner.session
}
async function startSession(req, res, owner) {
  const s = await getIronSession(req, res, options(req));
  s.owner = owner.session; s.started = Date.now();
  await s.save();
}
export async function signOut(req, res) {
  await store.update('owner', (o) => (o ? { ...o, session: randomBytes(18).toString('base64url') } : undefined));
  (await getIronSession(req, res, options(req))).destroy();
}

/* ---- setup ---- */
const tokenMark = () => keyed('setup', setupToken());
export async function setupOpen() {
  if (!configured() || !setupToken()) return false;
  const owner = await store.load('owner');
  return !owner || owner.setup !== tokenMark();   // a new ADMIN_SETUP_TOKEN (set in Vercel) opens the setup again, for a lost phone and lost codes
}
async function checkSetup(token, address) {
  if (!(await setupOpen())) fail('Setup sudah selesai atau belum dibuka', 403);
  const clear = await attempt(address);
  if (!same(keyed('setup', String(token || '').trim()), tokenMark())) fail('Kode setup salah', 401);
  return clear;
}
/* step 1: the new password; answers the QR code. Nothing is stored yet: the password hash and the secret travel sealed, for 15 minutes. */
export async function setupStart({ token, password }, address) {
  const clear = await checkSetup(token, address);
  checkPassword(password);
  await clear();
  const secret = new Secret({ size: 20 }).base32, link = totp(secret).toString();
  const ticket = await sealData({ hash: await hashPassword(password), secret, mark: tokenMark() }, { password: process.env.ADMIN_SESSION_SECRET, ttl: 15 * 60 });
  return { ticket, secret: secret.match(/.{1,4}/g).join(' '), qr: await QRCode.toDataURL(link, { margin: 1, width: 440, errorCorrectionLevel: 'M' }) };
}
/* step 2: one valid code finishes it; answers the recovery codes, this once */
export async function setupFinish({ token, ticket, code }, address, req, res) {
  const clear = await checkSetup(token, address);
  const t = await unsealData(String(ticket || ''), { password: process.env.ADMIN_SESSION_SECRET, ttl: 15 * 60 }).catch(() => ({}));
  if (!t.hash || t.mark !== tokenMark()) fail('Setup kedaluwarsa. Mulai lagi dari awal.');
  const step = codeOk(t.secret, code);
  if (step === null) fail('Kode authenticator salah. Pastikan jam ponsel otomatis, lalu coba kode terbaru.', 401);
  const codes = recoveryCodes();
  const owner = { username: USERNAME, password: t.hash, secret: t.secret, step, recovery: codes.map((c) => keyed('recovery', plainCode(c))), session: randomBytes(18).toString('base64url'), setup: tokenMark(), at: new Date().toISOString() };
  let taken = false;
  await store.update('owner', (now) => { taken = !!now && now.setup === tokenMark(); return taken ? undefined : owner; });
  if (taken) fail('Setup sudah selesai', 403);
  await clear();
  await startSession(req, res, owner);
  return { recovery: codes };
}

/* ---- sign-in: name, password and code are all checked before anything is said ---- */
export async function signIn({ username, password, code }, address, req, res) {
  const clear = await attempt(address);
  const owner = await store.load('owner');
  decoy ??= await hashPassword(randomBytes(12).toString('hex'));
  const passes = await passwordMatches(typeof password === 'string' ? password.slice(0, 200) : '', owner?.password || decoy);
  const named = same(keyed('name', String(username || '').trim().toLowerCase()), keyed('name', USERNAME));
  const wrong = () => fail('Login gagal. Periksa username, password, dan kode.', 401);
  if (!owner || !passes || !named) wrong();
  let how = '', left = 0;
  // the code is spent in the same write that accepts it
  const now = await store.update('owner', (o) => {
    how = '';
    const step = codeOk(o.secret, code, o.step);
    if (step !== null) { how = 'code'; return { ...o, step }; }
    const spent = keyed('recovery', plainCode(code));
    if (plainCode(code).length === 16 && o.recovery.includes(spent)) { how = 'recovery'; const recovery = o.recovery.filter((c) => c !== spent); left = recovery.length; return { ...o, recovery }; }
    return undefined;
  });
  if (!how) wrong();
  await clear();
  await startSession(req, res, now);
  return { ok: true, ...(how === 'recovery' ? { recoveryLeft: left } : {}) };
}
