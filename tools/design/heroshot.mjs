// Show the hero mood on a real night frame: darken off-path areas (radial focus on the road ahead), then the hero grade.
import './fonts.mjs';
import { createCanvas, loadImage } from '@napi-rs/canvas'; import fs from 'fs';
const R = '../../src/design/';
await import(R + 'heromood.js'); const { gradePixel, GRADE_PRESETS } = await import(R + 'grade.js');
const [,, inp, out] = process.argv; const img = await loadImage(inp); const W = img.width, H = img.height;
const c = createCanvas(W, H), g = c.getContext('2d'); g.drawImage(img, 0, 0);
const P = GRADE_PRESETS.hero;
// bloom with halation tint
const b = createCanvas(W / 4, H / 4), bg = b.getContext('2d'); bg.drawImage(img, 0, 0, W / 4, H / 4); const bd = bg.getImageData(0, 0, W / 4, H / 4);
for (let i = 0; i < bd.data.length; i += 4) { const l = (0.2126 * bd.data[i] + 0.7152 * bd.data[i + 1] + 0.0722 * bd.data[i + 2]) / 255; const k = Math.max(0, (l - 0.55) / 0.45); bd.data[i] *= k * P.bloom.tint[0]; bd.data[i + 1] *= k * P.bloom.tint[1]; bd.data[i + 2] *= k * P.bloom.tint[2]; }
bg.putImageData(bd, 0, 0); const bl = createCanvas(W, H), blg = bl.getContext('2d'); blg.filter = `blur(${Math.round(W * 0.018)}px)`; blg.drawImage(b, 0, 0, W, H); const glow = blg.getImageData(0, 0, W, H).data;
const d = g.getImageData(0, 0, W, H), px = d.data; let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const fx = 0.5, fy = 0.55; // focus: the road ahead
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4, dx = (x / W - fx) * 1.3, dy = (y / H - fy), dist = Math.sqrt(dx * dx + dy * dy);
  const focus = 0.62 + 0.6 * Math.exp(-dist * dist * 6), top = y / H < 0.35 ? 0.65 + 0.35 * (y / H) / 0.35 : 1; // dim edges and upper floors
  let r = px[i] / 255 * focus * top * 1.15, gg = px[i + 1] / 255 * focus * top * 1.12, bb = px[i + 2] / 255 * focus * top * 1.1;
  r += glow[i] / 255 * 0.9; gg += glow[i + 1] / 255 * 0.9; bb += glow[i + 2] / 255 * 0.9;
  const o = gradePixel(r, gg, bb, P, x / W, y / H, rnd() + rnd() - 1); px[i] = o[0] * 255; px[i + 1] = o[1] * 255; px[i + 2] = o[2] * 255;
}
g.putImageData(d, 0, 0); fs.writeFileSync(out, c.toBuffer('image/png')); console.log('ok');
