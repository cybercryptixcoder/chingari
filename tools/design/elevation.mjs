// Target-look street elevation: how dense and loud one block of 1980s Girgaon / Lamington Rd should read.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory, weather } = await import(R + 'paint.js');
const { drawBoard } = await import(R + 'board.js');
const { drawHoarding } = await import(R + 'hoarding.js');
const { drawShutter } = await import(R + 'shutter.js');
const { drawWallAd } = await import(R + 'wallad.js');
const { drawPosterLayer } = await import(R + 'posters.js');
const { ENAMEL: E, mix } = await import(R + 'palettes.js');
const { rng } = await import(R + 'rng.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 2400, H = 1300, c = createCanvas(W, H), g = c.getContext('2d'), r = rng(19);
// sky: hazy afternoon
const sk = g.createLinearGradient(0, 0, 0, H * 0.4); sk.addColorStop(0, '#9fb6c4'); sk.addColorStop(1, '#e6d6b8'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
const ground = H - 120;
const blds = [];
let x = 0;
while (x < W) { const bw = r.int(320, 520); blds.push({ x, w: bw, h: r.int(650, 980), col: r.pick(['#c9b48f', '#b9c4b0', '#d1a98a', '#a9b9c6', '#cdbb9a', '#b7a6c2']) }); x += bw; }
blds.forEach((b, bi) => {
  const top = ground - b.h;
  g.fillStyle = b.col; g.fillRect(b.x, top, b.w, b.h);
  // repainted patches
  for (let i = 0; i < 4; i++) { g.fillStyle = mix(b.col, r.pick(['#ffffff', '#8a7d6a']), 0.2); g.fillRect(b.x + r() * b.w * 0.8, top + r() * b.h * 0.7, r.int(40, 120), r.int(30, 90)); }
  // floors: windows with green/blue louvred shutters, balconies with railings and laundry
  const floors = Math.floor((b.h - 260) / 150);
  for (let f = 0; f < floors; f++) {
    const fy = top + 40 + f * 150; const nw = Math.floor(b.w / 110);
    for (let k = 0; k < nw; k++) {
      const wx = b.x + 25 + k * (b.w - 40) / nw, ww = (b.w - 40) / nw - 30;
      g.fillStyle = '#2a211b'; g.fillRect(wx, fy, ww, 90);
      const sh = r.pick([E.bottle, E.peacock, '#3b6b4a', E.skyBlue, E.chocolate]);
      if (r.chance(0.7)) { g.fillStyle = sh; g.fillRect(wx, fy, ww * 0.48, 90); g.fillRect(wx + ww * 0.52, fy, ww * 0.48, 90); g.strokeStyle = 'rgba(0,0,0,0.3)'; for (let l = 0; l < 9; l++) { g.beginPath(); g.moveTo(wx, fy + l * 10); g.lineTo(wx + ww, fy + l * 10); g.stroke(); } }
      // ledge + mould streaks below it (the Bombay monsoon signature)
      g.fillStyle = mix(b.col, '#000', 0.15); g.fillRect(wx - 8, fy + 92, ww + 16, 8);
      for (let s = 0; s < 5; s++) { const gr = g.createLinearGradient(0, fy + 100, 0, fy + 100 + r.int(40, 140)); gr.addColorStop(0, 'rgba(30,32,25,0.55)'); gr.addColorStop(1, 'rgba(30,32,25,0)'); g.fillStyle = gr; g.fillRect(wx + r() * ww, fy + 100, r.int(4, 14), 140); }
    }
    // balcony rail with saris drying
    if (r.chance(0.6)) {
      const by = fy + 100; g.strokeStyle = '#2d2722'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + 10, by); g.lineTo(b.x + b.w - 10, by); g.stroke();
      for (let l = 0; l < b.w / 14; l++) { g.beginPath(); g.moveTo(b.x + 10 + l * 14, by); g.lineTo(b.x + 10 + l * 14, by + 36); g.stroke(); }
      for (let l = 0; l < r.int(1, 4); l++) { g.fillStyle = r.pick([E.raniPink, E.kesari, E.parrot, E.chromeYellow, E.skyBlue, E.signalRed, '#f4efe2']); const lx = b.x + r() * (b.w - 80); g.fillRect(lx, by, r.int(40, 90), r.int(40, 70)); }
    }
  }
  // roof parapet and rooftop hoarding on some buildings
  g.fillStyle = mix(b.col, '#000', 0.25); g.fillRect(b.x, top - 16, b.w, 16);
  if (bi % 2 === 0) {
    const hw = Math.min(b.w - 30, 460), hh = hw * 0.62, hx = b.x + (b.w - hw) / 2, hy = top - 16 - hh - 50;
    g.strokeStyle = '#2d2722'; g.lineWidth = 6; for (const lx of [hx + 30, hx + hw - 30, hx + hw / 2]) { g.beginPath(); g.moveTo(lx, hy + hh); g.lineTo(lx, top); g.stroke(); }
    g.beginPath(); g.moveTo(hx + 30, top); g.lineTo(hx + hw / 2, hy + hh); g.lineTo(hx + hw - 30, top); g.stroke();
    drawHoarding(g, hx, hy, hw, hh, { seed: 100 + bi, cutout: bi === 2 });
  } else if (r.chance(0.7)) {
    // painted wall ad on the upper side wall
    drawWallAd(g, b.x + 20, top + 30, b.w - 40, (b.w - 40) / 2.3, { seed: 200 + bi, ghost: r.chance(0.5) });
  }
  // ground floor: shops with boards and shutters
  const shops = Math.max(1, Math.floor(b.w / 220));
  for (let s = 0; s < shops; s++) {
    const sx = b.x + 10 + s * (b.w - 20) / shops, sw = (b.w - 20) / shops - 12;
    const sy = ground - 250;
    g.fillStyle = '#1a1410'; g.fillRect(sx, sy + 70, sw, 180);
    if (r.chance(0.35)) drawShutter(g, sx, sy + 70, sw, 180, { seed: 300 + bi * 7 + s, open: r.pick([0, 0, 0.5]) });
    else { // open shop: goods inside, tube light
      for (let k = 0; k < 14; k++) { g.fillStyle = r.pick([E.signalRed, E.chromeYellow, E.parrot, E.ultramarine, E.ivory, E.kesari, E.raniPink]); g.fillRect(sx + 10 + r() * (sw - 40), sy + 90 + r() * 140, r.int(10, 30), r.int(14, 40)); }
      g.fillStyle = 'rgba(232,255,244,0.9)'; g.fillRect(sx + sw * 0.3, sy + 76, sw * 0.4, 5);
    }
    drawBoard(g, sx, sy, sw, 68, { seed: 400 + bi * 7 + s, district: r.pick(['girgaon', 'kalbadevi', 'lamington', 'bhendi']) });
  }
  // posters at eye level on pillars between shops
  drawPosterLayer(g, b.x + b.w - 70, ground - 180, 70, 170, { seed: 500 + bi, count: 3, stickNoBills: false });
  weather(g, b.x, top, b.w, b.h, r, 0.35);
});
// road edge and a few stalls' silhouettes
g.fillStyle = '#4b453e'; g.fillRect(0, ground, W, H - ground);
for (let i = 0; i < 16; i++) { const px = r() * W; g.fillStyle = r.pick([E.raniPink, E.ivory, E.kesari, E.skyBlue, E.bottle, '#f4efe2']); g.fillRect(px, ground - 60, 18, 60); g.fillStyle = '#3a2416'; g.beginPath(); g.arc(px + 9, ground - 68, 9, 0, 7); g.fill(); }
const out = process.argv[2] || '/mnt/project-files/chingari-design/progress/d07-street-elevation.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
