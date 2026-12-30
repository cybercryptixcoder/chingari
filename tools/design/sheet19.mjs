import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const T = await import(R + 'rooftop.js');
const W = 1600, H = 900, c = createCanvas(W, H), g = c.getContext('2d');
// a street-level elevation: sky, two facades, wires across, rooftops with tanks, antennas and laundry
const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, '#9FB7C4'); sky.addColorStop(1, '#E2D6BC'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
const px = 40; // pixels per metre
const roofY = H * 0.55;
g.fillStyle = '#D9C9A2'; g.fillRect(0, roofY, W, H - roofY);
for (let i = 0; i < 6; i++) { const wx = 60 + i * 260; g.fillStyle = '#2a241d'; g.fillRect(wx, roofY + 70, 120, 150); g.fillStyle = '#7A1F2B'; g.fillRect(wx - 40, roofY + 70, 36, 150); g.fillRect(wx + 124, roofY + 70, 36, 150); g.fillStyle = '#C9B58C'; g.fillRect(wx - 50, roofY + 56, 220, 10); }
T.drawParapet(g, 0, roofY - 1.0 * px, W, 1.0 * px, { seed: 5 });
const kit = T.rooftopKit(W / px, 8, 11, 'girgaon');
// back to front: antennas, tanks, laundry
const toX = (x) => x * px;
for (const it of kit.items.filter((i) => i.type === 'yagi')) {
  const bx = toX(it.x), top = roofY - 1.0 * px - it.mast * px;
  g.strokeStyle = it.mastKind === 'bamboo' ? '#8A6A3A' : '#6E716F'; g.lineWidth = it.mastKind === 'bamboo' ? 5 : 3;
  g.beginPath(); g.moveTo(bx, roofY - px); g.lineTo(bx + it.tilt * 40, top); g.stroke();
  g.strokeStyle = '#5A5E5E'; g.lineWidth = 2; const len = it.elements * 9; g.beginPath(); g.moveTo(bx - len / 2, top); g.lineTo(bx + len / 2, top); g.stroke();
  for (let k = 0; k < it.elements; k++) { const ex = bx - len / 2 + k * 9, el = 28 - k * 1.5; g.beginPath(); g.moveTo(ex, top - 3); g.lineTo(ex, top + 3); g.stroke(); g.beginPath(); g.moveTo(ex - el * 0.15, top - el * 0.18); g.lineTo(ex + el * 0.15, top + el * 0.18); g.stroke(); }
}
for (const it of kit.items.filter((i) => /Tank/.test(i.type))) {
  const s = it.size * px, bx = toX(it.x) - s / 2, by = roofY - px - it.stilts * px - s;
  g.fillStyle = '#7d7a72'; for (const sx of [bx + 6, bx + s - 14]) g.fillRect(sx, by + s, 8, it.stilts * px);
  if (it.type === 'concreteTank') T.drawTankFace(g, bx, by, s, s, { seed: 3 }); else { g.fillStyle = it.type === 'blackTank' ? '#1E1D1B' : '#9AA0A0'; g.beginPath(); g.ellipse(bx + s / 2, by + s / 2, s / 2, s / 2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(bx + s * 0.2, by + s * 0.1, s * 0.12, s * 0.8); }
}
const L = kit.items.find((i) => i.type === 'laundry');
if (L) { const pieces = T.laundry(L.pieces, 9), y0 = roofY - px - L.height * px; g.strokeStyle = '#2a2622'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(toX(L.x0), y0); g.quadraticCurveTo(W / 2, y0 + 25, toX(L.x1), y0); g.stroke();
  let x = toX(L.x0) + 30; for (const p of pieces) { const pw = p.w * px, ph = p.h * px * 0.7, t = (x - toX(L.x0)) / (toX(L.x1) - toX(L.x0)); const yy = y0 + 25 * 4 * t * (1 - t) * 0.5; g.fillStyle = p.color; g.fillRect(x, yy, pw, ph); if (p.border) { g.fillStyle = p.border; g.fillRect(x, yy + ph - 8, pw, 8); } g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x, yy, pw, 4); x += pw + 12; if (x > toX(L.x1) - 60) break; } }
// lane wires in the foreground
for (const s of T.laneWires(12, W / px, 12, 21)) { g.strokeStyle = s.color; g.lineWidth = Math.max(1, s.thick * px * 1.4); const x0 = -20, x1 = W + 20; s.y0 = 3 + s.y0 * 0.6; s.y1 = 3 + s.y1 * 0.6; s.sag *= 2.5; g.beginPath(); for (let t = 0; t <= 1.001; t += 0.05) { const y = H - T.sagAt(s.y0, s.y1, s.sag, t) * px * 0.9; const xx = x0 + (x1 - x0) * t; t === 0 ? g.moveTo(xx, y) : g.lineTo(xx, y); } g.stroke(); if (s.kite) { const kx = x0 + (x1 - x0) * 0.5 + (s.s - 10) * 20, ky = H - T.sagAt(s.y0, s.y1, s.sag, 0.5) * px * 0.9; g.fillStyle = s.kite; g.beginPath(); g.moveTo(kx, ky - 22); g.lineTo(kx + 16, ky); g.lineTo(kx, ky + 22); g.lineTo(kx - 16, ky); g.fill(); } }
fs.writeFileSync('../progress/d23-rooftops.png', c.toBuffer('image/png')); console.log('ok');
