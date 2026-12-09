# Blancanvas project context

Blancanvas is an interactive graphic design portfolio guided by Blan. It uses plain HTML, CSS, and classic browser JavaScript. Keep the existing no-dependency architecture unless the task calls for a change.

## Start here

| File or directory | Purpose |
| --- | --- |
| `index.html` | Page sections, metadata, and browser script order |
| `js/content.js` | Portfolio worlds, story, pricing, and contact data |
| `js/core.js`, `js/hero.js`, `js/worlds.js` | Navigation, canvas interactions, and portfolio scenes |
| `js/catalog.js`, `css/catalog.css` | Portfolio router and the folder pages `/work/instastory`, `/work/web`, `/work/all`. Data is `BLAN.catalog` in `js/content.js`; thumbnails live in `assets/catalog/` |
| `js/archive.js`, `css/archive.css` | Card-slab archive for pages with `look: 'slab'` (Feed Design, `/feed-design`): slabs, project page, file sheet, floating navbar |
| `js/transition.js`, `css/transition.css` | Page loading: the wordmark screen (outlined letters, 1.5s) when entering a category or the home page, a thin top bar for moves inside a category. Only the router in `js/catalog.js` calls it |
| `css/tablet.css`, `BLAN.compact` in `js/core.js` | Phones and tablets share one experience: the query `(max-width: 760px), (pointer: coarse) and (max-width: 1500px)` in the CSS files, `js/core.js` and `js/loader.js` (keep them identical). Put phone layout and behaviour under that query; `css/tablet.css` holds tablet sizes only. Desktop-only rules need `(pointer: fine)` |
| `css/wordmark.css` | The `blancanvas` logo as outlines (`<span class="wm">`), so every device shows the same letters. Type text in web fonts only, never a system font |
| `js/loader.js`, `js/adventure.js`, `js/pricing.js`, `js/contact.js` | Loading, story, order slip, and contact interactions |
| `css/`, `assets/` | Scene styles and public images, fonts, and animation assets |
| `tools/serve.mjs` | Local static server at `http://localhost:4173` |
| `build.mjs`, `vercel.json` | Deployment validation, public output, and Vercel settings |
| `art-source/`, `Karakter/`, `tools/` | Artwork sources and development tools |

## Branches and deployment

- Check `git status -sb` before starting. Use `develop` for local edits and preserve existing work in the checkout.
- The `/work/...` and `/feed-design/...` addresses are views of `index.html` (rewrites and the `/work/feed` redirect in `vercel.json`, same in `tools/serve.mjs`); `index.html` uses `<base href="/">`. Run `node tools/serve.mjs` to preview locally. Run `node build.mjs` before pushing. It checks browser JavaScript and local HTML references, then builds `dist/`. Keep generated output out of Git.
- Push to `develop` for an automatic Vercel Preview. Review the preview, then release through a pull request from `develop` to `main`. A merge to `main` triggers Vercel Production for `www.blancanvas.id`.
- Commit code changes to `develop`. Production releases are handled through the pull request workflow.

## Editing conventions

- Stylesheets in `index.html`: `base`, `loader`, `wordmark`, `shell`, `hero` and `tablet` block the first paint; every other sheet is deferred (`media="print"`, `data-late="<name>"`). Each section stays invisible (`visibility`, so geometry is unchanged) until the sheets it uses have loaded or failed: rules at the end of `css/base.css` keyed on `html.css-wait` and `html.has-<name>`; a 25 s timer removes `css-wait` as a last resort. A new stylesheet is added as a `data-late` link in cascade order, to the `<noscript>` list, and to those rules for the sections it styles.

- Read the relevant files first. Preserve the script load order, navigation anchors, keyboard interactions, responsive layouts, and reduced-motion behavior when changing related code.
- Update existing content in `js/content.js`. Keep sample work, pricing, and contact labels accurate. Treat everything in `index.html`, `css/`, `js/`, and `assets/` as public.
- Run the local server and smoke-test the affected interaction on desktop and mobile when changing UI behavior. Check browser console errors and asset requests.
- The deployed site requires no custom environment variables. `PORT` is optional for the local server. Keep credentials out of the repo and browser code. If a future server-side integration requires credentials, document their names and configure values in Vercel by environment.

## Using this context with an agent

Open the repository root in your coding agent. Codex, Cursor, and compatible agents can load this file directly. Claude Code and Gemini CLI have entry files that import it. If your agent cannot read the repository, attach this file and the files relevant to the task.
