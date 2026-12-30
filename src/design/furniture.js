// Street furniture of the island city, as textures for simple geometry.
// Period looks from memory unless noted; verify against photos.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, border, weather } from './paint.js';

/** BEST bus-stop plate on a pole: stop name in Marathi and English, route numbers on a strip below. */
export function drawBusStopPlate(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), en = (opts.en || 'FLORA FOUNTAIN').toUpperCase(), deva = opts.deva || 'फ्लोरा फाउंटन', routes = opts.routes || [1, 3, 21, 66, 103, 123];
  g.save(); g.fillStyle = E.postRed; g.fillRect(x, y, w, h);
  g.fillStyle = E.white; g.fillRect(x + w * 0.04, y + h * 0.06, w * 0.92, h * 0.52);
  letter(g, 'बेस्ट · B.E.S.T.  बस थांबा · BUS STOP', { x: x + w / 2, y: y + h * 0.14, size: h * 0.09, maxW: w * 0.86, font: 'Khand', fill: E.postRed, depth: 0 }, r);
  letter(g, deva, { x: x + w / 2, y: y + h * 0.3, size: h * 0.15, maxW: w * 0.86, font: 'Khand', fill: '#16120F', depth: 0 }, r);
  letter(g, en, { x: x + w / 2, y: y + h * 0.48, size: h * 0.12, maxW: w * 0.86, font: 'Teko', fill: '#16120F', depth: 0, tracking: 0.08 }, r);
  letter(g, routes.join('   '), { x: x + w / 2, y: y + h * 0.78, size: h * 0.16, maxW: w * 0.9, font: 'Teko', fill: E.white, depth: 0, tracking: 0.05 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.5);
  g.restore();
}

/** Red pillar post box, unrolled cylinder texture (width = circumference). */
export function drawPostBox(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2);
  g.save(); g.fillStyle = E.postRed; g.fillRect(x, y, w, h);
  const sh = g.createLinearGradient(x, 0, x + w, 0); [0, 0.25, 0.5, 0.75, 1].forEach((t, i) => sh.addColorStop(t, i % 2 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.25)')); g.fillStyle = sh; g.fillRect(x, y, w, h);
  g.fillStyle = '#16120F'; g.fillRect(x + w * 0.38, y + h * 0.28, w * 0.24, h * 0.04); // slot
  g.fillStyle = E.ivory; g.fillRect(x + w * 0.36, y + h * 0.4, w * 0.28, h * 0.2); // collection-times plate
  letter(g, 'डाक · POST', { x: x + w / 2, y: y + h * 0.17, size: h * 0.07, maxW: w * 0.3, font: 'Khand', fill: E.chromeYellow, depth: 0 }, r);
  ['10.00', '13.30', '17.00'].forEach((t, i) => letter(g, t, { x: x + w / 2, y: y + h * (0.45 + i * 0.05), size: h * 0.04, font: 'Teko', fill: '#16120F', depth: 0 }, r));
  g.fillStyle = '#2a1a14'; g.fillRect(x, y + h * 0.9, w, h * 0.1);
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  g.restore();
}

/** Police chowky (small booth) front: board in Marathi and English. */
export function drawChowkyFront(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 3);
  g.save(); g.fillStyle = '#E9E2D0'; g.fillRect(x, y, w, h);
  g.fillStyle = E.ultramarine; g.fillRect(x, y, w, h * 0.22); g.fillRect(x, y + h * 0.92, w, h * 0.08);
  letter(g, 'पोलीस चौकी', { x: x + w / 2, y: y + h * 0.08, size: h * 0.1, maxW: w * 0.9, font: 'Khand', fill: E.white, depth: 0 }, r);
  letter(g, 'POLICE CHOWKY', { x: x + w / 2, y: y + h * 0.17, size: h * 0.07, maxW: w * 0.9, font: 'Teko', fill: E.white, depth: 0, tracking: 0.1 }, r);
  g.fillStyle = '#2a2420'; g.fillRect(x + w * 0.3, y + h * 0.35, w * 0.4, h * 0.57); // doorway
  g.fillStyle = '#4b6a80'; g.fillRect(x + w * 0.06, y + h * 0.35, w * 0.18, h * 0.22); g.fillRect(x + w * 0.76, y + h * 0.35, w * 0.18, h * 0.22);
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  g.restore();
}

/** Paan stall front: the mirrored, picture-plastered kiosk with brass, leaves on red cloth and a lamp. */
export function drawPaanStall(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 4);
  g.save(); g.fillStyle = '#5A3218'; g.fillRect(x, y, w, h);
  // top board
  g.fillStyle = E.parrot; g.fillRect(x, y, w, h * 0.2);
  letter(g, r.pick(['सागर पान भंडार', 'बनारसी पान', 'मद्रासी पान हाउस', 'शालीमार पान']), { x: x + w / 2, y: y + h * 0.1, size: h * 0.12, maxW: w * 0.9, font: 'Yatra One', fill: E.chromeYellow, depth: 0.06, shade: '#16120F' }, r);
  // mirror tiles and pasted calendar pictures (abstract colour cards, no likenesses)
  for (let i = 0; i < 10; i++) { const tx = x + w * (0.04 + (i % 5) * 0.19), ty = y + h * (0.24 + Math.floor(i / 5) * 0.17); g.fillStyle = i % 3 ? 'rgba(200,215,225,0.85)' : r.pick([E.raniPink, E.marigold, E.skyBlue, E.leaf]); g.fillRect(tx, ty, w * 0.16, h * 0.14); }
  // counter: red cloth with stacked leaves, brass boxes
  g.fillStyle = E.signalRed; g.fillRect(x, y + h * 0.62, w, h * 0.12);
  for (let i = 0; i < 8; i++) { g.fillStyle = r.pick(['#3f7d2f', '#4f8f36', '#2f6b28']); g.beginPath(); g.ellipse(x + w * (0.1 + i * 0.1), y + h * 0.64, w * 0.04, h * 0.025, 0.3, 0, 7); g.fill(); }
  for (let i = 0; i < 5; i++) { g.fillStyle = E.gold; g.fillRect(x + w * (0.08 + i * 0.18), y + h * 0.75, w * 0.1, h * 0.08); }
  // hanging lamp glow
  g.fillStyle = '#FFF2B0'; g.beginPath(); g.arc(x + w / 2, y + h * 0.22, h * 0.03, 0, 7); g.fill();
  weather(g, x, y, w, h, r, opts.wear ?? 0.5);
  g.restore();
}

/** Stone milestone face, carved letters (period text style). */
export function drawMilestone(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 5), miles = opts.miles || r.pick(['ONE', 'TWO', 'THREE']);
  g.save(); g.fillStyle = '#9C968A'; g.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 30; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.12})`; g.fillRect(x + r() * w, y + r() * h, 1, 1); }
  ['' + miles + ' MILE' + (miles === 'ONE' ? '' : 'S'), 'FROM', 'ST. THOMAS', 'CATHEDRAL'].forEach((t, i) => letter(g, t, { x: x + w / 2, y: y + h * (0.2 + i * 0.18), size: h * 0.12, maxW: w * 0.85, font: 'Abril Fatface', fill: '#4a463e', depth: 0 }, r));
  weather(g, x, y, w, h, r, 0.7);
  g.restore();
}
