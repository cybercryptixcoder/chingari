# North star: Shrek's poster (Dec 30 2026, 10:22)

![north star](north-star/north-star.jpg)

**His verdict on our Signboard mockup:** "truly ugly… flat. There is no depth to the city at all."

**His target:** this image. "If you can literally replicate this one-to-one, that would be a successful project, obviously with everything moving around." Composition "downright perfect"; design language "pretty good". "Hardly maybe 4 or 5 layers of city but you can really tell the depth… you can actually see a bustling city. If this train was moving past there, that would be amazing."

## His reasoning (the prompts he used to get there, in his words, condensed)
- Keep the composition. Restyle to look "almost tacky, kind of like it's been made for a poster. Everything should pop."
- Not Ghibli. Instead, the hand-painted posters and signage of old India: "in the streets of Bombay it used to be difficult to stand out so they had to be very very bright and colourful." Bright in colour, not in lightness.
- **Solid colours, not gradients.** "Rather than things being shaded they should not be shaded. It can be many colours but solid colours."
- **The lighting can be a gradient:** "because light just goes through."
- **Wear goes on top of the solid base:** staining, rust, wearing out. Think 70s/80s metal signage: specific solid colours for specific parts, rusted over time.
- **The whole image looks like it was done on metal,** kind of embossed. Don't draw the metal's outline or make it a mirror.

Everything below is the spec the build must hit. When the spec and the image disagree, **the image wins**.

---

## 1. Frame and format
- **Portrait poster, 9:16** (the source is 1449×2576). The game renders into this 9:16 frame. On a landscape screen the poster sits centred on a dark wall (#1A1410) and is never stretched.
- **The tin-sign border is part of the picture**, drawn over the render. Widths are given as a fraction of the poster's width:
  - **Outer margin:** worn cream metal, #E8DCC2 (aged patches #DBC8A8), 2.6% wide. Corners rounded with a radius of about 2.5%. The edges are chipped and rust-brown (#7A4A2A to #A0683A), with dark scuffs along the left edge.
  - **Red band:** #C8321A, 2.4% wide. Inside it runs a yellow twisted-rope pattern (#F0B83A) of repeated slanted lozenges, with dark ink edges.
  - **Inner lines:** a thin yellow line (#F2C14A, 0.3%), then a thin ink line (#2A1A14, 0.2%) against the picture.
  - **Corner medallions:** a teal-blue circle (#237A8E) with a yellow five-point star (#E8B935) at all four corners, plus small yellow scrolls (#F0B83A) curling out from each corner along the band.
  - **Wear on the frame:** heaviest at the corners and the bottom edge. A few specks and scratches carry onto the sky.

## 2. Composition: lock the camera to the poster
Coordinates are fractions of the inner picture: x is 0 to 1 from left to right, y is 0 to 1 from top to bottom.
- **Vanishing point:** about (0.47, 0.73). The street recedes to it under the bridge.
- **Car:** the cream Ambassador, from behind, centred at x ≈ 0.47. Its rear bumper is at y ≈ 0.95, its roof at y ≈ 0.78, and it fills about 0.27 of the width.
- **Near buildings:**
  - Left: from x = 0 to ≈ 0.30. The roof edge falls diagonally from about y 0.42 to 0.55.
  - Right: from x ≈ 0.82 to 1. The roof edge is at about y 0.52.
  - Both run from the bottom of the picture up to those roofs.
- **The bridge:** a plate girder that crosses from x ≈ 0.27 to the right edge. Its deck sits at y ≈ 0.55 to 0.60, and its underside is at y 0.60.
- **The train:** on the bridge, from y ≈ 0.44 to 0.54. Its front is at x ≈ 0.31, and it runs off the right edge. It's big, filling about 0.7 of the width.
- **The city above the train:** climbs from y ≈ 0.44 up to y ≈ 0.22, with its rooftops against the sky. This is about half the picture's height.
- **Sky:** from y 0 to about 0.25. Kites sit up and right, crows up and left.
- **Camera:** a little above head height (about 2.0 m) and about 5 m behind the car, pitched up about 8° so the bridge, the train and the hill all fit. Vertical field of view about 62°. The composition must hold while the car drives: keep the car's screen position fixed, and let the world move.

## 3. Layers (five city layers plus the street), each one different
Depth comes from **overlap, size, ink-line weight and a slight lift in value as things get further away. It doesn't come from blur or heavy fog.** Every house in every layer is unique, with no repeated module.

**L0, the street and its people (z 3 to 12 m):**
- **The car.**
- **On the left:** a mother in a pink sari (#D4384E) with a child in a red shirt, a man in a white cap and kurta, a shopkeeper behind glass jars.
- **On the right:** a vegetable handcart with a woman in an orange sari, and a cook at a tea and frying stall with a kettle and a karahi.
- **Ground:** the road is lavender-brown (#8E7A78) with darker patches. There are no pavements, so stalls spill onto the road.

**L1, the near shop buildings (z 6 to 20):**
- **Left side:**
  - An orange house (#E07A3A) with brown wooden shutters (#7A4A22) that are open.
  - A turquoise house (#4FB3A0) with a tiled roof (#C2522F).
  - Below them, an open shop: an Irani café with jars, cream walls and bare hanging bulbs (#FFD27A).
- **Right side:**
  - A cream-ochre house (#E8C98A) with a dark tiled roof.
  - A barred window.
  - A soda and tea stall.
- **Signs:**
  - Big boards in Devanagari and English: cream with red letters, blue with white letters, and yellow with red letters. Each has a thin ink outline and a darker drop line under the letters.
  - Every board is different in size and placement, and boards overlap.
- **Awnings:** striped canvas (red and white, blue and white, yellow and white, green and white) with scalloped edges.

**L2, the deep street under the bridge (z 20 to 80):**
- Houses get smaller and warmer toward the vanishing point: tiles, balconies, small signs, an auto rickshaw (black and yellow), tiny people and street lamps.
- This is the only layer with a warm golden haze (#E8B870 at about 30%), as if lit from the end of the street.

**L3, the bridge and the train:**
- **Bridge:** a riveted steel plate girder (#8C8A88) with panel seams and rivets. Its underside is a flat darker tone (#5D5650).
- **Train:** cream-yellow (#F2D36A) over a maroon band (#9A2B2E), with a grey roof (#B9B6B0), lit windows (#FFD27A) and people visible inside and in the open doors.
- **Overhead wires:** run across the frame with a pantograph. There's a crackling **blue-white spark** (#DFF6FF, with a #9FE8FF glow) where it touches the wire, on the right.

**L4, hill tier 1 (the big, closest hill houses, y 0.33 to 0.47):**
- A blue house (#3FA1C4) with a long wooden balcony (#8F6123) full of laundry.
- A coral-red house (#D8553A) with a terracotta tiled roof.
- A mustard-yellow three-storey house (#E8B735) with stacked balconies.
- A sea-green house (#5FB29B) with rusted tin roofs.
- Bunting (triangles in every colour) and bulb strings loop between the houses. Water tanks (black #2A2A2E and grey) sit on the roofs.

**L5, hill tier 2 (taller, further back, y 0.25 to 0.36):**
- A red-orange tower house (#E56631) with a water tank and a TV antenna.
- A mint-teal block (#7CC3AE).
- A yellow house with a tiled roof (#EBC24A).
- Electric poles with sagging wires, and a few green trees (#4E8A4A).

**L6, the far tier (pale, y 0.22 to 0.30):**
- Two or three pink and lilac apartment blocks (#C9A0A8, #B88896) with small windows, slightly lifted toward the sky colour. No more than that.

**Sky:**
- Painted bands from top to bottom: #5878AB blue, #7C74A8, #AC729B violet, #E1705F coral, #F39032 orange, and #F7A93A glowing just above the rooftops.
- Kites are drawn as dark diamonds with thin strings, and crows as flat dark silhouettes.
- A flat dusk cloud or two in coral.

## 4. Colour rules
- **Every element has one solid base colour per face, like a sign painter's palette.** Don't use gradients or smooth shading on objects.
- **A house's side face gets a second solid colour,** chosen deliberately (for example, mustard with a mustard-brown side). It's never an automatic darken.
- **Form comes from ink:** outlines, ink hatching under eaves, balconies and awnings, and plank and tile lines.
- **Light is the only gradient:**
  - The sky.
  - Warm glows around bulbs, shop interiors, the deep street and the spark.
  - A gentle overall warm wash from the sunset behind the city.
  - Glows are added on top. They never replace the base colour.
- **Saturation is high and values are mid to light.** It's bright in colour, not in lightness. No pure black areas except the ink, the tyres and the water tanks.
- **Palette** (sampled and tuned from the image):
  - **Walls:** #E8B735 #3FA1C4 #D8553A #E56631 #5FB29B #7CC3AE #E07A3A #4FB3A0 #E8C98A #EBC24A #C9A0A8.
  - **Roofs:** #C2522F (tile), #A8806A (tin) with rust #8A4A2A, #9A938A (grey tin).
  - **Wood:** #8F6123 and #5A3A1E.
  - **Signs:** #F2E2A8 #C0251A #2D57A8 #F4D03F.
  - **Car:** #E9D9A6, with chrome #D8D4CC.
  - **Ink:** #2A1A14.

## 5. Ink lines
- **Colour:** #2A1A14.
- **Weight:** about 0.17% of the poster's width for silhouettes and major edges. Inner detail (windows, planks, tiles, cloth folds) uses about 0.08%. The lines are slightly wobbly, as if drawn by hand.
- **Silhouettes:** every object has a closed outline. Edges facing the sky are no thinner than other edges.
- **Hatching:** short parallel ink strokes in shadowed corners, under eaves, under balconies and under the bridge. Use hatching, not darker paint.
- **Build:**
  - Inverted-hull outlines on meshes.
  - A screen-space edge pass on depth and normals for the creases.
  - Hatching as a screen-space pattern masked by a baked "shadow corner" vertex colour or texture.

## 6. Wear and rust (on top of the solid base)
- **Edges and corners:** chipped paint showing pale metal (#D9CFC0) or older paint underneath.
- **Rust:** rust-brown streaks (#8A4A2A to #A0683A) run down from roof edges, window sills and sign bolts. Tin roofs are rust-mottled.
- **Signs:** faded patches and small scratches.
- **Overall:** fine dust and paint specks over the whole image (as seen in the sky), at low opacity.
- Wear is noise-driven, but **placed by rules** (edges, drips under features). It's never uniform.

## 7. The embossed-metal finish (the whole image, as if painted on tin)
This is a final post pass over the frame and the render.
1. Build a height map from the ink lines and colour edges (blurred slightly). Ink and shape edges are **raised** by about 1 to 2 px of emboss.
2. Light that height map with one soft directional light from the top-left, at low strength. It must read as pressed tin, not plastic.
3. Add a fine brushed or hammered metal grain at 3 to 5% contrast.
4. Add a very slight broad specular sheen across the poster that drifts a little as the camera moves. **Don't add mirror reflections and don't draw a visible metal outline.**
5. The frame's border gets the same emboss, so the band and the medallions look stamped.

## 8. Motion and directed moments (it's alive, but the composition holds)
- **The train crosses about every 40 s:**
  - It's heard far off first (from the sound spec in SCENE-PLAN.md).
  - The wire crackles and the spark flashes.
  - Crows lift off and kites dip.
  - Laundry flutters.
  - The ground rumbles, and the camera shakes by about 2 px.
  - Its lit windows throw moving warm patches on the street.
- **Ongoing life:**
  - Bulbs flicker gently, each one differently.
  - Bunting sways.
  - Steam rises from the kettle and sparks come off the karahi.
  - People walk, haggle and pour chai.
  - The auto rickshaw putters down the deep street.
- **Day and night:** the poster above is dusk, the hero mood. The other times of day change the sky bands, the light wash, the lit windows and the shop states, but never the solid base colours.

## 9. How the build should make it
- **Real 3D geometry** in three.js, so that depth and parallax are true as the car moves. The scene is hand-placed and hand-modelled (Blender where better) to match the poster, not generated as a grid.
  - Each house is its own model with its own roof, balconies, shutters, tanks and laundry. **No repeated house.**
- **Lighting:** materials are flat and unlit (base colour plus a vertex-colour side tone), with outlines and hatching. Light is a screen-space warm gradient plus additive glows.
- **Post order:** render, then ink edges, then hatching, then wear, then emboss and grain, then the tin frame.
- **Signs:** every brand, film and shop is invented. Lettering is hand-drawn, both Devanagari and English.

## 10. Review protocol
Each build round sends a 9:16 screenshot. Design puts it side by side with this image and checks:
1. The composition overlay matches (vanishing point, bridge, train, car, roof lines).
2. Five city layers are clearly separated.
3. No object shading, and solid bases throughout.
4. Ink weight.
5. Colour pop against the palette.
6. Wear and emboss.
7. Every house is unique.
8. Life and motion.

Any miss is sent back with the exact fix.
