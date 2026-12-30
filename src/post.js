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
import { ScenePass, aoPass, airPass, cameraPass, N_AIR_LAMPS } from './lens.js';
import { GRADE_FRAG, gradeFor, gradeUniforms, GRADE_PRESETS } from './design/grade.js';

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
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(renderer, rt);
    const P = new URLSearchParams(location.search), off = (k) => P.get(k) === '0';
    // one scene render that keeps its depth, then the passes that read it: contact shadows, air, lens and shutter
    this.scenePass = new ScenePass(scene, cam, size.x, size.y, q4); this.composer.addPass(this.scenePass);
    const depthOf = () => this.scenePass.depth;
    this.flags = { ao: !off('ao'), air: !off('air'), lens: !off('lens') };
    // the illustrated look: ink lines where depth breaks (silhouettes, edges of buildings and people) and gentle tonal bands,
    // so the world reads as a lively drawing rather than a grubby photo. ?style=0 turns it off.
    this.style = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, near: { value: cam.near }, far: { value: cam.far }, res: { value: new THREE.Vector2(size.x, size.y) }, ink: { value: new THREE.Color(0.05, 0.035, 0.09) }, k: { value: 1 } },
      vertexShader: GradeShader.vertexShader, fragmentShader: `
      #include <packing>
      uniform sampler2D tDiffuse, tDepth; uniform float near, far, k; uniform vec2 res; uniform vec3 ink; varying vec2 vUv;
      float vz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        if (k < 0.01) { gl_FragColor = vec4(c, 1.0); return; }
        float z = vz(vUv); vec2 px = 1.0 / res;
        float zl = vz(vUv - vec2(px.x, 0.0)), zr = vz(vUv + vec2(px.x, 0.0)), zd = vz(vUv - vec2(0.0, px.y)), zu = vz(vUv + vec2(0.0, px.y));
        float lap = abs(zl + zr + zd + zu - 4.0 * z) / max(z, 0.5);       // second difference: lines at silhouettes and creases, none on flat slopes
        float e = smoothstep(0.045, 0.12, lap) * (1.0 - smoothstep(45.0, 140.0, z)) * step(z, far * 0.95);
        // gentle tonal bands in log luminance, keeping the hue: shading reads painted, not photographic
        float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4), ll = log2(l), q = floor(ll * 2.0 + 0.5) / 2.0;
        float lb = exp2(mix(ll, q, 0.28)); c *= lb / l;
        c = mix(c, c * 0.1 + ink, e * 0.85 * k);
        gl_FragColor = vec4(c, 1.0);
      }` });
    this.composer.addPass(this.style);
    this.ao = aoPass(cam, depthOf); this.ao.enabled = !off('ao'); this.composer.addPass(this.ao);
    this.air = airPass(cam, depthOf); this.air.enabled = !off('air'); this.composer.addPass(this.air);
    this.lens = cameraPass(cam, depthOf); this.lens.enabled = !off('lens'); this.composer.addPass(this.lens);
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
    this.cam = cam; this.renderer = renderer;
    addEventListener('resize', () => this.resize());
  }
  resize() {
    this.composer.setSize(innerWidth, innerHeight); this.bloom.resolution.set(innerWidth / 2, innerHeight / 2);
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.scenePass.setSize(s.x, s.y); this.lens.u.res.value.copy(s);
  }
  update(dt, night, rain, hour = 12, season = 'winter') {
    const u = this.grade.uniforms; u.time.value += dt;
    const P = this.preset && GRADE_PRESETS[this.preset] ? GRADE_PRESETS[this.preset] : gradeFor(hour, season, rain), G = gradeUniforms(P);
    for (const [k, v] of Object.entries(G)) { if (!u[k]) continue; if (Array.isArray(v)) u[k].value.set(v[0], v[1], v[2]); else u[k].value = v; }
    u.grain.value *= 0.6; // the grade already weights grain to the midtones; less of it in flat bright sky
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
  // the air: haze colour and thickness from the sky and the weather, the sun's forward glow, the street lamps glowing in it
  setAir({ sunDir, sunCol, haze, density, falloff, mist, wind, lampsV, lampK, time, focus, quality }) {
    const u = this.air.u; u.time.value = time;
    u.sunV.value.copy(sunDir).transformDirection(this.cam.matrixWorldInverse); u.sunCol.value.copy(sunCol);
    u.hazeCol.value.copy(haze); u.density.value = density; u.falloff.value = falloff; u.mist.value = mist; u.wind.value.set(wind.x, wind.z);
    for (let i = 0; i < N_AIR_LAMPS; i++) u.lampV.value[i].copy(lampsV[i]); u.lampK.value = lampK;
    u.steps.value = quality === 'high' ? 16 : 8;
    this.lens.u.focus.value = focus; const hi = quality === 'high'; this.ao.enabled = this.flags.ao && hi && !this.illustrated; this.air.enabled = this.flags.air && hi && !this.illustrated; this.lens.enabled = this.flags.lens && hi && !this.illustrated;
  }
  render(scene, cam) {
    if (this.enabled) { this.style.uniforms.tDepth.value = this.scenePass.depth; this.style.uniforms.res.value.copy(this.renderer.getDrawingBufferSize(this._rs2 || (this._rs2 = new THREE.Vector2()))); this.lens.u.res.value.copy(this.renderer.getDrawingBufferSize(this._rs || (this._rs = new THREE.Vector2()))); this.composer.render(); this.lens.endFrame(); }
    else this.renderer.render(scene, cam);
  }
}
