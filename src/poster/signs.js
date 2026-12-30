// Signboards: painted in the browser so Devanagari is shaped properly. Each board is hand-lettered: a solid ground, a
// thin ink border, big Devanagari over smaller English, a darker drop line under the letters, a few rust bolts.
import * as THREE from 'three';
import { rng } from './util.js';
const FONTS = [
  ['Yatra One', 'yatra-deva.woff2', 'yatra-latin.woff2'], ['Rozha One', 'rozha-deva.woff2', 'rozha-latin.woff2'],
  ['Kalam', 'kalam-deva.woff2', 'kalam-latin.woff2'], ['Baloo 2', 'baloo-deva.woff2', 'baloo-latin.woff2'], ['Alfa Slab One', null, 'alfa-latin.woff2'],
];
export async function loadFonts() {
  const base = new URL('../../assets/fonts/', import.meta.url).href;
  const jobs = [];
  for (const [fam, deva, latin] of FONTS) for (const f of [deva, latin]) if (f) {
    const ff = new FontFace('CG ' + fam, `url(${base}${f})`, { weight: fam === 'Baloo 2' ? '800' : fam === 'Kalam' ? '700' : '400' });
    jobs.push(ff.load().then((x) => document.fonts.add(x)).catch(() => {}));
  }
  await Promise.all(jobs);
}
const FACE = { rozha: 'CG Rozha One', yatra: 'CG Yatra One', kalam: 'CG Kalam', baloo: 'CG Baloo 2' };
export function signTexture(s, seed) {
  const r = rng(seed), W = 512, Hh = Math.round(512 * s.h / s.w);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d');
  g.fillStyle = s.bg; g.fillRect(0, 0, W, Hh);
  g.strokeStyle = '#2A1A14'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, Hh - 10);
  g.strokeStyle = s.fg; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, Hh - 28);
  const fam = FACE[s.font] || pick(r);
  const fit = (txt, font, maxW, size) => { let sz = size; g.font = `${font.replace('$', sz)}`; while (g.measureText(txt).width > maxW && sz > 8) { sz -= 2; g.font = font.replace('$', sz); } return sz; };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const hiSize = fit(s.hi, `$px "${fam}"`, W - 60, Math.round(Hh * 0.52));
  g.fillStyle = 'rgba(42,26,20,0.55)'; g.fillText(s.hi, W / 2 + 3, Hh * 0.40 + 4);   // the darker drop line
  g.fillStyle = s.fg; g.fillText(s.hi, W / 2, Hh * 0.40);
  if (s.en) {
    const enFont = /[A-Za-z]/.test(s.en) ? '"CG Alfa Slab One"' : `"${fam}"`;
    fit(s.en, `$px ${enFont}`, W - 70, Math.round(Hh * 0.2));
    g.fillStyle = '#2A1A14'; g.fillText(s.en, W / 2, Hh * 0.79);
  }
  // wear: bolts with rust tears, faded patches, scratches
  for (const [x, y] of [[26, 26], [W - 26, 26], [26, Hh - 26], [W - 26, Hh - 26]]) {
    g.fillStyle = '#5A4A3A'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(138,74,42,0.6)'; g.fillRect(x - 2, y + 4, 4, 10 + r() * 22);
  }
  for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,248,230,${0.05 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * W, r() * Hh, 10 + r() * 50, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(240,230,210,0.35)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * Hh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 40, y + (r() - 0.5) * 6); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.flipY = false; return t;
}
function pick(r) { return ['CG Rozha One', 'CG Yatra One', 'CG Baloo 2'][Math.floor(r() * 3)]; }
