// Cinema hoardings for invented films, in the 1970s-80s Bombay manner:
// close-up painted faces with coloured shadow, a sunburst or flame ground,
// a montage of smaller figures, the title in three scripts (English,
// Devanagari, Urdu) with extruded gradient letters, credits and the cinema
// strip. Heads may break the top edge like a cut-out hoarding.
import { rng } from './rng.js';
import { ENAMEL as E, TITLE_FILLS, mix } from './palettes.js';
import { letter, makeCanvas, weather } from './paint.js';
import { face, brush } from './faces.js';
import { star } from './icons.js';

export const FILMS = [
  { en: 'Lohe Ka Dil', deva: 'लोहे का दिल', ur: 'لوہے کا دل', tag: 'A Saga of Steel and Sacrifice!' },
  { en: 'Samundar Ki Kasam', deva: 'समुंदर की कसम', ur: 'سمندر کی قسم', tag: 'Love as Deep as the Sea!' },
  { en: 'Raat Ka Raja', deva: 'रात का राजा', ur: 'رات کا راجہ', tag: 'When Night Falls, He Rules!' },
  { en: 'Bijli Gire', deva: 'बिजली गिरे', ur: 'بجلی گرے', tag: 'A Thunderbolt of Entertainment!' },
  { en: 'Sheesh Mahal Ka Chor', deva: 'शीशमहल का चोर', ur: 'شیش محل کا چور', tag: 'Thrills! Songs! Action!' },
  { en: 'Pyaar Ki Patang', deva: 'प्यार की पतंग', ur: 'پیار کی پتنگ', tag: 'A Musical Love Story' },
  { en: 'Chingari Express', deva: 'चिंगारी एक्सप्रेस', ur: 'چنگاری ایکسپریس', tag: 'One Spark Sets the City Ablaze!' },
];
const STARS = ['Vikrant', 'Sunanda', 'Jaidev', 'Madhavi', 'Bhairav Singh', 'Kamini', 'Raju Pehelwan', 'Shalini'];
const CINEMAS = ['Moti Mahal Talkies', 'Sapna Cinema', 'Shalimar Talkies', 'Rajhans Theatre', 'Silver Screen', 'Kohinoor Picture Palace', 'Gulmohar Talkies'];

export function drawHoarding(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1);
  const film = opts.film || r.pick(FILMS);
  const fill = r.pick(TITLE_FILLS);
  const cut = opts.cutout ?? r.chance(0.5); // heads break the top edge
  const top = cut ? y + h * 0.14 : y; // painted board starts here
  const bh = y + h - top;
  const hue = r.pick([[E.raniPink, E.violet, '#1a0b2e'], [E.marigold, E.signalRed, '#3a0a0a'], [E.peacock, E.prussian, '#081428'], [E.chromeYellow, E.kesari, E.maroon], [E.leaf, E.bottle, '#06200f']]);
  g.save();
  // ground: radial burst
  const B = makeCanvas(w, bh), b = B.getContext('2d');
  const gr = b.createRadialGradient(w * 0.35, bh * 0.45, 0, w * 0.35, bh * 0.45, w * 0.8);
  gr.addColorStop(0, mix(hue[0], '#fff', 0.35)); gr.addColorStop(0.35, hue[0]); gr.addColorStop(0.7, hue[1]); gr.addColorStop(1, hue[2]);
  b.fillStyle = gr; b.fillRect(0, 0, w, bh);
  b.save(); b.globalAlpha = 0.16; b.fillStyle = '#fff4c8';
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, cx = w * 0.35, cy = bh * 0.45; b.beginPath(); b.moveTo(cx, cy); b.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); b.lineTo(cx + Math.cos(a + 0.11) * w, cy + Math.sin(a + 0.11) * w); b.fill(); }
  b.restore();
  // flames or a city skyline silhouette along the bottom
  if (r.chance(0.5)) {
    b.fillStyle = 'rgba(20,5,0,0.55)'; b.beginPath(); b.moveTo(0, bh);
    for (let xx = 0; xx <= w; xx += w / 40) b.lineTo(xx, bh * (0.72 + r() * 0.12) - (r() < 0.2 ? bh * 0.12 : 0));
    b.lineTo(w, bh); b.fill();
  } else {
    for (let i = 0; i < 3; i++) { b.fillStyle = [E.signalRed, E.marigold, E.lemon][i]; b.globalAlpha = 0.7; b.beginPath(); b.moveTo(0, bh);
      for (let xx = 0; xx <= w; xx += w / 30) b.quadraticCurveTo(xx + w / 60, bh * (0.62 + i * 0.08 + r() * 0.1), xx + w / 30, bh * (0.8 + i * 0.05)); b.lineTo(w, bh); b.fill(); }
    b.globalAlpha = 1;
  }
  brush(b, w, bh, r, bh * 0.5);
  g.drawImage(B, x, top);

  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // montage: small action figures and a second couple at the back
  const minis = r.int(2, 4);
  for (let i = 0; i < minis; i++) face(g, x + w * (0.5 + i * 0.14 + r() * 0.04), top + bh * (0.22 + r() * 0.12), bh * 0.13, r.pick(['heroine', 'comic', 'elder', 'hero']), r, { flip: r.chance(0.5) });
  // villain looming, cool-lit
  face(g, x + w * (0.84 + r() * 0.05), top + bh * 0.36, bh * 0.3, 'villain', r, { rim: 'green', flip: true, look: -0.3 });
  // heroine
  face(g, x + w * 0.6, top + bh * 0.3, bh * 0.34, 'heroine', r, { rim: r.pick(['violet', 'blue']), flip: r.chance(0.5) });
  // hero, biggest, breaking the top edge if cut-out
  const hs = cut ? h * 0.5 : bh * 0.46;
  face(g, x + w * 0.24, cut ? y + hs * 0.62 : top + bh * 0.36, hs, 'hero', r, { rim: r.pick(['blue', 'red']), look: 0.35 });

  g.restore();
  // title block
  const ty = top + bh * 0.74;
  letter(g, film.en.toUpperCase(), { x: x + w * 0.55, y: ty, size: bh * 0.2, maxW: w * 0.62, font: r.pick(['Alfa Slab One', 'Ranchers', 'Shrikhand', 'Sancreek']), fill, shade: '#16120F', depth: 0.16, key: fill[0] === E.white ? E.signalRed : E.white, keyW: 0.06, shine: true, wobble: 0.3 }, r);
  letter(g, film.deva, { x: x + w * 0.42, y: ty - bh * 0.18, size: bh * 0.13, maxW: w * 0.3, font: 'Kumar One', fill: E.chromeYellow, shade: E.signalRed, depth: 0.12, key: '#16120F', keyW: 0.08 }, r);
  letter(g, film.ur, { x: x + w * 0.74, y: ty - bh * 0.2, size: bh * 0.11, maxW: w * 0.22, font: 'Noto Nastaliq Urdu', fill: E.white, shade: '#16120F', depth: 0.08, key: E.signalRed, keyW: 0.06 }, r);
  // tagline + stars, credit strip, cinema strip
  letter(g, film.tag, { x: x + w * 0.55, y: ty + bh * 0.11, size: bh * 0.05, maxW: w * 0.5, font: 'Kalam', fill: E.lemon, depth: 0.06, shade: '#16120F' }, r);
  const st = [r.pick(STARS), r.pick(STARS), r.pick(STARS)];
  g.save(); g.fillStyle = 'rgba(10,5,0,0.6)'; g.fillRect(x, top, w, bh * 0.075); g.restore();
  letter(g, st.join('  ★  ').toUpperCase(), { x: x + w / 2, y: top + bh * 0.04, size: bh * 0.05, maxW: w * 0.8, font: 'Teko', fill: E.white, depth: 0, tracking: 0.08 }, r);
  // cinema strip: a separate painted plank at the foot
  const sh = h * 0.08;
  g.fillStyle = E.lampBlack; g.fillRect(x, y + h - sh, w, sh);
  letter(g, `NOW SHOWING · ${r.pick(CINEMAS).toUpperCase()} · DAILY 4 SHOWS 12 · 3 · 6 · 9`, { x: x + w / 2, y: y + h - sh / 2, size: sh * 0.62, maxW: w * 0.86, font: 'Teko', fill: E.chromeYellow, depth: 0, tracking: 0.05 }, r);
  for (const sx of [x + sh * 0.5, x + w - sh * 0.5]) { g.fillStyle = E.signalRed; star(g, sx, y + h - sh / 2, sh * 0.32); }
  weather(g, x, top, w, bh, r, opts.wear ?? r.range(0.05, 0.5));
  g.restore();
  return { film, cutout: cut, boardTop: top - y };
}
