// Festival dressing. Ganeshotsav (Aug–Sep): neighbourhood mandals build
// pandals across lanes, a painted plywood-and-cloth gateway with the
// mandal's name and year, pleated cloth, light chains. The idol itself is
// not drawn here (a shrine glow stands in). Christmas in Bandra: paper
// stars from Catholic homes (use seasons.drawKandil with star colours).
import { rng } from './rng.js';
import { ENAMEL as E, mix } from './palettes.js';
import { letter, weather } from './paint.js';

const MANDALS = ['गिरगावचा राजा', 'खेतवाडी सार्वजनिक गणेशोत्सव मंडळ', 'लालबाग सार्वजनिक मंडळ', 'दादर तरुण मित्र मंडळ', 'भुलेश्वर बाल मित्र मंडळ'];

/** Pandal gateway: arch of painted plywood with pleated cloth, lights and the mandal's board. */
export function drawPandalGate(g, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), night = opts.night ?? 0, name = opts.name || r.pick(MANDALS);
  const cloth = r.pick([[E.kesari, E.chromeYellow], [E.raniPink, E.white], [E.signalRed, E.chromeYellow], [E.peacock, E.marigold]]);
  g.save();
  // pleated cloth backdrop
  for (let i = 0; i < w / 14; i++) { g.fillStyle = i % 2 ? cloth[0] : mix(cloth[0], '#000', 0.15); g.fillRect(x + i * 14, y + h * 0.25, 14, h * 0.75); }
  // arch: cusped (scalloped) opening, painted pillars and a patterned band
  const archTop = y + h * 0.3, inner = (t) => y + h * 0.42 - Math.sin(t * Math.PI) * h * 0.2;
  g.fillStyle = cloth[1]; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, archTop);
  g.quadraticCurveTo(x + w / 2, y + h * 0.02, x + w, archTop); g.lineTo(x + w, y + h); g.lineTo(x + w * 0.85, y + h);
  const cusps = 9; for (let i = cusps; i >= 0; i--) { const t = i / cusps, px = x + w * (0.15 + 0.7 * t), py = inner(t); if (i === cusps) g.lineTo(px, py); else { const pt = (i + 0.5) / cusps; g.quadraticCurveTo(x + w * (0.15 + 0.7 * pt), inner(pt) + h * 0.05, px, py); } }
  g.lineTo(x + w * 0.15, y + h); g.closePath(); g.fill();
  // patterned band and pillars
  g.save(); g.clip();
  for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? E.signalRed : E.ultramarine; const t = i / 30; g.beginPath(); g.arc(x + t * w + w / 60, y + h * 0.33 - Math.sin(t * Math.PI) * h * 0.2, h * 0.02, 0, 7); g.fill(); }
  for (const px of [x, x + w * 0.85]) { for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? E.marigold : E.parrot; g.fillRect(px, y + h * (0.45 + k * 0.055), w * 0.15, h * 0.03); } }
  g.restore();
  if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(70,62,100,${0.55 * night})`; g.fillRect(x, y - h * 0.15, w, h * 1.15); g.globalCompositeOperation = 'source-over'; }
  // shrine glow in the opening
  const sg = g.createRadialGradient(x + w / 2, y + h * 0.7, 0, x + w / 2, y + h * 0.7, w * 0.3); sg.addColorStop(0, `rgba(255,220,150,${0.6 + 0.4 * night})`); sg.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = sg; g.fillRect(x + w * 0.15, y + h * 0.4, w * 0.7, h * 0.6);
  // the mandal's board above the arch (lit at night by its own bulbs)
  g.fillStyle = E.signalRed; g.fillRect(x + w * 0.2, y - h * 0.12, w * 0.6, h * 0.16);
  g.strokeStyle = E.chromeYellow; g.lineWidth = h * 0.01; g.strokeRect(x + w * 0.21, y - h * 0.11, w * 0.58, h * 0.14);
  letter(g, name, { x: x + w / 2, y: y - h * 0.06, size: h * 0.08, maxW: w * 0.55, font: 'Yatra One', fill: E.chromeYellow, depth: 0.06, shade: '#16120F' }, r);
  letter(g, `${opts.year ?? r.int(52, 64)} वे वर्ष`, { x: x + w / 2, y: y + h * 0.0, size: h * 0.04, font: 'Khand', fill: E.white, depth: 0 }, r);
  // light chains along the arch
  for (let i = 0; i < 40; i++) { const t = i / 39, ax = x + t * w, ay = y + h * 0.3 - Math.sin(t * Math.PI) * h * 0.27; const on = night > 0 ? (i % 3 !== Math.floor((opts.t ?? 0) * 4) % 3) : false; g.fillStyle = on ? r.pick(['#FFF2B0', '#FF6A8A', '#7CE0FF', '#9CFF7C']) : '#c8c0a8'; if (on) { g.shadowColor = g.fillStyle; g.shadowBlur = 8; } g.beginPath(); g.arc(ax, ay, h * 0.012, 0, 7); g.fill(); g.shadowBlur = 0; }
  // marigold strings hanging at the sides
  for (const sx of [x + w * 0.04, x + w * 0.96]) for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? E.marigold : E.kesari; g.beginPath(); g.arc(sx, y + h * (0.35 + k * 0.05), h * 0.018, 0, 7); g.fill(); }
  g.restore();
}
