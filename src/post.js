// Post-processing: half-resolution bloom on the HDR frame (neon, sodium lamps,
// lit windows, headlamps, sun glints), then ACES tone mapping, then a colour
// grade that changes with the hour and the weather: warm, smoggy, slightly
// faded film stock by day; teal shadows under orange sodium at night; cooler
// and flatter in the rain. G toggles it all off; ?post=0 starts without it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GRADE_FRAG, gradeFor, gradeUniforms } from './design/grade.js';

// contact shadows: screen-space ambient occlusion from the depth buffer alone (no second scene render),
// darkening the joints where wall meets road, the undersides of ledges and awnings, and the gaps under cars
class AOPass extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.needsSwap = true; this.enabled = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, strength: { value: 1 }, radius: { value: 0.7 }, time: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse, tDepth; uniform mat4 projInv, proj; uniform float strength, radius, time; varying vec2 vUv;
        vec3 viewPos(vec2 uv) { float d = texture2D(tDepth, uv).r; vec4 p = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec4 base = texture2D(tDiffuse, vUv); float d0 = texture2D(tDepth, vUv).r;
          if (d0 >= 0.9999 || strength < 0.001) { gl_FragColor = base; return; }
          vec3 P = viewPos(vUv); vec3 N = normalize(cross(dFdx(P), dFdy(P)));
          float ao = 0.0, a0 = h(gl_FragCoord.xy) * 6.2831;
          for (int i = 0; i < 12; i++) {
            float fi = float(i), r = radius * (0.2 + 0.8 * fract(fi * 0.618 + h(gl_FragCoord.yx)));
            float a = a0 + fi * 2.39996; vec3 dir = vec3(cos(a), sin(a), 0.6 + 0.4 * fract(fi * 0.37));
            vec3 T = normalize(abs(N.y) < 0.9 ? cross(N, vec3(0, 1, 0)) : cross(N, vec3(1, 0, 0))), B = cross(N, T);
            vec3 S = P + (T * dir.x + B * dir.y + N * dir.z) * r;
            vec4 c = proj * vec4(S, 1.0); vec2 suv = c.xy / c.w * 0.5 + 0.5;
            if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
            float sz = viewPos(suv).z;
            ao += step(S.z + 0.03, sz) * smoothstep(0.0, 1.0, radius / abs(P.z - sz));
          }
          ao = 1.0 - ao / 12.0 * strength;
          gl_FragColor = vec4(base.rgb * ao, base.a);
        }` });
    this.quad = new FullScreenQuad(this.mat);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms; u.tDiffuse.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture;
    u.proj.value.copy(this.cam.projectionMatrix); u.projInv.value.copy(this.cam.projectionMatrixInverse);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 },
    lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, gamma: { value: new THREE.Vector3(1, 1, 1) },
    sat: { value: 1 }, contrast: { value: 1 }, fade: { value: 0 }, vignette: { value: 0.3 }, grain: { value: 0.03 },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float time, sat, contrast, fade, vignette, grain;
    uniform vec3 lift, gain, gamma; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;                       // display-space colour after ACES
      c = pow(max(c * gain + lift * (1.0 - c), 0.0), 1.0 / gamma); // lift / gamma / gain per channel
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat);
      c = (c - 0.5) * contrast + 0.5;
      c = mix(c, vec3(0.5, 0.47, 0.42), fade * 0.25) + fade * 0.04;  // faded print: blacks never quite black
      vec2 d = vUv - 0.5; c *= 1.0 - vignette * dot(d, d) * 1.6;
      c += (hash(vUv * 917.0 + fract(time) * 37.0) - 0.5) * grain;   // film grain
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export class Post {
  constructor(renderer, scene, cam, q4 = 4) {
    this.renderer = renderer; this.enabled = true;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q4 });
    rt.depthTexture = new THREE.DepthTexture(size.x, size.y); rt.depthTexture.type = THREE.UnsignedIntType;
    this.composer = new EffectComposer(renderer, rt);
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) if (!t.depthTexture) { t.depthTexture = new THREE.DepthTexture(size.x, size.y); t.depthTexture.type = THREE.UnsignedIntType; }
    this.composer.addPass(new RenderPass(scene, cam));
    this.ao = new AOPass(cam); if (new URLSearchParams(location.search).get('ao') === '1') this.composer.addPass(this.ao); // contact shadows: still being checked, so off unless ?ao=1
    // half-resolution bloom: only what is brighter than white glows
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.3, 0.55, 1.0);
    const dbg = new URLSearchParams(location.search).get('pdbg') || '';
    // keep HDR values finite and sane before the blur, or one overflowing pixel spreads NaN black over the frame
    this.clamp = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: GradeShader.vertexShader,
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = clamp(c.rgb, 0.0, 40.0); if (any(isnan(c.rgb))) c.rgb = vec3(0.0); gl_FragColor = vec4(c.rgb, 1.0); }' });
    if (!dbg.includes('c')) this.composer.addPass(this.clamp);
    // light shafts: bright sky seen between buildings is smeared toward the sun, through the haze
    this.rays = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sunUV: { value: new THREE.Vector2(0.5, 0.5) }, strength: { value: 0 }, tint: { value: new THREE.Color(1, 0.85, 0.6) } },
      vertexShader: GradeShader.vertexShader, fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 sunUV; uniform float strength; uniform vec3 tint; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        if (strength < 0.001) { gl_FragColor = vec4(base, 1.0); return; }
        vec2 d = (sunUV - vUv) / 40.0; vec2 p = vUv + d * h(vUv * 917.0); float w = 1.0, acc = 0.0;
        for (int i = 0; i < 40; i++) { vec3 c = texture2D(tDiffuse, p).rgb; float l = dot(c, vec3(0.3, 0.59, 0.11)); acc += smoothstep(1.4, 3.5, l) * w; w *= 0.965; p += d; }
        gl_FragColor = vec4(base + tint * acc / 40.0 * strength, 1.0);
      }` });
    if (!dbg.includes('r')) this.composer.addPass(this.rays);
    if (!dbg.includes('b')) this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    // the design stream's 1980s film print grade (docs/design/CINEMATIC.md): warm print, filmic curve, teal shadows, cream highlights, grain at 24 fps, gate weave, fringing
    const gu = { tDiffuse: { value: null }, time: { value: 0 } };
    for (const [k, v] of Object.entries(gradeUniforms(gradeFor(12)))) gu[k] = { value: Array.isArray(v) ? new THREE.Vector3(...v) : v };
    this.grade = new ShaderPass({ uniforms: gu, vertexShader: GradeShader.vertexShader, fragmentShader: GRADE_FRAG }); if (!dbg.includes('g')) this.composer.addPass(this.grade);
    // halation: the wide bloom mips go red-orange, as film glows round hot lights
    this.tint = new THREE.Vector3(1, 0.6, 0.4);
    addEventListener('resize', () => { this.composer.setSize(innerWidth, innerHeight); this.bloom.resolution.set(innerWidth / 2, innerHeight / 2); });
  }
  update(dt, night, rain, hour = 12, season = 'winter') {
    const u = this.grade.uniforms; u.time.value += dt;
    const P = gradeFor(hour, season, rain), G = gradeUniforms(P);
    for (const [k, v] of Object.entries(G)) { if (!u[k]) continue; if (Array.isArray(v)) u[k].value.set(v[0], v[1], v[2]); else u[k].value = v; }
    // bloom only on what emits light: the threshold sits above sunlit paint (a white car in the sun stays white, not glowing)
    const B = P.bloom || { strength: 0.2, radius: 0.5, tint: [1, 0.6, 0.4] };
    this.bloom.strength = B.strength * 1.1;
    this.bloom.radius = B.radius;
    this.bloom.threshold = 3.2 - night * 2.1;
    const t = B.tint, mips = this.bloom.bloomTintColors;
    for (let i = 0; i < mips.length; i++) { const k = i / (mips.length - 1); mips[i].set(1 + (t[0] - 1) * k, 1 + (t[1] - 1) * k, 1 + (t[2] - 1) * k); }
    this.P = P;
  }
  // where the sun is on screen, and how strong the shafts are (low sun, dusty or misty air)
  setSun(cam, sunDir, k, col) {
    const v = this._v || (this._v = new THREE.Vector3()), f = this._f || (this._f = new THREE.Vector3());
    cam.getWorldDirection(f); const facing = f.dot(sunDir);
    v.copy(cam.position).addScaledVector(sunDir, 1000).project(cam);
    this.rays.uniforms.sunUV.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    this.rays.uniforms.strength.value = facing > 0.05 ? k * Math.min(1, (facing - 0.05) * 3) : 0;
    if (col) this.rays.uniforms.tint.value.copy(col);
  }
  render(scene, cam) {
    if (this.enabled) this.composer.render(); else this.renderer.render(scene, cam);
  }
}
