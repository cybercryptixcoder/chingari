# Building kit: real, hand-built building types for 1980s Bombay

Shrek's ask (Dec 30 2026, 03:13 UTC): "manually construct assets like buildings because they're way too flat, way too repetitive, monotonous, identical, and ugly."

Code: `src/design/buildingkit.js`.
- `pickType(district, areaM2, seed)` picks a type.
- `planBuilding(type, frontageM, seed)` returns a plan in metres: floors, then bays, then parts, plus colours, roof and sign spots.
- `drawElevation()` draws a plan as a flat facade, for checking and as a facade texture.

Preview: `previews/d24-building-kit.png`, seven district streets drawn from the kit.

## The rule that kills monotony

A building is designed once by its builder, then changed for decades by each tenant. So the **type** sets the bones: proportions, rhythm and ornament. Every **flat** (one bay on one floor) then varies on top of it:
- its own shutter paint (45% repainted);
- an enclosed balcony in tin, glass or grille;
- a missing louvre;
- plants, laundry, a board tied to the rail or a bird cage.

About 30% of old chawls, timber houses and bazaar tenements carry **a later RCC floor on top** in a different wash.

Never repeat one facade texture down a street. Build each building from its plan, with its own seed.

## Types

| Type | Where | Floors | Floor height | Bay | Ground floor | Upper floors | Roof |
|---|---|---|---|---|---|---|---|
| chawl (bar) | Girgaon, Parel, Lalbaug, Dadar | G+2..4 | 3.2–3.5 m | 3.0–3.6 m (one room) | shops or rooms | common gallery 1.2–1.6 m deep along the street; a door and a window per room behind it; timber or cast-iron railing | Mangalore tile slope or flat parapet |
| wadi (timber balcony) | Girgaon, Kalbadevi | G+2..3 | 3.3–3.6 m | 2.4–3.0 m | shops | carved timber balconies 0.9–1.2 m on brackets, louvred shutters | tile slope, 0.9 m eaves |
| bhendi (bazaar tenement) | Bhendi Bazaar, Mohammed Ali Road | G+3..5 | 3.2–3.5 m | 2.6–3.2 m | shops | tall arched openings, timber or cast-iron balconies, green louvres; cornice | flat parapet or tile |
| fortStone | Fort, Colaba | G+2..4 | 4.2–4.8 m | 3.6–4.4 m | arcade 3–3.6 m deep over the footpath (pointed or round arches) | Gothic or round-arched windows with hoods, buff dressings on grey basalt | flat parapet or tile |
| deco | Marine Drive, Oval, Dadar Parsi Colony, Matunga, Colaba | G+2..4 | 3.0–3.2 m | 3.4–4.2 m | flats or shops | long eyebrow chajjas 0.5–0.8 m, steel windows, sunburst or wave grilles, rounded corner balconies, a vertical fin with the name | stepped (ziggurat) parapet |
| society (RCC co-op) | Dadar, Matunga, Bandra, suburbs | G+3..6 | 2.9–3.0 m | 3.0–3.8 m | stilts, flats or shops | box chajja 0.45–0.6 m over every window, MS grilles (crisscross, bars, curly, sunburst), balconies being enclosed | flat with parapet and water tank |
| cottage | Bandra (Ranwar, Chimbai) | G+0..1 | 3.2–3.5 m | 2.6–3.2 m | porch on timber posts, steps in the middle | windows with fanlights, white trim, pastel walls | tile slope, 0.9 m eaves |
| mill | Parel, Lalbaug (footprints ≥ 1,500 m²) | 1–2 | 5.5–7 m | 4.5–5.5 m | arched iron-grid windows | brick | sawtooth roof, 25–40 m chimney |

District weights live in `DISTRICT_TYPES`. Two examples: Girgaon is mostly chawl and wadi, and Marine Drive is almost all deco.

## Parts to model as real geometry (not paint)

Ordered by how much depth each adds at street level:
1. **Galleries and balconies:** an actual slab 1–1.6 m deep, railing in front and the room wall set back in shadow. The single biggest depth cue on old streets.
2. **Chajjas and eyebrows:** a thin slab (0.08–0.12 m thick) projecting 0.45–0.8 m. On deco buildings they run the whole width.
3. **Arcades (Fort):** the ground floor set back 3–3.6 m behind arches, the footpath running under them.
4. **Window reveals:** 0.2–0.3 m inset, with frames, sills and hoods standing proud.
5. **Roofs:** tile slopes with eaves overhanging 0.6–0.9 m, or ziggurat parapets.
6. **Shopfronts:** openings 0.8–2.5 m deep with goods and a counter. Fascia board over each, sometimes a projecting sign or an awning.

Railings and grilles can be alpha-cut planes. Kinds:
- timber balusters;
- carved timber;
- cast iron;
- MS crisscross, curly, bars or sunburst (1950s–80s);
- ship rail (deco).

## Colours and wear

- Walls come from each type's palette: limewash creams, pale greens and blues, buff and grey stone, deco pastels.
- Trims are dark greens, browns, blues and maroons. Tenants repaint from `SHUTTER_PAINT`.
- Wear ranges per type: chawls and bazaar tenements 0.6–0.95, deco 0.35–0.65. Wear drives the streak count, the damp band and the paint fading.
- Use `materials.plaster({wash: plan.wall, age: plan.age})` for walls and `materials.stone` for fortStone.

## Sign spots (where the painted boards go)

| Spot | Where |
|---|---|
| fascia | over each shop |
| projecting | first floor, at right angles to the street |
| gallery-rail or balcony-board | tied to the railing |
| arcade-board | inside Fort arcades |
| wall-painted | on blank side walls |
| name-fin | deco buildings |
| society-board | at the gate of RCC society blocks |
| nameplate | cottages |

All boards come from drawBoard and the other sign generators, as before.

## Sources, and what is inferred

- Sahapedia, "Physical and Social Configurations of the Bombay Chawls": G+2/3 is typical; front corridor facing the street and rear service corridor; stair at one end, shared toilets at the other; timber in older chawls, often replaced by steel; RCC after 1947. https://www.sahapedia.org/physical-and-social-configurations-of-the-bombay-chawls
- Wikipedia, "Art Deco in Mumbai": rounded corners, porthole windows, ship-deck railings, projecting eyebrows, stepped ziggurat roof lines, sunburst and wave grilles, reliefs, streamlined lettering; precincts at Oval, Marine Drive, Dadar, Matunga, Colaba and Mohammed Ali Road. https://en.wikipedia.org/wiki/Art_Deco_in_Mumbai
- Inferred from period knowledge, to be checked against photos in the proper research pass Shrek asked for:
  - exact dimensions (floor heights, bay widths, depths);
  - the timber-balcony and bazaar-tenement details;
  - colour palettes;
  - the rate of added floors and tenant changes.
