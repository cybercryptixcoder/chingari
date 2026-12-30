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

const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// looks: lift (shadow tint), gamma, gain (highlight tint), sat, contrast, fade
const DAY = { lift: [0.035, 0.02, 0.0], gamma: [1.02, 1.0, 0.97], gain: [1.03, 1.0, 0.94], sat: 1.12, contrast: 1.06, fade: 0.55 };
const NIGHT = { lift: [0.0, 0.03, 0.05], gamma: [1.0, 1.0, 1.04], gain: [1.08, 0.98, 0.9], sat: 1.18, contrast: 1.1, fade: 0.25 };
const RAIN = { lift: [0.01, 0.025, 0.035], gamma: [0.98, 1.0, 1.03], gain: [0.97, 1.0, 1.03], sat: 0.85, contrast: 0.98, fade: 0.7 };

export class Post {
  constructor(renderer, scene, cam, q4 = 4) {
    this.renderer = renderer; this.enabled = true;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q4 });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, cam));
    // half-resolution bloom: only what is brighter than white glows
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.3, 0.55, 1.0);
    const dbg = new URLSearchParams(location.search).get('pdbg') || '';
    // keep HDR values finite and sane before the blur, or one overflowing pixel spreads NaN black over the frame
    this.clamp = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: GradeShader.vertexShader,
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = clamp(c.rgb, 0.0, 40.0); if (any(isnan(c.rgb))) c.rgb = vec3(0.0); gl_FragColor = vec4(c.rgb, 1.0); }' });
    if (!dbg.includes('c')) this.composer.addPass(this.clamp);
    if (!dbg.includes('b')) this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader); if (!dbg.includes('g')) this.composer.addPass(this.grade);
    addEventListener('resize', () => { this.composer.setSize(innerWidth, innerHeight); this.bloom.resolution.set(innerWidth / 2, innerHeight / 2); });
  }
  update(dt, night, rain) {
    const u = this.grade.uniforms; u.time.value += dt;
    const a = { ...DAY }; const k = night;
    for (const key of Object.keys(DAY)) a[key] = Array.isArray(DAY[key]) ? mix3(DAY[key], NIGHT[key], k) : DAY[key] + (NIGHT[key] - DAY[key]) * k;
    for (const key of Object.keys(RAIN)) a[key] = Array.isArray(a[key]) ? mix3(a[key], RAIN[key], rain * 0.7) : a[key] + (RAIN[key] - a[key]) * rain * 0.7;
    u.lift.value.fromArray(a.lift); u.gamma.value.fromArray(a.gamma); u.gain.value.fromArray(a.gain);
    u.sat.value = a.sat; u.contrast.value = a.contrast; u.fade.value = a.fade; u.vignette.value = 0.28 + night * 0.12;
    // bloom: a soft halo by day, rich glow around lamps and neon after dark, more spread in wet air
    this.bloom.strength = 0.22 + night * 0.7 + rain * 0.2;
    this.bloom.radius = 0.45 + rain * 0.3;
    this.bloom.threshold = 1.0 - night * 0.25;
  }
  render(scene, cam) {
    if (this.enabled) this.composer.render(); else this.renderer.render(scene, cam);
  }
}
