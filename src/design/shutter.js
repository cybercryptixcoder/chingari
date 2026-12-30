// Rolling shutters with the shop's name painted across the corrugations,
// the way shops kept advertising after closing time. Half-down shutters
// work too: pass open (0..1) and only the lowered part is drawn.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, makeCanvas, weather, fontFor } from './paint.js';
import { SHOPS } from './shops.js';

export function drawShutter(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), shop = opts.shop || r.pick(SHOPS);
  const ground = opts.ground || r.pick([E.skyBlue, E.aluminium, E.parrot, E.chromeYellow, E.signalRed, E.peacock, '#8d969b']);
  const ink = [E.signalRed, E.ultramarine, '#16120F', E.white].find((c) => c !== ground && Math.abs(lum(c) - lum(ground)) > 0.3) || '#16120F';
  const C = makeCanvas(w, h), s = C.getContext('2d');
  s.fillStyle = ground; s.fillRect(0, 0, w, h);
  const step = Math.max(6, h / 26);
  // lettering first, then the corrugation shading over it so the letters ride the ridges
  letter(s, shop.en.toUpperCase(), { x: w / 2, y: h * 0.34, size: h * 0.2, maxW: w * 0.88, font: fontFor('en', r), fill: ink, shade: mix(ink, '#000', 0.5), depth: 0.05, key: null }, r);
  letter(s, shop.deva, { x: w / 2, y: h * 0.6, size: h * 0.15, maxW: w * 0.8, font: fontFor('deva', r), fill: ink, depth: 0 }, r);
  if (r.chance(0.6)) letter(s, r.pick(['Closed on Thursday', 'Sunday Closed', 'Shop No. ' + r.int(3, 48), 'Ph. ' + r.int(20, 49) + ' ' + r.int(10, 99) + ' ' + r.int(10, 99)]), { x: w / 2, y: h * 0.8, size: h * 0.07, maxW: w * 0.6, font: 'Teko', fill: ink, depth: 0 }, r);
  for (let yy = 0; yy < h; yy += step) {
    const gr = s.createLinearGradient(0, yy, 0, yy + step);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)');
    s.fillStyle = gr; s.fillRect(0, yy, w, step);
  }
  // bottom rail, lock hasps, rust on the lower slats
  s.fillStyle = '#3a3530'; s.fillRect(0, h - step * 0.8, w, step * 0.8);
  for (const lx of [w * 0.2, w * 0.8]) { s.fillStyle = '#25211d'; s.fillRect(lx - step * 0.4, h - step * 1.8, step * 0.8, step); }
  const rust = s.createLinearGradient(0, h * 0.7, 0, h); rust.addColorStop(0, 'rgba(120,60,20,0)'); rust.addColorStop(1, 'rgba(120,60,20,0.45)');
  s.fillStyle = rust; s.fillRect(0, h * 0.7, w, h * 0.3);
  weather(s, 0, 0, w, h, r, opts.wear ?? r.range(0.3, 0.9));
  const open = opts.open ?? 0, vis = h * (1 - open);
  g.drawImage(C, 0, h - vis, w, vis, x, y, w, vis);
  return { shop };
}
function lum(hex) { let x = hex.slice(1); if (x.length === 3) x = x.replace(/./g, '$&$&'); const n = parseInt(x.slice(0, 6), 16); return ((n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; }
