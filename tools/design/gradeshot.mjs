// Grade a game screenshot with the CPU twin of the cinematic grade, plus halation and diffusion from a blurred bright pass.
import './fonts.mjs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'fs';
const { gradePixel, gradeFor, GRADE_PRESETS } = await import('../../src/design/grade.js');
const [,, inp, out, mode = 'noon'] = process.argv;
const img = await loadImage(inp); const W = img.width, H = img.height;
const c = createCanvas(W, H), g = c.getContext('2d'); g.drawImage(img, 0, 0);
const P = typeof GRADE_PRESETS[mode] === 'object' ? GRADE_PRESETS[mode] : gradeFor(+mode);
// bright pass -> blur -> tinted (halation + diffusion)
const b = createCanvas(W / 4, H / 4), bg = b.getContext('2d'); bg.drawImage(img, 0, 0, W / 4, H / 4);
const bd = bg.getImageData(0, 0, W / 4, H / 4), th = P.bloom.threshold * 255;
for (let i = 0; i < bd.data.length; i += 4) { const l = 0.2126 * bd.data[i] + 0.7152 * bd.data[i + 1] + 0.0722 * bd.data[i + 2]; const k = Math.max(0, (l - th) / (255 - th)); bd.data[i] *= k * P.bloom.tint[0]; bd.data[i + 1] *= k * P.bloom.tint[1]; bd.data[i + 2] *= k * P.bloom.tint[2]; }
bg.putImageData(bd, 0, 0);
const bl = createCanvas(W, H), blg = bl.getContext('2d'); blg.filter = `blur(${Math.round(W * 0.012 * (1 + P.bloom.radius))}px)`; blg.drawImage(b, 0, 0, W, H);
const glow = blg.getImageData(0, 0, W, H).data;
const d = g.getImageData(0, 0, W, H); const px = d.data;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4; const s = P.bloom.strength * 1.6;
  let r = px[i] / 255 + glow[i] / 255 * s, gg = px[i + 1] / 255 + glow[i + 1] / 255 * s, bb = px[i + 2] / 255 + glow[i + 2] / 255 * s;
  // aerial haze rises with screen height near the horizon band (approximate depth for a still)
  const hz = P.hazeAmt * Math.max(0, 1 - Math.abs(y / H - 0.42) * 3);
  r += (P.haze[0] - r) * hz; gg += (P.haze[1] - gg) * hz; bb += (P.haze[2] - bb) * hz;
  const o = gradePixel(r, gg, bb, P, x / W, y / H, rnd() + rnd() - 1);
  px[i] = o[0] * 255; px[i + 1] = o[1] * 255; px[i + 2] = o[2] * 255;
}
g.putImageData(d, 0, 0); fs.writeFileSync(out, c.toBuffer('image/png')); console.log('ok', mode);
