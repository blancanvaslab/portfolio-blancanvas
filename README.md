# Blancanvas

**Blank canvas. Endless possibilities.** A playable graphic design portfolio guided by Blan, the mascot.
Plain HTML, CSS and JavaScript. The public site needs no dependencies; the owner's dashboard (`admin/README.md`) needs `npm install`.

## Run it

```bash
node tools/serve.mjs
```

Then open <http://localhost:4173>. Opening `index.html` directly also works.

The earlier poster maker is no longer on the page; its files (`js/studio.js`,
`css/studio.css`) are kept in case you want it back.

If macOS asks whether Node may read your Downloads folder, choose **Allow**.

## Develop and release

Use Node.js 22 or later. For an existing clone on `main`, run `git fetch origin` and
`git switch --track origin/develop` once. Use `git switch develop` when that local branch already exists.

| Branch | Vercel environment | Release path |
| --- | --- | --- |
| `develop` | Preview | Push local changes to GitHub and test the Vercel preview URL |
| `main` | Production | Merge a pull request from `develop` after checking Preview |

Run `node build.mjs` locally before pushing. Vercel runs the same command on each deployment.
It validates browser JavaScript and local references in `index.html`, then copies the public site to `dist/`.
Vercel serves that directory. Production is at <https://www.blancanvas.id/>.

The public site requires no custom environment variables in Vercel; the dashboard's are listed in `admin/README.md`. To choose a different local server port,
run `PORT=4180 node tools/serve.mjs`.

Shared coding-agent instructions live in `AGENTS.md`. Claude Code uses `CLAUDE.md`, and Gemini CLI
uses `GEMINI.md`. For ChatGPT or another chat without repo access, attach `AGENTS.md` and any relevant source files.

## Logo and fonts

The wordmark (top bar, menu, intro and page loading screens, footer and order slip) is drawn from
outlines of Helvetica Neue Bold, not typed, so every device shows the same letters:
`css/wordmark.css` and, for the page loading screen, `js/transition.js`. To change the logo, replace
those outlines; adding a font file does not change it.

All other text uses web fonts loaded in `index.html`. Do not rely on a system font: phones and
desktops have different ones. Emoji are the exception and follow the device.

## Before you publish

| What | Where |
| --- | --- |
| Check the contact details (email, socials, location). The WhatsApp number is shown with its last six digits hidden; it needs the country code | the dashboard (Konten → Kontak) or `contact` in `js/site-data.js` |
| Services (the brief builder) | Nine services and three monthly packages in the dashboard (Konten → Build Your Brief) or `brief` in `js/site-data.js`. No prices anywhere: they are agreed privately. The brief is sent to WhatsApp as a prefilled message |
| Work experience | the dashboard (Konten → Where I’ve Been) or `experience` in `js/site-data.js` |
| Real projects: the 18 included ones are **concept samples** | `worlds` in `js/content.js`, images in `assets/work/` |
| The "concept samples" notes | footer and the `file-tag` line in `index.html` |
| Social preview image URL (use the full `https://…` address) | `og:image` in `index.html` |

To publish, upload `index.html`, `css/`, `js/` and `assets/` to any static host.
`art-source/`, `Karakter/` and `tools/` are working files and do not need to go online.

## What is inside

| Scene | Interaction |
| --- | --- |
| Loading screen | An arcade cabinet among cream lockers: pixel Blan runs and collects one item per section as the art really loads, then “Press start” zooms into the screen. Joystick, buttons, screen and Space make Blan jump (`css/loader.css`, `js/loader.js`) |
| Navigation | Quick links, a full-screen burger menu with previews, and a corner navigator (previous, next, back to top) |
| Home | An artboard: the greeting split either side of Blan and a door left ajar. Letters drag, the selection box stretches “Creativity!”, the swatch card remixes colours, the sticky note flips through client quotes, and the door opens on the way to the work |
| Universe | A spinnable orbit that leads to each world |
| A Few Feed Faves (id `posters`) | A contact sheet: all feed posts side by side in one pale wall, the covers of the showcase feeds (four at most) circled with a marker, large and in their own colours; every load of the page deals another pattern (`js/swipe.js`, `css/swipe.css`). The small pictures of the wall and the phone copies of the covers come from `node tools/feed-covers.mjs` (`js/feed-covers.js`): run it after feed posts or covers changed; a project without them is left out of the wall. An earlier version, a folded sheet, is kept in `art-source/feed-faves/opsi-1-lembar-lipat/` |
| Behind the Canvas | A red page about the designer: Blan peeks out from behind a canvas (poke it). Text is in `index.html`, section `blan`; styles in `css/about.css` |
| Where I’ve Been | A sideways slider of work experience cards (drag, swipe, arrows or the slide bar); tap a card to flip it. Edit it in the dashboard (Konten) or `experience` in `js/site-data.js` |
| Designed to Disappear. | The real Instagram Stories (9:16): one in the middle, two at each side on a desktop and one at each side on phones and tablets. The row slides by itself about every 4 seconds, with the title and project under it and a button to `/story-works`. The pictures come from `REAL_STORIES` in `js/content.js` |
| Web Chapters | Pinned scroll, one website per chapter, with the colour sweeping across between chapters and a browser preview that locks the page. The three chapters are the real sites cuthief.xyz, pigogo.xyz and slownobi.xyz: edit `BLAN.chapters.projects` in `js/content.js` (`mode: 'live'` embeds the site, `'shot'` scrolls a tall screenshot; `bg`, `accent`, `ink`, `deco` set each chapter's look). `node tools/shot-sites.mjs` retakes the pictures in `assets/chapters/` |
| Price list | Pick a service and package, or read the full table; both fill an order slip you can mail or copy |
| Contact us | A travel-style widget: you to the studio with both local times; pick or swap a channel, then slide the plane (or tap it) to send |
| Footer | Dark and compact: every section marked along a design ruler that follows the pointer, and a round button in the corner where Blan pops out pointing up to take you back to the top |

Extras: type `blan` anywhere, or tap the corner guide five times.

## Adding projects

Use the dashboard (`admin/README.md`) or edit `js/projects-data.js` by hand (`FEED-PROJECTS.md`).
The card hand is tuned for four characters.

## The mascot

The two original drawings in `Karakter/` are only converted to WebP, never redrawn.
Extra poses, the blink frame, stickers, story panels and sample work were generated with
`mcp-image`, using the original as the character reference. Originals of those are in
`art-source/`. Generated poses can differ in tiny details (for example the small print on
the cap).

Rebuild all of `assets/` (needs ImageMagick and Node):

```bash
sh tools/build-assets.sh
```

Shareable animations are in `assets/gif/`.

## Hosted images and animations

Public media URLs use `https://img.adhityaalba.com/blancanvas/`. HTML images,
preloads, CSS backgrounds/cursors and JavaScript image sources
use that host, except the nine loading-screen visuals in `assets/loader/`:
`lockers.webp`, `cabinet.webp`, `runner.png`, `pencil.webp`, `tube.webp`,
`cap.webp`, `plane.webp`, `pad.webp` and `bolt.webp`. These nine assets are
loaded locally by the screen, preloads and progress tracker. The poses of the job cards
(`assets/roles/`) and the picture of a shared link (`assets/share.jpg`) are local too. The other 29 images
preloaded by the loader remain on the CDN. Fonts and sample HTML sites remain local.
Original artwork remains in `assets/`, `art-source/` and `Karakter/`; media files
are excluded from `dist/` except those nine explicitly allowed loader assets.
The manifest retains the uploaded CDN copies for inventory; it does not decide
which assets the page serves locally.

`media-manifest.json` records each local file, its public URL, source/upload
SHA-256 hashes, content type and CORS response. PNG/JPEG routes currently return
404 from the storage CDN, so those files use pixel-verified lossless WebP copies
(ImageMagick is required). Original WebP, GIF and SVG files are uploaded unchanged.

To upload new media, provide `ALBA_API_KEY` only in your shell environment and run:

```bash
python3 tools/upload-media.py
```

The uploader checks the destination before POST, reuses identical contents, and
refuses to overwrite different contents. Every successful upload is downloaded
and hash-checked before it is recorded. Interrupted runs can be resumed with the
same command; never put the API key in browser code or commit it. Use the public
URL from the manifest when editing the page, then run `node build.mjs`. The build
rejects local media references outside the nine-file loader allowlist in the
page, browser scripts and stylesheets.
For a changed image, choose a new source filename or explicitly manage the
existing asset through the storage API before updating its manifest entry.
