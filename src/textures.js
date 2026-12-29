// Shared tiling textures, all painted in code: asphalt with worn lane
// markings and patches, footpath slabs, black-and-yellow kerbs, plaster.
import * as THREE from 'three';
import { canvas, tex, rng } from './util.js';

const PX = 48; // pixels per metre for the road tile
export const ROAD = { half: 7.0, median: 0.32, tileLen: 24 };

// Road tile covers the full width (x from -7 to 7) and 24 m of length.
export function roadTexture(seed = 1) {
  const r = rng(seed), W = 14 * PX, H = ROAD.tileLen * PX;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#3d3a36'; g.fillRect(0, 0, W, H);
  // aggregate: thousands of tiny light/dark stones
  for (let i = 0; i < 90000; i++) {
    const v = 40 + r() * 50 | 0; g.fillStyle = `rgba(${v + 8},${v + 4},${v},${0.25 + r() * 0.5})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // tar patches and repairs (rectangles of darker, smoother asphalt)
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(${22 + r() * 12},${21 + r() * 10},${20 + r() * 8},${0.5 + r() * 0.4})`;
    const w = (1 + r() * 4) * PX, h = (1 + r() * 6) * PX; g.fillRect(r() * W, r() * H, w, h);
  }
  // wheel-track polish: two darker, smoother stripes per lane
  const lanes = [-5.3, -2.0, 2.0, 5.3];
  for (const lx of lanes) for (const o of [-0.8, 0.8]) {
    const x = (lx + o + 7) * PX; const gr = g.createLinearGradient(x - 26, 0, x + 26, 0);
    gr.addColorStop(0, 'rgba(20,18,16,0)'); gr.addColorStop(0.5, 'rgba(20,18,16,0.28)'); gr.addColorStop(1, 'rgba(20,18,16,0)');
    g.fillStyle = gr; g.fillRect(x - 26, 0, 52, H);
  }
  // oil drips down the lane centres
  for (const lx of lanes) for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(8,8,8,${r() * 0.25})`; g.beginPath();
    g.ellipse((lx + 7 + (r() - 0.5) * 0.6) * PX, r() * H, 3 + r() * 9, 2 + r() * 6, 0, 0, 7); g.fill();
  }
  // cracks
  g.strokeStyle = 'rgba(15,14,12,0.6)'; g.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) {
    let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 40; y += (r() - 0.3) * 30; g.lineTo(x, y); } g.stroke();
  }
  // lane markings: dashed white, faded and chipped
  const paint = (x0, w, dash, gap) => {
    for (let y = 0; y < H; y += (dash + gap) * PX) {
      g.fillStyle = `rgba(225,220,200,${0.45 + r() * 0.3})`; g.fillRect((x0 + 7) * PX - w * PX / 2, y, w * PX, dash * PX);
    }
  };
  paint(-3.65, 0.12, 3, 5); paint(3.65, 0.12, 3, 5);
  // edge lines near the kerb, mostly worn away
  paint(-6.8, 0.1, 6, 2); paint(6.8, 0.1, 6, 2);
  // erode the paint with dirt speckle
  for (let i = 0; i < 25000; i++) { g.fillStyle = `rgba(60,56,50,${r() * 0.6})`; g.fillRect(r() * W, r() * H, 2, 2); }
  // dust drifts along the kerbs
  for (const side of [0, W]) {
    const gr = g.createLinearGradient(side, 0, side === 0 ? 60 : W - 60, 0);
    gr.addColorStop(0, 'rgba(150,128,100,0.55)'); gr.addColorStop(1, 'rgba(150,128,100,0)');
    g.fillStyle = gr; g.fillRect(side === 0 ? 0 : W - 60, 0, 60, H);
  }
  // a manhole cover
  g.fillStyle = '#2a2826'; g.beginPath(); g.arc((r() * 10 + 2) * PX, r() * H, 0.35 * PX, 0, 7); g.fill();
  g.strokeStyle = '#4a4642'; g.lineWidth = 2; g.stroke();
  const t = tex(c, { repeat: true, aniso: 16 });
  return t;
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
