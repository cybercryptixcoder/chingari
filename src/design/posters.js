// Pasted paper posters: cheap one- or two-colour letterpress/litho bills
// slapped on walls in layers (film bills, circus, "Stick No Bills" warnings
// painted underneath, torn edges, glue stains).
import { rng } from './rng.js';
import { ENAMEL as E } from './palettes.js';
import { letter } from './paint.js';
import { FILMS } from './hoarding.js';

export function drawPosterLayer(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (opts.stickNoBills !== false) letter(g, 'STICK NO BILLS', { x: x + w / 2, y: y + h * 0.5, size: h * 0.12, maxW: w * 0.9, font: 'Teko', fill: 'rgba(30,20,10,0.55)', depth: 0 }, r);
  const n = opts.count ?? r.int(4, 9);
  for (let i = 0; i < n; i++) {
    const pw = w * r.range(0.18, 0.3), ph = pw * r.range(1.3, 1.5), px = x + r() * (w - pw * 0.6) - pw * 0.2, py = y + r() * (h - ph * 0.5) - ph * 0.2;
    const paper = r.pick(['#F2E6C8', '#F7D4D4', '#D9EAF5', '#F9EEA0', '#DDEFD0']);
    const ink = r.pick([E.signalRed, E.ultramarine, E.lampBlack, E.bottle, E.raniPink]);
    g.save(); g.translate(px + pw / 2, py + ph / 2); g.rotate((r() - 0.5) * 0.08);
    // torn outline
    g.beginPath(); const pts = 40;
    for (let k = 0; k <= pts; k++) { const t = k / pts; let X, Y; if (t < 0.25) { X = -pw / 2 + pw * t * 4; Y = -ph / 2; } else if (t < 0.5) { X = pw / 2; Y = -ph / 2 + ph * (t - 0.25) * 4; } else if (t < 0.75) { X = pw / 2 - pw * (t - 0.5) * 4; Y = ph / 2; } else { X = -pw / 2; Y = ph / 2 - ph * (t - 0.75) * 4; } g.lineTo(X + (r() - 0.5) * pw * 0.03, Y + (r() - 0.5) * pw * 0.03); }
    g.closePath(); g.fillStyle = paper; g.fill();
    g.save(); g.clip();
    const f = r.pick(FILMS);
    g.fillStyle = ink; g.fillRect(-pw / 2, -ph / 2, pw, ph * 0.12);
    letter(g, r.pick(['FILM', 'NOW SHOWING', 'GRAND OPENING', 'MAHA SALE', 'QAWWALI NIGHT', 'CIRCUS']), { x: 0, y: -ph / 2 + ph * 0.06, size: ph * 0.08, maxW: pw * 0.9, font: 'Teko', fill: paper, depth: 0 }, r);
    letter(g, f.deva, { x: 0, y: -ph * 0.18, size: ph * 0.13, maxW: pw * 0.9, font: 'Kumar One', fill: ink, depth: 0 }, r);
    letter(g, f.en.toUpperCase(), { x: 0, y: ph * 0.02, size: ph * 0.1, maxW: pw * 0.92, font: 'Alfa Slab One', fill: ink, depth: 0 }, r);
    // half-tone-ish block "photo"
    g.fillStyle = ink; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(0, ph * 0.28, pw * 0.22, ph * 0.15, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    // fade and glue stain
    g.fillStyle = `rgba(232,220,196,${r.range(0.1, 0.5)})`; g.fillRect(-pw / 2, -ph / 2, pw, ph);
    if (r.chance(0.5)) { g.fillStyle = 'rgba(120,90,40,0.18)'; g.beginPath(); g.ellipse((r() - 0.5) * pw * 0.5, (r() - 0.5) * ph * 0.5, pw * 0.25, ph * 0.12, r(), 0, 7); g.fill(); }
    g.restore();
    // a torn corner flapping
    if (r.chance(0.4)) { g.fillStyle = '#cfc5b0'; g.beginPath(); g.moveTo(pw / 2, -ph / 2); g.lineTo(pw / 2 - pw * 0.25, -ph / 2); g.lineTo(pw / 2, -ph / 2 + pw * 0.25); g.fill(); }
    g.restore();
  }
  g.restore();
}
