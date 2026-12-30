// The building kit: real street fronts, built in code bay by bay and floor by
// floor, for the real footprints near the car. Every opening is cut through
// the wall with its reveal, and holds glass, shutters, a grille or a door.
// Around them: sills, chajjas (sunshades), pilasters, string courses,
// cornices, parapets and tiled eaves. In front of them: balconies of the
// family's own kind (chawl galleries with cast-iron railings, carved wooden
// balconies, Deco eyebrows and ship rails), drainpipes, the odd AC box,
// laundry and pots. Which family, how many floors, what colour and how worn
// come from the design stream's district dress (src/design/districts.js),
// seeded per building, so no two neighbours match.
import * as THREE from 'three';
import { sodiumPatch } from './sodium.js';
import { makeKit } from './kitgeo.js';
import { rng } from './util.js';

export const { K, KitBuilder, buildFront } = makeKit(THREE);

// builds fronts in a worker thread when it can, so the frames don't stall; on the main thread if not
export class KitWorker {
  constructor() {
    this.n = 0; this.wait = new Map(); this.ok = false;
    try {
      this.w = new Worker(new URL('./kitworker.js', import.meta.url), { type: 'module' });
      this.w.onmessage = (e) => { const m = e.data; if (m.ready) { this.ok = true; return; } const cb = this.wait.get(m.id); this.wait.delete(m.id); if (cb) cb(m.a); };
      this.w.onerror = () => { this.ok = false; this.w = null; for (const [id, cb] of this.wait) cb(null); this.wait.clear(); };
      this.w.postMessage({ three: import.meta.resolve('three'), kitgeo: new URL('./kitgeo.js', import.meta.url).href });
    } catch (e) { this.w = null; }
  }
  build(specs) {
    if (this.w && this.ok) return new Promise((res) => { const id = ++this.n; this.wait.set(id, (a) => res(a || this.local(specs))); this.w.postMessage({ id, specs }); });
    return Promise.resolve(this.local(specs));
  }
  local(specs) { const B = new KitBuilder(); for (const s of specs) buildFront(B, s, rng(s.id * 7 + 1)); return B.arrays(); }
}
export function geometryFrom(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(a.C, 3)); g.setAttribute('kuv', new THREE.BufferAttribute(a.U, 2)); g.setAttribute('kit', new THREE.BufferAttribute(a.A, 3));
  g.computeBoundingSphere(); return g;
}

// kinds of surface: the kit material draws each one differently
// one material for the whole kit: each kind of surface drawn by the shader, weathering in wall metres,
// cut-out patterns for railings, jali and grilles, glass that reflects the street and glows at night
export function kitMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sodiumPatch(sh); sh.uniforms.night = U.night; sh.uniforms.wet = U.wet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kuv; attribute vec3 kit; varying vec2 vKuv; varying vec3 vKit; varying vec3 vKw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKuv = kuv; vKit = kit; vKw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float night, wet; varying vec2 vKuv; varying vec3 vKit; varying vec3 vKw;
      float kh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1, 0)), f.x), mix(kh(i + vec2(0, 1)), kh(i + vec2(1, 1)), f.x), f.y); }
      float kf(vec2 p) { return kn(p) * .5 + kn(p * 2.03) * .25 + kn(p * 4.1) * .125; }`)
      .replace('#include <map_fragment>', `
        float kind = floor(vKit.x + 0.5), kage = vKit.y, klit = vKit.z;
        vec2 q = vKuv; float kr = 0.9, km = 0.0; vec3 kglow = vec3(0.0);
        // cut-out patterns: cast-iron railings, wooden jali, ship rails, window grilles
        if (kind == 7.0) { float bar = step(abs(fract(q.x / 0.12) - 0.5) * 0.12, 0.011); float rails = step(q.y, 0.06) + step(0.9, q.y) + step(abs(q.y - 0.55), 0.018);
          vec2 c = vec2(fract(q.x / 0.24) - 0.5, (q.y - 0.73) / 0.24); float ring = step(abs(length(c) - 0.32), 0.06) * step(abs(q.y - 0.73), 0.12);
          if (bar + rails + ring < 0.5) discard; kr = 0.55; km = 0.4; }
        if (kind == 8.0) { float a = abs(fract((q.x + q.y) / 0.16) - 0.5), b = abs(fract((q.x - q.y) / 0.16) - 0.5); float edge = step(q.y, 0.06) + step(fract(q.x / 0.9), 0.06);
          if (a > 0.14 && b > 0.14 && edge < 0.5) discard; diffuseColor.rgb *= 0.85 + 0.3 * kn(q * vec2(3.0, 40.0)); kr = 0.7; }
        if (kind == 9.0) { float t = step(abs(q.y - 0.32), 0.025) + step(abs(q.y - 0.62), 0.025) + step(0.93, q.y) + step(abs(fract(q.x / 1.3) - 0.5) * 1.3, 0.03);
          if (t < 0.5) discard; kr = 0.35; km = 0.6; }
        if (kind == 10.0) { float t = step(abs(fract(q.x / 0.13) - 0.5) * 0.13, 0.008) + step(abs(fract(q.y / 0.45) - 0.5) * 0.45, 0.012);
          if (t < 0.5) discard; kr = 0.6; km = 0.4; }
        if (kind == 1.0) { float s = smoothstep(0.0, 0.5, abs(fract(q.y / 0.055) - 0.5)); diffuseColor.rgb *= 0.62 + 0.38 * s; diffuseColor.rgb *= 0.9 + 0.2 * kn(q * 3.0 + kage * 9.0); kr = 0.75; }
        if (kind == 2.0) { // glass in painted wooden frames, glazing bars every half metre; at night the lit rooms behind it
          vec2 g = abs(fract(q / vec2(0.5, 0.55)) - 0.5) * vec2(0.5, 0.55); float bar = step(min(g.x, g.y), 0.022) + step(q.x, 0.04) + step(q.y, 0.04);
          float isBar = clamp(bar, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.5, 0.42), isBar);
          kr = mix(0.06, 0.7, isBar);
          if (klit > 0.5) { vec3 lc = klit > 1.5 ? vec3(0.75, 0.95, 0.85) : vec3(1.0, 0.66, 0.36);
            float curtain = step(0.45, kn(floor(vKw.xz * 0.7) + floor(vKw.y / 3.0) * 7.0));
            vec3 cc = vec3(kh(floor(vKw.xz)), kh(floor(vKw.xz) + 3.1), kh(floor(vKw.xz) + 7.7)) * 0.6 + 0.3;
            kglow = lc * mix(vec3(1.0), cc, curtain * 0.8) * (1.0 - isBar) * night * 1.6; }
        }
        if (kind == 3.0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.35, 0.2, 0.12), kn(q * vec2(2.0, 6.0) + kage * 5.0) * 0.5 * kage); kr = 0.55; km = 0.45; }
        if (kind == 4.0) { diffuseColor.rgb *= 0.8 + 0.35 * kn(vec2(q.x * 30.0, q.y * 2.0)); kr = 0.65; }
        if (kind == 5.0) { kr = 0.95; }
        if (kind == 6.0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.26, 0.16), smoothstep(0.55, 0.85, kf(q * 2.0 + kage * 3.0)) * kage); kr = 0.5; km = 0.35; }
        if (kind == 11.0) { float row = fract(q.y / 0.22); float tile = fract(q.x / 0.24 + floor(q.y / 0.22) * 0.5);
          diffuseColor.rgb *= (0.7 + 0.3 * smoothstep(0.0, 0.25, row)) * (0.85 + 0.25 * kh(floor(vec2(q.x / 0.24 + floor(q.y / 0.22) * 0.5, q.y / 0.22)))) * (0.9 + 0.1 * smoothstep(0.0, 0.1, abs(tile - 0.5)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.22, 0.18), smoothstep(0.5, 0.8, kf(q * 0.8)) * 0.5); kr = 0.8; }
        if (kind == 0.0 || kind == 12.0) { // plaster and stone: blotches, rain streaks, damp low down, bleaching high up, fine render texture
          float blot = kf(q * vec2(0.45, 0.3) + kage * 11.0);
          float streak = smoothstep(0.55, 0.95, kn(vec2(q.x * 4.5, q.y * 0.18 + kage * 7.0)));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.58, 0.53), clamp(blot * 0.6 * kage + streak * 0.55 * kage, 0.0, 0.85));
          float damp = 1.0 - smoothstep(0.3, 1.1, vKw.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.45, 0.36), damp * kage);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.08, clamp((vKw.y - 6.0) / 30.0, 0.0, 0.25));
          diffuseColor.rgb *= 0.9 + 0.2 * kn(q * 9.0);
          if (kind == 12.0) { vec2 bq = vec2(q.x / 0.6 + floor(q.y / 0.32) * 0.5, q.y / 0.32); vec2 j = abs(fract(bq) - 0.5); diffuseColor.rgb *= (1.0 - 0.2 * max(step(0.47, j.x), step(0.44, j.y))) * (0.92 + 0.12 * kh(floor(bq))); } // ashlar courses: thin mortar joints, each block its own tone
        }
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = kr; roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.35), wet * 0.6);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = km;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kglow;');
  };
  m.customProgramCacheKey = () => 'citykit';
  return m;
}

// a depth material for shadows that honours the cut-outs, so railings cast lace-like shadows
export function kitDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kuv; attribute vec3 kit; varying vec2 vKuv; varying vec3 vKit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKuv = kuv; vKit = kit;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKuv; varying vec3 vKit;')
      .replace('void main() {', `void main() {
        float kind = floor(vKit.x + 0.5); vec2 q = vKuv;
        if (kind == 7.0) { float bar = step(abs(fract(q.x / 0.12) - 0.5) * 0.12, 0.011); float rails = step(q.y, 0.06) + step(0.9, q.y) + step(abs(q.y - 0.55), 0.018); if (bar + rails < 0.5) discard; }
        if (kind == 8.0) { float a = abs(fract((q.x + q.y) / 0.16) - 0.5), b = abs(fract((q.x - q.y) / 0.16) - 0.5); if (a > 0.14 && b > 0.14) discard; }
        if (kind == 9.0) { float t = step(abs(q.y - 0.32), 0.025) + step(abs(q.y - 0.62), 0.025) + step(0.93, q.y); if (t < 0.5) discard; }
        if (kind == 10.0) { float t = step(abs(fract(q.x / 0.13) - 0.5) * 0.13, 0.008) + step(abs(fract(q.y / 0.45) - 0.5) * 0.45, 0.012); if (t < 0.5) discard; }
        if (kind == 2.0) discard; // glass lets the sun in
      `);
  };
  m.customProgramCacheKey = () => 'citykitdepth';
  return m;
}
