// Day and night (docs/DAY-NIGHT.md, step 1): the same directed street painted at four hours, like a sign painter repainting
// one board. Each hour is a palette record; between them the records blend. Solid colours stay solid: only the sky, the
// light wash over the set, the haze and how strongly lit things glow change. The evening record is the poster itself, so
// with no ?hour the picture is exactly his image's hour.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// sky: top -> rooftops (six stops). dark: what the set's paint is multiplied by (night = blue dusk). glow: gain on lit things.
// washLo / washHi: the light gradient over the set, low and high in the frame. dust: the air down the deep street.
export const HOURS = [
  { at: 7.5, name: 'morning', sky: ['#8FC3E8', '#A7D0EA', '#C9E0E8', '#EFD8C4', '#F6C9A2', '#F8E0A6'], haze: '#D9E2E2', cloud: '#F6EEE6',
    dark: V(0.97, 0.99, 1.04), glow: 0.5, washLo: V(1.02, 1.0, 1.0), washHi: V(0.97, 0.99, 1.06), dust: '#DCE2E4', dustAmt: 0.18, stars: 0 },
  { at: 12.5, name: 'noon', sky: ['#3FA6DE', '#5AB8E4', '#86CBE8', '#B9DFEC', '#DDEEEE', '#F2F4EA'], haze: '#E4ECE8', cloud: '#FFFFFF',
    dark: V(1.05, 1.05, 1.03), glow: 0.4, washLo: V(1.07, 1.05, 0.98), washHi: V(1.03, 1.03, 1.0), dust: '#F0ECE0', dustAmt: 0.2, stars: 0 },
  { at: 18, name: 'evening', sky: ['#5878AB', '#7C74A8', '#AC729B', '#E1705F', '#F39032', '#F7A93A'], haze: '#F0A070', cloud: '#E8806A',
    dark: V(1, 1, 1), glow: 1, washLo: V(1.08, 0.99, 0.90), washHi: V(1.0, 0.95, 0.98), dust: '#E8B870', dustAmt: 0.16, stars: 0 },
  { at: 22, name: 'night', sky: ['#0A0E2C', '#151A44', '#231F55', '#33275F', '#45306A', '#5C3A6C'], haze: '#262650', cloud: '#2E2A5C',
    dark: V(0.34, 0.37, 0.6), glow: 1.45, washLo: V(1.0, 0.94, 1.02), washHi: V(0.86, 0.9, 1.12), dust: '#3A3466', dustAmt: 0.26, stars: 1 },
];

const lerpRec = (a, b, k) => ({
  sky: a.sky.map((c, i) => C(c).lerp(C(b.sky[i]), k)), haze: C(a.haze).lerp(C(b.haze), k), cloud: C(a.cloud).lerp(C(b.cloud), k),
  dark: a.dark.clone().lerp(b.dark, k), glow: a.glow + (b.glow - a.glow) * k, washLo: a.washLo.clone().lerp(b.washLo, k),
  washHi: a.washHi.clone().lerp(b.washHi, k), dust: C(a.dust).lerp(C(b.dust), k), dustAmt: a.dustAmt + (b.dustAmt - a.dustAmt) * k,
  stars: a.stars + (b.stars - a.stars) * k,
});

// the record at any hour of the day (0-24), blended between the two nearest painted hours, wrapping past midnight
export function paletteAt(hour) {
  const h = ((hour % 24) + 24) % 24, n = HOURS.length;
  for (let i = 0; i < n; i++) {
    const a = HOURS[i], b = HOURS[(i + 1) % n];
    const s = a.at, e = b.at > a.at ? b.at : b.at + 24, hh = h < s ? h + 24 : h;
    if (hh >= s && hh < e) {
      // hold each painted hour for a while, then turn: smoothstep over the gap
      let k = (hh - s) / (e - s); k = Math.min(1, Math.max(0, (k - 0.25) / 0.5)); k = k * k * (3 - 2 * k);
      return lerpRec(a, b, k);
    }
  }
  return lerpRec(HOURS[2], HOURS[2], 0);
}

// writes a record into the shared paint uniforms and the picture pass
export function applyPalette(rec, hazeUniforms, pic) {
  hazeUniforms.uHaze.value.copy(rec.haze); hazeUniforms.uDark.value.copy(rec.dark); hazeUniforms.uGlowGain.value = rec.glow;
  const u = pic.mat.uniforms;
  ['uSkyA', 'uSkyB', 'uSkyC', 'uSkyD', 'uSkyE', 'uSkyF'].forEach((k, i) => u[k].value.copy(rec.sky[i]));
  u.uCloud.value.copy(rec.cloud); u.uWashLo.value.copy(rec.washLo); u.uWashHi.value.copy(rec.washHi);
  u.uDust.value.copy(rec.dust); u.uDustAmt.value = rec.dustAmt; u.uStars.value = rec.stars;
}
