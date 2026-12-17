/* Admin authentication. Nothing secret lives in the repository: the username, the two scrypt hashes and the signing key come from
   environment variables (see admin/README.md). Sessions are signed, HttpOnly cookies; changing a password or the key ends every session. */
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
export const SESSION_SECONDS = 8 * 60 * 60;
const COOKIE = 'bc_admin';

export async function hashSecret(value) {
  const N = 32768, r = 8, p = 1, salt = randomBytes(16);
  const key = await derive(value.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join(':');
}

async function verifySecret(value, stored) {
  const [kind, N, r, p, salt, hash] = String(stored).split(':');
  if (kind !== 'scrypt' || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const key = await derive(value.normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(key, expected);
}

export function config(env = process.env) {
  const c = { user: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD_HASH, passcode: env.ADMIN_PASSCODE_HASH, secret: env.ADMIN_SESSION_SECRET };
  return c.user && c.password && c.passcode && c.secret && c.secret.length >= 32 ? c : null;
}

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/* All three are always checked, so neither the answer nor the time taken tells which one was wrong. */
export async function checkLogin(c, { username = '', password = '', passcode = '' }) {
  if ([username, password, passcode].some((v) => typeof v !== 'string' || v.length > 200)) return false;
  const okUser = same(username, c.user);
  const okPass = await verifySecret(password, c.password);
  const okCode = await verifySecret(passcode, c.passcode);
  return okUser && okPass && okCode;
}

const sign = (c, body) => createHmac('sha256', c.secret).update(`${body}.${c.user}.${c.password}.${c.passcode}`).digest('base64url');

function cookie(req, value, maxAge) {
  const secure = process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`;
}

export const startSession = (c, req) => {
  const body = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_SECONDS * 1000, n: randomBytes(9).toString('base64url') })).toString('base64url');
  return cookie(req, `${body}.${sign(c, body)}`, SESSION_SECONDS);
};
export const endSession = (req) => cookie(req, '', 0);

export function hasSession(c, req) {
  if (!c) return false;
  const found = /(?:^|;\s*)bc_admin=([^;]+)/.exec(req.headers.cookie || '');
  if (!found) return false;
  const [body, mac] = found[1].split('.');
  if (!body || !mac || !same(mac, sign(c, body))) return false;
  try { return JSON.parse(Buffer.from(body, 'base64url')).exp > Date.now(); } catch { return false; }
}
