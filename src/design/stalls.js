// Street-food and hawker stalls: small tin boards nailed to handcarts and
// the price boards chalked or painted beside them. Plus a clothing palette
// for crowds, so people match the street's colour logic.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, border, weather, fontFor } from './paint.js';

export const STALLS = [
  { en: 'BHEL PURI', deva: 'भेळपुरी', items: [['Bhel', 3], ['Sev Puri', 4], ['Pani Puri', 2]] },
  { en: 'VADA PAV', deva: 'वडापाव', items: [['Vada Pav', 1], ['Bhaji', 2], ['Chai', 1]] },
  { en: 'PAV BHAJI', deva: 'पावभाजी', items: [['Pav Bhaji', 5], ['Extra Pav', 1], ['Butter', 1]] },
  { en: 'GOLA', deva: 'बर्फ़ का गोला', items: [['Kala Khatta', 1], ['Rose', 1], ['Orange', 1]] },
  { en: 'NARIYAL PAANI', deva: 'नारळ पाणी', items: [['Tender Coconut', 3]] },
  { en: 'GANNA RAS', deva: 'उसाचा रस', items: [['Sugarcane Juice', 1]] },
  { en: 'PAAN', deva: 'पान', items: [['Meetha', 1], ['Saada', 1]] },
];

/** Small cart board (≈2:1). Prices in rupees of the period (from memory; indicative). */
export function drawCartBoard(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2), s = opts.stall || r.pick(STALLS);
  const [ground, ink, acc] = r.pick([[E.chromeYellow, E.signalRed, '#16120F'], [E.white, E.signalRed, E.ultramarine], [E.parrot, E.white, E.chromeYellow], [E.raniPink, E.white, E.chromeYellow], [E.skyBlue, E.signalRed, E.white]]);
  g.save(); g.fillStyle = ground; g.fillRect(x, y, w, h);
  letter(g, s.deva, { x: x + w / 2, y: y + h * 0.33, size: h * 0.3, maxW: w * 0.9, font: fontFor('deva', r), fill: ink, shade: acc, depth: 0.08 }, r);
  letter(g, s.en, { x: x + w / 2, y: y + h * 0.62, size: h * 0.2, maxW: w * 0.85, font: 'Alfa Slab One', fill: acc === E.white ? ink : acc, depth: 0 }, r);
  const it = s.items.map(([n, p]) => `${n} ${p}/-`).join('  ·  ');
  letter(g, it, { x: x + w / 2, y: y + h * 0.86, size: h * 0.11, maxW: w * 0.9, font: 'Teko', fill: ink, depth: 0 }, r);
  border(g, x, y, w, h, { color: acc, width: h * 0.04 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.4, 1));
  g.restore(); return { stall: s };
}

// Crowd clothing, 1980s Bombay (from memory, to verify against photos):
// men mostly white / cream / pale blue shirts, grey or brown trousers, some
// safari suits, bell-bottoms early in the decade; mill workers in white
// with Gandhi caps; women in nine-yard and six-yard saris in strong colours,
// salwar kameez for younger women; schoolchildren in white and navy.
export const CLOTHING = {
  shirt: ['#F4F0E6', '#EDE6D2', '#CFE0EA', '#E9DFC9', '#D9D2C2', '#B9D3E6', '#F1E3B0'],
  trouser: ['#5E5A54', '#6E5A44', '#3E4450', '#8C7B62', '#2E2B28', '#4B5563'],
  safari: ['#8C7B62', '#5E6B5A', '#7A6A52'],
  sari: [E.raniPink, E.kesari, E.parrot, E.peacock, E.signalRed, E.marigold, E.violet, E.ultramarine, '#2E7D6B', '#9B1B30'],
  sariBorder: [E.gold, E.chromeYellow, E.signalRed, E.bottle],
  salwar: [E.skyBlue, E.leaf, E.lemon, E.raniPink, '#F7B7D2', '#C9E4CA'],
  school: ['#FFFFFF', '#1D2B5C'],
};
export function pickOutfit(seed) {
  const r = rng(seed), kind = r() < 0.55 ? 'man' : r() < 0.75 ? 'sari' : r() < 0.92 ? 'salwar' : 'school';
  if (kind === 'man') return { kind, top: r.pick(r.chance(0.12) ? CLOTHING.safari : CLOTHING.shirt), bottom: r.pick(CLOTHING.trouser), cap: r.chance(0.1) ? '#F4F0E6' : null };
  if (kind === 'sari') { const c = r.pick(CLOTHING.sari); return { kind, top: mix(c, '#000', 0.1), bottom: c, border: r.pick(CLOTHING.sariBorder) }; }
  if (kind === 'salwar') return { kind, top: r.pick(CLOTHING.salwar), bottom: r.pick(['#FFFFFF', ...CLOTHING.salwar]), dupatta: r.pick(CLOTHING.sari) };
  return { kind, top: CLOTHING.school[0], bottom: CLOTHING.school[1] };
}

// District and season looks layered over pickOutfit (from memory; verify):
// Bhendi Bazaar / Mohammed Ali Rd: kurta-pyjama, skullcaps, burqas;
// Colaba / Sassoon Dock edge: Koli fisherwomen in nine-yard saris tied high, baskets;
// Girgaon / Dadar / Parel: nine-yard Marathi saris on older women, Gandhi caps on mill hands;
// Kalbadevi: Gujarati traders in dhoti or white kurta, black caps on elders, porters (hamals) with head loads;
// Fort: office shirts and trousers, a few suits; Bandra: frocks and skirts, Catholic dress.
// Seasons: monsoon raincoats (black/navy plastic), rolled trousers, umbrellas; winter shawls and monkey caps on elders.
const DISTRICT_EXTRAS = {
  bhendi: [{ p: 0.25, kind: 'kurta', top: '#F4F0E6', bottom: '#F4F0E6', cap: '#FFFFFF' }, { p: 0.15, kind: 'burqa', top: '#141414', bottom: '#141414' }],
  colaba: [{ p: 0.12, kind: 'koli', top: E.parrot, bottom: E.raniPink, border: E.gold, basket: true }],
  girgaon: [{ p: 0.15, kind: 'nauvari', top: E.kesari, bottom: E.bottle, border: E.gold }, { p: 0.08, kind: 'man', top: '#F4F0E6', bottom: '#F4F0E6', cap: '#FFFFFF' }],
  parel: [{ p: 0.2, kind: 'man', top: '#F4F0E6', bottom: '#5E5A54', cap: '#FFFFFF' }, { p: 0.12, kind: 'nauvari', top: E.violet, bottom: E.parrot, border: E.gold }],
  dadar: [{ p: 0.12, kind: 'nauvari', top: E.raniPink, bottom: E.peacock, border: E.gold }],
  kalbadevi: [{ p: 0.15, kind: 'dhoti', top: '#F4F0E6', bottom: '#F4F0E6', cap: '#16120F' }, { p: 0.08, kind: 'hamal', top: '#C9B48F', bottom: '#8C7B62', load: true }],
  fort: [{ p: 0.06, kind: 'suit', top: '#3E4450', bottom: '#3E4450' }],
  bandra: [{ p: 0.15, kind: 'frock', top: r => r.pick([E.skyBlue, E.lemon, '#F7B7D2', E.white]), bottom: '#F4F0E6' }],
};
export function pickLook(seed, district, season) {
  const r = rng(seed ^ 0x5bd1e995);
  let look = null;
  for (const e of DISTRICT_EXTRAS[district] || []) { if (r() < e.p) { look = { ...e, top: typeof e.top === 'function' ? e.top(r) : e.top }; delete look.p; break; } }
  look = look || pickOutfit(seed);
  if (season === 'monsoon') { if (r() < 0.25) look = { ...look, raincoat: r.pick(['#141416', '#1d2846', '#2f3b2a']) }; look.rolledTrousers = look.kind === 'man' && r() < 0.5; }
  if (season === 'winter' && r() < 0.15) look = { ...look, shawl: r.pick(['#7A1F2B', '#5E5A54', '#C9962B', '#2f3b2a']) };
  return look;
}
