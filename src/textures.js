// Shared tiling textures, all painted in code: asphalt with worn lane
// markings and patches, footpath slabs, black-and-yellow kerbs, plaster.
import * as THREE from 'three';
import { canvas, tex, rng } from './util.js';

const PX = 40; // pixels per metre for the road tile
// The ground between the building lines: a broken asphalt strip in the
// middle, ragged edges, and packed dirt shoulders where the shops spill out.
export const ROAD = { half: 6.2, ground: 9.4, tileLen: 24 };

// noise helpers for ragged edges
function n1(r) { const pts = Array.from({ length: 40 }, () => r()); return (t) => { const x = (t % 1 + 1) % 1 * 40, i = Math.floor(x), f = x - i, a = pts[i % 40], b = pts[(i + 1) % 40]; return a + (b - a) * f * f * (3 - 2 * f); }; }

export function roadTexture(seed = 1) {
  const r = rng(seed), G = ROAD.ground, W = Math.round(2 * G * PX), H = ROAD.tileLen * PX;
  const [c, g] = canvas(W, H);
  const X = (x) => (x + G) * PX;
  // packed earth everywhere first: dusty ochre with stones and litter
  g.fillStyle = '#7d6a52'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70000; i++) { const v = r(); g.fillStyle = `rgba(${90 + v * 70 | 0},${74 + v * 55 | 0},${52 + v * 40 | 0},${0.3 + r() * 0.5})`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${40 + r() * 30},${34 + r() * 25},${26 + r() * 20},${r() * 0.35})`; g.beginPath(); g.ellipse(r() * W, r() * H, 6 + r() * 40, 4 + r() * 25, r() * 3, 0, 7); g.fill(); }
  // asphalt with ragged, crumbling edges (edge wanders per row)
  const eL = n1(r), eR = n1(r), e2 = n1(r);
  for (let y = 0; y < H; y += 2) {
    const t = y / H, l = X(-ROAD.half - 0.4 + eL(t) * 1.1 + (e2(t * 3) - 0.5) * 0.4), rr = X(ROAD.half + 0.4 - eR(t) * 1.1 - (e2(t * 3 + 0.5) - 0.5) * 0.4);
    g.fillStyle = '#3a3733'; g.fillRect(l, y, rr - l, 2);
    // crumbled bits beyond the edge
    for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(50,46,42,0.7)'; g.fillRect(l - r() * 18, y, 2 + r() * 6, 2); g.fillRect(rr + r() * 18 - 4, y, 2 + r() * 6, 2); }
  }
  // asphalt aggregate
  for (let i = 0; i < 90000; i++) {
    const x = X(-ROAD.half + 0.6) + r() * (X(ROAD.half - 0.6) - X(-ROAD.half + 0.6));
    const v = 38 + r() * 55 | 0; g.fillStyle = `rgba(${v + 8},${v + 4},${v},${0.25 + r() * 0.5})`; g.fillRect(x, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // patchwork repairs: darker, newer tar in rough rectangles
  for (let i = 0; i < 22; i++) {
    g.fillStyle = `rgba(${24 + r() * 14},${22 + r() * 12},${20 + r() * 10},${0.55 + r() * 0.4})`;
    const w = (0.8 + r() * 3.5) * PX, h = (0.8 + r() * 5) * PX, x = X(-ROAD.half + r() * ROAD.half * 2 - 1), y = r() * H;
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.2); g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  }
  // dust blown across the whole road, heavier toward the edges
  for (let x = 0; x < W; x += 4) {
    const d = Math.abs(x / PX - G) / ROAD.half; g.fillStyle = `rgba(150,128,98,${Math.min(0.5, d ** 4 * 0.45 + 0.05)})`; g.fillRect(x, 0, 4, H);
  }
  // potholes: ragged dark hollows with crumbled edges, some holding muddy water
  for (let i = 0; i < 10; i++) {
    const x = X(-ROAD.half + 0.5 + r() * (ROAD.half * 2 - 1)), y = r() * H, s = (0.2 + r() * 0.55) * PX, wet = r() < 0.35;
    const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rr = s * (0.55 + r() * 0.7); pts.push([x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr]); }
    const path = (grow) => { g.beginPath(); pts.forEach(([px, py], k) => { const qx = x + (px - x) * grow, qy = y + (py - y) * grow; k ? g.lineTo(qx, qy) : g.moveTo(qx, qy); }); g.closePath(); };
    g.fillStyle = 'rgba(70,62,52,0.55)'; path(1.25); g.fill();             // broken edge
    g.fillStyle = wet ? 'rgba(78,66,50,0.95)' : 'rgba(24,22,19,0.95)'; path(1); g.fill();
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(${90 + r() * 50},${80 + r() * 40},${60 + r() * 30},0.8)`; g.fillRect(x + (r() - 0.5) * s * 2.2, y + (r() - 0.5) * s * 1.6, 2 + r() * 3, 2 + r() * 3); }
    if (wet) { g.fillStyle = 'rgba(160,170,175,0.25)'; path(0.6); g.fill(); }
  }
  // oil drips down the lane centres, tyre polish
  const lanes = [-4.5, -1.6, 1.6, 4.5];
  for (const lx of lanes) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(8,8,8,${r() * 0.22})`; g.beginPath(); g.ellipse(X(lx + (r() - 0.5) * 0.6), r() * H, 3 + r() * 9, 2 + r() * 6, 0, 0, 7); g.fill(); }
  // cracks
  g.strokeStyle = 'rgba(15,14,12,0.6)'; g.lineWidth = 1.2;
  for (let i = 0; i < 70; i++) { let x = X(-ROAD.half + r() * ROAD.half * 2), y = r() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 36; y += (r() - 0.3) * 28; g.lineTo(x, y); } g.stroke(); }
  // a ghost of a centre line, mostly worn away
  for (let y = 0; y < H; y += 8 * PX) if (r() < 0.6) { g.fillStyle = `rgba(210,205,185,${0.12 + r() * 0.2})`; g.fillRect(X(-0.06), y, 0.12 * PX, (1 + r() * 2) * PX); }
  // litter on the shoulders: paper, leaves, coconut husks
  for (let i = 0; i < 500; i++) {
    const side = r() < 0.5 ? r() * X(-ROAD.half) : X(ROAD.half) + r() * (W - X(ROAD.half));
    g.fillStyle = r.pick(['rgba(230,225,210,0.7)', 'rgba(110,90,40,0.7)', 'rgba(60,90,40,0.6)', 'rgba(140,60,40,0.5)']);
    g.fillRect(side, r() * H, 2 + r() * 5, 2 + r() * 4);
  }
  return tex(c, { repeat: true, aniso: 16 });
}

// Roughness: smoother where tyres polish and where it's patched/oily.
export function roadRoughness() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
  const r = rng(9);
  for (let i = 0; i < 400; i++) { const v = 150 + r() * 100 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 256, r() * 256, 4 + r() * 20, 4 + r() * 20); }
  return tex(c, { srgb: false, repeat: true });
}

export function footpathTexture(seed = 3) {
  const r = rng(seed), S = 512; const [c, g] = canvas(S, S); // 4 m square
  g.fillStyle = '#8c857a'; g.fillRect(0, 0, S, S);
  const slab = S / 8; // 0.5 m slabs, hexagon-ish pavers would be later
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 110 + r() * 40 | 0; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 6})`;
    g.fillRect(x * slab + 2, y * slab + 2, slab - 4, slab - 4);
    if (r() < 0.12) { g.fillStyle = 'rgba(40,36,30,0.35)'; g.fillRect(x * slab + 2, y * slab + 2, slab - 4, slab - 4); } // stained / broken
  }
  for (let i = 0; i < 9000; i++) { const v = 60 + r() * 120 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},${r() * 0.35})`; g.fillRect(r() * S, r() * S, 2, 2); }
  for (let i = 0; i < 26; i++) { // paan stains, the inevitable
    g.fillStyle = `rgba(${120 + r() * 40},${20 + r() * 20},${20},${0.35 + r() * 0.3})`;
    g.beginPath(); g.ellipse(r() * S, r() * S, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); g.fill();
  }
  return tex(c, { repeat: true, aniso: 16 });
}

// Kerb stones painted alternately black and yellow, chipped and dirty.
export function kerbTexture() {
  const r = rng(5); const [c, g] = canvas(512, 64);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#d7b52c' : '#1c1b1a'; g.fillRect(i * 64, 0, 64, 64);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * 64, 0, 2, 64);
  }
  for (let i = 0; i < 4000; i++) { const v = 100 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v - 10},${v - 30},${r() * 0.45})`; g.fillRect(r() * 512, r() * 64, 2, 2); }
  const gr = g.createLinearGradient(0, 40, 0, 64); gr.addColorStop(0, 'rgba(80,66,50,0)'); gr.addColorStop(1, 'rgba(80,66,50,0.8)');
  g.fillStyle = gr; g.fillRect(0, 40, 512, 24);
  return tex(c, { repeat: true });
}

export function plasterTexture(seed = 11) {
  const r = rng(seed); const [c, g] = canvas(256, 256);
  g.fillStyle = '#d0c4ae'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = 150 + r() * 90 | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 22},${r() * 0.35})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(60,55,45,${r() * 0.18})`; g.fillRect(r() * 256, r() * 256, 2, 30 + r() * 90); }
  return tex(c, { repeat: true });
}
