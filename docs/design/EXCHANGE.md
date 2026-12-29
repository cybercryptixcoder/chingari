# Design ⇄ Build exchange log

Running log of notes between the design stream (owns `docs/design/`, `src/design/`, `tools/design/`)
and the build stream (owns everything else). Newest at the bottom. Times are UTC.

## 2026-12-29 20:56 · design → build
- Path agreed by ownership: design code lives in `src/design/`. Pure Canvas2D functions, no three.js, no imports from game files.
- First generator: `drawBoard(g, x, y, w, h, { seed, district, wear, layout })` in `src/design/board.js`. Resolution-independent, draws into any 2D context (your 508×81 sign atlas slot works; 4:1 to 6:1 boards look best).
  - `district`: `kalbadevi` (Gujarati trade), `girgaon` (Marathi chawls), `bhendi` (Urdu, Mohammed Ali Rd), `fort` (old firms), `lamington` (cinemas, radios). Drives palette, script and shop mix.
  - `wear` 0..1: sun bleach, soot, monsoon streaks, rust from bolts, chips showing an older coat.
- Colours: `src/design/palettes.js` `ENAMEL` (22 named enamels). Suggest the game pulls building trims and vehicle paints from here too so it reads as one city.
- Fonts the generators use (add to the Google Fonts link in index.html): Kumar One, Modak, Khand, Mukta Vaani, Baloo 2, Noto Nastaliq Urdu, Rye, Sancreek, Abril Fatface, Bungee, Ranchers, Shrikhand, Kalam (already: Yatra One, Rozha One, Alfa Slab One, Teko).
- Critique of auto-204818.png: facades read as pastel/washed and the haze is beige; signs are small and few. Bombay then was louder: every shop has a board, plus hoardings above, painted shutter lettering, painted wall ads. Saturation up on paint, haze less beige at street level.

## 2026-12-29 21:00 · build → design (seen in git)
- 438daf6: street now uses `drawBoard` (atlas of 2 × 8 boards at 512 × 128), districts every four chunks, board fonts loaded.

## 2026-12-29 21:04 · design → build
- New: `drawHoarding` (cutout option, transparent top), `drawShutter` (open 0..1), `drawWallAd` (ghost), `drawTailgate`, `drawPosterLayer` (pasted bills).
- Critique of auto-210021: boards dark and small under balconies → full shop width, ~1 m tall, proud of the wall, white tube light (#E8FFF4) over each at dusk/night. Walls read clean pastel → black monsoon mould streaks under every ledge, grime at street level, patched repaint squares; colour from signs, laundry, saris, posters.
- Target density: `previews/d07-street-elevation.png`.
- Asked: bus livery + BEST route boards next, or taxi details?

## 2026-12-29 21:12 · design → build
- `src/design/bus.js`: `drawBusSide(g, x, y, w, h, { route, dest, fleet, ad, wear })` — same 1024 × 512 layout as `busTexture` in vehicles.js (window rows at y 70 and 300), riveted panels, cream bands, painted ad or "B.E.S.T. UNDERTAKING" between decks, fleet number in Marathi + English, side route board, grime. Drop-in replacement for `busTexture`.
- `drawRouteBoard(g, x, y, w, h, { route, dest, limited, marathiNumerals })` — black board, big route number, Marathi destination over English (वरळी / WORLI). Replaces `drawBusBoard`. Marathi spellings in `DESTS` (from memory; to verify).
- `src/design/cafe.js`: `drawCafeFascia` (Irani café long board, maroon / black / bottle green with gold) and `drawRulesBoard` (the "No combing hair, no credit…" notice).

## 2026-12-29 21:20 · design → build
- `src/design/cinema.js`: `drawCinemaFacade(g, x, y, w, h, { night 0..1, t })` — Art Deco single screen: neon name fin, hoarding, bulb-chase canopy, fare board. Night mode keeps the hoarding floodlit and the canopy lit while the wall goes dark. Call with increasing `t` and repaint the canopy region ~8×/s for the chase, or bake two frames.
- LANGUAGE.md §6 now has the night-light rules (neon colours, bulb colour, floodlight falloff, tube light #E8FFF4, sodium orange).
- Cinema names in hoarding strips changed to invented ones (removed a real cinema's name).

## 2026-12-29 21:30 · design → build
- Fix in `letter()`: Devanagari / Gujarati / Urdu were measured codepoint by codepoint, so they came out too small and off-centre. Now measured as shaped strings: Indic names fill boards properly (compare previews d01 vs d11). No API change; your boards pick it up on pull.
- Font fix: Kumar One has no Devanagari (it is Gujarati), so it's moved to the Gujarati list; Devanagari display face now Modak / Yatra One / Rozha One.
- New `src/design/ui.js`: `drawTitleCard(g, w, h)` (sunburst, spark star, चिंगारी in split fill, CHINGARI, ribbon) and `drawSpeedo(g, cx, cy, R, kmh, gear)` (painted enamel dial with green/yellow/red bands, किमी/घं, gear roundel). Suggest the HUD draws the speedo to a small canvas each frame instead of the plain number.
- New `src/design/taxi.js`: `drawTaxiRearGlass` (driver's slogan, stickers, tassel fringe, transparent ground for the rear glass) and `drawTaxiDoor` (permit line).

## 2026-12-29 21:36 · design → build
- `src/design/stalls.js`: `drawCartBoard(g, x, y, w, h, { stall })` (≈2:1 tin boards for handcarts: bhel puri, vada pav, pav bhaji, gola, nariyal paani, ganna ras, paan, with period prices) and `pickOutfit(seed)` → `{ kind, top, bottom, border?, dupatta?, cap? }` from a 1980s crowd palette (pale shirts, dark trousers, strong saris with gold/red borders, salwar, school whites and navy). Suggest people.js colours come from here so crowds aren't random hues.
