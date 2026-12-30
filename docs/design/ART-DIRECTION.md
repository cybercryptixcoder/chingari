# Art direction: a playful, painted 1980s Bombay in 3D

Shrek, Dec 30 2026:
- 09:36: "Look at some artist illustrations of Bombay during the 1960s, 70s, 80s, and 90s... use that to build the city."
- 09:37: "right now it genuinely looks ugly... Does it look like an environment you want to be part of?"
- 09:38: "use that playfulness of the illustrations as the style rather than making a copy of it... What we're making is the whole world."

So Chingari stops chasing photorealism. It's a 3D world with the spirit of the city's illustrators and painters:
- warm;
- crowded;
- bold colour;
- charming simplified shapes;
- nothing ruler-straight.

We take lessons, never images.

Code: `src/design/artdirection.js` (PAINT, SKY, LIGHT, DENSITY, PEOPLE, SHAPE, CHECKLIST). Style frame: `previews/d27-style-frame.png`. It's a rough paint in code of where the look should land: the colour, density and framing, not the final finish.


## North star: DREAMLIGHT (Dec 30 09:40)

His words: "this dreamy, fantasy, beautiful version or rendition of Bombay, not a realistic replica... trying to run after realism is kind of a losing game... What we should be chasing is a style... leaning into this proceduralism and using that to create an artistic style of our own and that's what we use to make a lively environment."

The signature style is **Dreamlight**. Each of its seven pillars is something procedural code does beautifully. Data: `DREAMLIGHT` in artdirection.js. Style frame: `previews/d28-dreamlight.png`, a 2D sketch in code of the feel, not the final 3D.

1. **Gradient-lit shapes:** colour comes from smooth ramps by height, facing and distance (vertex colours or a ramp shader), not from textures. Walls darken a little at the street and warm toward the top, where the last light sits.
2. **Stage-flat depth:** the street reads as layered cut-outs. Near is saturated; mid (30–90 m) shifts 35% toward the sky; far is sky-coloured silhouettes: domes, towers, tanks.
3. **Pattern as ornament:** crisp shader motifs on shutters, rails, buses, saris and kerbs: truck-art lotus borders, block-print bootis, jali grids, rangoli dots, black-and-yellow kerbs, sunburst grilles. Patterns stay sharp at every distance and cost little.
4. **Light as jewels:** strings of coloured bulbs across the street, kandil lanterns, tube lights and neon, each a glowing point with a soft halo, some twinkling.
5. **Sparks (the name of the game):** warm embers and motes drift up from tea stalls, corn roasters and incense on curl noise, additive, catching the light. The signature particle.
6. **A big painted sky:** an oversized soft sun on the western horizon, gradient bands, long flat clouds with lit undersides, crow flocks (boids) and 3–8 kites with tails.
7. **Soft, chunky, slightly wonky geometry with gentle life:**
   - laundry flutters, bunting sways, signs swing a little;
   - lamps flicker;
   - people bob as they walk;
   - crows sit on the wires.

Everything else in this doc (palette, violet shadows, shape exaggeration, people, density, checklist) serves Dreamlight.

## What the artists teach (reference, not copying)

| Artist | What to take |
|---|---|
| Sudhir Patwardhan (painter, Bombay and Thane, 1970s onward) | The city as a living character: mill workers, chawl interiors seen from the train, Irani cafés, BEST buses. Buildings' hard edges against soft human bodies. People are the leitmotif, always present at every depth. [Open](https://openthemagazine.com/art-culture/the-bombay-chronicler/), [Homegrown](https://homegrown.co.in/homegrown-creators/resistance-without-romance-the-legacy-of-sudhir-patwardhans-postmodern-cityscapes) |
| Mario Miranda (cartoonist and illustrator; Bombay offices, cafés, streets) | "Frenetic lines", crowds packed with characters each doing something, warm humour; Café Mondegar's walls. The frame is never empty and every figure has a small story. [Saffronart](https://blog.saffronart.com/2015/02/17/the-world-through-the-eyes-of-mario-miranda/amp/), [Wikipedia](https://en.wikipedia.org/wiki/Mario_Miranda), "Sidewalks of Bombay" (pen and ink) |
| R. K. Laxman (Times of India, "The Common Man") | The silent everyman in the crowd; streets of potholes, buses and politicians drawn with economy. Read the scene from a few confident strokes, not detail. [Wikipedia](https://en.wikipedia.org/wiki/The_Common_Man), [Sahapedia](https://www.sahapedia.org/rk-laxman-silent-incidental-presence-common-man) |
| Atul Dodiya (painter, Bombay, late 1980s onward) | The city as a labyrinth. Later work on roller shutters and signboards: the shop shutter as a canvas, which we already use. [Japan Times](https://www.japantimes.co.jp/culture/2001/07/25/arts/labyrinth-of-bombay) |
| Prashant Miranda (contemporary sketchbook artist, old Bandra) | Bungalows with their own character, narrow lanes, the seaside, old-world feel. [Homegrown](https://homegrown.co.in/amp/story/homegrown-voices/the-charm-of-old-bandra-home-as-recorded-via-prashant-mirandas-sketches) |

What they share, and what we build:
1. People at every depth and height.
2. Clutter as character.
3. Warm light.
4. Colour that's alive.
5. Lines with a human wobble.
6. A sense of humour in small moments.

## The rules

**1. Colour (PAINT)**
- Walls are limewash pastels with real colour, saturation 30–45%: cream-yellow, pink, mint, powder blue, ochre, lilac, pale green.
- Trims are bold: teal, vermilion, indigo, brown, mustard.
- Signs at full strength.
- No mud: the frame must have at least three colours that aren't brown or grey.

**2. Light**
- Three-tone painted shading: lit, half (0.78) and shadow, with soft terminators (0.12).
- **Shadows are violet-blue (#4B4E86 multiplied ~50%), never grey or black.**
- A warm rim (#FFD7A0) on edges facing the west sky.
- Lamps, shop light and windows are warm accents. Bloom only on emissives.

**3. Sky (SKY)**
- Painted blue hour in bands: #2E4B8F, #5F7FC0, #9FB2D8, then gold #F2B880 at the western horizon.
- Clouds as long flat strata with salmon-lit undersides.
- Distance melts into sky blue (#9FB2D8, from 25 m to fully at 160 m), never into grey.

**4. Surfaces**
- Flat painted colour with 2–3 large soft tone variations and soft-edged stains.
- **No high-frequency noise.** Noise is what made it muddy.
- Paper grain at 3%, and no film grain on top of it.
- Ink outline #2A1E16, 1.6 px near to 0.6 px far, on silhouettes and big creases only.

**5. Shape (SHAPE)** is where the playfulness lives in 3D:
- Everything bevelled.
- Verticals lean ±1.2°; floors offset a few cm; windows jitter. Nothing repeats perfectly.
- Exaggerated proportions:
  - buildings ×1.12 taller and ×0.92 narrower;
  - balconies ×1.25, chajjas ×1.3, cornices ×1.3, windows ×1.15, chunky shutters;
  - signs ×1.3, some crooked;
  - wires sag ×1.6;
  - a slightly chubbier Ambassador.
- Upper floors overhang the lower ones.
- Every roofline is broken by something: a tank, an antenna, a shed, a plant, a kite.

**6. People (PEOPLE)**
- Simple and charming: about 6 heads tall with heads ×1.25.
- Rounded tapered torsos, capsule limbs, mitten hands, no facial detail beyond a nose bump.
- Flat colours with one accent each: a sari border, a dupatta, a cap or a bag.
- 12 archetypes (office-goer with tiffin bag, hawker with basket on head, cyclist with milk cans, schoolkids, policeman, paanwala and more).
- A bouncy walk; pairs face each other; someone always mid-gesture.
- Never closer than 4 m to the camera.

**7. Density (DENSITY)**, per 10 m of street:
- 4–7 people, about half in pairs or threes;
- one vendor and a stall;
- signs at three heights;
- 2–4 hanging things (laundry, plants, cages, bunting);
- wires on every span;
- traffic: taxis, cyclists, scooters, a bus now and then, a handcart, rarely a cow.

## The checklist (every frame)

1. Is this a place you'd want to be? If not, add warmth, people and colour before detail.
2. Three colours that aren't brown or grey?
3. Something lit and inviting within 30 m?
4. People at more than one height?
5. Distance melting into sky colour?
6. Something overhead framing the road?
