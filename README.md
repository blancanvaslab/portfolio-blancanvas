# Blancanvas

**Blank canvas. Endless possibilities.** A playable graphic design portfolio guided by Blan, the mascot.
Plain HTML, CSS and JavaScript. Local development needs no dependencies.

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

The site requires no custom environment variables in Vercel. To choose a different local server port,
run `PORT=4180 node tools/serve.mjs`.

Shared coding-agent instructions live in `AGENTS.md`. Claude Code uses `CLAUDE.md`, and Gemini CLI
uses `GEMINI.md`. For ChatGPT or another chat without repo access, attach `AGENTS.md` and any relevant source files.

## Logo font

The wordmark (top bar, menu, loading screen, footer and order slip) uses
**Neue Montreal Bold** by Pangram Pangram. The font is not included. Get it from the foundry
with a licence that covers your use, then put the file in `assets/fonts/` under one of these
names and reload:

- `PPNeueMontreal-Bold.woff2` (best for a published site)
- `PPNeueMontreal-Bold.otf`

A copy installed on your computer is also picked up, but visitors only see the font if the
file is in `assets/fonts/`. Until then the logo falls back to Helvetica or Arial Bold, and
the browser console reports the two missing files.

## Before you publish

| What | Where |
| --- | --- |
| Check the contact details (email, socials, location). The WhatsApp number is shown with its last six digits hidden; "Coming Soon" switches it off | `contact` in `js/content.js` |
| Services (the brief builder) | Nine services and three monthly packages in `BLAN.brief`. No prices anywhere: they are agreed privately. The brief is sent to WhatsApp as a prefilled message |
| Work experience: the four jobs are **sample entries**; replace them, then set `sample: false` | `experience` in `js/content.js` |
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
| Nice to Feed You. (id `posters`) | Six feed designs as taped-up printed sheets in three columns, on a yellow artboard grid. Each column drifts with the scroll (parallax). Click an artwork to unfold its story panel (one open at a time); "Open the story" uses the shared story modal. Cards come from `BLAN.worlds.posters` (`ring` is the page and modal order); each project gives its artwork size as `w` and `h` (1:1, 4:5 or the feed-grid shape). Two are temporary concept samples (`sample: true`) |
| Not So Blank Anymore. | A silver laptop in 3D, one 15 second film. It plays the first 5 seconds by itself when it comes into view and holds there; the button resumes it to the end, where the laptop shows the real homepage. The 3D scene (`js/notblank-engine.mjs`, about 130 KB compressed) loads only when the section is near, draws nothing while held, finished or off screen, and is rebuilt with `cd tools/notblank && npm install && npm run build`. Reduced motion and no-WebGL show renders of the same scene. Art direction and storyboard: `tools/notblank/ART_DIRECTION.md`. |
| Behind the Canvas | A red page about the designer: Blan peeks out from behind a canvas (poke it). Text is in `index.html`, section `blan`; styles in `css/about.css` |
| Where I’ve Been | A sideways slider of work experience cards (drag, swipe, arrows or the slide bar); tap a card to flip it. Edit `experience` in `js/content.js` |
| Story Time! | A book of Instagram Stories: one book per brand, one 9:16 page per story, with a page counter and a big preview. The five books are samples: edit `BLAN.worlds.mags.collections` in `js/content.js` |
| Web Chapters | Pinned scroll, one website per chapter, with the colour sweeping across between chapters and a browser preview that locks the page. The four chapters are the real sites cuthief.xyz, pigogo.xyz, slownobi.xyz and yomomo.xyz: edit `BLAN.chapters.projects` in `js/content.js` (`mode: 'live'` embeds the site, `'shot'` scrolls a tall screenshot; `bg`, `accent`, `ink`, `deco` set each chapter's look). `node tools/shot-sites.mjs` retakes the pictures in `assets/chapters/` |
| Price list | Pick a service and package, or read the full table; both fill an order slip you can mail or copy |
| Contact us | A travel-style widget: you to the studio with both local times; pick or swap a channel, then slide the plane (or tap it) to send |
| Footer | Dark and compact: every section marked along a design ruler that follows the pointer, and a round button in the corner where Blan pops out pointing up to take you back to the top |

Extras: type `blan` anywhere, or tap the corner guide five times.

## Adding projects

Add an entry to a world in `js/content.js`. Posters accept any number, and Story Time! takes any number of collections and stories.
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
social metadata, preloads, CSS backgrounds/cursors and JavaScript image sources
use that host, except the nine loading-screen visuals in `assets/loader/`:
`lockers.webp`, `cabinet.webp`, `runner.png`, `pencil.webp`, `tube.webp`,
`cap.webp`, `plane.webp`, `pad.webp` and `bolt.webp`. These nine assets are
loaded locally by the screen, preloads and progress tracker. The other 29 images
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
