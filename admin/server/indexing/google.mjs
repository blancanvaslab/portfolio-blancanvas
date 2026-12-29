/* INDEXING, Google Search Console: hands in the sitemap and asks for the index status of one page at a time.
   Google has no way to ask for an ordinary page to be indexed (its Indexing API is for job postings and livestreams only), so for that every answer carries
   the address of the page's own screen in Search Console, where the owner can press Request indexing.
   Needs GOOGLE_SERVICE_ACCOUNT (admin/README.md). */
import { createSign } from 'node:crypto';
import { INDEXING } from '../../kit.mjs';

const outside = !process.env.VERCEL;   // on a computer the addresses can be changed for tests, and the sitemap is not handed in for real
const TOKEN = 'https://oauth2.googleapis.com/token';
const tokenUrl = (outside && process.env.INDEXING_TOKEN_URL) || TOKEN;
const INSPECT = (outside && process.env.INDEXING_INSPECT_URL) || 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const SITEMAPS = outside ? process.env.INDEXING_SITEMAPS_URL : 'https://www.googleapis.com/webmasters/v3';
const refuse = (text) => { throw Object.assign(new Error(text), { told: true }); };
const ask = (url, more) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...more }).catch(() => refuse('Google tidak merespons. Coba lagi sebentar.'));

export const connected = () => !!process.env.GOOGLE_SERVICE_ACCOUNT;
export const screenOf = (url) => `https://search.google.com/search-console/inspect?${new URLSearchParams({ resource_id: INDEXING.property, id: url })}`;

let pass = null;   // the key to the door, for as long as Google lets it live
async function token() {
  if (pass && pass.until > Date.now()) return pass.token;
  let account;
  try { account = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT); } catch { /* below */ }
  if (!account?.client_email || !account.private_key) refuse('Isi GOOGLE_SERVICE_ACCOUNT tidak lengkap. Tempel seluruh isi file JSON.');
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const claim = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: TOKEN, iat: now, exp: now + 3600 })}`;
  let signed;
  try { signed = createSign('RSA-SHA256').update(claim).sign(account.private_key, 'base64url'); } catch { refuse('Kunci di GOOGLE_SERVICE_ACCOUNT tidak bisa dibaca. Tempel seluruh isi file JSON.'); }
  const res = await ask(tokenUrl, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claim}.${signed}` }) });
  if (!res.ok) refuse(res.status < 500 ? 'Google menolak kuncinya. Mungkin sudah dihapus di Google Cloud.' : 'Google sedang bermasalah. Coba lagi sebentar.');
  const { access_token, expires_in = 3600 } = await res.json();
  pass = { token: access_token, until: Date.now() + (expires_in - 120) * 1000 };
  return access_token;
}
async function checked(res) {
  if (res.ok) return res;
  console.error('indexing google:', res.status);
  if (res.status === 401) pass = null;
  return refuse(res.status === 429 ? 'Kuota Google sudah habis. Coba lagi besok.' : res.status === 403 ? 'Akun Google-nya belum punya izin Full di Search Console, atau Search Console API belum aktif.'
    : res.status === 404 ? 'Website ini tidak ditemukan di Search Console.' : `Google menjawab dengan error ${res.status}. Coba lagi sebentar.`);
}

export async function handInSitemap() {
  if (!connected()) return { state: 'off' };
  if (!SITEMAPS) return { state: 'local' };
  await checked(await ask(`${SITEMAPS}/sites/${encodeURIComponent(INDEXING.property)}/sitemaps/${encodeURIComponent(`${INDEXING.site}/sitemap.xml`)}`, { method: 'PUT', headers: { authorization: `Bearer ${await token()}` } }));
  return { state: 'ok' };
}

/* Google's own words for a page, in plain Indonesian. `wait`: nothing is wrong, Google has simply not taken it in (yet) */
const SAID = {
  'submitted and indexed': ['ok', 'Terindeks'], 'indexed, not submitted in sitemap': ['ok', 'Terindeks'],
  'url is unknown to google': ['wait', 'Google belum mengenal halaman ini'], 'discovered - currently not indexed': ['wait', 'Sudah ditemukan Google, belum dibaca dan belum diindeks'], 'crawled - currently not indexed': ['wait', 'Sudah dibaca Google, tetapi belum diindeks'],
  'page with redirect': ['failed', 'Halaman ini dialihkan ke alamat lain'], 'not found (404)': ['failed', 'Google tidak menemukan halaman ini (404)'], 'soft 404': ['failed', 'Google menganggap halaman ini kosong (soft 404)'],
  'server error (5xx)': ['failed', 'Website error saat Google membukanya'], 'blocked by robots.txt': ['failed', 'Diblokir oleh robots.txt'], "excluded by 'noindex' tag": ['failed', 'Halaman ini menolak diindeks (noindex)'],
  'duplicate without user-selected canonical': ['failed', 'Google menganggapnya salinan halaman lain'], 'duplicate, google chose different canonical than user': ['failed', 'Google menganggapnya salinan dan memilih halaman lain'], 'alternate page with proper canonical tag': ['failed', 'Dianggap versi lain dari halaman utama']
};
export async function statusOf(url) {
  if (!connected()) return { state: 'off', link: screenOf(url) };
  const res = await checked(await ask(INSPECT, { method: 'POST', headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json' }, body: JSON.stringify({ inspectionUrl: url, siteUrl: INDEXING.property, languageCode: 'en-US' }) }));
  const { inspectionResult: found = {} } = await res.json(), index = found.indexStatusResult || {}, said = String(index.coverageState || '');
  const [state, text] = SAID[said.toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-')] || [{ PASS: 'ok', FAIL: 'failed' }[index.verdict] || 'wait', said || 'Google tidak memberi alasan'];
  return { state, text, crawled: index.lastCrawlTime || '', link: /^https:\/\/search\.google\.com\//.test(found.inspectionResultLink || '') ? found.inspectionResultLink : screenOf(url) };
}
