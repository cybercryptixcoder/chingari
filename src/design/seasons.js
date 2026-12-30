// Bombay's year as looks the climate system can move through on its own.
// Each season gives sky, haze, sun and cloud settings, a grade tweak, and
// the props that appear on the street. Values are suggestions for sky.js /
// post.js; colours are sRGB hex. Climate notes are general knowledge of the
// city's weather (verify specifics): monsoon June–September, the "October
// heat" after it, a mild hazy winter, a hot humid summer, and a heavy
// pre-monsoon build-up in late May and early June.
import { ENAMEL as E } from './palettes.js';
import { rng } from './rng.js';

export const SEASONS = {
  winter: { // Dec–Feb: mild, dry; morning mist, brown-grey haze from traffic, mills and chulhas, low golden sun
    months: [12, 1, 2], sky: ['#9FB0BC', '#D9CDB4'], haze: '#C9B79A', hazeDensity: 1.6, morningMist: 0.5,
    sun: '#FFD9A0', sunMul: 0.85, sunAngleMul: 0.8, clouds: { cover: 0.1, type: 'cirrus' },
    grade: { warmth: +250, sat: 1.0, lift: '#22170F' }, wet: 0, props: ['woollen caps', 'shawls on elders', 'kandils until early Jan'] },
  summer: { // Mar–May: hot, humid, harsh white sun, bleached colours, heat shimmer off the road
    months: [3, 4, 5], sky: ['#8FB3D1', '#E8E2D2'], haze: '#E6D6B8', hazeDensity: 1.0, shimmer: 0.6,
    sun: '#FFF6E5', sunMul: 1.15, clouds: { cover: 0.15, type: 'fair cumulus' },
    grade: { warmth: +100, sat: 0.92, lift: '#2A1F16', bleach: 0.15 }, wet: 0, props: ['sugarcane juice carts busy', 'gola stalls', 'handkerchiefs on heads', 'cloth awnings fully out'] },
  premonsoon: { // late May–early June: towering cumulus, bruised violet-grey sky, glare, gusts, dust, first big drops
    months: [6], early: true, sky: ['#5E5A72', '#C9B9A6'], haze: '#B9A994', hazeDensity: 1.3,
    sun: '#FFE2B8', sunMul: 1.0, clouds: { cover: 0.55, type: 'towering cumulus / anvils' }, gusts: 0.7,
    grade: { warmth: +150, sat: 1.08, contrast: 1.12 }, wet: 0.1, props: ['tarps being tied over stalls', 'plastic sheets on roofs', 'umbrella sellers', 'kites of paper'] },
  monsoon: { // mid June–Sept: low grey cloud, heavy rain bands with lulls, wet everything, puddles and waterlogging
    months: [6, 7, 8, 9], sky: ['#5B646C', '#8A9196'], haze: '#7D8589', hazeDensity: 2.2,
    sun: '#B9BCC0', sunMul: 0.35, clouds: { cover: 0.95, type: 'nimbostratus' }, rain: { bursts: true, lullMinutes: [3, 15] },
    grade: { warmth: -150, sat: 0.8, keepEnamel: 1.0, shadow: '#22302E' }, wet: 1, props: ['umbrellas (pickUmbrella)', 'tarps (drawTarp)', 'soaked posters', 'Ganpati pandals Aug–Sep', 'moss on walls'] },
  october: { // Oct–Nov: "October heat", clear washed air, strong sun, very saturated after the rains; Diwali lamps and kandils
    months: [10, 11], sky: ['#5E9BD0', '#D8E4E8'], haze: '#D9D0BC', hazeDensity: 0.7,
    sun: '#FFF0D0', sunMul: 1.1, clouds: { cover: 0.2, type: 'broken cumulus' },
    grade: { warmth: +150, sat: 1.12 }, wet: 0.15, props: ['akash kandils (drawKandil)', 'diya rows on ledges at night', 'marigold torans over shops', 'fresh Diwali repaints (wear ≈ 0.1)'] },
};
export function seasonFor(month, day = 15) {
  if (month === 6 && day < 12) return 'premonsoon';
  if (month === 5 && day > 20) return 'premonsoon';
  for (const [k, s] of Object.entries(SEASONS)) if (s.months.includes(month) && !(k === 'premonsoon')) return k;
  return 'winter';
}

/** Akash kandil: the paper star lantern hung from balconies at Diwali. Draws a 5-point star lantern with tails. */
export function drawKandil(g, cx, cy, s, seed = 1, lit = 1) {
  const r = rng(seed), body = r.pick([E.raniPink, E.kesari, E.chromeYellow, E.parrot, E.signalRed, E.skyBlue]), trim = r.pick([E.gold, E.white, E.chromeYellow]);
  g.save(); g.translate(cx, cy);
  g.strokeStyle = '#444'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -s * 1.4); g.lineTo(0, -s * 0.6); g.stroke();
  if (lit) { g.shadowColor = body; g.shadowBlur = s * 0.8 * lit; }
  g.fillStyle = body; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * 0.42 : s; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill();
  g.shadowBlur = 0;
  if (lit) { const gl = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.6); gl.addColorStop(0, `rgba(255,240,200,${0.7 * lit})`); gl.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, s * 0.6, 0, 7); g.fill(); }
  g.strokeStyle = trim; g.lineWidth = s * 0.04; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * 0.42 : s; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.stroke();
  for (let k = -2; k <= 2; k++) { g.strokeStyle = k % 2 ? trim : body; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(k * s * 0.08, s * 0.5); g.quadraticCurveTo(k * s * 0.12, s * 1.1, k * s * 0.05, s * 1.7); g.stroke(); }
  g.restore();
}

/** Festival bunting / marigold toran across a frontage, as a strip texture. kind: 'paper' triangles or 'toran' marigolds + mango leaves. */
export function drawBunting(g, x, y, w, h, kind = 'paper', seed = 1) {
  const r = rng(seed);
  g.save(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + h * 0.1); g.quadraticCurveTo(x + w / 2, y + h * 0.5, x + w, y + h * 0.1); g.stroke();
  const n = Math.floor(w / (h * 0.6));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, px = x + t * w, py = y + h * 0.1 + Math.sin(t * Math.PI) * h * 0.2;
    if (kind === 'paper') { g.fillStyle = r.pick([E.signalRed, E.chromeYellow, E.parrot, E.raniPink, E.skyBlue, E.white, E.kesari]); g.beginPath(); g.moveTo(px - h * 0.25, py); g.lineTo(px + h * 0.25, py); g.lineTo(px, py + h * 0.6); g.fill(); }
    else { g.fillStyle = i % 3 === 2 ? '#2F6B2A' : (i % 2 ? E.marigold : E.kesari); if (i % 3 === 2) { g.beginPath(); g.ellipse(px, py + h * 0.3, h * 0.08, h * 0.28, 0, 0, 7); g.fill(); } else for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(px, py + h * (0.12 + k * 0.17), h * 0.1, 0, 7); g.fill(); } }
  }
  g.restore();
}
