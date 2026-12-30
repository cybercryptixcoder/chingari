// Landmark and civic signage for the real-map city, plus facade textures
// for the two architectures that define south Bombay: Victorian Gothic
// stone (VT, the BMC building, Crawford Market, the University) and Art
// Deco (Marine Drive, the Oval, Dadar). Period names throughout.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, border, weather } from './paint.js';

// Period names a player reads (see docs/design/MAP.md §3).
export const PERIOD_NAMES = {
  'Chhatrapati Shivaji Maharaj Terminus': 'Victoria Terminus', 'CSMT': 'V.T.', 'Mumbai Central': 'Bombay Central',
  'Hutatma Chowk': 'Flora Fountain', 'Dadabhai Naoroji Road': 'Hornby Road', 'Netaji Subhash Chandra Bose Road': 'Marine Drive',
  'Prabhadevi': 'Elphinstone Road', 'Mumbai': 'Bombay', 'Chhatrapati Shivaji Maharaj Vastu Sangrahalaya': 'Prince of Wales Museum',
  'Mahatma Jyotiba Phule Mandai': 'Crawford Market',
};
export const periodName = (osm) => { for (const [k, v] of Object.entries(PERIOD_NAMES)) if (osm && osm.includes(k)) return osm.replace(k, v); return osm; };

// Marathi forms for station and street signs (from memory; verify).
const DEVA = { 'VICTORIA TERMINUS': 'व्हिक्टोरिया टर्मिनस', 'CHURCHGATE': 'चर्चगेट', 'MARINE LINES': 'मरीन लाइन्स', 'CHARNI ROAD': 'चर्नी रोड', 'GRANT ROAD': 'ग्रँट रोड', 'BOMBAY CENTRAL': 'मुंबई सेंट्रल', 'DADAR': 'दादर', 'BYCULLA': 'भायखळा', 'MASJID': 'मशीद', 'SANDHURST ROAD': 'सँडहर्स्ट रोड', 'ELPHINSTONE ROAD': 'एल्फिन्स्टन रोड', 'MAHIM': 'माहीम', 'BANDRA': 'वांद्रे', 'PAREL': 'परळ', 'CURREY ROAD': 'करी रोड' };

const HINDI = { 'VICTORIA TERMINUS': 'विक्टोरिया टर्मिनस', 'BANDRA': 'बांद्रा', 'BYCULLA': 'भायखला', 'PAREL': 'परेल', 'MASJID': 'मस्जिद', 'GRANT ROAD': 'ग्रांट रोड', 'MAHIM': 'माहिम' };
/** Railway station nameboard: yellow with black lettering in Marathi, Hindi and English (verify against photos). */
export function drawStationBoard(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 3), name = (opts.name || 'CHURCHGATE').toUpperCase(), deva = DEVA[name] || name;
  g.save(); g.fillStyle = '#FFD21F'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#16120F'; g.lineWidth = h * 0.04; g.strokeRect(x + h * 0.04, y + h * 0.04, w - h * 0.08, h - h * 0.08);
  letter(g, deva, { x: x + w / 2, y: y + h * 0.26, size: h * 0.26, maxW: w * 0.86, font: 'Khand', fill: '#16120F', depth: 0 }, r);
  letter(g, HINDI[name] || deva, { x: x + w / 2, y: y + h * 0.52, size: h * 0.2, maxW: w * 0.8, font: 'Hind', fill: '#16120F', depth: 0 }, r);
  letter(g, name, { x: x + w / 2, y: y + h * 0.79, size: h * 0.24, maxW: w * 0.86, font: 'Teko', fill: '#16120F', depth: 0, tracking: 0.12 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.5);
  g.restore();
}

/** Municipal street-name plate: blue ground, white lettering, Marathi over English (period guess, verify). */
export function drawStreetPlate(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 4), en = opts.en || 'HORNBY ROAD', deva = opts.deva || 'हॉर्नबी रोड';
  g.save(); g.fillStyle = E.ultramarine; g.fillRect(x, y, w, h);
  border(g, x, y, w, h, { color: E.white, width: h * 0.04 }, r);
  letter(g, deva, { x: x + w / 2, y: y + h * 0.36, size: h * 0.3, maxW: w * 0.85, font: 'Khand', fill: E.white, depth: 0 }, r);
  letter(g, en, { x: x + w / 2, y: y + h * 0.72, size: h * 0.24, maxW: w * 0.85, font: 'Teko', fill: E.white, depth: 0, tracking: 0.1 }, r);
  if (opts.ward) letter(g, opts.ward, { x: x + w * 0.92, y: y + h * 0.84, size: h * 0.1, font: 'Teko', fill: E.white, depth: 0 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  g.restore();
}

/** Victorian Gothic stone facade texture: coursed buff stone with grey/red bands, pointed-arch openings. */
export function drawGothicStone(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 5), buff = opts.stone || r.pick(['#C9A36B', '#BFA174', '#D2B07E']), band = r.pick(['#8C8478', '#9A4A35']);
  g.save(); g.fillStyle = buff; g.fillRect(x, y, w, h);
  const course = h / 40;
  for (let i = 0; i < 40; i++) {
    const cy = y + i * course; g.fillStyle = i % 6 === 5 ? band : mix(buff, r() < 0.5 ? '#ffffff' : '#000000', r() * 0.08); g.fillRect(x, cy, w, course - 1);
    let bx = x - r() * course * 3; while (bx < x + w) { const bw = course * r.range(2.2, 4); g.fillStyle = 'rgba(60,40,20,0.25)'; g.fillRect(bx, cy, 1, course); bx += bw; }
  }
  // pointed-arch windows in bays, with polychrome voussoirs
  const bays = Math.max(2, Math.round(w / (h * 0.35)));
  for (let b = 0; b < bays; b++) for (const fl of [0.18, 0.55]) {
    const bw = w / bays, cx = x + bw * (b + 0.5), ww = bw * 0.42, wh = h * 0.24, wy = y + h * fl;
    g.fillStyle = '#2a2420'; g.beginPath(); g.moveTo(cx - ww / 2, wy + wh); g.lineTo(cx - ww / 2, wy + wh * 0.35); g.quadraticCurveTo(cx - ww / 2, wy, cx, wy - wh * 0.12); g.quadraticCurveTo(cx + ww / 2, wy, cx + ww / 2, wy + wh * 0.35); g.lineTo(cx + ww / 2, wy + wh); g.closePath(); g.fill();
    for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI, rr = ww * 0.62; g.fillStyle = k % 2 ? band : mix(buff, '#fff', 0.2); g.save(); g.translate(cx + Math.cos(a) * rr * 0.85, wy + wh * 0.3 + Math.sin(a) * rr * 0.75); g.rotate(a + Math.PI / 2); g.fillRect(-ww * 0.05, -ww * 0.06, ww * 0.1, ww * 0.12); g.restore(); }
    g.strokeStyle = mix(buff, '#000', 0.3); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, wy - wh * 0.1); g.lineTo(cx, wy + wh); g.stroke(); // mullion
    if (r.chance(0.5)) { g.fillStyle = 'rgba(80,140,170,0.25)'; g.fillRect(cx - ww / 2, wy + wh * 0.4, ww, wh * 0.6); }
  }
  // soot and monsoon streaks
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  for (let i = 0; i < w / 6; i++) { const sx = x + r() * w, sy = y + r() * h * 0.6; const gr = g.createLinearGradient(0, sy, 0, sy + h * 0.25); gr.addColorStop(0, 'rgba(30,32,25,0.35)'); gr.addColorStop(1, 'rgba(30,32,25,0)'); g.fillStyle = gr; g.fillRect(sx, sy, 2 + r() * 5, h * 0.25); }
  g.restore();
}

/** Art Deco apartment facade texture with the building's name in deco lettering. */
export const DECO_NAMES = ['SHANTI NIKETAN', 'SUNSHINE', 'KESHAV BAUG', 'OCEANIC', 'MOONLIGHT', 'SAGAR DARSHAN', 'ROSE VILLA', 'EVEREST', 'NAVJIVAN', 'SEA FACE'];
export function drawDecoFacade(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 6), wash = opts.wash || r.pick(['#EAD9C0', '#E3D3D6', '#D6E2DA', '#F0E2B8', '#DCD8E8', '#EFD1BF']);
  const name = opts.name || r.pick(DECO_NAMES), trim = mix(wash, '#000', 0.12);
  g.save(); g.fillStyle = wash; g.fillRect(x, y, w, h);
  const floors = opts.floors ?? 5, fh = h / (floors + 1);
  // vertical fin in the middle carrying the name, stepped top
  const finW = w * 0.1, fx = x + w / 2 - finW / 2;
  const finCol = opts.fin || mix(wash, '#000', 0.35); g.fillStyle = finCol; g.fillRect(fx, y, finW, h);
  for (let i = 0; i < 3; i++) g.fillRect(fx - finW * 0.15 * (i + 1), y + i * fh * 0.15, finW * (1 + 0.3 * (i + 1)), fh * 0.08);
  [...name.replace(' ', '')].slice(0, floors + 2).forEach((c, i) => letter(g, c, { x: x + w / 2, y: y + fh * (0.8 + i * 0.7), size: fh * 0.5, font: 'Monoton', fill: opts.letter || E.ivory, depth: 0 }, r));
  for (let f = 0; f < floors; f++) {
    const yy = y + fh * (f + 1);
    // eyebrow sunshade (chajja) over each window band
    g.fillStyle = trim; g.fillRect(x, yy - fh * 0.08, fx - x, fh * 0.06); g.fillRect(fx + finW, yy - fh * 0.08, x + w - fx - finW, fh * 0.06);
    for (const side of [0, 1]) {
      const sx = side ? fx + finW + w * 0.03 : x + w * 0.03, sw = (w - finW) / 2 - w * 0.06;
      // ribbon windows with steel glazing bars, a curved-corner ship-rail balcony
      g.fillStyle = '#3a3a3e'; g.fillRect(sx, yy, sw, fh * 0.5);
      g.strokeStyle = '#d8d8d8'; g.lineWidth = 1.5; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(sx + sw * k / 6, yy); g.lineTo(sx + sw * k / 6, yy + fh * 0.5); g.stroke(); }
      g.beginPath(); g.moveTo(sx, yy + fh * 0.25); g.lineTo(sx + sw, yy + fh * 0.25); g.stroke();
      g.strokeStyle = '#2b2b2b'; g.lineWidth = 2; for (const ry of [0.62, 0.7, 0.78]) { g.beginPath(); g.moveTo(sx, yy + fh * ry); g.lineTo(sx + sw, yy + fh * ry); g.stroke(); }
    }
  }
  // speed lines at the base, and the year plaque
  g.fillStyle = trim; for (let i = 0; i < 3; i++) g.fillRect(x, y + h - fh * (0.35 - i * 0.08), w, fh * 0.03);
  letter(g, String(opts.year ?? r.int(1934, 1948)), { x: x + w / 2, y: y + h - fh * 0.55, size: fh * 0.22, font: 'Abril Fatface', fill: trim, depth: 0 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.45);
  g.restore();
  return { name };
}

/** Textile-mill gate: name arch over the gate, painted notices. Invented mill names. */
export const MILLS = ['Shree Laxmi Spinning & Weaving Mills Ltd.', 'New Hind Textile Mills', 'Jupiter Cotton Mills Co.', 'Sarvodaya Mills Ltd.', 'Western India Spinning Co.', 'Gokul Dyeing & Printing Works'];
export function drawMillGate(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 7), name = opts.name || r.pick(MILLS);
  g.save();
  g.fillStyle = '#8f8a80'; g.fillRect(x, y, w, h); // stone wall
  for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y + i * h / 18, w, 1); }
  const gx = x + w * 0.25, gw = w * 0.5, gy = y + h * 0.28;
  g.fillStyle = E.maroon; g.fillRect(gx - w * 0.04, y + h * 0.06, gw + w * 0.08, h * 0.18);
  letter(g, name.toUpperCase(), { x: x + w / 2, y: y + h * 0.15, size: h * 0.13, maxW: gw + w * 0.06, font: 'Alfa Slab One', fill: E.ivory, depth: 0.04, shade: '#000' }, r);
  g.fillStyle = '#2a2a2a'; g.fillRect(gx, gy, gw, h - (gy - y)); // iron gate
  g.strokeStyle = '#555'; g.lineWidth = 3; for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(gx + k * gw / 16, gy); g.lineTo(gx + k * gw / 16, y + h); g.stroke(); }
  // painted notices on the wall either side
  for (const [nx, txt] of [[x + w * 0.12, 'NO ADMISSION'], [x + w * 0.88, opts.closed ? 'LOCK-OUT' : 'SHIFT 7 · 3 · 11']]) {
    g.fillStyle = E.ivory; g.fillRect(nx - w * 0.09, y + h * 0.45, w * 0.18, h * 0.16);
    letter(g, txt, { x: nx, y: y + h * 0.53, size: h * 0.06, maxW: w * 0.16, font: 'Teko', fill: E.signalRed, depth: 0 }, r);
  }
  weather(g, x, y, w, h, r, opts.wear ?? 0.7);
  g.restore();
}
