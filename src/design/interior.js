// Shop interiors seen through open fronts: the Irani café (back-wall
// mirrors with gilt frames, bentwood chairs, marble-topped tables, glass
// bakery jars on the counter, the rules board, a ceiling fan) and a
// generic provision store (shelves of tins and sacks). Painted as a single
// backdrop texture to sit behind the shopfront opening.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { drawRulesBoard } from './cafe.js';

export function drawCafeInterior(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), wall = r.pick(['#E7DDC4', '#D9E3D6', '#E8D6C4']);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = wall; g.fillRect(x, y, w, h);
  // dado tiles (black and white) on the lower wall
  for (let i = 0; i < w / 18; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#1c1c1c' : '#efece4'; g.fillRect(x + i * 18, y + h * 0.62 + j * 18, 18, 18); }
  // mirrors in gilt frames, reflecting a warm blur of the room
  const n = Math.max(2, Math.round(w / (h * 0.55)));
  for (let i = 0; i < n; i++) {
    const mx = x + w * (i + 0.15) / n, mw = w / n * 0.7, my = y + h * 0.12, mh = h * 0.42;
    g.fillStyle = E.gold; g.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
    const mg = g.createLinearGradient(mx, my, mx + mw, my + mh); mg.addColorStop(0, '#9fb3b6'); mg.addColorStop(0.5, '#c9c2a6'); mg.addColorStop(1, '#6d746e'); g.fillStyle = mg; g.fillRect(mx, my, mw, mh);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,240,210,${0.15 + r() * 0.2})`; g.fillRect(mx + r() * mw, my + r() * mh, mw * 0.05, mh * 0.3); }
  }
  // rules board between two mirrors
  drawRulesBoard(g, x + w * 0.44, y + h * 0.08, w * 0.12, h * 0.4, { seed: r.int(1, 999), count: 6, wear: 0.4 });
  // counter with glass jars of bakes
  g.fillStyle = '#4a2e1c'; g.fillRect(x, y + h * 0.7, w * 0.35, h * 0.3);
  for (let i = 0; i < 6; i++) { const jx = x + w * (0.02 + i * 0.055), jy = y + h * 0.6; g.fillStyle = 'rgba(220,235,240,0.55)'; g.fillRect(jx, jy, w * 0.045, h * 0.1); g.fillStyle = r.pick(['#C99A5B', '#E2C28A', '#A86B3C', '#F0D9A8']); g.fillRect(jx + 2, jy + h * 0.04, w * 0.045 - 4, h * 0.06); g.fillStyle = '#B9BDBF'; g.fillRect(jx - 1, jy - 4, w * 0.045 + 2, 5); }
  // marble-topped tables and bentwood chairs (silhouettes)
  for (let i = 0; i < 3; i++) {
    const tx = x + w * (0.45 + i * 0.18), ty = y + h * 0.78;
    g.fillStyle = '#efefe9'; g.beginPath(); g.ellipse(tx, ty, w * 0.06, h * 0.02, 0, 0, 7); g.fill();
    g.fillStyle = '#1b1b1b'; g.fillRect(tx - 2, ty, 4, h * 0.2);
    for (const s of [-1, 1]) { const cx = tx + s * w * 0.075; g.strokeStyle = '#141414'; g.lineWidth = 3; g.beginPath(); g.arc(cx, ty - h * 0.06, w * 0.02, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(cx - w * 0.02, ty - h * 0.06); g.lineTo(cx - w * 0.02, y + h); g.moveTo(cx + w * 0.02, ty - h * 0.06); g.lineTo(cx + w * 0.02, y + h); g.moveTo(cx - w * 0.025, ty + h * 0.03); g.lineTo(cx + w * 0.025, ty + h * 0.03); g.stroke(); }
  }
  // ceiling fan blur and a hanging lamp
  g.fillStyle = 'rgba(60,50,40,0.35)'; g.beginPath(); g.ellipse(x + w * 0.7, y + h * 0.05, w * 0.1, h * 0.015, 0, 0, 7); g.fill();
  const lamp = g.createRadialGradient(x + w * 0.3, y + h * 0.1, 0, x + w * 0.3, y + h * 0.1, h * 0.4); lamp.addColorStop(0, 'rgba(255,230,170,0.35)'); lamp.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = lamp; g.fillRect(x, y, w, h);
  g.restore();
}

export function drawProvisionInterior(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#3b2a1e'; g.fillRect(x, y, w, h);
  for (let s = 0; s < 4; s++) {
    const sy = y + h * (0.08 + s * 0.15); g.fillStyle = '#6b4a30'; g.fillRect(x, sy + h * 0.11, w, h * 0.02);
    let px = x + 4; while (px < x + w - 10) { const pw = 8 + r() * 14, ph = h * (0.05 + r() * 0.06); g.fillStyle = r.pick([E.signalRed, E.chromeYellow, E.ultramarine, E.parrot, E.ivory, E.kesari, E.raniPink, '#B9BDBF']); g.fillRect(px, sy + h * 0.11 - ph, pw, ph); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(px + 1, sy + h * 0.11 - ph + 2, 2, ph - 4); px += pw + 2; }
  }
  // gunny sacks of grain on the floor, open tops
  for (let i = 0; i < 6; i++) { const sx = x + w * (0.05 + i * 0.16), sy = y + h * 0.75; g.fillStyle = '#B49A6A'; g.fillRect(sx, sy, w * 0.12, h * 0.25); g.fillStyle = r.pick(['#E8D9A8', '#C98B3A', '#F2EFE6', '#8C5A2B', '#D9B23A']); g.beginPath(); g.ellipse(sx + w * 0.06, sy + 4, w * 0.06, h * 0.03, 0, 0, 7); g.fill(); }
  // the shopkeeper's gaadi: white cloth seat with a bolster, cash box
  g.fillStyle = '#EDE6D6'; g.fillRect(x + w * 0.6, y + h * 0.62, w * 0.35, h * 0.1); g.fillStyle = '#C9962B'; g.fillRect(x + w * 0.85, y + h * 0.56, w * 0.08, h * 0.06);
  const tube = g.createLinearGradient(0, y, 0, y + h * 0.4); tube.addColorStop(0, 'rgba(232,255,244,0.35)'); tube.addColorStop(1, 'rgba(232,255,244,0)'); g.fillStyle = tube; g.fillRect(x, y, w, h * 0.4);
  g.restore();
}
