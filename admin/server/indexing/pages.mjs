/* INDEXING, the pages: which addresses the live site has, what one page looks like to a search engine and to an AI, and which addresses a publish changed.
   Only the public site is read here, the way any visitor reads it. */
import { createHash } from 'node:crypto';
import { INDEXING } from '../../kit.mjs';
import { fingerprint } from '../portfolio.mjs';

const BASE = (!process.env.VERCEL && process.env.LIVE_URL) || INDEXING.site;   // tests have a site of their own
const BOTS = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot'];
const WORDS = 20;   // the dashboard's own yardstick for "enough to answer a question with"; no search engine publishes a number
const read = (url, agent = 'Mozilla/5.0 (compatible; blancanvas-dashboard)') => fetch(BASE + url.slice(INDEXING.site.length), { redirect: 'manual', cache: 'no-store', headers: { 'user-agent': agent }, signal: AbortSignal.timeout(10000) });
const plain = (html) => html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[n]).replace(/\s+/g, ' ').trim();

export async function addresses() {
  const res = await read(`${INDEXING.site}/sitemap.xml`).catch(() => null);
  const found = res?.ok ? [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => plain(m[1])).filter((u) => u.startsWith(`${INDEXING.site}/`)) : [];
  if (!found.length) throw Object.assign(new Error('Daftar halaman (sitemap.xml) di website tidak bisa dibaca. Coba lagi sebentar.'), { told: true });
  return [...new Set(found)];
}

/* does robots.txt keep this robot away from this path? The group that names it counts, otherwise the group for all; the longest rule wins */
export function shutOut(robots, bot, path) {
  const groups = [];
  let open = null;
  for (const line of robots.split('\n')) {
    const m = line.replace(/#.*/, '').match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i);
    if (!m) continue;
    if (/^user/i.test(m[1])) { if (!open || open.rules.length) groups.push(open = { names: [], rules: [] }); open.names.push(m[2].toLowerCase()); }
    else if (open && m[2]) open.rules.push({ no: /^dis/i.test(m[1]), at: m[2] });
  }
  const mine = groups.filter((g) => g.names.includes(bot.toLowerCase())), rules = (mine.length ? mine : groups.filter((g) => g.names.includes('*'))).flatMap((g) => g.rules);
  const fits = ({ at }) => new RegExp(`^${at.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$')}`).test(path);
  const [first] = rules.filter(fits).sort((a, b) => b.at.length - a.at.length || a.no - b.no);
  return !!first?.no;
}
/* every address with the one of its Indonesian version: a change is a change of both */
export const bothOf = (paths) => [...paths].flatMap((path) => (INDEXING.id ? [path, INDEXING.id + (path === '/' ? '' : path)] : [path]));

/* asked once per run: robots.txt, and whether the site turns a robot away by its name */
export async function doors() {
  const robots = await read(`${INDEXING.site}/robots.txt`).then((r) => (r.ok ? r.text() : ''), () => '');
  const turned = await Promise.all(BOTS.map((bot) => read(`${INDEXING.site}/`, `Mozilla/5.0 (compatible; ${bot}/1.0)`).then((r) => [401, 403].includes(r.status), () => false)));
  return { robots, turned: BOTS.filter((_, i) => turned[i]) };
}

const typesIn = (x) => (Array.isArray(x) ? x.flatMap(typesIn) : x && typeof x === 'object' ? [x['@type'] || [], ...Object.values(x).map(typesIn)].flat(2) : []);
const GENERAL = ['WebSite', 'WebPage', 'CollectionPage', 'BreadcrumbList', 'ListItem', 'SearchAction', 'EntryPoint'];   // these say nothing about who made what

/* One page: its name, its print (what makes it this page; a new one means it changed) and how ready it is.
     aeo   can an answer be taken from it: words of its own, finished, in the page as it is sent
     geo   can an AI open it and tell who made what: the robots may come in, and the data says so */
export async function look(url, { robots, turned }) {
  const res = await read(url).catch(() => null), broken = (text) => ({ aeo: { state: 'failed', text }, geo: { state: 'failed', text } });
  if (!res) return broken('Halaman tidak merespons. Coba lagi sebentar.');
  if (res.status !== 200) return broken(res.status >= 300 && res.status < 400 ? 'Halaman ini dialihkan ke alamat lain' : `Halaman tidak bisa dibuka (HTTP ${res.status})`);
  const html = await res.text(), path = url.slice(INDEXING.site.length), one = (pattern) => plain(html.match(pattern)?.[1] || '');
  const name = one(/<title>([\s\S]*?)<\/title>/i), about = one(/<meta name="description" content="([^"]*)"/i), canonical = one(/<link rel="canonical" href="([^"]*)"/i);
  const part = html.match(INDEXING.own), block = part?.[1], links = part ? html.slice(part.index, html.indexOf('</ul>', part.index)) : '', own = plain(block ?? html.replace(/^[\s\S]*?<body[^>]*>/i, '')), words = own.split(' ').filter(Boolean).length;
  const inId = !!INDEXING.id && `${path}/`.startsWith(`${INDEXING.id}/`), page = { title: (path === '/' || path === INDEXING.id ? 'Beranda' : name.replace(INDEXING.suffix, '') || path) + (inId ? ' (ID)' : ''), print: createHash('sha256').update(JSON.stringify([name, about, own, links])).digest('hex').slice(0, 24) };
  if (/noindex/i.test(`${res.headers.get('x-robots-tag') || ''} ${one(/<meta name="robots" content="([^"]*)"/i)}`)) return { ...page, ...broken('Halaman ini menolak diindeks (noindex)') };
  if (canonical && canonical !== url) return { ...page, ...broken(`Alamat utamanya menunjuk ke halaman lain: ${canonical}`) };
  const kinds = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((m) => { try { return typesIn(JSON.parse(m[1])); } catch { return []; } });
  const away = BOTS.filter((b) => turned.includes(b) || shutOut(robots, b, path));
  const aeo = [!about && 'Belum punya deskripsi', words < WORDS && `Teks khusus halaman ini baru ${words} kata (patokan: ${WORDS})`, /\bplaceholder\b/i.test(own) && 'Masih ada tulisan "Placeholder"'].filter(Boolean);
  const geo = [!kinds.some((k) => !GENERAL.includes(k)) && 'Data terstruktur belum menjelaskan pembuat, layanan, atau karyanya'].filter(Boolean);
  const say = (lacks) => ({ state: lacks.length ? 'lack' : 'ok', text: lacks.join('. ') });
  return { ...page, aeo: say(aeo), geo: away.length ? { state: 'failed', text: `Diblokir untuk ${away.join(', ')}` } : say(geo) };
}

/* the addresses that differ between two versions of the content: new, edited, moved, archived and deleted projects, and the pages that list them */
export function changedAddresses(before, after) {
  const byId = (lists) => new Map(lists.projects.map((p) => [p.id, p])), old = byId(before), now = byId(after), found = new Set(), lists = new Set();
  for (const id of new Set([...now.keys(), ...old.keys()])) {
    if (fingerprint(old.get(id)) === fingerprint(now.get(id))) continue;
    for (const p of [now.get(id), old.get(id)].filter(Boolean)) { found.add(`${INDEXING.pages[p.category]}/${p.slug}`); lists.add(INDEXING.pages[p.category]); }
  }
  if (lists.size) lists.add(INDEXING.pages.all);
  if (fingerprint(before.site) !== fingerprint(after.site)) lists.add('/');
  return bothOf([...found, ...lists]).map((path) => INDEXING.site + path);
}
