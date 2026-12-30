// Landmark detail, round two: VT, Crawford Market, Marine Drive.
// Key traits from period knowledge (verify against photos):
// - VT (1888, Victorian Italian-Gothic): central dome with ribbed sides and a
//   statue on top, rose windows, polychrome stone banding (buff, grey, red),
//   carved panels, gargoyles, iron-and-glass station sheds behind, a big
//   forecourt with taxis and BEST buses.
// - Crawford Market (1869): Norman-Gothic halls, a clock tower, carved stone
//   friezes over the gates, fruit and bird sellers inside.
// - Marine Drive: Art Deco row (see landmarks.drawDecoFacade), a low sea wall
//   with a promenade, concrete tetrapods on the seaward side, lamp posts at
//   even spacing that read as a curve of lights at night.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, weather } from './paint.js';

/** VT feature bay: rose window over a pointed arch, polychrome bands, carved roundels. */
export function drawVTBay(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), buff = '#CDA86F', grey = '#8E8A82', red = '#9A4A35';
  g.save(); g.fillStyle = buff; g.fillRect(x, y, w, h);
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 4 === 0 ? red : i % 4 === 2 ? grey : mix(buff, '#FFFFFF', r() * 0.1); g.fillRect(x, y + i * h / 24, w, h / 24 - 1); }
  // rose window
  const cx = x + w / 2, cy = y + h * 0.28, R = w * 0.26;
  g.fillStyle = mix(buff, '#FFFFFF', 0.25); g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 7); g.fill();
  g.fillStyle = '#2b3440'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = r.pick(['#3f6f8f', '#8f2f2f', '#c9a23a', '#2f6f4f']); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 0.9, a, a + Math.PI / 12); g.closePath(); g.fill(); }
  g.strokeStyle = buff; g.lineWidth = R * 0.06; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
  g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.stroke();
  // pointed arch with voussoirs
  const aw = w * 0.6, ax = cx - aw / 2, ay = y + h * 0.5, ah = h * 0.48;
  g.fillStyle = '#1f1c1a'; g.beginPath(); g.moveTo(ax, y + h); g.lineTo(ax, ay + ah * 0.35); g.quadraticCurveTo(ax, ay, cx, ay - ah * 0.08); g.quadraticCurveTo(ax + aw, ay, ax + aw, ay + ah * 0.35); g.lineTo(ax + aw, y + h); g.closePath(); g.fill();
  for (let k = 0; k < 13; k++) { const t = k / 12, a = Math.PI + t * Math.PI; g.fillStyle = k % 2 ? red : mix(buff, '#FFFFFF', 0.3); g.save(); g.translate(cx + Math.cos(a) * aw * 0.52, ay + ah * 0.3 + Math.sin(a) * ah * 0.42); g.rotate(a + Math.PI / 2); g.fillRect(-aw * 0.03, -aw * 0.04, aw * 0.06, aw * 0.08); g.restore(); }
  // carved roundels either side (stylised heads/emblems as discs)
  for (const sx of [x + w * 0.1, x + w * 0.9]) { g.fillStyle = mix(buff, '#FFFFFF', 0.35); g.beginPath(); g.arc(sx, y + h * 0.55, w * 0.07, 0, 7); g.fill(); g.fillStyle = grey; g.beginPath(); g.arc(sx, y + h * 0.55, w * 0.045, 0, 7); g.fill(); }
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  for (let i = 0; i < w / 5; i++) { const sx = x + r() * w; const gr = g.createLinearGradient(0, y, 0, y + h * 0.5); gr.addColorStop(0, 'rgba(30,30,28,0.35)'); gr.addColorStop(1, 'rgba(30,30,28,0)'); g.fillStyle = gr; g.fillRect(sx, y, 2 + r() * 4, h * 0.5); }
  g.restore();
}

/** VT dome side: ribbed, with small dormers; an unrolled texture for a dome mesh. */
export function drawDomeSkin(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2), base = opts.color || '#8C8A7E';
  g.save(); g.fillStyle = base; g.fillRect(x, y, w, h);
  const ribs = opts.ribs ?? 8;
  for (let i = 0; i < ribs; i++) { const rx = x + i * w / ribs; g.fillStyle = mix(base, '#FFFFFF', 0.25); g.fillRect(rx, y, w / ribs * 0.12, h); g.fillStyle = mix(base, '#000000', 0.2); g.fillRect(rx + w / ribs * 0.12, y, w / ribs * 0.05, h); }
  for (let i = 0; i < ribs; i++) { const dx = x + (i + 0.5) * w / ribs; g.fillStyle = '#2b3440'; g.fillRect(dx - w / ribs * 0.12, y + h * 0.62, w / ribs * 0.24, h * 0.18); g.fillStyle = mix(base, '#FFFFFF', 0.3); g.beginPath(); g.moveTo(dx - w / ribs * 0.16, y + h * 0.62); g.lineTo(dx, y + h * 0.54); g.lineTo(dx + w / ribs * 0.16, y + h * 0.62); g.fill(); }
  g.fillStyle = 'rgba(60,70,50,0.35)'; g.fillRect(x, y + h * 0.85, w, h * 0.15); // weathering at the drum
  g.restore();
}

/** Crawford Market frieze: carved stone relief panel (figures and produce as low-relief shapes). */
export function drawFrieze(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 3), stone = '#C9B28A';
  g.save(); g.fillStyle = stone; g.fillRect(x, y, w, h);
  const relief = (fn) => { g.save(); g.translate(1.5, 1.5); g.fillStyle = 'rgba(60,45,25,0.45)'; fn(); g.restore(); g.fillStyle = mix(stone, '#FFFFFF', 0.2); fn(); };
  const n = Math.floor(w / (h * 0.5));
  for (let i = 0; i < n; i++) {
    const cx = x + (i + 0.5) * w / n, base = y + h * 0.9, s = h * 0.32;
    if (i % 3 === 1) relief(() => { for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (k % 3 - 1) * s * 0.35, base - s * 0.3 - Math.floor(k / 3) * s * 0.3, s * 0.18, 0, 7); g.fill(); } }); // basket of fruit
    else relief(() => { g.beginPath(); g.ellipse(cx, base - s * 1.4, s * 0.18, s * 0.22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - s * 0.35, base); g.lineTo(cx - s * 0.22, base - s * 1.15); g.lineTo(cx + s * 0.22, base - s * 1.15); g.lineTo(cx + s * 0.35, base); g.closePath(); g.fill(); g.fillRect(cx + s * 0.2, base - s * 1.0, s * 0.35, s * 0.08); }); // figure carrying a load
  }
  g.strokeStyle = mix(stone, '#000000', 0.25); g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  weather(g, x, y, w, h, r, opts.wear ?? 0.55);
  g.restore();
}

/** Marine Drive sea wall + promenade edge, seaward side with tetrapods (side elevation texture). */
export function drawSeaWall(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 4), night = opts.night ?? 0;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = night ? '#1a1a22' : '#6f6a60'; g.fillRect(x, y + h * 0.35, w, h * 0.5);
  g.fillStyle = '#B8B2A4'; g.fillRect(x, y, w, h * 0.35); // parapet
  g.fillStyle = '#9C9688'; g.fillRect(x, y + h * 0.3, w, h * 0.05);
  for (let i = 0; i < w / 70; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + i * 70, y, 2, h * 0.35); }
  // tetrapods heap
  for (let i = 0; i < w / 26; i++) { const tx = x + r() * w, ty = y + h * (0.45 + r() * 0.45), s = h * (0.08 + r() * 0.07); g.fillStyle = mix('#8E8A80', r() < 0.5 ? '#000000' : '#FFFFFF', r() * 0.2); for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + r(); g.save(); g.translate(tx, ty); g.rotate(a); g.fillRect(0, -s * 0.15, s, s * 0.3); g.restore(); } }
  // sea at the bottom
  const sea = g.createLinearGradient(0, y + h * 0.8, 0, y + h); sea.addColorStop(0, night ? '#14202c' : '#5E7F86'); sea.addColorStop(1, night ? '#0b1118' : '#3E5A62'); g.fillStyle = sea; g.fillRect(x, y + h * 0.82, w, h * 0.18);
  if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(40,45,80,0.6)'; g.fillRect(x, y, w, h * 0.82); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < w / 40; i++) { g.fillStyle = 'rgba(255,170,80,0.35)'; g.fillRect(x + i * 40 + r() * 10, y + h * (0.84 + r() * 0.14), 12 + r() * 20, 1.5); } }
  g.restore();
}

// Queen's Necklace lamp rhythm on Marine Drive: even spacing along the curve; at night a sodium dot every lamp.
export const QUEENS_NECKLACE = { lampSpacingM: 25, lampHeightM: 9, color: '#FFA040', glowRadiusM: 7, bothSides: false, seaSideOnly: true };
