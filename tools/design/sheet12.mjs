import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory, letter } = await import(R + 'paint.js');
const { SEASONS, drawKandil, drawBunting } = await import(R + 'seasons.js');
const { rng } = await import(R + 'rng.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 1600, H = 900, c = createCanvas(W, H), g = c.getContext('2d'), r = rng(1);
g.fillStyle = '#2a211b'; g.fillRect(0, 0, W, H);
Object.entries(SEASONS).forEach(([k, s], i) => {
  const x = 30 + i * 312, y = 30, w = 290, h = 420;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const sk = g.createLinearGradient(0, y, 0, y + h * 0.7); sk.addColorStop(0, s.sky[0]); sk.addColorStop(1, s.sky[1]); g.fillStyle = sk; g.fillRect(x, y, w, h * 0.7);
  // clouds by cover
  const cr = rng(i + 3); for (let k2 = 0; k2 < s.clouds.cover * 30; k2++) { g.fillStyle = k === 'monsoon' ? 'rgba(70,76,82,0.6)' : k === 'premonsoon' ? 'rgba(235,228,220,0.85)' : 'rgba(255,255,255,0.7)'; const cx = x + cr() * w, cy = y + cr() * h * (k === 'premonsoon' ? 0.45 : 0.3) + 20; g.beginPath(); g.ellipse(cx, cy, 20 + cr() * 40, (k === 'premonsoon' ? 30 : 10) + cr() * 20, 0, 0, 7); g.fill(); }
  // ground with haze
  g.fillStyle = '#4b453e'; g.fillRect(x, y + h * 0.7, w, h * 0.3);
  const hz = g.createLinearGradient(0, y + h * 0.4, 0, y + h * 0.75); hz.addColorStop(0, s.haze + '00'); hz.addColorStop(1, s.haze); g.globalAlpha = Math.min(0.85, 0.3 * s.hazeDensity); g.fillStyle = hz; g.fillRect(x, y + h * 0.4, w, h * 0.35); g.globalAlpha = 1;
  g.fillStyle = s.sun; g.beginPath(); g.arc(x + w * 0.75, y + h * 0.18, 16 * s.sunMul, 0, 7); g.globalAlpha = Math.min(1, s.sunMul); g.fill(); g.globalAlpha = 1;
  if (s.wet > 0.5) { g.strokeStyle = 'rgba(220,225,230,0.35)'; for (let k2 = 0; k2 < 120; k2++) { const rx = x + r() * w, ry = y + r() * h; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 14); g.stroke(); } }
  g.restore();
  letter(g, k.toUpperCase(), { x: x + w / 2, y: y + h + 22, size: 30, font: 'Teko', fill: '#efe3c4', depth: 0 }, r);
  g.fillStyle = '#b8ab95'; g.font = '15px Teko'; g.fillText('months ' + s.months.join(', '), x, y + h + 48); g.fillText(s.props.slice(0, 2).join(' · '), x, y + h + 66);
});
g.fillStyle = '#121018'; g.fillRect(30, 560, 1540, 310);
for (let i = 0; i < 7; i++) drawKandil(g, 140 + i * 200, 650, 50, i + 1, 1);
drawBunting(g, 30, 780, 760, 70, 'paper', 2); drawBunting(g, 810, 780, 760, 70, 'toran', 3);
const out = process.argv[2] || '/mnt/project-files/chingari-design/progress/d16-seasons.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
