// Real-map lookup: which design district a point of 1980s Bombay belongs to.
// Centroids are approximate (from memory, ±300 m); prefer OSM place names via
// styleForName(), and fall back to the nearest centroid via districtAt().
// See docs/design/MAP.md for what each style means.
export const NEIGHBOURHOODS = [
  { name: 'Colaba', lat: 18.915, lon: 72.826, style: 'colaba' },
  { name: 'Fort', lat: 18.932, lon: 72.834, style: 'fort' },
  { name: 'Kala Ghoda', lat: 18.928, lon: 72.832, style: 'fort' },
  { name: 'Ballard Estate', lat: 18.935, lon: 72.840, style: 'fort' },
  { name: 'Churchgate', lat: 18.934, lon: 72.826, style: 'marine' },
  { name: 'Marine Lines', lat: 18.946, lon: 72.824, style: 'marine' },
  { name: 'Kalbadevi', lat: 18.948, lon: 72.829, style: 'kalbadevi' },
  { name: 'Zaveri Bazaar', lat: 18.950, lon: 72.833, style: 'kalbadevi' },
  { name: 'Bhuleshwar', lat: 18.952, lon: 72.826, style: 'kalbadevi' },
  { name: 'Girgaum', lat: 18.955, lon: 72.815, style: 'girgaon' },
  { name: 'Chowpatty', lat: 18.954, lon: 72.812, style: 'girgaon' },
  { name: 'Bhendi Bazaar', lat: 18.957, lon: 72.833, style: 'bhendi' },
  { name: 'Dongri', lat: 18.960, lon: 72.837, style: 'bhendi' },
  { name: 'Grant Road', lat: 18.963, lon: 72.819, style: 'lamington' },
  { name: 'Lamington Road', lat: 18.964, lon: 72.822, style: 'lamington' },
  { name: 'Tardeo', lat: 18.970, lon: 72.812, style: 'lamington' },
  { name: 'Byculla', lat: 18.977, lon: 72.833, style: 'bhendi' },
  { name: 'Malabar Hill', lat: 18.955, lon: 72.799, style: 'marine' },
  { name: 'Mahalaxmi', lat: 18.983, lon: 72.818, style: 'parel' },
  { name: 'Worli', lat: 19.005, lon: 72.816, style: 'parel' },
  { name: 'Parel', lat: 19.000, lon: 72.840, style: 'parel' },
  { name: 'Lalbaug', lat: 18.993, lon: 72.836, style: 'parel' },
  { name: 'Dadar', lat: 19.018, lon: 72.844, style: 'dadar' },
  { name: 'Shivaji Park', lat: 19.028, lon: 72.838, style: 'dadar' },
  { name: 'Mahim', lat: 19.041, lon: 72.842, style: 'bhendi' },
  { name: 'Bandra', lat: 19.055, lon: 72.835, style: 'bandra' },
];
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
const ALIASES = { girgaon: 'Girgaum', mumbadevi: 'Bhuleshwar', chorbazaar: 'Bhendi Bazaar', mohammedaliroad: 'Bhendi Bazaar', nagpada: 'Byculla', kamathipura: 'Grant Road', prabhadevi: 'Dadar', elphinstone: 'Parel', matunga: 'Dadar', cuffeparade: 'Colaba', nariman: 'Churchgate', cumballahill: 'Malabar Hill', kempscorner: 'Tardeo', breachcandy: 'Malabar Hill', mazgaon: 'Byculla', sewri: 'Parel', curreyroad: 'Lalbaug', chinchpokli: 'Lalbaug' };

/** OSM place / suburb / neighbourhood name → style key, or null. */
export function styleForName(name) {
  if (!name) return null; const n = norm(name);
  const hit = NEIGHBOURHOODS.find((h) => n.includes(norm(h.name)));
  if (hit) return hit.style;
  for (const [k, v] of Object.entries(ALIASES)) if (n.includes(k.replace(/ /g, ''))) return NEIGHBOURHOODS.find((h) => h.name === v).style;
  return null;
}
/** Nearest-centroid style, with nextWeight so districts fade into each other over ~400 m. */
export function districtAt(lat, lon) {
  const d = NEIGHBOURHOODS.map((h) => ({ h, d: Math.hypot((lat - h.lat) * 111, (lon - h.lon) * 105) })).sort((a, b) => a.d - b.d);
  const [a, b] = d, t = Math.min(1, Math.max(0, (b.d - a.d) / 0.4));
  return { style: a.h.style, name: a.h.name, next: b.h.style, nextWeight: 0.5 - t * 0.5 }; // nextWeight: chance (0..0.5) to dress a building in the neighbouring style
}

// Building dress per style, for Overture footprints with no height.
// floors: [min, max]; roof: 'flat' | 'tile' (Mangalore tiles, gabled) | 'sawtooth' (mill sheds);
// facade: which texture/generator family; wash: plaster colour pool; balcony: rail type.
// Period guesses from the design research (verify against photos per area).
export const BUILDING_DRESS = {
  fort:      { floors: [3, 6], roof: ['flat'], facade: ['gothic', 'stone', 'arcade'], wash: ['#D2B07E', '#C9A36B', '#BFB6A3', '#E2D6BE'], balcony: 'cast-iron', groundFloor: 'arcade' },
  colaba:    { floors: [3, 5], roof: ['flat', 'tile'], facade: ['arcade', 'plaster'], wash: ['#E7D9C2', '#D9C7A8', '#C9D6CF', '#E3C9B8'], balcony: 'cast-iron', groundFloor: 'arcade' },
  marine:    { floors: [4, 7], roof: ['flat'], facade: ['deco'], wash: ['#EAD9C0', '#E3D3D6', '#D6E2DA', '#F0E2B8', '#DCD8E8'], balcony: 'ship-rail', groundFloor: 'gate' },
  kalbadevi: { floors: [3, 5], roof: ['tile', 'flat'], facade: ['timber', 'plaster'], wash: ['#C9B48F', '#D1A98A', '#B7A6C2', '#B9C4B0', '#CDBB9A'], balcony: 'carved-wood', groundFloor: 'shops' },
  girgaon:   { floors: [2, 4], roof: ['tile', 'tile', 'flat'], facade: ['chawl', 'plaster'], wash: ['#A9B9C6', '#C9D6CF', '#E2D6BE', '#D9C7A8', '#B9C4B0'], balcony: 'gallery-wood', groundFloor: 'shops' },
  lamington: { floors: [3, 5], roof: ['flat', 'tile'], facade: ['chawl', 'plaster', 'cinema'], wash: ['#CDBB9A', '#D1A98A', '#B7A6C2', '#A9B9C6'], balcony: 'gallery-iron', groundFloor: 'shops' },
  bhendi:    { floors: [3, 5], roof: ['flat'], facade: ['arched', 'plaster'], wash: ['#B9C4B0', '#CFE0DA', '#E2D6BE', '#C9D6CF', '#D6E2DA'], balcony: 'deep-arched', groundFloor: 'shops' },
  parel:     { floors: [2, 4], roof: ['flat', 'sawtooth'], facade: ['mill', 'chawl'], wash: ['#8F8A80', '#A39E92', '#B9B2A2', '#C9BFA8'], balcony: 'gallery-iron', groundFloor: 'wall' },
  dadar:     { floors: [3, 6], roof: ['flat'], facade: ['deco', 'plaster'], wash: ['#E2D6BE', '#D6E2DA', '#EAD9C0', '#C9D6CF'], balcony: 'ship-rail', groundFloor: 'shops' },
  bandra:    { floors: [1, 3], roof: ['tile', 'flat'], facade: ['cottage', 'plaster'], wash: ['#F0E2B8', '#C9D6CF', '#E3C9B8', '#D6E2DA', '#FFFFFF'], balcony: 'porch', groundFloor: 'porch' },
};
/** Pick a deterministic dress for one footprint. Bigger footprints get more floors; sawtooth only on large mill sheds. */
export function dressBuilding(style, areaM2, seed) {
  const d = BUILDING_DRESS[style] || BUILDING_DRESS.girgaon;
  let a = (seed >>> 0) || 1; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  const big = Math.min(1, Math.max(0, (areaM2 - 80) / 800));
  const floors = Math.round(d.floors[0] + (d.floors[1] - d.floors[0]) * (0.5 * big + 0.5 * r()));
  let roof = d.roof[Math.floor(r() * d.roof.length)];
  if (roof === 'sawtooth' && areaM2 < 1500) roof = 'flat';
  return { floors, floorHeight: 3.2 + r() * 0.5, roof, facade: d.facade[Math.floor(r() * d.facade.length)], wash: d.wash[Math.floor(r() * d.wash.length)], balcony: d.balcony, groundFloor: d.groundFloor };
}
