/* INDEXING, IndexNow: one message that Bing and the other engines that take part (not Google) all receive. Only for addresses that are new, changed or gone:
   its rules ask not to send unchanged ones again. */
import { INDEXING } from '../../kit.mjs';

const outside = !process.env.VERCEL;   // nothing is sent from a computer, except to the stand-in of the tests
const POST = outside ? process.env.INDEXING_INDEXNOW_URL : 'https://api.indexnow.org/indexnow';
const refuse = (text) => { throw Object.assign(new Error(text), { told: true }); };

export async function tell(urls) {
  if (!POST) return { state: 'local' };
  const res = await fetch(POST, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(INDEXING.site).host, key: INDEXING.indexNow, urlList: urls }) })
    .catch(() => refuse('Bing (IndexNow) tidak merespons. Coba lagi sebentar.'));
  if ([200, 202].includes(res.status)) return { state: 'ok' };
  console.error('indexing indexnow:', res.status);
  return refuse(res.status === 429 ? 'Terlalu banyak kiriman ke Bing dalam waktu singkat. Coba lagi nanti.' : [403, 422].includes(res.status) ? 'Kunci IndexNow ditolak.' : `Bing (IndexNow) menjawab dengan error ${res.status}.`);
}
