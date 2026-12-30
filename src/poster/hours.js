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
  // design review R18: morning is the cool, misty, quiet hour with a soft gold light from the left; noon the hardest, flattest,
  // most saturated one; night keeps every hue, tinted at most 35% toward #2A2F6B, with the lamps doing the lighting
  { at: 7.5, name: 'morning', sky: ['#BFE3E0', '#CCE2DA', '#DCDDCB', '#E9D5B9', '#F1CDAC', '#F6C9A4'], haze: '#DCE6EA', hazeNear: 18, hazeFar: 110, cloud: '#F6EEE6',
    dark: V(1, 1, 1), tint: '#DCE6EA', tintAmt: 0.06, glow: 0.9, lit: 0.08, washLo: V(1.07, 1.03, 0.95), washHi: V(0.99, 1.0, 1.04), dust: '#DCE6EA', dustAmt: 0.22, stars: 0, side: 0.12 },
  { at: 12.5, name: 'noon', sky: ['#4FB6E0', '#5DBDE3', '#6EC4E6', '#80CBE9', '#94D3EC', '#A8DCEF'], haze: '#E8F2F2', hazeNear: 60, hazeFar: 320, cloud: '#FFFFFF',
    dark: V(1.03, 1.03, 1.02), tint: '#FFF4D0', tintAmt: 0.0, glow: 0.9, lit: 0.0, washLo: V(1.0, 0.99, 0.96), washHi: V(1.0, 0.99, 0.96), dust: '#F4F0E2', dustAmt: 0.08, stars: 0, side: 0 },
  { at: 18, name: 'evening', sky: ['#5878AB', '#7C74A8', '#AC729B', '#E1705F', '#F39032', '#F7A93A'], haze: '#F0A070', hazeNear: 30, hazeFar: 140, cloud: '#E8806A',
    dark: V(1, 1, 1), tint: '#2A2F6B', tintAmt: 0, glow: 1, lit: 1, washLo: V(1.08, 0.99, 0.90), washHi: V(1.0, 0.95, 0.98), dust: '#E8B870', dustAmt: 0.16, stars: 0, side: 0 },
  { at: 22, name: 'night', sky: ['#0A0E2C', '#151A44', '#231F55', '#33275F', '#45306A', '#5C3A6C'], haze: '#262650', hazeNear: 26, hazeFar: 130, cloud: '#2E2A5C',
    dark: V(0.78, 0.8, 0.9), tint: '#2A2F6B', tintAmt: 0.35, glow: 1.15, lit: 1, washLo: V(1.0, 0.96, 1.0), washHi: V(0.92, 0.94, 1.06), dust: '#3A3466', dustAmt: 0.24, stars: 1, side: 0 },
];

const lerpRec = (a, b, k) => ({
  sky: a.sky.map((c, i) => C(c).lerp(C(b.sky[i]), k)), haze: C(a.haze).lerp(C(b.haze), k), cloud: C(a.cloud).lerp(C(b.cloud), k),
  dark: a.dark.clone().lerp(b.dark, k), glow: a.glow + (b.glow - a.glow) * k, washLo: a.washLo.clone().lerp(b.washLo, k),
  washHi: a.washHi.clone().lerp(b.washHi, k), dust: C(a.dust).lerp(C(b.dust), k), dustAmt: a.dustAmt + (b.dustAmt - a.dustAmt) * k,
  stars: a.stars + (b.stars - a.stars) * k, tint: C(a.tint).lerp(C(b.tint), k), tintAmt: a.tintAmt + (b.tintAmt - a.tintAmt) * k,
  lit: a.lit + (b.lit - a.lit) * k, hazeNear: a.hazeNear + (b.hazeNear - a.hazeNear) * k, hazeFar: a.hazeFar + (b.hazeFar - a.hazeFar) * k,
  side: a.side + (b.side - a.side) * k,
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
  hazeUniforms.uTint.value.copy(rec.tint); hazeUniforms.uTintAmt.value = rec.tintAmt; hazeUniforms.uLitFrac.value = rec.lit;
  hazeUniforms.uHazeNear.value = rec.hazeNear; hazeUniforms.uHazeFar.value = rec.hazeFar;
  const u = pic.mat.uniforms;
  ['uSkyA', 'uSkyB', 'uSkyC', 'uSkyD', 'uSkyE', 'uSkyF'].forEach((k, i) => u[k].value.copy(rec.sky[i]));
  u.uCloud.value.copy(rec.cloud); u.uWashLo.value.copy(rec.washLo); u.uWashHi.value.copy(rec.washHi);
  u.uDust.value.copy(rec.dust); u.uDustAmt.value = rec.dustAmt; u.uStars.value = rec.stars; u.uSide.value = rec.side;
}
