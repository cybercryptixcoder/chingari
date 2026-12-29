// Design-language specimen sheet: lettering treatments, ornaments, wear scale, district palettes.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'fs';
const R = '/mnt/project-files/chingari-design/repo/src/design/';
const { setCanvasFactory, letter, border, divider, hand, corner, weather } = await import(R + 'paint.js');
const { ENAMEL: E, BOARD_SCHEMES, DISTRICTS, TITLE_FILLS } = await import(R + 'palettes.js');
const { drawBoard } = await import(R + 'board.js');
const { lotus } = await import(R + 'truck.js');
const { icon } = await import(R + 'icons.js');
const { rng } = await import(R + 'rng.js');
setCanvasFactory((w, h) => createCanvas(w, h));
const W = 1600, H = 1300, c = createCanvas(W, H), g = c.getContext('2d'), r = rng(3);
g.fillStyle = E.ivory; g.fillRect(0, 0, W, H);
const label = (t, x, y) => { g.fillStyle = '#5a3218'; g.font = '20px Teko'; g.textAlign = 'left'; g.fillText(t, x, y); };
letter(g, 'CHINGARI DESIGN LANGUAGE', { x: W / 2, y: 50, size: 56, font: 'Alfa Slab One', fill: E.signalRed, shade: E.prussian, depth: 0.1, key: E.lampBlack, keyW: 0.05, shine: true }, r);
letter(g, 'चिंगारी की चित्रभाषा', { x: W / 2, y: 112, size: 40, font: 'Yatra One', fill: E.ultramarine, depth: 0.06, shade: E.marigold }, r);
// 1. lettering treatments
label('1 · LETTERING TREATMENTS', 40, 175);
const T = [
  ['FLAT', { fill: E.signalRed }],
  ['SHADE', { fill: E.signalRed, shade: E.lampBlack, depth: 0.12 }],
  ['KEYLINE', { fill: E.chromeYellow, shade: E.lampBlack, depth: 0.1, key: E.signalRed, keyW: 0.07 }],
  ['SPLIT', { fill: TITLE_FILLS[0], shade: E.lampBlack, depth: 0.12, key: E.white, keyW: 0.06, shine: true }],
  ['BEVEL', { fill: E.peacock, bevel: true, shade: E.lampBlack, depth: 0.1, key: E.white, keyW: 0.05 }],
  ['SATRANGI', { fill: E.red, satrangi: [E.signalRed, E.marigold, E.parrot, E.ultramarine, E.raniPink, E.peacock, E.violet, E.kesari], bevel: true, shade: E.lampBlack, depth: 0.1, key: E.white, keyW: 0.05, shine: true }],
];
T.forEach(([t, o], i) => { const x = 140 + i * 250; g.fillStyle = i % 2 ? E.chromeYellow : '#efe3c4'; g.fillRect(x - 115, 190, 230, 110); letter(g, t, { x, y: 245, size: 52, maxW: 210, font: 'Alfa Slab One', ...o }, r); });
// 2. scripts
label('2 · FOUR SCRIPTS, ONE BOARD', 40, 340);
[['देवनागरी', 'Yatra One', 'deva'], ['ગુજરાતી', 'Mukta Vaani', 'gu'], ['اردو', 'Noto Nastaliq Urdu', 'ur'], ['ENGLISH', 'Rye', 'en']].forEach(([t, f], i) => {
  letter(g, t, { x: 210 + i * 380, y: 395, size: 56, maxW: 330, font: f, fill: [E.ultramarine, E.bottle, E.maroon, E.signalRed][i], shade: E.marigold, depth: 0.08 }, r); });
// 3. ornaments
label('3 · ORNAMENTS', 40, 470);
g.save(); g.translate(80, 520); g.fillStyle = E.signalRed; corner(g, 50, 'fan', r); g.restore();
g.save(); g.translate(170, 520); g.fillStyle = E.bottle; corner(g, 50, 'leaf', r); g.restore();
g.save(); g.translate(260, 520); g.fillStyle = E.ultramarine; corner(g, 50, 'step', r); g.restore();
divider(g, 500, 545, 300, E.maroon, r);
hand(g, 760, 545, 80, E.lampBlack, 1);
lotus(g, 900, 570, 45, r);
['om', 'crescent', 'kalash', 'cup', 'scissors', 'eye', 'diamond', 'bolt'].forEach((k, i) => { g.fillStyle = E.signalRed; g.beginPath(); g.arc(1030 + i * 70, 545, 30, 0, 7); g.fill(); icon(g, k, 1030 + i * 70, 545, 46, E.ivory, r); });
// 4. wear scale
label('4 · WEAR: FRESH → TWENTY MONSOONS', 40, 640);
[0, 0.25, 0.5, 0.75, 1].forEach((wv, i) => { drawBoard(g, 40 + i * 310, 655, 290, 80, { seed: 41, layout: 'stack', wear: wv, district: 'girgaon' }); label(`wear ${wv}`, 40 + i * 310, 755); });
// 5. district palettes
label('5 · DISTRICT PALETTES', 40, 800);
Object.entries(DISTRICTS).forEach(([k, d], i) => {
  const y = 815 + i * 92; g.fillStyle = '#5a3218'; g.font = '22px Teko'; g.fillText(d.label, 40, y + 30); g.font = '16px Teko'; g.fillText('scripts: ' + d.scripts.join(' · '), 40, y + 52);
  d.schemes.forEach((sn, j) => { const s = BOARD_SCHEMES.find((b) => b.name === sn); const x = 420 + j * 236; ['ground', 'letter', 'shade', 'key', 'accent'].forEach((kk, m) => { g.fillStyle = s[kk]; g.fillRect(x + m * 40, y + 8, 38, 56); }); g.fillStyle = '#5a3218'; g.font = '15px Teko'; g.fillText(sn, x, y + 80); });
});
const out = process.argv[2] || '/mnt/project-files/chingari-design/progress/d06-language-sheet.png';
fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
