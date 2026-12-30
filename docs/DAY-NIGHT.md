# Day and night in the poster scene (plan, Dec 30 2026)

His note (Dec 30, 10:03 UTC): "the day and night cycle is very important" — plan it. This is the plan; nothing here is built yet
except the evening look, which is the poster's own hour.

## The idea
The poster stays one fixed, directed view. Time moves *through* it: the same street at four painted hours, each a complete
palette, blended slowly (a full day in about 8 minutes, or pinned with `?hour=`). No realistic sun: like a sign painter
repainting the same board at different hours. Solid colours stay solid; only the light gradient, the sky, and what glows change.

| Hour | Sky (top → rooftops) | Light wash over the set | What glows | Life |
|---|---|---|---|---|
| Morning (6-9) | pale blue → peach → butter | cool, light, long blue shadows painted on the road | nothing; one tube light left on | milk cans, school children, shutters rolling up, crows busy |
| Noon (11-14) | hard cyan → white haze | flat, bright, saturation highest, little ink fade | none | most people, the cart, umbrellas, a dog asleep in shade |
| Evening (17-19), the poster | #5878AB → #7C74A8 → #AC729B → #E1705F → #F39032 → #F7A93A | warm wash from behind the hill | bulbs, train windows, a few home windows | the image he picked: crowd, kites, crows going home |
| Night (21-1) | ink blue → violet, a few stars, one moon | deep blue over everything, colours kept but darkened | every bulb string, shop interiors, 60-70% of home windows, tube lights, sodium lamp pools on the road | fewer people, a paan stall, the last local, rooftop sleepers |

## How it is built
- Each hour is a palette record: six sky stops, the wash colour (top/bottom), the ink strength, the haze colour, the glow gain,
  and the fraction of windows lit. The Picture pass already takes the sky stops and the wash as uniforms; adding the others is small.
- Window lighting needs one more vertex attribute in the Blender set: a per-window random number, so windows switch on one by
  one at dusk instead of all together (no two the same moment: his "never homogeneous").
- Bulbs and lamps already glow (alpha 0.5 in the set's colours); at night their gain rises and a halo is added in the post pass.
- People and the train timetable read the hour: the train comes more often in the morning and evening peaks.
- Sound follows the hour: morning birds and milk-van bells, noon horns, evening crowd, night crickets and a distant radio.

## Order of work (after the poster matches his image)
1. Palette records for the four hours and the blend, with `?hour=`. **Built Dec 30 (round 24):** src/poster/hours.js holds the four records; `?hour=H` pins an hour (0-24), `?daycycle` turns a whole day in 8 minutes from the evening. With neither, the page is the poster's evening exactly as before. Night adds hard little stars and a flat moon. Picture of all four: docs/design/four-hours-r1.png.
2. Per-window random attribute and switching windows on at dusk.
3. Night halos, sodium pools on the road, stars and moon.
4. Hour-aware life and sound.
