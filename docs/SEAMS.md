# Hiding the seams (Dec 30, 2026)

Shrek's ask (04:40 UTC): stop adding tech and use game trickery so you can't find the flaws. No open world, one long varied route through the real map, narrower streets, a tighter frame, and one lighting mood that pulls the eye down the road. Physics comes last.

## What driving and linear games do

- **One path, no visible walls.** Uncharted, the Need for Speed and Burnout city tracks, and Forza Horizon's street races all run on a real-looking city but close every side road with something that belongs there: barriers, parked trucks, crowds, roadworks, a dead end. The wall you hit is a row of parked cars, never an invisible plane in open road.
- **Light only where you should go.** Darkness and fog end the view. The lit road ahead is the brightest thing on screen, and side streets fall into darkness a few metres in. Mark Brown's Game Maker's Toolkit episode on Uncharted's guidance (light, colour and leading lines instead of a compass) is the usual reference.
- **Lures at the end of each straight.** Something lit at the end of a straight, like a cinema front or a café, pulls the player on. Bends onto a terminating facade hide what's beyond.
- **A low, close chase camera** with a narrow field of view at rest that widens with speed (the "FOV kick"), plus a vignette, so the frame closes round the road. Formula Fusion's developers describe pulling the camera back while zooming in as you speed up, so the car stays the same size on screen.
- **Speed cues at the sides.** Thin things passing close in the middle distance (lamp posts, poles, parked cars) give speed more than raw velocity does. Detail goes where the player lingers (the first 40 m and inside the light pools), not into the distance.
- **Motion blur isn't the answer.** A Disney Research study found that simulated motion blur did not improve the player experience in a racing game, so we lean on framing and props instead.

Sources:
- [Formula Fusion: nailing the feeling of fast (Unreal Engine)](https://www.unrealengine.com/developer-interviews/how-formula-fusion-nailed-the-feeling-of-fast)
- [Simulated motion blur does not improve player experience in racing game (Disney Research, MIG 2013)](https://studios.disneyresearch.com/2013/11/06/simulated-motion-blur-does-not-improve-player-experience-in-racing-game/)
- [Invisible wall (Wikipedia)](https://en.wikipedia.org/wiki/Invisible_wall)
- [Why Nathan Drake doesn't need a compass (Game Maker's Toolkit)](https://amara.org/subtitles/xwcncEJkgSYU/en/2/download/Why%20Nathan%20Drake%20Doesnt%20Need%20a%20Compass%20%20Game%20Makers%20Toolkit.en.txt)
- The design stream's mood spec: docs/design/HERO-MOOD.md and src/design/heromood.js

## What Chingari does now

- **The course** (tools/route.mjs writes data/map/route.json): 9.7 km from Colaba Causeway through Wellington Circus, Fort's lanes, Hornby Road past VT, Crawford Market, Kalbadevi and Girgaum to Grant Road. The routing prefers the narrow old streets and keeps off wide arterials and flyovers. Re-run `node tools/route.mjs` to change the stops.
- **The corridor** (src/course.js): the drivable road is the middle 6.2 to 8.6 m of the real street. Its edges are filled with parked kaali-peeli taxis and Ambassadors, handcarts, and stalls with a tarp and a bulb or tube light. You slide along the edge like a kerb of parked cars.
- **214 side streets closed**, each 6 to 12 m in, with the design stream's period blockers picked by district and month (July): police trestles with a constable and a bulb, a lorry being unloaded, a handcart jam, a taxi rank, a chawl gate with a watchman, carrom under a tube light, and market stalls spilling across. A police barricade closes each end of the course.
- **Lamps only on the course**, every 25 to 35 m, some dead for dark gaps, each with a soft halo in the wet air. The rest of the city is unlit.
- **Traffic drives the course** both ways, keeping left, so nothing wanders into a closed street.
- **The hero mood** (default): a monsoon night just after the shower, 7:40 pm, with a wet mirror road, mist that ends the view at about 90 m, a violet ambient, the design's hero grade with a heavy vignette, and headlights as the key light.
- **The camera** sits lower and closer (5.9 m back, 1.95 m up) with a 52° view that widens by up to 12° with speed.

URL switches: `?free=1` gives the old open city, `?mood=weather` the changing weather and time, `?s=metres` starts that far along the course, and `?at=lat,lon` starts at the nearest point on it.
