// Painted wall advertisements on the blind side walls of buildings, for
// invented period products ("chhap" brand marks, hair oil, tooth powder,
// torch batteries, tea). Often painted over an older ad, which ghosts
// through as the new coat fades: pass ghost: true.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, weather } from './paint.js';
import { star } from './icons.js';

export const PRODUCTS = [
  { en: 'HATHI CHHAP', deva: 'हाथी छाप', sub: 'Washing Soap', line: 'Whiter than White!', mark: 'elephant', pack: 'bar' },
  { en: 'KAMAL', deva: 'कमल केश तेल', sub: 'Hair Oil', line: 'Cool Head · Strong Roots', mark: 'lotus', pack: 'bottle' },
  { en: 'TOOFAN', deva: 'तूफ़ान टॉर्च', sub: 'Torch & Batteries', line: 'Light that Lasts!', mark: 'bolt', pack: 'torch' },
  { en: 'LAAL GULAB', deva: 'लाल गुलाब चाय', sub: 'Strong Tea', line: 'Har Ghoont Mein Taazgi', mark: 'rose', pack: 'tin' },
  { en: 'CHANDAN', deva: 'चंदन दंत मंजन', sub: 'Tooth Powder', line: 'For Pearly Teeth', mark: 'star', pack: 'tin' },
  { en: 'SHER CHHAP', deva: 'शेर छाप', sub: 'Mosquito Coil', line: 'Raat Bhar Aaram', mark: 'sun', pack: 'bar' },
];

export function drawWallAd(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), p = opts.product || r.pick(PRODUCTS);
  const [ground, hi, ink] = r.pick([[E.signalRed, E.chromeYellow, E.white], [E.ultramarine, E.chromeYellow, E.white], [E.chromeYellow, E.signalRed, '#16120F'], [E.bottle, E.lemon, E.white], [E.lampBlack, E.marigold, E.white]]);
  g.save();
  if (opts.ghost) { // the older ad underneath, mostly gone
    g.globalAlpha = 0.35; g.fillStyle = r.pick([E.skyBlue, E.ivory, E.leaf]); g.fillRect(x, y, w, h);
    letter(g, r.pick(PRODUCTS).en, { x: x + w * 0.5, y: y + h * 0.06, size: h * 0.12, maxW: w * 0.9, font: 'Rye', fill: E.prussian, depth: 0 }, r);
    g.globalAlpha = 1;
  }
  const m = opts.ghost ? h * 0.11 : h * 0.05;
  g.fillStyle = ground; g.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
  g.strokeStyle = hi; g.lineWidth = h * 0.02; g.strokeRect(x + m * 1.6, y + m * 1.6, w - 3.2 * m, h - 3.2 * m);
  // brand mark in a roundel on the left
  const cx = x + h * 0.38, cy = y + h * 0.5, cr = h * 0.3;
  g.fillStyle = hi; g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill();
  g.fillStyle = ground; mark(g, p.mark, cx, cy, cr * 0.8, r);
  const tx = x + h * 0.72 + (w - h * 0.85) / 2, tw = w - h * 0.95;
  letter(g, p.en, { x: tx, y: y + h * 0.3, size: h * 0.26, maxW: tw * 0.95, font: r.pick(['Alfa Slab One', 'Bungee', 'Ranchers', 'Abril Fatface']), fill: hi, bevel: r.chance(0.5), shade: '#16120F', depth: 0.1, key: ink, keyW: 0.04, shine: true }, r);
  letter(g, p.deva, { x: tx, y: y + h * 0.56, size: h * 0.16, maxW: tw * 0.85, font: r.pick(['Yatra One', 'Kumar One', 'Rozha One']), fill: ink, depth: 0.06, shade: '#16120F' }, r);
  g.fillStyle = hi; g.fillRect(tx - tw * 0.4, y + h * 0.7, tw * 0.8, h * 0.13);
  letter(g, `${p.sub.toUpperCase()}  ·  ${p.line}`, { x: tx, y: y + h * 0.765, size: h * 0.085, maxW: tw * 0.75, font: 'Teko', fill: ground, depth: 0 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.3, 0.9), { under: E.ivory });
  g.restore();
  return { product: p };
}
function mark(g, kind, cx, cy, s, r) {
  g.save(); g.translate(cx, cy);
  if (kind === 'elephant') { // side view facing right: body, head, curled trunk, ear, tusk, four legs
    g.beginPath(); g.ellipse(-s * 0.1, -s * 0.05, s * 0.5, s * 0.33, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(s * 0.38, -s * 0.22, s * 0.24, s * 0.22, 0, 0, 7); g.fill();
    g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.lineWidth = s * 0.13;
    g.beginPath(); g.moveTo(s * 0.55, -s * 0.15); g.quadraticCurveTo(s * 0.72, s * 0.25, s * 0.6, s * 0.48); g.quadraticCurveTo(s * 0.55, s * 0.56, s * 0.48, s * 0.48); g.stroke();
    for (const lx of [-0.48, -0.26, 0.04, 0.24]) { g.beginPath(); g.roundRect ? g.roundRect(lx * s, s * 0.1, s * 0.15, s * 0.45, s * 0.03) : g.rect(lx * s, s * 0.1, s * 0.15, s * 0.45); g.fill(); }
    g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(-s * 0.58, -s * 0.12); g.quadraticCurveTo(-s * 0.72, s * 0.0, -s * 0.66, s * 0.18); g.stroke();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(s * 0.28, -s * 0.2, s * 0.1, s * 0.15, 0.2, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#FFF4D6'; g.beginPath(); g.moveTo(s * 0.5, -s * 0.05); g.quadraticCurveTo(s * 0.68, s * 0.05, s * 0.74, -s * 0.03); g.lineTo(s * 0.52, -s * 0.12); g.fill();
    g.fillStyle = '#16120F'; g.beginPath(); g.arc(s * 0.44, -s * 0.28, s * 0.03, 0, 7); g.fill(); }
  else if (kind === 'lotus') { for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * 0.38); g.beginPath(); g.moveTo(0, s * 0.3); g.quadraticCurveTo(s * 0.25, -s * 0.2, 0, -s * 0.7); g.quadraticCurveTo(-s * 0.25, -s * 0.2, 0, s * 0.3); g.fill(); g.restore(); } }
  else if (kind === 'bolt') { g.beginPath(); g.moveTo(s * 0.15, -s * 0.7); g.lineTo(-s * 0.4, s * 0.1); g.lineTo(-s * 0.02, s * 0.1); g.lineTo(-s * 0.15, s * 0.7); g.lineTo(s * 0.4, -s * 0.12); g.lineTo(s * 0.02, -s * 0.12); g.closePath(); g.fill(); }
  else if (kind === 'rose') { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.26) * s * 0.25, Math.sin(i * 1.26) * s * 0.25, s * 0.3, 0, 7); g.fill(); } }
  else if (kind === 'sun') { g.beginPath(); g.arc(0, 0, s * 0.35, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-s * 0.04, -s * 0.72, s * 0.08, s * 0.25); g.restore(); } }
  else star(g, 0, 0, s * 0.7);
  g.restore();
}
