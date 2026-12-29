// The game's own UI in the street's language: the title card and the
// speedometer as a painted enamel dial (the Ambassador's own dial was a
// simple strip, so this is a painter's version of one).
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, border } from './paint.js';

export function drawTitleCard(g, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  // sunburst ground in kesari and marigold
  const cx = w / 2, cy = h * 0.46;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.fillStyle = E.kesari; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 36; i++) { g.fillStyle = i % 2 ? E.marigold : E.kesari; const a = i / 36 * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, w, a, a + Math.PI / 36 + 0.002); g.fill(); }
  const v = g.createRadialGradient(cx, cy, h * 0.2, cx, cy, w * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,10,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  // the spark: an eight-point star in lemon behind the word
  g.save(); g.translate(cx, cy); g.fillStyle = E.lemon; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? h * 0.12 : h * 0.34; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
  letter(g, 'चिंगारी', { x: cx, y: cy - h * 0.02, size: h * 0.3, maxW: w * 0.8, font: 'Modak', fill: [E.white, E.chromeYellow, E.signalRed], shade: E.maroon, depth: 0.12, key: '#16120F', keyW: 0.05, shine: true }, r);
  letter(g, 'CHINGARI', { x: cx, y: cy + h * 0.22, size: h * 0.12, maxW: w * 0.6, font: 'Alfa Slab One', fill: E.ultramarine, satrangi: null, shade: '#16120F', depth: 0.1, key: E.white, keyW: 0.06, tracking: 0.12 }, r);
  // ribbon
  const ry = h * 0.86, rw = w * 0.5;
  g.fillStyle = E.signalRed; g.fillRect(cx - rw / 2, ry - h * 0.04, rw, h * 0.08);
  letter(g, 'BOMBAY · 1984 · A HINDUSTAN AMBASSADOR · ONE SPARK', { x: cx, y: ry, size: h * 0.045, maxW: rw * 0.92, font: 'Teko', fill: E.ivory, depth: 0, tracking: 0.08 }, r);
  border(g, 0, 0, w, h, { color: '#16120F', second: E.ivory, width: h * 0.012, corners: 'fan', cornerColor: '#16120F' }, r);
  g.restore();
}

/** Painted enamel speed dial. kmh 0..100, gear 'R','N','1'..'4'. */
export function drawSpeedo(g, cx, cy, R, kmh, gear, opts = {}) {
  const r = rng(3);
  g.save();
  g.fillStyle = '#16120F'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = E.ivory; g.beginPath(); g.arc(cx, cy, R * 0.9, 0, 7); g.fill();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = (v) => a0 + (a1 - a0) * Math.min(1, v / 100);
  // coloured bands: green, yellow, red, like a painted gauge
  [[0, 50, E.parrot], [50, 80, E.chromeYellow], [80, 100, E.signalRed]].forEach(([s, e, c]) => { g.strokeStyle = c; g.lineWidth = R * 0.1; g.beginPath(); g.arc(cx, cy, R * 0.78, ang(s), ang(e)); g.stroke(); });
  for (let v = 0; v <= 100; v += 10) { const a = ang(v); g.strokeStyle = '#16120F'; g.lineWidth = v % 20 ? 1.5 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.7, cy + Math.sin(a) * R * 0.7); g.lineTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84); g.stroke(); if (v % 20 === 0) { g.fillStyle = '#16120F'; g.font = `${R * 0.17}px Teko`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), cx + Math.cos(a) * R * 0.56, cy + Math.sin(a) * R * 0.56); } }
  // needle
  const a = ang(kmh); g.strokeStyle = E.signalRed; g.lineWidth = R * 0.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - Math.cos(a) * R * 0.1, cy - Math.sin(a) * R * 0.1); g.lineTo(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); g.stroke();
  g.fillStyle = '#16120F'; g.beginPath(); g.arc(cx, cy, R * 0.08, 0, 7); g.fill();
  letter(g, 'किमी/घं', { x: cx, y: cy + R * 0.3, size: R * 0.13, font: 'Khand', fill: E.maroon, depth: 0 }, r);
  // gear in a little red roundel
  g.fillStyle = E.signalRed; g.beginPath(); g.arc(cx, cy + R * 0.58, R * 0.16, 0, 7); g.fill();
  letter(g, String(gear), { x: cx, y: cy + R * 0.59, size: R * 0.22, font: 'Alfa Slab One', fill: E.white, depth: 0 }, r);
  g.restore();
}
