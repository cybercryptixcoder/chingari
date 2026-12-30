// Hero mood: one fixed time, light and weather for the route, chosen to hide
// the seams. "Monsoon night, just after the shower, about 7:40 pm."
// Why this one: night lets us choose what the player sees (only what we light);
// wet roads double every light and make the road ahead the brightest thing on
// screen; mist ends the view at ~90 m; sodium lamps give rhythm and a warm/cold
// split (orange pools, blue-violet shadow) that reads as cinema. Detail is only
// needed at street level, inside the pools.
import { GRADE_PRESETS } from './grade.js';
import { rng } from './rng.js';
import { mix } from './palettes.js';

export const HERO_NIGHT = {
  name: 'monsoon-night-after-rain', hour: 19.67, season: 'monsoon', rain: 0, wet: 1,
  exposure: 0.85,                              // ACES toneMappingExposure
  sky: { zenith: '#141A2E', horizon: '#2E2C45', glow: '#5A3E34', glowHeight: 0.15 }, // sodium sky-glow only in the bottom 15%
  ambient: { hemiSky: '#2B3A5C', hemiGround: '#24190F', intensity: 0.16 },        // keeps shadows blue-violet, never black
  moon: null, sun: null,
  fog: { type: 'exp2', color: '#23222F', density: 0.018,                           // ~7% visible at 90 m: the view ends in mist
    nearLampTint: '#6B4A2E', lampHaloRadius: 6 },                                  // lamp-lit fog: a soft billboard halo per lamp
  lamps: { spacing: [25, 35], height: 8.5, color: '#FF9A3C', intensity: 1.0, radius: 14, poolFalloff: 'smooth', gapLevel: 0.15, flicker: 0.06, deadChance: 0.08 },
  headlights: { color: '#FFE2B0', angleDeg: 34, range: 42, intensity: 2.2, ground: true }, // the main focus light: where you are going is brightest
  shops: { openChance: 0.45, tube: '#E4F7EA', bulb: '#FFC27A', tubeChance: 0.6, spillOnRoad: 3.5 }, // shop light spilling 3.5 m onto the road
  windows: { litChance: 0.22, tube: '#DFF5E6', bulb: '#FFC27A', curtainChance: 0.5 },     // upper floors mostly dark: they become silhouettes
  neon: { perBlock: [0, 2], colors: ['#FF3B5C', '#38E0FF', '#FFB13B', '#7CFF6B'] },
  wetRoad: { roughness: 0.14, puddleRoughness: 0.03, darken: 0.35, reflections: 'ssr-or-planar' }, // reflections of lamps stretch toward the camera
  drips: true, mistParticles: 0.3, steamFromVents: true,
  bloom: { threshold: 1.1, strength: 0.9, radius: 0.7, tint: [1.0, 0.48, 0.28] },
  grade: 'hero',
};

// Dec 30 07:04 his note: the night read as "a street to get murdered on". The hero is now a decent,
// busy street at evening blue hour. Seams hide in luminous haze and lit landmarks, not darkness.
// Late September, end of the monsoon, a shower earlier in the day, 6:55 pm (sunset ~6:38 pm):
// gold low in the west, blue overhead, lamps and shops just on, the evening crowd out.
export const HERO = {
  name: 'blue-hour-evening', hour: 18.92, season: 'monsoon-end', rain: 0, wet: 0.55, // damp road, puddles only
  exposure: 1.0,
  sky: { zenith: '#2C4A7A', mid: '#6E7FA6', horizonWest: '#F2A65A', horizonWestHigh: '#E7C08A', horizonEast: '#8A86A8', glowHeight: 0.22,
    clouds: { west: '#E89A7A', east: '#A89AB8', coverage: 0.35 } },          // broken post-monsoon cloud, under-lit salmon in the west
  sun: { elevationDeg: -3, color: null },                                       // below the horizon: no hard shadows
  afterglow: { color: '#FFB27A', intensity: 0.25, fromAzimuth: 'west', elevationDeg: 6, shadowSoftness: 'very soft' },
  ambient: { hemiSky: '#8FA6C8', hemiGround: '#5A4636', intensity: 0.9 },     // the main light: soft, blue-violet, everything readable
  fog: { type: 'exp2', color: '#A7A3B6', westTint: '#D8B08C', density: 0.010, groundMist: { height: 6, extra: 0.006 } }, // ~10% visible at 150 m; distance dissolves into LIGHT haze, never black
  lamps: { spacing: [25, 35], height: 8.5, color: '#FF9A3C', intensity: 0.6, radius: 12, warmingUp: 0.15, warmingColor: '#FF6A3C', haloRadius: 4 }, // just switched on; a few still striking pink-orange
  headlights: { color: '#FFE2B0', angleDeg: 34, range: 35, intensity: 1.0 },   // on, but no longer the key light
  shops: { openChance: 0.8, tube: '#E4F7EA', bulb: '#FFC27A', tubeChance: 0.6, spillOnRoad: 2.5 }, // evening is the busiest shopping hour
  windows: { litChance: 0.4, tube: '#DFF5E6', bulb: '#FFC27A', curtainChance: 0.5 },
  neon: { perBlock: [0, 2], colors: ['#FF3B5C', '#38E0FF', '#FFB13B', '#7CFF6B'] },
  wetRoad: { roughness: 0.32, puddleRoughness: 0.04, darken: 0.18, reflections: 'puddles-only' }, // the sky's gold and blue in the puddles
  crowd: { density: 1.6, kinds: ['office-goers walking home', 'families shopping', 'vendors lighting petromax lamps', 'boys on bicycles', 'women with jasmine in their hair at the flower stall'] },
  decentCues: ['open lit shopfronts with people at the counter', 'curtained lit windows', 'a lit shrine at a corner', 'paan stall with bulbs', 'an Irani café with its door open', 'radio music from shops'],
  bloom: { threshold: 0.95, strength: 0.45, radius: 0.65, tint: [1.0, 0.66, 0.46] },
  grade: 'bluehour',
};

// the grade preset for the night hero mood (kept for later night sections): night, cooler shadows, richer sodium, more grain and vignette
GRADE_PRESETS.bluehour = { toe: 0.05, shoulder: 0.80, contrast: 1.06, warm: 0.010, shTint: [-0.012, 0.008, 0.036], hiTint: [0.050, 0.024, -0.030], sat: 1.12, redBoost: 0.10, skyShift: 0.15, olive: 0.15, black: [0.030, 0.032, 0.046], white: [0.98, 0.93, 0.82], grain: 0.050, vignette: 0.32, haze: [0.65, 0.64, 0.71], hazeAmt: 0.12, bloom: HERO.bloom };
GRADE_PRESETS.hero = { toe: 0.07, shoulder: 0.72, contrast: 1.14, warm: 0.0, shTint: [-0.018, 0.012, 0.050], hiTint: [0.065, 0.024, -0.045], sat: 1.15, redBoost: 0.12, skyShift: 0.0, olive: 0.1, black: [0.016, 0.022, 0.036], white: [0.99, 0.90, 0.74], grain: 0.065, vignette: 0.48, haze: [0.14, 0.14, 0.19], hazeAmt: 0.05, bloom: HERO_NIGHT.bloom };

// ---- closing off side streets: period-correct blockers ----
// Each one: what it is, where it fits (districts or 'any'), when (months), size in metres, how it reads at night.
export const BLOCKERS = [
  { id: 'policeBarricade', what: 'Wooden trestles painted black and yellow, "POLICE" stencilled, a constable with a lathi under a bare bulb', fit: 'any', months: 'all', size: [6, 1.1, 0.6], night: 'one bulb on a wire, the rest dark' },
  { id: 'roadDigging', what: 'BMC road repair: trench, tar drums, sand heap, a red-white board "काम चालू आहे / WORK IN PROGRESS", kerosene lanterns with red glass', fit: 'any', months: 'Oct-May', size: [8, 1.2, 4], night: 'red lantern dots, nothing else lit' },
  { id: 'unloadingLorry', what: 'A painted public-carrier lorry backed in, tailgate down, porters with gunny sacks on their heads, handcarts', fit: ['kalbadevi', 'bhendi', 'fort', 'parel'], months: 'all', size: [2.5, 3.6, 8], night: 'a tube light on the shop it serves, lorry in silhouette' },
  { id: 'handcartJam', what: 'Three or four wooden handcarts (hath-gaadi) parked nose to tail, loaded with cloth bales or tins', fit: ['kalbadevi', 'bhendi', 'girgaon'], months: 'all', size: [6, 1.4, 4], night: 'dark, a lantern on one cart' },
  { id: 'scaffold', what: 'Bamboo scaffolding with jute and green netting across a building being repaired, planks and sand blocking the lane', fit: ['girgaon', 'lamington', 'bhendi', 'parel'], months: 'Oct-May', size: [10, 12, 2], night: 'silhouette, netting catches lamp light' },
  { id: 'pandal', what: 'Festival pandal across the lane: cloth-and-bamboo gate, light chains, loudspeakers, a crowd (festival.drawPandalGate)', fit: 'any', months: 'Aug-Oct', size: [10, 8, 4], night: 'very bright: use as a lit dead end seen from the route, a lure that can\'t be entered' },
  { id: 'shamiana', what: 'Wedding shamiana (striped tent) across the lane, tube-light chains, a brass band waiting, chairs stacked', fit: 'any', months: 'Nov-May', size: [10, 4, 12], night: 'glowing tent, music, people in silhouette' },
  { id: 'chawlGate', what: 'Iron gate of a chawl compound, closed, a watchman on a stool, a Ganesh tile above', fit: ['girgaon', 'parel', 'lamington', 'dadar'], months: 'all', size: [5, 3, 0.3], night: 'single bulb over the gate' },
  { id: 'millGate', what: 'Closed mill gate with a watchman\'s cabin and a painted mill name', fit: ['parel'], months: 'all', size: [10, 6, 2], night: 'cabin window lit' },
  { id: 'taxiRank', what: 'A rank of black-and-yellow taxis parked across a side street, drivers asleep or playing cards', fit: ['fort', 'colaba', 'dadar'], months: 'all', size: [8, 1.6, 4.5], night: 'one tube light, glint on roofs' },
  { id: 'galliGame', what: 'Day: boys playing cricket with a wicket of bricks. Night: men on stools playing carrom under a tube light', fit: ['girgaon', 'dadar', 'parel', 'lamington'], months: 'all', size: [6, 2, 6], night: 'a cold tube light pool, voices' },
  { id: 'marketSpill', what: 'Fruit and vegetable stalls spilling across the mouth of the lane, baskets, tarps', fit: ['kalbadevi', 'fort', 'dadar', 'bhendi'], months: 'all', size: [8, 2.5, 4], night: 'petromax and bulbs, a warm spill' },
];
export const monthOK = (b, m) => b.months === 'all' || (() => { const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const [a, z] = b.months.split('-').map((x) => MON.indexOf(x)); return a <= z ? m >= a && m <= z : m >= a || m <= z; })();
/** Pick a blocker for a side-street mouth. month 0..11. */
export function pickBlocker(district, month, seed = 1) {
  const r = rng(seed), ok = BLOCKERS.filter((b) => (b.fit === 'any' || b.fit.includes(district)) && monthOK(b, month));
  return r.pick(ok.length ? ok : BLOCKERS);
}

/** BMC road-repair board: red border, white ground, Marathi + English. */
export function drawRepairBoard(g, x, y, w, h) {
  g.save(); g.fillStyle = '#F2EEE2'; g.fillRect(x, y, w, h); g.strokeStyle = '#C21E1E'; g.lineWidth = h * 0.08; g.strokeRect(x + h * 0.05, y + h * 0.05, w - h * 0.1, h - h * 0.1);
  g.fillStyle = '#C21E1E'; g.textAlign = 'center'; g.font = `${h * 0.3}px "Yatra One"`; g.fillText('काम चालू आहे', x + w / 2, y + h * 0.45);
  g.fillStyle = '#16120F'; g.font = `${h * 0.18}px Teko`; g.fillText('WORK IN PROGRESS · B.M.C.', x + w / 2, y + h * 0.75); g.restore();
}
/** Black-and-yellow police trestle stripes for a barricade plank. */
export function drawBarricadePlank(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#F2C318'; g.fillRect(x, y, w, h); g.fillStyle = '#16120F';
  for (let k = -h; k < w; k += h * 1.2) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h * 0.6, y + h); g.lineTo(x + k + h * 1.2, y); g.lineTo(x + k + h * 0.6, y); g.fill(); }
  g.fillStyle = '#F2EEE2'; g.fillRect(x + w * 0.38, y + h * 0.12, w * 0.24, h * 0.76); g.fillStyle = '#16120F'; g.textAlign = 'center'; g.font = `${h * 0.62}px Teko`; g.fillText('POLICE', x + w / 2, y + h * 0.78); g.restore();
}
