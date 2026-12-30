# Poster style (quick reference)
The full spec, with layer contents and his reasoning, is in **NORTH-STAR.md**. The constants for code are in **src/design/poster.js**: the composition, named solid palettes per element, ink and hatching, how the light gradient is applied, wear and rust, the emboss pass, and the tin frame.

## Light gradient: how it's applied
- **Overall warm wash:** applied by screen height (soft light, stronger near the top, where the sunset sits behind the city).
- **Deep-street haze:** applied by depth along the street, from 20 to 80 m, up to 30%. It's the only haze in the scene.
- **Far tiers:** lifted in value per layer (L5 by 6%, L6 by 16%, toward #F2B88A), never blurred.
- **Glows:** added on top of the flat render (bulbs, shops, windows, the spark).

## Post order
Flat render, then ink outlines (inverted hull plus a screen-space edge pass), then hatching, then the light gradient and glows, then wear and rust, then emboss with metal grain and sheen, then the tin frame.
