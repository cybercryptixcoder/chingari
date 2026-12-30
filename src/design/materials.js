// Weathered surface materials for a 1980s Bombay street. Each generator draws
// three maps into canvases of the same size: albedo (colour), rough (grey,
// white = rough) and height (grey, white = raised). heightToNormal() turns a
// height map into a tangent-space normal map for MeshStandardMaterial.
// All tile seamlessly (noise wraps at the tile edge). Scale notes give the
// real-world size one tile should cover, so the texel density stays even.
import { rng } from './rng.js';
import { mix, hexToRgb } from './palettes.js';
import { makeCanvas } from './paint.js';

// ---- wrapping value noise ----
function noise2(seed, period) {
  const r = rng(seed), P = period, g = new Float32Array(P * P).map(() => r());
  const at = (i, j) => g[((j % P + P) % P) * P + ((i % P + P) % P)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy; };
}
function fbm(seed, base, oct = 5) { const ns = Array.from({ length: oct }, (_, k) => noise2(seed + k * 101, base << k));
  return (u, v) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < oct; k++) { s += ns[k](u * (base << k), v * (base << k)) * a; t += a; a *= 0.5; } return s / t; }; }

function maps(S) { const mk = () => { const c = makeCanvas(S, S); return { c, g: c.getContext('2d'), d: null }; }; return { albedo: mk(), rough: mk(), height: mk() }; }
function paint(M, S, fn) {
  const A = M.albedo.g.createImageData(S, S), R = M.rough.g.createImageData(S, S), H = M.height.g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, o = fn(x / S, y / S, x, y);
    A.data[i] = o.c[0]; A.data[i + 1] = o.c[1]; A.data[i + 2] = o.c[2]; A.data[i + 3] = 255;
    R.data[i] = R.data[i + 1] = R.data[i + 2] = o.r * 255; R.data[i + 3] = 255; H.data[i] = H.data[i + 1] = H.data[i + 2] = o.h * 255; H.data[i + 3] = 255; }
  M.albedo.g.putImageData(A, 0, 0); M.rough.g.putImageData(R, 0, 0); M.height.g.putImageData(H, 0, 0);
  return { albedo: M.albedo.c, rough: M.rough.c, height: M.height.c };
}
const lerpC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** Lime-washed plaster wall: wash colour over grey render, damp band at the base, rain streaks under the top, spalls showing brick. Tile = 3 m x 3 m. */
export function plaster(S = 512, o = {}) {
  const wash = hexToRgb(o.wash || '#E9D9B0'), render = hexToRgb('#9E978A'), brick = hexToRgb('#8E4430'), damp = hexToRgb('#4E5240'), soot = hexToRgb('#3A3530');
  const big = fbm((o.seed ?? 1) * 7, 3), mid = fbm((o.seed ?? 1) * 7 + 1, 8), fine = fbm((o.seed ?? 1) * 7 + 2, 32, 3), streak = noise2((o.seed ?? 1) * 7 + 3, 48);
  return paint(maps(S), S, (u, v) => {
    const n = big(u, v), m = mid(u, v), f = fine(u, v);
    let c = lerpC(wash, render, sm(0.55, 0.75, n * 0.7 + m * 0.5) * (o.age ?? 0.6));      // wash worn through to render
    const st = Math.pow(streak(u * 48, v * 3), 3) * sm(0.0, 0.5, 1 - v) * 1.4;             // rain streaks run down from the top
    c = lerpC(c, soot, st * 0.5 * (o.age ?? 0.6));
    const dampH = 0.82 + (m - 0.5) * 0.12; c = lerpC(c, damp, sm(dampH, 0.98, v) * 0.7);   // rising damp, green-black at the foot
    const spall = sm(0.70, 0.73, n * 0.5 + m * 0.6) * (o.age ?? 0.6);                     // plaster fallen away: brick beneath
    const brickRow = Math.floor(v * 40), mortar = ((v * 40) % 1 < 0.15) || (((u * 13 + (brickRow % 2) * 0.5) % 1) < 0.06);
    if (spall > 0.5) c = mortar ? render.map((x) => x * 0.9) : lerpC(brick, damp, f * 0.4);
    c = c.map((x) => x * (0.92 + f * 0.16));
    return { c, r: 0.75 + f * 0.2 - st * 0.1, h: spall > 0.5 ? (mortar ? 0.25 : 0.4) : 0.6 + f * 0.25 + m * 0.1 };
  });
}

/** Dressed basalt / buff-sandstone blocks, as on Fort's Gothic buildings. Tile = 2 m x 2 m (block 0.6 x 0.3 m). */
export function stone(S = 512, o = {}) {
  const base = hexToRgb(o.color || '#C4A777'), dark = hexToRgb('#6F6250'), joint = hexToRgb('#8A8070');
  const f1 = fbm((o.seed ?? 2) * 11, 6), f2 = fbm((o.seed ?? 2) * 11 + 1, 32, 3); const r = rng(o.seed ?? 2);
  const tones = Array.from({ length: 64 }, () => 0.85 + r() * 0.25);
  return paint(maps(S), S, (u, v) => {
    const row = Math.floor(v * 6), cu = u * 3.33 + (row % 2) * 0.5, col = Math.floor(cu), fx = cu - col, fy = v * 6 - row;
    const edge = Math.min(fx, 1 - fx, fy * 0.5, (1 - fy) * 0.5) * 2, isJoint = edge < 0.04;
    const t = tones[(row * 7 + col) % 64], n = f1(u, v), m = f2(u, v);
    let c = base.map((x) => x * t * (0.9 + m * 0.2));
    c = lerpC(c, dark, sm(0.55, 0.85, n) * 0.55 + sm(0.6, 1, v) * 0.2);                  // weather staining, heavier low down
    if (isJoint) c = joint;
    const bevel = sm(0.03, 0.15, edge);
    return { c, r: isJoint ? 0.95 : 0.7 + m * 0.2, h: isJoint ? 0.1 : 0.4 + bevel * 0.4 + m * 0.15 };
  });
}

/** Corrugated galvanised tin with rust running from the fixings and the ridges. Tile = 1 m x 1 m. */
export function tin(S = 512, o = {}) {
  const zinc = hexToRgb('#A9AEAD'), rust = hexToRgb('#8A3E1C'), rustL = hexToRgb('#B8652E'), paintC = o.paint ? hexToRgb(o.paint) : null;
  const f1 = fbm((o.seed ?? 3) * 13, 5), f2 = fbm((o.seed ?? 3) * 13 + 1, 24, 3), drip = noise2((o.seed ?? 3) * 13 + 2, 64);
  return paint(maps(S), S, (u, v) => {
    const wave = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 12), n = f1(u, v), m = f2(u, v);
    let c = paintC ? lerpC(paintC, zinc, sm(0.6, 0.8, n + m * 0.3)) : zinc.map((x) => x * (0.85 + m * 0.2));
    const rs = sm(0.5, 0.8, n * 0.8 + (1 - wave) * 0.3 + Math.pow(drip(u * 64, v * 4), 4) * 0.8) * (o.age ?? 0.7);
    c = lerpC(c, lerpC(rust, rustL, m), rs);
    return { c, r: lerpC([0.35], [0.9], rs)[0] + m * 0.1, h: wave * 0.8 + rs * 0.08 };
  });
}

/** Bombay asphalt: grey-brown aggregate, darker tar patches, cracks, oil in the lane centre, dust at the edges, and a wet mask in the alpha-free 'wet' canvas. Tile = 4 m x 4 m. */
export function asphalt(S = 512, o = {}) {
  const base = hexToRgb('#5E5952'), patch = hexToRgb('#34322F'), dust = hexToRgb('#A8987C'), oil = hexToRgb('#24221F');
  const f1 = fbm((o.seed ?? 4) * 17, 3), f2 = fbm((o.seed ?? 4) * 17 + 1, 10), agg = noise2((o.seed ?? 4) * 17 + 2, 256), cr = fbm((o.seed ?? 4) * 17 + 3, 6, 4);
  const res = paint(maps(S), S, (u, v) => {
    const n = f1(u, v), m = f2(u, v), a = agg(u * 256, v * 256);
    let c = base.map((x) => x * (0.82 + a * 0.36));
    const isPatch = sm(0.62, 0.64, n); c = lerpC(c, patch.map((x) => x * (0.9 + a * 0.2)), isPatch);
    const crack = Math.abs(cr(u, v) - 0.5) < 0.006 + m * 0.004; if (crack && !isPatch) c = c.map((x) => x * 0.45);
    c = lerpC(c, oil, sm(0.55, 0.8, m) * (o.lane ? 0.35 : 0.1));
    c = lerpC(c, dust, sm(0.6, 0.9, 1 - n) * (o.dust ?? 0.3));
    return { c, r: isPatch ? 0.7 : 0.92 - sm(0.55, 0.8, m) * 0.25, h: crack ? 0.1 : 0.5 + a * 0.15 - isPatch * 0.05 };
  });
  // puddle mask: low spots of the broad noise (use to lerp roughness to 0.05 and darken albedo 30% when wet)
  const w = makeCanvas(S, S), wg = w.getContext('2d'), W = wg.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, k = sm(0.30, 0.26, f1(x / S, y / S)) * 255; W.data[i] = W.data[i + 1] = W.data[i + 2] = k; W.data[i + 3] = 255; }
  wg.putImageData(W, 0, 0); res.wet = w; return res;
}

/** Enamel paint on wood or metal (doors, shutters, sign backs): chips show primer, then wood or rust. Tile = 1 m x 1 m. */
export function enamelWear(S = 512, o = {}) {
  const top = hexToRgb(o.color || '#1F6E5C'), primer = hexToRgb(o.primer || '#C25A3A'), under = hexToRgb(o.metal ? '#7A3A1E' : '#8B6A45');
  const f1 = fbm((o.seed ?? 5) * 19, 6), f2 = fbm((o.seed ?? 5) * 19 + 1, 40, 3), grainN = noise2((o.seed ?? 5) * 19 + 2, 128);
  return paint(maps(S), S, (u, v) => {
    const n = f1(u, v), m = f2(u, v), w = o.metal ? 0.5 : grainN(u * 8, v * 128);
    const chip = n * 0.7 + m * 0.4, a = o.age ?? 0.6;
    let c = top.map((x) => x * (0.9 + m * 0.15)), h = 0.7, r = 0.35 + m * 0.2;
    c = lerpC(c, [233, 225, 205], sm(0.2, 0.9, 1 - v) * 0.18 * a);                       // sun chalking toward the top
    if (chip > 0.78 - a * 0.12) { c = primer.map((x) => x * (0.9 + m * 0.2)); h = 0.45; r = 0.8; }
    if (chip > 0.86 - a * 0.12) { c = under.map((x) => x * (0.8 + w * 0.4)); h = 0.3; r = 0.9; }
    return { c, r, h };
  });
}

/** Tangent-space normal map from a height canvas. strength ~ 2-6. */
export function heightToNormal(heightCanvas, strength = 3) {
  const S = heightCanvas.width, T = heightCanvas.height, src = heightCanvas.getContext('2d').getImageData(0, 0, S, T).data;
  const out = makeCanvas(S, T), og = out.getContext('2d'), D = og.createImageData(S, T), h = (x, y) => src[(((y + T) % T) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < T; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * strength, dy = (h(x, y - 1) - h(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    D.data[i] = (dx / l * 0.5 + 0.5) * 255; D.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; D.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; D.data[i + 3] = 255;
  }
  og.putImageData(D, 0, 0); return out;
}

/** Real-world tile sizes in metres, and normal strengths, for UV scaling in the game. */
export const MATERIAL_SCALE = { plaster: { tileM: 3, normal: 2.5 }, stone: { tileM: 2, normal: 4 }, tin: { tileM: 1, normal: 6 }, asphalt: { tileM: 4, normal: 1.5 }, enamelWear: { tileM: 1, normal: 2 } };
