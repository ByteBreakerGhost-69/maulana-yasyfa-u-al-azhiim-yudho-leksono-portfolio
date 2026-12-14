# Pixel Town Portfolio

A walkable pixel-art seaside town that is also the portfolio of **Maulana Yasyfa'u Al Azhiim Yudho Leksono**, creative developer & AI solutions builder. Walk the promenade with Byte the helper bot and step inside six buildings: Maulana's Cottage (profile), Skill Observatory, Project Workshop, Milestone Lighthouse (awards), Learning Library (journey) and Signal Post Office (contact). Every sprite and scene is drawn with code, so there are no image assets to maintain.

Controls: tap a building, swipe, the ◀ ▶ buttons or ← → keys to walk; Enter or the ENTER button to go inside; the dock at the bottom jumps straight to any building. Each interior has its own link (`#profile`, `#skills`, `#projects`, `#awards`, `#journey`, `#contact`; the old `#house`, `#tower`… links still work).

Languages: Indonesian, English, Mandarin (switch in the top bar). Sound is **off by default**.

## The 3D island

The town is a voxel island in 3D. The seven places stand in a ring, and the camera orbits from one to the next like a diorama while Maulana walks the ring road with Byte. Pixel art is kept by rendering the scene at low resolution and scaling it up by whole pixels, using the palettes from the 2D town, dithering the shading, the fog and the day/night change with a 4x4 Bayer matrix, and drawing 1-pixel outlines from the depth buffer. The renderer is a small WebGL2 engine with no libraries and no external requests. Hovering a building outlines it; the mouse tilts the camera slightly.

Browsers without WebGL2 get the original painted 2D town automatically. Add `?2d` to the address to force it.

## Two worlds

- **Morning** and **Night** are two separately painted worlds with their own palettes. Switching plays a sunset (or sunrise): the town dissolves through an ordered pixel dither, the sun sets as the moon rises, and windows light up one by one. Night adds lamp light pools, a lighthouse beam, neon, fireflies, a moon path on the sea and shooting stars.
- The first visit follows the visitor's clock (18:00–06:00 is night). The choice is then remembered.
- Switch with the top-bar button, by tapping the sun or moon in the town, or with `time night` / `time day` in the terminal.
- Small secrets: tap the cat, the sea, Byte or the walker; the library clock shows your real time.

## Run it

The site loads its content from JSON files, so open it through a web server, not by double-clicking `index.html`:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to GitHub Pages

1. Put the contents of this folder at the root of a repository (or in `/docs`).
2. Settings → Pages → deploy from the branch and folder you chose.
3. The empty `.nojekyll` file is already included.

## Where to edit content

| What | File |
|---|---|
| Name, bio, motto, education, achievements, timeline, social links | `data/profile.json` |
| The 14 project rooms (text in 3 languages, status, technologies, link) | `data/projects.json` |
| Skill tree and inventory | `data/skills.json` |
| Every UI label and terminal message | `data/i18n.json` |

Each translatable value looks like `{ "en": "...", "id": "...", "zh": "..." }`.

### Project status

`statusType` in `projects.json` must be one of `published`, `documented`, `developing`, `experimental`, `early`, `earlier`. Keep the `note` field for accuracy notes (for example, planned features that are not built yet). Please keep following `PORTFOLIO_CONTENT_GUIDELINES.md`: no invented metrics, audits, deployments, users, or skill percentages.

### Skill labels

Each skill has a `level`: `used`, `learning` or `exploring`. These were set from the project evidence in the data pack (a skill that appears in a project's technologies is `used`). **Please review them** and change any that do not match how you see yourself. `projects` lists the project ids shown in the skill's detail window.

### Add another language

1. Add the code to `LANGS` in `js/app.js` and a button in `index.html`.
2. Add the new key next to `en`, `id`, `zh` in every JSON file.

## Files

```
index.html             page shell: HUD, stage, dock, room and detail dialogs
css/style.css          all styling, with morning and night UI palettes
js/app.js              content, language, routing, rooms, dialogs, events, loop
js/world3d/world3d.js  3D town: camera orbit, walking, sky, sea, outline pass, picking
js/world3d/town.js     the island and the seven buildings, modelled voxel by voxel
js/world3d/voxel.js    voxel grids, day/night materials, mesher with ambient occlusion
js/world3d/gl.js       matrices and shader helpers
js/world/world.js      2D fallback: camera, walking, day/night dissolve, animated details
js/world/layers.js     far sea, hillside and promenade layers (painted once per world)
js/world/buildings.js  the seven places along the street
js/world/actors.js     walker, Byte, cat, clouds, stars, birds, fireflies, smoke
js/world/interior.js   the painted interior at the top of each room
js/world/palette.js    morning and night palettes, sky ramps
js/world/gfx.js        pixel primitives, 3x5 sign font, dither masks
js/pixel.js            16x16 icon sprites
js/audio.js            chiptune music and sound effects
js/terminal.js         the contact terminal
js/easter.js           hidden easter egg
data/*.json            all content
```

## Accessibility and performance

- Works with keyboard only; dialogs use the native `<dialog>` element (focus trap, Esc to close).
- Respects `prefers-reduced-motion` (no animation loop, instant walking and day/night change, no particles, instant text).
- The world is drawn at low resolution and scaled by whole pixels; it pauses when the tab is hidden and while a full-screen room covers it on phones. Phones get their own layout: one building per screen, a thumb dock and full-screen rooms.
- No external requests: fonts are bundled.

## Credits

Fonts are bundled under the SIL Open Font License: *Press Start 2P* and *Jersey 15* (see `assets/fonts/`).
