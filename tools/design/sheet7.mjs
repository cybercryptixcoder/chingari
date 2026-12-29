import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js');
const { drawTitleCard, drawSpeedo } = await import(R + 'ui.js');
const { drawTaxiRearGlass } = await import(R + 'taxi.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 1600, H = 1000, c = createCanvas(W, H), g = c.getContext('2d');
g.fillStyle = '#2a211b'; g.fillRect(0, 0, W, H);
g.save(); g.translate(30, 30); drawTitleCard(g, 1000, 562); g.restore();
drawSpeedo(g, 1280, 200, 160, 52, 3); drawSpeedo(g, 1280, 520, 120, 88, 4);
for (let i = 0; i < 3; i++) { g.fillStyle = '#1b2228'; g.fillRect(30 + i * 520, 640, 500, 220); drawTaxiRearGlass(g, 30 + i * 520, 640, 500, 220, { seed: 30 + i }); }
const out = process.argv[2] || '/mnt/project-files/chingari-design/progress/d10-ui-taxi.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
