// Two composition sketches of Shrek's layered vertical city (Dec 30 09:47). Rough, for alignment only.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { mix } = await import(R + 'palettes.js'); const { rng } = await import(R + 'rng.js'); const A = await import(R + 'artdirection.js');
const W = 1600, H = 1000;
const SKY_TOP = '#2E4B8F', SKY_MID = '#6A7FC4', SKY_LOW = '#F6BE86', HAZE = '#B8A9CC';
const WALLS = A.PAINT.walls, TRIMS = A.PAINT.trims;
function sky(g) { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, SKY_TOP); s.addColorStop(0.35, SKY_MID); s.addColorStop(0.6, SKY_LOW); s.addColorStop(1, SKY_LOW); g.fillStyle = s; g.fillRect(0, 0, W, H);
  const sx = W * 0.72, sy = 120, sh = g.createRadialGradient(sx, sy, 8, sx, sy, 240); sh.addColorStop(0, 'rgba(255,230,180,0.9)'); sh.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, 400); g.fillStyle = '#FFEBC0'; g.beginPath(); g.arc(sx, sy, 40, 0, 7); g.fill(); }
// one layer: a band of buildings whose base sits at yBase, depth 0 (far) .. 1 (near), x offset for parallax
function layer(g, yBase, depth, seed, xOff = 0, kind = 'mixed', maxH = 9999) {
  const r = rng(seed), toSky = 1 - depth, unit = 18 + depth * 60; // nearer = bigger
  const col = (c) => mix(c, HAZE, toSky * 0.75);
  let x = -200 + (xOff % 400);
  while (x < W + 200) {
    const w = unit * (1.5 + r() * 3), hgt = Math.min(maxH * (0.6 + r() * 0.4), unit * (kind === 'slum' ? 1 + r() * 1.2 : 2 + r() * 5));
    const wall = col(r.pick(WALLS)), top = yBase - hgt;
    if (kind === 'slum') { g.fillStyle = col(r.pick(['#C97A5A', '#8FA3B8', '#D9B48A', '#9C8A7A'])); g.fillRect(x, top, w, hgt + 4); g.fillStyle = col(r.pick(['#2F6FB8', '#6E716F', '#9C4A32', '#2F6FB8'])); g.fillRect(x - 3, top - unit * 0.15, w + 6, unit * 0.2); } // tin and blue tarp roofs
    else {
      // gradient-lit wall: darker at the foot, warm at the top
      const gr = g.createLinearGradient(0, top, 0, yBase); gr.addColorStop(0, mix(wall, '#FFD7A0', 0.2 * depth)); gr.addColorStop(1, mix(wall, '#4B4E86', 0.25)); g.fillStyle = gr; g.fillRect(x, top, w, hgt + 4);
      // roof clutter
      if (r() < 0.6) { g.fillStyle = col('#5E6070'); g.fillRect(x + w * r() * 0.6, top - unit * 0.5, unit * 0.5, unit * 0.5); }
      if (r() < 0.5) { g.strokeStyle = col('#3A3A48'); g.lineWidth = Math.max(1, unit * 0.04); const ax = x + w * r(); g.beginPath(); g.moveTo(ax, top); g.lineTo(ax, top - unit * 0.9); g.moveTo(ax - unit * 0.3, top - unit * 0.8); g.lineTo(ax + unit * 0.3, top - unit * 0.8); g.stroke(); }
      if (r() < 0.12) { g.fillStyle = col(mix(wall, '#FFFFFF', 0.2)); g.beginPath(); g.arc(x + w / 2, top, w * 0.3, Math.PI, 0); g.fill(); } // a dome now and then
      // balconies (chunky ledges) and windows, many lit
      const fh = unit * 0.85;
      for (let y = yBase - fh * 0.8; y > top + fh * 0.3; y -= fh) { g.fillStyle = col(mix(wall, '#FFFFFF', 0.3)); g.fillRect(x - 2, y + fh * 0.32, w + 4, Math.max(1, unit * 0.06)); for (let wx = x + unit * 0.25; wx < x + w - unit * 0.35; wx += unit * 0.6) { const lit = r() < 0.4; g.fillStyle = lit ? (r() < 0.6 ? '#FFD08A' : '#E8F8EE') : col(mix(r.pick(TRIMS), '#1E1A2A', 0.5)); g.fillRect(wx, y - fh * 0.3, unit * 0.3, fh * 0.45); if (lit && depth > 0.3) { g.fillStyle = 'rgba(255,208,138,0.18)'; g.beginPath(); g.arc(wx + unit * 0.15, y - fh * 0.08, unit * 0.45, 0, 7); g.fill(); } } }
    }
    x += w + r() * unit * 0.2;
  }
  // haze between layers: a soft band at the foot of each layer
  const hz = g.createLinearGradient(0, yBase - 40, 0, yBase + 30); hz.addColorStop(0, 'rgba(184,169,204,0)'); hz.addColorStop(1, `rgba(184,169,204,${0.35 * (1 - depth) + 0.1})`); g.fillStyle = hz; g.fillRect(0, yBase - 40, W, 70);
}
function bulbs(g, y, depth, xOff = 0) { const sp = 10 + depth * 20; for (let x = (xOff % sp) - sp; x < W + sp; x += sp) { const yy = y + Math.sin(x / 140) * 10 * depth; const c = ['#FFD27A', '#FF8A5C', '#FFF2C4', '#7FE0FF'][Math.floor((x + 1000) / sp) % 4]; const hg = g.createRadialGradient(x, yy, 0.5, x, yy, 5 + depth * 8); hg.addColorStop(0, c); hg.addColorStop(1, c + '00'); g.fillStyle = hg; g.fillRect(x - 14, yy - 14, 28, 28); } }
function train(g, yDeck, depth, xHead) {
  const u = 18 + depth * 60, col = (c) => mix(c, HAZE, (1 - depth) * 0.6);
  g.fillStyle = col('#8A7A8E'); g.fillRect(0, yDeck, W, u * 0.25); for (let x = 0; x < W; x += u * 2.2) { g.fillRect(x, yDeck, u * 0.35, u * 1.6); g.beginPath(); g.arc(x + u * 1.27, yDeck + u * 0.25, u * 0.92, 0, Math.PI); g.fill(); }
  for (let k = 0; k < 9; k++) { const cx = xHead - k * u * 3.1; if (cx < -u * 3 || cx > W + u * 3) continue; g.fillStyle = col(k === 0 ? '#C8231C' : '#B03A2E'); g.beginPath(); g.roundRect(cx - u * 1.5, yDeck - u * 0.95, u * 3, u * 0.9, u * 0.15); g.fill(); g.fillStyle = col('#F2C318'); g.fillRect(cx - u * 1.5, yDeck - u * 0.32, u * 3, u * 0.08); for (let w = 0; w < 6; w++) { g.fillStyle = '#FFE2A8'; g.fillRect(cx - u * 1.3 + w * u * 0.46, yDeck - u * 0.8, u * 0.3, u * 0.32); } }
  const hg = g.createRadialGradient(xHead + u * 1.5, yDeck - u * 0.5, 2, xHead + u * 1.5, yDeck - u * 0.5, u * 2); hg.addColorStop(0, 'rgba(255,240,200,0.9)'); hg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = hg; g.fillRect(xHead, yDeck - u * 2.5, u * 4, u * 4);
}
function kites(g, r) { for (let i = 0; i < 7; i++) { const kx = 100 + r() * (W - 200), ky = 60 + r() * 200, s = 9 + r() * 9; g.fillStyle = ['#E5197A', '#FFD21F', '#3DAA3A', '#1F6E9C', '#FF5A3C'][i % 5]; g.beginPath(); g.moveTo(kx, ky - s); g.lineTo(kx + s * 0.8, ky); g.lineTo(kx, ky + s); g.lineTo(kx - s * 0.8, ky); g.fill(); } }
function label(g, t, s) { g.fillStyle = 'rgba(22,18,15,0.7)'; g.fillRect(0, H - 70, W, 70); g.fillStyle = '#FFF4D6'; g.font = '30px Teko'; g.fillText(t, 24, H - 38); g.font = '20px Teko'; g.fillText(s, 24, H - 12); }
// stacked layers: far ones sit HIGHER on the canvas, so the city climbs to the top of the frame
const STACK = [ [330, 0.05, 'mixed'], [385, 0.12, 'mixed'], [440, 0.2, 'mixed'], [495, 0.28, 'slum'], [550, 0.37, 'mixed'], [610, 0.46, 'mixed'], [670, 0.55, 'slum'], [730, 0.66, 'mixed'], [790, 0.77, 'slum'], [860, 0.9, 'mixed'] ];
const TRAIN_AT = 5;

// ---- A: behind the car, the road ahead dips under a bridge; the city is a layered wall rising to the top ----
{ const c = createCanvas(W, H), g = c.getContext('2d'), r = rng(5); sky(g); kites(g, r);
  STACK.forEach(([y, d, k], i) => { layer(g, y - 200 + d * 40, d, 100 + i, 0, k, 110 + d * 120); if (i === TRAIN_AT) train(g, y - 200 + d * 40 + 6, d, W * 0.62); if (i === 7) bulbs(g, y - 260 + d * 60, d); });
  // foreground: road coming toward us, dips and turns away under a stone bridge at the middle-bottom
  g.fillStyle = '#9A90A8'; g.beginPath(); g.moveTo(W * 0.18, H); g.lineTo(W * 0.42, H * 0.7); g.lineTo(W * 0.58, H * 0.7); g.lineTo(W * 0.82, H); g.fill();
  g.fillStyle = '#6E6A86'; g.beginPath(); g.moveTo(W * 0.4, H * 0.71); g.quadraticCurveTo(W * 0.5, H * 0.62, W * 0.6, H * 0.71); g.lineTo(W * 0.6, H * 0.74); g.lineTo(W * 0.4, H * 0.74); g.fill(); // tunnel mouth: the road disappears
  g.fillStyle = '#C9AB7C'; g.fillRect(W * 0.3, H * 0.6, W * 0.4, H * 0.05); g.fillStyle = '#B8A48A'; for (let x = W * 0.3; x < W * 0.7; x += 18) g.fillRect(x, H * 0.58, 10, H * 0.02); // bridge parapet with people
  for (let i = 0; i < 12; i++) { const px = W * 0.32 + i * 48, py = H * 0.58; g.fillStyle = ['#E5197A', '#F3EEDF', '#2E4E8F', '#E2A33A'][i % 4]; g.fillRect(px, py - 22, 10, 18); g.fillStyle = '#8A5A3C'; g.beginPath(); g.arc(px + 5, py - 27, 5, 0, 7); g.fill(); }
  for (const side of [-1, 1]) { g.fillStyle = side < 0 ? '#F2C7C0' : '#BFDCCF'; g.beginPath(); g.moveTo(side < 0 ? 0 : W, H * 0.45); g.lineTo(side < 0 ? W * 0.3 : W * 0.7, H * 0.62); g.lineTo(side < 0 ? W * 0.18 : W * 0.82, H); g.lineTo(side < 0 ? 0 : W, H); g.fill(); g.fillStyle = side < 0 ? '#FFD9A0' : '#D8F0E0'; g.beginPath(); g.moveTo(side < 0 ? 0 : W, H * 0.7); g.lineTo(side < 0 ? W * 0.24 : W * 0.76, H * 0.78); g.lineTo(side < 0 ? W * 0.2 : W * 0.8, H * 0.92); g.lineTo(side < 0 ? 0 : W, H * 0.9); g.fill(); }
  bulbs(g, H * 0.5, 1);
  g.fillStyle = '#F2EAD6'; g.beginPath(); g.roundRect(W * 0.44, H * 0.8, W * 0.12, H * 0.09, 18); g.fill(); g.fillStyle = '#7E93CC'; g.beginPath(); g.roundRect(W * 0.465, H * 0.765, W * 0.07, H * 0.05, 12); g.fill(); g.fillStyle = '#FF5A3C'; g.fillRect(W * 0.448, H * 0.83, 12, 10); g.fillRect(W * 0.545, H * 0.83, 12, 10);
  label(g, 'A · Behind the car: the road dips under a bridge and out of view; the city rises ahead as a wall of ~10 depth layers', 'Far layers sit higher and fade into the sky; a local train crosses the middle layers; lights, kites, bulb strings. The view never reaches a horizon.');
  fs.writeFileSync('../progress/L1-layered-city-A.png', c.toBuffer('image/png')); }

// ---- B: side-on along the foot of the L; layers slide past each other at different speeds ----
{ const c = createCanvas(W, H), g = c.getContext('2d'), r = rng(9); sky(g); kites(g, r);
  STACK.forEach(([y, d, k], i) => { layer(g, y - 200 + d * 40, d, 200 + i, -d * 300, k, 110 + d * 120); if (i === TRAIN_AT) train(g, y - 200 + d * 40 + 6, d, W * 0.35); if (i === 7) bulbs(g, y - 260, d, -d * 300); });
  // foreground street, side-on: footpath, shops, the car moving left to right
  g.fillStyle = '#F1D9A7'; g.fillRect(0, H * 0.68, W, H * 0.12); for (let x = 0; x < W; x += 140) { g.fillStyle = ['#FFD9A0', '#D8F0E0', '#FFE2A8'][(x / 140) % 3]; g.fillRect(x + 12, H * 0.7, 110, H * 0.09); g.fillStyle = ['#D7261E', '#FFD21F', '#1F3FA6', '#E5197A', '#3DAA3A'][(x / 140) % 5]; g.fillRect(x + 8, H * 0.675, 118, 18); }
  g.fillStyle = '#B8AC98'; g.fillRect(0, H * 0.8, W, H * 0.03); g.fillStyle = '#9A90A8'; g.fillRect(0, H * 0.83, W, H * 0.17);
  for (let x = 0; x < W; x += 30) { g.fillStyle = (x / 30) % 2 ? '#1E1A1A' : '#F2C318'; g.fillRect(x, H * 0.828, 30, 6); }
  for (let i = 0; i < 22; i++) { const px = 30 + i * 72 + r() * 20, py = H * 0.8; g.fillStyle = ['#E5197A', '#F3EEDF', '#2E4E8F', '#E2A33A', '#1F6E5C'][i % 5]; g.beginPath(); g.roundRect(px, py - 34, 14, 24, 4); g.fill(); g.fillStyle = '#3A2A30'; g.fillRect(px + 2, py - 10, 4, 10); g.fillRect(px + 8, py - 10, 4, 10); g.fillStyle = '#8A5A3C'; g.beginPath(); g.arc(px + 7, py - 40, 7, 0, 7); g.fill(); }
  // Ambassador side-on
  const ax = W * 0.42, ay = H * 0.9; g.fillStyle = '#F2EAD6'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax, ay - 40); g.quadraticCurveTo(ax + 20, ay - 50, ax + 60, ay - 52); g.quadraticCurveTo(ax + 90, ay - 95, ax + 150, ay - 96); g.quadraticCurveTo(ax + 200, ay - 95, ax + 220, ay - 54); g.quadraticCurveTo(ax + 270, ay - 50, ax + 280, ay - 36); g.lineTo(ax + 280, ay); g.fill(); g.fillStyle = '#7E93CC'; g.beginPath(); g.moveTo(ax + 78, ay - 56); g.quadraticCurveTo(ax + 100, ay - 88, ax + 145, ay - 89); g.lineTo(ax + 148, ay - 56); g.fill(); g.beginPath(); g.moveTo(ax + 156, ay - 56); g.lineTo(ax + 156, ay - 89); g.quadraticCurveTo(ax + 195, ay - 86, ax + 208, ay - 56); g.fill();
  g.fillStyle = '#1E1A1A'; for (const wx of [ax + 55, ax + 225]) { g.beginPath(); g.arc(wx, ay, 22, 0, 7); g.fill(); g.fillStyle = '#C9C9C9'; g.beginPath(); g.arc(wx, ay, 9, 0, 7); g.fill(); g.fillStyle = '#1E1A1A'; }
  // parallax arrows
  g.strokeStyle = 'rgba(255,244,214,0.85)'; g.lineWidth = 3; g.font = '20px Teko'; g.fillStyle = '#FFF4D6';
  [[H * 0.12, 'far layers: slow', 60], [H * 0.38, 'middle layers + train', 160], [H * 0.62, 'near layers: fast', 320]].forEach(([y, t, len]) => { g.beginPath(); g.moveTo(W - 40 - len, y); g.lineTo(W - 40, y); g.lineTo(W - 52, y - 8); g.moveTo(W - 40, y); g.lineTo(W - 52, y + 8); g.stroke(); g.fillText(t, W - 40 - len, y - 12); });
  label(g, 'B · Side-on, driving along the foot of the L: the layered city slides past in parallax as you move', 'Each layer moves at its own speed (multiplane camera / scroll-parallax intro). The train runs across the middle layers; the street with shops and people is the front layer.');
  fs.writeFileSync('../progress/L2-layered-city-B.png', c.toBuffer('image/png')); }
console.log('ok');
