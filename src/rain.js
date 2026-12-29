// Monsoon rain: a few thousand streaks that fall in a box around the camera,
// all moved on the GPU, slanted by the wind and the car's own speed.
// amount 0..1 fades the streaks in and out; Street, Sky, People and Audio
// read the same value to wet the road, grey the sky and open umbrellas.
import * as THREE from 'three';

const N = 9000, BOX = new THREE.Vector3(70, 26, 70);

const vert = /* glsl */`
  attribute vec3 seed; attribute float tip;
  uniform float time, amount; uniform vec3 eye, box, wind;
  varying float vA;
  void main() {
    float speed = 13.0 + seed.y * 4.0;
    vec3 p;
    p.y = box.y - mod(seed.y * box.y + time * speed, box.y);
    p.x = mod(seed.x * box.x - eye.x + wind.x * time * 0.4, box.x) - box.x * 0.5;
    p.z = mod(seed.z * box.z - eye.z + wind.z * time * 0.4, box.z) - box.z * 0.5;
    p += vec3(eye.x, eye.y - box.y * 0.45, eye.z);
    p += normalize(vec3(wind.x, -speed, wind.z)) * tip * 0.55; // streak length from shutter time
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = amount * step(fract(seed.x * 7.13 + seed.z * 3.7), amount) * (1.0 - tip * 0.7);
    gl_Position = projectionMatrix * mv;
  }`;
const frag = /* glsl */`
  uniform vec3 color; varying float vA;
  void main() { if (vA < 0.01) discard; gl_FragColor = vec4(color, vA * 0.5); }`;

export class Rain {
  constructor(scene) {
    const pos = new Float32Array(N * 2 * 3), seed = new Float32Array(N * 2 * 3), tip = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const s = [Math.random(), Math.random(), Math.random()];
      for (let e = 0; e < 2; e++) { seed.set(s, (i * 2 + e) * 3); tip[i * 2 + e] = e; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
    this.u = { time: { value: 0 }, amount: { value: 0 }, eye: { value: new THREE.Vector3() }, box: { value: BOX }, wind: { value: new THREE.Vector3(1.5, 0, 0.8) }, color: { value: new THREE.Color(0xc8ccd0) } };
    const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: this.u, transparent: true, depthWrite: false });
    this.mesh = new THREE.LineSegments(g, m); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.amount = 0; this.target = 0;
  }
  toggle() { this.target = this.target > 0.5 ? 0 : 1; }
  update(dt, cam, carVel, night) {
    // rain arrives over ~8 s and clears over ~15 s
    this.amount += (this.target - this.amount) * (1 - Math.exp(-dt / (this.target > this.amount ? 8 : 15)));
    if (Math.abs(this.target - this.amount) < 0.002) this.amount = this.target;
    this.u.time.value += dt; this.u.amount.value = this.amount; this.u.eye.value.copy(cam.position);
    // the car's motion makes the rain come at you
    this.u.wind.value.set(1.5 - carVel.x * 0.6, 0, 0.8 - carVel.z * 0.6);
    this.u.color.value.setRGB(0.78 - night * 0.45, 0.8 - night * 0.42, 0.83 - night * 0.38);
    this.mesh.visible = this.amount > 0.005;
  }
}
