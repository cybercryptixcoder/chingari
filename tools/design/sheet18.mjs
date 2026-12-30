import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const M = await import(R + 'materials.js');
const S = 256, list = [['plaster', M.plaster(S)], ['plaster (pink wash)', M.plaster(S, { wash: '#E7A9A0', seed: 4, age: 0.8 })], ['stone', M.stone(S)], ['tin', M.tin(S)], ['tin (painted)', M.tin(S, { paint: '#2E6E8C', seed: 6 })], ['asphalt', M.asphalt(S, { lane: 1 })], ['enamel on wood', M.enamelWear(S)], ['enamel on metal', M.enamelWear(S, { color: '#B3191B', primer: '#7E8A86', metal: 1, seed: 8, age: 0.8 })]];
const c = createCanvas(4 * S + 50, list.length * (S + 30) + 20), g = c.getContext('2d'); g.fillStyle = '#16120F'; g.fillRect(0, 0, c.width, c.height);
g.font = '20px Teko'; g.fillStyle = '#FFF4D6';
list.forEach(([name, m], k) => {
  const y = 10 + k * (S + 30), nm = M.heightToNormal(m.height, name.startsWith('tin') ? 6 : 3);
  g.fillText(name.toUpperCase() + '  ·  albedo / roughness / normal / lit with raking sun', 10, y + 18);
  g.drawImage(m.albedo, 10, y + 26); g.drawImage(m.rough, 20 + S, y + 26); g.drawImage(nm, 30 + 2 * S, y + 26);
  // relight: albedo x (ambient + lambert with sun from upper left, low angle)
  const A = m.albedo.getContext('2d').getImageData(0, 0, S, S).data, N = nm.getContext('2d').getImageData(0, 0, S, S).data, Rg = m.rough.getContext('2d').getImageData(0, 0, S, S).data;
  const L = [-0.62, 0.55, 0.56], ln = Math.hypot(...L), out = g.createImageData(S, S);
  for (let i = 0; i < A.length; i += 4) { const nx = N[i] / 127.5 - 1, ny = N[i + 1] / 127.5 - 1, nz = N[i + 2] / 127.5 - 1;
    const d = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / ln), spec = Math.pow(d, 40) * (1 - Rg[i] / 255) * 0.6;
    for (let j = 0; j < 3; j++) out.data[i + j] = Math.min(255, A[i + j] * (0.28 + 0.95 * d) + spec * 255); out.data[i + 3] = 255; }
  g.putImageData(out, 40 + 3 * S, y + 26);
});
fs.writeFileSync('../progress/d22-materials.png', c.toBuffer('image/png')); console.log('ok');
