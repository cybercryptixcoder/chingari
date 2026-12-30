// Storyboard: the intro. A painted signboard drops in on two chains, wobbles, the chains snap one by one,
// it falls away, and the camera drifts down through the layered city into the street.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory, letter, border } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const { mix } = await import(R + 'palettes.js'); const { rng } = await import(R + 'rng.js'); const A = await import(R + 'artdirection.js');
const FW = 640, FH = 400, TALL = 1500; // the tall city strip the camera travels down
const HAZE = '#B8A9CC';
// ---- build the tall city: sky at the top, layers down the middle, the street at the bottom ----
const city = createCanvas(FW, TALL), g = city.getContext('2d');
const sk = g.createLinearGradient(0, 0, 0, 700); sk.addColorStop(0, '#22356F'); sk.addColorStop(0.5, '#4E66B0'); sk.addColorStop(1, '#F2B880'); g.fillStyle = sk; g.fillRect(0, 0, FW, TALL);
for (let i = 0; i < 6; i++) { const r = rng(i + 3); g.fillStyle = 'rgba(150,140,200,0.55)'; g.beginPath(); g.ellipse(r() * FW, 60 + r() * 300, 120 + r() * 120, 8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,176,140,0.6)'; g.beginPath(); g.ellipse(r() * FW, 70 + r() * 300, 100, 4, 0, 0, 7); g.fill(); }
const kc = ['#E5197A', '#FFD21F', '#3DAA3A', '#1F6E9C', '#FF5A3C']; for (let i = 0; i < 6; i++) { const r = rng(40 + i), kx = r() * FW, ky = 120 + r() * 380, s = 8; g.fillStyle = kc[i % 5]; g.beginPath(); g.moveTo(kx, ky - s); g.lineTo(kx + s * 0.8, ky); g.lineTo(kx, ky + s); g.lineTo(kx - s * 0.8, ky); g.fill(); }
function layer(yBase, depth, seed, kind, maxH) { const r = rng(seed), unit = 10 + depth * 34, col = (c) => mix(c, HAZE, (1 - depth) * 0.75); let x = -20;
  while (x < FW + 20) { const w = unit * (1.5 + r() * 3), h = Math.min(maxH * (0.6 + r() * 0.4), unit * (kind === 'slum' ? 1 + r() : 2 + r() * 5)), top = yBase - h, wall = col(r.pick(A.PAINT.walls));
    if (kind === 'slum') { g.fillStyle = col(r.pick(['#C97A5A', '#8FA3B8', '#D9B48A'])); g.fillRect(x, top, w, h + 3); g.fillStyle = col(r.pick(['#2F6FB8', '#6E716F', '#9C4A32'])); g.fillRect(x - 2, top - unit * 0.15, w + 4, unit * 0.2); }
    else { const gr = g.createLinearGradient(0, top, 0, yBase); gr.addColorStop(0, mix(wall, '#FFD7A0', 0.2 * depth)); gr.addColorStop(1, mix(wall, '#4B4E86', 0.25)); g.fillStyle = gr; g.fillRect(x, top, w, h + 3);
      if (r() < 0.5) { g.fillStyle = col('#5E6070'); g.fillRect(x + w * r() * 0.6, top - unit * 0.45, unit * 0.45, unit * 0.45); }
      if (r() < 0.12) { g.fillStyle = col(mix(wall, '#FFFFFF', 0.2)); g.beginPath(); g.arc(x + w / 2, top, w * 0.3, Math.PI, 0); g.fill(); }
      const fh = unit * 0.85; for (let y = yBase - fh * 0.8; y > top + fh * 0.3; y -= fh) for (let wx = x + unit * 0.25; wx < x + w - unit * 0.35; wx += unit * 0.6) { const lit = r() < 0.42; g.fillStyle = lit ? (r() < 0.6 ? '#FFD08A' : '#E8F8EE') : col(mix(r.pick(A.PAINT.trims), '#1E1A2A', 0.5)); g.fillRect(wx, y - fh * 0.3, unit * 0.3, fh * 0.45); } }
    x += w + r() * unit * 0.2; }
}
const L = [[520, 0.05, 'mixed'], [580, 0.12, 'mixed'], [640, 0.2, 'mixed'], [700, 0.28, 'slum'], [770, 0.37, 'mixed'], [850, 0.46, 'mixed'], [930, 0.55, 'slum'], [1020, 0.66, 'mixed'], [1110, 0.77, 'slum'], [1210, 0.9, 'mixed']];
L.forEach(([y, d, k], i) => { layer(y, d, 300 + i, k, 70 + d * 110); if (i === 5) { const u = 10 + d * 34, yd = y + 4; g.fillStyle = mix('#8A7A8E', HAZE, 0.3); g.fillRect(0, yd, FW, u * 0.25); for (let k2 = 0; k2 < 7; k2++) { const cx = 520 - k2 * u * 3.1; g.fillStyle = k2 ? '#B03A2E' : '#C8231C'; g.beginPath(); g.roundRect(cx - u * 1.5, yd - u * 0.95, u * 3, u * 0.9, u * 0.15); g.fill(); g.fillStyle = '#F2C318'; g.fillRect(cx - u * 1.5, yd - u * 0.32, u * 3, u * 0.08); for (let w = 0; w < 6; w++) { g.fillStyle = '#FFE2A8'; g.fillRect(cx - u * 1.3 + w * u * 0.46, yd - u * 0.8, u * 0.3, u * 0.32); } } }
  if (i === 7 || i === 9) { for (let x = 0; x < FW; x += 14) { const yy = y - 90 + Math.sin(x / 60) * 6, c = ['#FFD27A', '#FF8A5C', '#FFF2C4', '#7FE0FF'][(x / 14) % 4]; const hg = g.createRadialGradient(x, yy, 0.5, x, yy, 9); hg.addColorStop(0, c); hg.addColorStop(1, c + '00'); g.fillStyle = hg; g.fillRect(x - 10, yy - 10, 20, 20); } } });
// the street at the bottom
g.fillStyle = '#F1D9A7'; g.fillRect(0, 1230, FW, 120); for (let x = 0; x < FW; x += 106) { g.fillStyle = ['#FFD9A0', '#D8F0E0', '#FFE2A8'][(x / 106) % 3]; g.fillRect(x + 8, 1262, 90, 80); g.fillStyle = ['#D7261E', '#FFD21F', '#1F3FA6', '#E5197A', '#3DAA3A', '#F7A823'][(x / 106) % 6]; g.fillRect(x + 4, 1238, 98, 18); }
g.fillStyle = '#B8AC98'; g.fillRect(0, 1350, FW, 18); g.fillStyle = '#9A90A8'; g.fillRect(0, 1368, FW, TALL - 1368); for (let x = 0; x < FW; x += 24) { g.fillStyle = (x / 24) % 2 ? '#1E1A1A' : '#F2C318'; g.fillRect(x, 1366, 24, 5); }
for (let i = 0; i < 16; i++) { const px = 14 + i * 40, py = 1350; g.fillStyle = ['#E5197A', '#F3EEDF', '#2E4E8F', '#E2A33A', '#1F6E5C'][i % 5]; g.beginPath(); g.roundRect(px, py - 28, 12, 20, 4); g.fill(); g.fillStyle = '#3A2A30'; g.fillRect(px + 2, py - 8, 3, 8); g.fillRect(px + 7, py - 8, 3, 8); g.fillStyle = '#8A5A3C'; g.beginPath(); g.arc(px + 6, py - 33, 6, 0, 7); g.fill(); }
{ const ax = 230, ay = 1440; g.fillStyle = '#F2EAD6'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax, ay - 28); g.quadraticCurveTo(ax + 14, ay - 35, ax + 42, ay - 36); g.quadraticCurveTo(ax + 63, ay - 66, ax + 105, ay - 67); g.quadraticCurveTo(ax + 140, ay - 66, ax + 154, ay - 38); g.quadraticCurveTo(ax + 189, ay - 35, ax + 196, ay - 25); g.lineTo(ax + 196, ay); g.fill(); g.fillStyle = '#7E93CC'; g.beginPath(); g.moveTo(ax + 55, ay - 39); g.quadraticCurveTo(ax + 70, ay - 61, ax + 101, ay - 62); g.lineTo(ax + 103, ay - 39); g.fill(); g.fillStyle = '#1E1A1A'; for (const wx of [ax + 38, ax + 158]) { g.beginPath(); g.arc(wx, ay, 15, 0, 7); g.fill(); } }
// sparks from a tea stall at the street
for (let k = 0; k < 24; k++) { const r = rng(k + 900); g.fillStyle = ['#FFB347', '#FF7A3C', '#FFE0A0'][k % 3]; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(520 + (r() - 0.5) * 30, 1330 - r() * 140, 1.5 + r() * 2, 0, 7); g.fill(); } g.globalAlpha = 1;

// ---- the signboard ----
function board(ctx, cx, cy, ang, chains) { // chains: [leftOK, rightOK]
  const w = 360, h = 150;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  // chains up to the top of the frame
  ctx.strokeStyle = '#3A3530'; ctx.lineWidth = 3;
  [[-w * 0.38, chains[0]], [w * 0.38, chains[1]]].forEach(([x, ok]) => { const len = ok === true ? 400 : 40; for (let y = -h / 2 - 8; y > -h / 2 - len; y -= 12) { ctx.beginPath(); ctx.ellipse(x, y, 4, 7, 0, 0, 7); ctx.stroke(); } if (ok !== true && ok !== false) {} });
  const b = createCanvas(w, h), bg = b.getContext('2d'); bg.fillStyle = '#C8231C'; bg.fillRect(0, 0, w, h); border(bg, 0, 0, w, h, { color: '#FFD21F', w: 6 }, rng(3)); bg.fillStyle = '#16120F'; bg.fillRect(10, h - 42, w - 20, 30);
  letter(bg, 'चिंगारी', { x: w / 2, y: h * 0.42, size: h * 0.5, maxW: w * 0.85, font: 'Yatra One', fill: ['#FFF4D6', '#FFD21F'], shade: '#16120F', depth: 0.08, key: '#16120F', keyW: 0.05, shine: true }, rng(5));
  letter(bg, 'BOMBAY · 1980', { x: w / 2, y: h - 27, size: 22, maxW: w * 0.8, font: 'Alfa Slab One', fill: '#FFD21F', depth: 0, tracking: 0.1 }, rng(6));
  ctx.drawImage(b, -w / 2, -h / 2); ctx.restore();
}
function sparkBurst(ctx, x, y) { for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, r = 8 + (k % 4) * 6; ctx.strokeStyle = ['#FFE0A0', '#FFB347', '#FF7A3C'][k % 3]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); } }

// ---- frames ----
const frames = [
  { y: 0, b: [FW / 2, 70, 0.0, [true, true]], cap: '1 · High above the city at dusk. A painted board drops in on two chains, with a clank.', motion: true },
  { y: 0, b: [FW / 2, 175, -0.06, [true, true]], cap: '2 · It bounces and swings, a little loose: चिंगारी, BOMBAY · 1980.' },
  { y: 30, b: [FW / 2, 200, 0.32, [false, true]], spark: [FW / 2 - 135, 120], cap: '3 · Ping! The left chain snaps in a burst of sparks. The board swings down on one side.' },
  { y: 80, b: [FW / 2 + 40, 330, 0.9, [false, false]], spark: [FW / 2 + 160, 90], cap: '4 · The right chain goes too. The board tumbles away, and the camera follows it down.' },
  { y: 640, cap: '5 · Falling through the layers: they slide past at different speeds, and a local train rattles across.' },
  { y: 1100, cap: '6 · We land in the street: bulbs, people, a tea stall\'s sparks. The Ambassador pulls away. Play.' },
];
const pad = 16, cols = 3, rows = 2, OW = cols * (FW + pad) + pad, OH = rows * (FH + 60 + pad) + pad + 50;
const out = createCanvas(OW, OH), o = out.getContext('2d'); o.fillStyle = '#16120F'; o.fillRect(0, 0, OW, OH);
o.fillStyle = '#FFF4D6'; o.font = '30px Teko'; o.fillText('CHINGARI · INTRO STORYBOARD (rough, for alignment)', pad, 36);
frames.forEach((fr, i) => {
  const X = pad + (i % cols) * (FW + pad), Y = 50 + pad + Math.floor(i / cols) * (FH + 60 + pad);
  const f = createCanvas(FW, FH), fg = f.getContext('2d'); fg.drawImage(city, 0, fr.y, FW, FH, 0, 0, FW, FH);
  if (fr.b) board(fg, ...fr.b);
  if (fr.spark) sparkBurst(fg, ...fr.spark);
  if (fr.motion) { fg.strokeStyle = 'rgba(255,244,214,0.7)'; fg.lineWidth = 2; for (const dx of [-60, 0, 60]) { fg.beginPath(); fg.moveTo(FW / 2 + dx, -10); fg.lineTo(FW / 2 + dx, 30); fg.stroke(); } }
  if (i === 3 || i === 4) { fg.strokeStyle = 'rgba(255,244,214,0.8)'; fg.lineWidth = 3; fg.beginPath(); fg.moveTo(FW - 40, 60); fg.lineTo(FW - 40, FH - 60); fg.lineTo(FW - 52, FH - 74); fg.moveTo(FW - 40, FH - 60); fg.lineTo(FW - 28, FH - 74); fg.stroke(); fg.fillStyle = '#FFF4D6'; fg.font = '18px Teko'; fg.fillText('camera', FW - 70, 52); }
  o.drawImage(f, X, Y); o.fillStyle = '#FFF4D6'; o.font = '19px Teko';
  const words = fr.cap.split(' '); let line = '', ly = Y + FH + 22; for (const w of words) { if (o.measureText(line + w).width > FW) { o.fillText(line, X, ly); line = ''; ly += 20; } line += w + ' '; } o.fillText(line, X, ly);
});
fs.writeFileSync('../progress/L3-intro-storyboard.png', out.toBuffer('image/png')); console.log('ok');
