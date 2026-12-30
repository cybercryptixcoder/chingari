# Chingari weather and seasons

Code: `src/design/seasons.js` (`SEASONS`, `seasonFor(month, day)`, `drawKandil`, `drawBunting`)
and `src/design/monsoon.js` (wet colours, soak overlay, tarps, umbrellas). Preview:
`previews/d16-seasons.png`. Climate notes are general knowledge of Bombay's weather; specifics
marked in code are to verify.

| Season | When | Sky and light | Haze | Clouds | Street props | Grade |
| --- | --- | --- | --- | --- | --- | --- |
| Winter | Dec–Feb | low golden sun, pale grey-blue sky | brown-grey, dense (×1.6), morning mist | thin cirrus | caps and shawls on elders; kandils linger into early Jan | +250 K, blacks lifted warm |
| Summer | Mar–May | harsh white sun, bleached colours | dusty cream (×1.0), heat shimmer off the road | fair cumulus | sugarcane and gola carts busy, awnings fully out, handkerchiefs on heads | saturation 0.92, slight bleach |
| Pre-monsoon | late May – early June | bruised violet-grey sky with glare under towering cumulus | ×1.3 | towering cumulus, anvils | tarps being tied, plastic on roofs, umbrella sellers, gusts lifting dust and paper | contrast 1.12, saturation 1.08 |
| Monsoon | mid June – Sept | low grey cloud, rain in bursts with 3–15 min lulls | grey veil (×2.2) | nimbostratus | umbrellas, tarps, soaked posters, puddles, Ganpati pandals Aug–Sep | saturation 0.8 except enamel reds/yellows; cyan-green shadows |
| October | Oct–Nov | clear washed air, strong sun ("October heat") | light (×0.7) | broken cumulus | Diwali: akash kandils from balconies, diya rows on ledges at night, marigold torans over shops, fresh repaints (wear ≈ 0.1) | saturation 1.12, warm |

Climate system suggestion for the build: drive the season from an in-game date that advances
(e.g. one game day per real minute), pick weather within the season by a seeded random walk
(monsoon: rain bursts and lulls; pre-monsoon: building clouds through the afternoon, a first storm
at dusk), and keep N as a manual override.
