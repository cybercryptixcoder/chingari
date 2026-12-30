// Baked textures: the facade atlas and the road surface are painted in code
// (map.js, street.js, the design stream's painters), which takes several
// seconds of the player's CPU. tools/bake.mjs runs that painting once and
// saves the results in assets/baked/; the game loads those images instead,
// and paints them itself only if they are missing (or with ?bake=1).
export const BAKED = {};
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
export async function loadBaked() {
  if (new URLSearchParams(location.search).get('bake') === '1') return false;
  try {
    const meta = await (await fetch('./assets/baked/baked.json')).json();
    const [atlas, lit, depth, aAlb, aRough, aNorm, aWet] = await Promise.all(['atlas.jpg', 'atlas_lit.png', 'atlas_depth.png', 'asphalt.jpg', 'asphalt_rough.png', 'asphalt_normal.png', 'asphalt_wet.png'].map((f) => load('./assets/baked/' + f + '?v=' + meta.v)));
    BAKED.atlas = { atlas, lit, depth }; BAKED.asphalt = { albedo: aAlb, rough: aRough, normal: aNorm, wet: aWet, avg: meta.asphAvg };
    return true;
  } catch (e) { return false; }
}
