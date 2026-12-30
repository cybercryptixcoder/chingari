# One scene, handcrafted (Dec 30 2026, proposal waiting on Shrek)

His direction (09:58): view A, the car drives toward the city wall. One small world, literally handcrafted, with no compromise on quality. One design language that sticks (not paper cut-out). Fewer layers and a narrower view are fine. Everything is directed: the world itself draws the eye (no arrows, no spotlights). Every surface is tactile: grain and roughness. It should be full of little discoveries. Use Blender where it gives better quality, including a really good Ambassador.

## Reference board (reference only, never shipped)
The board is `progress/M1-reference-board.png` in project files. The images are not committed here, because they belong to others.
1. Kentucky Route Zero: depth from value alone, dark near and pale far. https://store.steampowered.com/app/231200/
2. Tunic: a small world, chunky soft shapes, lavender shadows. https://store.steampowered.com/app/553420/
3. Season: one local colour plus a painted shadow tint per material, and "getting rid of details rather than adding them". https://www.unrealengine.com/en-US/tech-blog/creating-the-illustrative-look-of-season-using-unreal-engine
4. Behind the Frame: hand-painted walls, ordinary objects made lovingly. https://store.steampowered.com/app/1634150/
5. Venba: grainy brush texture, Indian warmth. https://store.steampowered.com/app/1491670/
6. Tchia: saturated and chunky, a real place told with affection. https://store.steampowered.com/app/1496590/
7–9. Raghubir Singh, Bombay 1977–93 (Kemp's Corner flyover; Crawford Market; VT with a bubble seller). https://www.stirworld.com/see-features-life-in-bombay-through-the-lens-of-raghubir-singh-at-jhaveri-contemporary
10. Hand-painted sign photographed by Pooja Saxena (bevelled brush letters, enamel on tin). https://bl.ag/indian-sign-painting-a-typeface-designers-take-on-the-craft/
11. Ambassador taxis (form and chrome). https://en.wikipedia.org/wiki/File:Kolkata_Taxi_by_Piyal_Kundu.jpg

## Three candidate languages
**A. Signboard (my pick).** Bombay as if one of its own sign-painters painted it on tin, plaster and wood.
- **Material feel:** every surface is a painted object, such as an enamel sheet, a limewashed wall or a varnished plank.
- **Palette:** a few strong local colours per material, with a painted shadow tint (lavender and indigo, never grey). There is no black.
- **Light:** warm key light from bulbs and a low sun disc. Shade is a flat tint shift, as in Season, with a soft rim on edges.
- **How texture shows:** brush-stroke grain that follows each surface's direction, bevel highlights on edges like painted letters, chips on corners and ledges, and a paper grain over everything.
- **Why it fits:** it grows out of Bombay's own craft, so it can't be mistaken for Vox or anyone else, and it's tactile by nature.

**B. Clay toybox.** A chunky miniature, like Tunic or Tchia: soft bevels, matte clay or gouache, a gentle tilt-shift.
- **What we'd gain:** it's very charming.
- **Why I didn't pick it:** it drifts toward "cute" and loses Bombay's grit and its signs.

**C. Theatre flats.** Strong silhouettes and value-stacked depth with coloured stage light, like Kentucky Route Zero.
- **What we'd gain:** depth reads very clearly.
- **Why I didn't pick it:** it has little texture, and he asked for grain and roughness.

## The scene (single view, camera behind the Ambassador)
Five layers, near to far:
- **L0, the street:** the car, a handcart, a tea stall, people spilling onto the road (no pavement).
- **L1, two street fronts** framing the road: a chawl and a corner shop row with painted signs, bulb strings and a cinema hoarding.
- **L2, the railway bridge:** it crosses the whole frame. The road dips under it and turns left out of view (the foot of the L).
- **L3, the climbing city on the slope above:** chawls stacked up the hill, water tanks, laundry, a temple dome, a mill chimney.
- **L4, the painted dusk sky:** sun disc behind the chimney, kites, crows.

Hero moments (each is directed: the world reacts first, so the eye goes there by itself):
1. **The intro:** the signboard drops in on chains, the chains snap, and the camera follows it down into the street (storyboard L3).
2. **The train, about every 40 s:**
   - Before it arrives, the overhead wire hums and throws a blue spark (a *chingari*), crows lift off the bridge and heads on the street turn.
   - As it passes, its lit windows sweep strips of light over the street and the car, and the tea-stall fire flares in the draught.
3. **Lights on:** the bulb strings come on in a ripple, starting at the temple and running down the hill to the street.
4. **The kite fight:** one kite is cut and drifts down onto the car's bonnet.

Small things to discover:
1. A dabbawala's bicycle with a crate of tiffins.
2. A bubble seller blowing one giant soap bubble.
3. Chai poured from arm's height.
4. A parrot astrologer whose parrot picks a card.
5. A half-painted cinema hoarding, with the painter still on the scaffold (invented film).
6. A cow asleep on the divider.
7. A red sari on a chawl line that someone pulls in when the train comes (soot).
8. Cricket commentary from a kirana radio.
9. Numbers painted on the rooftop water tanks.
10. A footpath barber with a mirror nailed to the wall.
11. Gully cricket; the ball rolls into the road.
12. Pigeons at a kabutarkhana.
13. A ghost sign fading under a newer painted ad.
14. On the Ambassador: lemon and chillies on the bumper, a dashboard idol, a cassette on the seat.
15. Commuters hanging out of the train door, one waving.
16. Rangoli at a doorway.

Every brand, film and shop is invented. The car is built in Blender (build stream). Shaders follow the Signboard rules once the language is approved.

## His build notes (Dec 30 10:03, his words in short)
- **Sound design matters.** You hear the train far off, then it passes by. The ground rumbles, and the camera and ground shake a little. Sound should lead the eye the same way the world does: the train is heard before it's seen.
- **Day and night cycle:** plan it from the start. It changes the whole city: which windows and bulbs are lit, the sky, the shadow tints, who is on the street and which stalls are open.
- **Don't drown the viewer:** a mass of hundreds of houses gives the eye nothing to look at. Keep a few clear focal points per moment.
- **Dense but never homogeneous:** the New York lesson. Every building, every light, every rooftop and every inch is different. Never take one thing and repeat it a hundred times. Each building gets its own silhouette, its own signs and its own wear, and each light its own colour, warmth and flicker.
- **Intro board:** he prefers the Chingari board already in the game over the one in the storyboard (L3). Keep the in-game board design for the intro drop.
