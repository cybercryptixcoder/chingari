import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js');
const { drawCartBoard, STALLS, pickOutfit } = await import(R + 'stalls.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 1600, H = 900, c = createCanvas(W, H), g = c.getContext('2d');
g.fillStyle = '#2a211b'; g.fillRect(0, 0, W, H);
STALLS.forEach((s, i) => drawCartBoard(g, 30 + (i % 4) * 390, 30 + Math.floor(i / 4) * 210, 370, 185, { seed: i + 3, stall: s }));
for (let i = 0; i < 40; i++) { const o = pickOutfit(i * 7 + 1), x = 40 + i * 38, y = 520; g.fillStyle = '#5a3a26'; g.beginPath(); g.arc(x + 12, y, 10, 0, 7); g.fill(); g.fillStyle = o.top; g.fillRect(x, y + 12, 24, 70); g.fillStyle = o.bottom; g.fillRect(x + (o.kind === 'sari' ? 0 : 2), y + 82, o.kind === 'sari' ? 24 : 20, 120); if (o.border) { g.fillStyle = o.border; g.fillRect(x, y + 196, 24, 6); } if (o.dupatta) { g.fillStyle = o.dupatta; g.fillRect(x - 3, y + 14, 6, 60); } if (o.cap) { g.fillStyle = o.cap; g.fillRect(x + 4, y - 12, 16, 6); } }
const out = process.argv[2] || '/mnt/project-files/chingari-design/progress/d12-stalls-clothing.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
