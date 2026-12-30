// Rooftop and overhead clutter for 1980s Bombay: what breaks the skyline and
// gives the street its layers. Geometry is described as plain data (metres) for
// the build to instance; textures are canvas generators.
// Period notes:
//  - TV came to most homes in the 80s (colour from 1982), so roofs carry Yagi
//    "fishbone" antennas on bamboo or GI pipe masts, often several per roof,
//    pointed the same way (toward the Worli transmitter, roughly north).
//  - Water tanks: square concrete tanks on stilts on older buildings,
//    riveted galvanised drums, a few black plastic tanks by the end of the 80s.
//  - Overhead: electric and telephone wires in sagging bundles across lanes,
//    cables tied to balconies, kite string tangles after Sankranti (January).
//  - Terraces: laundry lines, papad and pickles drying on mats, a tin shed,
//    potted tulsi, pigeon droppings white along parapets.
import { rng } from './rng.js';
import { mix } from './palettes.js';
import { tin } from './materials.js';

/** Rooftop kit for one building, deterministic per seed. Returns items with positions in roof-local metres (0..w, 0..d). */
export function rooftopKit(w, d, seed = 1, style = 'girgaon') {
  const r = rng(seed), items = [];
  const nTank = w * d > 300 ? 2 : 1;
  for (let i = 0; i < nTank; i++) items.push({ type: r.chance(0.6) ? 'concreteTank' : r.chance(0.7) ? 'drumTank' : 'blackTank', x: r.range(1.5, w - 1.5), z: r.range(1.5, d - 1.5), size: r.range(1.6, 2.6), stilts: r.range(0.6, 1.4) });
  const nAnt = style === 'fort' || style === 'parel' ? r.int(0, 1) : r.int(2, 6);
  const heading = -0.1 + r.range(-0.15, 0.15); // radians from north; they all point roughly the same way
  for (let i = 0; i < nAnt; i++) items.push({ type: 'yagi', x: r.range(0.5, w - 0.5), z: r.range(0.5, d - 0.5), mast: r.range(2.5, 6), mastKind: r.chance(0.4) ? 'bamboo' : 'gi', heading: heading + r.range(-0.08, 0.08), elements: r.int(6, 12), tilt: r.chance(0.15) ? r.range(0.1, 0.3) : 0 });
  if (r.chance(0.7)) items.push({ type: 'laundry', x0: 0.8, z0: r.range(1, d - 1), x1: w - 0.8, z1: r.range(1, d - 1), height: 1.7, pieces: r.int(4, 12) });
  if (r.chance(0.35)) items.push({ type: 'tinShed', x: r.range(0, w - 3), z: r.range(0, d - 2.5), w: r.range(2, 3.5), d: r.range(1.8, 2.6), h: 2.1 });
  if (r.chance(0.4)) items.push({ type: 'dryingMat', x: r.range(1, w - 2), z: r.range(1, d - 2), w: 1.8, d: 1.2, color: r.pick(['#E9D9A6', '#C9442F', '#E7B847']) });
  if (r.chance(0.5)) items.push({ type: 'pots', x: r.range(0.5, w - 0.5), z: r.range(0.5, d - 0.5), n: r.int(2, 6) });
  return { parapet: { height: r.range(0.8, 1.1), droppings: r.range(0.2, 0.7) }, items };
}

/** Overhead wires across a lane of width laneW between two facades of height h. Returns catenary spans. */
export function laneWires(laneW, length, h, seed = 1) {
  const r = rng(seed), spans = [];
  for (let s = r.range(2, 8); s < length; s += r.range(5, 18)) {
    const bundle = r.int(1, 5), y = r.range(4, Math.min(h - 1, 9));
    for (let k = 0; k < bundle; k++) spans.push({ s: s + r.range(-0.4, 0.4), s2: s + r.range(-3, 3), y0: y + r.range(-0.3, 0.3), y1: y + r.range(-0.8, 0.8), sag: laneW * r.range(0.04, 0.12), thick: r.chance(0.2) ? 0.025 : 0.012, color: r.pick(['#141210', '#141210', '#2a2622', '#3a3530']) });
    if (r.chance(0.2)) spans.push({ s, s2: s + r.range(-1, 1), y0: y + 0.5, y1: y + 0.4, sag: laneW * 0.15, thick: 0.004, color: '#E8E0D0', kite: r.pick(['#E5197A', '#F7A823', '#3DAA3A', '#1F3FA6']) }); // kite caught in the wires
  }
  return spans;
}
/** Point on a catenary-like span at t (0..1): parabola with the given sag. */
export function sagAt(y0, y1, sag, t) { return y0 + (y1 - y0) * t - 4 * sag * t * (1 - t); }

/** Concrete tank face: grey render, rust stains from the overflow pipe, moss at the base, painted number. */
export function drawTankFace(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  g.save(); g.fillStyle = '#9E9A90'; g.fillRect(x, y, w, h);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,38,34'},${r() * 0.08})`; g.fillRect(x + r() * w, y + r() * h, 2 + r() * 10, 2 + r() * 10); }
  const gr = g.createLinearGradient(0, y + h * 0.7, 0, y + h); gr.addColorStop(0, 'rgba(60,70,40,0)'); gr.addColorStop(1, 'rgba(60,70,40,0.6)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const px = x + w * (0.2 + r() * 0.6); g.fillStyle = '#5a4a3a'; g.fillRect(px, y + h * 0.15, w * 0.04, h * 0.06);
  const rs = g.createLinearGradient(0, y + h * 0.2, 0, y + h); rs.addColorStop(0, 'rgba(120,60,25,0.55)'); rs.addColorStop(1, 'rgba(120,60,25,0)'); g.fillStyle = rs; g.fillRect(px - w * 0.02, y + h * 0.2, w * 0.08, h * 0.8);
  for (let i = 0; i < 6; i++) { const sx = x + r() * w, l = h * (0.3 + r() * 0.5); const s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(30,30,28,0.4)'); s.addColorStop(1, 'rgba(30,30,28,0)'); g.fillStyle = s; g.fillRect(sx, y, 2 + r() * 5, l); }
  g.fillStyle = 'rgba(20,20,20,0.75)'; g.font = `${Math.round(h * 0.16)}px Teko`; g.fillText(`T-${1 + Math.floor(r() * 4)}`, x + w * 0.08, y + h * 0.3);
  g.restore();
}

/** Parapet top seen from the street: plaster cap, pigeon droppings and a little grass. */
export function drawParapet(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2), base = opts.wash || '#E2D3AE';
  g.save(); g.fillStyle = base; g.fillRect(x, y, w, h);
  g.fillStyle = mix(base, '#FFFFFF', 0.3); g.fillRect(x, y, w, h * 0.15);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y + h * 0.15, w, h * 0.05);
  for (let i = 0; i < w * (opts.droppings ?? 0.5) / 2; i++) { const dx = x + r() * w, l = h * (0.1 + r() * 0.6); g.fillStyle = `rgba(245,242,232,${0.5 + r() * 0.4})`; g.fillRect(dx, y + h * 0.15, 1 + r() * 3, l); }
  for (let i = 0; i < w / 40; i++) { g.fillStyle = '#5E7A36'; const gx = x + r() * w; for (let k = 0; k < 5; k++) g.fillRect(gx + k * 2 - 4, y - r() * h * 0.25, 1.5, h * 0.25); }
  for (let i = 0; i < 8; i++) { const sx = x + r() * w, l = h * (0.5 + r() * 0.5); const s = g.createLinearGradient(0, y + h * 0.2, 0, y + h * 0.2 + l); s.addColorStop(0, 'rgba(30,30,28,0.45)'); s.addColorStop(1, 'rgba(30,30,28,0)'); g.fillStyle = s; g.fillRect(sx, y + h * 0.2, 3 + r() * 8, l); }
  g.restore();
}

/** Laundry pieces for a line: returns cloth descriptors (colour, size in metres, kind). */
export function laundry(n, seed = 3) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const kind = r.pick(['sari', 'sari', 'dhoti', 'shirt', 'shirt', 'towel', 'petticoat', 'bedsheet']);
    const color = kind === 'dhoti' ? '#F3EEDF' : kind === 'towel' ? r.pick(['#C9442F', '#E7B847', '#3E7CB1', '#F3EEDF']) : kind === 'bedsheet' ? r.pick(['#E9E3CF', '#7FA7C9', '#D98C6A']) : r.pick(['#D7261E', '#E5197A', '#F7A823', '#007C8C', '#6A2C91', '#3DAA3A', '#1F3FA6', '#F3731F', '#FFF4D6']);
    const size = { sari: [1.1, 2.2], dhoti: [1.0, 1.8], shirt: [0.6, 0.7], towel: [0.5, 0.9], petticoat: [0.7, 0.9], bedsheet: [1.4, 1.6] }[kind];
    out.push({ kind, color, w: size[0], h: size[1] * (kind === 'sari' ? 0.6 : 1), border: kind === 'sari' ? r.pick(['#C9962B', '#7A1F2B', '#14285C']) : null, sway: r.range(0.5, 1.5) });
  }
  return out;
}

/** Tin shed sides use materials.tin; re-exported with roof defaults for convenience. */
export const tinShed = (S = 256, seed = 4) => tin(S, { seed, age: 0.8 });
