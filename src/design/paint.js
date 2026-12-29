// Brush primitives shared by every Chingari generator: painted lettering
// (block shade, keyline, shine strokes, split-gradient fills), ornaments and
// wear. All functions draw into a CanvasRenderingContext2D.
import { sunFade, mix } from './palettes.js';

// Off-screen canvases. Browsers use OffscreenCanvas or <canvas>; Node previews
// call setCanvasFactory(createCanvas) from @napi-rs/canvas.
let factory = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
export function setCanvasFactory(f) { factory = f; }
export function makeCanvas(w, h) { return factory(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))); }

// Font stacks per script. The game loads these from Google Fonts; previews
// register the same TTFs. Each list goes boldest-display first.
export const FONTS = {
  deva: ['Yatra One', 'Rozha One', 'Modak', 'Khand', 'Eczar'],
  gu:   ['Mukta Vaani', 'Baloo 2', 'Kumar One'],
  ur:   ['Noto Nastaliq Urdu'],
  en:   ['Alfa Slab One', 'Rye', 'Sancreek', 'Abril Fatface', 'Bungee', 'Teko', 'Ranchers', 'Shrikhand'],
  hand: ['Kalam'],
};
export const fontFor = (script, r) => r.pick(FONTS[script] || FONTS.en);

/**
 * Paint a line of lettering the way a board painter does it.
 * opts: { x, y (centre), size, font, maxW, fill (colour or [top,mid,bottom]),
 *   shade, depth (0..0.2 of size, block shadow toward lower right),
 *   key (outline colour), keyW (0..0.2), shine (bool), wobble (0..1),
 *   tracking (extra letter spacing, fraction of size), weight }
 * Returns the width actually painted.
 */
export function letter(g, text, o, r) {
  const size0 = o.size;
  let size = size0;
  const font = (s) => `${o.weight || ''} ${s}px "${o.font}", sans-serif`.trim();
  const m = makeCanvas(8, 8).getContext('2d');
  m.font = font(size);
  const track = (o.tracking || 0) * size;
  const chars = [...text];
  // Complex scripts (Devanagari, Gujarati, Urdu) must be shaped and measured
  // as a whole string, so only Latin text is set letter by letter.
  const latin = /^[\x00-\x7F·]*$/.test(text);
  const measure = () => latin ? chars.reduce((s, c) => s + m.measureText(c).width, 0) + track * (chars.length - 1) : m.measureText(text).width;
  let w = measure();
  if (o.maxW && w > o.maxW) { size *= o.maxW / w; m.font = font(size); w = measure(); }
  const depth = (o.depth ?? 0.08) * size, keyW = (o.keyW ?? 0.07) * size;
  const pad = Math.ceil(depth + keyW + size * 0.6);
  const cw = w + pad * 2, ch = size * 1.9 + pad * 2;
  const L = makeCanvas(cw, ch), l = L.getContext('2d');
  l.font = font(size); l.textBaseline = 'middle'; l.textAlign = 'left';
  const cy = ch / 2;
  const wob = (o.wobble ?? 0.5);
  const glyphs = [];
  if (latin) {
    let cx = pad;
    for (const c of chars) {
      const gw = m.measureText(c).width;
      glyphs.push({ c, x: cx, y: cy + (r() - 0.5) * size * 0.035 * wob, a: (r() - 0.5) * 0.035 * wob, gw });
      cx += gw + track;
    }
  } else glyphs.push({ c: text, x: pad, y: cy, a: 0, gw: w });
  const each = (fn) => { for (const gl of glyphs) { l.save(); l.translate(gl.x + gl.gw / 2, gl.y); l.rotate(gl.a); l.translate(-gl.gw / 2, 0); fn(gl); l.restore(); } };
  // 1. block shade: stacked copies stepping down-right (painted, not blurred)
  if (o.shade && depth > 0) {
    l.fillStyle = o.shade; l.strokeStyle = o.shade; l.lineWidth = keyW * 2; l.lineJoin = 'round';
    const steps = Math.max(2, Math.ceil(depth));
    for (let i = steps; i >= 1; i--) { const d = depth * i / steps; each((gl) => { if (o.key) l.strokeText(gl.c, d * 1.0, d * 0.9); l.fillText(gl.c, d * 1.0, d * 0.9); }); }
  }
  // 2. keyline: a fat stroke in the outline colour
  if (o.key && keyW > 0) { l.strokeStyle = o.key; l.lineWidth = keyW * 2; l.lineJoin = 'round'; each((gl) => l.strokeText(gl.c, 0, 0)); }
  // 3. face: flat enamel or a split gradient
  const F = makeCanvas(cw, ch), f = F.getContext('2d');
  f.font = l.font; f.textBaseline = 'middle';
  if (Array.isArray(o.fill)) {
    const gr = f.createLinearGradient(0, cy - size * 0.45, 0, cy + size * 0.45);
    o.fill.forEach((c, i) => gr.addColorStop(i / (o.fill.length - 1), c));
    f.fillStyle = gr;
  } else f.fillStyle = o.fill;
  glyphs.forEach((gl, i) => {
    f.save(); f.translate(gl.x + gl.gw / 2, gl.y); f.rotate(gl.a); f.translate(-gl.gw / 2, 0);
    // satrangi: every letter its own enamel (the "seven-colour" style)
    if (o.satrangi) f.fillStyle = o.satrangi[i % o.satrangi.length];
    // bevel: "prismatic" letters, lit top-left facet and shaded bottom-right facet
    if (o.bevel) {
      const base = o.satrangi ? o.satrangi[i % o.satrangi.length] : (Array.isArray(o.fill) ? o.fill[1] : o.fill);
      const bg = f.createLinearGradient(0, -size * 0.45, gl.gw, size * 0.45);
      bg.addColorStop(0, mix(base, '#ffffff', 0.35)); bg.addColorStop(0.5, mix(base, '#ffffff', 0.35)); bg.addColorStop(0.5, mix(base, '#000000', 0.25)); bg.addColorStop(1, mix(base, '#000000', 0.25));
      f.fillStyle = bg;
    }
    f.fillText(gl.c, 0, 0); f.restore();
  });
  // 4. shine: short white highlight strokes on the upper-left of each stem,
  //    painted only where the letter face is (source-atop)
  if (o.shine) {
    f.globalCompositeOperation = 'source-atop';
    f.strokeStyle = 'rgba(255,255,255,0.85)'; f.lineCap = 'round'; f.lineWidth = Math.max(1, size * 0.035);
    const n = Math.ceil(cw / (size * 0.18));
    for (let i = 0; i < n; i++) {
      const x = pad + r() * w, y = cy - size * (0.15 + r() * 0.25);
      f.beginPath(); f.moveTo(x, y); f.lineTo(x + size * 0.05, y - size * (0.06 + r() * 0.08)); f.stroke();
    }
    // a soft band of light across the top third
    const band = f.createLinearGradient(0, cy - size * 0.5, 0, cy);
    band.addColorStop(0, 'rgba(255,255,255,0.28)'); band.addColorStop(1, 'rgba(255,255,255,0)');
    f.fillStyle = band; f.fillRect(0, 0, cw, cy);
    f.globalCompositeOperation = 'source-over';
  }
  l.drawImage(F, 0, 0);
  g.drawImage(L, o.x - w / 2 - pad, o.y - cy);
  return { w, size };
}

// Painted keyline border with optional corner ornaments.
export function border(g, x, y, w, h, o, r) {
  const t = o.width ?? Math.min(w, h) * 0.04, inset = o.inset ?? t * 1.4;
  g.save(); g.lineJoin = 'miter';
  g.strokeStyle = o.color; g.lineWidth = t;
  rough(g, x + inset, y + inset, w - inset * 2, h - inset * 2, r, t * 0.15);
  if (o.second) { g.strokeStyle = o.second; g.lineWidth = t * 0.4; rough(g, x + inset + t * 1.4, y + inset + t * 1.4, w - (inset + t * 1.4) * 2, h - (inset + t * 1.4) * 2, r, t * 0.1); }
  if (o.corners) {
    const s = t * 3.2; g.fillStyle = o.cornerColor || o.color;
    for (const [cx, cy, a] of [[x + inset, y + inset, 0], [x + w - inset, y + inset, Math.PI / 2], [x + w - inset, y + h - inset, Math.PI], [x + inset, y + h - inset, -Math.PI / 2]]) {
      g.save(); g.translate(cx, cy); g.rotate(a); corner(g, s, o.corners, r); g.restore();
    }
  }
  g.restore();
}
function rough(g, x, y, w, h, r, j) {
  g.beginPath(); const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  pts.forEach(([px, py], i) => { const X = px + (r() - 0.5) * j, Y = py + (r() - 0.5) * j; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
  g.closePath(); g.stroke();
}
// Corner pieces: 'fan' (quarter sunburst), 'leaf' (paisley-ish petal), 'step' (deco step), 'dot'.
export function corner(g, s, kind, r) {
  if (kind === 'fan') {
    for (let i = 0; i < 5; i++) { const a0 = i / 5 * Math.PI / 2, a1 = a0 + Math.PI / 2 / 5 * 0.6; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s, a0, a1); g.closePath(); g.fill(); }
  } else if (kind === 'leaf') {
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 1.1, s * 0.1, s * 0.9, s * 0.9); g.quadraticCurveTo(s * 0.1, s * 1.1, 0, 0); g.fill();
  } else if (kind === 'step') {
    g.fillRect(0, 0, s, s * 0.3); g.fillRect(0, 0, s * 0.3, s); g.fillRect(s * 0.4, s * 0.4, s * 0.3, s * 0.3);
  } else { g.beginPath(); g.arc(s * 0.5, s * 0.5, s * 0.28, 0, 7); g.fill(); }
}
// Diamond-and-rule divider, the painter's favourite way to split two lines.
export function divider(g, cx, cy, w, color, r) {
  g.save(); g.fillStyle = color; g.strokeStyle = color; g.lineWidth = Math.max(1.5, w * 0.012);
  g.beginPath(); g.moveTo(cx - w / 2, cy); g.lineTo(cx - w * 0.06, cy); g.moveTo(cx + w * 0.06, cy); g.lineTo(cx + w / 2, cy); g.stroke();
  const d = w * 0.03; g.beginPath(); g.moveTo(cx, cy - d); g.lineTo(cx + d, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d, cy); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * w * 0.045, cy, d * 0.35, 0, 7); g.fill(); }
  g.restore();
}
// Manicule (pointing hand), painted as simple shapes. dir 1 = right.
export function hand(g, x, y, s, color, dir = 1) {
  g.save(); g.translate(x, y); g.scale(dir, 1); g.fillStyle = color;
  g.beginPath(); g.roundRect ? g.roundRect(-s * 0.5, -s * 0.22, s * 0.55, s * 0.44, s * 0.12) : g.rect(-s * 0.5, -s * 0.22, s * 0.55, s * 0.44); g.fill();
  g.fillRect(0, -s * 0.2, s * 0.62, s * 0.13); // index finger
  g.beginPath(); g.arc(s * 0.62, -s * 0.135, s * 0.065, 0, 7); g.fill();
  g.fillRect(-s * 0.72, -s * 0.16, s * 0.24, s * 0.32); // cuff
  g.restore();
}

// --- Wear --------------------------------------------------------------
// amount 0 = freshly painted for Diwali, 1 = twenty monsoons later.
export function weather(g, x, y, w, h, r, amount = 0.5, o = {}) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  // sun bleach: a dusty veil, stronger at the top where the sun hits
  const v = g.createLinearGradient(0, y, 0, y + h);
  v.addColorStop(0, `rgba(232,220,196,${0.32 * amount})`); v.addColorStop(1, `rgba(232,220,196,${0.1 * amount})`);
  g.fillStyle = v; g.fillRect(x, y, w, h);
  // soot settling on the top edge from traffic and chulha smoke
  const s = g.createLinearGradient(0, y, 0, y + h * 0.35);
  s.addColorStop(0, `rgba(40,32,26,${0.35 * amount})`); s.addColorStop(1, 'rgba(40,32,26,0)');
  g.fillStyle = s; g.fillRect(x, y, w, h * 0.35);
  // monsoon run-off streaks: thin vertical drips from the top edge
  const streaks = Math.floor(w / 18 * amount);
  for (let i = 0; i < streaks; i++) {
    const sx = x + r() * w, len = h * (0.2 + r() * 0.8), sw = 1 + r() * 4;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, `rgba(55,45,35,${0.25 * amount})`); gr.addColorStop(1, 'rgba(55,45,35,0)');
    g.fillStyle = gr; g.fillRect(sx, y, sw, len);
  }
  // rust runs from the fixing bolts
  for (const bx of o.bolts || []) {
    const by = y + h * 0.5;
    const gr = g.createLinearGradient(0, by, 0, by + h * 0.6);
    gr.addColorStop(0, `rgba(122,56,22,${0.7 * amount})`); gr.addColorStop(1, 'rgba(122,56,22,0)');
    g.fillStyle = gr; g.fillRect(bx - 2, by, 4 + r() * 3, h * (0.3 + r() * 0.3));
  }
  // chips: paint flaked off, showing the previous board's colour or bare tin
  const chips = Math.floor(w * h / 2400 * amount * amount);
  for (let i = 0; i < chips; i++) {
    g.fillStyle = r() < 0.6 ? (o.under || '#9a9183') : '#6d5a48';
    const cx = x + r() * w, cy = y + r() * h, cr = 1 + r() * 5 * amount;
    g.beginPath();
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = cr * (0.5 + r() * 0.8); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.fill();
  }
  // fine grain
  for (let i = 0; i < w * h / 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 * r()})`; g.fillRect(x + r() * w, y + r() * h, 1, 1); }
  g.restore();
}
export { sunFade, mix };
