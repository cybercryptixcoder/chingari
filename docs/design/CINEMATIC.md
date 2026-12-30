# Cinematic 1980s: realism, depth and grade

Shrek's ask (Dec 30 2026, 01:43 UTC): "improve the realism of this game... I need depth to everything. I need realistic textures and reflections, and just something a lot more pleasurable to view and color graded... Cinematic 1980s." Landmarks wait until this lands.

The target is a Bombay street as an 80s Hindi film print shows it, not a modern game and not a sepia filter:
- Eastmancolor-type negative, printed warm. Reds, saffrons and pinks are rich; skies lean cyan; foliage goes olive.
- Blacks never reach black: they sit on a slightly green-blue print base. Highlights roll off into cream instead of clipping to white.
- Visible grain that moves at 24 fps, heaviest in the midtones.
- Red-orange halation around hot lights (sodium lamps, neon, sun glints on chrome), and a soft diffusion glow (like a mist filter) on bright skies.
- A vignette that is gentler at the top, so the sky stays open.
- Air you can see: dust and smog haze by day, wet haze in the monsoon.

## 1. The grade (src/design/grade.js)

- **`GRADE_FRAG`** is a drop-in fragment shader for a ShaderPass after OutputPass. It replaces post.js's GradeShader and uses the same vertex shader.
- **`gradeUniforms(gradeFor(hour, season, rain))`** gives its uniforms every frame.
- **`gradePixel()`** is the CPU twin, used for previews.

Order inside the pass:
1. Warm print balance.
2. Per-channel film curve: soft toe, contrast around 0.42, exponential shoulder. Red shoulders later and blue's toe sits higher.
3. Split tone: teal-green shadows, amber highlights.
4. Selective colour: blue goes toward cyan, green toward olive, reds get a boost.
5. Saturation that peaks in the midtones.
6. Print range: black point and cream white point.
7. Elliptical vignette.
8. Grain in ~1.5 px clumps.
9. 24 fps gate weave (0.0006 uv) and slight edge colour fringing (aberration 0.006).

| Preset | Warm | Contrast | Sat | Black point | White point | Grain | Vignette | Bloom strength / threshold |
|---|---|---|---|---|---|---|---|---|
| morning | 0.012 | 1.10 | 1.10 | .030 .034 .040 | .97 .94 .86 | .045 | .30 | .18 / .92 |
| noon | 0.008 | 1.06 | 1.04 | .034 .036 .040 | .97 .95 .88 | .040 | .24 | .14 / .95 |
| golden | 0.070 | 1.10 | 1.16 | .030 .028 .040 | .98 .91 .78 | .050 | .34 | .30 / .85 |
| dusk | 0.020 | 1.08 | 1.10 | .026 .030 .046 | .97 .88 .76 | .060 | .38 | .55 / .80 |
| night | 0.000 | 1.12 | 1.18 | .020 .030 .042 | .99 .90 .74 | .075 | .42 | .85 / .72 |
| monsoon | -0.010 | 0.98 | 0.86 | .034 .040 .044 | .92 .94 .92 | .055 | .32 | .35 / .82 |

`gradeFor` blends the presets by hour:

| Hour | Look |
|---|---|
| 0–5:30 | night |
| 6:36 | dusk |
| 7:30 | golden |
| 9 | morning |
| 12 | noon |
| 15:30 | morning |
| 17:12 | golden |
| 18:36 | dusk |
| from 19:36 | night |

Season nudges:
- **winter:** more dust haze, a little less saturation.
- **summer:** harder light.
- **premonsoon:** grey-gold haze.
- **monsoon:** blends to the monsoon preset.
- **October:** clean air, more contrast and saturation.
- **Rain:** blends toward monsoon too.

**Halation and diffusion ride on the bloom pass.** UnrealBloomPass has `bloomTintColors` for each mip. Set the larger mips to the preset's `bloom.tint` (red-orange, about 1.0 / 0.5 / 0.3) so wide glows go red like film halation. Leave the smallest mip white. Use the preset's strength, threshold and radius.

Bloom must be **emissive-only**. A white car in sunlight must not glow, and in the current day shot it still does. Either run bloom on a separate emissive render, or keep sunlit albedo below 1.0 in HDR (sun intensity × albedo ≤ ~0.9) and push emissives to 3–20.

**Aerial perspective (depth):** the scene fog colour and density should come from the preset's `haze` and `hazeAmt`. Density should be about 0.0045 per metre at `hazeAmt` 0.10, so buildings 200 m away are about half gone into haze. Haze colour should be warm dust by day, violet-grey at dusk and near-black at night.

Previews of the grade applied to the game's own frames:
- docs/design/previews/g03-day-before-after.png
- docs/design/previews/g04-night-before-after.png

The grade alone moves the day frame only a little. The frame looks unreal mostly because of what is in front of the camera (section 3).

## 2. Materials (src/design/materials.js)

Each generator returns `{albedo, rough, height}` canvases. They tile seamlessly. `heightToNormal(height, strength)` makes the normal map. `MATERIAL_SCALE` gives how many metres one tile covers and the normal strength to use.

| Material | Use | Tile | Normal | Roughness | Weathering rules |
|---|---|---|---|---|---|
| `plaster({wash, age})` | chawl and residential walls (wash from BUILDING_DRESS) | 3 m | 2.5 | 0.75–0.95 | wash worn through to grey render; soot rain streaks running down; spalls showing brick |
| `stone({color})` | Fort Gothic, Crawford, banks | 2 m | 4 | 0.7–0.9, joints 0.95 | blocks vary in tone; staining heavier low down; bevelled joints |
| `tin({paint, age})` | roofs, stall backs, hoarding backs, tarp frames | 1 m | 6 | 0.35 zinc → 0.9 rust | rust from ridges and runs from fixings; painted tin flakes to zinc |
| `asphalt({lane, dust})` | roads | 4 m | 1.5 | 0.92, 0.7 on patches | tar patches, cracks, oil down the lane centre, dust toward edges; `wet` mask for puddles |
| `enamelWear({color, primer, metal, age})` | doors, shutters, sign backs, cart panels | 1 m | 2 | 0.35 gloss → 0.9 chips | sun chalking at top; chips show primer, then wood or rust |

Rules that matter more than the textures:
- **Damp at the foot of every wall.** A 0.3–0.8 m green-black band, wavy at the top edge. Apply it in world space per building (vertex colour or a second UV), not per tile, so it doesn't repeat up the wall. Do the same for rain streaks: they start under every sill, cornice and chajja and run 0.6–1.5 m down.
- **Soot above openings.** Shop fronts and kitchen windows get a dark smudge 0.5–1 m above them.
- **Sun bleaching rises with height.** Top floors are paler and chalkier, ground floors darker and dirtier.
- **No two neighbouring buildings share wash, age and seed.** Repetition is what reads as fake first.
- **Wet roads.** Puddles at roughness 0.05 reflect sodium lamps and signs as long vertical streaks. Use SSR or a planar mirror for puddles only. Dry asphalt stays rough.
- **Car paint and chrome.** The Ambassador needs a clearcoat (MeshPhysicalMaterial, clearcoat 1, clearcoatRoughness 0.08) and an environment map, so the street and sky show in it. Chrome bumpers at roughness 0.15 and metalness 1. Glass reflects the sky at a grazing angle.

Preview: docs/design/previews/d22-materials.png. Each material appears as albedo, roughness, normal, then lit by a low sun.

## 3. Depth: what the current frames lack (critique of real-map-fort.png and night-bloom-grade.png)

1. **Facades are flat planes.** Windows are painted on, not inset. Inset every window 0.2–0.3 m with reveals. Add chajjas (thin concrete sunshades) over windows, 0.5 m deep. Add balconies with railings and cornices at each floor line. These throw the shadows that make depth. Without them, no texture will help.
2. **No ambient occlusion.** Wall-road joints, the corners of window reveals and the under-sides of overhangs need darkening. Use a cheap approach: SSAO/GTAO at half resolution, or bake vertex AO on the extruded footprints (darken the bottom 1.5 m of walls and the inside corners).
3. **Shadows are weak and soft.** Mid-morning sun in Bombay is hard. Use shadow map bias tuned for crisp edges, a cascaded or tighter frustum near the car, and shadow colour pushed blue-teal (fill from the sky) rather than grey.
4. **Skyline is empty.** Rooftop water tanks, TV antennas (the 80s fishbone kind), tangles of overhead wires, laundry lines, pigeon-stained parapets. Silhouettes against the haze give layers of depth.
5. **Air is uniform.** Use the per-preset fog described above. Add light shafts (god rays) down the street in golden hour and dusty winter mornings.
6. **Car glows.** See the emissive-only bloom rule.
7. **Ground is one material.** Road, gutter, kerb (where there is one), the dusty edge strip, broken paving and manhole covers should each read differently. Uneven edges are what makes it look like Bombay.
8. **Night is strong already.** Sodium pools and dark gaps work. Add the wet-road reflections of lamps and signs, red halation on the lamps (bloom tint), and lit interiors behind half-open shutters.
