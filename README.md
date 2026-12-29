# Chingari (चिंगारी)

A browser driving game. You drive a Hindustan Ambassador through a busy
1980s–90s Bombay street. Everything is procedural: the car body, the
buildings and their painted facades, shop signs, cinema hoardings, road
surface, sky, haze, lighting, traffic and people are all generated in code.
There are no model files and no image files.

Status: early playable build. See "Roadmap" below.

## Play

Open `index.html` through any static web server (ES modules don't load from
`file://`), e.g.

```
npx serve .        # or: python3 -m http.server
```

| Key | Action |
| --- | --- |
| Arrows / WASD | Drive |
| Space | Handbrake |
| C | Camera: chase / driver's seat / bonnet |
| T | Jump the clock forward 2 hours |
| P | Pause or resume the day cycle |
| H | Horn |
| N | Monsoon: rain comes in (or clears) over a few seconds |
| M | Mute |
| R | Reset the car onto the road |

Touch screens get on-screen buttons.

URL options, handy for testing: `?hour=21` sets the clock, `?rain=1` starts in the monsoon, `?cam=1` starts in the driver's seat, `?auto=1` skips the
start card and lets the car drive itself, `?z=600` starts 600 m down the street
(traffic and people stay near the start).

Shop boards are a mix of hand-painted boards, Irani café fascias and, more often
in the Lamington Road and Fort districts, backlit perspex and neon signs that
light up after dark. Each chunk keeps a second "night" sign atlas for that.

The monsoon (N) brings ~9,000 GPU-animated rain streaks that slant with the
wind and your speed, a low grey sky, thicker air, the hiss of rain, black
umbrellas over most of the crowd, darker wet plaster, and a wet road: the scene
is rendered a second time at half size from a mirror camera under the tarmac,
and the road blends that reflection in, strongest in the smooth patches of its
roughness map (the puddles) and at grazing angles, with a slight ripple. The wipers sweep while it rains, and from the driver's seat
(C) drops gather on the windscreen until a wiper stroke clears them.

Every fifth chunk is a junction: a cross street opens on both sides, walled by
buildings whose side walls carry windows, closed by a building at its far end,
with worn zebra crossings and a traffic policeman on a painted drum under a
striped umbrella in the middle of the road. You can turn into a cross street
and drive down it until the building at its end stops you.

## How it's built

Plain ES modules, no build step. three.js 0.187 loads from jsDelivr via an
import map in `index.html`.

| File | What it makes |
| --- | --- |
| `src/main.js` | Renderer, input, game loop, HUD |
| `src/ambassador.js` | The car: a parametric lower body (superellipse sections swept along a length profile, wheel arches carved by lifting the sill), a parametric cabin with tumblehome, window glass/chrome patches sampled from the cabin surface, grille, lamps, bumpers, wheels, and a paint-detail texture (seams, sill grime, chips) |
| `src/sky.js` | Time of day: sky dome shader (gradient, sun, haze, clouds, stars), sun/ambient light keyframes, fog, and an environment map captured from the sky so reflections match the hour |
| `src/street.js` | The endless street, in 48 m chunks generated from a seed. Each chunk paints a facade atlas per side (a canvas that is the street elevation), a sign atlas, and merges geometry into a few draw calls. Chunks build a little per frame so driving never stalls |
| `src/textures.js` | Asphalt, footpath, kerb and plaster textures painted in code |
| `src/signs.js` | Hand-painted shop signs (Devanagari, Gujarati, English) and invented-film cinema hoardings |
| `src/geo.js` | Small geometry builder (quads, boxes, cylinders, rods with vertex colours) |
| `src/drive.js` | Player car physics (bicycle model, gearbox, soft suspension roll/pitch, collisions) and the cameras |
| `src/vehicles.js` | Traffic prototypes: Ambassadors, kaali-peeli taxis, double-decker bus, goods truck, scooters, cycles, handcart. Flattened to one mesh per material |
| `src/traffic.js` | Lane-following traffic on the left, car-following gaps, lane changes, honks, recycling |
| `src/people.js` | Instanced, animated pedestrians that walk, stand and cross the road |
| `src/audio.js` | Synthesised sound: engine following the gearbox, horn, spatial traffic honks, street ambience, bicycle bells |
| `carview.html`, `src/carview.js` | Turntable view of the car alone (`?view=34|side|front|rear`, `?taxi=1`) for checking the model |
| `docs/REFERENCES.md` | Real-world references used for the car and the street |

### Extending

- New building style: add an entry to `STYLES` in `street.js` and a branch in `paintBuilding`.
- New vehicle: build a `THREE.Group` in `vehicles.js`, `flatten()` it, add it to `PROTOS` and to `Traffic.pickType`.
- New time-of-day mood: edit the keyframes `K` in `sky.js`.
- All randomness is seeded (`util.rng`), so a seed gives the same street every time.

## Design stream

A separate design stream owns `docs/design/` and `src/design/`: research on
Bombay's hand-painted signage tradition and the generators for boards,
hoardings, palettes and lettering. The street imports them from there.

## Current state and plan (Dec 29, 2026)

The full record of the vision, his feedback and decisions is in
[docs/VISION.md](docs/VISION.md).

Working now: everything above, playable at the private claude.ai page.

In progress:
- **Bloom and colour grade** (`src/post.js`): half-resolution bloom on the HDR
  frame, ACES, then a time-of-day and weather-aware grade (warm faded film by
  day, teal shadows under sodium at night, flatter in rain). Off by default
  while it's being debugged (it renders black in the test browser); try it with
  `?post=1` or the G key.

Next, the big one: **a real map of Bombay.** Replace the endless street with
real road geometry and real building footprints with heights from
OpenStreetMap (building height / levels; Overture Maps buildings to fill gaps),
preprocessed into compact tiles in the repo and streamed in around the car.
Buildings are extruded at their real size and dressed with the procedural
facades, balconies, signs and grime. Districts take their look from the design
stream's palettes; landmarks (VT, Flora Fountain, Marine Drive, Crawford
Market, cinemas) get procedural treatments; a minimap and period street names.
Map data © OpenStreetMap contributors (ODbL) and Overture Maps Foundation, to be
credited in game and here.

## Roadmap

- Integrate the design stream's sign, hoarding and palette generators
- Night lighting polish, monsoon rain
- Distinct vehicle shapes (Premier Padmini taxi, Bajaj autos, Matador vans)
- Cross streets that lead somewhere (today they are dead ends), bus stops, a traffic signal phase for the policeman
