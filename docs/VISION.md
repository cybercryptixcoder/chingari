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
instancing are not chosen for now. Bloom and grade are in `src/post.js`, on by default
(G toggles them, `?post=0` starts without). A clamp pass keeps HDR values finite
before the blur; without it the bloom blacked out the frame.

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

## Clouds and real weather (asked Dec 30, 00:02 UTC)

- "Add clouds, real weather, and a real climate that changes like real weather."
- Plan: procedural / volumetric clouds that drift and build; a weather system that
  evolves over time through Bombay's seasons (dry winter haze Nov–Feb, hot humid
  pre-monsoon Mar–May with building clouds, monsoon Jun–Sep with downpours and
  breaks, post-monsoon Oct), with transitions instead of an on/off rain toggle.
  Humidity, wind, cloud cover, light and puddles all follow it.

## Real map: what's built (Dec 30, 01:30 UTC)

- OpenStreetMap's own servers (Overpass, Geofabrik) are blocked from the build
  machine, but **Overture Maps** (which includes OpenStreetMap) works: 58,404
  building footprints and 19,218 road segments for Colaba to Dadar, packed by
  `tools/map/build_tiles.py` into `data/map/` (1 km region files).
- `src/map.js` streams 200 m cells around the car: roads at their real widths,
  buildings extruded on their real footprints and dressed from a painted facade
  atlas (district washes, shopfronts with the design stream's boards, lit windows
  at night), procedural infill where the map has gaps, street lamps, walls you
  collide with. Minimap with the road's period name and the district.
- `src/citytraffic.js` and city mode in `src/people.js`: traffic keeps left on the
  real road graph and picks a road at each junction; people walk the road edges.
- `?mode=street` still opens the old endless street.

Dec 30 01:16 UTC, his words: "get everything going full steam ahead. Make sure
it's all working, and get the ball rolling" (build and design streams both resume
in the same conversation).

## Weather: what's built (Dec 30, 01:45 UTC)

- `src/weather.js`: an in-game calendar (starts on today's date; `?date=7-20` or `?season=monsoon|premonsoon|winter|summer|october` to pick one) moves through the design stream's five seasons (`src/design/seasons.js`). Each day gets a seeded mood inside its season. The calendar moves on a day when the clock passes midnight.
- Winter: thin cirrus, brown-grey haze, morning mist. Summer: fair cumulus, dusty haze. Pre-monsoon: cumulus build through the afternoon into towers; on some days a storm breaks at dusk with gusts. Monsoon: low grey cloud, rain in bursts of about 1 to 3 minutes with lulls between. October: clear, washed air.
- Clouds in the sky shader: domain-warped cumulus lit on the sun side, cirrus streaks, a stratus veil; they drift with a wind that turns slowly.
- Streets stay wet after the rain stops and dry over a few minutes (longer in the monsoon); wet-road reflections follow the wetness, not the rain.
- N cycles auto, rain, dry. Y jumps a month ahead. The HUD shows the date and season under the clock. `?cam=4` looks up at the sky.

## Realism and a cinematic 1980s look (asked Dec 30, 01:43 UTC)

His words: "Okay, we can do landmarks later, but right now, I want to improve the realism of this game. It doesn't look very real right now. I need depth to everything. I need realistic textures and reflections, and just something a lot more pleasurable to view and color graded, please." Then: "Cinematic 1980s".

Plan: real geometric depth on facades (recessed windows, balcony slabs, cornices, awnings), procedural normal and roughness detail on plaster, stone, asphalt and metal, ambient occlusion for contact depth, reflections from the sky environment on car, glass and wet road, atmospheric depth (aerial perspective, height haze), softer shadows, and a filmic 80s grade (warm highlights, teal-leaning shadows, halation round bright lights, grain, vignette, a little chromatic aberration), plus the design stream's grade fixes. Keep a quality toggle so it stays playable. Landmarks continue after this.

Built (Dec 30, 02:05 UTC):
- **Film print grade:** the design stream's `GRADE_FRAG` (`src/design/grade.js`) now runs as the grade, blended by hour, season and rain (warm print, filmic curve, teal shadows, cream highlights, grain at 24 fps, gate weave, edge fringing, vignette). Bloom only fires on lights (sunlit paint stays below its threshold) and its wide mips are tinted red-orange for halation.
- **Facade depth:** a depth map painted alongside the facade atlas; the wall shader marches the view ray into it, so windows, reveals and shop openings sit back in the wall (shops about 0.7 m deep, windows 0.3 m), with relief lighting, darker reveals, and window glass that reflects the sky.
- **Weathering in world space:** damp band at the foot of each wall, rain streaks, blotches, sun bleaching higher up, fine render texture; never repeats with the tiles.
- **Real geometry for shadows:** a cornice at every roof edge, a string course at each floor, a chajja over the shops and, on about half the shopfronts, a cloth or tin awning.
- **Night:** street lamps on every lane now light real sodium pools with dark gaps between them (and glints on wet road); violet night ambient so unlit walls keep their colour; shop and window glow in their own colours instead of white; the flicker of white speckles at night is fixed.
- **Q** toggles quality (low: flat facades, lower resolution). `?q=low` starts low.

## Working rules

- The game stays playable at the same private claude.ai link, updated as it
  improves.
- Everything is documented, committed and pushed to this repo.
- Commits go out as CyberCryptixCoder with his own email and no Claude
  attribution.
- No public repo or public deploy and no spending without his yes.
- He stopped the 3-minute progress screenshots; he checks in and asks for one.
- **Every new request he makes gets written into this file** (his rule, Dec 30).
- Commit and push before anything else when a session may end; screenshots only
  after the push succeeds (his order, Dec 30).
- Dec 30 00:03 UTC: he asked for a clean stopping point and for work to resume
  automatically at 8:10 PM his time (America/New_York) the same day.

## Open ideas and next steps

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

## NORTH STAR: the poster image (decided Dec 30, 10:22 UTC)

His image is docs/design/NORTH-STAR.jpg. His words: "the composition is downright perfect in the image that I sent you. Honestly even the design language is pretty good here. If we can replicate this one-to-one, that would be a successful project... obviously with everything moving around and stuff... It's hardly maybe 4 or 5 layers of city but you can really tell the depth. You can see the reality of it. You can actually see a bustling city. If this train was moving past there, that would be amazing to see... Use this image as your sort of North Star. If you can replicate this exactly, that would be fully accepted."

The Signboard mockup was rejected: "truly, truly, truly, truly ugly... the complete thing looks flat. There is no depth to the city at all. The city is just in the distance and there is depth and perspective to the road... the city itself is just flat and that's not what we want."

**His prompts, verbatim (how he reasoned his way to the image):**

> Okay I love the composition of this but I need you to restyle this to look a lot more almost tacky, kind of like it's been made for a poster. Everything should pop a little bit more.
>
> Right now it's kind of looking a little bit like Ghibli but we're not going for a Ghibli look. We're going for more the look of the posters and the signage that used to be around back in the day in India, when it was a lot more hand-painted and everything. Everything used to pop a lot because in the streets of Mumbai and Bombay it used to be difficult to stand out so they had to be very very bright and colourful.
>
> That's what I'm looking for. The composition is great so maintain a similar composition. Just restyle it to not look like Ghibli but look more very tacky and poppy and kind of bright, bright, not in the sense of lightness of the image. It's more in the sense of the colour of the image.
> I needed to have more solid colours rather than gradients. Again maintain the same composition and you can even maintain a similar level of detail. Rather than things being shaded they should not be shaded. It can be many colours but solid colours not gradients.
>
> The lighting can be a gradient. That's okay because light just goes through. That's fine but the colours of individual elements should not be shaded. They should be solid colours.
>
> Any sort of staining, wearing out, and things that make things look old can be present. It's just that the base colour is a solid colour. On top of that something else is overlaid. That's okay. Think of it as metal signage from the '70s or '80s. It would have solid colours because back then that's how it worked, right? You just picked specific colours for specific parts but the signage itself has rusted over time so it's got rust over it. That's fine. That wearing out and stuff is fine. That's looking great in the image but I need the specific parts to be clearly solid colours. Okay now can you make it on metal? You don't need to show me the outline of the metal and make it look like a reflective surface. I'm just saying, if it was on metal, it would be kind of like embossed. Just make the thing (it's the image itself) look like it's been done on metal.

**What the image holds (the build checklist):**
- **Frame:** portrait. A painted truck-art border (red with a twisted-rope pattern, blue corner squares with yellow stars), on a cream enamel plate with chipped, worn edges.
- **Foreground:** the camera sits low behind a cream Ambassador seen from the rear (yellow plate, lemon-and-chilli charms hanging from the bumper), driving into a crowded street.
- **Street, both sides:** an Irani café and bakery with glass jars, a general store, a soda-water and tea stall, striped awnings, bare hanging bulbs, painted Devanagari and English signboards, a cook at a stove, a fruit hawker with a wooden cart, a woman in a sari with a child, men in kurtas and caps. All shop and brand names in the game are invented.
- **Middle:** a riveted grey steel girder bridge across the frame, with a yellow-and-maroon local train packed with commuters and a spark at the overhead wire. The street continues under the bridge into the distance (more shops, an auto-rickshaw, people).
- **Above:** 4-5 layers of houses climbing the hill, each one different: tiled and corrugated roofs, wooden balconies, laundry lines, bunting, coloured bulb strings, water tanks, TV antennas, electric poles and wires, a few trees.
- **Sky:** a gradient from blue at the top through violet and pink to orange at the horizon, with crows and kites.
- **Style rules:** solid flat base colours on every element, no shading gradients on objects; light may be a gradient; bright, poppy, tacky hand-painted signage colours; wear, rust and stains on top; dark ink outlines; the whole image reads as paint embossed on metal.
- **Depth is the point:** real 3D geometry with parallax as the camera moves, rendered flat-coloured.

**10:25, build the whole set in Blender.** His words: "You would have to essentially build out that entire city region in Blender, fully. Also I love the way that this has handled perspective because the city is going vertical too. The car is able to move forward and you can see the street carrying forward, but not till very far because there's a building there as well. Because the street itself splits, that's such a great way to handle the horizon and handle both the vertical and the street going straight conflicting... That image is kind of your north star." He compared it to *Spider-Man: Into the Spider-Verse*: in Miles Morales's leap of faith (the falling, upside-down shot through the city, with "What's Up Danger" playing), the whole city was built as a complete 3D set first, and only then was the shot filmed in it. "This whole scene would need to be indeed done exactly like that. You would need to build it out fully in Blender so that is crucial. Also make sure you keep documenting everything, all right, including all of the inspiration, everything that I've said, and everything else."

**How the build answers this:**
- The whole city region is one Blender set, built by tools/blender/city_set.py: the street and its shops, the split in the street around the end building, the bridge, the hill with its four to five tiers of houses, wires, bunting and laundry. Every house comes from its own seed, so none repeats.
- Every face is painted one chosen solid colour (stored as a colour per face corner), so the set carries its own palette into the game.
- The same script renders the poster camera in Blender (flat colour, ink outlines) so each round can be checked against his image before it reaches the browser.
- The game loads the set and adds what moves: the Ambassador, the train, people, birds, kites, steam, bulbs and sound.

## Layout A: the car drives toward a layered city wall (decided Dec 30, 09:47-10:03 UTC)

**09:47, his idea.** Drop the open-world, GTA-style format. A fixed, framed view like a very vertical city poster: the road at the bottom in an L, with the leg of the L facing us and its end out of view; straight ahead and up, the city climbs to the top of the frame in many layers of depth, like a wall. A local train crosses it, with houses, slums, chawls and lights, lively. Layers shift past each other as you move (multiplane, scroll-parallax intros, Vox illustrations as references). "This is a directorial thing." Intro idea (09:48): a "चिंगारी / Bombay 1980" signboard drops on two chains, wobbles, the chains snap, it falls, and the camera follows down through the layers into the street.

**09:58, his pick: A.** The car drives toward the wall (the city). His words: "there's no excuse to compromise on the quality... literally handcrafted, with every single element of it made beautifully. Use Blender for this if it allows you to provide a higher-quality output. Use Blender to make the car as well and make it really really well. Use real inspirations now." Also:
- He wants real reference images found online, to show the design language.
- Realism is not the goal; world-making is. "What breaks it is something that is done sloppily or something that doesn't fit in well."
- Pick ONE design language and make it stick. Not paper cut-out (that is Vox's language). It doesn't need to be homogeneous.
- Fewer layers and a narrower view are fine if they are well crafted.
- Everything planned and directed: if the attention should be on the train, the world draws the eye there by itself (no arrows, no spotlights), and the world should make sense.
- Every element has texture: grain, roughness. Everything feels intentional.
- A relatively small world with many little things people appreciate ("Hey, did you notice this?"), and a feeling to connect to. Planned around that from the ground up.

**10:03, build notes for the scene.**
- **Sound design matters.** The train is heard coming from a distance, then going by. The ground rumbles as it passes, and the view shakes a little.
- **Day and night cycle** is very important, because it changes the city a lot. Plan for it from the start.
- **Don't drown the viewer.** With hundreds of houses and nothing specific to look at, nothing catches attention.
- **Dense, but never homogeneous.** "Every building is unique and different. Every light looks different from the other. Every top of the building looks different from the other... You don't take one thing and then repeat it a hundred times. That's not how a city is built."
- **The Chingari board:** keep the one in the game, not the one from the storyboard image.

**10:07, documentation rule and the look.** His words: "everything that I've told you (all these new decisions, all these new specifics, all these new descriptions I've given you), everything, every reference, every research element, every single thing that you're doing, every change in plan, every updated code, and everything should constantly be documented and pushed to GitHub very very regularly." He loves the idea of the whole city looking like one stylised artwork, likes the signboard idea and wants a quick mockup of it, and asked for an image-generator prompt describing the look (not as a game) so he can try a few and pick the vibe to recreate. References for the car are in docs/references/ambassador.md.

**Order of work.** The car is modelled in Blender first (tools/blender/ambassador.py), since it is needed whatever the design language. The scene waits until he agrees the design language.

## North star: a dreamy, illustrated Bombay, not a replica (decided Dec 30, 09:37-09:41 UTC)

His words: "The point is that right now it genuinely looks ugly... Does it look pretty? Does it look like an environment you want to be part of?" Then: "look at the art for using it as an inspiration for a style and using that playfulness of the illustrations as the style rather than making a copy of it... What we're making is the whole world." And: "We're trying to create this dreamy, fantasy, beautiful version or rendition of Bombay, not a realistic replica... trying to run after realism is kind of a losing game... What we should be chasing is a style... leaning into this proceduralism and using that to create an artistic style of our own and that's what we use to make a lively environment."

He also asked (09:35) to use Blender for Chingari's assets, and (09:36) to build the city from the playfulness of 1960s-90s Bombay artist illustrations, as a style and never as copies.

**Core decision:** stop chasing realism. Every change is checked against one test: is this a place you'd want to be?

First pass (this commit):
- **Golden hour, 5:45 pm.** A painted sky with clear blue overhead and peach and gold at the horizon, a soft bright ambient, and a light pastel haze instead of brown smog.
- **An illustrated look over the whole 3D world.** Ink lines where depth breaks (silhouettes of buildings, people and cars) and gentle painted tonal bands (?style=0 turns it off). The realism layers (contact shadows, marched haze, depth of field) are off in this look.
- **Clear, cheerful building colours** instead of chalky washes.
- **A clean blue-grey road** instead of a dark blotchy smear.
- **Shops lit inside** even before dark.
- **People.** Bright clothes, slightly bigger heads, and they now walk along the course itself, so the street is busy.
- **Blender** runs here (bpy 5.3, no window). tools/blender/ holds the scripts. The first one, chawl.py, builds a chawl gallery bay and a Mangalore-tile eave into assets/models/chawl.glb.

## A decent evening street, not a dark one (asked Dec 30, 07:04 UTC)

His words: "Right now, it looks like it's a street to get murdered on, and I don't want that to be the look. I still want it to be looking like a decent street... maybe instead of complete dark, we make it just late evening or something like that, where the sky is also in its golden blue hour."

Done:
- The hero time is now blue hour, about 6:50 pm. The sky is deep blue above with gold low down, and the mist is blue-grey.
- Lamps and shops are on, but there's enough daylight left that people, buildings and the car read clearly.
- The road is only lightly wet.
- A "bluehour" grade (in src/main.js, built on the design stream's hero grade) has lifted blacks, a lighter vignette and less contrast.
- The course, the closed side streets, the camera and the lane lamps are unchanged.

The night look is still in the code: ?hour=19.7 gives the darker version.

## Hide the seams: one route, a tight frame, one mood (asked Dec 30, 04:40 UTC)

His words: "use some game trickery and some game magic... bring your focus and attention to just a very narrow part of the screen... not in a very obvious sense... nail down one: proper lighting. Right now, everything is too bright... Get rid of open world... take one path in that map and go down that path... the streets are too wide... Do research on how that's done... lighting trickery... fog, making it darker, using the night version of it, adding bloom... Now we just need to be able to hide the seams well." Physics comes last.

The research and what was built are in docs/SEAMS.md. In short:
- one 9.7 km course from Colaba to Grant Road on the real map, with every side street closed by period props;
- a 7 to 9 m drivable corridor with parked cars, handcarts and stalls at its edges;
- lamps and traffic only on the course;
- the design stream's hero mood (monsoon night after the rain) as the default;
- a lower, closer camera that widens with speed.

The other weathers stay in the code (?mood=weather), and the open city stays behind ?free=1.

## Real 3D depth, and a fast load (asked Dec 30, 03:58 UTC)

His words: "the buildings look flat. They need real depth. When I said make an asset, I meant a 3D asset, like a real 3D asset... Also, the game is loading very, very, very slowly. I want it to actually function properly, but without compromising the quality. Maybe we can get rid of something that actually didn't add a lot of value."

Depth, all real geometry (src/kitgeo.js, src/map.js):
- Thick walls: windows set 30 to 50 cm back (50 cm on stone), with a frame standing proud of the glass, a mullion and a transom.
- Every side of a building near the car is built, not only the street front; a wall that touches a neighbour stays plain.
- Arcades over the pavement on Fort and Colaba stone and arcade fronts where the street leaves room: columns, round or pointed arches, a ceiling, a terrace slab and railing above. The car can't drive through the columns.
- Roofs: a parapet all round with inner face and coping, a stair tower (mumty) with its door and an overhanging slab, a square concrete tank on four stilts.

Speed (measured in the same software renderer, so a real graphics card will be faster):

| | before | after |
|---|---|---|
| first frame | 5.2 s | 0.8 to 1.2 s |
| streets round the car ready | 16 s | 10 to 11.6 s |
| hand-built buildings ready | 75 s | 10 to 11.6 s |
| average frame | 250 ms | 50 to 57 ms |

What made it faster:
- The facade atlas and the road surface used to be painted on every load (4 s and 6 to 9 s). They are now baked once into assets/baked/ by tools/bake.mjs and loaded as images. Re-run `node tools/bake.mjs` after changing either painter (map.js atlas, street.js asphaltMaps); ?bake=1 paints live instead.
- The hand-built fronts are made in a background worker (src/kitworker.js), so the game doesn't stall while they build.
- The street reflection snapshot on the car redrew every shadow six times a frame; it now reuses the frame's shadows. That was about a third of the frame.
- The first streets build with a bigger budget behind the title card.
- No layer was cut. The reflection snapshot was the costliest and is now cheap; ask before removing any layer.

## Hand-built buildings (asked Dec 30, 03:13 UTC)

His words: "Okay, can you manually construct assets like buildings because they're way too flat, way too repetitive, monotonous, identical, and ugly? We want to make it more real."

Built (Dec 30, 03:35 UTC), `src/kit.js`:
- Street fronts within 200 m of the car are built in code, bay by bay and floor by floor, on the real footprints; beyond that the painted fronts stand in. The shop row at street level stays as it was.
- Every opening is cut through the wall with a reveal and holds glass (glazing bars, reflects the street, glows warm or tube-light white at night, some with curtains), closed louvred shutters, or a door; open shutters fold back against the wall; some have iron grilles.
- Around them: sills, chajjas (concrete or tin), pilasters, string courses, cornices, parapets with coping, tiled eaves on tile-roofed buildings.
- Balconies by family: chawl galleries on every floor with cast-iron or wooden railings, posts and laundry lines; carved wooden balconies closed in with jali; cast-iron balconies with pots and saris over the rail; Deco eyebrows running the width, fins and ship-rail balconies; Gothic pointed arches with hood mouldings on stone fronts.
- Drainpipes, the odd window AC box. Railings, jali and grilles are cut-out patterns, so they cast lace-like shadows.
- Family, floors, floor height, roof and wash come from the design stream's `dressBuilding` (district dress), seeded per building; age, shutter colour, bay width, window shape and size, chajja, balcony and laundry vary per building, so no two neighbours match.

## Every rendering layer, as far as the browser goes (asked Dec 30, 02:37 UTC)

His list: "Meshes: at first, just triangles. Materials: real bumps and shine on the asphalt. Shadows from the sun, then in every gap. Bounced light: 45,000 probes. Reflections: rays fly from the paint to the trees. It still feels dead. Smoke and air, computed in tiny cubes. The camera: focus, shutter, film." Then: "Okay, go ahead and implement everything to the extent that it can be done." Staying in the browser (his decision, for accessibility).

Built (Dec 30, 03:05 UTC), `src/lens.js`, `src/sodium.js`, `src/post.js`:
- **One scene render with depth:** the scene is drawn once into its own target that keeps its depth buffer, and every later layer reads it.
- **Bumps and shine:** facades march into a depth map (windows, reveals, shops), roads carry the asphalt height map as normals, puddles go mirror-smooth when wet, car paint has clearcoat.
- **Shadows in every gap:** screen-space ambient occlusion from the depth buffer (12 samples, wider reach further away), on by default. `?ao=0` turns it off.
- **Bounced light:** no probe grid. The sunlit street throws light back up onto walls and the undersides of ledges and awnings (strongest low down), and points deep in a narrow street see less sky. Worked out per pixel from height and facing, not from probes.
- **Reflections:** a cube of the street around the car, taken a few times a second (two cubes in turn), reflects in the paint, chrome, glass and the windows of nearby buildings; the wet road keeps its planar mirror. No real ray tracing.
- **Smoke and air:** a ray is marched through the scene for every pixel (16 steps): haze thinning with height and drifting with the weather's wind, a low layer of mist and smoke on misty mornings and in the rain, the sun scattering forward through it, the nearest street lamps glowing in it at night. Scene fog is halved while it runs. `?air=0` turns it off.
- **Camera:** focus on the car (far streets and near things go soft), shutter blur from the camera's own motion reprojected from last frame's camera, with the car and anything close kept sharp, then the film grade. `?lens=0` turns it off.
- **Quality:** Q turns all of these off together for slower machines.

Not possible in a browser today, or not yet: real ray-traced reflections and shadows, a real irradiance probe grid (the 45,000 probes) baked from the city, and true froxel volumes with the sun's shadow map inside the haze.

## Paused (Dec 30, 02:20 UTC)

His words: "Maybe now is a good point to pause because I think, at this point, we've got the skeleton, but for actual realism, we're going to need to do some real research. For now, I don't want you to do it. Just pause on everything, and let's just have a discussion for a little bit."

State at the pause: everything up to the light shafts is in the game. Also pushed, but off or untested: contact shadows (screen-space ambient occlusion, `src/post.js` AOPass, off unless `?ao=1`, not yet checked by eye) and a chase-camera fix that pulls the camera in front of any wall between it and the car (`src/drive.js`).

Next steps when he says go (after the research he wants): the design stream's critique of 7e418df (in docs/design/EXCHANGE.md): soften the depth atlas (ramps, blur, wall face #E6E6E6 so hoods stand proud, layered shop interiors, lighter interior albedo, rounded pilasters, balcony recesses), mipmapped depth atlas, interior bounce light, night emissive as interior albedo times tube/bulb colour with 40% of windows dark, deep violet night sky with sodium skyglow only near the horizon, striped sagging awnings, stronger damp and streaks on the lower floors, the rooftop kit and lane wires from src/design/rooftop.js; then check AO and turn it on.

## Resume here (written Dec 30, 00:06 UTC)

State: main is playable and matches the claude.ai page. Everything in the
sections above marked done is live. Bloom + colour grade are on (`src/post.js`).

Test rig (rebuild if the machine is new): headless Chromium via
`@sparticuz/chromium` + `puppeteer-core` with SwiftShader, serving this folder
and mapping the three.js CDN to a local copy. URL options: `auto=1` (skip the
start card, drive itself), `hour=`, `z=` (start further down the street),
`rain=1`, `cam=1`, `post=0`.

Next, in order:
1. Real Bombay map: OSM roads + building footprints with heights (Overture to
   fill gaps), preprocessed into tiles in the repo, streamed around the car;
   extrude and dress buildings procedurally; landmarks, minimap, period names;
   credit OSM and Overture.
2. Clouds and real seasonal weather (above), replacing the N rain toggle with a
   climate that moves on its own (keep N as an override).
3. Open ideas listed above (connecting side streets, tarpaulins, bus stops,
   design items not yet wired in, car rear shape, real-hardware performance).

### Build round 3 (Dec 30, 14:45 UTC), held side by side with NORTH-STAR.jpg
- Colours are now used exactly as painted: the browser had been converting hex colours to linear light, which made the sky a dark navy and the car's cream yellowish. Sky now runs blue → violet → coral → orange at the rooftops like his image.
- Hill: the skyline sits lower (about a third of the picture is sky, as in his image) and each house finds its own height, so the roofline is jagged instead of a band; fewer balconies so facades read as solid colour blocks.
- Car scaled to his proportions (about 0.27 of the picture's width; people stand taller than it).
- People rebuilt: heads with hair, buns, Gandhi topis, moustaches; saris with pallu and border; lungis; arms and legs swing when they walk; standing people gesture now and then. 40-odd people, thicker toward the bridge.
- A black-and-yellow auto-rickshaw creeps up the deep street, stops, and goes back.
- Removed src/poster/houses.js (the early JS house builder; Blender builds the houses now).

### Build round 4 (Dec 30, ~15:20 UTC), from the design review R2 (docs/design/reviews/R2.md)
- Clean lines: the picture is drawn at twice the screen's pixels and scaled down, so the ink no longer steps like pixel art; ink is the warm sign-painter's #2A1A14 and a little thinner.
- Dusty evening air: a light warm haze (#E8B870, up to 16%) settles down the deep street.
- Hill houses get deep eaves (0.7-1.15 m) like his image; awning undersides glow with the shop's light instead of going dark.
- The bridge and train are turned 16° so the train is seen at a slight angle: the cab's front face shows as it arrives and the rake runs away to the right, as in his image. It's a through girder now: the track runs low between the plate girders, which hide the wheels, so the train sits down in the bridge (picture height about 0.44-0.55, as the spec asks).
- Train windows are real openings: a dark frame, a warm lit carriage with a tube light, commuters' faces in front of the light, two bars and a rain hood.
- Fixed: the spark and headlamp glows were being placed 6-10 m ahead of the cab; they now sit on the pantograph and the cab's lamp.

### Build round 5 (Dec 30, ~14:50 UTC): the street spills onto the road beside the car
- His image has no pavement: counters, stalls and crates come right up to the car at both frame edges (his Dec 29 note too: "stalls/people spill onto road"). Added, in Blender: the Irani cafe's glass-fronted jar counter with tiers of jars under a red-and-cream canvas canopy on bamboo poles, crates of soda, a bench; on the right the cook's steel table with a kadhai on the flame, vessels, a tea kettle, gunny sacks of grain, a bucket and crates under a blue-and-cream canopy; bare bulbs under both.
- People at the stalls: the cafe man in a topi behind his jars, a mother and child buying, the cook at his kadhai, a customer waiting.
- The road is a warmer, dustier colour.

### Build round 6 (Dec 30, ~15:00 UTC): the tin plate
- Pressed tin: the whole picture is embossed, every edge catching light on its upper left and shadow on its lower right, as his prompt asks ("looks done on metal and embossed").
- Frame: round teal medallions in a yellow ring with a star and a red boss at each corner, yellow C-scrolls curling out along the band, and a two-tone twisted rope.

### Build round 7 (Dec 30, ~15:10 UTC)
- Near houses like his image: on the left a big orange house with a wooden balcony and laundry under a deep red-tile eave, then a turquoise house with its tiled gable to the street; on the right a cream-ochre house under tiles with a balcony.
- Day and night: the plan is written in docs/DAY-NIGHT.md (four painted hours, blended; windows switch on one by one).

### Build round 8 (Dec 30, ~15:20 UTC): the hero signs
- His two biggest signs stand on the canopies' front edges, facing the viewer on iron legs: "ईराणी कॅफे / IRANI CAFE & BAKERY" (cream, red letters) on the left and "ताजा सोडा वॉटर / चहा आणि नाश्ता" (yellow) on the right. The near shop signs behind them are bigger (3.6-4.8 m wide). Two more invented names: Mahalaxmi Saree Centre, Jai Hind Cycle Mart.
- Car (round 8b): marigold strings with a lemon and green chillies hang from both rear corners and swing as the engine idles; the rear plate carries an invented registration in black on yellow.

### Build round 9 (Dec 30, ~15:00 UTC), from design review R3 (docs/design/reviews/R3.md)
- Hill: houses 2-3x bigger (8.5-13 m in the front tiers), turned up to ±20° so two faces of each show, now and then a tall narrow tower, more trees.
- Near blocks: orange #E07A3A and turquoise #4FB3A0 on the left (the turquoise one lower so the roofline falls toward the street), the ochre house on the right lowered so more of the train shows. Magenta, mauve and purple walls removed from the palette (not in his image).
- Sky: orange dominates over the rooftops, through coral, mauve and violet to blue; a flat coral cloud streak on the left.
- Four big crows on the left and two small far ones; the three kites moved nearer so the evening haze doesn't swallow them.
- Steam now rises from the cook's kadhai beside the car; the soda sign moved so the house's balcony no longer covers it.

### Build round 10 (Dec 30, ~15:10 UTC), from design review R4 (docs/design/reviews/R4.md)
- The train reads as a train: like his poster, the rake leans its top about 13° toward the viewer (honestly, from 2 m below a 7 m deck we'd only see its belly), so its roof, side, windows and doors show. The near-left orange house is a storey lower so its eave no longer crosses the train.
- Bunting and coloured bulb strings loop from house to house across every tier of the hill, sized up so they read at poster scale.
- The mother in the red sari (#D4384E) stands large at the lower left, as in his image.

### Build round 11 (Dec 30, ~15:20 UTC), from design review R5 (docs/design/reviews/R5.md): the train as hero
- The bridge moved 5 m nearer (y 21; the near street now runs to 19 and the deep street starts at 22.5) and the rake is drawn at 1.3x, so its body is about a tenth of the picture's height. The girders, deck, sleepers, abutments and the wire height all follow the train's scale.
- Coach sides: maroon about a quarter, cream-yellow the rest; fewer, bigger single-pane lit windows with faces, no bars; nobody hanging outside (people stand inside the open doors).
- Overhead-wire masts kept off the coaches' side (only at the frame's edges).

### Build round 12 (Dec 30, ~15:25 UTC), from design review R6 (docs/design/reviews/R6.md)
- The lower corners are lit shopfronts now, as in his image: the Irani cafe's interior with shelves of jars, a counter and bare bulbs on the left, a provision store on the right, each under a big striped scalloped awning beneath the hero signs (the grey canvas canopies are gone; the jar counter, the cook's table, sacks and crates stay out on the road).
- Train: doorways are open and warm-lit with commuters standing in them, and the coaches sit close together (thin gaps), so the rake reads as one long body.
- The hero still opens with the cab's face about a third in from the left (the train still runs every 40 s).
- Round 12b: the deep street gets small painted blade signs hanging off the walls and two cast-iron lamp posts with sodium lanterns (design R6).

### Build round 13 (Dec 30, ~15:30 UTC), from design review R7 (docs/design/reviews/R7.md)
- Wall paints now come only from the design stream's ten (src/design/poster.js): no lime or neon orange on the hill.
- Lower left: the crate stack is gone; the cafe's teal jar counter stands forward with its jars, in front of the lit interior. Lower right: the cook's stall is painted blue with a steel top.
- The near-left orange house has a flat roof now, so no eave crosses the train's cab.
- The coaches' maroon band is thicker (about a quarter of the visible body).

### Build round 14 (Dec 30, ~15:40 UTC), from design review R8 (docs/design/reviews/R8.md)
- The street round the car is busy: a man in a white kurta and topi, the orange-sari vegetable seller at her handcart, people crossing ahead; the red-sari mother and her child are back at the lower left.
- The hill's bunting is four strings now, drooping deep from a house on one tier to a house on the next, at angles (the many level strings read as stripes).
- Crows are dark silhouettes with spread wings; three kites in dark violet fly with their strings at the upper right.
- `?still` holds the train at its hero moment for review shots; the page opens with the cab's face about a third in from the left, the spark crackling on the wire.

### Build round 15 (Dec 30, ~15:50 UTC), from design review R9 (docs/design/reviews/R9.md)
- The spark is a small crackle at the pantograph's contact (moved mid-coach, so it sits right of the cab like his image): a white core, jagged blue-white strands (#DFF6FF) and a small #9FE8FF glow, no bloom. In `?still` it is always lit.
- All bunting strings now hang above the train (tiers 2-5 only), so only the wires cross it.
- Crows: solid #2A1A14 with a round head, a yellow beak, a fanned tail and wings held in a soft V.
- The mother's child stands a step further back, so the near figure at the lower left is smaller.

### Build round 16 (Dec 30, ~16:00 UTC), from design review R10 (docs/design/reviews/R10.md)
- Hill: every house has a pitched tile or tin roof (towers keep flat roofs with tanks); 70% have wooden balconies with laundry.
- Rust and damp streaks run down from the eaves of every house, painted solid.
- The near-left orange house has open shutters on every window; the turquoise house gets a balcony with laundry.
- Train: two or three commuters at every window.
- Spark strands halved in length and much thinner; a brushed-metal grain now runs across the whole plate.

### Build round 17 (Dec 30, ~16:10 UTC), from design review R11 (docs/design/reviews/R11.md)
- A broken skyline: the top tiers sit lower, their houses may be a single storey, and the top tier breaks up with gaps holding a water tank on stilts, a tree or a leaning pole with sagging wires running pole to pole, so the sky fills the top quarter.
- The hill's roofs step like a slope (heights vary ±0.04 of the picture) and two second-tier houses stand clearly taller.
- Four bunting and bulb strings droop between the hill houses again, strung in front of the hill so no house hides them, all above the train.
- Review shots are now rendered at 1080×1920.

### Build round 18 (Dec 30, ~16:20 UTC), from design review R12 (docs/design/reviews/R12.md)
- Hill houses are taller than wide now, like his (4.6-8.8 m wide, more storeys), so each tier holds more, narrower, overlapping houses.
- The near-left turquoise house has a flat roof too, so nothing on the left covers the train's cab any more.
- The cafe counter carries big lidded glass jars, two bare bulbs hang over it, and the cafe man behind it wears white.

### Build round 19 (Dec 30, ~16:30 UTC), from design review R13 (docs/design/reviews/R13.md)
- The cafe's jars are glass now: a fill of biscuits (#D9A05A) or pink and yellow sweets, clear glass (#CFE0E0) above, a round shoulder and a red or brass lid, four to a row in two rows.
- Every coach has 4-5 windows along each span.
- Near people are 15% bigger and posed: the mother turned three-quarters with her hand out to her child, the man in the white kurta mid-step, the cook leaning over his kadhai.
- Motion (round 19b): every lit thing breathes on its own phase (bulbs, shop interiors, train windows), and now and then a bulb on a loose wire stutters. Already moving: the train every 40 s with its sound, rumble and shake; crows that lift as it passes and kites that dip; steam off the kadhai; walkers swinging their arms and legs; the auto-rickshaw; the car's idle shiver and swinging charms.

### The opening (Dec 30, ~16:45 UTC), his idea of Dec 30 09:48 with the game's own Chingari board (his 10:03 pick)
- The page opens looking up at the evening sky: the painted title board (src/design/ui.js, the in-game "चिंगारी / CHINGARI" card) drops in on two chains, bounces and sways, the left chain snaps and it swings on the right one, then that one goes and the board falls away down through the picture while the camera follows it down from the sky into the street (the painted sky turns with the camera). It lasts about 5.6 s; the train reaches its hero moment just as the board falls away. A tap or any key fast-forwards it; `?nointro` or `?still` leaves it out.
- Round 20 (design review R14): crows half the size with wings bent at the wrist, fingered tips and a slow heavy flap, plus five tiny far birds; the cook's counter dressed with a brass kettle, three tins and a painted yellow-and-red stripe; the cab coach keeps a run of windows with commuters behind the cab.
- Opening, round 2 (design review R15): the title board is a tin plate now (folded lip, four corner screws bleeding rust, chips and specks, eye bolts the chains hang from); the chains are heavy dark iron with rusty links; the left chain's snap throws a burst of orange sparks with a jolt on the right chain; two flat coral cloud strips and two high kites with tails fill the sky on the way down. Sound, once a tap has allowed it: the chains clink as it lands, a crack for each snap, and a whoosh as it falls. The board's "BOMBAY · 1984" line is left as is: his intro idea said 1980, so the year is his to choose.
- Round 21 (design review R16): the deep street now runs on 30 m further toward the vanishing point, its facades, blade signs, lamps and awnings receding, and the building the street splits around (his 10:25 note) stands far down at the end, so it no longer blocks the view under the bridge; the near-left orange house is a storey taller with a tiled edge, shutters and a balcony; the number plate reads MAR 4417 (invented) in big black letters on yellow.
- Round 22 (design review R17): four painted boards hang out over the deep street on iron brackets, facing us, with invented names in Devanagari and English (New India Stores, Shivaji Medical, Master Tailors, Lucky Hair Cutting), like the general store, tailor, medical shop and "Lucky" board in his image; warm light glows from shop interiors deep down the street toward the vanishing point; the plate is a third larger; heads and hands are rounder.
- DECISION (his answer, Dec 30 15:52 UTC): the opening board keeps "BOMBAY · 1984". (His intro idea had said 1980; he chose 1984.)
- Round 23: the laundry on the balconies and the bunting strings now stir in the evening breeze. Laundry is its own mesh in the Blender set; a sway shader (a slow drift plus a quicker flutter, each piece on its own phase) moves it and the bunting/wire strings. Solid colours unchanged.
- Round 24 (day and night, step 1 of docs/DAY-NIGHT.md): the street can now be shown at four painted hours, morning, noon, evening and night, blended between. Each hour changes only the sky, the light wash over the set, the haze, and how strongly lit things glow; solid colours stay solid. Night darkens the paint to dusk blue, brightens every bulb, window and the train's windows, and paints hard little stars and a flat moon. Opt-in for now: `?hour=7.5` (morning), `?hour=12.5` (noon), `?hour=22` (night), or `?daycycle` for a full day in 8 minutes. The default page stays his image's evening.
- Round 25 (design review R18 on the four hours): morning is now its own hour, a pale mint-to-peach sky, cool mist on the far layers and a soft gold light from the left, with almost every lamp off; noon is hard cyan and flat, with almost no haze and no glows; night keeps every hue, tinted at most 35% toward #2A2F6B, lit things capped so nothing washes to white, and the Ambassador's tail lamps on. Lamps come on one by one as the light goes (each bulb at its own moment), and a day turns in 8 minutes so each change takes about a minute. Picture: docs/design/four-hours-r2.png. Still open from R18: headlamps lighting the road, a bulb over each board, blue TV flicker in 2-3 hill windows.
- Round 26 (design R18 follow-up; design accepts the four hours): morning sky is mint at the top; at night lamplight turns warm amber so lit interiors never read white, a few hill windows flicker blue with a television, the Ambassador's headlamps throw a warm pool on the road ahead, and a bulb hangs over each hero board. Picture: docs/design/four-hours-r3.png.
- FIX (his note Dec 30 16:16 UTC, "everything flickers like crazy and senselessly"), round 27: the scene now holds steady. Every bulb, window and shop light burns steady; the only flicker left is a rare failing tube (about one lamp in two hundred, a brief drop every several seconds) and, at night, the slow soft change of a TV in two or three hill windows. Stars no longer twinkle. The pantograph spark arcs in short bursts as it crosses wire joints, not every frame. The camera no longer drifts (the drift made thin ink lines crawl); it only trembles while the train passes. The car's engine shiver and the rickshaw's bounce are gone, and the overhead wires and bunting no longer sway (thin lines moving by less than a pixel shimmer); only the laundry moves in the breeze. The camera's near plane moved out (0.3 to 0.5 m) for steadier depth. Checked by diffing two frames 1.5 s apart: only birds, kites, people, laundry and the charms change.
- FIX (his note Dec 30 16:20 UTC: "When the train goes by the internal walls of the shops change like crazy ... That's what I meant by flicker"), round 28: the cause was the train-pass camera shake. Moving the camera, even by a centimetre, re-draws every ink line, depth edge and pressed-tin relief differently each frame, so the shop interiors (many small flat faces at steep angles) seethed. Now the camera never moves; the rumble shakes the finished picture by whole pixels (up to 2, ten times a second, only at the loudest moment), so every surface keeps exactly the same lines and colours. Checked through a train pass, frame by frame with the shake off: across ten frames only the train, birds, kites, walking people and the car's charms change. Evidence: chingari-shots/poster/train-pass-steadiness.png. `?noshake` turns the rumble shake off for review.
- Round 29 (his ask Dec 30 16:15 UTC, "Model the train too"): the local train rebuilt properly in Blender, with the same care as the Ambassador. A rounded, raked cab with two windscreens, wipers, a high headlamp, route board and marker lamps; louvred windows with rounded corners, faces at the sill and the steel anti-theft bars; open doorways lit inside with a centre pole and commuters packed in; rivet rows and panel seams; a detailed diamond pantograph on insulators; torpedo roof vents; bogies with springs, traction boxes, air tanks and couplers. References and what each detail is based on: docs/references/train.md. Four-view sheet: docs/design/train/v2-sheet.png. Side by side with his image: chingari-shots/poster/side-by-side-r29-train.png.
- Round 30 (design review R19 on the new train): the bridge and track turn to 7° (from 16°), so the train is nearly side-on like his image: the cab shows as a narrow strip at the left and the side runs across with its doors and windows. Each window now has one or two big head-and-shoulder silhouettes (the louvres are three slats at the top; the bars stay), and at each near-side door a commuter leans out holding the pole. The render sheet uses true colours (Standard view): docs/design/train/v3-sheet.png. Side by side with his image: chingari-shots/poster/side-by-side-r30-train.png.
- Round 31 (design R19 framing): the near right house drops to one storey under a shorter eave, so the train runs to the frame edge; the coach windows are narrower with wider piers, so more fit across. Side by side: chingari-shots/poster/side-by-side-r31-train.png.
- Round 32 (design R19 last item): the heads in the train windows read now: darker faces with a dark cap of hair against a paler lit pane.
