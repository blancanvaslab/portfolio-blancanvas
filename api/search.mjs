import { readFile } from 'node:fs/promises';
import { pageDates, searchPages, renderHome, renderSearchPage, searchSitemap, versioned } from '../search-pages.mjs';

export default async function handler(req, res) {
  if (req.method && !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return;
  }
  try {
    const url = new URL(req.url, 'http://localhost');
    const pages = await searchPages();
    const sitemap = url.searchParams.get('kind') === 'sitemap';
    const path = (url.searchParams.get('path') || '').replace(/\/+$/, '');
    const record = pages.get(path), home = path === '/id';   // the English home page is a file (build.mjs)
    if (!sitemap && !record && !home) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Not found'); return;
    }
    const body = sitemap ? searchSitemap(pages, await pageDates())
      : await versioned(await (home ? (html) => renderHome(html, 'id') : (html) => renderSearchPage(html, record))(await readFile(new URL('../index.html', import.meta.url), 'utf8')));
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
