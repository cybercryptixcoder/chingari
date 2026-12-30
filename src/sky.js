// Time of day: procedural sky dome, sun, ambient light, fog, and an
// environment map rendered from that sky so paint, chrome and glass
// reflect the actual sky colour at every hour.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }`;
const skyFrag = `
uniform vec3 sunDir, zenith, horizon, haze, sunCol; uniform float time, cloudAmt, night, cirrus, stratus, tower, dark; uniform vec2 windT;
varying vec3 vDir;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
void main(){
  vec3 d = normalize(vDir); float y = d.y;
  vec3 col = mix(horizon, zenith, pow(clamp(y,0.,1.), .55));
  col = mix(col, haze, exp(-max(y,0.)*7.));              // thick city haze at the horizon
  if (y < 0.) col = haze * (0.9 + 0.1*exp(y*4.));
  float sd = max(dot(d, sunDir), 0.);
  col += sunCol * (pow(sd, 900.)*6. + pow(sd, 18.)*.35 + pow(sd,3.)*.12) ;
  // clouds: cumulus that build and drift (lit on the sun side, darker underneath), cirrus streaks, a stratus veil
  if (y > 0.) {
    vec2 uv = d.xz / (y + .1) * .8 + windT;
    vec2 w = vec2(fbm(uv * .7 + 3.1), fbm(uv * .7 - 1.7));
    float base = fbm(uv * 1.3 + w * .8) + tower * .3 * fbm(uv * .45 + 7.);
    float cu = smoothstep(1.02 - cloudAmt * .62, 1.12 - cloudAmt * .3, base + .25);
    float sh = clamp((base - fbm(uv * 1.3 + w * .8 + sunDir.xz * .09)) * 3.5 + .55, 0., 1.);
    float ci = smoothstep(.55, .92, fbm(vec2(uv.x * 3.2, uv.y * .55) * 1.1 + windT * 2.)) * cirrus;
    float st = stratus * (.78 + .22 * fbm(uv * .6 + windT));
    vec3 lit = mix(haze * 1.05, sunCol * .9 + horizon * .4, pow(sd, 4.) * .6 + .3);
    vec3 cuCol = mix(lit * .5 + zenith * .08, lit * 1.12, sh) * (1. - dark * .6);
    vec3 stCol = mix(haze, vec3(.42, .45, .47), .55) * (1. - dark * .45);
    float hf = smoothstep(0., .15, y), nf = 1. - night * .85;
    col = mix(col, lit * 1.05 * nf, ci * .55 * hf);
    col = mix(col, cuCol * nf, cu * hf * .95);
    col = mix(col, stCol * nf, st * hf);
  }
  // stars at night
  if (night > .01 && y > 0.) { vec2 g = floor(d.xz/(y+.3)*260.); float s = step(.9975, h(g)); col += s*night*.6*smoothstep(.1,.4,y); }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Keyframes over the day (hour -> colours). Warm, smoggy 80s Bombay.
const K = [
  { h: 0,  zen: '#060a18', hor: '#151a2c', haze: '#1c1a22', sun: '#000000', amb: 0.10, fog: 0.0104 },
  { h: 5,  zen: '#0d1430', hor: '#2a2640', haze: '#2e2a34', sun: '#000000', amb: 0.14, fog: 0.0104 },
  { h: 6.3,zen: '#3b4e78', hor: '#d98a64', haze: '#c49377', sun: '#ff9a5a', amb: 0.45, fog: 0.0091 },
  { h: 8,  zen: '#5a86b8', hor: '#e2c2a2', haze: '#d8bba0', sun: '#ffd9a8', amb: 0.8,  fog: 0.0065 },
  { h: 12, zen: '#5f93c9', hor: '#d7cdbf', haze: '#d2c6b4', sun: '#fff2dc', amb: 1.0,  fog: 0.0055 },
  { h: 16, zen: '#5b88bd', hor: '#e2c49c', haze: '#d9b991', sun: '#ffd59a', amb: 0.85, fog: 0.0062 },
  { h: 17.6,zen:'#4c6596', hor: '#f0a265', haze: '#d9946a', sun: '#ff9548', amb: 0.62, fog: 0.0078 },
  { h: 18.6,zen:'#283158', hor: '#c8644a', haze: '#9a5a52', sun: '#ff5a2a', amb: 0.35, fog: 0.0091 },
  { h: 19.6,zen:'#0e1330', hor: '#3a2c44', haze: '#3a2e3a', sun: '#000000', amb: 0.16, fog: 0.0104 },
  { h: 24, zen: '#060a18', hor: '#151a2c', haze: '#1c1a22', sun: '#000000', amb: 0.10, fog: 0.0104 },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
function sample(hour) {
  let i = 0; while (i < K.length - 2 && K[i + 1].h <= hour) i++;
  const a = K[i], b = K[i + 1], t = clamp((hour - a.h) / (b.h - a.h), 0, 1);
  const c = (k) => tmpA.set(a[k]).lerp(tmpB.set(b[k]), t).clone();
  return { zen: c('zen'), hor: c('hor'), haze: c('haze'), sun: c('sun'), amb: lerp(a.amb, b.amb, t), fog: lerp(a.fog, b.fog, t) };
}

export class Sky {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene; this.hour = 17.2; this.auto = true;
    this.uniforms = { sunDir: { value: new THREE.Vector3() }, zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
      haze: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, time: { value: 0 }, cloudAmt: { value: 0.3 }, night: { value: 0 },
      cirrus: { value: 0 }, stratus: { value: 0 }, tower: { value: 0 }, dark: { value: 0 }, windT: { value: new THREE.Vector2() } };
    const mat = new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat); this.dome.frustumCulled = false; this.dome.renderOrder = -1;
    scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.bias = -0.0004; sc.normalBias = 0.03;
    Object.assign(sc.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 });
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x3a3028, 1); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0x000000, 0.01);
    // a separate little scene holding only the dome, for environment captures
    this.envScene = new THREE.Scene(); this.envDome = this.dome.clone(); this.envScene.add(this.envDome);
    this.pmrem = new THREE.PMREMGenerator(renderer); this.envRT = null; this.lastEnvHour = -99;
    this.nightLevel = 0; this.rain = 0; this.lastEnvRain = 0; this.fogMul = 1; this.sunMul = 1; this.season = null; this.weatherKey = 0; this.lastEnvW = 0;
  }
  setHour(h) { this.hour = ((h % 24) + 24) % 24; }
  update(dt, focus) {
    if (this.auto) this.setHour(this.hour + dt / 40);       // one game hour every 40 s
    const s = sample(this.hour), u = this.uniforms;
    // sun path: rises roughly over the east (+x), sets over the Arabian Sea (-x)
    const a = (this.hour - 6.2) / 12.6 * Math.PI;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.92, -0.35).normalize();
    u.sunDir.value.copy(dir); u.zenith.value.copy(s.zen); u.horizon.value.copy(s.hor); u.haze.value.copy(s.haze);
    u.sunCol.value.copy(s.sun); u.time.value += dt;
    const night = 1 - smooth(-0.12, 0.12, dir.y); this.nightLevel = night; u.night.value = night;
    this.sun.color.copy(s.sun); this.sun.intensity = 4.0 * smooth(-0.02, 0.18, dir.y);
    this.sun.position.copy(focus).addScaledVector(dir, 120); this.sun.target.position.copy(focus);
    this.hemi.color.copy(s.zen).lerp(s.haze, 0.5); this.hemi.groundColor.set(0x3a3028).lerp(s.haze, 0.25);
    this.hemi.intensity = s.amb * 0.9 + 0.08;
    if (night > 0) { this.hemi.color.lerp(this._nightAmb || (this._nightAmb = new THREE.Color(0x3a3f70)), night * 0.7); this.hemi.intensity = Math.max(this.hemi.intensity, 0.42 * night); } // violet night ambient: unlit walls keep a hint of colour
    if (this.season) { // the season tints the haze (dry winter brown-grey, monsoon grey veil, October clear) and dims the sun under cloud
      const sh = this._sh || (this._sh = new THREE.Color()); sh.set(this.season.haze).multiplyScalar(0.3 + 0.7 * (1 - this.nightLevel));
      s.haze.lerp(sh, 0.4); u.haze.value.copy(s.haze); s.hor.lerp(sh, 0.2); u.horizon.value.copy(s.hor);
      this.sun.intensity *= this.sunMul; this.hemi.intensity *= 0.85 + 0.15 * this.sunMul;
    }
    this.scene.fog.color.copy(s.haze); this.scene.fog.density = s.fog * this.fogMul;
    if (this.rain > 0) { // monsoon: low grey cloud, no sun, thick wet air
      const k = this.rain, grey = new THREE.Color(0x7c8286).multiplyScalar(0.25 + 0.75 * (1 - night));
      u.zenith.value.lerp(grey, k * 0.85); u.horizon.value.lerp(grey, k * 0.8); u.haze.value.lerp(grey, k * 0.8); u.sunCol.value.multiplyScalar(1 - k);
      this.sun.intensity *= 1 - 0.82 * k; this.hemi.intensity *= 1 - 0.2 * k; this.hemi.color.lerp(grey, k * 0.6);
      this.scene.fog.color.lerp(grey, k * 0.8); this.scene.fog.density = s.fog * this.fogMul * (1 + 1.5 * k);
    }
    this.dome.position.copy(focus);
    if (Math.abs(this.hour - this.lastEnvHour) > 0.25 || Math.abs(this.rain - this.lastEnvRain) > 0.08 || Math.abs(this.weatherKey - this.lastEnvW) > 0.12) this.captureEnv();
  }
  captureEnv() {
    this.lastEnvHour = this.hour; this.lastEnvRain = this.rain; this.lastEnvW = this.weatherKey;
    this.envDome.material = this.dome.material;
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 1000);
    if (this.envRT) this.envRT.dispose();
    this.envRT = rt; this.scene.environment = rt.texture;
  }
}
