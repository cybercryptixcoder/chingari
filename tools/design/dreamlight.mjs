// DREAMLIGHT style frame: gradient-lit chunky facades, layered depth, jewels of light, sparks, a big painted sky.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const A = await import(R + 'artdirection.js'); const { mix } = await import(R + 'palettes.js'); const { rng } = await import(R + 'rng.js');
const W = 1600, H = 900, c = createCanvas(W, H), g = c.getContext('2d'), r = rng(42), D = A.DREAMLIGHT;
const cx = W * 0.52, cy = H * 0.56, f = 820, hc = 1.6, half = 4.6;
const P = (x, y, z) => [cx + f * x / z, cy - f * (y - hc) / z];
const skyC = '#9FB2D8';
// sky
const sk = g.createLinearGradient(0, 0, 0, cy); sk.addColorStop(0, '#2B3F86'); sk.addColorStop(0.45, '#6A7FC4'); sk.addColorStop(0.8, '#C9A7C4'); sk.addColorStop(1, '#F6BE86'); g.fillStyle = sk; g.fillRect(0, 0, W, cy + 4);
// big sun disc low at the end of the street
const sx = cx + 6, sy = cy - 34; const sh = g.createRadialGradient(sx, sy, 10, sx, sy, 260); sh.addColorStop(0, 'rgba(255,226,168,0.85)'); sh.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H); g.fillStyle = '#FFE8B8'; g.beginPath(); g.arc(sx, sy, 46, 0, 7); g.fill();
// long clouds
for (let i = 0; i < 10; i++) { const x = r() * W, y = 40 + r() * (cy - 200), w = 180 + r() * 320, h = 9 + r() * 12; g.fillStyle = 'rgba(150,140,200,0.55)'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,176,140,0.7)'; g.beginPath(); g.ellipse(x + 10, y + h * 0.5, w * 0.85, h * 0.4, 0, 0, 7); g.fill(); }
// far silhouettes (layer 3): sky-coloured stepped skyline with a dome, tower and tanks
g.fillStyle = mix(skyC, '#C9A7C4', 0.4); for (let x = 0; x < W; x += 50 + r() * 40) { const h = 60 + r() * 90; g.fillRect(x, cy - h, 46 + r() * 40, h + 6); if (r() < 0.3) g.fillRect(x + 10, cy - h - 18, 16, 18); }
g.beginPath(); g.arc(cx - 160, cy - 140, 36, Math.PI, 0); g.fill(); g.fillRect(cx - 200, cy - 140, 80, 140); g.fillRect(cx + 210, cy - 210, 26, 210); g.beginPath(); g.moveTo(cx + 206, cy - 210); g.lineTo(cx + 223, cy - 240); g.lineTo(cx + 240, cy - 210); g.fill();
// kites and birds
for (let i = 0; i < 6; i++) { const kx = 150 + r() * (W - 300), ky = 60 + r() * 220, s = 10 + r() * 12; g.fillStyle = D.sky.kites.colors[i % 5]; g.beginPath(); g.moveTo(kx, ky - s); g.lineTo(kx + s * 0.8, ky); g.lineTo(kx, ky + s); g.lineTo(kx - s * 0.8, ky); g.fill(); g.strokeStyle = 'rgba(40,30,30,0.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(kx, ky + s); g.quadraticCurveTo(kx + 20, ky + s + 40, kx - 10, ky + s + 90); g.stroke(); }
g.strokeStyle = '#2A2440'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const bx = 900 + r() * 400 + i * 6, by = 120 + r() * 60; g.beginPath(); g.moveTo(bx - 6, by); g.quadraticCurveTo(bx - 3, by - 4, bx, by); g.quadraticCurveTo(bx + 3, by - 4, bx + 6, by); g.stroke(); }
// road and footpaths
const road = g.createLinearGradient(0, cy, 0, H); road.addColorStop(0, mix(skyC, '#F6BE86', 0.3)); road.addColorStop(0.3, '#8A86A0'); road.addColorStop(1, '#6E6A80'); g.fillStyle = road; g.fillRect(0, cy, W, H - cy);
for (const side of [-1, 1]) { g.fillStyle = side < 0 ? '#C8B49A' : '#B4A6B6'; g.beginPath(); const a = P(side * (half - 1.8), 0, 2.2), b = P(side * (half - 1.8), 0, 300), c2 = P(side * half, 0, 300), d2 = P(side * half, 0, 2.2); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c2); g.lineTo(...d2); g.fill();
  for (let z = 3; z < 120; z += 1.2) { const p0 = P(side * (half - 1.8), 0.15, z), p1 = P(side * (half - 1.8), 0.15, z + 0.6); g.strokeStyle = Math.round(z / 1.2) % 2 ? '#1E1A1A' : '#F2C318'; g.lineWidth = Math.max(1, 60 / z); g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke(); } } // black-yellow kerb checker
// sky reflections in puddles
for (let i = 0; i < 10; i++) { const z = 8 + r() * 50, x = (r() - 0.5) * 5, [px, py] = P(x, 0, z); g.fillStyle = r() < 0.5 ? 'rgba(246,190,134,0.6)' : 'rgba(106,127,196,0.55)'; g.beginPath(); g.ellipse(px, py, f * (0.5 + r()) / z, f * 0.08 / z, 0, 0, 7); g.fill(); }
// facades: gradient-lit chunky blocks with wobble, back to front
const walls = A.PAINT.walls, trims = A.PAINT.trims;
function band(z) { const b = D.depthBands.find((d) => z <= d.toM) || D.depthBands[2]; return b; }
for (const side of [-1, 1]) {
  const blocks = []; let z = 7.5;
  while (z < 150) { const len = 7 + r() * 7; blocks.push({ z0: z, z1: z + len }); z += len + 0.05; }
  for (const b of blocks.reverse()) {
    const floors = 3 + Math.floor(r() * 3), fh = 3.4 * 1.12, Hm = floors * fh + 0.6, lean = (r() - 0.5) * 0.25;
    const wall = r.pick ? r.pick(walls) : walls[0], trim = trims[Math.floor(r() * trims.length)];
    const mid = (b.z0 + b.z1) / 2, bd = band(mid), skyMix = Math.min(0.85, mid < 30 ? 0 : mid < 90 ? (mid - 30) / 60 * 0.35 : 0.35 + (mid - 90) / 300 * 0.5);
    const col = (c0) => mix(c0, skyC, skyMix);
    const q = [P(side * half, 0, b.z0), P(side * half, 0, b.z1), P(side * half + lean, Hm, b.z1), P(side * half + lean, Hm, b.z0)];
    const gr = g.createLinearGradient(0, q[0][1], 0, q[3][1]); const base = side < 0 ? mix(wall, '#FFD7A0', 0.12) : mix(wall, '#4B4E86', 0.28);
    gr.addColorStop(0, col(mix(base, '#000000', 0.12))); gr.addColorStop(1, col(mix(base, D.ramps.topWarm, D.ramps.topWarmAmount))); g.fillStyle = gr;
    g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[1]); g.lineTo(...q[2]); g.lineTo(...q[3]); g.closePath(); g.fill();
    // parapet + roof clutter silhouette
    g.fillStyle = col(mix(wall, '#FFFFFF', 0.25)); const p0 = P(side * half + lean, Hm, b.z0), p1 = P(side * half + lean, Hm + 0.5, b.z1); g.beginPath(); g.moveTo(...p0); g.lineTo(...P(side * half + lean, Hm, b.z1)); g.lineTo(...p1); g.lineTo(...P(side * half + lean, Hm + 0.5, b.z0)); g.fill();
    if (r() < 0.7) { const tz = b.z0 + (b.z1 - b.z0) * r(), [tx, ty] = P(side * (half + 1.2), Hm + 0.5, tz), s = f * 1.6 / tz; g.fillStyle = col('#5E6070'); g.fillRect(tx - s / 2, ty - s, s, s); g.fillRect(tx - s / 2, ty, s * 0.08, s * 0.4); g.fillRect(tx + s * 0.42, ty, s * 0.08, s * 0.4); }
    // floors: windows (some lit), chunky balconies with patterned rails, chajjas
    const bays = Math.max(2, Math.round((b.z1 - b.z0) / 3.2));
    for (let fl = 1; fl < floors; fl++) for (let k = 0; k < bays; k++) {
      const za = b.z0 + (k + 0.25) * (b.z1 - b.z0) / bays, zb = b.z0 + (k + 0.75) * (b.z1 - b.z0) / bays, y0 = fl * fh + 0.8 + (r() - 0.5) * 0.12, y1 = y0 + 1.7;
      const lit = r() < 0.42, wc = lit ? (r() < 0.6 ? '#FFD08A' : '#E8F8EE') : col(mix(trim, '#1E1A2A', 0.55));
      const w0 = P(side * half + lean * (y0 / Hm), y0, za), w1 = P(side * half + lean * (y0 / Hm), y0, zb), w2 = P(side * half + lean * (y1 / Hm), y1, zb), w3 = P(side * half + lean * (y1 / Hm), y1, za);
      g.fillStyle = wc; g.beginPath(); g.moveTo(...w0); g.lineTo(...w1); g.lineTo(...w2); g.lineTo(...w3); g.fill();
      if (lit && mid < 90) { const [hx, hy] = P(side * half, (y0 + y1) / 2, (za + zb) / 2); const hg = g.createRadialGradient(hx, hy, 1, hx, hy, f * 1.2 / mid); hg.addColorStop(0, 'rgba(255,208,138,0.35)'); hg.addColorStop(1, 'rgba(255,208,138,0)'); g.fillStyle = hg; g.fillRect(hx - 80, hy - 80, 160, 160); }
      // shutters in trim colour
      g.fillStyle = col(trim); const s0 = P(side * half, y0, za - 0.35), s1 = P(side * half, y1, za); g.fillRect(Math.min(s0[0], s1[0]), s1[1], Math.abs(s1[0] - s0[0]) + 1, s0[1] - s1[1]);
      // chajja: a thick lighter slab
      const c0 = P(side * (half - 0.6), y1 + 0.25, za - 0.3), c1 = P(side * (half - 0.6), y1 + 0.25, zb + 0.3), c2b = P(side * half, y1 + 0.45, zb + 0.3), c3 = P(side * half, y1 + 0.45, za - 0.3);
      g.fillStyle = col(mix(wall, '#FFFFFF', 0.35)); g.beginPath(); g.moveTo(...c0); g.lineTo(...c1); g.lineTo(...c2b); g.lineTo(...c3); g.fill();
      // balcony with patterned rail on some bays
      if (r() < 0.45) { const rz0 = za - 0.4, rz1 = zb + 0.4, ry0 = y0 - 0.15, ry1 = y0 + 0.85, bx = side * (half - 1.25);
        const a0 = P(bx, ry0, rz0), a1 = P(bx, ry0, rz1), a2 = P(bx, ry1, rz1), a3 = P(bx, ry1, rz0); g.fillStyle = col(mix(trim, '#FFFFFF', 0.1)); g.beginPath(); g.moveTo(...a0); g.lineTo(...a1); g.lineTo(...a2); g.lineTo(...a3); g.fill();
        g.strokeStyle = col(mix(wall, '#FFFFFF', 0.5)); g.lineWidth = Math.max(1, 30 / mid); for (let t = 0.1; t < 1; t += 0.12) { const m0 = P(bx, ry0 + 0.15, rz0 + (rz1 - rz0) * t), m1 = P(bx, ry1 - 0.15, rz0 + (rz1 - rz0) * t); g.beginPath(); g.arc((m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2, Math.abs(m0[1] - m1[1]) * 0.3, 0, 7); g.stroke(); }
        if (r() < 0.5) { const lc = ['#E5197A', '#FFD21F', '#3DAA3A', '#FF5A3C', '#F3EEDF'][Math.floor(r() * 5)]; const l0 = P(bx, ry1 - 0.1, rz0 + 0.3), l1 = P(bx, ry1 - 1.0, rz0 + 1.0); g.fillStyle = col(lc); g.fillRect(Math.min(l0[0], l1[0]), l0[1], Math.abs(l1[0] - l0[0]) + 2, Math.abs(l1[1] - l0[1]) * 0.9); } }
    }
    // ground floor: open lit shop with a board, and an awning
    if (mid < 110) { const sa = P(side * half, 0.2, b.z0 + 0.6), sb2 = P(side * half, 0.2, b.z1 - 0.6), sc = P(side * half, 2.6, b.z1 - 0.6), sd = P(side * half, 2.6, b.z0 + 0.6);
      const sg = g.createLinearGradient(0, sd[1], 0, sa[1]); sg.addColorStop(0, '#FFE2A8'); sg.addColorStop(1, '#E09A5A'); g.fillStyle = col(r() < 0.3 ? '#D8F0E0' : '#FFD9A0'); g.beginPath(); g.moveTo(...sa); g.lineTo(...sb2); g.lineTo(...sc); g.lineTo(...sd); g.fill();
      for (let t = 0; t < 4; t++) { const y = 0.8 + t * 0.45; const l0 = P(side * half, y, b.z0 + 0.8), l1 = P(side * half, y, b.z1 - 0.8); g.strokeStyle = col(['#B3341F', '#2E4E8F', '#1F6E5C', '#E2A33A'][t]); g.lineWidth = Math.max(1, 50 / mid); g.beginPath(); g.moveTo(...l0); g.lineTo(...l1); g.stroke(); }
      const bc = ['#D7261E', '#FFD21F', '#1F3FA6', '#E5197A', '#3DAA3A', '#F7A823'][Math.floor(r() * 6)]; const b0 = P(side * half, 2.75, b.z0 + 0.3), b1 = P(side * half, 2.75, b.z1 - 0.3), b2 = P(side * half, 3.65, b.z1 - 0.3), b3 = P(side * half, 3.65, b.z0 + 0.3); g.fillStyle = col(bc); g.beginPath(); g.moveTo(...b0); g.lineTo(...b1); g.lineTo(...b2); g.lineTo(...b3); g.fill();
      g.fillStyle = col(bc === '#FFD21F' ? '#D7261E' : '#FFF4D6'); const t0 = P(side * half, 3.05, b.z0 + 1.2), t1 = P(side * half, 3.35, b.z1 - 1.2); g.fillRect(Math.min(t0[0], t1[0]), Math.min(t0[1], t1[1]), Math.abs(t1[0] - t0[0]), Math.abs(t1[1] - t0[1]) * 0.6);
      if (r() < 0.6) { const ac = ['#C8231C', '#2E6E5C', '#E2A33A'][Math.floor(r() * 3)]; const w0 = P(side * half, 2.7, b.z0 + 0.4), w1 = P(side * half, 2.7, b.z1 - 0.4), w2 = P(side * (half - 1.3), 2.2, b.z1 - 0.4), w3 = P(side * (half - 1.3), 2.2, b.z0 + 0.4); g.fillStyle = col(ac); g.beginPath(); g.moveTo(...w0); g.lineTo(...w1); g.lineTo(...w2); g.lineTo(...w3); g.fill(); g.strokeStyle = col('#F3EEDF'); g.lineWidth = Math.max(1, 40 / mid); for (let t = 0.1; t < 1; t += 0.2) { const s0 = P(side * half, 2.7, b.z0 + 0.4 + (b.z1 - b.z0 - 0.8) * t), s1 = P(side * (half - 1.3), 2.2, b.z0 + 0.4 + (b.z1 - b.z0 - 0.8) * t); g.beginPath(); g.moveTo(...s0); g.lineTo(...s1); g.stroke(); } } }
  }
}
// bulb strings and bunting across the street
for (let i = 0; i < 6; i++) { const z = 10 + i * 13, y = 6.2 + (i % 2) * 0.5, n = 22; for (let k = 0; k <= n; k++) { const t = k / n, x = -half + t * 2 * half, sag = Math.sin(t * Math.PI) * 0.9, [px, py] = P(x, y - sag, z), col = D.jewels.bulbStrings.colors[k % 4]; const hg = g.createRadialGradient(px, py, 0.5, px, py, 220 / z); hg.addColorStop(0, col); hg.addColorStop(0.25, col + '88'); hg.addColorStop(1, col + '00'); g.fillStyle = hg; g.fillRect(px - 220 / z, py - 220 / z, 440 / z, 440 / z); } }
for (let i = 0; i < 3; i++) { const z = 12 + i * 19; for (let k = 0; k <= 18; k++) { const t = k / 18, [px, py] = P(-half + t * 2 * half, 7.6 - Math.sin(t * Math.PI) * 0.8, z), s = f * 0.3 / z; g.fillStyle = ['#D7261E', '#FFD21F', '#3DAA3A', '#1F6E9C', '#E5197A', '#F7A823'][k % 6]; g.beginPath(); g.moveTo(px, py); g.lineTo(px + s, py); g.lineTo(px + s / 2, py + s * 1.1); g.fill(); } }
// people: simple charming shapes
function person(x, z, col, acc, seed) { const pr = rng(seed), s = f / z, h = 1.6 * s, head = h / 6 * 0.62, [px, py] = P(x, 0, z); g.fillStyle = 'rgba(40,30,60,0.25)'; g.beginPath(); g.ellipse(px, py, h * 0.16, h * 0.03, 0, 0, 7); g.fill(); g.fillStyle = '#3A2A30'; g.beginPath(); g.roundRect(px - h * 0.08, py - h * 0.42, h * 0.06, h * 0.42, 3); g.fill(); g.beginPath(); g.roundRect(px + h * 0.02, py - h * 0.42, h * 0.06, h * 0.42, 3); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(px - h * 0.13, py - h * 0.82, h * 0.26, h * 0.44, h * 0.08); g.fill(); if (acc) { g.fillStyle = acc; g.fillRect(px - h * 0.13, py - h * 0.48, h * 0.26, h * 0.06); } g.fillStyle = '#9A6446'; g.beginPath(); g.arc(px, py - h * 0.82 - head * 0.85, head, 0, 7); g.fill(); g.fillStyle = '#20161A'; g.beginPath(); g.arc(px, py - h * 0.82 - head * 1.05, head * 0.98, Math.PI * 1.05, Math.PI * 1.95); g.fill(); if (pr.chance(0.25)) { g.fillStyle = pr.pick(['#F2C318', '#B3341F', '#F3EEDF']); g.beginPath(); g.ellipse(px, py - h * 0.82 - head * 2.0, head * 1.2, head * 0.55, 0, 0, 7); g.fill(); } }
const pc = ['#F3EEDF', '#B3341F', '#2E4E8F', '#1F6E5C', '#E2A33A', '#E5197A', '#7A2B4A', '#2B7A8C'];
const crowd = []; for (let i = 0; i < 70; i++) { const z = 8 + r() * 70, side = r() < 0.5 ? -1 : 1; crowd.push({ z, x: side * (half - 0.4 - r() * 1.5) }); } crowd.sort((a, b) => b.z - a.z).forEach((p, i) => person(p.x, p.z, pc[i % pc.length], r() < 0.4 ? pc[(i + 3) % pc.length] : null, i));
// sparks rising from a tea stall on the left and a corn roaster on the right
for (const [sx0, sz] of [[-(half - 1.2), 9], [(half - 1.5), 16], [-(half - 1.0), 26]]) { const [bx, by] = P(sx0, 1.0, sz); const fg = g.createRadialGradient(bx, by, 1, bx, by, 60); fg.addColorStop(0, 'rgba(255,170,80,0.9)'); fg.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = fg; g.fillRect(bx - 60, by - 60, 120, 120); for (let k = 0; k < 26; k++) { const px = bx + (r() - 0.5) * 50 + Math.sin(k) * 10, py = by - r() * 220, s = 1.5 + r() * 2.5; g.fillStyle = D.sparks.colors[k % 3]; g.globalAlpha = 0.4 + r() * 0.6; g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); } g.globalAlpha = 1; }
// the Ambassador, chubby and clean
{ const z = 6.8, s = f / z, w = 1.8 * s, h = 1.55 * s, [px, py] = P(0, 0, z), x = px - w / 2, y = py - h;
  g.fillStyle = 'rgba(40,30,70,0.35)'; g.beginPath(); g.ellipse(px, py, w * 0.62, h * 0.07, 0, 0, 7); g.fill();
  g.fillStyle = '#F2EAD6'; g.beginPath(); g.moveTo(x, py - h * 0.08); g.lineTo(x, y + h * 0.5); g.quadraticCurveTo(x + w * 0.02, y + h * 0.36, x + w * 0.17, y + h * 0.35); g.quadraticCurveTo(x + w * 0.22, y, x + w * 0.5, y - h * 0.02); g.quadraticCurveTo(x + w * 0.78, y, x + w * 0.83, y + h * 0.35); g.quadraticCurveTo(x + w * 0.98, y + h * 0.36, x + w, y + h * 0.5); g.lineTo(x + w, py - h * 0.08); g.closePath(); g.fill();
  const shg = g.createLinearGradient(0, y, 0, py); shg.addColorStop(0, 'rgba(255,215,160,0.35)'); shg.addColorStop(1, 'rgba(75,78,134,0.35)'); g.fillStyle = shg; g.fill();
  g.fillStyle = '#7E93CC'; g.beginPath(); g.moveTo(x + w * 0.26, y + h * 0.32); g.quadraticCurveTo(x + w * 0.29, y + h * 0.08, x + w * 0.5, y + h * 0.06); g.quadraticCurveTo(x + w * 0.71, y + h * 0.08, x + w * 0.74, y + h * 0.32); g.fill(); g.fillStyle = 'rgba(246,190,134,0.6)'; g.fillRect(x + w * 0.32, y + h * 0.12, w * 0.12, h * 0.05);
  g.fillStyle = '#D9DDE2'; g.beginPath(); g.roundRect(x - w * 0.03, py - h * 0.24, w * 1.06, h * 0.08, h * 0.04); g.fill(); g.fillStyle = '#FFFFFF'; g.fillRect(x + w * 0.05, py - h * 0.235, w * 0.3, h * 0.015);
  for (const tx of [x + w * 0.06, x + w * 0.86]) { g.fillStyle = '#FF5A3C'; g.beginPath(); g.roundRect(tx, y + h * 0.52, w * 0.08, h * 0.13, 3); g.fill(); const tg = g.createRadialGradient(tx + w * 0.04, y + h * 0.58, 1, tx + w * 0.04, y + h * 0.58, 40); tg.addColorStop(0, 'rgba(255,90,60,0.6)'); tg.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = tg; g.fillRect(tx - 40, y + h * 0.58 - 40, 80, 80); }
  g.fillStyle = '#16120F'; g.beginPath(); g.roundRect(x + w * 0.38, y + h * 0.62, w * 0.24, h * 0.09, 3); g.fill(); g.fillStyle = '#F3EEDF'; g.font = `${Math.round(h * 0.065)}px Teko`; g.textAlign = 'center'; g.fillText('MRL 2468', px, y + h * 0.69);
  g.strokeStyle = '#2A1E16'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, py - h * 0.08); g.lineTo(x, y + h * 0.5); g.quadraticCurveTo(x + w * 0.02, y + h * 0.36, x + w * 0.17, y + h * 0.35); g.quadraticCurveTo(x + w * 0.22, y, x + w * 0.5, y - h * 0.02); g.quadraticCurveTo(x + w * 0.78, y, x + w * 0.83, y + h * 0.35); g.quadraticCurveTo(x + w * 0.98, y + h * 0.36, x + w, y + h * 0.5); g.lineTo(x + w, py - h * 0.08); g.stroke(); }
// paper grain + soft vignette
const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - 0.5) * 8; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0);
const vg = g.createRadialGradient(cx, cy, H * 0.4, cx, cy, H * 1.05); vg.addColorStop(0, 'rgba(40,30,70,0)'); vg.addColorStop(1, 'rgba(40,30,70,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
fs.writeFileSync('../progress/d28-dreamlight.png', c.toBuffer('image/png')); console.log('ok');
