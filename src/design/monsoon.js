// Monsoon look (June–September). Wet enamel goes darker and more saturated
// with glossy highlights; dry plaster turns dark and blotchy; paper posters
// soak, sag and bleed; stalls hide under tarpaulins; the crowd opens
// umbrellas. Period notes (from memory, to verify against photos): black
// cloth umbrellas dominate, with navy, maroon and some printed/checked
// ladies' umbrellas; canvas tarpaulins (khaki, olive) and black polythene
// in the 80s, bright blue polythene sheets spreading by the 90s.
import { rng } from './rng.js';
import { hexToRgb, rgbToHex, mix } from './palettes.js';
import { makeCanvas } from './paint.js';

/** Wet version of a colour: darker, a bit more saturated (paint and plaster both). */
export function wet(hex, amount = 1) {
  const [r, g, b] = hexToRgb(hex), avg = (r + g + b) / 3, k = 0.72 + 0.28 * (1 - amount), sat = 1 + 0.25 * amount;
  return rgbToHex([r, g, b].map((v) => (avg + (v - avg) * sat) * k));
}

/** Overlay rain on any painted surface already drawn in (x,y,w,h). */
export function soak(g, x, y, w, h, seed = 1, amount = 1) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // darken (multiply) with uneven wet patches, wettest at the top edge
  g.globalCompositeOperation = 'multiply';
  const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, `rgba(120,120,130,${0.55 * amount})`); v.addColorStop(1, `rgba(170,170,175,${0.35 * amount})`);
  g.fillStyle = v; g.fillRect(x, y, w, h);
  for (let i = 0; i < 8; i++) { const cx = x + r() * w, cy = y + r() * h, rr = Math.max(w, h) * r.range(0.08, 0.25); const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(90,90,100,${0.4 * amount})`); gr.addColorStop(1, 'rgba(90,90,100,0)'); g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
  // running water: darker vertical rivulets
  for (let i = 0; i < w / 10 * amount; i++) { const sx = x + r() * w, len = h * r.range(0.3, 1); g.fillStyle = `rgba(60,60,70,${0.25 * amount})`; g.fillRect(sx, y, 1 + r() * 2.5, len); }
  g.globalCompositeOperation = 'source-over';
  // gloss: a sky-coloured sheen on the upper part and bright droplets
  const sh = g.createLinearGradient(0, y, 0, y + h * 0.5); sh.addColorStop(0, `rgba(210,220,230,${0.18 * amount})`); sh.addColorStop(1, 'rgba(210,220,230,0)');
  g.fillStyle = sh; g.fillRect(x, y, w, h * 0.5);
  for (let i = 0; i < w * h / 900 * amount; i++) { const dx = x + r() * w, dy = y + r() * h, dr = 0.8 + r() * 2.2; g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(dx, dy, dr, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(dx + dr * 0.4, dy + dr * 0.5, dr * 0.8, 0, 7); g.fill(); }
  // drip line along the bottom edge
  for (let i = 0; i < w / 14; i++) { const dx = x + i * 14 + r() * 6; g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(dx, y + h - 3, 1.5, 3 + r() * 4); }
  g.restore();
}

/** Soaked paper poster: call after drawPosterLayer; adds sag, bleed and peeling. */
export function soakPosters(g, x, y, w, h, seed = 2) {
  const r = rng(seed);
  soak(g, x, y, w, h, seed, 0.8);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // ink bleed: soft coloured smears running down
  for (let i = 0; i < 10; i++) { const sx = x + r() * w, sy = y + r() * h * 0.7, gr = g.createLinearGradient(0, sy, 0, sy + h * 0.25); const c = r.pick(['200,30,30', '30,50,160', '20,20,20', '200,30,120']); gr.addColorStop(0, `rgba(${c},0.25)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(sx, sy, 3 + r() * 6, h * 0.25); }
  // peeled flaps hanging down, showing wet wall behind
  for (let i = 0; i < 3; i++) { const px = x + r() * w * 0.85, py = y + r() * h * 0.6, pw = w * r.range(0.06, 0.14); g.fillStyle = 'rgba(70,66,60,0.85)'; g.fillRect(px, py, pw, pw * 0.8); g.fillStyle = 'rgba(225,215,190,0.9)'; g.beginPath(); g.moveTo(px, py + pw * 0.8); g.lineTo(px + pw, py + pw * 0.8); g.lineTo(px + pw * 0.8, py + pw * 1.9); g.lineTo(px + pw * 0.1, py + pw * 1.7); g.fill(); }
  g.restore();
}

/** Tarpaulin texture for stall covers: 'blue' polythene, 'black' polythene, 'canvas' khaki/olive. */
export function drawTarp(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 5), kind = opts.kind || r.pick(['canvas', 'black', 'blue']);
  const base = { blue: '#1E6FC2', black: '#1c1d20', canvas: r.pick(['#8A7A4E', '#6B6A3E', '#9C8C62']) }[kind];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h);
  // folds and creases: soft light/dark bands along random directions
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI, cx = x + r() * w, cy = y + r() * h, len = Math.max(w, h) * r.range(0.2, 0.7);
    const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
    g.lineCap = 'round'; const lite = r() < 0.5; for (const [lw, a] of [[22, 0.05], [10, 0.08], [3, 0.12]]) { g.strokeStyle = lite ? `rgba(255,255,255,${kind === 'canvas' ? a * 0.6 : a * 1.4})` : `rgba(0,0,0,${a * 1.6})`; g.lineWidth = lw * Math.min(w, h) / 160;
    const qx = cx + r.range(-20, 20), qy = cy + r.range(-20, 20); g.beginPath(); g.moveTo(cx - dx, cy - dy); g.quadraticCurveTo(qx, qy, cx + dx, cy + dy); g.stroke(); }
  }
  if (kind === 'canvas') { for (let i = 0; i < w * h / 40; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(x + r() * w, y + r() * h, 1, 1); } }
  // eyelets along the edge, rope stains
  g.fillStyle = '#c9c4b8'; for (let i = 0; i < w / 60; i++) { g.beginPath(); g.arc(x + 20 + i * 60, y + 10, 4, 0, 7); g.fill(); }
  // puddled water in the sag
  const pool = g.createRadialGradient(x + w / 2, y + h * 0.6, 0, x + w / 2, y + h * 0.6, w * 0.3); pool.addColorStop(0, 'rgba(200,215,230,0.25)'); pool.addColorStop(1, 'rgba(200,215,230,0)');
  g.fillStyle = pool; g.fillRect(x, y, w, h);
  g.restore(); return { kind };
}

// Umbrella palette for rain crowds: mostly black; men's in black or navy,
// some ladies' in maroon, floral and checks; the odd big two-colour
// "golf" umbrella from a shop. Weights are fractions of the crowd.
export const UMBRELLAS = [
  { w: 0.62, canopy: '#141416' }, { w: 0.1, canopy: '#1d2846' }, { w: 0.07, canopy: '#5a1520' },
  { w: 0.07, canopy: '#2f3b2a' }, { w: 0.06, canopy: 'print', colors: ['#b03060', '#f0c040', '#2a6fb0'] },
  { w: 0.05, canopy: 'check', colors: ['#7a1f2b', '#e9dfc4'] }, { w: 0.03, canopy: 'panels', colors: ['#D7261E', '#FFD21F'] },
];
export function pickUmbrella(seed) {
  const r = rng(seed); let t = r();
  for (const u of UMBRELLAS) { if ((t -= u.w) <= 0) return u; } return UMBRELLAS[0];
}
/** Small canopy texture (square, seen from above or the side) for patterned umbrellas. */
export function drawUmbrellaCanopy(g, x, y, s, u, seed = 1) {
  const r = rng(seed);
  g.save(); g.translate(x + s / 2, y + s / 2);
  const ribs = 8;
  for (let i = 0; i < ribs; i++) {
    const a0 = i / ribs * Math.PI * 2, a1 = a0 + Math.PI * 2 / ribs;
    let col = u.canopy;
    if (u.canopy === 'panels') col = u.colors[i % 2];
    if (u.canopy === 'check' || u.canopy === 'print') col = u.colors[0];
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s / 2, a0, a1); g.closePath(); g.fill();
  }
  if (u.canopy === 'check') { g.save(); g.beginPath(); g.arc(0, 0, s / 2, 0, 7); g.clip(); g.fillStyle = u.colors[1]; g.globalAlpha = 0.5; for (let k = -s; k < s; k += s / 8) { g.fillRect(k, -s, s / 16, s * 2); g.fillRect(-s, k, s * 2, s / 16); } g.restore(); }
  if (u.canopy === 'print') { g.save(); g.beginPath(); g.arc(0, 0, s / 2, 0, 7); g.clip(); for (let k = 0; k < 14; k++) { g.fillStyle = r.pick(u.colors.slice(1)); const fx = (r() - 0.5) * s, fy = (r() - 0.5) * s; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(fx + Math.cos(p * 1.26) * s * 0.03, fy + Math.sin(p * 1.26) * s * 0.03, s * 0.025, 0, 7); g.fill(); } } g.restore(); }
  g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 1; for (let i = 0; i < ribs; i++) { const a = i / ribs * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * s / 2, Math.sin(a) * s / 2); g.stroke(); }
  // wet sheen
  const sh = g.createRadialGradient(-s * 0.15, -s * 0.15, 0, 0, 0, s / 2); sh.addColorStop(0, 'rgba(255,255,255,0.25)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, s / 2, 0, 7); g.fill();
  g.restore();
}

/** Monsoon sky/light keyframe suggestion for sky.js (rgb hex). */
export const MONSOON_LIGHT = { sky: ['#5b646c', '#8a9196'], fog: '#7d8589', fogDensityMul: 2.2, sun: '#b9bcc0', sunIntensityMul: 0.35, ambient: '#6c7378', wetRoad: { roughness: 0.18, darken: 0.55 } };
