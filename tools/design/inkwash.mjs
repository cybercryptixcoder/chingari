// Preview: an "illustrated" look on a real game frame: ink lines from edges + watercolour-style flattened washes + paper.
import './fonts.mjs';
import { createCanvas, loadImage } from '@napi-rs/canvas'; import fs from 'fs';
const [,, inp, out] = process.argv; const img = await loadImage(inp); const W = img.width, H = img.height;
const c = createCanvas(W, H), g = c.getContext('2d'); g.drawImage(img, 0, 0);
const src = g.getImageData(0, 0, W, H).data, lum = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) lum[i] = (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255;
// wash: blur + posterize in a lifted, paper-toned range
const bl = createCanvas(W, H), bg = bl.getContext('2d'); bg.filter = 'blur(3px)'; bg.drawImage(img, 0, 0); const wash = bg.getImageData(0, 0, W, H).data;
const o = g.createImageData(W, H), d = o.data; let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const paper = [240, 232, 214];
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const i = y * W + x, p = i * 4;
  const gx = lum[i + 1] - lum[i - 1] + 0.5 * (lum[i - W + 1] - lum[i - W - 1] + lum[i + W + 1] - lum[i + W - 1]);
  const gy = lum[i + W] - lum[i - W] + 0.5 * (lum[i + W - 1] - lum[i - W - 1] + lum[i + W + 1] - lum[i - W + 1]);
  const e = Math.min(1, Math.hypot(gx, gy) * 4.5);
  const ink = e > 0.35 ? (e - 0.35) / 0.65 : 0;
  for (let k = 0; k < 3; k++) {
    let v = wash[p + k] / 255; v = Math.round(v * 6) / 6;              // flatten into washes
    v = 0.18 + v * 0.95;                                                // lift: watercolour never goes black
    let col = paper[k] / 255 * v * 1.05;
    col = col * (1 - ink * 0.85) + [0.17, 0.12, 0.09][k] * ink * 0.85; // sepia ink
    col += (rnd() - 0.5) * 0.03;                                        // paper grain
    d[p + k] = Math.max(0, Math.min(255, col * 255));
  }
  d[p + 3] = 255;
}
g.putImageData(o, 0, 0); fs.writeFileSync(out, c.toBuffer('image/png')); console.log('ok');
