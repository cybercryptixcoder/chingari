// Single-screen cinema facade, Art Deco: a vertical name fin lit with neon
// tubes, a marquee canopy with chasing bulbs, the film hoarding across the
// front, a painted fare board by the ticket window.
// night 0..1 switches the neon and bulbs on; t (seconds) animates the chase.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, weather } from './paint.js';
import { drawHoarding } from './hoarding.js';

const NAMES = [['MOTI MAHAL', 'मोती महल'], ['SAPNA', 'सपना'], ['GULMOHAR', 'गुलमोहर'], ['KOHINOOR', 'कोहिनूर'], ['RAJHANS', 'राजहंस'], ['CHANDNI', 'चांदनी']];
const NEON = ['#FF3B6B', '#39E6FF', '#FFD84A', '#7CFF6B', '#FF8A2B'];

export function drawCinemaFacade(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 11), night = opts.night ?? 0, t = opts.t ?? 0;
  const [en, deva] = opts.name || r.pick(NAMES);
  const wall = r.pick(['#E9DCC0', '#D8C9A8', '#CFE0DA', '#EAD3C3']);
  g.save();
  // stepped deco silhouette
  g.fillStyle = wall; g.fillRect(x, y + h * 0.12, w, h * 0.88);
  g.fillRect(x + w * 0.38, y, w * 0.24, h * 0.2);
  g.fillStyle = mix(wall, '#000', 0.12); for (let i = 0; i < 3; i++) g.fillRect(x + w * (0.4 + i * 0.07), y + h * 0.02, w * 0.03, h * 0.18); // deco ribs
  // horizontal speed lines (deco "eyebrows")
  g.fillStyle = mix(wall, '#000', 0.15); for (let i = 0; i < 3; i++) g.fillRect(x, y + h * (0.16 + i * 0.015), w, h * 0.006);
  // hoarding across the front
  drawHoarding(g, x + w * 0.06, y + h * 0.22, w * 0.88, h * 0.4, { seed: r.int(1, 1e6), cutout: false, wear: 0.2 });
  // vertical name fin
  const fx = x + w * 0.5, fw = w * 0.11, fy = y + h * 0.02, fh = h * 0.2;
  g.fillStyle = E.signalRed; g.fillRect(fx - fw / 2, fy, fw, fh);
  const letters = [...en.replace(' ', '')].slice(0, 8), lh = fh / letters.length;
  const neon = r.pick(NEON);
  letters.forEach((c, i) => {
    const cy = fy + lh * (i + 0.5);
    if (night > 0.05) { g.save(); g.shadowColor = neon; g.shadowBlur = lh * 0.9 * night; g.fillStyle = mix(neon, '#ffffff', 0.4 * night); g.font = `${lh * 0.85}px "Alfa Slab One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, fx, cy); g.restore(); }
    else letter(g, c, { x: fx, y: cy, size: lh * 0.85, font: 'Alfa Slab One', fill: E.white, depth: 0.05, shade: '#16120F' }, r);
  });
  // canopy with bulb border and changeable letter board
  const cy0 = y + h * 0.64, ch = h * 0.1;
  g.fillStyle = '#16120F'; g.fillRect(x + w * 0.03, cy0, w * 0.94, ch);
  g.fillStyle = E.ivory; g.fillRect(x + w * 0.08, cy0 + ch * 0.18, w * 0.84, ch * 0.64);
  letter(g, `${en} · ${deva} · DAILY 4 SHOWS · ADVANCE BOOKING OPEN`, { x: x + w / 2, y: cy0 + ch * 0.5, size: ch * 0.42, maxW: w * 0.8, font: 'Teko', fill: '#16120F', depth: 0, tracking: 0.06 }, r);
  const nb = Math.floor(w / 18);
  for (let i = 0; i < nb; i++) {
    const on = night > 0.05 && (Math.floor(t * 8) + i) % 3 !== 0;
    for (const by of [cy0 + ch * 0.07, cy0 + ch * 0.93]) {
      const bx = x + w * 0.04 + i * (w * 0.92 / nb);
      g.fillStyle = on ? '#FFF2B0' : '#8b7f62'; if (on) { g.save(); g.shadowColor = '#FFD36A'; g.shadowBlur = 10 * night; }
      g.beginPath(); g.arc(bx, by, ch * 0.05, 0, 7); g.fill(); if (on) g.restore();
    }
  }
  // entrance: collapsible gates, ticket window with fare board
  g.fillStyle = '#231a14'; g.fillRect(x + w * 0.3, y + h * 0.76, w * 0.4, h * 0.24);
  g.strokeStyle = '#6d6a64'; g.lineWidth = 2; for (let i = 0; i < 20; i++) { const gx = x + w * 0.3 + i * w * 0.02; g.beginPath(); g.moveTo(gx, y + h * 0.76); g.lineTo(gx + w * 0.01, y + h * 0.88); g.lineTo(gx, y + h); g.stroke(); }
  const tb = [x + w * 0.05, y + h * 0.77, w * 0.2, h * 0.16];
  g.fillStyle = E.bottle; g.fillRect(...tb);
  letter(g, 'RATES', { x: tb[0] + tb[2] / 2, y: tb[1] + tb[3] * 0.15, size: tb[3] * 0.16, font: 'Teko', fill: E.chromeYellow, depth: 0 }, r);
  [['BALCONY', '4.50'], ['UPPER STALL', '3.30'], ['STALL', '2.20']].forEach(([k, v], i) => {
    g.fillStyle = E.ivory; g.font = `${tb[3] * 0.13}px Teko`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(k, tb[0] + tb[2] * 0.08, tb[1] + tb[3] * (0.38 + i * 0.2)); g.textAlign = 'right'; g.fillText('Rs. ' + v, tb[0] + tb[2] * 0.92, tb[1] + tb[3] * (0.38 + i * 0.2));
  });
  g.fillStyle = '#16120F'; g.fillRect(x + w * 0.76, y + h * 0.8, w * 0.16, h * 0.1); g.fillStyle = 'rgba(255,240,200,0.6)'; g.fillRect(x + w * 0.79, y + h * 0.83, w * 0.1, h * 0.05); // ticket window
  weather(g, x, y + h * 0.12, w, h * 0.88, r, opts.wear ?? 0.4);
  // night: darken the wall, keep emissive bits bright by redrawing glow above
  if (night > 0) {
    // everything but the floodlit hoarding and the lit canopy board goes dark
    const hb = [x + w * 0.06, y + h * 0.22, w * 0.88, h * 0.4], cb = [x + w * 0.08, cy0 + ch * 0.18, w * 0.84, ch * 0.64];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.rect(...hb); g.rect(...cb); g.clip('evenodd');
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = night; g.fillStyle = '#23264a'; g.fillRect(x, y, w, h); g.restore();
    // floodlights from below the hoarding: bright at the bottom, falling off upward
    const fall = g.createLinearGradient(0, hb[1] + hb[3], 0, hb[1]); fall.addColorStop(0, '#ffffff'); fall.addColorStop(1, mix('#ffffff', '#5a6090', night * 0.7));
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = fall; g.fillRect(...hb); g.restore();
    for (let k = 0; k < 4; k++) { const lx = hb[0] + hb[2] * (0.12 + k * 0.25); const pool = g.createRadialGradient(lx, hb[1] + hb[3], 0, lx, hb[1] + hb[3], hb[3] * 0.7); pool.addColorStop(0, `rgba(255,250,225,${0.22 * night})`); pool.addColorStop(1, 'rgba(255,250,225,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = pool; g.fillRect(...hb); g.restore(); g.fillStyle = '#111'; g.fillRect(lx - 8, hb[1] + hb[3] + 2, 16, 8); }
    letters.forEach((c, i) => { const cy = fy + lh * (i + 0.5); for (const blur of [lh * 1.6, lh * 0.6, lh * 0.2]) { g.save(); g.shadowColor = neon; g.shadowBlur = blur * night; g.fillStyle = mix(neon, '#ffffff', 0.5); g.font = `${lh * 0.85}px "Alfa Slab One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, fx, cy); g.restore(); } });
    for (let i = 0; i < nb; i++) { if ((Math.floor(t * 8) + i) % 3 === 0) continue; for (const by of [cy0 + ch * 0.07, cy0 + ch * 0.93]) { const bx = x + w * 0.04 + i * (w * 0.92 / nb); g.save(); g.shadowColor = '#FFD36A'; g.shadowBlur = 12; g.fillStyle = '#FFF2B0'; g.beginPath(); g.arc(bx, by, ch * 0.05, 0, 7); g.fill(); g.restore(); } }
  }
  g.restore();
}
