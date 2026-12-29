// BEST double-decker livery and route boards.
// Layout matches the build stream's 1024 x 512 bus side (10 m x 4.4 m):
// upper windows y 70–180, lower windows y 300–410. Red body, cream bands,
// a painted ad panel between the decks, fleet number, B.E.S.T. lettering.
// Route boards: big route number, destination in Marathi over English.
import { rng } from './rng.js';
import { ENAMEL as E } from './palettes.js';
import { letter, weather } from './paint.js';
import { drawWallAd, PRODUCTS } from './wallad.js';

// Marathi spellings of common BEST destinations (from memory; verify).
export const DESTS = {
  COLABA: 'कुलाबा', DADAR: 'दादर', WORLI: 'वरळी', MUSEUM: 'म्युझियम', BACKBAY: 'बॅकबे', 'CST': 'व्ही.टी.', 'V.T.': 'व्ही.टी.',
  SION: 'शीव', MAHIM: 'माहीम', BANDRA: 'वांद्रे', 'GRANT ROAD': 'ग्रँट रोड', 'MAHALAXMI': 'महालक्ष्मी', 'BYCULLA': 'भायखळा', 'GIRGAON': 'गिरगाव',
};
const DEVA_DIGITS = '०१२३४५६७८९';
export const devaNum = (s) => String(s).replace(/[0-9]/g, (d) => DEVA_DIGITS[d]);

/** Front/rear route board. opts: { route, dest, limited, marathiNumerals } */
export function drawRouteBoard(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 7), route = String(opts.route ?? '123'), dest = (opts.dest || 'COLABA').toUpperCase();
  g.save();
  g.fillStyle = '#101010'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#3a3a3a'; g.lineWidth = h * 0.04; g.strokeRect(x + h * 0.03, y + h * 0.03, w - h * 0.06, h - h * 0.06);
  const nw = Math.min(w * 0.3, h * 1.6);
  letter(g, opts.marathiNumerals ? devaNum(route) : route, { x: x + nw / 2 + h * 0.08, y: y + h * 0.52, size: h * 0.85, maxW: nw * 0.92, font: opts.marathiNumerals ? 'Yatra One' : 'Teko', fill: E.white, depth: 0 }, r);
  g.fillStyle = '#555'; g.fillRect(x + nw + h * 0.1, y + h * 0.12, h * 0.03, h * 0.76);
  const tx = x + nw + (w - nw) / 2 + h * 0.05, tw = (w - nw) * 0.88;
  letter(g, DESTS[dest] || dest, { x: tx, y: y + h * 0.33, size: h * 0.4, maxW: tw, font: 'Khand', fill: '#FFE48A', depth: 0 }, r);
  letter(g, dest + (opts.limited ? '  LTD.' : ''), { x: tx, y: y + h * 0.74, size: h * 0.34, maxW: tw, font: 'Teko', fill: E.white, depth: 0, tracking: 0.08 }, r);
  g.restore();
}

/** Bus side panel. opts: { route, dest, seed, fleet, ad (true/false), wear } */
export function drawBusSide(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 3), sx = w / 1024, sy = h / 512, X = (v) => x + v * sx, Y = (v) => y + v * sy;
  g.save();
  g.fillStyle = E.postRed; g.fillRect(x, y, w, h);
  // panel seams and rivet lines: the body is riveted aluminium panels
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5 * sx;
  for (let px = 0; px < 1024; px += 128) { g.beginPath(); g.moveTo(X(px), Y(240)); g.lineTo(X(px), Y(300)); g.stroke(); g.beginPath(); g.moveTo(X(px), Y(410)); g.lineTo(X(px), Y(490)); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let px = 4; px < 1024; px += 9) { g.fillRect(X(px), Y(243), 1.2 * sx, 1.2 * sy); g.fillRect(X(px), Y(486), 1.2 * sx, 1.2 * sy); }
  // window rows
  for (const y0 of [70, 300]) {
    g.fillStyle = '#1a2026'; g.fillRect(X(30), Y(y0), 964 * sx, 110 * sy);
    const sky = g.createLinearGradient(0, Y(y0), 0, Y(y0 + 110)); sky.addColorStop(0, 'rgba(210,200,180,0.3)'); sky.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sky; g.fillRect(X(30), Y(y0), 964 * sx, 110 * sy);
    for (let px = 50; px < 990; px += 26 + r() * 40) { g.fillStyle = r.pick(['#2b1a12', '#1d120c', '#3a2416']); g.beginPath(); g.arc(X(px), Y(y0 + 72), 11 * sx, 0, 7); g.fill(); g.fillStyle = r.pick([E.white, E.skyBlue, E.ivory, E.raniPink, E.kesari]); g.fillRect(X(px - 13), Y(y0 + 84), 26 * sx, 26 * sy); }
    g.fillStyle = E.postRed; for (let px = 30; px < 1000; px += 107) g.fillRect(X(px), Y(y0), 10 * sx, 110 * sy);
    // half-dropped sliding windows
    for (let px = 40; px < 990; px += 107) if (r.chance(0.5)) { g.fillStyle = 'rgba(180,190,190,0.25)'; g.fillRect(X(px), Y(y0), 97 * sx, 40 * sy); }
  }
  // cream bands
  g.fillStyle = '#EADFC4'; g.fillRect(x, Y(186), w, 14 * sy); g.fillRect(x, Y(440), w, 12 * sy);
  // painted advert between the decks (or the undertaking's name)
  if (opts.ad ?? r.chance(0.7)) drawWallAd(g, X(40), Y(200), 600 * sx, 98 * sy, { seed: r.int(1, 1e6), wear: 0.25, product: r.pick(PRODUCTS) });
  else letter(g, "B.E.S.T. UNDERTAKING", { x: X(330), y: Y(250), size: 46 * sy, font: 'Teko', fill: '#EADFC4', depth: 0, tracking: 0.12 }, r);
  // fleet number and the B.E.S.T. name in Marathi and English, small, above the rear wheel
  const fleet = opts.fleet ?? r.int(1000, 3999);
  letter(g, `बेस्ट  ${fleet}`, { x: X(720), y: Y(232), size: 30 * sy, maxW: 200 * sx, font: 'Khand', fill: '#EADFC4', depth: 0 }, r);
  letter(g, `B.E.S.T.  ${fleet}`, { x: X(720), y: Y(270), size: 26 * sy, maxW: 200 * sx, font: 'Teko', fill: '#EADFC4', depth: 0 }, r);
  // side route board above the lower windows near the door
  drawRouteBoard(g, X(840), Y(258) - 40 * sy, 150 * sx, 34 * sy, { route: opts.route, dest: opts.dest, seed: r.int(1, 999) });
  // door at the back, mudguard line, wheel-arch grime
  g.fillStyle = '#1a2026'; g.fillRect(X(860), Y(300), 120 * sx, 190 * sy);
  g.fillStyle = '#222'; g.fillRect(x, Y(490), w, 22 * sy);
  const grime = g.createLinearGradient(0, Y(380), 0, Y(512)); grime.addColorStop(0, 'rgba(70,45,25,0)'); grime.addColorStop(1, 'rgba(70,45,25,0.55)');
  g.fillStyle = grime; g.fillRect(x, Y(380), w, 132 * sy);
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.2, 0.5));
  g.restore();
  return { fleet };
}
