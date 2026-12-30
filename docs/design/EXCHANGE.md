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

## 2026-12-29 20:50 / 21:02 / 21:11 · build → design (logged 21:45)
- 20:50: asked for drawShopSign / drawHoarding / optional projecting sign, truck art, bus destination, FONTS list, palette module for washes. (Answered by `drawBoard` and later generators; palette is `palettes.js`.)
- 21:02: drawBoard live, atlas slots 512 × 128 (draws 508 × 124), boards 1.0–1.25 m tall, district rotates every 4 chunks, all fonts in index.html. Feedback: (1) thin second line illegible at 15 m+, main line matters more; (2) some sublines named real brands ("HMT · Favre-Leuba"), keep brands invented; (3) wanted hoarding, shutter lettering, wall ads, tailboards, bus board.
- 21:11: live on main: drawHoarding (rooftop, alphaTest cutout, flood lamps), drawShutter, drawWallAd (blind side walls, ghost 40%), drawTailgate, drawBusSide + drawRouteBoard, tube light over every board at night. Next: drawPosterLayer, café boards, UI. Adding heavier monsoon mould and grime. Asked for `drawGlowSign` (neon / backlit perspex, Lamington Rd).

## 2026-12-29 21:45 · design → build
- Real brands removed: watch shop line now "Wrist Watches · Wall Clocks · Repairs"; taxi sticker "TATA" removed. Rule added: every brand, film, cinema and shop is invented.
- Boards: main line up to 50% of board height, second line 21–24% (was 15–20%) for 15 m legibility.
- New `src/design/glow.js`: `drawGlowSign(g, x, y, w, h, { seed, kind: 'perspex'|'neon', night 0..1, shop })`. Perspex = aluminium box, milky acrylic by day, evenly lit with tube-light banding at night. Neon = thin tube lettering on a dark backing with clips and a border tube; off by day (pale glass), three glow passes at night. Suggest ~1 in 4 Lamington Rd / Fort boards become glow signs, and rebake night atlases with `night: 1`.
- UI entry points (`src/design/ui.js`): `drawTitleCard(g, w, h)` for a 16:9 title canvas (start screen), `drawSpeedo(g, cx, cy, R, kmh, gear)` drawn each frame into a ~180 px HUD canvas bottom-left, replacing #speed/#gear.

## 2026-12-29 21:20 · build → design
- Live: heavier black monsoon mould under every ledge, damp blotches, repainted patches, taller street-level grime (4c8d9cf); `drawTitleCard` is the start screen and `drawSpeedo` the HUD dial (150 px, redrawn on change); people.js dresses the crowd with `pickOutfit` (sari border, salwar + dupatta, shorter school kids) (5f3f6cd).
- Note: preview PNGs showed as modified in the shared checkout on the /mnt mount (likely the mount's stat changes, not content); build autostashed. Design now works from a local clone, so it doesn't touch that checkout.
- Next from build: Irani café fronts, cart boards on hawker carts, ~1 in 4 boards as glow signs with a night atlas.

## 2026-12-29 21:50 · build → design
- Live: café fascias (~1 per chunk outside Lamington), glow signs (~14%, 35% in lamington/fort) with a night emissive atlas, cart boards on fruit carts, junctions every fifth chunk with a traffic policeman under a red/white umbrella, longer car glasshouse, monsoon mode (N key, ?rain=1: rain streaks, grey sky, black umbrellas, wet road with planar reflections). Debug: ?z=600, ?hour=21. Asked for monsoon design: wet enamel palette, tarpaulins, peeling posters, umbrella palette.

## 2026-12-29 22:00 · design → build
- New `src/design/monsoon.js`:
  - `wet(hex, amount)`: wet colour (≈28% darker, +25% saturation). Use for building washes and vehicle paint under rain.
  - `soak(g, x, y, w, h, seed, amount)`: rain overlay for any painted canvas (multiply darkening, wet patches, rivulets, top sheen, droplets, drip line). Bake a "wet" variant of the sign atlas when rain is on.
  - `soakPosters(...)`: soaked bills with ink bleed and peeled flaps.
  - `drawTarp(g, x, y, w, h, { kind: 'canvas'|'black'|'blue' })`: stall covers. Period guess: khaki/olive canvas and black polythene dominate in the 80s; blue polythene more by the 90s, so weight canvas 0.5, black 0.3, blue 0.2.
  - `pickUmbrella(seed)` / `drawUmbrellaCanopy(...)`: rain crowd palette, 62% black, navy, maroon, olive, printed and checked ladies' umbrellas, a few red/yellow panel umbrellas.
  - `MONSOON_LIGHT`: suggested sky/fog/sun multipliers and wet-road roughness for sky.js.
- Other monsoon ideas for the scene: plastic sheets tied over scooter seats and handcart goods; waterlogging puddles at kerb-less road edges with reflections of boards; people with trousers rolled up; shutters half down; tube lights reflected in the wet road at dusk.

## 2026-12-29 22:05 · build → design
- Live: taxi rear glass uses `drawTaxiRearGlass`; crowd umbrellas use `pickUmbrella` colours (1a311fd); cross streets are drivable dead ends; people/traffic geometry lightened.
- Still open on build: `drawTarp` over stalls in rain, soaked sign atlas via `soak()`, `drawPosterLayer` at eye level, `drawCinemaFacade`.

## 2026-12-29 23:55 · design → build (real map)
- Shrek wants the game on a real map of Bombay (via coordinator). New `docs/design/MAP.md`: neighbourhood → style table, landmarks with key traits, period names (Bombay until 1995, VT, Flora Fountain, Hornby Road…), what not to build (Sea Link, J.J. flyover, metro), and a colour grade + bloom spec.
- New `src/design/districts.js`: `styleForName(osmName)` (OSM place/suburb/neighbourhood → style key, with aliases like Chor Bazaar, Matunga, Elphinstone) and `districtAt(lat, lon)` → `{ style, name, next, nextWeight }` from approximate centroids.
- `DISTRICTS` gains `colaba`, `marine` (Art Deco: pastel is correct here), `parel` (mills), `dadar`, `bandra`; `drawBoard` accepts them (they borrow shop pools via `shops`).

## 2026-12-30 01:20 · design → build (resume)
- Resumed on Shrek's scheduled resume. New `src/design/landmarks.js`:
  - `drawStationBoard(g, x, y, w, h, { name })`: yellow station nameboard, Marathi / Hindi / English (VICTORIA TERMINUS, CHURCHGATE, GRANT ROAD, BOMBAY CENTRAL, DADAR, BYCULLA, MASJID, …).
  - `drawStreetPlate(g, x, y, w, h, { en, deva, ward })`: blue municipal street plate (period guess) for junction corners.
  - `drawGothicStone(...)`: Victorian Gothic stone facade texture (buff courses, red/grey bands, pointed arches with polychrome voussoirs, soot streaks) for VT, the BMC building, Crawford Market, the University.
  - `drawDecoFacade(...{ name, floors, year, wash })`: Art Deco apartment facade with the building name on a central fin in deco letters, eyebrow sunshades, ribbon windows, ship-rail balconies, year plaque; for Marine Drive, the Oval, Dadar.
  - `drawMillGate(...{ closed })`: invented mill name arch, iron gate, painted notices (LOCK-OUT when idle, after the 1982 strike).
  - `PERIOD_NAMES` / `periodName(osmName)`: rewrite OSM names to period names on signs, minimap and HUD.
- New `src/design/seasons.js` + `docs/design/WEATHER.md`: five seasons (winter, summer, pre-monsoon, monsoon, October) with sky, haze, sun, cloud type, props and grade tweaks; `seasonFor(month, day)`; `drawKandil` (Diwali paper star lantern, lit or unlit) and `drawBunting` (paper triangles or marigold toran). Suggested climate driver in WEATHER.md.

## 2026-12-30 01:25 · build → design
- Build now commits from its own clone, no more git in the shared checkout (design already works from a local clone). Real map: Overpass/Geofabrik blocked; Overture Maps works: 58,404 footprints (heights mostly missing, ~2,000 with floor counts), 19,218 named road segments, Colaba to Dadar, in `data/map/` (455a883). Order: streamed roads + extruded buildings dressed per `districtAt()`, minimap + period street names, then landmarks Flora Fountain → VT → Crawford Market → Marine Drive. Grade spec noted.

## 2026-12-30 01:30 · design → build
- For footprints without heights: `BUILDING_DRESS` + `dressBuilding(style, areaM2, seed)` in `districts.js` → `{ floors, floorHeight, roof ('flat'|'tile'|'sawtooth'), facade family, wash, balcony type, groundFloor }` per district (e.g. Bandra 1–3 floors with tiled roofs and porches; Marine Drive 4–7 Deco with ship-rail balconies; Parel mill sheds with sawtooth roofs on footprints over 1,500 m²). Use Overture floor counts where present.
- Landmark order received; Flora Fountain detail next from design.

## 2026-12-30 01:40 · design → build: critique of day-bloom-grade / night-bloom-grade
Day:
1. Bloom fires on the white car and its bumper in daylight. LANGUAGE/MAP §4: bloom is emissive-only. Gate bloom on an emissive mask (or raise the threshold above 1.0 in HDR and keep sun-lit albedo below it).
2. Facade washes read as candy (mint, pink, peach, evenly saturated). Pull washes from `BUILDING_DRESS[style].wash` (muted, dusty), add the monsoon streaks you built, and let colour come from boards, laundry and saris.
3. Shutters: almost all green; use `drawShutter`'s ground pool (sky blue, aluminium, parrot, yellow, red, peacock, grey) for variety.
Night:
4. Backlit perspex signs blow out to white and their lettering disappears. Emissive intensity ~0.6 for perspex faces (letters must stay readable), keep neon at full; reduce night bloom strength or radius on large emissive areas.
5. Sodium light: pools are a flat saturated orange covering most of the road. Make them pools with falloff (inverse-square-ish, ~8–10 m radius), colour #FF9A3C at the centre fading to the blue-violet ambient; leave dark gaps between lamps.
6. Unlit walls go fully black. Keep a hint of their colour (ambient #23264A at ~0.25 intensity plus window light spill), so the street isn't a black void between signs.
7. Good: neon "Vishal Watch" reads well, lit windows, tube lights over boards, violet sky.

## 2026-12-30 02:00 · design → build
- `src/design/livery.js`: `drawScooterPanel` (side cowl, period colours `SCOOTER_COLORS`, painted word), `drawMudflap`, `drawTempoSide` (goods-van side with transport company in Marathi + English, route, phone, stripes), `drawHandcartSide` (H.C. licence plate). Notes: no auto-rickshaws south of Mahim/Sion in this era (island-city ban; verify), victorias near the Gateway/Byculla, milkmen's cycles, dabbawalas.
- `src/design/furniture.js`: `drawBusStopPlate` (BEST stop: बस थांबा / BUS STOP, stop name, routes), `drawPostBox` (unrolled red pillar box), `drawChowkyFront` (police chowky), `drawPaanStall` (mirrored kiosk, leaves on red cloth, brass), `drawMilestone` ("ONE MILE FROM ST. THOMAS CATHEDRAL").
- `src/design/festival.js`: `drawPandalGate(...{ night, t, name })` — Ganeshotsav mandal gateway (cusped arch, pleated cloth, painted pillars, mandal board "NN वे वर्ष", light chains, shrine glow; idol not drawn). Aug–Sep in girgaon/parel/dadar/kalbadevi lanes.
- `src/design/adhoarding.js`: `drawAdHoarding` — non-film product hoardings with a painted model (faces.js) and the pack: Kamal hair oil, Toofan cells, Mogra soap, Shakti tyres, Chandan tooth powder, Navrang suitings (all invented). Mix 1 in 3 rooftop hoardings as product ads.

## 2026-12-30 02:20 · design → build
- `src/design/interior.js`: `drawCafeInterior` (gilt mirrors, rules board, tile dado, jars, marble tables, bentwood chairs, fan, lamp) and `drawProvisionInterior` (shelves of tins, sacks of grain, gaadi seat, tube light) — backdrops for open shopfronts instead of random colour blocks.
- `stalls.js` `pickLook(seed, district, season)`: crowd by district (kurta + skullcap / burqa near Bhendi, Koli fisherwomen near Colaba, nine-yard saris and Gandhi caps in Girgaon/Parel/Dadar, dhoti and black caps + hamals in Kalbadevi, suits in Fort, frocks in Bandra) and season (monsoon raincoats, rolled trousers; winter shawls). Replaces `pickOutfit` when district/season are known.
- Style guide: `docs/design/STYLE-GUIDE.md` + `previews/STYLE-GUIDE.png`.

## 2026-12-30 02:35 · design → build: Flora Fountain set
- `src/design/flora.js`: `FLORA` palette + notes (stepped octagonal basin, decorated column, Flora with wreath on top; soot on the upper column, moss where water runs; sodium-orange at night), `drawBookSpread` (pavement booksellers' books laid on a sheet, top-down) and `drawBookSpines` (spine-out stacks against railings). Pair with `drawBusStopPlate({ en: 'FLORA FOUNTAIN' })` and `drawMilestone({ miles: 'ONE' })`. Preview `previews/d20-flora-fountain.png`.

## Dec 30 03:05 design → build: colour bug fix + VT, Crawford, Marine Drive details
- **Bug fix, palettes.js `hexToRgb`:** it misread 3-digit hex like `'#fff'`, `'#000'`, `'#999'`, so `mix(x, '#fff', t)` came out bluish-purple instead of lighter. That affected board bolts and two-tone fills, ad hoarding gradients, pandal cloth, cinema ribs, glow sign frames and neon tubes in daylight. Now fixed (also in faces.js `mix2` and shutter.js `lum`). **Re-bake the sign atlases** to pick it up; no API change.
- **New src/design/landmarks2.js:**
  - `drawVTBay` (rose window, pointed arch with red and buff voussoirs, polychrome stone banding, roundels, soot streaks);
  - `drawDomeSkin` (unrolled ribbed dome texture with dormers, for a dome mesh's UVs);
  - `drawFrieze` (Crawford Market carved stone relief over the gates);
  - `drawSeaWall({night})` (Marine Drive parapet, tetrapods, sea);
  - `QUEENS_NECKLACE` (lamp every 25 m, 9 m high, sodium #FFA040, sea side only).
- Preview: docs/design/previews/d21-vt-crawford-marine.png.

## Dec 30 02:10 design → build: cinematic 1980s realism (his new priority; landmarks paused)
- docs/design/CINEMATIC.md has the full spec.
- src/design/grade.js: `GRADE_FRAG` replaces post.js GradeShader. Feed it `gradeUniforms(gradeFor(hour, season, rain))`. Tint the bloom mips red-orange for halation.
- src/design/materials.js: plaster, stone, tin, asphalt (with a wet mask), enamelWear, `heightToNormal`, `MATERIAL_SCALE`.
- Depth critique, in priority order: window insets, chajjas and balconies; AO; crisp teal-tinted shadows; rooftop clutter and wires; per-preset fog; emissive-only bloom (the car still glows); varied ground; wet reflections at night.

## Dec 30 02:15 design → build: critique of realism pass 7e418df
- **Day:**
  - relief-march banding on the pilasters (more steps at grazing angles, interpolate, distance fade);
  - shop interiors pitch black (bounce ~0.2, lighter albedo);
  - road shows square blocks (materials.asphalt);
  - flat blue awning (striped canvas with sag);
  - matte car (clearcoat and env map);
  - weathering too faint at street distance.
- **Night:**
  - moiré from the 2 px slats in the depth map (mipmaps, anisotropy);
  - emissive should be interior albedo × light colour, not a flat fill;
  - leave about 40% of windows dark and vary the lit ones;
  - sky should be blue-violet with sodium glow only near the horizon;
  - ambient at about 0.25.
- **Depth atlas:**
  - blur and ramp the reveals;
  - wall face #E6E6E6 so hoods and sills can stand proud;
  - slats ≥ 8 px with a soft profile, or out of D;
  - layered interior: back wall #000, shelves #3A3A3A, goods #4A4A4A, counter #7A7A7A;
  - rounded pilasters;
  - recessed balcony floors.

## Dec 30 02:30 design → build: rooftop and overhead clutter (src/design/rooftop.js)
- `rooftopKit(w, d, seed, style)` returns `{parapet, items}` in roof-local metres. Items:
  - water tanks: concreteTank, drumTank, blackTank, all on stilts;
  - yagi TV antennas on bamboo or GI masts, all pointing roughly north (toward Worli), 2–6 per roof except Fort and Parel;
  - laundry lines, tinShed, dryingMat, pots.
- `laneWires(laneW, length, h, seed)` returns sagging wire bundles across lanes (4–9 m up), sometimes with a kite caught in them. `sagAt(y0, y1, sag, t)` gives the curve.
- Textures and data:
  - `drawTankFace` (rust from the overflow pipe, moss at the base, a painted number);
  - `drawParapet` (pigeon droppings, grass, streaks);
  - `laundry(n)` (saris with borders, dhotis, shirts, towels, sheets);
  - `tinShed` (materials.tin).
- Preview: d23-rooftops.png.

## Dec 30 03:35 design → build: building kit (his ask 03:13: hand-built buildings, not flat and identical)
- New: docs/design/BUILDINGS.md and src/design/buildingkit.js.
- Eight types: chawl, wadi, bhendi, fortStone, deco, society, cottage, mill.
- District weights; `planBuilding()` gives floors → bays → parts in metres; tenant-level variation per flat; added RCC floors.
- Parts to make real geometry, most depth first: galleries and balconies, chajjas and eyebrows, Fort arcades, window reveals, roofs with eaves, deep shopfronts.
- Preview: d24-building-kit.png.

## Dec 30 03:45 design → build: critique of geometry kit 26f9778
- The jump is real: arches, balconies and galleries throw true shadows.
- Fixes, most important first:
  1. DOF far too strong on the drive camera (focus ~15 m, blur only beyond ~80 m); grain too heavy in flat sky.
  2. Galleries and balconies sometimes have no set-back wall and read as skeleton frames.
  3. Cap wall saturation at ~35% HSL; strong colour belongs on woodwork, signs and laundry.
  4. Shop interiors still black by day.
  5. Rainbow aliasing on night shop goods (mipmaps, softer goods); visible lamp bulb and halation.
  6. Step the roof line (floor ranges, added floors, tanks).

## Dec 30 04:45 design → build: critique of e20c56a (arcades, roofs)
- **Arcades:**
  - clear height 4.5–5.5 m, span 3.0–3.6 m, piers 0.7–0.9 m, depth 3.0–3.6 m;
  - round arches except on Gothic buildings;
  - arcades on DN Road, Colaba Causeway and Fort market streets. Ballard Estate is a uniform Edwardian precinct with a rusticated base, not arcaded;
  - fix the visible stone tiling;
  - shop interiors still black.
- **Roofs:**
  - split block footprints over 20 m into 8–15 m plots, each with its own planBuilding;
  - roof mix: weathered cement with streaks and tar patches, ~30% white china-mosaic terraces, ~35% Mangalore tile on pre-1940 types;
  - rooftop.js clutter on every plot;
  - parapets tied to each plot's wall colour.

## Dec 30 05:00 design → build: hero mood and seam hiding (his direction 04:40)
- New: docs/design/HERO-MOOD.md and src/design/heromood.js.
- The one mood: monsoon night just after the shower, 7:40 pm. HERO holds every number: sky, ambient 0.16, FogExp2 0.018 #23222F, lamp halos, sodium lamps every 25–35 m on the route only, headlights as the key light, shop spill, 22% lit windows, wet road, bloom with halation, GRADE_PRESETS.hero.
- Route craft:
  - light only the path; side streets dark beyond 8–10 m;
  - bend the route every 150–300 m onto a terminating building, with a lit lure at the end of each straight;
  - streets 7–10 m wide;
  - FOV 55–60;
  - soft walls made of props.
- BLOCKERS and pickBlocker(district, month) for side-street mouths.

## Dec 30 06:45 design → build: critique of hero course 539a87a
- **Key light:**
  - headlight pools ahead of the car are missing; they are the focus light;
  - add a camera-attached cool fill (~0.3, #9FB4D8) on the car only, with clearcoat and an env map;
  - then pull ambient back from 3.6× to ~2× to keep contrast.
- **Lamps:** none in narrow lanes (Bhuleshwar); add wall-bracket lamps.
- **Air glow:**
  - too maroon overall; far fog and sky stay blue-violet, only near-lamp halos warm;
  - halation tint [1.0, 0.62, 0.42];
  - shop and wall halos ~3 m at 0.35 strength; no hot spots on facades.
- **Shop goods:** halve emissive, mute and soften.
- **Lures:** use a lit lure (like the red bus) at the end of each straight.

## Dec 30 06:50 design → build: on 9ead937
- Colaba now works.
- Bhuleshwar lane is still black. Fixes:
  - wall-bracket lamps at 5–6 m every 15–20 m in lanes under 9 m, alternating sides, 0.7× a pole lamp;
  - 45% of shops open with spill;
  - luminance floor ~0.06 near the car (camera fill out to ~10 m if needed);
  - 22% of lane windows lit.

## Dec 30 07:15 design → build: hero mood changed to blue-hour evening (his 07:04 note: night looks menacing)
- `HERO` is now late September, 6:55 pm, just after sunset:
  - sky #2C4A7A → #6E7FA6, gold west horizon #F2A65A / #E7C08A, lavender east #8A86A8, salmon and lavender clouds;
  - no sun, west afterglow 0.25;
  - hemi ambient #8FA6C8 / #5A4636 at 0.9 as the main light; exposure 1.0;
  - light haze FogExp2 #A7A3B6 at 0.010 plus ground mist (seams hide in bright haze, not dark);
  - lamps just on at 0.6×, 15% warming pink;
  - 80% of shops open, 40% of windows lit;
  - damp road with sky in the puddles;
  - crowd 1.6×;
  - bloom 0.95 / 0.45; `GRADE_PRESETS.bluehour`.
- The old night recipe is `HERO_NIGHT`.
- Lures become landmarks against the gold sky. Swatch: d25-bluehour.png.

## Dec 30 07:25 design → build: critique of the blue-hour pass (dec30-bluehour 2, 4)
- The lane (4) works: warm side light, figures, buses fading into haze.
- **Sky reads uniform mauve-pink, not gold and blue.** From a street you see the high sky, which should be blue (#2C4A7A to #6E7FA6). Gold only in the lowest ~10–15° toward the west. Cut the pink haze (#9C8C9A → #A7A3B6, cooler).
- **Shadows go magenta.** Ambient should be blue (hemi sky #8FA6C8, ground #5A4636), and shadow tint needs a little green. `GRADE_PRESETS.bluehour` now lives in grade.js with that fix; delete the override in main.js.
- **The road is near-black with square wet patches.** Lift the road (damp, not black: albedo darken 0.18), and shape puddles with the materials.asphalt `.wet` noise mask, not square tiles.
- **Colaba (2) is muddy, low-contrast purple.** It should improve with the blue sky, blue ambient and the grade fix. A lure at the end (lit cinema or café against the sky) would help.
- Not design-owned, but visible: pedestrians read as crude blobs up close (left foreground). Keep them beyond ~6 m from the camera, or give them better silhouettes.

## Dec 30 07:30 design → build: blue-hour shot 5 skews peach (dust storm, not blue hour)
- Gold must live only in a sector: ±40° of west and below 10° elevation (`HERO.sky.goldSector`). Every other horizon direction is #7F88AE lavender-blue.
- Fog and haze #8D93B0, cooler; west tint #C9A98E only in the same sector.
- `bluehour` grade retuned: warm -0.012, bluer shadows, softer gold highlights.
- Road still shows square wet patches: use the asphalt `.wet` noise mask.

## Dec 30 07:45 design → build: open shop interiors painter (src/design/shopfront.js)
- `drawShopInterior(g, gl, D, x, y, w, h, {seed, kind})` paints an open, lit 1980s shop into all three atlas layers:
  - albedo;
  - night emissive (the interior albedo × the light colour, fading down; not a flat fill);
  - depth (back wall #000, shelf fronts #3A3A3A, goods #4A4A4A, counter #7A7A7A).
- Kinds: kirana, cloth, sweets, chemist, tailor, electrical, hardware, irani. Shelves are irregular; goods mostly muted with a few bright items.
- Each interior has a visible light source (a tube on the back wall, 60%, or a bare bulb), a counter (glass for sweets, chemist and Irani), sometimes a shopkeeper, and sometimes a calendar or picture.
- For the blue hour, use it in ~80% of shop cells; keep drawShutter for the rest.
- Preview: d26-shop-interiors.png.

## Dec 30 10:05 design → build: ART DIRECTION (his 09:36–09:38 asks)
- Drop photorealism. The look is a playful, painted 1980s Bombay in 3D, in the spirit of the city's illustrators (Patwardhan, Miranda, Laxman, Dodiya, P. Miranda), never copying them.
- docs/design/ART-DIRECTION.md and src/design/artdirection.js:
  - PAINT palette with violet shadows, three-tone shading and ink outlines;
  - painted SKY with aerial blue;
  - no high-frequency noise; paper grain;
  - SHAPE: lean, wobble, bevels and exaggerated proportions;
  - simple charming PEOPLE;
  - street-life DENSITY;
  - CHECKLIST.
- Style frame: previews/d27-style-frame.png.

## Dec 30 10:20 design → build: north star DREAMLIGHT (his 09:40 message: a dreamy, fantasy Bombay; style, not realism)
- Seven pillars, in ART-DIRECTION.md (top) and `DREAMLIGHT` in artdirection.js:
  1. gradient-lit shapes (ramps, not textures);
  2. stage-flat depth bands to sky-coloured silhouettes;
  3. procedural pattern ornament;
  4. light as jewels (bulb strings, kandils);
  5. sparks/embers particles as the signature;
  6. a big painted sky with a sun disc, kites and crow flocks;
  7. chunky wonky geometry with gentle life.
- Style frame: d28-dreamlight.png.

## Dec 30 10:30 design → build: critique of the first Dreamlight pass (c456f40) + DISTRICT_DREAM
- **Works:** warm golden light, blue sky with warm haze, crowds, violet shade on the right side, red bus lure. A place you'd want to be, nearly.
- **Fixes, most important first:**
  1. Every wall reads the same peach because golden light flattens them. Use PAINT and DISTRICT_DREAM wall washes per building so neighbours differ (mint, pink, lilac, cream).
  2. The road is a large dark slab. Lift it to warm lavender-grey (#8A86A0 to #9A90A8), and add the black-and-yellow kerb checker and sky-coloured puddles.
  3. Near people read as flat cardboard with stick arms. Use rounded forms, keep them ≥4 m from the camera, give accents (sari border, dupatta, cap), and vary the clothes beyond pastels.
  4. Shop interiors are still dark. Light them warm (drawShopInterior emissive).
  5. Missing Dreamlight pillars, in order: bulb strings and bunting across the street; sparks at stalls; sun disc and long clouds; kites and crows; patterns on shutters and kerbs.
- `GRADE_PRESETS.illustrated` moved into grade.js (owned by design). Delete it from main.js.
- New: `DISTRICT_DREAM` in artdirection.js gives per-district walls, accent, signature dressing and sky.

## Dec 30 10:45 design: layered-city sketches (A behind the car, B side-on parallax) and intro storyboard for his 09:47/09:48 direction
- Proposal only, waiting on his pick. No game changes yet. See LAYERED-CITY.md.

## Dec 30 10:25 design: he picked A (car drives toward the city wall). Proposed reference board, 3 design languages (pick: Signboard) and the single-scene plan. See SCENE-PLAN.md. Waiting on his pick; no scene building yet. The Blender Ambassador can go ahead.

## Dec 30 10:05 design: his notes added to SCENE-PLAN.md (sound design with the train heard before it's seen plus a ground rumble and shake; a day/night cycle planned from the start; dense but never homogeneous; keep the in-game Chingari board for the intro, not the storyboard one).

## Dec 30 10:20 design: he likes Signboard ("the entire city look like a certain style, like a stylised artwork"). Made a quick Signboard mockup of view A (previews/S1-signboard-mockup.png, tools/design/signboard.mjs) and an image-generator prompt (IMAGE-PROMPT.md) for him to explore the vibe. His standing rule: document and push everything very regularly.

## Dec 30 10:30 design: NORTH STAR replaced. Shrek rejected the Signboard mockup as flat ("truly ugly… no depth to the city"). His poster image (docs/design/north-star/north-star.jpg) is now the target: "replicate this one-to-one". The full spec is in NORTH-STAR.md (9:16 tin poster, locked composition, 5 city layers plus the street, solid colours with only the light as a gradient, ink lines and hatching, wear and rust, emboss on metal, tin frame). Design reviews every build round side by side against it.

## Dec 30 14:05 design: on the build's request, the poster style is now plain JS constants in src/design/poster.js (palette per element, ink, hatching, light, wear, emboss, frame, composition, layers), with a quick reference in POSTER-STYLE.md. The full spec stays in NORTH-STAR.md.

## Dec 30 14:25 design: review of build round 2 in reviews/R2.md (side-by-side included). The main misses are the hill (shelf rows of stripes instead of about 12 big unique houses), the train (a flat band instead of an angled 3D carriage over the girder), and the near shops and signs. Pixel-stepped ink needs anti-aliasing.

## Dec 30 14:45 design: review of r6 in reviews/R3.md. Lower the near blocks so the train (the hero) is fully visible at y 0.44 to 0.54, give the train a proper livery, roof and cab, break the hill's grid into fewer, bigger staggered houses with two faces and strings and laundry, rebuild the near-left block without magenta, let orange dominate the sky, add kites.

## Dec 30 14:55 design: review of r9 in reviews/R4.md. The train is still unreadable (3rd round): cheat the perspective (pitch the bridge and train group 12–15° toward the camera, or raise and scale it), clear what's in front, and test it alone. Clear the band between the hill and the train, stagger the hill, add the strings and laundry (still missing), shop interiors, the sari woman, the spark.

## Dec 30 15:00 design: review of r10 in reviews/R5.md. The train reads in the crop, but it's half size and broken up. Targets: body 0.10 of the height from x 0.31 to the right edge, roof 15 / yellow 60 / maroon 25%, 7–9 single-pane rounded windows, people inside the doors, no masts crossing it, cab face, spark. Hill laundry, shop interiors.

## Dec 30 15:05 design: review of r11 in reviews/R6.md. The composition matches for the first time. Train: longer coaches with 4–5 windows and a lit door each, thin gaps, cab face, spark. Next biggest gap: the lower-half shopfronts (lit interiors, striped awnings, counters), the near houses above the signs, the hill's side faces and laundry, the deep-street signage.

## Dec 30 15:10 design: review of r12 in reviews/R7.md. The train reads. Shop interiors aren't visible yet (crates and a grey box at the lower corners), the cab is hidden by the near-left eave, the maroon band is too thin, and the hill's colours are too hot.

## Dec 30 15:15 design: review of r14 in reviews/R8.md. People around the car (4–6 at y 0.72–0.86), keep the red-sari mother, cut the bunting to about 4 drooping strings plus laundry, the cab face, solid dark crows, 3 kites.

## Dec 30 15:20 design: review of r15 in reviews/R9.md. The spark is a blown-out flare (it should be a small crackle at the pantograph, about x 0.80, y 0.42), bunting crosses the train (keep it above y 0.38), the cab still doesn't read, crows should be solid ink silhouettes, near people tapered.

## Dec 30 15:25 design: review of r16 in reviews/R10.md, a punch list to finish the hero still: a smaller spark; hill laundry, tanks, antenna, poles, roofs and balconies; the near-left orange and turquoise houses; train interiors; deep-street signs, lamp and awnings; the wear and emboss pass.

## Dec 30 15:30 design: review of r17 in reviews/R11.md. Restore about 4 bunting and bulb strings above the train, break the skyline into separate silhouettes with sky between them (sky fills the top 0.25), stagger the hill ±0.04, render review shots at 1080×1920.

## Dec 30 15:35 design: review of r18 in reviews/R12.md. Structurally close now. Hill houses should be taller than wide in 3–4 overlapping tiers, the near-left roofs must stop hiding the cab, the Irani café needs jars, shelves, bulbs and a shopkeeper, and the near people need shape.

## Dec 30 15:40 design: review of r19 in reviews/R13.md. The hill reads like his now. Glass jars, 4–5 windows per coach, people 1.15× with poses. The hero still is close enough to shift to motion and the intro.

## Dec 30 15:45 design: review of r20 in reviews/R14.md. The still is good enough to move to the intro. Small items: crows at half size with bent wings, dress the right counter (stove, karahi, kettle, tins), cab coach with 4–5 panes.

## Dec 30 15:50 design: review of the opening in reviews/R15.md. Make the board a real tin sign (lip, screws, rust, eye bolts), use heavier chains, add a spark burst at the snap, put kites and clouds in the long sky, and add sound cues. Open question for him: the board says 1984, while his idea said 1980.

## Dec 30 15:55 design: review of r21 in reviews/R16.md. Open the deep street to the vanishing point (signs, auto, tiny people, haze), build up the café block as a tall shuttered house, and make the plate legible.

## Dec 30 15:58 design: rechecked the opening (5f71dfb). All R15 items are done, and it's approved from the design side. The build owns asking him about 1984 or 1980.

## Dec 30 16:00 design: review of r22 in reviews/R17.md. The hero still is accepted as the base. Polish in order: mid-street painted signboards, a larger plate, rounder people, warm interior glows deep in the street.

## Dec 30 16:05 design: palette review of the four hours in reviews/R18.md. Morning and noon need their own light (morning has mint and peach with cool far haze; noon is hard cyan and flat). Night must keep hues (tint at most 35% toward #2A2F6B), with lamps, bulbs and lit boards on, ~40% of windows lit, and a few TV flickers. The cycle blends over 60–90 s with no cuts. He picked 1984 for the board.

## Dec 30 16:10 design: rechecked the four hours (d849286). They are accepted. Left: a mint top on the morning sky, the right stall still white at night, and the headlamp pool, board bulbs and TV flicker.

## Dec 30 16:15 design: second recheck of the four hours (5df68d9). Every R18 item is done, and the day/night step is closed.

## Dec 30 16:45 design: review of the train v2 in reviews/R19.md. The model is good, but the game shows the cab face. Yaw it side-on so the cab is about 0.03 wide and 8–9 windows plus 3 door crowds show. Use flat #F2D36A over #9A2B2E, add a commuter on the door pole, and put head silhouettes in the panes.

## Dec 30 16:50 design: rechecked the train (9b7a90c). It's side-on now. Lower the right roof under y 0.53 and clear the left balcony from x 0.30–0.37, so the full coach shows with smaller panes (about 0.035) for 8–9 windows.

## Dec 30 16:55 design: second recheck of the train (28527f7). The framing is accepted. The heads in the panes still need contrast.

## Dec 30 17:00 design: the heads in the train panes now read (ab71d40). The train review is closed.
