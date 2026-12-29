// Irani café signage: the corner café's long fascia ("CAFÉ ... & CO.",
// white or gold on maroon, black or bottle green) and the famous board of
// house rules hung inside by the counter.
import { rng } from './rng.js';
import { ENAMEL as E } from './palettes.js';
import { letter, border, divider, weather } from './paint.js';

const CAFES = ['Café Kermani & Co.', 'Café Yezd Restaurant', 'Café Shiraz & Co.', 'New Excelsior Café', 'Café Persia Stores', 'Café Darius & Co.'];
// The rules boards were a genre of their own; these are the stock rules, phrased generically.
export const RULES = ['NO SMOKING', 'NO CREDIT', 'NO COMBING HAIR', 'NO SPITTING', 'NO WATER TO OUTSIDERS', 'NO LOUD TALKING', 'NO MATCH STICKS ASKED', 'DO NOT SIT LONG', 'NO CHANGE GIVEN', 'NO BARGAINING', 'PAY AT COUNTER', 'NO FIGHTING', 'NO DISCUSSING BETTING', 'NO WRITING LETTERS', 'NO TELEPHONE', 'NO SHARING', 'MANAGEMENT'];

export function drawCafeFascia(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 5), name = opts.name || r.pick(CAFES);
  const [ground, ink, rule] = r.pick([[E.maroon, E.ivory, E.gold], ['#16120F', E.gold, E.ivory], [E.bottle, E.ivory, E.gold], [E.ivory, E.maroon, E.bottle]]);
  g.save(); g.fillStyle = ground; g.fillRect(x, y, w, h);
  border(g, x, y, w, h, { color: rule, width: h * 0.04, second: rule, corners: 'step', cornerColor: rule }, r);
  letter(g, name.toUpperCase(), { x: x + w / 2, y: y + h * 0.42, size: h * 0.44, maxW: w * 0.88, font: r.pick(['Abril Fatface', 'Alfa Slab One']), fill: ink, depth: 0.04, shade: '#000', tracking: 0.04 }, r);
  divider(g, x + w / 2, y + h * 0.7, w * 0.4, rule, r);
  letter(g, r.pick(['TEA · COFFEE · BUN MASKA · CAKES', 'RESTAURANT & BAKERY', 'CHAI · KHEEMA PAV · AKURI · BISCUITS']), { x: x + w / 2, y: y + h * 0.84, size: h * 0.13, maxW: w * 0.7, font: 'Teko', fill: rule, depth: 0, tracking: 0.1 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? r.range(0.3, 0.8));
  g.restore();
}

export function drawRulesBoard(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 9);
  const rules = [...RULES.slice(0, -1)].sort(() => r() - 0.5).slice(0, opts.count ?? 9);
  g.save(); g.fillStyle = '#16120F'; g.fillRect(x, y, w, h);
  border(g, x, y, w, h, { color: E.gold, width: w * 0.015 }, r);
  letter(g, 'NOTICE', { x: x + w / 2, y: y + h * 0.08, size: h * 0.07, maxW: w * 0.6, font: 'Abril Fatface', fill: E.gold, depth: 0 }, r);
  rules.forEach((t, i) => letter(g, t, { x: x + w / 2, y: y + h * (0.18 + i * 0.075), size: h * 0.045, maxW: w * 0.82, font: 'Teko', fill: E.ivory, depth: 0, tracking: 0.06 }, r));
  letter(g, 'BY ORDER — MANAGEMENT', { x: x + w / 2, y: y + h * 0.93, size: h * 0.04, maxW: w * 0.7, font: 'Teko', fill: E.gold, depth: 0 }, r);
  weather(g, x, y, w, h, r, opts.wear ?? 0.5);
  g.restore();
}
