// Kaali-peeli details: the rear windscreen covered in painted words and
// stickers (the drivers' own graffiti), and the small painted text on the
// black doors. Text only, no deity images.
import { rng } from './rng.js';
import { ENAMEL as E } from './palettes.js';
import { letter } from './paint.js';

const REAR = [['जय महाराष्ट्र', 'Yatra One'], ['माँ', 'Modak'], ['HORN OK PLEASE', 'Teko'], ['ॐ', 'Rozha One'], ['786', 'Teko'], ['NO SMOKING', 'Teko'], ['जय भवानी', 'Yatra One'], ['हम दो हमारे दो', 'Khand'], ['TATA', 'Teko'], ['BOMBAY', 'Rye']];

/** Rear windscreen overlay (transparent background; draw over the glass texture). */
export function drawTaxiRearGlass(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 21);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // painted arc across the top: the driver's slogan
  const top = r.pick(REAR);
  letter(g, top[0], { x: x + w / 2, y: y + h * 0.3, size: h * 0.22, maxW: w * 0.8, font: top[1], fill: r.pick([E.white, E.chromeYellow, E.raniPink]), depth: 0.06, shade: '#000' }, r);
  // a few round and oblong stickers
  // stickers along the bottom of the glass, in slots so they never pile up
  const n = r.int(2, 4);
  for (let i = 0; i < n; i++) {
    const s = r.pick(REAR), slot = w * 0.8 / n, sx = x + w * 0.1 + slot * (i + 0.5), sy = y + h * (0.68 + (r() - 0.5) * 0.1), sw = Math.min(slot * 0.42, h * 0.32);
    g.fillStyle = r.pick([E.chromeYellow, E.signalRed, E.white, E.parrot, E.kesari]);
    if (r.chance(0.5)) { g.beginPath(); g.arc(sx, sy, sw * 0.6, 0, 7); g.fill(); } else g.fillRect(sx - sw, sy - sw * 0.35, sw * 2, sw * 0.7);
    letter(g, s[0], { x: sx, y: sy, size: sw * 0.4, maxW: sw * 1.7, font: s[1], fill: '#16120F', depth: 0 }, r);
  }
  // a fringe of tassels along the top edge, hung inside
  for (let i = 0; i < 18; i++) { g.fillStyle = r.pick([E.signalRed, E.chromeYellow, E.parrot, E.raniPink]); g.fillRect(x + i * w / 18, y, w / 40, h * 0.06 + r() * h * 0.04); }
  g.restore();
}

/** Door text for a black taxi door: a small white permit line. */
export function drawTaxiDoor(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 4);
  letter(g, `PERMIT No. ${r.int(10000, 99999)}`, { x: x + w / 2, y: y + h * 0.5, size: h * 0.12, maxW: w * 0.7, font: 'Teko', fill: '#EDE6D6', depth: 0 }, r);
}
