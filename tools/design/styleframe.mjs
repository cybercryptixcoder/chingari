// Style frame: the target look painted in code. A one-point perspective street at blue hour, built from the building kit
// with the art-direction palette, exaggeration and clutter. Not a game render: a picture of where the game should land.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const K = await import(R + 'buildingkit.js'); const A = await import(R + 'artdirection.js');
const { mix } = await import(R + 'palettes.js'); const { rng } = await import(R + 'rng.js');
const { drawBoard } = await import(R + 'board.js');
const W = 1600, H = 900, c = createCanvas(W, H), g = c.getContext('2d');
const cx = W * 0.5, cy = H * 0.5, f = 900, hc = 1.6, half = 4.2; // street 8.4 m wall to wall
// sky
const sk = g.createLinearGradient(0, 0, 0, cy); A.SKY.bands.forEach((b) => sk.addColorStop(b.at, b.c)); g.fillStyle = sk; g.fillRect(0, 0, W, cy + 2);
const r = rng(7);
for (let i = 0; i < 9; i++) { const x = r() * W, y = 60 + r() * (cy - 160), w = 160 + r() * 260, h = 10 + r() * 14; g.fillStyle = A.SKY.clouds.body; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.fillStyle = A.SKY.clouds.underLit; g.beginPath(); g.ellipse(x, y + h * 0.45, w * 0.9, h * 0.35, 0, 0, 7); g.fill(); }
// road
g.fillStyle = A.PAINT.road.damp; g.fillRect(0, cy, W, H - cy);
const rg = g.createLinearGradient(0, cy, 0, H); rg.addColorStop(0, A.SKY.aerial.color); rg.addColorStop(0.25, A.PAINT.road.damp); rg.addColorStop(1, mix(A.PAINT.road.dry, '#000000', 0.1)); g.fillStyle = rg; g.fillRect(0, cy, W, H - cy);
// puddles reflecting sky
for (let i = 0; i < 14; i++) { const z = 10 + r() * 40, x = (r() - 0.5) * 6, sx = cx + f * x / z, sy = cy + f * hc / z, w = f * (0.6 + r() * 1.4) / z, h = f * 0.12 / z; g.fillStyle = mix(A.SKY.bands[1 + (i % 3)].c, '#FFFFFF', 0.1); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(sx, sy, w, h, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
// footpath strips
for (const side of [-1, 1]) { g.fillStyle = A.PAINT.footpath; g.beginPath(); for (let z = 2; z <= 200; z += 2) { const x = cx + side * f * (half - 1.6) / z, y = cy + f * hc / z; z === 2 ? g.moveTo(x, y) : g.lineTo(x, y); } for (let z = 200; z >= 2; z -= 2) g.lineTo(cx + side * f * half / z, cy + f * hc / z); g.fill(); }
// a building wall drawn as perspective slices of an elevation canvas
function wall(side, z0, len, plan, seed, lit) {
  const ppm = 40, E = createCanvas(Math.ceil(plan.frontage * ppm), 1400), eg = E.getContext('2d'); const base = 1380;
  K.drawElevation(eg, 0, base, ppm, plan, seed);
  const Hm = (base - 0) / ppm, step = 0.05;
  for (let s = 0; s < len; s += step) {
    const z = z0 + s, sx = cx + side * f * half / z, sx2 = cx + side * f * half / (z + step);
    const top = cy - f * (Hm - hc) / z, bot = cy + f * hc / z, srcX = (side < 0 ? s : len - s) / len * E.width;
    g.drawImage(E, Math.min(E.width - 1, Math.floor(srcX)), 0, 1, 1400, Math.min(sx, sx2) - 0.5, top, Math.abs(sx2 - sx) + 1.2, bot - top);
  }
  // shading: one side lit warm, the other in violet shade, fading into aerial blue with distance
  g.save(); g.beginPath(); g.moveTo(cx + side * f * half / z0, cy - f * (Hm - hc) / z0); g.lineTo(cx + side * f * half / (z0 + len), cy - f * (Hm - hc) / (z0 + len)); g.lineTo(cx + side * f * half / (z0 + len), cy + f * hc / (z0 + len)); g.lineTo(cx + side * f * half / z0, cy + f * hc / z0); g.closePath(); g.clip();
  if (!lit) { g.globalCompositeOperation = 'multiply'; g.fillStyle = mix(A.PAINT.shadow, '#FFFFFF', 0.45); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  else { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,200,140,0.35)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  const fogA = Math.min(0.85, Math.max(0, (z0 + len / 2 - A.SKY.aerial.start) / (A.SKY.aerial.full - A.SKY.aerial.start)));
  g.fillStyle = A.SKY.aerial.color; g.globalAlpha = fogA; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.restore();
}
const types = ['chawl', 'wadi', 'bhendi', 'wadi', 'chawl', 'deco', 'bhendi', 'society'];
for (const side of [-1, 1]) {
  let z = 160;
  const list = []; let k = 0; while (z > 3.4) { const len = 9 + ((k * 7 + (side > 0 ? 3 : 0)) % 6); list.push({ z: Math.max(3.4, z - len), len: Math.min(len, z - 3.4), k }); z -= len; k++; }
  for (const b of list) {
    const t = types[(b.k + (side > 0 ? 3 : 0)) % types.length], seed = b.k * 31 + (side > 0 ? 7 : 1);
    const plan = K.planBuilding(t, b.len, seed, { floors: 3 + ((b.k + (side > 0 ? 1 : 0)) % 3) });
    const pr = rng(seed); const wallC = pr.pick(A.PAINT.walls); plan.wall = wallC; plan.trim = pr.pick(A.PAINT.trims); plan.floors.forEach((fl) => { if (!fl.added) fl.wall = wallC; fl.h *= A.SHAPE.exaggerate.buildingHeight; }); plan.age *= 0.6;
    wall(side, b.z, b.len, plan, seed, side < 0);
  }
}
// overhead wires and bunting converging
for (let i = 0; i < 9; i++) { const z = 6 + i * 9, y = cy - f * (6.5 + (i % 3) * 0.4 - hc) / z; g.strokeStyle = '#2A1E16'; g.lineWidth = Math.max(1, 30 / z); g.beginPath(); g.moveTo(cx - f * half / z, y); g.quadraticCurveTo(cx, y + f * 1.2 / z, cx + f * half / z, y + f * 0.3 / z); g.stroke(); }
const flags = ['#D7261E', '#FFD21F', '#3DAA3A', '#1F6E9C', '#E5197A', '#F7A823'];
for (let i = 0; i < 3; i++) { const z = 9 + i * 14, y0 = cy - f * (7.2 - hc) / z; for (let k = 0; k <= 20; k++) { const t = k / 20, x = cx - f * half / z + t * 2 * f * half / z, y = y0 + Math.sin(t * Math.PI) * f * 0.9 / z; g.fillStyle = flags[k % flags.length]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + f * 0.28 / z, y); g.lineTo(x + f * 0.14 / z, y + f * 0.32 / z); g.fill(); } }
// lamps with warm halos
for (let i = 0; i < 6; i++) { const z = 7 + i * 13, side = i % 2 ? 1 : -1, x = cx + side * f * (half - 0.9) / z, top = cy - f * (7 - hc) / z, bot = cy + f * hc / z; g.strokeStyle = '#2A2A33'; g.lineWidth = Math.max(1, 40 / z); g.beginPath(); g.moveTo(x, bot); g.lineTo(x, top); g.lineTo(x - side * f * 1 / z, top); g.stroke(); const hx = x - side * f * 1 / z; const hg = g.createRadialGradient(hx, top, 1, hx, top, f * 2.2 / z); hg.addColorStop(0, '#FFF2D0'); hg.addColorStop(0.2, 'rgba(255,194,122,0.7)'); hg.addColorStop(1, 'rgba(255,194,122,0)'); g.fillStyle = hg; g.fillRect(hx - f * 2.2 / z, top - f * 2.2 / z, f * 4.4 / z, f * 4.4 / z); }
// people: simple charming shapes, big-ish heads, flat colours, in pairs
function person(x, z, col, acc, seed) { const pr = rng(seed), s = f / z, h = 1.65 * s, headR = h / 6.2 / 2 * 1.25, y = cy + f * hc / z; g.fillStyle = '#3A2A22'; g.fillRect(x - h * 0.06, y - h * 0.45, h * 0.05, h * 0.45); g.fillRect(x + h * 0.01, y - h * 0.45, h * 0.05, h * 0.45); g.fillStyle = col; g.beginPath(); g.moveTo(x - h * 0.12, y - h * 0.42); g.lineTo(x - h * 0.1, y - h * 0.82); g.lineTo(x + h * 0.1, y - h * 0.82); g.lineTo(x + h * 0.12, y - h * 0.42); g.fill(); if (acc) { g.fillStyle = acc; g.fillRect(x - h * 0.12, y - h * 0.5, h * 0.24, h * 0.06); } g.fillStyle = '#8A5A3C'; g.beginPath(); g.arc(x, y - h * 0.82 - headR * 0.9, headR, 0, 7); g.fill(); g.fillStyle = '#1E1612'; g.beginPath(); g.arc(x, y - h * 0.82 - headR * 1.15, headR * 0.95, Math.PI, 0); g.fill(); if (pr.chance(0.25)) { g.fillStyle = pr.pick(['#B3341F', '#E2A33A']); g.beginPath(); g.ellipse(x, y - h * 0.82 - headR * 2.2, headR * 1.3, headR * 0.5, 0, 0, 7); g.fill(); } }
const cols = ['#F3EEDF', '#B3341F', '#2E4E8F', '#1F6E5C', '#E2A33A', '#E5197A', '#F3EEDF', '#7A2B4A'];
for (let i = 0; i < 40; i++) { const z = 7 + r() * 60, side = r() < 0.5 ? -1 : 1, xm = side * (half - 0.4 - r() * 1.4); person(cx + f * xm / z, z, cols[i % cols.length], r() < 0.4 ? cols[(i + 3) % cols.length] : null, i); if (r() < 0.4) person(cx + f * (xm + 0.5 * -side) / z, z + 0.2, cols[(i + 2) % cols.length], null, i + 99); }
// a double-decker in the distance (lure) and the Ambassador
{ const z = 48, w = f * 2.5 / z, h = f * 4.3 / z, x = cx - w / 2 + f * 0.8 / z, y = cy + f * hc / z - h; g.fillStyle = '#C8231C'; g.fillRect(x, y, w, h); g.fillStyle = '#FFE6B0'; g.fillRect(x + w * 0.1, y + h * 0.12, w * 0.8, h * 0.18); g.fillRect(x + w * 0.1, y + h * 0.52, w * 0.8, h * 0.18); g.fillStyle = '#F3EEDF'; g.fillRect(x, y + h * 0.42, w, h * 0.04); }
{ const z = 6.5, w = f * 1.75 / z, h = f * 1.5 / z, x = cx - w / 2, y = cy + f * hc / z - h;
  g.fillStyle = 'rgba(30,25,40,0.35)'; g.beginPath(); g.ellipse(cx, y + h, w * 0.6, h * 0.06, 0, 0, 7); g.fill();
  g.fillStyle = '#EFE6D0'; g.beginPath(); g.moveTo(x, y + h * 0.95); g.lineTo(x, y + h * 0.5); g.quadraticCurveTo(x + w * 0.02, y + h * 0.4, x + w * 0.16, y + h * 0.38); g.lineTo(x + w * 0.24, y + h * 0.05); g.quadraticCurveTo(x + w * 0.5, y - h * 0.04, x + w * 0.76, y + h * 0.05); g.lineTo(x + w * 0.84, y + h * 0.38); g.quadraticCurveTo(x + w * 0.98, y + h * 0.4, x + w, y + h * 0.5); g.lineTo(x + w, y + h * 0.95); g.closePath(); g.fill();
  g.fillStyle = '#6E86B8'; g.beginPath(); g.moveTo(x + w * 0.28, y + h * 0.34); g.lineTo(x + w * 0.31, y + h * 0.1); g.quadraticCurveTo(x + w * 0.5, y + h * 0.04, x + w * 0.69, y + h * 0.1); g.lineTo(x + w * 0.72, y + h * 0.34); g.fill();
  g.fillStyle = '#C9C9C9'; g.fillRect(x - w * 0.02, y + h * 0.8, w * 1.04, h * 0.07); g.fillStyle = '#FF5A3C'; g.fillRect(x + w * 0.06, y + h * 0.55, w * 0.06, h * 0.12); g.fillRect(x + w * 0.88, y + h * 0.55, w * 0.06, h * 0.12);
  g.fillStyle = '#16120F'; g.fillRect(x + w * 0.38, y + h * 0.62, w * 0.24, h * 0.08); g.fillStyle = '#F3EEDF'; g.font = `${h * 0.06}px Teko`; g.textAlign = 'center'; g.fillText('MRL 2468', cx, y + h * 0.685);
  g.strokeStyle = '#2A1E16'; g.lineWidth = 2; g.stroke(); }
// paper grain
const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - 0.5) * 255 * A.PAINT.paperGrain; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0);
fs.writeFileSync('../progress/d27-style-frame.png', c.toBuffer('image/png')); console.log('ok');
