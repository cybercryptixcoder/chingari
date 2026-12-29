// Truck art: the painted tailgate of a Tata/Leyland goods carrier.
// Zones, top to bottom: a crest band (lotus + "OK"), the big HORN / PLEASE
// pair, a strip of slogans, bunting triangles and stripes, and the mudflap
// line. Phrases are the stock ones painted all over Indian highways.
import { rng } from './rng.js';
import { ENAMEL as E, TRUCK } from './palettes.js';
import { letter, weather } from './paint.js';
import { star } from './icons.js';

export const TRUCK_PHRASES = {
  center: ['USE DIPPER AT NIGHT', 'WAIT FOR SIDE', 'SOUND HORN', 'BLOW HORN'],
  hindi: ['बुरी नज़र वाले तेरा मुँह काला', 'हम दो हमारे दो', 'मेरा भारत महान', 'माँ का आशीर्वाद', 'जय माता दी', 'फिर मिलेंगे'],
};

export function drawTailgate(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  const cols = [...TRUCK].sort(() => r() - 0.5);
  const base = opts.base || r.pick([E.chromeYellow, E.kesari, E.peacock, E.signalRed, E.parrot]);
  g.save();
  g.fillStyle = base; g.fillRect(x, y, w, h);
  // planks: the tailgate is boards, so faint horizontal seams
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x, y + h * i / 5); g.lineTo(x + w, y + h * i / 5); g.stroke(); }
  // top bunting: alternating triangles
  const n = 18; for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(x + i * w / n, y); g.lineTo(x + (i + 1) * w / n, y); g.lineTo(x + (i + 0.5) * w / n, y + h * 0.09); g.fill(); }
  // stripes band
  const sb = y + h * 0.66; ['#16120F', E.white, E.signalRed, E.white, '#16120F'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x, sb + i * h * 0.012, w, h * 0.012); });
  // lotus centre with OK
  lotus(g, x + w / 2, y + h * 0.3, h * 0.2, r, cols);
  letter(g, 'OK', { x: x + w / 2, y: y + h * 0.3, size: h * 0.11, font: 'Alfa Slab One', fill: E.white, shade: '#16120F', depth: 0.1, key: E.signalRed, keyW: 0.06 }, r);
  // HORN and PLEASE either side in contrasting split fills
  const hf = base === E.chromeYellow ? E.signalRed : E.chromeYellow;
  letter(g, 'HORN', { x: x + w * 0.2, y: y + h * 0.32, size: h * 0.17, maxW: w * 0.3, font: r.pick(['Alfa Slab One', 'Rye', 'Sancreek']), fill: hf, satrangi: cols.filter((c) => c !== base && c !== '#16120F'), bevel: r.chance(0.5), shade: '#16120F', depth: 0.12, key: E.white, keyW: 0.05, shine: true }, r);
  letter(g, 'PLEASE', { x: x + w * 0.8, y: y + h * 0.32, size: h * 0.17, maxW: w * 0.3, font: r.pick(['Alfa Slab One', 'Rye', 'Sancreek']), fill: hf, satrangi: cols.filter((c) => c !== base && c !== '#16120F').reverse(), bevel: r.chance(0.5), shade: '#16120F', depth: 0.12, key: E.white, keyW: 0.05, shine: true }, r);
  // painted evil eyes in the corners
  for (const ex of [x + w * 0.07, x + w * 0.93]) eye(g, ex, y + h * 0.56, h * 0.07);
  letter(g, r.pick(TRUCK_PHRASES.center), { x: x + w / 2, y: y + h * 0.57, size: h * 0.08, maxW: w * 0.62, font: 'Teko', fill: '#16120F', depth: 0, tracking: 0.1 }, r);
  // Hindi line on the lower band
  g.fillStyle = '#16120F'; g.fillRect(x, y + h * 0.74, w, h * 0.14);
  letter(g, r.pick(TRUCK_PHRASES.hindi), { x: x + w / 2, y: y + h * 0.81, size: h * 0.09, maxW: w * 0.8, font: 'Yatra One', fill: [E.lemon, E.marigold, E.kesari], depth: 0.06, shade: E.signalRed }, r);
  // registration plate in the middle of the bottom, Maharashtra series
  const pw = w * 0.28, ph = h * 0.09, px = x + (w - pw) / 2, py = y + h * 0.9;
  g.fillStyle = '#16120F'; g.fillRect(px, py, pw, ph);
  letter(g, `MRT ${r.int(1000, 9999)}`, { x: x + w / 2, y: py + ph / 2, size: ph * 0.72, maxW: pw * 0.9, font: 'Teko', fill: E.white, depth: 0, tracking: 0.1 }, r);
  // side tassels / stars
  for (let i = 0; i < 6; i++) { g.fillStyle = cols[i % cols.length]; star(g, x + w * (0.06 + i * 0.03), y + h * 0.93, h * 0.025); star(g, x + w * (0.94 - i * 0.03), y + h * 0.93, h * 0.025); }
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.2, 0.8));
  g.restore();
}

export function lotus(g, cx, cy, s, r, cols) {
  g.save(); g.translate(cx, cy);
  const pet = (a, len, wid, c) => { g.save(); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, -len * 0.5, 0, -len); g.quadraticCurveTo(-wid, -len * 0.5, 0, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = s * 0.02; g.stroke(); g.restore(); };
  for (let i = -4; i <= 4; i++) pet(i * 0.32, s * 1.15, s * 0.3, i % 2 ? E.raniPink : '#F7B7D2');
  for (let i = -2; i <= 2; i++) pet(i * 0.42, s * 0.85, s * 0.28, i % 2 ? E.white : E.raniPink);
  g.fillStyle = E.parrot; g.beginPath(); g.ellipse(0, s * 0.12, s * 1.1, s * 0.22, 0, 0, Math.PI); g.fill();
  g.restore();
}
function eye(g, cx, cy, s) {
  g.save(); g.fillStyle = E.white; g.beginPath(); g.moveTo(cx - s, cy); g.quadraticCurveTo(cx, cy - s * 0.9, cx + s, cy); g.quadraticCurveTo(cx, cy + s * 0.9, cx - s, cy); g.fill();
  g.fillStyle = E.ultramarine; g.beginPath(); g.arc(cx, cy, s * 0.42, 0, 7); g.fill(); g.fillStyle = '#16120F'; g.beginPath(); g.arc(cx, cy, s * 0.2, 0, 7); g.fill();
  g.strokeStyle = '#16120F'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(cx - s, cy); g.quadraticCurveTo(cx, cy - s * 0.9, cx + s, cy); g.stroke(); g.restore();
}
