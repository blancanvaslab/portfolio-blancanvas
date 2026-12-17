/* The public list of projects, as a small script loaded after js/content.js. Only visible projects are sent.
   Until the admin has saved something (or if storage is unavailable) it answers null, and the site shows js/content.js as before. */
import { loadData, ready } from '../admin/server/store.mjs';

export default async function handler(req, res) {
  let out = null;
  try {
    const data = ready() ? await loadData() : null;
    if (data) out = data.projects.filter((p) => p.visible);
  } catch (e) { console.error('content:', e.message); }
  res.statusCode = 200;
  res.setHeader('content-type', 'text/javascript; charset=utf-8');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=300');
  res.end(`window.BLAN_PROJECTS=${JSON.stringify(out).replace(/</g, '\\u003c')};\n`);
}
