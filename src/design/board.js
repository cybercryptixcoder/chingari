// Hand-painted shop boards (fascia boards over shutters).
// drawBoard(g, x, y, w, h, { seed, district, wear, shop }) paints one board
// into any 2D canvas context and returns what it chose.
import { rng } from './rng.js';
import { pickScheme, ENAMEL as E, mix, DISTRICTS } from './palettes.js';
import { letter, border, divider, hand, weather, fontFor } from './paint.js';
import { SHOPS, PROPRIETORS } from './shops.js';
import { icon } from './icons.js';

const LAYOUTS = ['stack', 'emblem', 'panel', 'ribbon', 'arch'];

export function drawBoard(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  const district = opts.district || r.pick(Object.keys(DISTRICTS));
  const keys = DISTRICTS[district]?.shops || [district];
  const pool = SHOPS.filter((s) => s.d.some((k) => keys.includes(k)));
  const shop = opts.shop || r.pick(pool.length ? pool : SHOPS);
  const sc = opts.scheme || pickScheme(r, district);
  const layout = opts.layout || r.pick(LAYOUTS);
  const local = shop.ur && district === 'bhendi' ? ['ur', shop.ur] : shop.gu && district === 'kalbadevi' ? ['gu', shop.gu] : ['deva', shop.deva];
  const localFirst = local[0] !== 'deva' ? r.chance(0.5) : r.chance(0.6); // Maharashtra rule: Marathi on top, usually

  g.save();
  // ground, with the slight unevenness of a brushed coat
  g.fillStyle = sc.ground; g.fillRect(x, y, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.03)`; g.fillRect(x, y + r() * h, w, 1 + r() * 3); }

  const L = { x, y, w, h, r, sc, shop, local, localFirst };
  if (layout === 'emblem') emblem(g, L);
  else if (layout === 'panel') panel(g, L);
  else if (layout === 'ribbon') ribbon(g, L);
  else if (layout === 'arch') arch(g, L);
  else stack(g, L);

  border(g, x, y, w, h, { color: sc.key, second: r.chance(0.5) ? sc.accent : null, width: h * 0.035, corners: r.pick([null, 'fan', 'leaf', 'step', 'dot']) }, r);
  // painted fixing bolts at the ends
  const bolts = [x + h * 0.12, x + w - h * 0.12];
  for (const bx of bolts) { g.fillStyle = mix(sc.ground, '#000', 0.5); g.beginPath(); g.arc(bx, y + h * 0.5, h * 0.025, 0, 7); g.fill(); }
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.15, 0.9), { bolts, under: r.pick([E.skyBlue, E.ivory, E.bottle, '#8f8f8a']) });
  g.restore();
  return { shop, scheme: sc.name, layout, district };
}

function lines(L) {
  const { shop, local, localFirst } = L;
  const big = localFirst ? { s: local[0], t: local[1] } : { s: 'en', t: shop.en.toUpperCase() };
  const small = localFirst ? { s: 'en', t: shop.en.toUpperCase() } : { s: local[0], t: local[1] };
  return { big, small };
}

function stack(g, L) {
  const { x, y, w, h, r, sc, shop } = L, { big, small } = lines(L);
  letter(g, big.t, { x: x + w / 2, y: y + h * 0.37, size: h * 0.5, maxW: w * 0.9, font: fontFor(big.s, r), fill: sc.letter, shade: sc.shade, depth: 0.09, key: sc.key, keyW: 0.05, shine: r.chance(0.6) }, r);
  divider(g, x + w / 2, y + h * 0.65, w * 0.5, sc.accent, r);
  letter(g, small.t, { x: x + w / 2, y: y + h * 0.8, size: h * 0.24, maxW: w * 0.84, font: fontFor(small.s, r), fill: sc.accent, shade: null, key: null, depth: 0 }, r);
  footer(g, L);
}

function emblem(g, L) {
  const { x, y, w, h, r, sc, shop } = L, { big, small } = lines(L);
  const cr = h * 0.36, cx = x + h * 0.5;
  g.fillStyle = sc.accent; g.beginPath(); g.arc(cx, y + h / 2, cr, 0, 7); g.fill();
  g.strokeStyle = sc.key; g.lineWidth = h * 0.025; g.beginPath(); g.arc(cx, y + h / 2, cr * 0.86, 0, 7); g.stroke();
  icon(g, shop.icon, cx, y + h / 2, cr * 1.1, sc.ground, r);
  const tx = x + h + (w - h * 1.15) / 2;
  letter(g, big.t, { x: tx, y: y + h * 0.4, size: h * 0.4, maxW: w - h * 1.3, font: fontFor(big.s, r), fill: sc.letter, shade: sc.shade, depth: 0.08, key: sc.key, keyW: 0.05, shine: r.chance(0.5) }, r);
  letter(g, small.t + (r.chance(0.5) ? '' : '  ·  ' + shop.line), { x: tx, y: y + h * 0.77, size: h * 0.21, maxW: w - h * 1.35, font: fontFor(small.s, r), fill: sc.accent, depth: 0 }, r);
}

function panel(g, L) {
  const { x, y, w, h, r, sc, shop } = L, { big, small } = lines(L);
  const pw = w * 0.22, side = r.chance(0.5) ? 0 : 1, px = side ? x + w - pw : x;
  g.fillStyle = sc.shade; g.fillRect(px, y, pw, h);
  letter(g, shop.line.split(' · ')[0].toUpperCase(), { x: px + pw / 2, y: y + h * 0.3, size: h * 0.16, maxW: pw * 0.85, font: 'Teko', fill: sc.ground, depth: 0 }, r);
  icon(g, shop.icon, px + pw / 2, y + h * 0.65, h * 0.42, sc.letter, r);
  const tx = side ? x + (w - pw) / 2 : x + pw + (w - pw) / 2;
  letter(g, big.t, { x: tx, y: y + h * 0.38, size: h * 0.44, maxW: (w - pw) * 0.86, font: fontFor(big.s, r), fill: sc.letter, shade: sc.shade, depth: 0.1, key: sc.key, keyW: 0.05, shine: true }, r);
  letter(g, small.t, { x: tx, y: y + h * 0.79, size: h * 0.22, maxW: (w - pw) * 0.8, font: fontFor(small.s, r), fill: sc.accent, depth: 0 }, r);
}

function ribbon(g, L) {
  const { x, y, w, h, r, sc, shop } = L, { big, small } = lines(L);
  letter(g, big.t, { x: x + w / 2, y: y + h * 0.33, size: h * 0.4, maxW: w * 0.88, font: fontFor(big.s, r), fill: r.chance(0.4) ? [mix(sc.letter, '#fff', 0.45), sc.letter, mix(sc.letter, '#000', 0.25)] : sc.letter, shade: sc.shade, depth: 0.1, key: sc.key, keyW: 0.06, shine: true }, r);
  // a painted scroll ribbon carrying the services line
  const ry = y + h * 0.83, rh = h * 0.2, rw = w * 0.7, rx = x + (w - rw) / 2;
  g.fillStyle = mix(sc.accent, '#000', 0.3);
  for (const s of [-1, 1]) { const ex = s < 0 ? rx - rh * 0.6 : rx + rw + rh * 0.6; g.beginPath(); g.moveTo(s < 0 ? rx : rx + rw, ry - rh * 0.35); g.lineTo(ex, ry - rh * 0.35); g.lineTo(ex + s * -rh * 0.3, ry); g.lineTo(ex, ry + rh * 0.65); g.lineTo(s < 0 ? rx : rx + rw, ry + rh * 0.65); g.fill(); }
  g.fillStyle = sc.accent; g.fillRect(rx, ry - rh / 2, rw, rh);
  letter(g, shop.line.toUpperCase(), { x: x + w / 2, y: ry, size: rh * 0.62, maxW: rw * 0.92, font: 'Teko', fill: sc.ground, depth: 0, tracking: 0.04 }, r);
  letter(g, small.t, { x: x + w / 2, y: y + h * 0.62, size: h * 0.15, maxW: w * 0.6, font: fontFor(small.s, r), fill: sc.accent, depth: 0 }, r);
}

function arch(g, L) {
  const { x, y, w, h, r, sc, shop } = L, { big, small } = lines(L);
  // top line set on a gentle arc, the rest straight: a trademark of old firms
  const t = big.s === 'en' ? big.t : small.t;
  const size = h * 0.3, R = w * 3, cx = x + w / 2, cy = y + h * 0.3 + R;
  const chars = [...t];
  g.save(); g.font = `${size}px "Alfa Slab One"`;
  const tw = chars.reduce((s, c) => s + g.measureText(c).width, 0) * 1.05, maxA = (w * 0.86) / R;
  const sc2 = Math.min(1, maxA / (tw / R));
  let a = -tw * sc2 / R / 2;
  for (const c of chars) {
    const cw = g.measureText(c).width * 1.05 * sc2;
    g.save(); g.translate(cx + Math.sin(a + cw / R / 2) * R, cy - Math.cos(a + cw / R / 2) * R); g.rotate(a + cw / R / 2);
    letter(g, c, { x: 0, y: 0, size: size * sc2, font: 'Alfa Slab One', fill: sc.letter, shade: sc.shade, depth: 0.1, key: sc.key, keyW: 0.06, wobble: 0.2 }, r);
    g.restore(); a += cw / R;
  }
  g.restore();
  const other = big.s === 'en' ? small : big;
  letter(g, other.t, { x: x + w / 2, y: y + h * 0.62, size: h * 0.24, maxW: w * 0.7, font: fontFor(other.s, r), fill: sc.accent, depth: 0.05, shade: sc.shade }, r);
  footer(g, L, true);
}

function footer(g, L, alwaysLine) {
  const { x, y, w, h, r, sc, shop } = L;
  if (!alwaysLine && r.chance(0.5)) return;
  const fs = h * 0.09;
  g.save(); g.fillStyle = sc.accent; g.font = `${fs}px "Teko"`; g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillText(r.chance(0.5) ? `Prop. ${r.pick(PROPRIETORS)}` : `Estd. ${r.int(1932, 1979)}`, x + h * 0.2, y + h * 0.9);
  g.textAlign = 'right'; g.fillText(`Phone: ${r.int(20, 49)} ${r.int(10, 99)} ${r.int(10, 99)}`, x + w - h * 0.2, y + h * 0.9);
  g.restore();
  if (alwaysLine) letter(g, shop.line, { x: x + w / 2, y: y + h * 0.86, size: h * 0.11, maxW: w * 0.5, font: 'Teko', fill: sc.letter, depth: 0 }, r);
}
