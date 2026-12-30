// Flora Fountain set (period name; officially Hutatma Chowk). The 1864
// fountain: a white-and-buff Portland-style stone sculpture on a stepped
// basin, with the figure of Flora on top, at the junction where five roads
// meet in the Fort; the Hutatma Smarak (martyrs' memorial, a statue of two
// figures holding a flame) stands nearby. Around it: pavement booksellers
// with books laid on sheets and stacked against the railings, BEST stop,
// taxi rank, office crowds. Geometry is the build stream's; this file gives
// the textures and palette.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter } from './paint.js';

export const FLORA = {
  stone: '#E4DCC8', stoneShade: '#BDB39C', moss: '#6E7A4A', basinWater: '#5E7F86', railing: '#2B2B2B', railingTips: E.gold,
  notes: 'Stepped octagonal basin, four lower spouts with figures, a tall decorated column, Flora with a wreath on top. Soot-grey streaks on the upper column, green moss where water runs. Night: two sodium lamps, the stone glows orange-buff.',
};

/** Pavement bookseller's spread: books laid flat on a sheet in rows, plus spine-out stacks. Top-down texture. */
const TITLES = ['GENERAL KNOWLEDGE', 'ENGLISH GRAMMAR', 'CHEMISTRY XII', 'WORLD ATLAS', 'GITA', 'DICTIONARY', 'ACCOUNTANCY', 'PHYSICS', 'GUIDE', 'STORIES', 'POEMS', 'MATHS', 'HISTORY', 'COOKERY', 'YOGA'];
export function drawBookSpread(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  g.save(); g.fillStyle = r.pick(['#2f4a7a', '#5a3a2a', '#3b3b3b', '#6b2a2a']); g.fillRect(x, y, w, h); // the sheet
  const cols = Math.floor(w / (h * 0.22)), rows = 4, bw = w / cols, bh = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const bx = x + i * bw + bw * 0.06, by = y + j * bh + bh * 0.06, ww = bw * 0.88, hh = bh * 0.88;
    const cover = r.pick([E.signalRed, E.ultramarine, E.bottle, E.chromeYellow, E.ivory, E.kesari, E.violet, '#16120F', E.skyBlue, E.maroon]);
    g.save(); g.translate(bx + ww / 2, by + hh / 2); g.rotate((r() - 0.5) * 0.08);
    g.fillStyle = cover; g.fillRect(-ww / 2, -hh / 2, ww, hh);
    g.fillStyle = mix(cover, '#fff', 0.5); g.fillRect(-ww / 2, -hh / 2 + hh * 0.15, ww, hh * 0.05);
    letter(g, r.pick(TITLES), { x: 0, y: -hh * 0.18, size: hh * 0.12, maxW: ww * 0.85, font: 'Teko', fill: cover === E.ivory || cover === E.chromeYellow ? '#16120F' : E.white, depth: 0 }, r);
    if (r.chance(0.3)) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(-ww / 2, -hh / 2, ww, hh); } // faded
    g.restore();
  }
  g.restore();
}

/** Spine-out stack against a railing: a vertical texture of many book spines. */
export function drawBookSpines(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2);
  g.save(); g.fillStyle = '#2a211b'; g.fillRect(x, y, w, h);
  let yy = y; while (yy < y + h) { const sh = 6 + r() * 14; let xx = x; g.fillStyle = r.pick([E.signalRed, E.ultramarine, E.bottle, E.chromeYellow, E.ivory, E.kesari, E.violet, E.maroon, '#16120F', E.skyBlue]); g.fillRect(xx, yy, w * (0.7 + r() * 0.3), sh - 1); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + w * 0.1, yy + sh * 0.4, w * (0.2 + r() * 0.3), 1); yy += sh; }
  g.restore();
}
