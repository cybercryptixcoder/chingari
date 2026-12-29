import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '/mnt/project-files/chingari-design/repo/src/design/';
const { setCanvasFactory, letter } = await import(R + 'paint.js');
const { drawBoard } = await import(R + 'board.js');
const { ENAMEL } = await import(R + 'palettes.js');
const { rng } = await import(R + 'rng.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 1600, H = 1200, c = createCanvas(W, H), g = c.getContext('2d');
g.fillStyle = '#2a211b'; g.fillRect(0, 0, W, H);
const r = rng(7);
letter(g, 'चिंगारी  ·  CHINGARI  ·  painted boards, sheet 1', { x: W / 2, y: 44, size: 40, font: 'Alfa Slab One', fill: ENAMEL.chromeYellow, shade: ENAMEL.signalRed, depth: 0.08, key: '#16120F', keyW: 0.05 }, r);
// enamel swatches
const names = Object.keys(ENAMEL); const sw = (W - 80) / names.length;
names.forEach((n, i) => { g.fillStyle = ENAMEL[n]; g.fillRect(40 + i * sw, 90, sw - 4, 60); g.fillStyle = '#e8dcc4'; g.font = '13px Teko'; g.save(); g.translate(40 + i * sw + 2, 168); g.fillText(n, 0, 0); g.fillText(ENAMEL[n], 0, 14); g.restore(); });
const seeds = (process.argv[2] || '11,22,33,44,55,66,77,88,99,111,222,333').split(',').map(Number);
const layouts = ['stack', 'emblem', 'panel', 'ribbon', 'arch', 'stack', 'emblem', 'panel', 'ribbon', 'arch', 'stack', 'emblem'];
const districts = ['girgaon', 'kalbadevi', 'bhendi', 'fort', 'lamington'];
seeds.forEach((s, i) => {
  const col = i % 2, row = Math.floor(i / 2), bw = 740, bh = 150;
  const x = 40 + col * (bw + 40), y = 210 + row * (bh + 15);
  const m = drawBoard(g, x, y, bw, bh, { seed: s, layout: layouts[i], district: districts[i % 5], wear: [0.1, 0.4, 0.7, 0.95][i % 4] });
  g.fillStyle = '#b8ab95'; g.font = '13px Teko'; g.fillText(`${m.layout} · ${m.scheme} · ${m.district}`, x, y + bh + 11);
});
const out = process.argv[3] || '/mnt/project-files/chingari-design/progress/d01-boards.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
