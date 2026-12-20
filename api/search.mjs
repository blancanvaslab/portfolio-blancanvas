import { readFile } from 'node:fs/promises';
import { loadData, ready } from '../admin/server/store.mjs';
import { searchPages, renderSearchPage, searchSitemap } from '../search-pages.mjs';

export default async function handler(req, res) {
  if (req.method && !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return;
  }
  try {
    const url = new URL(req.url, 'http://localhost');
    const data = ready() ? await loadData() : null;
    const pages = await searchPages(data?.projects);
    const sitemap = url.searchParams.get('kind') === 'sitemap';
    const path = (url.searchParams.get('path') || '').replace(/\/+$/, '');
    const record = pages.get(path);
    if (!sitemap && !record) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Not found'); return;
    }
    const body = sitemap ? searchSitemap(pages)
      : renderSearchPage(await readFile(new URL('../index.html', import.meta.url), 'utf8'), record);
    res.writeHead(200, {
      'content-type': sitemap ? 'application/xml; charset=utf-8' : 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error('search pages:', error.message);
    res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    res.end('Portfolio temporarily unavailable');
  }
}
