# Not So Blank Anymore. — art direction (V2)

Concept: **Digital Craftsmanship — the making of Blancanvas.** One 15-second film, shot like a product film, told on a real laptop.

## What was wrong with V1
- The laptop was two flat slabs with a painted keyboard: no hinge, no bezel, no thickness, nothing that said "aluminium".
- The page floated in front of a screen that was as big as the lid, so it looked pasted on.
- Two systems (a looping preview, a separate story), shapes drifting for no reason, pieces that rose off the screen and sank back.
- (The two supplied recordings were not attached to the request, so the inspection was done on the running section instead.)

## Pre-production decisions

| Topic | Decision |
| --- | --- |
| Laptop | A 14-inch class thin silver laptop, 16:10 display. World units: 1 unit ≈ 18 cm. Base 1.74 × 1.20 × 0.058, lid 0.022 thick, closed height 0.092 (≈ 1.7 cm). |
| References | `art-source/reference/ref-01…04` (closed, opening, three-quarter open, hero), made with mcp-image from one first image so the identity is shared. They fix the proportions: tapered edges, finger notch, black keycaps on a brushed deck, a wide glass trackpad, thin black bezel. They are references only, never animation frames (their geometry differs from frame to frame). |
| Materials | Brushed aluminium (physical material, slight anisotropy), black glass panel under the display, black keycaps, dark hinge cylinder. Reflections come from `env.webp`, a studio panorama made with mcp-image (large overhead softbox, two strips, a warm yellow floor). It slowly rotates during the film, which sweeps a highlight across the lid. |
| Light | Studio environment, one cool key light, a neutral hemisphere fill. Contact shadow + a soft wide shadow on the yellow. |
| Screen | A group parented to the lid, scaled to the exact 16:10 display (1.67 × 1.044), sitting on the black glass panel with a visible bezel. The image is the real homepage, photographed by `tools/shot-home.mjs`. A faint additive streak slides over it as the camera moves (glass), and the lit display throws a soft light on the keys. |
| Opening composition (0 s) | Closed laptop, low three-quarter view from the front left, lots of yellow around it. |
| Frozen composition (5 s) | Open laptop, camera lower and closer, the empty artboard, the word *blancanvas.* just typed, a design-tool selection frame with its size badge, a pointer on its corner. Nothing moves. |
| Hero (15 s) | Three-quarter view, slightly raised, the finished page on the screen, the camera slowing to a stop. |

## Storyboard (one master timeline)

| Time | Scene | What happens |
| --- | --- | --- |
| 0.0–2.0 | The beginning | Closed laptop. At 0.32 s the lid waits, lifts a touch (anticipation), swings open, overshoots to 114° and settles at 111° (follow-through). The camera pushes in and rises. |
| 2.0–5.0 | The first idea | The display wakes from black (2.0–3.0 s). A person types *blancanvas.* with an uneven rhythm (2.85–4.3 s). The selection frame and the pointer arrive (4.5–4.95 s). **Hold at exactly 5.000 s.** |
| 5.0–7.0 | Giving ideas a shape | The pointer takes the word to the top left, where it shrinks into the logo (the full stop falls away). Layout guides grow from the edges, the 12 columns appear, then the wireframe of the real page draws itself: bar, arch, headline boxes, body, button, note, dock. |
| 7.0–10.0 | Adding personality | Each piece of the real page wipes over its wireframe, in a direction that makes sense: the bar from the logo outward, the blue card downward, *Creativity!* and *Hello,* left to right, the arch rising, Blan stepping in from the door, his bubble popping. |
| 10.0–13.0 | Everything clicks | The label, body copy, button, note (it drops in) and dock arrive; guides and columns leave; the full real page dissolves in beneath the pieces (pixel-exact). The camera pulls back. |
| 13.0–15.0 | And here you are | The hero shot. At 13.2 s the ending words come in; at 15.000 s the film stops and the replay button returns. |

Motion rules: Hermite camera path with zero end slopes, ease-in/out on every wipe, staggered starts, every element has a place it came from. No loops, no drifting shapes.

## Performance strategy
- The film is a pure function of the clock (`show(t)`), so pausing is exact and costs nothing: **no frame is drawn while held at 5 s, finished, hidden or off screen** (the rAF loop is not running at all).
- Code split: `js/notblank-engine.mjs` (Three.js, tree-shaken) is imported only when the section is within 90% of a viewport; `js/notblank.js` (5 KB) is the only code on first load.
- Every shader is compiled and every texture uploaded once, up front, so no frame stalls on first use.
- One draw per layer, 78 keys in a single instanced mesh, ≈ 25 draw calls, ≈ 21 k triangles.
- Adaptive quality: pixel ratio steps down, then a 30 fps cap. Pixel ratio is capped at 2 (1.75 on touch devices).
- Assets: `layers.webp`, `home.webp`, `blank.webp`, `env.webp`, three posters, all WebP, all local. Reduced motion and no-WebGL never download the engine; they show posters rendered from the same scene.

## Rebuilding
```
node tools/serve.mjs                    # the site must run
node tools/shot-home.mjs                # re-photograph the homepage pieces
cd tools/notblank && npm install && npm run build
```
The three posters (`poster-0/5/15.webp`) are canvas dumps of the film at 0, 5 and 15 s (`engine.seek(t)`, then `canvas.toDataURL()` at 1.5× pixel ratio).
