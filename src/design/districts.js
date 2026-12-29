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
