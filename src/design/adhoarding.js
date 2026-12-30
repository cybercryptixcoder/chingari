// Product hoardings (non-film): painted rooftop and wall ads of the 80s,
// with a painted model in the poster painters' manner (faces.js) holding
// the product, a slogan in Hindi/Marathi and English. Invented brands only.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, makeCanvas, weather } from './paint.js';
import { face, brush } from './faces.js';

export const AD_BRANDS = [
  { en: 'KAMAL', sub: 'Hair Oil', line: 'Lambe Ghane Kaale Baal', deva: 'कमल केश तेल', model: 'heroine', pack: 'bottle', ground: [E.leaf, E.bottle] },
  { en: 'TOOFAN', sub: 'Torch Cells', line: 'Andhere Ka Dushman!', deva: 'तूफ़ान सेल', model: 'hero', pack: 'cell', ground: [E.chromeYellow, E.signalRed] },
  { en: 'MOGRA', sub: 'Beauty Soap', line: 'Mogre Jaisi Khushboo', deva: 'मोगरा साबुन', model: 'heroine', pack: 'bar', ground: [E.raniPink, E.violet] },
  { en: 'SHAKTI', sub: 'Cycle Tyres', line: 'Bombay Ki Sadkon Ke Liye', deva: 'शक्ति टायर', model: 'hero', pack: 'tyre', ground: [E.skyBlue, E.ultramarine] },
  { en: 'CHANDAN', sub: 'Tooth Powder', line: 'Muskaan Ka Raaz', deva: 'चंदन दंत मंजन', model: 'heroine', pack: 'tin', ground: [E.marigold, E.kesari] },
  { en: 'NAVRANG', sub: 'Suitings', line: 'The Complete Man', deva: 'नवरंग सूटिंग्स', model: 'hero', pack: 'cloth', ground: [E.prussian, '#0b1230'] },
];

export function drawAdHoarding(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), b = opts.brand || r.pick(AD_BRANDS);
  g.save();
  const B = makeCanvas(w, h), c = B.getContext('2d');
  const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, mix(b.ground[0], '#fff', 0.2)); gr.addColorStop(1, b.ground[1]);
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  brush(c, w, h, r, h * 0.6);
  g.drawImage(B, x, y);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  face(g, x + w * 0.24, y + h * 0.42, h * 0.62, b.model, r, { rim: r.pick(['blue', 'violet']), look: 0.3 });
  g.restore();
  // the product pack, big, bottom right
  pack(g, b.pack, x + w * 0.82, y + h * 0.62, h * 0.32, b, r);
  letter(g, b.en, { x: x + w * 0.62, y: y + h * 0.2, size: h * 0.24, maxW: w * 0.5, font: r.pick(['Alfa Slab One', 'Bungee', 'Shrikhand']), fill: [E.white, E.chromeYellow, E.marigold], shade: '#16120F', depth: 0.12, key: E.signalRed, keyW: 0.05, shine: true }, r);
  letter(g, b.deva, { x: x + w * 0.62, y: y + h * 0.42, size: h * 0.12, maxW: w * 0.45, font: 'Yatra One', fill: E.white, depth: 0.06, shade: '#16120F' }, r);
  letter(g, b.line, { x: x + w * 0.58, y: y + h * 0.58, size: h * 0.08, maxW: w * 0.38, font: 'Kalam', fill: E.lemon, depth: 0.05, shade: '#16120F' }, r);
  g.fillStyle = E.signalRed; g.fillRect(x, y + h * 0.88, w, h * 0.12);
  letter(g, `${b.en} ${b.sub.toUpperCase()} · AT ALL LEADING STORES`, { x: x + w / 2, y: y + h * 0.94, size: h * 0.07, maxW: w * 0.9, font: 'Teko', fill: E.white, depth: 0, tracking: 0.08 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.1, 0.5));
  g.restore();
  return { brand: b };
}
function pack(g, kind, cx, cy, s, b, r) {
  g.save(); g.translate(cx, cy); g.fillStyle = b.ground[1]; g.strokeStyle = '#16120F'; g.lineWidth = s * 0.03;
  const label = () => { g.fillStyle = E.white; g.fillRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.22); letter(g, b.en, { x: 0, y: s * 0.01, size: s * 0.14, maxW: s * 0.55, font: 'Alfa Slab One', fill: b.ground[1], depth: 0 }, r); };
  if (kind === 'bottle') { g.beginPath(); g.roundRect ? g.roundRect(-s * 0.3, -s * 0.5, s * 0.6, s, s * 0.1) : g.rect(-s * 0.3, -s * 0.5, s * 0.6, s); g.fill(); g.stroke(); g.fillStyle = E.gold; g.fillRect(-s * 0.1, -s * 0.7, s * 0.2, s * 0.2); label(); }
  else if (kind === 'cell') { g.fillRect(-s * 0.2, -s * 0.5, s * 0.4, s); g.strokeRect(-s * 0.2, -s * 0.5, s * 0.4, s); g.fillStyle = '#ccc'; g.fillRect(-s * 0.06, -s * 0.58, s * 0.12, s * 0.08); g.save(); g.rotate(-Math.PI / 2); label(); g.restore(); }
  else if (kind === 'bar') { g.beginPath(); g.ellipse(0, 0, s * 0.45, s * 0.28, -0.2, 0, 7); g.fill(); g.stroke(); label(); }
  else if (kind === 'tyre') { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(0, 0, s * 0.5, 0, 7); g.fill(); g.fillStyle = b.ground[0]; g.beginPath(); g.arc(0, 0, s * 0.3, 0, 7); g.fill(); }
  else if (kind === 'tin') { g.fillRect(-s * 0.3, -s * 0.35, s * 0.6, s * 0.7); g.strokeRect(-s * 0.3, -s * 0.35, s * 0.6, s * 0.7); label(); }
  else { g.fillRect(-s * 0.45, -s * 0.3, s * 0.9, s * 0.6); g.strokeStyle = E.gold; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * s * 0.1, -s * 0.3); g.lineTo(i * s * 0.1, s * 0.3); g.stroke(); } }
  g.restore();
}
