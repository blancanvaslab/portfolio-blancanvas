/* Which websites of the portfolio cannot be shown live right now: { "off": ["https://…"] }. The pages show the full page picture of those instead of a browser
   error (js/core.js, BLAN.siteOff). Only the addresses in js/projects-data.js are looked at; a visitor cannot ask about any other. */
import { readFile } from 'node:fs/promises';

const OWN = /^(https?:\/\/)?(\*\.|www\.)?blancanvas\.id\/?$/;
const addresses = (value, found = new Set()) => {
  if (value && typeof value === 'object') for (const [key, x] of Object.entries(value)) if (typeof x !== 'string') addresses(x, found); else if ((key === 'live' || key === 'url') && /^https:\/\//.test(x)) found.add(x);
  return [...found];
};
/* off: it does not answer, the page is gone, its server has an error, or it refuses to be shown inside another site.
   An answer that only turns away automatic visitors (401, 403, 429, a check whether you are human) says nothing about real ones: the site stays live. */
export function isOff(status, headers) {
  if (headers.get('cf-mitigated')) return false;
  if (status >= 500 || status === 404 || status === 410) return true;
  if (status >= 400) return false;
  const rule = headers.get('content-security-policy')?.match(/frame-ancestors([^;,]*)/i);
  if (rule) return !rule[1].trim().split(/\s+/).some((x) => x === '*' || x === 'https:' || OWN.test(x));
  return /deny|sameorigin/i.test(headers.get('x-frame-options') || '');
}
async function check(url, again = true) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(5000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; preview-check)', accept: 'text/html,*/*' } });
    res.body?.cancel().catch(() => {});
    if (!again || !isOff(res.status, res.headers)) return isOff(res.status, res.headers);
  } catch { if (!again) return true; }
  return check(url, false);   // once more, so a single hiccup does not count
}

/* The answer is kept for 5 minutes, so many visitors (or many odd addresses of this function) never mean many requests to those websites. */
let kept = null;
async function look() {
  const text = await readFile(new URL('../js/projects-data.js', import.meta.url), 'utf8');
  const all = addresses(JSON.parse(text.slice(text.search(/=\s*[[{]/) + 1, text.lastIndexOf(';'))));
  const states = await Promise.all(all.map((url) => check(url)));
  return JSON.stringify({ off: all.filter((_, i) => states[i]) });
}
const answer = () => {
  if (!kept || Date.now() - kept.at > 300000) { const now = kept = { at: Date.now(), body: look() }; now.body.catch(() => { if (kept === now) kept = null; }); }
  return kept.body;
};

export default async function handler(req, res) {
  if (req.method && !['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return; }
  try {
    const body = await answer();
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error('sites:', error.message);
    res.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end('{"off":[]}');
  }
}
