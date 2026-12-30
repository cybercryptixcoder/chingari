# Hero mood: hiding the seams

Shrek's direction (Dec 30 2026, 04:40 UTC): stop being open world. Take one path through the real map. Tighten the view the way racing games do, without the player feeling fenced in. Nail one lighting setup first. Use fog, darkness, night and bloom so the eye stays on the road and the flaws fall away.

Code: `src/design/heromood.js`:
- `HERO`, the whole recipe as data;
- `GRADE_PRESETS.hero`;
- `BLOCKERS` and `pickBlocker()`;
- `drawRepairBoard()` and `drawBarricadePlank()`.

Preview: `previews/g06-hero-before-after.png`. It's the same frame with focus and the hero grade only. The lighting below would do far more in the engine.

## 0. CHANGED Dec 30 07:04: blue-hour evening is now the hero

Shrek's words: the night "looks like it's a street to get murdered on... I still want it to be looking like a decent street... late evening... the sky is also in its golden blue hour."

**The hero is now late September, end of the monsoon, 6:55 pm, about 15 minutes after sunset.** The data is `HERO` in heromood.js. The night recipe below is kept as `HERO_NIGHT` for later night stretches.

| Part | Setting |
|---|---|
| Sky | Zenith #2C4A7A, mid #6E7FA6. West horizon glows gold (#F2A65A to #E7C08A) up to ~22% of sky height; east horizon is lavender #8A86A8. Broken cloud (35%) under-lit salmon #E89A7A in the west, lavender #A89AB8 in the east. |
| Sun | 3° below the horizon: no hard shadows. A soft afterglow fill from the west, #FFB27A at 0.25, 6° up. |
| Ambient | The main light now. Hemisphere sky #8FA6C8, ground #5A4636, 0.9. Everything readable, shadows soft blue-violet. |
| Exposure | 1.0. |
| Fog | FogExp2 #A7A3B6 (warmer #D8B08C toward the west), density 0.010 (~10% visible at 150 m), plus thicker ground mist below 6 m. **Distance dissolves into light haze, never into black.** This is what hides the seams now. |
| Street lamps | Just switched on: sodium #FF9A3C at 0.6× night strength, halos ~4 m. About 15% still warming up, glowing pink-orange #FF6A3C. Accents, not the key light. |
| Shops | 80% open: evening is the busiest shopping hour. Tube and bulb light spills 2.5 m. |
| Windows | 40% lit, half curtained. |
| Headlights | On, low beam, 35 m. Not the key light. |
| Road | Damp from an earlier shower. Puddles only (roughness 0.04) reflect the gold and blue sky; the rest at 0.32. |
| People | Crowd density 1.6× the base: office-goers walking home, families shopping, vendors lighting petromax lamps, boys on bicycles, the flower stall. |
| Decent-street cues | Open lit shops with people at the counter, curtained lit windows, a lit corner shrine, a paan stall with bulbs, an Irani café with its door open, radio from shops. |
| Bloom | Threshold 0.95, strength 0.45, radius 0.65, tint [1, 0.66, 0.46]. |
| Grade | `GRADE_PRESETS.bluehour`: teal-blue shadows, gold highlights, cream whites, sat 1.12, vignette 0.32, grain 0.05. |

The route craft and side-street blockers below still apply, with two changes:
- Side streets fade into haze instead of darkness.
- The lures at the end of each straight are landmarks against the gold sky: a lit cinema, a temple, a clock tower or a lit café.

Swatch: `previews/d25-bluehour.png`.

## 1. (Night, kept as HERO_NIGHT) The one mood: monsoon night, just after the shower, about 7:40 pm

Why this one:
- **Night means we choose what exists.** Only what we light is seen. Upper floors fall into silhouette, so detail is needed only at street level, inside the light.
- **Wet roads double every light.** Lamps, shop tube lights, neon and tail lights stretch toward the camera, so the road ahead becomes the brightest, richest part of the frame.
- **Mist ends the view at about 90 m.** No skyline to check, no far end of a street to inspect, and the streamed map edge is never seen.
- **Sodium orange against blue-violet shadow** is the cinema look. Warm pools and cool dark gaps give rhythm and pull the eye forward from pool to pool.

## 2. The lighting recipe (numbers in HERO)

| Part | Setting |
|---|---|
| Exposure | ACES 0.85. Target average frame luminance ~0.12. The top 2% of pixels are lamps, neon, headlights and wet reflections. |
| Sky | Zenith #141A2E to horizon #2E2C45, with sodium sky-glow #5A3E34 only in the bottom 15%. No moon or sun. |
| Ambient | Hemisphere, sky #2B3A5C, ground #24190F, 0.16. Shadows go blue-violet, never pure black. |
| Fog | FogExp2 #23222F, density 0.018 (~7% visible at 90 m). A soft halo billboard of radius ~6 m around every lamp, tinted #6B4A2E: lamp-lit mist. |
| Street lamps | Sodium #FF9A3C, every 25–35 m, 8.5 m high, radius 14 m with smooth falloff. The gaps between pools fall to 0.15. 6% flicker, 8% dead. Only along the route. |
| Headlights | The key focus light: #FFE2B0, 34° cone, 42 m range, strong, lighting the road ahead. |
| Shops | 45% open. Tube light #E4F7EA (60%) or bulb #FFC27A spills 3.5 m onto the road. Shutters down on the rest. |
| Windows | Only 22% lit, half with curtains. Upper floors mostly dark silhouettes. |
| Neon | 0–2 per block, in shop and cinema colours. |
| Wet road | Roughness 0.14, puddles 0.03, albedo 35% darker. Lamp reflections via SSR or a planar mirror for puddles. |
| Life | Drips from chajjas, light mist particles, steam from a tea stall or a drain. |
| Bloom | Threshold 1.1, strength 0.9, radius 0.7, wide mips tinted for red-orange halation. |
| Grade | `GRADE_PRESETS.hero`: deeper print blacks, teal-violet shadows, amber highlights, vignette 0.48, grain 0.065. |

## 3. Game tricks for one path (what games and films do)

- **Light the path, not the world.** Every lamp and lit shop is on the route. Side streets get no lamps beyond 8–10 m, just one far bulb at most, so they read as places, not invitations. The player's eye follows light.
- **Terminating vistas.** Bend the route every 150–300 m so each straight ends on a building face, never an open distance. Put a "lure" at the end of each straight to pull the eye forward: a neon cinema front, a lit pandal, a bright Irani café. Theme parks call these "weenies".
- **Leading lines** converge on the vanishing point down the route: lamp rhythm, kerb lines, overhead wires, bunting and the edge of awnings.
- **Narrow streets:** 7–10 m wall to wall in the old city. Stalls, parked cars and people in the outer 1.5 m narrow the driving line further, so the road reads busy, not empty.
- **Camera:** FOV 55–60° (not 75). Low and close behind the car, with a slight lag on turns. Mild speed-based FOV widening only when fast.
- **Soft walls:** the edges are kerbs, handcarts, parked taxis and crowds, not invisible walls. Leaving the route should feel like the street is full, not like a fence. Physics comes later, but the props come now.
- **Detail budget:** spend it inside the first 40 m and inside light pools. Everything beyond is silhouette and fog.

## 4. Closing off side streets (period-correct)

Use `pickBlocker(district, month, seed)` at each side-street mouth, 6–12 m in. Then let the dark do the rest.

| Blocker | Fits | When | Reads at night as |
|---|---|---|---|
| Police trestles, black and yellow, "POLICE", a constable with a lathi | anywhere | all year | one bulb on a wire |
| BMC road digging: trench, tar drums, sand, the "काम चालू आहे" board, red kerosene lanterns | anywhere | Oct–May | red lantern dots |
| Public-carrier lorry backed in, porters with sacks | Kalbadevi, Bhendi, Fort, Parel | all year | silhouette, one tube light |
| Handcarts nose to tail with bales or tins | Kalbadevi, Bhendi, Girgaon | all year | a lantern on one cart |
| Bamboo scaffolding with jute and green net | Girgaon, Lamington, Bhendi, Parel | Oct–May | netting catches lamp light |
| Festival pandal across the lane | anywhere | Aug–Oct | very bright: a lure you can't enter |
| Wedding shamiana with band, tube-light chains | anywhere | Nov–May | glowing tent, music |
| Chawl compound gate, closed, watchman | Girgaon, Parel, Lamington, Dadar | all year | bulb over the gate |
| Closed mill gate with watchman's cabin | Parel | all year | cabin window lit |
| Taxi rank across the lane | Fort, Colaba, Dadar | all year | tube light, glints on roofs |
| Carrom under a tube light (cricket by day) | Girgaon, Dadar, Parel, Lamington | all year | a cold pool of light, voices |
| Market stalls spilling across the mouth | Kalbadevi, Fort, Dadar, Bhendi | all year | petromax lamps and bulbs |

The hero is monsoon (July), so the eligible blockers are: police, lorry, handcarts, chawl gate, mill gate, taxi rank, carrom and market. Digging and scaffolding pause in the rains, which is period-correct.
