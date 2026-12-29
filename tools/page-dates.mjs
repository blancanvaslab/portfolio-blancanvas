#!/usr/bin/env node
/** After editing js/projects-data.js or js/site-data.js by hand, before the commit: `node tools/page-dates.mjs`.
 *  Gives the pages that differ from the last commit today's date in content/updated.json (the sitemap's <lastmod>). The dashboard does this by itself.
 *  `--all` is for a change of every page, such as new words in search-pages.mjs. Not for changes visitors and search engines cannot read. */
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { searchPages } from '../search-pages.mjs';
import { DATES_FILE, datesAfter, parseDates, serializeDates } from '../admin/server/indexing/dates.mjs';
import { DATA_FILE, parse } from '../admin/server/portfolio.mjs';
import { SITE_FILE, parseSite } from '../admin/server/site.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const lists = (data, site) => ({ projects: parse(data).projects, site: parseSite(site) }), last = (file) => execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf8', maxBuffer: 1e8 });
const now = lists(await readFile(DATA_FILE, 'utf8'), await readFile(SITE_FILE, 'utf8')), at = new Date().toISOString(), old = parseDates(await readFile(DATES_FILE, 'utf8').catch(() => ''));
const dates = process.argv.includes('--all') ? Object.fromEntries(['/', '/id', ...[...(await searchPages()).values()].filter((r) => r.path === r.canonical).map((r) => r.path)].map((p) => [p, at])) : datesAfter(old, lists(last(DATA_FILE), last(SITE_FILE)), now, at);
await writeFile(DATES_FILE, serializeDates(dates));
console.log(Object.keys(dates).filter((p) => dates[p] !== old[p]).join('\n') || 'No page changed.');
