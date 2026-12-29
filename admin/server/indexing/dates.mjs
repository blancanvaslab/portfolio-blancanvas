/* WHEN EACH PAGE LAST CHANGED (content/updated.json): the sitemap tells it to search engines as <lastmod>, so they know which page to read again.
   Only a real change of a page's content moves its date: Google stops believing a sitemap whose dates move without one.
   A publish writes it in the same commit as the change; for edits by hand there is tools/page-dates.mjs. */
import { INDEXING } from '../../kit.mjs';
import { bothOf, changedAddresses } from './pages.mjs';

export const DATES_FILE = 'content/updated.json';
export const parseDates = (source) => (source ? JSON.parse(source) : {});
export const serializeDates = (dates) => `${JSON.stringify(Object.fromEntries(Object.entries(dates).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`;

export function datesAfter(dates, before, after, at) {
  const next = { ...dates }, here = new Set(bothOf(['/', ...Object.values(INDEXING.pages), ...after.projects.map((p) => `${INDEXING.pages[p.category]}/${p.slug}`)]));
  for (const url of changedAddresses(before, after)) next[url.slice(INDEXING.site.length)] = at;
  for (const path of Object.keys(next)) if (!here.has(path)) delete next[path];   // archived, deleted or moved
  return next;
}
