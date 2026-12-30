// Chingari, the poster: his north-star image (docs/design/NORTH-STAR.jpg) as a living 3D scene. The city is one Blender
// set (tools/blender/city_set.py); the car is the Blender Ambassador; everything is painted in solid colours, inked,
// washed with evening light and printed on worn enamelled tin.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Picture, paintMaterial, toonMaterial, tint, PAL } from './look.js';
import { drawFrame } from './frame.js';
import { loadFonts, signTexture } from './signs.js';

const q = new URLSearchParams(location.search);
const V = '1';
const wrap = document.createElement('div'); wrap.id = 'poster'; document.body.appendChild(wrap);
Object.assign(wrap.style, { position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' });
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
wrap.appendChild(renderer.domElement);
const frameCv = document.createElement('canvas'); wrap.appendChild(frameCv);
for (const c of [renderer.domElement, frameCv]) Object.assign(c.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' });
document.body.style.background = '#1A1410';
for (const id of ['start', 'title', 'hud', 'touch', 'mapbox', 'glass']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.3, 600);
const pic = new Picture(renderer);
let W = 0, H = 0, inner = 0;
function resize() {
  const vh = innerHeight, vw = innerWidth; let h = vh, w = Math.round(h * 9 / 16);
  if (w > vw) { w = vw; h = Math.round(w * 16 / 9); }
  W = w; H = h; wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setSize(w, h, false); renderer.setPixelRatio(dpr); pic.setSize(Math.round(w * dpr), Math.round(h * dpr));
  frameCv.width = Math.round(w * dpr); frameCv.height = Math.round(h * dpr); inner = drawFrame(frameCv);
}
addEventListener('resize', resize); resize();

// ---- the set ----
const loader = new GLTFLoader();
const meta = await fetch(new URL(`../../assets/models/city_set.json?v=${V}`, import.meta.url)).then((r) => r.json());
const cam = meta.camera;   // Blender (x, y, z) -> game (x, z, -y)
camera.position.set(cam.pos[0], cam.pos[2], -cam.pos[1]); camera.rotation.set(THREE.MathUtils.degToRad(cam.pitch_deg), 0, 0); camera.fov = cam.vfov_deg; camera.updateProjectionMatrix();
const base = camera.position.clone();
const fontsReady = loadFonts();
const setMat = paintMaterial();
const gltf = await loader.loadAsync(new URL(`../../assets/models/city_set.glb?v=${V}`, import.meta.url).href);
await fontsReady;
const signMeta = Object.fromEntries(meta.signs.map((s) => [s.name, s]));
const glows = [];
gltf.scene.traverse((o) => {
  if (!o.isMesh) return;
  const g = o.geometry, col = g.attributes.color, n = g.attributes.position.count;
  const glow = new Float32Array(n), tone = new Float32Array(n);
  if (col) for (let i = 0; i < n; i++) glow[i] = col.getW(i) < 0.75 ? 1 : 0;
  g.setAttribute('glow', new THREE.BufferAttribute(glow, 1)); g.setAttribute('tone', new THREE.BufferAttribute(tone, 1));
  const sm = signMeta[o.name];
  if (sm) {
    const white = new Float32Array(n * 4).fill(1); g.setAttribute('color', new THREE.BufferAttribute(white, 4));
    o.material = paintMaterial({ map: signTexture(sm, o.name.length * 31 + n), side: THREE.DoubleSide });
  } else o.material = setMat;
  o.frustumCulled = false;
});
scene.add(gltf.scene);

// ---- the car: the Blender Ambassador, from behind, cream paint, painted in banded solid colours ----
const CAR = { paint: 0xE9D9A6, chrome: 0xD8D4CC, glass: 0x34424a, rubber: 0x221a18, tyre: 0x2a2422, steel: 0x9a968e, lens: 0xfff2d0, tail: 0xc8281e, amber: 0xf0a030, interior: 0x7a2a22, dash: 0x3a3230, plate: 0xF4D03F, dark: 0x1e1614 };
const carGltf = await loader.loadAsync(new URL(`../../assets/models/ambassador.glb?v=${V}`, import.meta.url).href);
const car = carGltf.scene; const carMats = {};
car.traverse((o) => {
  if (!o.isMesh) return;
  const nm = (o.material.name || 'paint').split('.')[0];
  carMats[nm] ??= toonMaterial(CAR[nm] ?? 0xff00ff, nm === 'lens' || nm === 'tail' ? 0.4 : 0);
  o.material = carMats[nm];
});
car.position.set(0, 0, -2.165); scene.add(car);
const wheels = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'].map((n) => car.getObjectByName(n)).filter(Boolean);

// ---- the loop ----
const clock = new THREE.Clock(); let t = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  // the car idles: a slow engine shiver, and the camera breathes a little so the layers slide against each other
  car.position.y = Math.sin(t * 31) * 0.004 + Math.sin(t * 2.1) * 0.003;
  camera.position.x = base.x + Math.sin(t * 0.21) * 0.35; camera.position.y = base.y + Math.sin(t * 0.13) * 0.06;
  pic.render(scene, camera, t);
  requestAnimationFrame(frame);
}
window.__stats = { ready: true };
frame();
