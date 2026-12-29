# Chingari: vision, direction and decisions

A running record of what Shreyas has asked for and decided, so any session (or
person) picking this up starts from the same place. All dates are Dec 29, 2026.

## The vision (his words)

- An original game called **Chingari**. "Let's get a car, and let's have it drive
  on a busy, bustling city street." The car is a **Hindustan Ambassador**; the
  street is **1980s–1990s Bombay**.
- "Everything in this should be procedural: all the shapes, textures, colors,
  reflections, lighting, fog, movement. Everything should be procedural and
  dynamic and carry a degree of realism to it, rather than being a bunch of
  blocks."
- "We will start basic and then go crazy from there."

## His feedback on early builds

- The car "looks like shit"; the road was "too nice".
- "Pavements are not a concept in India, at least not back then": stalls, goods
  and people spill onto the road edge.
- Use real reference images of the actual car and of 80s–90s Bombay: "It was a
  lot more colorful." (References used are listed in `docs/REFERENCES.md`;
  photos are references only, never put in the game.)
- He wants to be able to play it as it goes, at one link that keeps updating.

## Design direction

- A separate **design stream** builds a design language for the whole project
  and exchanges notes with the build stream constantly (`docs/design/`,
  `docs/design/EXCHANGE.md`, `docs/design/LANGUAGE.md`).
- Focus: the hand-painted era of signs, boards, hoardings, film posters and truck
  art (roughly the 60s to the 90s), loud bright colours made to grab attention;
  the later shift to Western minimalism; today's revival of the hand-painted
  look. Aim for a crazy amount of detail.
- Every brand, film, cinema and shop in the game is invented.

## Rendering decisions

Of ten techniques considered (procedural modelling, procedural textures,
emissive materials, baked lighting, exponential fog, planar reflection, GPU
instancing, bloom, motion blur, colour grade), he chose to add **bloom and a
colour grade** ("Just bloom and grade"). Baked lighting, motion blur and wider
instancing are not chosen for now. Bloom and grade are in `src/post.js`
(work in progress, opt in with `?post=1`).

## A real map of Bombay (next big step)

- The endless curving street is "very, very monotonous". He wants to "navigate a
  real map" of Bombay, rendering only the part around the car, so there is
  variety and "places to be".
- He asked whether we could use a real 3D map, like the map-app view where
  buildings stand up, and dress it with our textures and layers. Plan:
  - Real road geometry and real **building footprints with heights** from
    OpenStreetMap (height / building:levels), with **Overture Maps** buildings to
    fill gaps; preprocessed into compact tiles committed here and streamed in
    around the car.
  - Buildings extruded at real size, then dressed procedurally: facades,
    balconies, signs, grime, district character from the design palettes.
  - Landmarks done procedurally (VT station, Flora Fountain, Marine Drive,
    Crawford Market, cinemas), a minimap, and period names (Bombay, VT).
  - **Not** Google Photorealistic 3D Tiles: paid key, terms don't allow
    re-texturing, and it shows today's city.
  - Credit: © OpenStreetMap contributors (ODbL), Overture Maps Foundation.

## Working rules

- The game stays playable at the same private claude.ai link, updated as it
  improves.
- Everything is documented, committed and pushed to this repo.
- Commits go out as CyberCryptixCoder with his own email and no Claude
  attribution.
- No public repo or public deploy and no spending without his yes.
- He stopped the 3-minute progress screenshots; he checks in and asks for one.

## Open ideas and next steps

- Bloom + grade: finish debugging (renders black in the headless test browser).
- Real map, as above.
- Side streets that join other roads (today they are dead ends), bus stops,
  signal phases for the traffic policeman.
- Monsoon: plastic sheets / tarpaulins over stalls (design `drawTarp`), a soaked
  sign atlas (`soak`), peeling posters, scooter seats under plastic.
- Design items not yet wired in: `drawPosterLayer` (eye-level posters),
  `drawCinemaFacade` (Art Deco single-screen cinema with neon), `drawRulesBoard`
  (Irani café rules), `drawTaxiDoor`, `wet()` palette for paint in rain.
- Car: rear and boot still not exact to the real Ambassador.
- Performance on real hardware is untested; the rain reflection renders the
  scene twice.
