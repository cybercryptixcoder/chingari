// The layers between the scene and the film: one scene render that keeps its
// depth buffer, then passes that read it.
//  - ScenePass: renders the scene once into its own target (with depth), so
//    every later pass can read the depth of the frame.
//  - AOPass: contact shadows. Ambient occlusion from the depth buffer alone,
//    darkening wall feet, the undersides of ledges and awnings, gaps under cars.
//  - AirPass: smoke and air. A ray is marched through the scene for every pixel,
//    through haze that thins with height and drifts with the wind. The low sun
//    scatters forward through it and each nearby street lamp glows in it.
//  - CameraPass: the lens and shutter. Focus blur (the car sharp, far streets
//    and near things soft) and shutter blur from the camera's own motion,
//    reprojected from last frame's camera, with the car kept sharp.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DEPTH_FNS = `
  uniform sampler2D tDepth; uniform mat4 projInv;
  vec3 viewPos(vec2 uv) { float d = texture2D(tDepth, uv).r; vec4 p = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  float h12(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;

export class ScenePass extends Pass {
  constructor(scene, cam, w, h, samples) {
    super(); this.scene = scene; this.cam = cam; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
    this.rt.depthTexture = new THREE.DepthTexture(w, h); this.rt.depthTexture.type = THREE.UnsignedIntType;
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture } }, vertexShader: VERT,
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }', depthTest: false, depthWrite: false }));
  }
  get depth() { return this.rt.depthTexture; }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.cam);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.copy.render(renderer);
  }
}

class QuadPass extends Pass {
  constructor(cam, depthOf, fragmentShader, uniforms) {
    super(); this.cam = cam; this.depthOf = depthOf; this.needsSwap = true;
    this.mat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, ...uniforms },
      vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.mat); this.u = this.mat.uniforms;
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.u; u.tDiffuse.value = readBuffer.texture; u.tDepth.value = this.depthOf();
    u.proj.value.copy(this.cam.projectionMatrix); u.projInv.value.copy(this.cam.projectionMatrixInverse);
    if (this.beforeRender) this.beforeRender(u);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}

export function aoPass(cam, depthOf) {
  return new QuadPass(cam, depthOf, `
    uniform sampler2D tDiffuse; uniform mat4 proj; uniform float strength, radius; varying vec2 vUv;
    ${DEPTH_FNS}
    void main(){
      vec4 base = texture2D(tDiffuse, vUv); float d0 = texture2D(tDepth, vUv).r;
      if (d0 >= 0.99999 || strength < 0.001) { gl_FragColor = base; return; }
      vec3 P = viewPos(vUv); vec3 N = normalize(cross(dFdx(P), dFdy(P)));
      float R = radius * clamp(-P.z / 6.0, 0.6, 3.0);            // a wider reach further away, so distant joints still darken
      float ao = 0.0, a0 = h12(gl_FragCoord.xy) * 6.2831;
      vec3 T = normalize(abs(N.y) < 0.9 ? cross(N, vec3(0, 1, 0)) : cross(N, vec3(1, 0, 0))), B = cross(N, T);
      for (int i = 0; i < 12; i++) {
        float fi = float(i), r = R * (0.15 + 0.85 * fract(fi * 0.618 + h12(gl_FragCoord.yx)));
        float a = a0 + fi * 2.39996; vec3 dir = normalize(vec3(cos(a), sin(a), 0.5 + 0.5 * fract(fi * 0.37)));
        vec3 S = P + (T * dir.x + B * dir.y + N * dir.z) * r;
        vec4 c = proj * vec4(S, 1.0); vec2 suv = c.xy / c.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
        float sz = viewPos(suv).z;
        ao += step(S.z + 0.02 * R, sz) * smoothstep(0.0, 1.0, R / max(abs(P.z - sz), 1e-3));
      }
      ao = clamp(1.0 - ao / 12.0 * strength, 0.0, 1.0);
      gl_FragColor = vec4(base.rgb * ao, base.a);
    }`, { strength: { value: 1.1 }, radius: { value: 0.55 } });
}

export const N_AIR_LAMPS = 8;
export function airPass(cam, depthOf) {
  const p = new QuadPass(cam, depthOf, `
    uniform sampler2D tDiffuse; uniform mat4 camWorld; uniform vec3 sunV, sunCol, hazeCol, lampCol; uniform float density, falloff, time, smoke, steps, mist;
    uniform vec3 lampV[${N_AIR_LAMPS}]; uniform float lampK; uniform vec2 wind; varying vec2 vUv;
    ${DEPTH_FNS}
    float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float n = i.x + i.y * 57.0 + i.z * 113.0;
      #define H(o) fract(sin(n + o) * 43758.5453)
      return mix(mix(mix(H(0.0), H(1.0), f.x), mix(H(57.0), H(58.0), f.x), f.y), mix(mix(H(113.0), H(114.0), f.x), mix(H(170.0), H(171.0), f.x), f.y), f.z); }
    void main(){
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      if (density < 1e-6) { gl_FragColor = vec4(base, 1.0); return; }
      float d0 = texture2D(tDepth, vUv).r;
      vec3 P = viewPos(vUv); float dist = length(P); vec3 rd = P / dist;
      if (d0 >= 0.99999) dist = 260.0;                          // the sky: march a fixed depth of air in front of it
      dist = min(dist, 260.0);
      float n = steps, dt = dist / n, t = dt * h12(gl_FragCoord.xy + fract(time) * 31.0);
      float mu = dot(rd, sunV), g = 0.62, hg = (1.0 - g * g) / (4.0 * 3.14159 * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
      vec3 sum = vec3(0.0); float Tr = 1.0;
      for (int i = 0; i < 24; i++) {
        if (float(i) >= n) break;
        vec3 sv = rd * t; vec3 sw = (camWorld * vec4(sv, 1.0)).xyz;
        float hgt = max(sw.y, 0.0);
        float dens = density * exp(-hgt / falloff);
        dens *= 0.55 + 0.9 * vn3(sw * 0.045 + vec3(wind.x, 0.0, wind.y) * time * 0.05);        // drifting haze, thick and thin
        if (mist > 0.01) dens += mist * density * 3.0 * exp(-hgt / 1.6) * vn3(sw * 0.12 + vec3(time * 0.03, 0.0, 0.0)); // a low layer of smoke and mist on the street
        float sunVis = smoothstep(3.0, 14.0, hgt) * 0.75 + 0.25;  // deep in the street the walls hide the sun
        vec3 L = hazeCol + sunCol * hg * 6.0 * sunVis;
        if (lampK > 0.001) for (int j = 0; j < ${N_AIR_LAMPS}; j++) { vec3 dl = lampV[j] - sv; float q = dot(dl, dl); L += lampCol * lampK / (1.0 + q * 0.6); }
        float a = exp(-dens * dt);
        sum += Tr * (1.0 - a) * L; Tr *= a;
        t += dt;
      }
      gl_FragColor = vec4(base * Tr + sum, 1.0);
    }`, { camWorld: { value: new THREE.Matrix4() }, sunV: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, hazeCol: { value: new THREE.Color() },
    lampCol: { value: new THREE.Color(1.0, 0.55, 0.22) }, lampV: { value: Array.from({ length: N_AIR_LAMPS }, () => new THREE.Vector3(0, -1e4, 0)) }, lampK: { value: 0 },
    density: { value: 0.002 }, falloff: { value: 30 }, time: { value: 0 }, smoke: { value: 0 }, steps: { value: 16 }, mist: { value: 0 }, wind: { value: new THREE.Vector2(1, 0.5) } });
  p.beforeRender = (u) => { u.camWorld.value.copy(p.cam.matrixWorld); };
  return p;
}

export function cameraPass(cam, depthOf) {
  const p = new QuadPass(cam, depthOf, `
    uniform sampler2D tDiffuse; uniform mat4 camWorld, prevViewProj; uniform vec2 res; uniform float focus, aperture, maxCoc, shutter, keepNear; varying vec2 vUv;
    ${DEPTH_FNS}
    const vec2 PD[12] = vec2[](vec2(-0.326,-0.406), vec2(-0.840,-0.074), vec2(-0.696,0.457), vec2(-0.203,0.621), vec2(0.962,-0.195), vec2(0.473,-0.480),
      vec2(0.519,0.767), vec2(0.185,-0.893), vec2(0.507,0.064), vec2(0.896,0.412), vec2(-0.322,-0.933), vec2(-0.792,-0.598));
    float coc(float z) { float far = max(0.0, z - focus * 5.0) / max(z, 0.1), near = max(0.0, focus * 0.45 - z) / max(z, 0.1); return clamp((far + near) * aperture, 0.0, maxCoc); } // sharp from close by to well beyond the car; only the far distance and things right at the lens go soft
    void main(){
      vec3 P = viewPos(vUv); float z = -P.z; float d0 = texture2D(tDepth, vUv).r;
      if (d0 >= 0.99999) z = 2000.0;
      // shutter: where this pixel was on screen a moment ago, if the world stood still and only the camera moved
      vec4 W = camWorld * vec4(P, 1.0); if (d0 >= 0.99999) W = camWorld * vec4(normalize(P) * 2000.0, 1.0);
      vec4 pc = prevViewProj * W; vec2 prevUv = pc.xy / pc.w * 0.5 + 0.5;
      vec2 vel = (vUv - prevUv) * shutter * smoothstep(keepNear, keepNear + 6.0, z);  // the car and what is close stays sharp
      float vl = length(vel); if (vl > 0.05) vel *= 0.05 / vl;
      float c = coc(z);
      if (c < 0.25 && length(vel * res) < 0.75) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
      vec3 acc = texture2D(tDiffuse, vUv).rgb; float wsum = 1.0;
      float rot = h12(gl_FragCoord.xy) * 6.2831; mat2 R = mat2(cos(rot), sin(rot), -sin(rot), cos(rot));
      for (int i = 0; i < 12; i++) {
        vec2 o = R * PD[i] * c / res + vel * (float(i) / 11.0 - 0.5);
        vec2 suv = vUv + o;
        float sz = -viewPos(suv).z; if (texture2D(tDepth, suv).r >= 0.99999) sz = 2000.0;
        float w = (sz < z - 1.0) ? clamp(coc(sz) / max(c, 0.5), 0.0, 1.0) : 1.0;   // sharp things in front don't smear backwards
        acc += texture2D(tDiffuse, suv).rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.0);
    }`, { camWorld: { value: new THREE.Matrix4() }, prevViewProj: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(1280, 720) },
    focus: { value: 15 }, aperture: { value: 3.0 }, maxCoc: { value: 3 }, shutter: { value: 0.5 }, keepNear: { value: 11 } });
  const vp = new THREE.Matrix4();
  p.beforeRender = (u) => { u.camWorld.value.copy(p.cam.matrixWorld); };
  p.endFrame = () => { vp.multiplyMatrices(p.cam.projectionMatrix, p.cam.matrixWorldInverse); p.u.prevViewProj.value.copy(vp); };
  p.endFrame();
  return p;
}
