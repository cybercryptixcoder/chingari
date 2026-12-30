// Signboard mockup: view A. Bombay painted as if by its own sign painters.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { mix } = await import(R + 'palettes.js'); const { rng } = await import(R + 'rng.js');
const W = 1600, H = 1000, cx = 800, cy = 640, F = 700, CAMY = 1.7;
const c = createCanvas(W, H), g = c.getContext('2d');
const SHADE = '#5B4E9A', INK = '#2A1E2E', HAZE = '#B9A6CF';
const P = (X, Y, Z) => [cx + F * X / Z, cy - F * (Y - CAMY) / Z];
const r0 = rng(1980);
function poly(pts) { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); }
function bbox(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
// flat paint + brush grain following a direction, + soft blotches
function paint(pts, col, { dir = 0, grain = 1, len = 18, seed = 1, lift = 0.07 } = {}) {
  const r = rng(seed); poly(pts); g.fillStyle = col; g.fill(); g.save(); poly(pts); g.clip();
  const [x0, y0, x1, y1] = bbox(pts), area = (x1 - x0) * (y1 - y0), n = Math.min(4000, area / 40 * grain);
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = len * (0.5 + r()), a = dir + (r() - 0.5) * 0.25;
    g.strokeStyle = mix(col, r() < 0.5 ? '#FFF4DC' : SHADE, lift * (0.4 + r())); g.globalAlpha = 0.35 + r() * 0.4; g.lineWidth = 0.8 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; g.restore();
}
function bevel(pts, col, w = 2) { g.lineWidth = w; g.strokeStyle = mix(col, '#FFF6E0', 0.45); g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); g.lineTo(...pts[2]); g.stroke(); g.strokeStyle = mix(col, SHADE, 0.55); g.beginPath(); g.moveTo(...pts[2]); g.lineTo(...pts[3]); g.lineTo(...pts[0]); g.stroke(); }
function chips(x, y, w, h, under, n, seed, clip) { const r = rng(seed); if (clip) { g.save(); poly(clip); g.clip(); } g.fillStyle = under; for (let i = 0; i < n; i++) { const edge = r() < 0.5, px = edge ? x + r() * w : x + (r() < 0.5 ? 0 : w), py = edge ? y + (r() < 0.5 ? 0 : h) : y + r() * h, s = 2 + r() * 6; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, rr = s * (0.5 + r() * 0.6); k ? g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr) : g.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } g.fill(); } if (clip) g.restore(); }
function glow(x, y, rad, col, a = 0.8) { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.globalAlpha = 1; }
// map unit square onto a quad (affine, good for short strips) to paint signs on walls
function onQuad(q, w, h, fn) { const [p00, p10, , p01] = q; g.save(); g.transform((p10[0] - p00[0]) / w, (p10[1] - p00[1]) / w, (p01[0] - p00[0]) / h, (p01[1] - p00[1]) / h, p00[0], p00[1]); fn(); g.restore(); }
function bevelText(t, x, y, size, font, fill, shade = INK) { g.font = `${size}px "${font}"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = shade; g.fillText(t, x + size * 0.06, y + size * 0.07); g.fillStyle = mix(fill, '#FFFFFF', 0.4); g.fillText(t, x - size * 0.025, y - size * 0.025); g.fillStyle = fill; g.fillText(t, x, y); }

// ---------- L4 sky: painted bands, sun disc, clouds, kites, crows ----------
const sky = [['#27386F', 0], ['#45478E', 120], ['#7E66A6', 230], ['#D9847E', 330], ['#F7B888', 400]];
for (let i = 0; i < sky.length; i++) paint([[0, sky[i][1]], [W, sky[i][1]], [W, i < sky.length - 1 ? sky[i + 1][1] + 6 : 560], [0, i < sky.length - 1 ? sky[i + 1][1] + 6 : 560]], sky[i][0], { dir: 0, len: 60, grain: 0.5, seed: 10 + i, lift: 0.12 });
glow(1110, 250, 170, '#FFD9A0', 0.6); g.fillStyle = '#FFE7B0'; g.beginPath(); g.arc(1110, 250, 46, 0, 7); g.fill();
for (let i = 0; i < 7; i++) { const r = rng(30 + i), x = r() * W, y = 70 + r() * 260, w = 140 + r() * 220; paint([[x, y], [x + w, y - 4], [x + w * 0.9, y + 14], [x + 10, y + 16]], mix('#B88CB8', '#FFC9A0', y / 400), { dir: 0, len: 40, grain: 0.8, seed: 40 + i }); g.fillStyle = mix('#FFD6A8', '#FFF', 0.2); g.globalAlpha = 0.6; g.fillRect(x + 12, y + 1, w * 0.7, 3); g.globalAlpha = 1; }
const kites = [[300, 180, '#E5197A', 0.3], [520, 120, '#FFD21F', -0.2], [1360, 160, '#1F9C6E', 0.15], [1240, 230, '#FF5A3C', -0.35]];
for (const [x, y, col, a] of kites) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, -16); g.lineTo(12, 0); g.lineTo(0, 18); g.lineTo(-12, 0); g.fill(); g.strokeStyle = mix(col, '#FFF', 0.5); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 18); g.moveTo(-12, 0); g.lineTo(12, 0); g.stroke(); g.restore(); g.strokeStyle = 'rgba(255,240,220,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 18); g.quadraticCurveTo(x + 40, y + 160, x + (x < 800 ? -60 : 60), y + 330); g.stroke(); }
g.strokeStyle = '#2A2240'; g.lineWidth = 2.2; for (let i = 0; i < 9; i++) { const r = rng(60 + i), x = 860 + r() * 380, y = 200 + r() * 90, s = 6 + r() * 4; g.beginPath(); g.moveTo(x - s, y - s * 0.3); g.quadraticCurveTo(x - s * 0.4, y - s * 0.7, x, y); g.quadraticCurveTo(x + s * 0.4, y - s * 0.7, x + s, y - s * 0.3); g.stroke(); }

// ---------- L3 the climbing city on the hill (a wall of unique buildings) ----------
paint([[0, 520], [0, 300], [260, 250], [560, 190], [820, 150], [1040, 190], [1320, 250], [W, 300], [W, 520]], mix('#6E6197', HAZE, 0.35), { dir: -0.2, len: 24, grain: 0.6, seed: 70 });
// mill chimney in front of the sun
paint([[1094, 330], [1101, 168], [1119, 168], [1126, 330]], '#5A4A6E', { dir: 1.57, len: 14, seed: 71 }); g.fillStyle = '#7A6A86'; g.fillRect(1097, 168, 26, 7); g.fillStyle = 'rgba(210,190,210,0.5)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(1112 + k * 16, 156 - k * 10, 10 + k * 3, 6 + k * 2, 0, 0, 7); g.fill(); }
const WALLS = ['#E8B4A0', '#9FC6C0', '#F2D48A', '#C9B6E0', '#E9967A', '#B6D49A', '#F0C2CF', '#8FB3DA', '#E7CDA8', '#D98F6B', '#A7D3E0', '#F4E2B8', '#E3A6C0', '#C4D7A0', '#F6C38E', '#B9C2E8'];
const TRIMS = ['#3D6E8A', '#9C3B2E', '#2F6B4F', '#6B3F7A', '#C98A2B', '#2E4E8F', '#1F7A7A', '#B0473A'];
const LIT = ['#FFD08A', '#FFE7B0', '#D8F7E6', '#FFC2A8', '#FFE28A', '#F7F2D2'];
function building(x, base, w, h, depth, seed) {
  const r = rng(seed), wall = mix(r.pick(WALLS), HAZE, (1 - depth) * 0.55), trim = mix(r.pick(TRIMS), HAZE, (1 - depth) * 0.5);
  const kind = r(), top = base - h, win = r.int(0, 4);
  paint([[x, base], [x, top], [x + w, top], [x + w, base]], wall, { dir: 1.57, len: 6 + depth * 12, grain: 0.9, seed: seed + 1, lift: 0.1 });
  g.fillStyle = mix(wall, SHADE, 0.38); g.fillRect(x + w * 0.86, top, w * 0.14, h);
  g.fillStyle = mix(wall, '#FFF4DC', 0.35); g.fillRect(x, top, w * 0.86, Math.max(1.5, depth * 3));
  // roofline: one of many
  const rc = mix(r.pick(['#8A7F8C', '#5F6E7A', '#7E5A4A', '#3B3F4A', '#9C8A70']), HAZE, (1 - depth) * 0.6);
  if (kind < 0.18) { g.fillStyle = rc; g.beginPath(); g.moveTo(x - 3, top); g.lineTo(x + w / 2, top - h * 0.2); g.lineTo(x + w + 3, top); g.fill(); }
  else if (kind < 0.36) { const tw = w * (0.18 + r() * 0.2), tx = x + w * r() * 0.6; g.fillStyle = mix(r.pick(['#3B3F4A', '#2C5E8C', '#E7E0D0', '#3C6A4A']), HAZE, (1 - depth) * 0.6); g.fillRect(tx, top - tw * 0.85, tw, tw * 0.85); g.fillRect(tx + tw * 0.1, top - tw * 0.85 - 2, tw * 0.8, 2); if (depth > 0.5) { g.fillStyle = '#F3EEDF'; g.font = `${tw * 0.35}px Teko`; g.textAlign = 'center'; g.fillText(String(r.int(1, 48)), tx + tw / 2, top - tw * 0.3); } }
  else if (kind < 0.46) { g.fillStyle = mix(wall, '#FFF', 0.25); g.beginPath(); g.arc(x + w / 2, top, w * 0.26, Math.PI, 0); g.fill(); g.fillStyle = mix('#E5B93A', HAZE, 1 - depth); g.fillRect(x + w / 2 - 1, top - w * 0.38, 2, w * 0.12); }
  else if (kind < 0.6) { g.fillStyle = mix(trim, '#FFF', 0.15); for (let k = 0; k < w; k += 5 + r.int(0, 4)) g.fillRect(x + k, top - 5, 3, 5); }
  else if (kind < 0.74) { g.fillStyle = rc; g.beginPath(); g.moveTo(x - 2, top + 2); g.lineTo(x + w + 2, top - 7); g.lineTo(x + w + 2, top); g.lineTo(x - 2, top + 6); g.fill(); }
  else if (kind < 0.84) { g.fillStyle = mix(r.pick(['#C8231C', '#F2C318', '#1F3FA6']), HAZE, (1 - depth) * 0.5); g.fillRect(x + w * 0.1, top - h * 0.22, w * 0.6, h * 0.18); g.fillStyle = mix('#3A3030', HAZE, 1 - depth); g.fillRect(x + w * 0.2, top - h * 0.04, 1.5, h * 0.04); g.fillRect(x + w * 0.6, top - h * 0.04, 1.5, h * 0.04); }
  else { g.strokeStyle = mix('#4A4060', HAZE, 1 - depth); g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * 0.3, top); g.lineTo(x + w * 0.3, top - h * 0.3); g.moveTo(x + w * 0.3 - 6, top - h * 0.26); g.lineTo(x + w * 0.3 + 6, top - h * 0.26); g.stroke(); }
  // windows: five different families
  const fh = 8 + depth * 18, ww = 3 + depth * 9, gap = ww * (1.3 + r() * 1.0);
  for (let y = base - fh * 0.85; y > top + fh * 0.4; y -= fh) { if (win === 3 && depth > 0.4) { g.fillStyle = trim; g.fillRect(x + 2, y + 1, w * 0.84 - 4, Math.max(1, depth * 3)); }
    for (let wx = x + gap * 0.45; wx < x + w * 0.84 - ww; wx += gap) {
      const lit = r() < 0.42; g.fillStyle = lit ? r.pick(LIT) : mix(trim, '#20182A', 0.35);
      if (win === 1) { g.beginPath(); g.moveTo(wx, y); g.lineTo(wx, y - fh * 0.4); g.arc(wx + ww / 2, y - fh * 0.4, ww / 2, Math.PI, 0); g.lineTo(wx + ww, y); g.fill(); }
      else if (win === 2) g.fillRect(wx, y - fh * 0.62, ww * 1.4, fh * 0.42);
      else if (win === 4) { g.fillRect(wx, y - fh * 0.6, ww, fh * 0.6); g.fillStyle = mix(trim, '#FFF', 0.2); g.fillRect(wx - 1, y - fh * 0.66, ww + 2, 2); }
      else g.fillRect(wx, y - fh * 0.55, ww, fh * 0.55);
      if (lit && depth > 0.35) glow(wx + ww / 2, y - fh * 0.3, ww * 1.6, '#FFC878', 0.22);
      if (!lit && win === 0 && r() < 0.5) { g.fillStyle = mix(trim, '#FFF', 0.25); g.fillRect(wx - 1, y - fh * 0.55, 2, fh * 0.55); } } }
  if (depth > 0.4 && r() < 0.35) { const ly = base - fh * (1 + r.int(0, 2)); g.strokeStyle = '#5A4E5E'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, ly); g.quadraticCurveTo(x + w / 2, ly + 5, x + w - 2, ly); g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = r.pick(['#E5197A', '#FFD21F', '#F3EEDF', '#2E9C8C', '#C8231C']); g.fillRect(x + 6 + k * (w - 12) / 4, ly + 2, 4 + depth * 3, 6 + depth * 6); } }
  if (depth > 0.3) chips(x, top, w, h, mix(wall, '#D9CBB5', 0.6), Math.round(w / 12), seed + 3, [[x, base], [x, top], [x + w, top], [x + w, base]]);
}
const rows = [[200, 0.1], [235, 0.17], [272, 0.25], [312, 0.33], [352, 0.42], [394, 0.51], [436, 0.6], [478, 0.7]];
rows.forEach(([base, d], ri) => { let x = -20 - ri * 9; const r = rng(200 + ri); while (x < W) { const w = (26 + d * 90) * (0.6 + r() * 1.2), h = (20 + d * 80) * (0.5 + r() * 1.0); if (!(ri < 4 && x > 1080 && x < 1140)) building(x, base, w, h, d, 1000 + ri * 100 + Math.round(x)); x += w + r() * 5; } });
// temple on the crest + bulbs climbing down the hill
{ const tx = 760, ty = 186; g.fillStyle = mix('#F3E4C8', HAZE, 0.3); g.fillRect(tx - 24, ty - 30, 48, 30); g.beginPath(); g.moveTo(tx - 20, ty - 30); g.quadraticCurveTo(tx, ty - 92, tx + 20, ty - 30); g.fill(); g.fillStyle = '#E25A2C'; g.beginPath(); g.moveTo(tx, ty - 104); g.lineTo(tx + 15, ty - 98); g.lineTo(tx, ty - 92); g.fill(); g.strokeStyle = '#4A3A3A'; g.lineWidth = 1; g.beginPath(); g.moveTo(tx, ty - 104); g.lineTo(tx, ty - 86); g.stroke(); for (let k = 0; k < 14; k++) { const a = k / 13; glow(tx - 20 + a * 40, ty - 30 - Math.sin(a * Math.PI) * 58, 5, '#FFE08A', 0.9); } }
for (let k = 0; k < 46; k++) { const t = k / 45, x = 760 - t * 520, y = 186 + t * 270 + Math.sin(t * 11) * 8; glow(x, y, 5, ['#FFD27A', '#FF8A5C', '#FFF2C4', '#7FE0FF'][k % 4], 0.95); }

// ---------- L2 the railway bridge across the frame, train on it ----------
const BZ = 34, bL = P(-60, 0, BZ), bR = P(60, 0, BZ);
const deckTop = P(0, 9.2, BZ)[1], deckBot = P(0, 6.6, BZ)[1], railY = P(0, 9.4, BZ)[1];
paint([[0, deckTop], [W, deckTop], [W, deckBot], [0, deckBot]], '#8C3A3A', { dir: 0, len: 30, seed: 300, lift: 0.12 });
g.fillStyle = mix('#8C3A3A', '#FFF4DC', 0.35); g.fillRect(0, deckTop, W, 3); g.fillStyle = mix('#8C3A3A', SHADE, 0.5); g.fillRect(0, deckBot - 4, W, 4);
for (let x = -20; x < W; x += 56) { g.strokeStyle = mix('#8C3A3A', SHADE, 0.35); g.lineWidth = 4; g.beginPath(); g.moveTo(x, deckTop + 4); g.lineTo(x + 28, deckBot - 4); g.lineTo(x + 56, deckTop + 4); g.stroke(); for (const rx of [x + 4, x + 52]) { g.fillStyle = '#E8C6A0'; g.beginPath(); g.arc(rx, deckTop + 8, 1.6, 0, 7); g.fill(); } }
// painted lettering on the girder (invented)
g.save(); bevelText('MAHIM–DADAR SECTION  ·  1931', 420, (deckTop + deckBot) / 2, 20, 'Teko', '#F3DFA8', '#4A1E22'); g.restore();
// piers + the underpass (road dips under and turns left)
const ux0 = P(-6, 0, BZ)[0], ux1 = P(6, 0, BZ)[0], uy = P(0, 0, BZ)[1];
for (const px of [ux0 - 40, ux1 + 10]) paint([[px, deckBot], [px + 30, deckBot], [px + 34, uy + 4], [px - 4, uy + 4]], '#B9A48E', { dir: 1.57, len: 10, seed: 310 + px, lift: 0.12 });
paint([[0, deckBot], [W, deckBot], [W, uy + 2], [0, uy + 2]], '#B49C8A', { dir: 0, len: 12, seed: 315, lift: 0.14 }); for (let yy = deckBot + 10; yy < uy; yy += 12) { g.strokeStyle = 'rgba(80,60,90,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); }
paint([[ux0 - 10, deckBot], [ux1 + 10, deckBot], [ux1 + 10, uy + 2], [ux0 - 10, uy + 2]], '#3B2F4E', { dir: 0, len: 20, seed: 320 });
glow((ux0 + ux1) / 2 - 30, uy - 10, 90, '#FFB060', 0.55); // warm light round the corner
// overhead wire masts
for (let x = 40; x < W; x += 210) { g.fillStyle = '#4A4060'; g.fillRect(x, railY - 70, 5, 70); g.fillRect(x - 10, railY - 70, 28, 4); }
g.strokeStyle = '#3A3050'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, railY - 64); g.lineTo(W, railY - 64); g.stroke(); g.beginPath(); g.moveTo(0, railY - 58); for (let x = 0; x <= W; x += 105) g.quadraticCurveTo(x + 52, railY - 50, x + 105, railY - 58); g.stroke();
// the local train: maroon + cream, lit windows, doors full of commuters, a blue spark on the wire
const carW = 300, ch2 = 74, ty2 = railY - ch2;
for (let k = 0; k < 5; k++) { const x0 = 300 + k * (carW + 8); if (x0 > W) break;
  const body = [[x0, railY], [x0, ty2 + 8], [x0 + 8, ty2], [x0 + carW - 8, ty2], [x0 + carW, ty2 + 8], [x0 + carW, railY]];
  paint(body, '#8E2C34', { dir: 0, len: 22, seed: 400 + k, lift: 0.1 }); g.fillStyle = '#EFD8A6'; g.fillRect(x0, ty2 + 14, carW, 26);
  g.fillStyle = mix('#8E2C34', '#FFF4DC', 0.35); g.fillRect(x0 + 8, ty2, carW - 16, 3);
  for (let wx = x0 + 18; wx < x0 + carW - 22; wx += 24) { const door = ((wx - x0) / 24 | 0) % 5 === 2; g.fillStyle = door ? '#2A1E2E' : rng(wx)() < 0.85 ? '#FFE3A0' : '#FFF4D0'; g.fillRect(wx, ty2 + 16, 16, door ? 44 : 20);
    if (door) { for (let p = 0; p < 2; p++) { g.fillStyle = ['#F3EEDF', '#2E9C8C', '#E2A33A'][(wx + p) % 3]; g.fillRect(wx + 2 + p * 8, ty2 + 22, 6, 18); g.fillStyle = '#7A4A32'; g.beginPath(); g.arc(wx + 5 + p * 8, ty2 + 20, 3.4, 0, 7); g.fill(); } } }
  glow(x0 + carW / 2, railY + 30, 140, '#FFD08A', 0.18); }
// waving arm from the first door
g.strokeStyle = '#7A4A32'; g.lineWidth = 3; g.beginPath(); g.moveTo(436, ty2 + 26); g.lineTo(424, ty2 + 10); g.stroke();
// the chingari: blue spark at the pantograph
{ const sx = 520, sy = railY - 60; glow(sx, sy, 26, '#9FE8FF', 0.9); g.strokeStyle = '#E9FBFF'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * 12, sy + Math.sin(a) * 12); g.stroke(); } g.strokeStyle = '#2A2240'; g.lineWidth = 2; g.beginPath(); g.moveTo(500, ty2); g.lineTo(520, sy); g.lineTo(540, ty2); g.stroke(); }

// ---------- L1 the two street fronts (left sunlit, right in lavender shade); every building its own ----------
const SIGNS = [['SITARA COLD DRINKS', '#C8231C', '#FFD21F', 'Alfa Slab One'], ['गणेश किराना', '#1F6E5C', '#FFF4D6', 'Yatra One'], ['CHANDNI RADIO HOUSE', '#1F3FA6', '#FFE7B0', 'Teko'], ['BOMBAY BEAUTY TAILORS', '#F2C318', '#2A1E2E', 'Alfa Slab One'], ['श्री साई टी हाउस', '#E5197A', '#FFF4D6', 'Yatra One'], ['NEW INDIA HARDWARE', '#2F6B4F', '#F3DFA8', 'Teko'], ['MOTI SWEETS', '#F7A823', '#5A1E10', 'Alfa Slab One'], ['लक्ष्मी स्टोर्स', '#6B3F7A', '#FFE7B0', 'Yatra One']];
let signI = 0;
function facade(side, z0, z1, h, seed, style) {
  const X = side * 6.2, r = rng(seed), lit = side < 0, zz = n => z0 + (z1 - z0) * n;
  const q = [P(X, 0, z0), P(X, h, z0), P(X, h, z1), P(X, 0, z1)];
  let wall = WALLS[(seed * 7) % WALLS.length]; const trim = TRIMS[(seed * 3) % TRIMS.length]; if (!lit) wall = mix(wall, SHADE, 0.42);
  paint(q, wall, { dir: Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]), len: 26, grain: 1.2, seed: seed + 1, lift: 0.1 });
  // a strip of the side wall where it steps back (shows thickness and a lane)
  const sideW = [P(X, 0, z1), P(X, h, z1), P(X + side * 1.2, h, z1), P(X + side * 1.2, 0, z1)]; poly(sideW); g.fillStyle = mix(wall, SHADE, lit ? 0.5 : 0.25); g.fill();
  const fl = 3.0 + r() * 0.5;
  for (let fy = 3.9, fi = 0; fy < h - 1.4; fy += fl, fi++) {
    if (style === 'balcony' || (style === 'mixed' && fi % 2 === 0)) { const bal = [P(X, fy, zz(0.04)), P(X, fy + 1.0, zz(0.04)), P(X, fy + 1.0, zz(0.96)), P(X, fy, zz(0.96))]; poly(bal); g.fillStyle = lit ? trim : mix(trim, SHADE, 0.3); g.fill();
      g.strokeStyle = mix(trim, '#FFF4DC', 0.4); g.lineWidth = 1; for (let k = 0; k <= 24; k++) { const a = P(X, fy, zz(0.04 + k * 0.0383)), b = P(X, fy + 1.0, zz(0.04 + k * 0.0383)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
    if (style === 'chhajja') { const ch = [P(X, fy + 2.75, zz(0.02)), P(X + side * -0.5, fy + 2.95, zz(0.02)), P(X + side * -0.5, fy + 2.95, zz(0.98)), P(X, fy + 2.75, zz(0.98))]; poly(ch); g.fillStyle = mix(wall, SHADE, 0.45); g.fill(); }
    const nW = style === 'deco' ? 3 : 4 + (seed % 3);
    for (let k = 0; k < nW; k++) { const t0 = 0.08 + k * 0.84 / nW, t1 = t0 + 0.84 / nW * (style === 'deco' ? 0.75 : 0.5);
      const top = style === 'deco' ? 2.4 : 2.6, wq = [P(X, fy + 1.25, zz(t0)), P(X, fy + top, zz(t0)), P(X, fy + top, zz(t1)), P(X, fy + 1.25, zz(t1))];
      poly(wq); const on = r() < 0.4; g.fillStyle = on ? r.pick(LIT) : mix(wall, INK, 0.55); g.fill(); bevel(wq, wall, 1.5);
      if (on) { const m = wq.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); glow(m[0], m[1], Math.abs(wq[2][0] - wq[0][0]) * 1.2, '#FFC878', 0.3); }
      if (!on && style !== 'deco') { g.fillStyle = mix(trim, lit ? '#FFF' : SHADE, 0.2); const s0 = P(X, fy + 1.25, zz(t0 - 0.03)), s1 = P(X, fy + top, zz(t0)); g.fillRect(s0[0], s1[1], (s1[0] - s0[0]) || 2, s0[1] - s1[1]); } }
    if (r() < 0.4) { const a = P(X, fy + 2.9, zz(0.08)), b = P(X, fy + 2.9, zz(0.9)); g.strokeStyle = '#4A3A3A'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); for (let k = 0; k < 4; k++) { const t = 0.12 + k * 0.2 + r() * 0.05, p1 = P(X, fy + 2.9, zz(t)), p2 = P(X, fy + 2.0, zz(t + 0.06)); g.fillStyle = r.pick(['#C8231C', '#FFD21F', '#F3EEDF', '#2E9C8C', '#E5197A']); g.fillRect(Math.min(p1[0], p2[0]), p1[1], Math.abs(p2[0] - p1[0]), p2[1] - p1[1]); } }
    if (r() < 0.3) { const p = P(X + side * -0.3, fy + 1.0, zz(0.15 + r() * 0.6)), s = F / zz(0.5) / 14; g.fillStyle = '#3E8A3E'; g.beginPath(); g.arc(p[0], p[1] - 4 * s, 4 * s, 0, 7); g.fill(); g.fillStyle = '#B0573A'; g.fillRect(p[0] - 3 * s, p[1] - 2 * s, 6 * s, 4 * s); }
  }
  // roofline per style
  const tq = q[1], tf = q[2];
  if (style === 'deco') { const nm = [P(X, h, zz(0.3)), P(X, h + 2.2, zz(0.3)), P(X, h + 2.2, zz(0.55)), P(X, h, zz(0.55))]; poly(nm); g.fillStyle = mix(wall, '#FFF4DC', 0.2); g.fill(); bevel(nm, wall, 2); }
  else if (style === 'balcony') { const tk = [P(X + side * 0.8, h, zz(0.6)), P(X + side * 0.8, h + 1.4, zz(0.6)), P(X + side * 0.8, h + 1.4, zz(0.8)), P(X + side * 0.8, h, zz(0.8))]; poly(tk); g.fillStyle = '#3B3F4A'; g.fill(); }
  else if (style === 'chhajja') { const rf = [tq, P(X + side * 1.5, h + 1.6, z0), P(X + side * 1.5, h + 1.6, z1), tf]; poly(rf); g.fillStyle = lit ? '#9C5A3A' : mix('#9C5A3A', SHADE, 0.4); g.fill(); g.strokeStyle = mix('#9C5A3A', '#FFF4DC', 0.3); g.lineWidth = 1; for (let k = 0; k < 14; k++) { const a = P(X, h, zz(k / 14)), b = P(X + side * 1.5, h + 1.6, zz(k / 14)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
  else { g.strokeStyle = mix(trim, '#FFF', 0.1); g.lineWidth = 2; for (let k = 0; k < 18; k++) { const a = P(X, h, zz(k / 18)), b = P(X, h + 0.8, zz(k / 18)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } }
  // ground floor: open shop with a lit interior and shelves, painted board above
  const s = SIGNS[signI++ % SIGNS.length];
  const shop = [P(X, 0, zz(0.05)), P(X, 2.6, zz(0.05)), P(X, 2.6, zz(0.95)), P(X, 0, zz(0.95))];
  poly(shop); g.fillStyle = '#4A3226'; g.fill(); g.save(); poly(shop); g.clip(); const sc = shop.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); glow(sc[0], sc[1], Math.abs(shop[2][0] - shop[0][0]) * 0.7, '#FFC070', 0.9);
  for (const yy of [0.7, 1.3, 1.9]) { const a = P(X, yy, zz(0.06)), b = P(X, yy, zz(0.94)); g.strokeStyle = '#7A5030'; g.lineWidth = 2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); for (let k = 0; k < 16; k++) { const t = 0.08 + k * 0.053, p = P(X, yy + 0.05, zz(t)), sz = F / zz(t) * 0.22; g.fillStyle = r.pick(['#E5197A', '#FFD21F', '#3DAA3A', '#F3EEDF', '#FF7A3C', '#2E6BD0', '#C9A06A']); g.fillRect(p[0], p[1] - sz, sz * 0.7, sz); } }
  g.restore();
  const board = [P(X, 2.7, zz(0.03)), P(X, 3.7, zz(0.03)), P(X, 3.7, zz(0.97)), P(X, 2.7, zz(0.97))];
  paint(board, s[1], { dir: 0, len: 16, seed: seed + 9, lift: 0.08 }); bevel(board, s[1], 2.5);
  // letters read left-to-right on screen whichever side the board is on
  const qq = side < 0 ? [board[1], board[2], board[3], board[0]] : [board[2], board[1], board[0], board[3]];
  onQuad(qq, 1000, 100, () => bevelText(s[0], 500, 54, s[3] === 'Teko' ? 82 : 58, s[3], s[2]));
  chips(0, 0, W, H, '#C9C2B4', 0, 0);
  const [bx0, by0, bx1, by1] = bbox(board); chips(bx0, by0, bx1 - bx0, by1 - by0, '#C9C2B4', 14, seed + 11, board);
  const [qx0, qy0, qx1, qy1] = bbox(q); chips(qx0, qy0, qx1 - qx0, qy1 - qy0, mix(wall, '#D9CBB5', 0.6), 40, seed + 12, q);
  // a ghost sign fading on one wall
  if (seed % 5 === 2) { const gq = [P(X, h - 3.2, zz(0.15)), P(X, h - 1.6, zz(0.15)), P(X, h - 1.6, zz(0.8)), P(X, h - 3.2, zz(0.8))]; g.globalAlpha = 0.28; onQuad(side < 0 ? [gq[1], gq[2], gq[3], gq[0]] : [gq[2], gq[1], gq[0], gq[3]], 1000, 100, () => bevelText('KAMAL BIDI', 500, 52, 70, 'Alfa Slab One', '#F3EEDF')); g.globalAlpha = 1; }
}
// far to near, each with its own height and style; gaps between some (lanes)
const STY = ['balcony', 'chhajja', 'deco', 'mixed', 'plain'];
const L = [[25, 32, 13, 11, 'deco'], [19.5, 24.4, 9, 12, 'chhajja'], [14, 19, 11.5, 13, 'mixed'], [10, 13.4, 7.5, 14, 'chhajja'], [3.4, 9.6, 10, 15, 'balcony']];
const Rr = [[26, 32, 9, 21, 'chhajja'], [20, 25.4, 14, 22, 'balcony'], [15.5, 19.4, 8, 23, 'plain'], [11, 15, 12, 24, 'deco'], [3.6, 10.4, 9, 25, 'mixed']];
for (let i = 0; i < L.length; i++) { facade(-1, ...L[i]); facade(1, ...Rr[i]); }
// cinema hoarding high on the right, half painted, painter on the scaffold
{ const q = [P(6.2, 14.6, 20.4), P(6.2, 19.4, 20.4), P(6.2, 19.4, 25), P(6.2, 14.6, 25)];
  paint(q, '#F2E6CC', { dir: 0, len: 20, seed: 700 }); const [x0, y0, x1, y1] = bbox(q);
  g.save(); poly(q); g.clip(); const fx = x0 + (x1 - x0) * 0.66, fy = y0 + (y1 - y0) * 0.52;
  paint([[x0, y0], [x0 + (x1 - x0) * 0.55, y0], [x0 + (x1 - x0) * 0.55, y1], [x0, y1]], '#E5197A', { dir: 0.3, len: 26, seed: 701 });
  g.fillStyle = '#D89A6A'; g.beginPath(); g.ellipse(fx, fy, (x1 - x0) * 0.13, (y1 - y0) * 0.36, -0.1, 0, 7); g.fill();
  g.fillStyle = '#2A1E2E'; g.beginPath(); g.ellipse(fx - 3, fy - (y1 - y0) * 0.26, (x1 - x0) * 0.14, (y1 - y0) * 0.18, -0.1, Math.PI, 0); g.fill();
  g.strokeStyle = '#B8AFA0'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(fx + 18 + k * 7, y0); g.lineTo(fx + 18 + k * 7, y1); g.stroke(); }
  bevelText('दिल का सिक्का', x0 + (x1 - x0) * 0.27, y0 + (y1 - y0) * 0.36, (y1 - y0) * 0.26, 'Yatra One', '#FFD21F');
  bevelText('ROSHNI TALKIES', x0 + (x1 - x0) * 0.27, y0 + (y1 - y0) * 0.74, (y1 - y0) * 0.13, 'Alfa Slab One', '#FFF4D6');
  g.restore(); bevel(q, '#F2E6CC', 3);
  g.strokeStyle = '#6A5040'; g.lineWidth = 2; const sx = x0 + (x1 - x0) * 0.84; g.beginPath(); g.moveTo(sx - 24, y1 + 4); g.lineTo(sx + 24, y1 + 4); g.moveTo(sx - 20, y1 + 4); g.lineTo(sx - 20, y1 + 40); g.moveTo(sx + 20, y1 + 4); g.lineTo(sx + 20, y1 + 40); g.stroke();
  g.fillStyle = '#F3EEDF'; g.fillRect(sx - 5, y1 - 14, 8, 16); g.fillStyle = '#6A4030'; g.beginPath(); g.arc(sx - 1, y1 - 18, 4, 0, 7); g.fill(); g.strokeStyle = '#6A4030'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx - 4, y1 - 11); g.lineTo(sx - 14, y1 - 24); g.stroke(); }
// bulb strings across the street
for (const [z, sag, seed] of [[12, 0.9, 1], [18, 0.7, 2], [27, 0.6, 3]]) { const a = P(-6.2, 6.4, z), b = P(6.2, 7.0, z), m = P(0, 6.4 - sag * 1.6, z); g.strokeStyle = '#3A2A2A'; g.lineWidth = 1.2; const my = 2 * m[1] - (a[1] + b[1]) / 2; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(m[0], my, ...b); g.stroke(); const n = Math.round(360 / z); for (let k = 1; k < n; k++) { const t = k / n, x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * my + t * t * b[1]; glow(x, y + 3, 80 / z, ['#FFD27A', '#FF8A5C', '#FFF2C4', '#7FE0FF', '#FF6FA8'][(k + seed) % 5], 0.95); } }

// ---------- L0 the street ----------
const road = [P(-6.2, 0, 3), P(-6.2, 0, BZ), P(6.2, 0, BZ), P(6.2, 0, 3)];
const roadTop = road[1][1];
paint([[road[0][0], H + 40], road[0], road[1], road[2], road[3], [road[3][0], H + 40]], '#9A8EB2', { dir: 0, len: 30, grain: 1.4, seed: 800, lift: 0.12 });
// the road dips and turns left under the bridge: curb curving away
g.strokeStyle = '#F2C318'; g.lineWidth = 2; g.setLineDash([10, 10]); const kerb = [P(6.2, 0, 30), P(6.2, 0, 44)]; g.beginPath(); g.moveTo(...P(0.2, 0, 8)); g.lineTo(...P(0.2, 0, 40)); g.quadraticCurveTo(...P(0, 0, 46), ...P(-6, 0, 47)); g.stroke(); g.setLineDash([]);
// warm reflections of the bulbs and shops in the wet patches
for (let k = 0; k < 26; k++) { const r = rng(900 + k), z = 8 + r() * 24, x = (r() - 0.5) * 10, p = P(x, 0, z); g.globalAlpha = 0.35; g.fillStyle = r.pick(['#FFD27A', '#FF8A5C', '#FFE7B0', '#7FE0FF']); g.fillRect(p[0] - 1.5, p[1], 3, 60 / z * 3); g.globalAlpha = 1; }
// people spilling onto the road, each different
function person(X, Z, seed, pose = 0) { const r = rng(seed), [x, y] = P(X, 0, Z), s = F / Z / 12.5; const body = r.pick(['#F3EEDF', '#E5197A', '#2E4E8F', '#E2A33A', '#1F6E5C', '#C8231C', '#7A5CA8', '#F2C318']);
  g.fillStyle = 'rgba(60,40,90,0.25)'; g.beginPath(); g.ellipse(x, y, 6 * s, 1.6 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#3A2A30'; g.fillRect(x - 2.6 * s, y - 7 * s, 2 * s, 7 * s); g.fillRect(x + 0.6 * s, y - 7 * s, 2 * s, 7 * s);
  g.fillStyle = body; g.beginPath(); g.roundRect(x - 4 * s, y - 15 * s, 8 * s, 9 * s, 2.5 * s); g.fill(); g.fillStyle = mix(body, '#FFF6E0', 0.4); g.fillRect(x - 4 * s, y - 15 * s, 2 * s, 8 * s);
  g.fillStyle = r.pick(['#6A4030', '#8A5A3C', '#5A3626']); g.beginPath(); g.arc(x, y - 18 * s, 3 * s, 0, 7); g.fill();
  if (r() < 0.3) { g.fillStyle = '#F3EEDF'; g.fillRect(x - 3 * s, y - 22 * s, 6 * s, 2 * s); } }
[[-3.8, 13, 2], [-5.2, 18, 3], [-2.4, 22, 4], [4.8, 12.5, 5], [3.4, 16, 6], [5.1, 21, 7], [1.8, 27, 8], [-1.2, 30, 9], [4.2, 29, 10], [-4.4, 25, 11], [-0.6, 19, 12], [2.6, 23, 13]].forEach(([X, Z, s]) => person(X, Z, s));
// tea stall with fire and sparks (left, near)
{ const [x, y] = P(-4.6, 0, 10.5), s = F / 10.5 / 12; paint([[x - 30 * s, y], [x - 30 * s, y - 12 * s], [x + 22 * s, y - 12 * s], [x + 22 * s, y]], '#7A4A2E', { dir: 0, len: 8, seed: 950 }); g.fillStyle = '#C8231C'; g.fillRect(x - 34 * s, y - 30 * s, 60 * s, 6 * s); g.fillStyle = '#E5197A'; for (let k = 0; k < 6; k++) g.fillRect(x - 34 * s + k * 10 * s, y - 24 * s, 5 * s, 3 * s);
  glow(x + 6 * s, y - 14 * s, 40 * s, '#FF9A3C', 0.9); g.fillStyle = '#B87A3A'; g.beginPath(); g.ellipse(x + 6 * s, y - 15 * s, 3 * s, 1.6 * s, 0, 0, 7); g.fill();
  for (let k = 0; k < 30; k++) { const r = rng(960 + k); g.fillStyle = ['#FFB347', '#FF7A3C', '#FFE0A0'][k % 3]; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x + 6 * s + (r() - 0.5) * 30 * s, y - 20 * s - r() * 90 * s, 1 + r() * 2, 0, 7); g.fill(); } g.globalAlpha = 1;
  // chai poured from arm's height
  g.strokeStyle = '#B8743A'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 14 * s, y - 34 * s); g.lineTo(x - 13 * s, y - 16 * s); g.stroke(); person(-5.4, 11, 77); }
// handcart with fruit (right, near)
{ const [x, y] = P(4.6, 0, 9.6), s = F / 9.6 / 12; paint([[x - 22 * s, y - 10 * s], [x + 22 * s, y - 10 * s], [x + 20 * s, y - 4 * s], [x - 20 * s, y - 4 * s]], '#9A6A3A', { dir: 0, len: 10, seed: 980 }); for (let k = 0; k < 18; k++) { const r = rng(990 + k); g.fillStyle = r.pick(['#3DAA3A', '#F7A823', '#C8231C', '#FFD21F']); g.beginPath(); g.arc(x - 18 * s + r() * 36 * s, y - 11 * s - r() * 5 * s, 2.4 * s, 0, 7); g.fill(); } g.fillStyle = '#2A1E2E'; g.beginPath(); g.arc(x - 14 * s, y - 2 * s, 4 * s, 0, 7); g.arc(x + 14 * s, y - 2 * s, 4 * s, 0, 7); g.fill(); }

// ---------- the Ambassador, from behind ----------
{ const ax = 760, ay = 905, s = 1.0, CR = '#F2EAD8';
  g.fillStyle = 'rgba(50,34,80,0.45)'; g.beginPath(); g.ellipse(ax, ay + 18, 230, 22, 0, 0, 7); g.fill();
  const body = [[ax - 205, ay], [ax - 210, ay - 70], [ax - 190, ay - 96], [ax - 120, ay - 108], [ax - 98, ay - 170], [ax + 98, ay - 170], [ax + 120, ay - 108], [ax + 190, ay - 96], [ax + 210, ay - 70], [ax + 205, ay]];
  g.beginPath(); g.moveTo(...body[0]); g.lineTo(...body[1]); g.quadraticCurveTo(ax - 212, ay - 96, ...body[2]); g.lineTo(...body[3]); g.quadraticCurveTo(ax - 112, ay - 168, ...body[4]); g.lineTo(...body[5]); g.quadraticCurveTo(ax + 112, ay - 168, ...body[6]); g.lineTo(...body[7]); g.quadraticCurveTo(ax + 212, ay - 96, ...body[8]); g.lineTo(...body[9]); g.closePath(); g.fillStyle = CR; g.fill();
  g.save(); g.clip(); paint([[ax - 220, ay + 4], [ax - 220, ay - 180], [ax + 220, ay - 180], [ax + 220, ay + 4]], CR, { dir: 0, len: 30, seed: 1100, lift: 0.08 });
  const sh = g.createLinearGradient(ax - 210, 0, ax + 210, 0); sh.addColorStop(0, 'rgba(91,78,154,0.0)'); sh.addColorStop(0.75, 'rgba(91,78,154,0.0)'); sh.addColorStop(1, 'rgba(91,78,154,0.35)'); g.fillStyle = sh; g.fillRect(ax - 220, ay - 180, 440, 190);
  g.fillStyle = 'rgba(255,240,210,0.55)'; g.beginPath(); g.ellipse(ax - 60, ay - 104, 120, 6, 0, 0, 7); g.fill(); g.restore();
  // rear window with the city glow reflected + dashboard idol silhouette
  const rw = [[ax - 86, ay - 112], [ax - 74, ay - 160], [ax + 74, ay - 160], [ax + 86, ay - 112]]; poly(rw); const wg = g.createLinearGradient(0, ay - 160, 0, ay - 112); wg.addColorStop(0, '#5B5590'); wg.addColorStop(1, '#E99A7A'); g.fillStyle = wg; g.fill(); bevel(rw, CR, 3);
  g.fillStyle = '#2A1E2E'; g.beginPath(); g.arc(ax - 40, ay - 128, 13, 0, 7); g.fill(); g.fillRect(ax - 52, ay - 118, 24, 8); g.fillStyle = '#FF8A3C'; g.beginPath(); g.arc(ax + 50, ay - 120, 4, 0, 7); g.fill();
  // boot line, number plate, tail lights, chrome bumper
  g.strokeStyle = mix(CR, SHADE, 0.4); g.lineWidth = 2; g.beginPath(); g.moveTo(ax - 170, ay - 92); g.quadraticCurveTo(ax, ay - 102, ax + 170, ay - 92); g.stroke();
  for (const sx of [-1, 1]) { glow(ax + sx * 178, ay - 62, 40, '#FF3A2A', 0.6); g.fillStyle = '#E0261C'; g.beginPath(); g.roundRect(ax + sx * 178 - 12, ay - 80, 24, 34, 6); g.fill(); g.fillStyle = '#FFB0A0'; g.fillRect(ax + sx * 178 - 8, ay - 76, 5, 14); }
  paint([[ax - 60, ay - 58], [ax + 60, ay - 58], [ax + 60, ay - 30], [ax - 60, ay - 30]], '#F2C318', { dir: 0, len: 10, seed: 1110 }); bevelText('MRA 1980', ax, ay - 44, 22, 'Teko', '#1E1A1A', '#B88A10');
  const bump = g.createLinearGradient(0, ay - 22, 0, ay + 2); bump.addColorStop(0, '#FFFFFF'); bump.addColorStop(0.4, '#B8B6C8'); bump.addColorStop(0.6, '#7A7090'); bump.addColorStop(1, '#E8E0F0'); g.fillStyle = bump; g.beginPath(); g.roundRect(ax - 214, ay - 22, 428, 22, 10); g.fill(); g.fillStyle = 'rgba(255,190,120,0.7)'; g.fillRect(ax - 120, ay - 18, 40, 3); g.fillRect(ax + 60, ay - 18, 26, 3);
  // lemon and chillies on a thread
  g.strokeStyle = '#2A1E1E'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ax + 120, ay - 22); g.lineTo(ax + 120, ay + 18); g.stroke(); g.fillStyle = '#F2D11A'; g.beginPath(); g.ellipse(ax + 120, ay + 0, 6, 8, 0, 0, 7); g.fill(); g.fillStyle = '#2E7A2E'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(ax + 120 + (k % 2 ? 2 : -2), ay + 12 + k * 4, 2, 4, 0.2, 0, 7); g.fill(); }
  g.fillStyle = '#1E1A1A'; for (const sx of [-150, 150]) { g.beginPath(); g.roundRect(ax + sx - 30, ay - 6, 60, 26, 8); g.fill(); } }

// ---------- final: paper grain + gentle vignette ----------
const id = g.getImageData(0, 0, W, H), d = id.data, rn = rng(7);
for (let i = 0; i < d.length; i += 4) { const n = (rn() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9; }
g.putImageData(id, 0, 0);
const vg = g.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.95); vg.addColorStop(0, 'rgba(40,20,60,0)'); vg.addColorStop(1, 'rgba(40,20,60,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
fs.writeFileSync('../progress/S1-signboard-mockup.png', c.toBuffer('image/png')); console.log('ok');
