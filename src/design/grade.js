// Cinematic 1980s grade. The target is a Bombay street as an 80s Hindi film
// print shows it: Eastmancolor stock printed warm, rich reds and saffrons,
// skies pushed toward cyan, greens going olive, blacks that are never quite
// black (a slightly green-blue print base), creamy highlights that roll off
// instead of clipping, visible grain, red halation around hot lights, a soft
// diffusion glow, and a vignette.
//
// Two forms of the same maths:
//  - GRADE_FRAG: a fragment shader for a ShaderPass placed after the tone
//    mapping (display-space input in 0..1), with uniforms set from a preset.
//  - gradePixel(): the CPU twin, for previews in Node and for tests.
// Halation and diffusion need a blur, so they ride on the bloom pass: see
// BLOOM in each preset (tint the bloom mips red-orange for halation).

export const GRADE_PRESETS = {
  // shadow and highlight tints are offsets added in display space, weighted by luminance
  morning:  { toe: 0.05, shoulder: 0.82, contrast: 1.10, warm: 0.012, shTint: [-0.014, 0.010, 0.030], hiTint: [0.020, 0.010, -0.012], sat: 1.10, redBoost: 0.10, skyShift: 0.35, olive: 0.25, black: [0.030, 0.034, 0.040], white: [0.97, 0.94, 0.86], grain: 0.045, vignette: 0.30, haze: [0.86, 0.80, 0.70], hazeAmt: 0.10, bloom: { strength: 0.18, threshold: 0.92, radius: 0.55, tint: [1.0, 0.62, 0.40] } },
  noon:     { toe: 0.04, shoulder: 0.80, contrast: 1.06, warm: 0.008, shTint: [-0.006, 0.010, 0.018], hiTint: [0.024, 0.014, -0.012], sat: 1.04, redBoost: 0.08, skyShift: 0.30, olive: 0.25, black: [0.034, 0.036, 0.040], white: [0.97, 0.95, 0.88], grain: 0.040, vignette: 0.24, haze: [0.88, 0.84, 0.76], hazeAmt: 0.14, bloom: { strength: 0.14, threshold: 0.95, radius: 0.50, tint: [1.0, 0.70, 0.50] } },
  golden:   { toe: 0.05, shoulder: 0.78, contrast: 1.10, warm: 0.070, shTint: [-0.012, 0.004, 0.030], hiTint: [0.055, 0.020, -0.035], sat: 1.16, redBoost: 0.14, skyShift: 0.20, olive: 0.30, black: [0.030, 0.028, 0.040], white: [0.98, 0.91, 0.78], grain: 0.050, vignette: 0.34, haze: [0.95, 0.76, 0.52], hazeAmt: 0.16, bloom: { strength: 0.30, threshold: 0.85, radius: 0.60, tint: [1.0, 0.55, 0.30] } },
  dusk:     { toe: 0.06, shoulder: 0.76, contrast: 1.08, warm: 0.020, shTint: [-0.010, 0.010, 0.040], hiTint: [0.050, 0.010, -0.030], sat: 1.10, redBoost: 0.12, skyShift: 0.10, olive: 0.20, black: [0.026, 0.030, 0.046], white: [0.97, 0.88, 0.76], grain: 0.060, vignette: 0.38, haze: [0.60, 0.52, 0.62], hazeAmt: 0.12, bloom: { strength: 0.55, threshold: 0.80, radius: 0.65, tint: [1.0, 0.50, 0.30] } },
  night:    { toe: 0.07, shoulder: 0.74, contrast: 1.12, warm: 0.000, shTint: [-0.014, 0.016, 0.042], hiTint: [0.060, 0.022, -0.040], sat: 1.18, redBoost: 0.10, skyShift: 0.00, olive: 0.15, black: [0.020, 0.030, 0.042], white: [0.99, 0.90, 0.74], grain: 0.075, vignette: 0.42, haze: [0.20, 0.18, 0.22], hazeAmt: 0.06, bloom: { strength: 0.85, threshold: 0.72, radius: 0.70, tint: [1.0, 0.45, 0.25] } },
  monsoon:  { toe: 0.06, shoulder: 0.84, contrast: 0.98, warm: -0.010, shTint: [-0.010, 0.020, 0.030], hiTint: [0.000, 0.010, 0.010], sat: 0.86, redBoost: 0.12, skyShift: 0.15, olive: 0.10, black: [0.034, 0.040, 0.044], white: [0.92, 0.94, 0.92], grain: 0.055, vignette: 0.32, haze: [0.66, 0.70, 0.70], hazeAmt: 0.22, bloom: { strength: 0.35, threshold: 0.82, radius: 0.80, tint: [1.0, 0.70, 0.55] } },
};
// The hero (Dec 30): evening blue hour. Teal-blue shadows (green added so they never go magenta), gold highlights, cream whites.
GRADE_PRESETS.bluehour = { toe: 0.05, shoulder: 0.80, contrast: 1.08, warm: -0.012, shTint: [-0.022, 0.012, 0.052], hiTint: [0.034, 0.018, -0.020], sat: 1.10, redBoost: 0.10, skyShift: 0.20, olive: 0.15, black: [0.028, 0.034, 0.046], white: [1.0, 0.94, 0.84], grain: 0.045, vignette: 0.30, haze: [0.62, 0.63, 0.72], hazeAmt: 0.06, bloom: { strength: 0.45, threshold: 0.95, radius: 0.65, tint: [1.0, 0.66, 0.46] } };
// Dreamlight (Dec 30 09:40): moved here from main.js, owned by design. Bright, clean, no grain.
GRADE_PRESETS.illustrated = { toe: 0.03, shoulder: 0.86, contrast: 1.08, warm: 0.02, shTint: [-0.02, 0.0, 0.05], hiTint: [0.03, 0.015, -0.01], sat: 1.38, redBoost: 0.06, skyShift: 0.0, olive: 0.0,
  black: [0.05, 0.04, 0.09], white: [1.0, 0.98, 0.94], grain: 0.0, vignette: 0.16, haze: [0.98, 0.86, 0.80], hazeAmt: 0.0, bloom: { strength: 0.35, threshold: 0.9, radius: 0.55, tint: [1.0, 0.75, 0.55] } };
// season nudges applied on top of the time-of-day look
export const SEASON_NUDGE = {
  winter:     { hazeAmt: +0.08, haze: [0.84, 0.78, 0.68], sat: -0.04, warm: +0.010 }, // smoggy, dusty Dec-Jan
  summer:     { hazeAmt: +0.04, contrast: +0.03, warm: +0.015 },                     // hard white light Apr-May
  premonsoon: { hazeAmt: +0.06, haze: [0.80, 0.78, 0.74], sat: -0.02 },               // heavy, humid, grey-gold
  monsoon:    { use: 'monsoon' },
  october:    { hazeAmt: -0.04, contrast: +0.04, sat: +0.06 },                       // washed air, clear and bright
};

const lerp = (a, b, t) => a + (b - a) * t;
const lerpObj = (A, B, t) => { const o = {}; for (const k in A) { if (Array.isArray(A[k])) o[k] = A[k].map((v, i) => lerp(v, B[k][i], t)); else if (typeof A[k] === 'object') o[k] = lerpObj(A[k], B[k], t); else o[k] = lerp(A[k], B[k], t); } return o; };

/** Grade for an hour (0..24, local), a season key and rain 0..1. */
export function gradeFor(hour, season = 'winter', rain = 0) {
  const keys = [[0, 'night'], [5.5, 'night'], [6.6, 'dusk'], [7.5, 'golden'], [9, 'morning'], [12, 'noon'], [15.5, 'morning'], [17.2, 'golden'], [18.6, 'dusk'], [19.6, 'night'], [24, 'night']];
  let i = 0; while (i < keys.length - 2 && hour >= keys[i + 1][0]) i++;
  const [h0, a] = keys[i], [h1, b] = keys[i + 1];
  let g = lerpObj(GRADE_PRESETS[a], GRADE_PRESETS[b], h1 > h0 ? (hour - h0) / (h1 - h0) : 0);
  const n = SEASON_NUDGE[season] || {};
  if (!n.use) for (const k in n) { if (Array.isArray(n[k])) g[k] = g[k].map((v, j) => lerp(v, n[k][j], 0.5)); else g[k] += n[k]; }
  const wet = Math.max(rain, season === 'monsoon' ? 0.6 : 0);
  if (wet > 0) { const m = lerpObj(g, GRADE_PRESETS.monsoon, wet * 0.8); m.black = g.black.map((v, j) => lerp(v, GRADE_PRESETS.monsoon.black[j], wet)); g = m; }
  return g;
}

// ---- the maths, written once in JS and mirrored in GLSL below ----
const sat01 = (x) => Math.min(1, Math.max(0, x));
function curve(x, toe, shoulder, contrast) {
  // filmic S: a soft toe, a linear mid with contrast around 0.42, and a shoulder that rolls highlights off
  x = (x - 0.42) * contrast + 0.42;
  if (x < toe * 2) x = (x * x) / (toe * 4) + toe * 0; // quadratic toe from 0
  if (x > shoulder) { const s = 1 - shoulder; x = shoulder + s * (1 - Math.exp(-(x - shoulder) / s)); }
  return sat01(x);
}
export function gradePixel(r, g, b, P, u = 0.5, v = 0.5, noise = 0) {
  // 1 warm print balance
  r += P.warm; b -= P.warm * 0.8;
  // 2 per-channel film curve: red shoulders a touch later, blue toe a touch higher
  r = curve(r, P.toe * 0.9, P.shoulder + 0.02, P.contrast); g = curve(g, P.toe, P.shoulder, P.contrast); b = curve(b, P.toe * 1.15, P.shoulder - 0.02, P.contrast);
  let l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // 3 split tone
  const sh = (1 - l) * (1 - l), hi = l * l;
  r += P.shTint[0] * sh + P.hiTint[0] * hi; g += P.shTint[1] * sh + P.hiTint[1] * hi; b += P.shTint[2] * sh + P.hiTint[2] * hi;
  // 4 selective colour: skies toward cyan, greens toward olive, reds and saffrons richer
  const blueish = sat01((b - Math.max(r, g)) * 4), greenish = sat01((g - Math.max(r, b)) * 5), reddish = sat01((r - Math.max(g, b)) * 3);
  g += blueish * P.skyShift * (b - g) * 0.5;               // blue gains green: cyan sky
  r += greenish * P.olive * (g - r) * 0.5; g -= greenish * P.olive * 0.03; // green gains red: olive leaves
  // 5 saturation that peaks in the mids (film desaturates in the toe and shoulder)
  l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const s = P.sat * (1 - 0.35 * Math.pow(Math.abs(l - 0.5) * 2, 2)) + reddish * P.redBoost;
  r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s;
  // 6 print range: blacks sit on a green-blue base, whites are cream
  r = P.black[0] + r * (P.white[0] - P.black[0]); g = P.black[1] + g * (P.white[1] - P.black[1]); b = P.black[2] + b * (P.white[2] - P.black[2]);
  // 7 vignette (elliptical, softer at the top so the sky stays open)
  const dx = (u - 0.5) * 1.1, dy = (v - 0.5) * (v > 0.5 ? 1.0 : 0.8), vg = 1 - P.vignette * Math.pow(dx * dx + dy * dy, 1.1) * 2.2;
  r *= vg; g *= vg; b *= vg;
  // 8 grain, strongest in the mids
  const gr = noise * P.grain * (0.35 + 0.65 * (1 - Math.abs(l - 0.45) * 2));
  return [sat01(r + gr), sat01(g + gr * 0.95), sat01(b + gr * 1.05)];
}

export const GRADE_FRAG = /* glsl */`
uniform sampler2D tDiffuse; uniform float time, toe, shoulder, contrast, warm, sat, redBoost, skyShift, olive, grain, vignette, weave, aberration;
uniform vec3 shTint, hiTint, blackPt, whitePt; varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float curveC(float x, float t, float s, float c){ x = (x - 0.42) * c + 0.42; if (x < t * 2.0) x = x * x / (t * 4.0); if (x > s) { float k = 1.0 - s; x = s + k * (1.0 - exp(-(x - s) / k)); } return clamp(x, 0.0, 1.0); }
void main(){
  float f = floor(time * 24.0);                                   // grain and weave step at 24 fps, like film
  vec2 uv = vUv + weave * (vec2(h21(vec2(f, 1.0)), h21(vec2(f, 2.0))) - 0.5);
  vec2 d = uv - 0.5; float e = dot(d, d);
  vec3 c = vec3(texture2D(tDiffuse, uv + d * aberration * e).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d * aberration * e).b);
  c.r += warm; c.b -= warm * 0.8;
  c = vec3(curveC(c.r, toe * 0.9, shoulder + 0.02, contrast), curveC(c.g, toe, shoulder, contrast), curveC(c.b, toe * 1.15, shoulder - 0.02, contrast));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += shTint * (1.0 - l) * (1.0 - l) + hiTint * l * l;
  float bl = clamp((c.b - max(c.r, c.g)) * 4.0, 0.0, 1.0), gn = clamp((c.g - max(c.r, c.b)) * 5.0, 0.0, 1.0), rd = clamp((c.r - max(c.g, c.b)) * 3.0, 0.0, 1.0);
  c.g += bl * skyShift * (c.b - c.g) * 0.5; c.r += gn * olive * (c.g - c.r) * 0.5; c.g -= gn * olive * 0.03;
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float s = sat * (1.0 - 0.35 * pow(abs(l - 0.5) * 2.0, 2.0)) + rd * redBoost;
  c = mix(vec3(l), c, s);
  c = blackPt + c * (whitePt - blackPt);
  vec2 q = vec2((vUv.x - 0.5) * 1.1, (vUv.y - 0.5) * (vUv.y < 0.5 ? 1.0 : 0.8));     // GL v is up: keep the sky (top) more open
  c *= 1.0 - vignette * pow(dot(q, q), 1.1) * 2.2;
  vec2 gp = floor(gl_FragCoord.xy / 1.5);                         // grain clumps of ~1.5 px
  float n = (h21(gp + f * 17.0) + h21(gp * 1.7 + f * 31.0) - 1.0);
  c += n * grain * (0.35 + 0.65 * (1.0 - abs(l - 0.45) * 2.0)) * vec3(1.0, 0.95, 1.05);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
/** Uniform values for GRADE_FRAG from a preset (weave and aberration have fixed defaults). */
export function gradeUniforms(P) {
  return { toe: P.toe, shoulder: P.shoulder, contrast: P.contrast, warm: P.warm, sat: P.sat, redBoost: P.redBoost, skyShift: P.skyShift, olive: P.olive, grain: P.grain, vignette: P.vignette, weave: 0.0006, aberration: 0.006, shTint: P.shTint, hiTint: P.hiTint, blackPt: P.black, whitePt: P.white };
}
