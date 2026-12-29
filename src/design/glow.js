// Late-80s lit signs, the first step away from paint: backlit perspex
// boxes (white or coloured acrylic, letters in translucent paint/vinyl,
// tube-light stripes showing through) and neon tube lettering on a dark
// backing. Lamington Road electronics, chemists, cinemas, hotels.
// drawGlowSign(g, x, y, w, h, { seed, kind: 'perspex'|'neon', night 0..1, shop })
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, makeCanvas, fontFor } from './paint.js';
import { SHOPS } from './shops.js';

const NEON = ['#FF3B6B', '#39E6FF', '#FFD84A', '#7CFF6B', '#FF8A2B', '#C77DFF'];

export function drawGlowSign(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 31), night = opts.night ?? 0;
  const shop = opts.shop || r.pick(SHOPS.filter((s) => s.d.includes('lamington') || s.d.includes('fort')));
  const kind = opts.kind || (r.chance(0.6) ? 'perspex' : 'neon');
  g.save();
  if (kind === 'perspex') perspex(g, x, y, w, h, shop, r, night); else neon(g, x, y, w, h, shop, r, night);
  g.restore();
  return { shop, kind };
}

function perspex(g, x, y, w, h, shop, r, night) {
  const panel = r.pick(['#FFFFFF', '#FFF6D8', '#FFE14A', '#E8F4FF']);
  const ink = r.pick([E.signalRed, E.ultramarine, E.bottle, E.raniPink]);
  // aluminium box frame
  g.fillStyle = E.aluminium; g.fillRect(x, y, w, h);
  g.fillStyle = mix(E.aluminium, '#000', 0.25); g.fillRect(x, y + h * 0.92, w, h * 0.08);
  const ix = x + h * 0.06, iy = y + h * 0.06, iw = w - h * 0.12, ih = h * 0.82;
  // the acrylic face, lit from behind: tube stripes and hot centre at night
  g.fillStyle = night > 0 ? panel : mix(panel, '#cfc8b8', 0.3); g.fillRect(ix, iy, iw, ih);
  if (night > 0) {
    const C = makeCanvas(iw, ih), c = C.getContext('2d');
    for (let k = 0; k < 3; k++) { const ty = ih * (0.22 + k * 0.28); const gr = c.createLinearGradient(0, ty - ih * 0.18, 0, ty + ih * 0.18); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.5 * night})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, ty - ih * 0.18, iw, ih * 0.36); }
    g.drawImage(C, ix, iy);
  }
  const big = r.chance(0.5) ? shop.en.toUpperCase() : shop.deva;
  const script = big === shop.deva ? 'deva' : 'en';
  letter(g, big, { x: x + w / 2, y: iy + ih * 0.42, size: ih * 0.52, maxW: iw * 0.9, font: script === 'en' ? r.pick(['Bungee', 'Teko', 'Alfa Slab One']) : fontFor('deva', r), fill: ink, depth: 0 }, r);
  letter(g, shop.line.toUpperCase(), { x: x + w / 2, y: iy + ih * 0.82, size: ih * 0.18, maxW: iw * 0.8, font: 'Teko', fill: mix(ink, '#000', 0.2), depth: 0, tracking: 0.08 }, r);
  // dead flies and dust collect along the bottom inside edge
  g.fillStyle = `rgba(60,50,40,${0.25})`; g.fillRect(ix, iy + ih * 0.93, iw, ih * 0.07);
  if (night > 0) { g.save(); g.shadowColor = panel; g.shadowBlur = h * 0.5 * night; g.strokeStyle = `rgba(255,255,255,${0.5 * night})`; g.lineWidth = 2; g.strokeRect(ix, iy, iw, ih); g.restore(); }
}

function neon(g, x, y, w, h, shop, r, night) {
  const tube = r.pick(NEON), tube2 = r.pick(NEON.filter((c) => c !== tube));
  // dark painted backing board with mounting clips
  g.fillStyle = r.pick(['#16120F', '#1b1f3a', '#2a0f1a']); g.fillRect(x, y, w, h);
  const name = shop.en.toUpperCase().replace(/ & CO\.| CO\./, '');
  const size = h * 0.5, font = r.pick(['Teko', 'Teko', 'Kalam']), wt = font === 'Teko' ? '300 ' : '';
  const stroke = (txt, cx, cy, sz, col, glow) => {
    g.save(); g.font = `${wt}${sz}px "${font}"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = sz; const mw = w * 0.88; const tw = g.measureText(txt).width; if (tw > mw) { s = sz * mw / tw; g.font = `${wt}${s}px "${font}"`; }
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (glow) for (const [blur, a] of [[s * 0.9, 0.6], [s * 0.35, 0.9]]) { g.shadowColor = col; g.shadowBlur = blur * night; g.fillStyle = col; g.globalAlpha = a; g.fillText(txt, cx, cy); }
    g.shadowBlur = 0; g.globalAlpha = 1;
    // the glass tube itself: pale when off, near-white core when lit
    g.fillStyle = glow ? mix(col, '#ffffff', 0.55) : mix(col, '#9a9a9a', 0.5); g.fillText(txt, cx, cy);
    g.restore();
  };
  stroke(name, x + w / 2, y + h * 0.4, size, tube, night > 0.05);
  stroke(shop.line.split(' · ')[0].toUpperCase(), x + w / 2, y + h * 0.78, h * 0.27, tube2, night > 0.05);
  // tube clips and the transformer box
  g.fillStyle = '#777'; for (let i = 0; i < 8; i++) g.fillRect(x + w * (0.1 + i * 0.11), y + h * 0.62, 3, 5);
  g.fillStyle = '#3a3a3a'; g.fillRect(x + w - h * 0.25, y + h * 0.05, h * 0.18, h * 0.12);
  // outline tube around the board
  g.save(); g.strokeStyle = night > 0.05 ? mix(tube2, '#fff', 0.5) : mix(tube2, '#999', 0.55); g.lineWidth = h * 0.025;
  if (night > 0.05) { g.shadowColor = tube2; g.shadowBlur = h * 0.2 * night; }
  g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h - h * 0.12); g.restore();
}
