import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
const { setCanvasFactory } = await import(R + 'paint.js'); setCanvasFactory((w, h) => createCanvas(w, h));
const { drawShopInterior, SHOP_KINDS } = await import(R + 'shopfront.js');
const S = 200, n = 8, c = createCanvas(n * (S + 10) + 10, 3 * (S + 10) + 60), g = c.getContext('2d'); g.fillStyle = '#16120F'; g.fillRect(0, 0, c.width, c.height);
const A = createCanvas(S, S), GL = createCanvas(S, S), DD = createCanvas(S, S);
SHOP_KINDS.forEach((kind, i) => {
  for (const L of [A, GL, DD]) { const x = L.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); }
  drawShopInterior(A.getContext('2d'), GL.getContext('2d'), DD.getContext('2d'), 0, 0, S, S, { seed: 11 + i * 7, kind });
  const X = 10 + i * (S + 10); g.drawImage(A, X, 30); g.drawImage(GL, X, 40 + S); g.drawImage(DD, X, 50 + 2 * S);
  g.fillStyle = '#FFF4D6'; g.font = '18px Teko'; g.fillText(kind.toUpperCase(), X, 22);
});
g.fillStyle = '#FFF4D6'; g.font = '16px Teko'; g.fillText('rows: albedo · night emissive · depth', 10, c.height - 8);
fs.writeFileSync('../progress/d26-shop-interiors.png', c.toBuffer('image/png')); console.log('ok');
