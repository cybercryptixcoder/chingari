// Street lamps that really light the street at night: the nearest lamp heads
// are passed (in view space) to the city's own materials, which add warm
// sodium pools with an inverse-square falloff and dark gaps between lamps,
// plus their glints on wet road. Cheaper than real point lights, because only
// the road, the ground and the walls pay for them.
import * as THREE from 'three';

export const N_LAMPS = 12;
export const SODIUM = { lampV: { value: Array.from({ length: N_LAMPS }, () => new THREE.Vector3(0, -1e4, 0)) }, lampK: { value: 0 },
  // bounced light: what the sunlit street throws back up onto the walls and the undersides of ledges and awnings,
  // and how much of the sky a point deep in a narrow street can still see
  giSun: { value: new THREE.Color(0, 0, 0) }, giGround: { value: new THREE.Color(0.30, 0.25, 0.19) }, giCamWorld: { value: new THREE.Matrix4() }, giOn: { value: 1 } };

export function sodiumPatch(sh) {
  Object.assign(sh.uniforms, SODIUM);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 lampV[${N_LAMPS}]; uniform float lampK; uniform vec3 giSun, giGround; uniform mat4 giCamWorld; uniform float giOn;`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (giOn > 0.5) {
    vec3 wN = inverseTransformDirection(normal, viewMatrix);
    float hgt = max((giCamWorld * vec4(geometryPosition, 1.0)).y, 0.0);
    reflectedLight.indirectDiffuse *= mix(0.5, 1.0, smoothstep(0.0, 16.0, hgt)) * (0.8 + 0.2 * wN.y); // deep in the street less sky is seen
    float down = clamp(0.5 - wN.y * 0.5, 0.0, 1.0);
    vec3 bounce = giSun * giGround * 0.6 * down * exp(-hgt / 12.0);
    reflectedLight.indirectDiffuse += bounce * BRDF_Lambert(material.diffuseColor);
  }
  if (lampK > 0.001) {
    vec3 Vd = normalize(vViewPosition);
    for (int i = 0; i < ${N_LAMPS}; i++) {
      vec3 L = lampV[i] - geometryPosition; float d2 = dot(L, L); vec3 l = L * inversesqrt(d2);
      float att = lampK / (1.0 + d2 * 0.1) * (1.0 - smoothstep(250.0, 700.0, d2));
      vec3 col = vec3(1.0, 0.56, 0.22) * att;
      reflectedLight.directDiffuse += col * max(dot(normal, l), 0.0) * BRDF_Lambert(material.diffuseColor);
      float sp = pow(max(dot(normal, normalize(l + Vd)), 0.0), mix(6.0, 140.0, 1.0 - material.roughness));
      reflectedLight.directSpecular += col * sp * (1.0 - material.roughness) * 1.5;
    }
  }`);
}

// pick the nearest lamps to the camera and move them into view space
const tmp = [];
export function updateSodium(lamps, cam, night, sun) {
  SODIUM.lampK.value = night * 9;
  SODIUM.giCamWorld.value.copy(cam.matrixWorld);
  if (sun) SODIUM.giSun.value.copy(sun.color).multiplyScalar(sun.intensity * Math.max(0, sun.position.clone().sub(sun.target.position).normalize().y));
  tmp.length = 0;
  const cx = cam.position.x, cz = cam.position.z;
  for (const p of lamps) { const d = (p[0] - cx) ** 2 + (p[2] - cz) ** 2; if (d < 14400) tmp.push([d, p]); }
  tmp.sort((a, b) => a[0] - b[0]);
  const V = SODIUM.lampV.value;
  for (let i = 0; i < N_LAMPS; i++) {
    if (i < tmp.length) V[i].set(tmp[i][1][0], tmp[i][1][1], tmp[i][1][2]).applyMatrix4(cam.matrixWorldInverse);
    else V[i].set(0, -1e4, 0).applyMatrix4(cam.matrixWorldInverse);
  }
}
