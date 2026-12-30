// Builds the course: one long, varied drive through the real map, from Colaba Causeway north through
// Fort, past VT and Crawford Market, through Kalbadevi and Girgaum to Grant Road. Writes data/route.json:
//   pts:   the centre line, [x, z] metres from the map origin (Flora Fountain)
//   w:     the road's width at each point (from the map)
//   names: [index, name] wherever the road's name changes
//   sides: every road that leaves the course, [x, z, dirX, dirZ, width] at the mouth of the side street,
//          so the game can close it off with something that belongs there (a parked lorry, a barricade, a crowd)
// Run: node tools/route.mjs
import fs from 'fs';
const DIR = new URL('../data/map/', import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL('index.json', DIR)));
const [lat0, lon0] = index.origin, MX = 111320 * Math.cos(lat0 * Math.PI / 180), MZ = 110574, R = index.region;
const toXZ = (lat, lon) => [(lon - lon0) * MX, -(lat - lat0) * MZ];
// the stops the drive passes through, in order
const WAY = [
  ['Colaba Causeway', 18.9142, 72.8265], ['Regal Circle', 18.9238, 72.8318], ['Kala Ghoda', 18.9283, 72.8318],
  ['Flora Fountain', 18.9322, 72.8317], ['Hornby Road', 18.9372, 72.8347], ['VT', 18.9402, 72.8356],
  ['Crawford Market', 18.9468, 72.8343], ['Kalbadevi Road', 18.9478, 72.8290], ['Girgaum', 18.9530, 72.8205],
  ['Grant Road', 18.9628, 72.8155],
];
// prefer the narrow, busy old streets; keep off the wide arterials and the service lanes
const COST = { residential: 1.0, living_street: 1.1, tertiary: 1.0, secondary: 1.1, unclassified: 1.2, unknown: 1.3, primary: 1.8, trunk: 4, service: 4, motorway: 80 };
const nodes = new Map(), key = (p) => Math.round(p[0]) + ',' + Math.round(p[1]);
const grid = new Map(); // ends that meet within 1.5 m are one junction: the map's segments don't always share exact points
const node = (p) => {
  const gx = Math.floor(p[0] / 1.5), gz = Math.floor(p[1] / 1.5);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const n of grid.get((gx + a) + ',' + (gz + b)) || []) if (Math.hypot(n.x - p[0], n.z - p[1]) < 1.5) return n;
  const n = { k: key(p) + '#' + nodes.size, x: p[0], z: p[1], e: [] }; nodes.set(n.k, n); const gk = gx + ',' + gz; if (!grid.has(gk)) grid.set(gk, []); grid.get(gk).push(n); return n;
};
const names = [];
for (const [i, j] of index.regions) {
  if (!fs.existsSync(new URL(`r_${i}_${j}.json`, DIR))) continue;
  const d = JSON.parse(fs.readFileSync(new URL(`r_${i}_${j}.json`, DIR))), ox = i * R, oz = j * R;
  for (const [cls, ni, w, enc] of d.r) {
    if (cls === 'motorway') continue;
    const pts = []; for (let k = 0; k < enc.length; k += 2) pts.push([ox + enc[k] / 10, oz + enc[k + 1] / 10]);
    const name = d.n[ni] || '';
    for (let k = 0; k + 1 < pts.length; k++) {
      const a = node(pts[k]), b = node(pts[k + 1]); if (a === b) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z), c = len * (COST[cls] || 1.5) * (/flyover|bridge|setu/i.test(name) ? 40 : 1);
      a.e.push({ to: b, c, len, w, cls, name }); b.e.push({ to: a, c, len, w, cls, name });
    }
  }
}
// the main street network: the biggest connected piece (stray footpaths and courtyards are left out)
let main = new Set(); { const done = new Set(); for (const s of nodes.values()) { if (done.has(s)) continue; const comp = new Set([s]), st = [s]; done.add(s); while (st.length) { const n = st.pop(); for (const e of n.e) if (!done.has(e.to)) { done.add(e.to); comp.add(e.to); st.push(e.to); } } if (comp.size > main.size) main = comp; } }
const nearestNode = (x, z) => { let best = null, bd = 1e9; for (const n of main) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } return best; };
function path(A, B, used) { // Dijkstra with a binary heap; nodes already on the course cost a lot, so the drive doesn't double back
  const dist = new Map([[A, 0]]), prev = new Map(), H = [[0, A]];
  const push = (it) => { H.push(it); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
  while (H.length) {
    const [d, n] = pop(); if (n === B) break; if (d > dist.get(n)) continue;
    for (const e of n.e) { const nd = d + e.c * (used.has(e.to.k) && e.to !== B ? 30 : 1); if (nd < (dist.get(e.to) ?? 1e18)) { dist.set(e.to, nd); prev.set(e.to, [n, e]); push([nd, e.to]); } }
  }
  const out = []; let n = B; while (n !== A) { const pe = prev.get(n); if (!pe) return null; out.push([n, pe[1]]); n = pe[0]; } return out.reverse();
}
const stops = WAY.map(([nm, la, lo]) => { const [x, z] = toXZ(la, lo); return nearestNode(x, z); });
const used = new Set([stops[0].k]), seq = [[stops[0], null]];
for (let s = 0; s + 1 < stops.length; s++) { const p = path(stops[s], stops[s + 1], used); if (!p) throw new Error('no path to ' + WAY[s + 1][0]); for (const [n, e] of p) { seq.push([n, e]); used.add(n.k); } }
// centre line, widths, names
const pts = [], ws = [], nm = []; let lastName = null, total = 0;
for (let i = 0; i < seq.length; i++) {
  const [n, e] = seq[i]; pts.push([+n.x.toFixed(1), +n.z.toFixed(1)]); const w = e ? e.w : seq[1][1].w; ws.push(+w.toFixed(1));
  const name = e ? e.name : seq[1][1].name; if (name !== lastName) { nm.push([i, name]); lastName = name; }
  if (e) total += e.len;
}
// side streets: every edge at a course node that isn't the course itself
const onCourse = new Map(); seq.forEach(([n], i) => onCourse.set(n.k, i));
const sides = [], seen = new Set();
for (let i = 1; i + 1 < seq.length; i++) {
  const n = seq[i][0], a = seq[i - 1][0], b = seq[i + 1][0];
  for (const e of n.e) {
    if (e.to === a || e.to === b || e.cls === 'service' && e.w < 4) continue;
    const j = onCourse.get(e.to.k); if (j !== undefined && Math.abs(j - i) <= 2) continue;
    const dx = e.to.x - n.x, dz = e.to.z - n.z, l = Math.hypot(dx, dz); if (l < 0.5) continue;
    const k = n.k + '>' + e.to.k; if (seen.has(k)) continue; seen.add(k);
    sides.push([+n.x.toFixed(1), +n.z.toFixed(1), +(dx / l).toFixed(3), +(dz / l).toFixed(3), +e.w.toFixed(1), e.cls, i]);
  }
}
fs.writeFileSync(new URL('route.json', DIR), JSON.stringify({ v: 1, stops: WAY.map((w, i) => [w[0], seq.findIndex(([n]) => n === stops[i])]), pts, w: ws, names: nm, sides, length: Math.round(total) }));
console.log('course', Math.round(total), 'm,', pts.length, 'points,', sides.length, 'side streets,', nm.length, 'name changes');
console.log(nm.map(([i, s]) => s).filter(Boolean).join(' > '));
