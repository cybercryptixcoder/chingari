import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const K = await import(R + 'buildingkit.js');
const ppm = 11, W = 2400, rows = [['girgaon', 'Girgaon'], ['bhendi', 'Bhendi Bazaar'], ['fort', 'Fort'], ['marine', 'Marine Drive'], ['dadar', 'Dadar'], ['parel', 'Parel'], ['bandra', 'Bandra']];
const RH = 330, c = createCanvas(W, rows.length * RH + 20), g = c.getContext('2d'); g.fillStyle = '#B9C7CC'; g.fillRect(0, 0, W, c.height);
rows.forEach(([d, name], ri) => {
  const base = 20 + (ri + 1) * RH - 30; let x = 20, seed = ri * 1000 + 3;
  g.fillStyle = '#6E6A60'; g.fillRect(0, base, W, 30);
  while (x < W - 100) {
    const front = 8 + (seed * 7 % 13), area = front * 18;
    const type = K.pickType(d, d === 'parel' && seed % 3 === 0 ? 3000 : area, seed);
    const plan = K.planBuilding(type, type === 'mill' ? 30 : front, seed);
    const pw = plan.frontage * ppm; if (x + pw > W - 10) break;
    K.drawElevation(g, x, base, ppm, plan, seed);
    g.fillStyle = '#16120F'; g.font = '15px Teko'; g.fillText(plan.label, x, base + 22);
    x += pw + 2 + (seed % 3) * 6; seed += 17;
  }
  g.fillStyle = '#16120F'; g.font = 'bold 26px Teko'; g.fillText(name.toUpperCase(), 24, base - RH + 70);
});
fs.writeFileSync('../progress/d24-building-kit.png', c.toBuffer('image/png')); console.log('ok');
