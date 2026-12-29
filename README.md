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

- **Wanden** — 9 curated paint colours + custom HEX, kalkmat vs zijdemat, per wall zone or all at once.
- **Keuken** — Bruynzeel Kristalgrijs + Composiet Raven; wine-cooler mock-up vs original Bruynzeel peninsula; backsplash style.
- **Meubels & Kast** — closet height/doors, bed width, sofa style, TV size.
- **Bad & Toilet** — Design Heldergrijs tile presets, tap finishes, shower screen options (screen is chosen post-handover).
- **Licht** — time of day (Zaandam sun path, SSE balcony 158°), solar screens, interior lights, render quality.
- **Concept A/B/C** — save/restore full design states (localStorage). **Foto (.PNG)** and **3D Export (.GLB)**.

## Structure

```
src/bim/b72_asbuilt_schema.js     single source of truth: rooms, doors, windows, kitchen, electrical (metres)
src/materials/pbr_library.js      procedural PBR materials (Bodiax visgraat, Heldergrijs tiles, Nebraska Eiken…)
src/builders/*.js                 shell & doors, Bruynzeel kitchen, wet rooms, furniture & closets
src/engine/lighting_postfx.js     sun + window portals, room lights, PMREM, EffectComposer pipeline
src/controls/fps_and_dollhouse.js first-person + dollhouse controls, teleports, measuring
src/ui/studio_hud.js              Dutch HUD, tabs, minimap, concepts, exporters
tests/b72_asbuilt.test.mjs        `npm test` — room areas vs BOT BOUW, kitchen widths, signed orders, capsule collision
```

Coordinates: origin = NW interior corner of the woonkamer, +X = East, +Z = South, Y up, 1 unit = 1 m.
On software-GL machines the app auto-drops to "balanced" quality; on a real GPU it runs "ultra".
