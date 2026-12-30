import './fonts.mjs';
import { createCanvas, loadImage } from '@napi-rs/canvas'; import fs from 'fs';
const [,, a, b, out] = process.argv; const A = await loadImage(a), B = await loadImage(b);
const W = A.width / 2, H = A.height / 2, c = createCanvas(W * 2 + 10, H + 40), g = c.getContext('2d');
g.fillStyle = '#16120F'; g.fillRect(0, 0, c.width, c.height); g.drawImage(A, 0, 40, W, H); g.drawImage(B, W + 10, 40, W, H);
g.fillStyle = '#FFF4D6'; g.font = '22px Teko'; g.fillText('NOW (game as it stands)', 10, 28); g.fillText(process.argv[5] || 'TARGET GRADE (same frame, cinematic 1980s)', W + 20, 28);
fs.writeFileSync(out, c.toBuffer('image/png'));
