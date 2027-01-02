# ZAAM De Werf — Appartement B72 · 3D As-Built Interieurstudio

First-person, browser-based 3D model of apartment B72 (Blok B1, 4e verdieping, Zaandam), built from the
BOT BOUW as-built drawings (26-06-2025) and the koperskeuze dossier. Use it to try wall colours,
kitchen variants, furniture, closets and wet-room finishes before move-in.

## Run

```bash
npm install          # installs three@0.188.0 (already included in the zip)
npm run serve        # = python3 -m http.server 4173
# open http://localhost:4173
```

Any static server works (e.g. `npx http-server -p 4173`). Opening `index.html` via `file://` does **not**
work because ES modules need HTTP.

## Controls

| Key / action | Function |
|---|---|
| `W A S D` / arrows | Walk (capsule collision against all walls, doors, furniture) |
| Drag or double-click canvas | Look around (double-click = pointer lock) |
| `E` / click | Open/close door, closet or drawer under the crosshair |
| `C` | Crouch (sitting / child eye height) |
| `O` | Toggle dollhouse (top-down cutaway) view |
| `M` | Measuring tape (click two points) |
| `R` | Pick a wall zone to paint |
| `Tab` | Open/close the Interieurstudio drawer |
| `1`–`8` | Teleport: Hal, Keuken, Woonkamer, Balkon, Slaapkamer, Badkamer, Toilet, Techniek |

## Studio drawer

- **Architect (Sanzo Wada)** — Automated interior-architect engine using all **159 colours & 348 combinations** from Sanzo Wada's *A Dictionary of Color Combinations* (`A_dictionary_of_colors`), OKLab `Architectuur Kalkmat` wall softening vs. `Puur Sanzo Wada`, 6 curated B72 styles, `60–30–10` role permutation, seed-colour anchor search, and a live 4-metric architectural audit.
- **Wanden** — 9 curated paint colours + custom HEX, kalkmat vs zijdemat, paintable per wall or ceiling zone (including wet-room ceilings) or all at once, plus brush mode `[R]`.
- **Keuken** — Bruynzeel Kristalgrijs + Composiet Raven; slim 30 cm wine-cooler & 4-barstool mock-up vs original Bruynzeel peninsula; backsplash style & LED dimmer.
- **Meubels & Bed** — Exact **B Bright `Bed Craft`** (`140 × 200 cm` default, `149 × 208 × 97 cm` outer, `48 cm` rail height, wild oak melamine & matte-black U-sled legs) + **`2× Nachtkast Craft 2 laden`** (`40 × 48 × 43 cm`), Craft closet finish option, plissé / wave window dressing with fabric colours, Techniekruimte laundry wall unit, sofa, TV, and 10 cm / 15° furniture nudge pad.
- **Bad & Toilet** — Design Heldergrijs full-height 30×60 wall & 45×45 floor tiling, Square 120 Nebraska Eiken vanity, shower screen options, and optional what-if sandbox.
- **Licht** — time of day (Zaandam sun path, SSE balcony 158° / WSW kitchen 248°), solar screens, interior lights, render quality.
- **Concept A/B/C & Deel Link** — save/restore full design states (including nudged furniture & camera pose), generate self-contained compressed shareable URLs (`?c=` single concept or `?bundle=` A/B/C comparison bar for friends), `.JSON` backup/import, **Foto (.PNG)**, and **3D Export (.GLB)**.

## Structure

```
src/bim/b72_asbuilt_schema.js       single source of truth: rooms, doors, windows, kitchen, Bed Craft, electrical (metres)
src/data/sanzo_wada_dictionary.js   all 159 Sanzo Wada swatches (Collections 1-6) & 348 combinations
src/styling/architect_stylist.js    OKLab/LRV colour science, B72 harmony scorer, 60-30-10 applicator & live audit
src/state/concept_share.js          canonical Concept v2 schema, default-delta deflate-raw + Base64url URL codec
src/materials/pbr_library.js        procedural PBR materials (Bodiax visgraat, Craft wild oak, Heldergrijs tiles…)
src/builders/*.js                   shell & doors, Bruynzeel kitchen, wet rooms, furniture/Bed Craft & closets
src/engine/lighting_postfx.js       sun + window portals, room lights, PMREM, EffectComposer pipeline
src/controls/fps_and_dollhouse.js   first-person + dollhouse controls, teleports, measuring
src/ui/studio_hud.js                Dutch HUD, tabs, Architect UI, Share dialog, minimap, exporters
tests/*.test.mjs                    `npm test` — BIM areas/clearances, Bed Craft spec, URL sharing & Wada architect tests
```

Coordinates: origin = NW interior corner of the woonkamer, +X = East, +Z = South, Y up, 1 unit = 1 m.
On software-GL machines the app auto-drops to "balanced" quality; on a real GPU it runs "ultra".
