// Small-vehicle liveries and the painted words on them. No real makers'
// names: scooters, tempo vans and carts carry their owners' paint.
// Period notes (from memory, verify): auto-rickshaws were not allowed in the
// island city (south of Bandra/Sion) in this era, so none on the map south
// of Mahim; horse-drawn victorias near the Gateway and Byculla; milkmen's
// cycles with cans; dabbawalas with crates on cycles and heads.
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, weather, fontFor } from './paint.js';
import { star } from './icons.js';

export const SCOOTER_COLORS = ['#9DC3D8', '#E8DFC6', '#7A1F2B', '#6E7A4A', '#C9962B', '#3F5E8C', '#B9BDBF', '#D7261E', '#F2F0E6'];
export const TEMPO_COLORS = ['#F4F0E6', '#4FA9DE', '#FFD21F', '#3DAA3A', '#F3731F'];

/** Scooter side panel (the bulging cowl) with chrome trim, a sticker and a painted name. */
export function drawScooterPanel(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), body = opts.color || r.pick(SCOOTER_COLORS);
  g.save(); g.fillStyle = body; g.fillRect(x, y, w, h);
  const sh = g.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = sh; g.fillRect(x, y, w, h);
  g.fillStyle = '#d9d9d9'; g.fillRect(x, y + h * 0.78, w, h * 0.05); // chrome strip
  for (let i = 0; i < 4; i++) { g.fillStyle = '#2a2a2a'; g.fillRect(x + w * (0.15 + i * 0.07), y + h * 0.3, w * 0.035, h * 0.35); } // cooling louvres
  const word = r.pick(['जय माता दी', 'राजा', 'शुभ', 'MOM', 'ॐ', 'RAJU', 'लकी']);
  letter(g, word, { x: x + w * 0.65, y: y + h * 0.5, size: h * 0.22, maxW: w * 0.4, font: /[a-z]/i.test(word) ? 'Rye' : fontFor('deva', r), fill: r.pick([E.signalRed, E.white, E.chromeYellow]), depth: 0.06, shade: '#16120F' }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.4);
  g.restore();
}

/** Scooter mudflap: black rubber with painted reflector dots and a word. */
export function drawMudflap(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 2);
  g.save(); g.fillStyle = '#141414'; g.fillRect(x, y, w, h);
  for (let i = 0; i < 6; i++) { g.fillStyle = r.pick([E.signalRed, E.white, E.chromeYellow]); g.beginPath(); g.arc(x + w * (0.15 + (i % 3) * 0.35), y + h * (0.15 + Math.floor(i / 3) * 0.12), w * 0.06, 0, 7); g.fill(); }
  letter(g, r.pick(['HORN OK', 'MAA', 'JAI', '786', 'SOUND HORN']), { x: x + w / 2, y: y + h * 0.65, size: w * 0.22, maxW: w * 0.85, font: 'Teko', fill: E.white, depth: 0 }, r);
  g.restore();
}

/** Tempo / goods van side: the owner's transport company painted big, route and phone, stripes. */
const TRANSPORTS = [['Shree Ganesh Transport', 'श्री गणेश ट्रान्सपोर्ट'], ['Jai Bhavani Carriers', 'जय भवानी कॅरियर्स'], ['New India Tempo Service', 'न्यू इंडिया टेम्पो सर्व्हिस'], ['Sai Krupa Goods Carrier', 'साई कृपा गुड्स कॅरियर'], ['Al-Noor Transport Co.', 'अल-नूर ट्रान्सपोर्ट']];
export function drawTempoSide(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 3), body = opts.color || r.pick(TEMPO_COLORS), [en, deva] = r.pick(TRANSPORTS);
  const ink = body === '#FFD21F' || body === '#F4F0E6' ? E.signalRed : E.white;
  g.save(); g.fillStyle = body; g.fillRect(x, y, w, h);
  ['#16120F', E.signalRed, '#16120F'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y + h * (0.82 + i * 0.03), w, h * 0.02); });
  letter(g, deva, { x: x + w / 2, y: y + h * 0.25, size: h * 0.2, maxW: w * 0.85, font: fontFor('deva', r), fill: ink, depth: 0.08, shade: '#16120F' }, r);
  letter(g, en.toUpperCase(), { x: x + w / 2, y: y + h * 0.5, size: h * 0.16, maxW: w * 0.88, font: 'Alfa Slab One', fill: ink === E.white ? E.chromeYellow : E.ultramarine, depth: 0.08, shade: '#16120F' }, r);
  letter(g, `BOMBAY – ${r.pick(['PUNE', 'NASIK', 'SURAT', 'THANA', 'KALYAN'])}  ·  Ph. ${r.int(20, 49)} ${r.int(10, 99)} ${r.int(10, 99)}`, { x: x + w / 2, y: y + h * 0.7, size: h * 0.09, maxW: w * 0.8, font: 'Teko', fill: ink, depth: 0 }, r);
  for (let i = 0; i < 3; i++) { g.fillStyle = E.signalRed; star(g, x + w * (0.06 + i * 0.04), y + h * 0.1, h * 0.03); star(g, x + w * (0.94 - i * 0.04), y + h * 0.1, h * 0.03); }
  weather(g, x, y, w, h, r, opts.wear ?? 0.6);
  g.restore();
}

/** Handcart side board: municipal licence number painted on, plus the owner's colours. */
export function drawHandcartSide(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 4), wood = r.pick(['#7A5232', '#6B4428', '#8C6239']);
  g.save(); g.fillStyle = wood; g.fillRect(x, y, w, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h * i / 4, w, 2); }
  const band = r.pick([E.signalRed, E.parrot, E.skyBlue, E.chromeYellow]);
  g.fillStyle = band; g.fillRect(x, y + h * 0.05, w, h * 0.15); g.fillRect(x, y + h * 0.8, w, h * 0.15);
  g.fillStyle = E.white; g.fillRect(x + w * 0.3, y + h * 0.32, w * 0.4, h * 0.34);
  letter(g, `H.C. ${r.int(100, 9999)}`, { x: x + w / 2, y: y + h * 0.49, size: h * 0.2, maxW: w * 0.36, font: 'Teko', fill: '#16120F', depth: 0 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.8);
  g.restore();
}
