# Blancanvas project context

Blancanvas is an interactive graphic design portfolio guided by Blan. It uses plain HTML, CSS, and classic browser JavaScript. Keep the existing no-dependency architecture unless the task calls for a change.

## Start here

| File or directory | Purpose |
| --- | --- |
| `index.html` | Page sections, metadata, and browser script order |
| `js/projects-data.js` | Every portfolio project (Feed, Instastory, Web): the only public source, strict JSON written by the dashboard. Archived projects are in `content/archive.json` |
| `js/site-data.js` | The other content the dashboard edits (today: contact, the jobs of Where I've Been, the services of Build Your Brief, and the profile of Behind The Canvas), strict JSON with the Indonesian of each part in `tr`. `"shown": false` in `brief` hides Build Your Brief and its links (`js/core.js`); nothing written means it shows. Which parts and fields exist, and the dashboard's fonts and colours: `admin/kit.mjs` |
| `js/content.js` | Builds the catalog and home sections from `js/projects-data.js`, reads the contact details, jobs, services and profile from `js/site-data.js` |
| `api/admin.mjs`, `admin/` | The owner's dashboard on `admin.blancanvas.id`: sign-in, drafts, preview, publishing through Git. Setup and field guide: `admin/README.md` |
| `admin/server/indexing/` | The dashboard's Indexing page: after each publish, or by hand for every page, it reads the index status at Search Console, checks how ready pages are for AEO and GEO, and tells Bing (IndexNow) what changed. Its settings: `INDEXING` in `admin/kit.mjs`. Nothing is sent from localhost |
| `content/updated.json` | When each page last changed, shown in the sitemap as `<lastmod>`. The dashboard writes it with every publish. After editing `js/projects-data.js` or `js/site-data.js` by hand, run `node tools/page-dates.mjs` before the commit. Never move a date without a real change of that page |
| `api/shot.mjs`, `admin/server/shot.mjs` | The dashboard's automatic website screenshots, in a function of its own because it carries a browser (`puppeteer-core`, `@sparticuz/chromium`; the installed Chrome on a computer) |
| `api/sites.mjs`, `BLAN.siteOff` in `js/core.js` | Which websites of the portfolio are off right now (checked every 5 minutes at most). Their live preview, in the project popup and in Web Chapters, shows the full page picture instead |
| `js/lang.js`, `js/i18n.js` | The two languages. Every page has an English address (`/feed-works`) and an Indonesian one (`/id/feed-works`); the EN/ID switch moves between them. `js/lang.js` holds the dictionary and the addresses (`BLAN.address.full` / `bare`: build and read every internal address with these), and is read by the server too: `search-pages.mjs` sends `/id` pages in Indonesian. Titles and descriptions for Google: `search` and `homeId` in `js/content.js`, the English home page in `index.html` |
| `js/core.js`, `js/hero.js`, `js/worlds.js` | Navigation, canvas interactions, and portfolio scenes |
| `js/catalog.js`, `css/catalog.css` | Portfolio router and the portfolio pages `/feed-works`, `/story-works`, `/web-works`, `/all-works`. Opening a card changes the address to the project's own, such as `/feed-works/<slug>`, the same on every page; Close, Back and Forward follow the history. Data is `BLAN.catalog` in `js/content.js`; thumbnails live in `assets/catalog/` |
| `js/archive.js`, `css/archive.css` | Floating navbar of the portfolio pages, and the card-slab archive for a page with `look: 'slab'` (no page uses it today; all four are picture grids with popups, drawn by `js/catalog.js`) |
| `js/transition.js`, `css/transition.css` | Page loading: the wordmark screen (outlined letters, 1.5s) when entering a category or the home page, a thin top bar for moves inside a category. Only the router in `js/catalog.js` calls it |
| `css/tablet.css`, `BLAN.compact` in `js/core.js` | Phones and tablets share one experience: the query `(max-width: 760px), (pointer: coarse) and (max-width: 1500px)` in the CSS files, `js/core.js` and `js/loader.js` (keep them identical). Put phone layout and behaviour under that query; `css/tablet.css` holds tablet sizes only. Desktop-only rules need `(pointer: fine)` |
| `css/wordmark.css` | The `blancanvas` logo as outlines (`<span class="wm">`), so every device shows the same letters. Type text in web fonts only, never a system font |
| `js/loader.js`, `js/adventure.js`, `js/pricing.js` (its icons: `js/brief-icons.js`, also read by `admin/kit.mjs`), `js/about.js`, `js/contact.js` | Loading, story, order slip, profile texts, and contact interactions |
| `css/`, `assets/` | Scene styles and public images, fonts, and animation assets |
| `tools/serve.mjs` | Local static server at `http://localhost:4173` |
| `small-copies.mjs`, `js/small-copies.js` | Small copies of every picture in `assets/projects/` and `assets/chapters/`, so a phone never downloads the originals. The build makes them (into `dist/small/`, with `sharp`), the local server draws them on request; nothing to do after adding a picture. Show a project picture with `BLAN.fit(img, asset, sizes)` (`js/core.js`), never with a bare `src` |
| `build.mjs`, `vercel.json` | Deployment validation, public output, and Vercel settings |
| `art-source/`, `Karakter/`, `tools/` | Artwork sources and development tools |

## Branches and deployment

- Check `git status -sb` before starting. Use `develop` for local edits and preserve existing work in the checkout.
- The `/feed-works`, `/story-works`, `/web-works` and `/all-works` addresses (and the project popups under them) are views of `index.html` (rewrites in `vercel.json`, same in `tools/serve.mjs`); the old addresses (`/feed-design`, `/work/...`) redirect to them, and the old section fragments (`#designdeck`, `#blan`, `#pricing`) move to `#work`, `#behind-canvas`, `#services`; `index.html` uses `<base href="/">`. Run `node tools/serve.mjs` to preview locally. Run `node build.mjs` before pushing. It checks browser JavaScript and local HTML references, then builds `dist/`. Keep generated output out of Git.
- Push to `develop` for an automatic Vercel Preview. Review the preview, then release through a pull request from `develop` to `main`. A merge to `main` triggers Vercel Production for `www.blancanvas.id`.
- Commit code changes to `develop`. Production releases are handled through the pull request workflow.

## Editing conventions

- Read the relevant files first. Preserve the script load order, navigation anchors, keyboard interactions, responsive layouts, and reduced-motion behavior when changing related code.
- Update projects in `js/projects-data.js` (or through the dashboard), contact details, jobs, services and profile in `js/site-data.js` (same), and other content in `js/content.js`. The dashboard commits to the same files on `develop`, so run `git fetch` before editing it. Keep sample work, pricing, and contact labels accurate. Treat everything in `index.html`, `css/`, `js/`, and `assets/` as public.
- Portfolio pictures are at most 1 MB each (2 MB for a full page website screenshot), at their original pixel size. The dashboard compresses uploads to this by itself; compress pictures added by hand the same way, from the original file.
- Run the local server and smoke-test the affected interaction on desktop and mobile when changing UI behavior. Check browser console errors and asset requests.
- The public site requires no custom environment variables; the dashboard's are listed in `admin/README.md` and belong to Production only. Drafts and secrets never go into this public repo. `PORT` is optional for the local server. Keep credentials out of the repo and browser code. If a future server-side integration requires credentials, document their names and configure values in Vercel by environment.

## Using this context with an agent

Open the repository root in your coding agent. Codex, Cursor, and compatible agents can load this file directly. Claude Code and Gemini CLI have entry files that import it. If your agent cannot read the repository, attach this file and the files relevant to the task.
