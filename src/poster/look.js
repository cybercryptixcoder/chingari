// The look: every surface is a solid painted colour. A face only changes tone by which way it faces (front, side, top,
// underside), the way a sign painter picks one flat shade per plane. Light is a gradient laid over the whole picture
// afterwards; ink lines are drawn wherever colour or depth breaks; then the image is printed on worn enamelled metal.
import * as THREE from 'three';
// Every colour in this scene is a painted sRGB value used as is (the set's vertex colours are stored that way too),
// so hex colours must not be converted to linear: that made the sky and the cream car darker and more yellow.
THREE.ColorManagement.enabled = false;

// ---- palette picked from the north-star image (to be replaced by the design stream's spec) ----
export const PAL = {
  ink: 0x2A1A14,
  sky: [0x5878AB, 0x7C74A8, 0xAC729B, 0xE1705F, 0xF39032, 0xF7A93A],
  walls: [0xf0c23a, 0x2fb7c4, 0xe6604a, 0x6cc6a0, 0xf28c3a, 0xd94d5a, 0x4a8fd6, 0xb98ad0, 0xf3d9a0, 0x9ad04f, 0xe9a3b0, 0xc9b28a, 0x3fa58c, 0xf5e6c4, 0xd77a2f],
  wood: [0x7a3d1f, 0x9b5224, 0x5e2e18, 0xb0662c],
  roofTile: [0xc8452c, 0xb4382a, 0xd65a36],
  roofTin: [0x8d9aa3, 0x7b858c, 0xa0aab0, 0x9c6a4a],
  trim: [0xf7f0dc, 0x2b6fb3, 0x1f8a5a, 0xc0392b, 0xf3c13a],
  cloth: [0xe8413c, 0xf6c445, 0x3d8bd8, 0x3fbf7f, 0xf07ab4, 0xff8a2a, 0x8e5bd6, 0xffffff, 0x2ec4c4],
  road: 0x8c7f86, kerb: 0xb7a99a, steel: 0x8a9298, steelDark: 0x5f676d,
  trainYellow: 0xf2cf4a, trainMaroon: 0xa3242c, trainGrey: 0xb9bcbd,
};

// one shared shader for every painted surface. Colour comes from vertex colours (so whole streets can be merged into a
// few meshes), the facing tone from the screen-space derivative of the position (flat per face, no smoothing), and
// a 'glow' attribute marks lit things (bulbs, shop interiors, train windows) that ignore the facing tone.
const vs = /* glsl */`
attribute vec3 color; attribute float glow; attribute float tone;
#ifdef USE_SWAY
uniform float uTime;
#endif
varying vec3 vCol; varying float vGlow; varying float vTone; varying vec3 vWorld; varying vec3 vView;
#ifdef USE_MAP
varying vec2 vUv;
#endif
void main(){
  vCol = color; vGlow = glow; vTone = tone;
  #ifdef USE_MAP
  vUv = uv;
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0);
  #ifdef USE_SWAY
  // laundry and bunting stir in the evening breeze: a slow drift with a quicker flutter, each piece on its own phase
  float ph = w.x * 0.37 + w.z * 0.23;
  w.x += sin(uTime * 1.1 + ph) * 0.07 + sin(uTime * 3.7 + ph * 2.0) * 0.02;
  w.z += sin(uTime * 1.6 + ph * 1.3) * 0.10;
  #endif
  vWorld = w.xyz;
  vec4 mv = viewMatrix * w; vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const fs = /* glsl */`
precision highp float;
varying vec3 vCol; varying float vGlow; varying float vTone; varying vec3 vWorld; varying vec3 vView;
uniform vec3 uHaze; uniform float uHazeNear, uHazeFar, uTime; uniform vec3 uDark; uniform float uGlowGain; uniform vec3 uTint; uniform float uTintAmt, uLitFrac;
#ifdef USE_MAP
uniform sampler2D map; varying vec2 vUv;
#endif
void main(){
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  // one flat tone per plane: tops brightest, fronts full, sides a step down, undersides two steps down
  float t = 1.0;
  if (n.y > 0.55) t = 1.05; else if (n.y < -0.55) t = 0.66; else if (abs(n.x) > abs(n.z) * 1.1) t = 0.84;
  t = mix(1.0, t, vTone);
  vec3 c = vCol;
  #ifdef USE_MAP
  vec4 tx = texture2D(map, vUv); c *= tx.rgb;
  if (tx.a < 0.5) discard;
  #endif
  float lit = vGlow;
  if (vGlow > 0.5) {   // by day most lamps are off; at dusk they come on one by one, each at its own moment
    float hb0 = fract(sin(dot(floor(vWorld * 1.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    lit = vGlow * step(hb0, uLitFrac);
  }
  c = mix(c * t * (1.0 - (vGlow - lit) * 0.45), c, lit);
  if (lit > 0.5) {   // lit things breathe: every bulb on its own phase, and now and then one stutters on a loose wire
    float hb = fract(sin(dot(floor(vWorld * 1.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    // lamps burn steady (his note Dec 30: the blanket flicker read as senseless). The one exception is a rare failing tube,
    // about one lamp in two hundred, which drops out for a moment every several seconds, each on its own beat
    float fl = 1.0;
    if (hb > 0.995) fl = 1.0 - 0.45 * step(0.93, fract(uTime * 0.13 + hb * 17.0)) * step(0.5, fract(uTime * 6.0));
    c *= fl;
  }
  vec3 lc = min(c * uGlowGain, vec3(1.0));
  lc = mix(lc, lc * vec3(1.0, 0.8, 0.52), uTintAmt * 1.6);   // at night lamplight is warm amber, so pale lit interiors never read white
  if (uTintAmt > 0.2 && lit > 0.5 && vWorld.y > 5.0) {        // two or three windows up the hill flicker blue with a television
    float tv = fract(sin(dot(floor(vWorld * 1.5), vec3(39.3468, 11.135, 83.155))) * 43758.5453);
    if (tv > 0.93) lc = vec3(0.42, 0.58, 1.0) * (0.8 + 0.12 * sin(uTime * 0.9 + tv * 9.0) + 0.08 * sin(uTime * 2.3 + tv * 4.0));   // a television's soft, slow change of light
  }
  c = mix(mix(c * uDark, uTint, uTintAmt), lc, lit);   // the hour: unlit paint keeps its hue, tinted toward the hour's dusk; lit things glow by the hour's gain, capped so nothing washes to white
  // distance haze toward the evening air, in steps, so far layers stay flat colour fields too
  float d = length(vView);
  float h = clamp((d - uHazeNear) / (uHazeFar - uHazeNear), 0.0, 1.0);
  h = floor(h * 5.0 + 0.5) / 5.0 * 0.55;
  c = mix(c, uHaze, h * (1.0 - vGlow * 0.7));
  #ifdef USE_MAP
  gl_FragColor = vec4(c, 0.5);   // alpha marks painted lettering: the ink pass leaves its colour edges alone
  #else
  gl_FragColor = vec4(c, 1.0);
  #endif
}`;
export const hazeUniforms = { uHaze: { value: new THREE.Color(0xf0a070) }, uHazeNear: { value: 30 }, uHazeFar: { value: 140 }, uTime: { value: 0 },
  uDark: { value: new THREE.Vector3(1, 1, 1) }, uGlowGain: { value: 1 }, uTint: { value: new THREE.Color(0x2a2f6b) }, uTintAmt: { value: 0 }, uLitFrac: { value: 1 } };   // the hour of day: paint darkened toward night, lit things brighter
const toonFS = /* glsl */`
precision highp float;
uniform vec3 uColor; uniform float uGlow; uniform vec3 uHaze; uniform float uHazeNear, uHazeFar, uTime; uniform vec3 uDark; uniform float uGlowGain; uniform vec3 uTint; uniform float uTintAmt;
varying vec3 vN; varying vec3 vView;
void main(){
  vec3 n = normalize(vN); vec3 L = normalize(vec3(-0.35, 0.75, 0.55));
  float d = dot(n, L);
  float t = d > 0.35 ? 1.0 : d > -0.15 ? 0.86 : 0.7;          // three painted bands, hard edges
  if (n.y < -0.6) t = 0.6;
  vec3 c = mix(uColor * t, uColor, uGlow);
  c = mix(mix(c * uDark, uTint, uTintAmt), min(c * uGlowGain, vec3(1.0)), uGlow);
  float dist = length(vView); float h = clamp((dist - uHazeNear) / (uHazeFar - uHazeNear), 0.0, 1.0);
  c = mix(c, uHaze, floor(h * 5.0 + 0.5) / 5.0 * 0.55);
  gl_FragColor = vec4(c, 1.0);
}`;
const toonVS = /* glsl */`
varying vec3 vN; varying vec3 vView;
void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = mv.xyz; gl_Position = projectionMatrix * mv; }`;
export function toonMaterial(color, glow = 0) {
  return new THREE.ShaderMaterial({ vertexShader: toonVS, fragmentShader: toonFS, uniforms: { ...hazeUniforms, uColor: { value: new THREE.Color(color) }, uGlow: { value: glow } } });
}
export function paintMaterial(opts = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...hazeUniforms, map: { value: opts.map || null } }, side: opts.side ?? THREE.FrontSide });
  m.defines = {}; if (opts.map) m.defines.USE_MAP = ''; if (opts.sway) m.defines.USE_SWAY = '';
  m.extensions = { derivatives: true };
  return m;
}

// ---- geometry helpers: everything is built as plain geometry carrying color + glow attributes, then merged ----
export function tint(geo, color, glow = 0, tone = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count;
  const c = new THREE.Color(color); const col = new Float32Array(n * 3), gl = new Float32Array(n), tn = new Float32Array(n);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; gl[i] = glow; tn[i] = tone; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); g.setAttribute('tone', new THREE.BufferAttribute(tn, 1));
  g.deleteAttribute('normal'); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
export class Bucket {        // collects coloured pieces and merges them into one mesh
  constructor() { this.geos = []; }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, glow = 0) {
    const g = tint(geo, color, glow);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z); this.geos.push(g); return g;
  }
  box(w, h, d, color, x, y, z, ry = 0, glow = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, ry, glow); }
  // a box whose faces are each painted a chosen colour: {front, side, top, under} (front also paints the back)
  pbox(w, h, d, c, x, y, z, ry = 0, glow = 0) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); const n = g.attributes.position.count;
    const col = new Float32Array(n * 3), gl = new Float32Array(n), tn = new Float32Array(n);
    const faces = [c.side ?? c.front, c.side ?? c.front, c.top ?? c.front, c.under ?? c.side ?? c.front, c.front, c.back ?? c.front];
    for (let f = 0; f < 6; f++) { const cc = new THREE.Color(faces[f]); for (let k = 0; k < 6; k++) { const i = f * 6 + k; col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; gl[i] = glow; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); g.setAttribute('tone', new THREE.BufferAttribute(tn, 1));
    g.deleteAttribute('normal'); if (ry) g.rotateY(ry); g.translate(x, y, z); this.geos.push(g); return g;
  }
  push(g) { this.geos.push(g); }
  mesh(mat) {
    if (!this.geos.length) return new THREE.Group();
    const merged = mergeAll(this.geos); this.geos = [];
    return new THREE.Mesh(merged, mat);
  }
}
export function mergeAll(geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), glow = new Float32Array(n), uv = new Float32Array(n * 2), tone = new Float32Array(n);
  let o = 0;
  for (const g of geos) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); col.set(g.attributes.color.array, o * 3); glow.set(g.attributes.glow.array, o); tone.set(g.attributes.tone.array, o);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('glow', new THREE.BufferAttribute(glow, 1)); out.setAttribute('tone', new THREE.BufferAttribute(tone, 1)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}

// ---- the picture pass: ink lines, the light gradient, and the enamel plate ----
const postVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const postFS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor, tDepth; uniform vec2 uRes; uniform float uNear, uFar, uTime, uInk; uniform vec2 uShake;
uniform vec3 uSkyA, uSkyB, uSkyC, uSkyD, uSkyE, uSkyF; uniform float uSkyLine, uSkyShift;
uniform vec3 uCloud, uWashLo, uWashHi, uDust; uniform float uDustAmt, uStars, uSide;
uniform vec4 uGlowP[11]; uniform vec3 uGlowC[11];
float lin(float z){ float n = uNear, f = uFar; return (2.0 * n) / (f + n - (z * 2.0 - 1.0) * (f - n)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 sky(vec2 p){            // the painted sky: orange dominant over the rooftops, through coral and violet to blue
  float y = p.y + uSkyShift; p.y = y;      // when the camera looks up (the opening), the painted sky turns with it
  float t = clamp((y - uSkyLine) / (0.985 - uSkyLine), 0.0, 1.0);
  vec3 c = mix(uSkyF, uSkyE, smoothstep(0.08, 0.3, t));
  c = mix(c, uSkyD, smoothstep(0.3, 0.5, t));
  c = mix(c, uSkyC, smoothstep(0.48, 0.66, t));
  c = mix(c, uSkyB, smoothstep(0.64, 0.82, t));
  c = mix(c, uSkyA, smoothstep(0.8, 1.0, t));
  // one flat coral dusk cloud streak on the left, and a thinner one under it (solid, hard-edged, like a painted sign)
  float w1 = 0.86 + 0.006 * sin(p.x * 23.0) + 0.004 * sin(p.x * 61.0);
  float k1 = step(abs(y - w1), 0.0075 * smoothstep(0.03, 0.12, p.x) * smoothstep(0.5, 0.36, p.x));
  float w2 = 0.835 + 0.004 * sin(p.x * 31.0 + 1.0);
  float k2 = step(abs(y - w2), 0.0045 * smoothstep(0.12, 0.2, p.x) * smoothstep(0.42, 0.3, p.x));
  c = mix(c, uCloud, max(k1, k2));
  // at night a few stars, hard little dots, thinning toward the rooftops
  if (uStars > 0.0) { vec2 sg = floor(p * vec2(120.0, 210.0)); float st = step(0.9965, fract(sin(dot(sg, vec2(12.9898, 78.233))) * 43758.5453));
    c = mix(c, vec3(1.0, 0.95, 0.82), st * uStars * smoothstep(0.15, 0.6, t) * (0.7 + 0.3 * hash(sg)));   // stars hold still
    // and a moon: a flat cream disc, high on the right
    vec2 md = (p - vec2(0.78, 0.9 - uSkyShift)) * vec2(0.5625, 1.0); c = mix(c, vec3(0.98, 0.93, 0.78), smoothstep(0.0215, 0.02, length(md)) * uStars); }
  return c;
}
void main(){
  // the train's rumble shakes the finished picture by whole pixels, never the camera: moving the camera re-draws every
  // edge and depth line differently each frame, which made the shop interiors seethe while the train passed
  vec2 px = 1.0 / uRes; vec2 uv = vUv + uShake * px;
  float zr = texture2D(tDepth, uv).r; bool isSky = zr > 0.99999;
  vec3 col = isSky ? sky(uv) : texture2D(tColor, uv).rgb;
  // ink: where the flat colour changes, or depth jumps, draw a dark line about 1.5 px wide
  float e = 0.0; float d0 = lin(zr);
  vec4 c0a = texture2D(tColor, uv); vec3 c0 = c0a.rgb; bool lettered = c0a.a < 0.75;
  for (int i = 0; i < 4; i++) {
    vec2 o = (i == 0 ? vec2(1,0) : i == 1 ? vec2(-1,0) : i == 2 ? vec2(0,1) : vec2(0,-1)) * px * uInk;
    float zi = texture2D(tDepth, uv + o).r; float di = lin(zi);
    vec4 cia = texture2D(tColor, uv + o); vec3 ci = cia.rgb;
    bool si = zi > 0.99999;
    if (si != isSky) e = 1.0;
    else if (!isSky) {
      if (!lettered && cia.a > 0.75) e = max(e, smoothstep(0.035, 0.09, length(ci - c0)));
      e = max(e, smoothstep(0.012, 0.03, abs(di - d0) / max(d0, 1e-4)));
    }
  }
  float far = smoothstep(0.08, 0.5, d0);
  col = mix(col, vec3(0.165, 0.102, 0.078), e * (1.0 - far * 0.55) * 0.9);     // warm sign-painter's ink, #2A1A14
  if (!isSky) col = mix(col, uDust, smoothstep(0.05, 0.3, d0) * uDustAmt); // dusty evening air down the deep street
  // the light: a warm evening wash, stronger low in the frame, cooler at the top
  if (!isSky) {
    float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, 1.18);        // poster pop: richer pigment
    col *= mix(uWashLo, uWashHi, smoothstep(0.2, 0.9, uv.y));
    col = mix(col, col * vec3(1.12, 1.02, 0.78), uSide * smoothstep(0.75, 0.0, uv.x));   // morning: soft gold light from the left (#F4D08A) // the evening wash from behind the hill
  }
  // pressed tin: the picture is embossed into the metal, so every edge catches light on its upper left and shadow below right
  {
    vec2 eo = px * uInk * 1.5;
    float la = dot(texture2D(tColor, uv - vec2(eo.x, -eo.y)).rgb, vec3(0.333)), lb = dot(texture2D(tColor, uv + vec2(eo.x, -eo.y)).rgb, vec3(0.333));
    float relief = clamp((la - lb) * 0.6, -0.12, 0.12);
    if (isSky) relief = 0.0;
    col += relief;
  }
  // light that is added on top of the paint: the spark, the train's lamps
  for (int i = 0; i < 11; i++) {
    vec4 g = uGlowP[i]; if (g.w <= 0.0) continue;
    vec2 dd = (uv - g.xy) * vec2(uRes.x / uRes.y, 1.0); float r = length(dd) / g.z;
    col += uGlowC[i] * g.w * (exp(-r * r * 1.6) * 0.8 + exp(-r * 7.0) * 1.2);
    if (i == 0) {   // the spark: a white core and jagged blue-white strands crackling out from the contact
      float an = atan(dd.y, dd.x);
      float strand = pow(abs(sin(an * 4.0 + floor(uTime * 24.0) * 1.7 + sin(r * 5.0) * 0.45)), 140.0) * smoothstep(1.9, 0.6, r);
      col += g.w * (vec3(0.875, 0.965, 1.0) * strand * 1.4 + vec3(1.0) * smoothstep(0.7, 0.0, r) * 1.2);
    }
  }
  // enamel on metal: a faint pressed grain, a slight emboss, and rust and chips gathering toward the plate's edges
  float g = noise(uv * uRes * 0.55) - 0.5; col += g * 0.035;
  col += (noise(vec2(uv.x * 4.0, uv.y * uRes.y * 0.45)) - 0.5) * 0.045;     // brushed-metal grain, running across the plate
  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float rust = fbm(uv * vec2(9.0, 16.0) + 3.1) * 0.55 + (0.12 - min(edge, 0.12)) * 5.0;
  float r1 = smoothstep(0.78, 0.92, rust);
  col = mix(col, mix(vec3(0.55, 0.30, 0.14), vec3(0.36, 0.18, 0.09), noise(uv * uRes * 0.2)), r1 * 0.85);
  float stain = fbm(uv * vec2(3.0, 5.0) + 11.0); col *= 1.0 - smoothstep(0.55, 0.85, stain) * 0.12;
  float sc = smoothstep(0.985, 1.0, noise(vec2(uv.x * 900.0, uv.y * 7.0))) * 0.25; col = mix(col, vec3(0.93, 0.88, 0.78), sc * (1.0 - r1));
  gl_FragColor = vec4(col, 1.0);
}`;
export class Picture {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 0 });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4); this.rt.depthTexture.type = THREE.UnsignedIntType;
    const sky = PAL.sky.map((c) => new THREE.Color(c));
    this.mat = new THREE.ShaderMaterial({ vertexShader: postVS, fragmentShader: postFS, depthTest: false, depthWrite: false, uniforms: {
      tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, uRes: { value: new THREE.Vector2() },
      uNear: { value: 0.3 }, uFar: { value: 400 }, uTime: { value: 0 }, uShake: { value: new THREE.Vector2() }, uInk: { value: 1.4 },
      uSkyA: { value: sky[0] }, uSkyB: { value: sky[1] }, uSkyC: { value: sky[2] }, uSkyD: { value: sky[3] }, uSkyE: { value: sky[4] }, uSkyF: { value: sky[5] }, uSkyLine: { value: 0.70 }, uSkyShift: { value: 0 },
      uCloud: { value: new THREE.Color(0.910, 0.502, 0.416) }, uWashLo: { value: new THREE.Vector3(1.08, 0.99, 0.90) }, uWashHi: { value: new THREE.Vector3(1.0, 0.95, 0.98) },
      uDust: { value: new THREE.Color(0.91, 0.72, 0.44) }, uDustAmt: { value: 0.16 }, uStars: { value: 0 }, uSide: { value: 0 },
    } });
    this.mat.uniforms.uGlowP = { value: Array.from({ length: 11 }, () => new THREE.Vector4()) };
    this.mat.uniforms.uGlowC = { value: Array.from({ length: 11 }, () => new THREE.Color()) };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  setSize(w, h) { this.rt.setSize(w, h); this.mat.uniforms.uRes.value.set(w, h); this.mat.uniforms.uInk.value = Math.max(1, h / 1250); }
  render(scene, camera, t) {
    this.mat.uniforms.uNear.value = camera.near; this.mat.uniforms.uFar.value = camera.far; this.mat.uniforms.uTime.value = t;
    this.r.setRenderTarget(this.rt); this.r.render(scene, camera);
    this.r.setRenderTarget(null); this.r.render(this.qs, this.qc);
  }
}
