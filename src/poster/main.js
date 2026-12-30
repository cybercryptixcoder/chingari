// Chingari, the poster: his north-star image (docs/design/NORTH-STAR.jpg) as a living 3D scene. The city is one Blender
// set (tools/blender/city_set.py); the car is the Blender Ambassador; everything is painted in solid colours, inked,
// washed with evening light and printed on worn enamelled tin.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Picture, paintMaterial, toonMaterial, tint, PAL, hazeUniforms } from './look.js';
import { paletteAt, applyPalette } from './hours.js';
import { drawFrame } from './frame.js';
import { loadFonts, signTexture } from './signs.js';
import { buildLife, animateLife, charm } from './life.js';
import { Sound } from './sound.js';
import { Intro } from './intro.js';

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
const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.5, 600);
const pic = new Picture(renderer);
let W = 0, H = 0, inner = 0;
function resize() {
  const vh = innerHeight, vw = innerWidth; let h = vh, w = Math.round(h * 9 / 16);
  if (w > vw) { w = vw; h = Math.round(w * 16 / 9); }
  W = w; H = h; wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
  const dpr = Math.min((devicePixelRatio || 1) * 2, 3);   // drawn at twice the screen's pixels and scaled down: clean ink lines, no stair steps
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
const basePitch = camera.rotation.x;
const fontsReady = loadFonts();
const setMat = paintMaterial();
const swayMat = paintMaterial({ sway: true });   // the laundry and the bunting move in the breeze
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
  } else o.material = o.name === 'laundry' ? swayMat : setMat;
  o.frustumCulled = false;
});
scene.add(gltf.scene);
// where the bulbs over the two hero boards hang: just above the middle of each board's top edge
const BOARD_BULBS = ['sign_LC', 'sign_RC'].map((nm) => { const o = gltf.scene.getObjectByName(nm); const bb = new THREE.Box3();
  if (o) { o.updateWorldMatrix(true, true); bb.setFromObject(o); return new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y + 0.15, (bb.min.z + bb.max.z) / 2); }
  return new THREE.Vector3(0, -100, 0); });

// ---- the car: the Blender Ambassador, from behind, cream paint, painted in banded solid colours ----
const CAR = { paint: 0xF2E8C8, chrome: 0xD8D4CC, glass: 0x6f8a94, rubber: 0x221a18, tyre: 0x2a2422, steel: 0x9a968e, lens: 0xfff2d0, tail: 0xc8281e, amber: 0xf0a030, interior: 0x7a2a22, dash: 0x3a3230, plate: 0xF4D03F, dark: 0x1e1614 };
const carGltf = await loader.loadAsync(new URL(`../../assets/models/ambassador.glb?v=${V}`, import.meta.url).href);
const car = carGltf.scene; const carMats = {};
car.traverse((o) => {
  if (!o.isMesh) return;
  const nm = (o.material.name || 'paint').split('.')[0];
  carMats[nm] ??= toonMaterial(CAR[nm] ?? 0xff00ff, nm === 'lens' || nm === 'tail' ? 0.4 : 0);
  o.material = carMats[nm];
});
car.scale.setScalar(0.76); car.position.set(0.15, 0, -2.165 * 0.76 - 1.0); scene.add(car);   // his image: the car fills about 0.27 of the width, people stand taller than it
const wheels = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'].map((n) => car.getObjectByName(n)).filter(Boolean);
charm(car);
// the rear number plate gets its painted registration (invented): black letters on yellow, like his image's plate
{
  car.updateMatrixWorld(true); let best = null;
  car.traverse((o) => { if (o.isMesh && o.material === carMats.plate) { const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()); if (b.max.z > car.position.z && (!best || sz.x * sz.y > best.getSize(new THREE.Vector3()).x * best.getSize(new THREE.Vector3()).y)) best = b; } });
  if (best) {
    await fontsReady;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72; const g = cv.getContext('2d');
    g.fillStyle = '#F4D03F'; g.fillRect(0, 0, 256, 72); g.strokeStyle = '#1E1614'; g.lineWidth = 5; g.strokeRect(4, 4, 248, 64);
    g.fillStyle = '#1E1614'; g.font = '58px "CG Alfa Slab One", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAR 4417', 128, 40, 236);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
    const sz = best.getSize(new THREE.Vector3()), c = best.getCenter(new THREE.Vector3());
    const pl = new THREE.Mesh(tint(new THREE.PlaneGeometry(sz.x * 1.25, sz.y * 1.25), 0xffffff, 0, 0), paintMaterial({ map: tex }));
    pl.position.set(c.x, c.y, best.max.z + 0.004); scene.add(pl); car.attach(pl);
  }
}

// ---- the local train: the Blender rake, poster-sized, crossing the bridge right to left about every 40 s ----
const trainG = await loader.loadAsync(new URL(`../../assets/models/train.glb?v=${V}`, import.meta.url).href);
const train = trainG.scene;
train.traverse((o) => {
  if (!o.isMesh) return; const g = o.geometry, col = g.attributes.color, n = g.attributes.position.count;
  const glow = new Float32Array(n); if (col) for (let i = 0; i < n; i++) glow[i] = col.getW(i) < 0.75 ? 1 : 0;
  g.setAttribute('glow', new THREE.BufferAttribute(glow, 1)); g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(n), 1)); o.material = setMat; o.frustumCulled = false;
});
const TS = meta.train_scale || 1.25; train.scale.setScalar(TS);
const YAW = THREE.MathUtils.degToRad(meta.bridge.yaw_deg || 0);           // the bridge is turned a little (see city_set.py)
const TRACK0 = new THREE.Vector3(0, meta.bridge.rail, -meta.bridge.y), TRACK = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
// the poster's cheat (design R4): the camera stands 2 m up looking at a deck 7 m up, so honestly we would see the train's
// belly. Like his image, the rake leans its top toward us about 13° so its side, windows and roof read.
train.rotation.order = 'YXZ'; train.rotation.y = YAW; train.rotation.x = THREE.MathUtils.degToRad(13); train.position.copy(TRACK0); scene.add(train);
const PANTO = new THREE.Vector3(-1.5, 6.35 / 1.25, 0);   // the pantograph's contact, in the cab coach's frame (coach_0 is centred on 0)
const LAMP = new THREE.Vector3(-9.95, 3.54, 0);   // the cab's headlamp, high on the raked face (train model v2)          // the cab's headlamp, on its front face
const RAKE = 4 * 20.35 * TS, PERIOD = 40, SPEED = 13;     // a 4-coach rake, one crossing every 40 s
const life = buildLife(scene, meta);
const sound = new Sound();
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => sound.start(), { once: false });

// ---- the loop ----
const clock = new THREE.Clock(); let t = 0;
let intro = (q.has('still') || q.has('nointro')) ? null : new Intro(wrap);
if (intro) { await intro.ready; intro.sound = sound; }
const tv = new THREE.Vector3(), sparkP = new THREE.Vector3();
const glowP = pic.mat.uniforms.uGlowP.value, glowC = pic.mat.uniforms.uGlowC.value;
const STILL = q.has('still');
const DAYCYCLE = q.has('daycycle'); const HOUR = q.has('hour') ? +q.get('hour') : DAYCYCLE ? 18 : null; let GAIN = 1;
const DEEP_GLOW = [new THREE.Vector3(-4.2, 1.6, -34), new THREE.Vector3(4.2, 1.6, -44), new THREE.Vector3(-4.2, 1.6, -58), new THREE.Vector3(3.8, 1.6, -72)];
const t0 = +(q.get('train') ?? (q.has('still') || q.has('nointro') ? 5.7 : 5.7 - 5.6));   // with the opening, the train reaches its hero moment just as the board falls away   // the hero still: the cab's face about a third in from the left     // seconds into the cycle at load (the screenshot shows it on the bridge)
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  hazeUniforms.uTime.value = t;
  // the hour: pinned with ?hour=H (0-24), or turning through a whole day in 8 minutes with ?daycycle; otherwise the poster's evening
  if (HOUR !== null) { const hr = DAYCYCLE ? (HOUR + t * 24 / 480) % 24 : HOUR; applyPalette(paletteAt(hr), hazeUniforms, pic); GAIN = hazeUniforms.uGlowGain.value; }
  // the train: enters from the right, crosses, leaves on the left; the cab leads
  const ph = STILL ? t0 : ((t + t0) % PERIOD);      // ?still holds the train at the hero moment, for review shots
  const x = 70 - ph * SPEED;            // the cab's x
  train.position.copy(TRACK0).addScaledVector(TRACK, x + 10 * TS);
  const mid = x + RAKE / 2, dist = Math.abs(mid - 4), near = Math.max(0, 1 - dist / 70);
  // the spark where the pantograph rides the wire: it crackles while the cab is in view
  train.updateMatrixWorld(); sparkP.copy(PANTO).applyMatrix4(train.matrixWorld);
  const sp = sparkP.clone().project(camera);
  // it arcs in short bursts, as the pantograph rides over the joints in the wire, not every frame
  const burst = (t * 0.37) % 1 < 0.14 || (t * 0.23 + 0.5) % 1 < 0.08;
  const on = Math.abs(sparkP.x) < 30 && (STILL || (burst && Math.random() < 0.7));
  window.__spark = [sp.x, sp.y, on];
  glowP[0].set((sp.x + 1) / 2, (sp.y + 1) / 2, 0.012 + Math.random() * 0.006, on ? 0.7 + Math.random() * 0.5 : 0); glowC[0].setRGB(0.62, 0.91, 1.0);   // a small crackle, #9FE8FF
  // the cab's headlamp
  const hp = tv.copy(LAMP).applyMatrix4(train.matrixWorld).project(camera);
  glowP[1].set((hp.x + 1) / 2, (hp.y + 1) / 2, 0.05, 0.35 * Math.max(0.6, GAIN)); glowC[1].setRGB(1.0, 0.85, 0.5);
  // warm light spilling from shop interiors deep down the street, so it glows toward the vanishing point like his
  for (let i = 0; i < 4; i++) {
    const w = DEEP_GLOW[i], p = tv.copy(w).project(camera), fl = 1;   // steady shop light
    glowP[2 + i].set((p.x + 1) / 2, (p.y + 1) / 2, 0.035 - i * 0.004, 0.22 * fl * GAIN); glowC[2 + i].setRGB(1.0, 0.72, 0.38);
  }
  // at night the headlamps throw a warm pool on the road ahead, and a bulb hangs over each hero board (design R18)
  const nb = Math.max(0, Math.min(1, (GAIN - 1) / 0.15));
  tv.set(car.position.x, 0.1, car.position.z - 10).project(camera);
  glowP[8].set((tv.x + 1) / 2, (tv.y + 1) / 2, 0.06, 0.22 * nb); glowC[8].setRGB(1.0, 0.86, 0.55);
  BOARD_BULBS.forEach((b, i) => { tv.copy(b).project(camera); glowP[9 + i].set((tv.x + 1) / 2, (tv.y + 1) / 2, 0.03, 0.5 * nb); glowC[9 + i].setRGB(1.0, 0.8, 0.45); });
  // at night the Ambassador's tail lamps are on: two small red glows (design R18)
  const night = Math.max(0, Math.min(1, (GAIN - 1) / 0.15));
  for (let i = 0; i < 2; i++) {
    const tl = car.getObjectByName(i ? 'tail_R' : 'tail_L');
    if (!tl || night <= 0) { glowP[6 + i].w = 0; continue; }
    tl.getWorldPosition(tv); tv.project(camera);
    glowP[6 + i].set((tv.x + 1) / 2, (tv.y + 1) / 2, 0.018, 0.55 * night); glowC[6 + i].setRGB(1.0, 0.18, 0.1);
  }
  animateLife(life, t, dt, near);
  sound.update(dist, SPEED, near, t);
  // the car idles: a slow engine shiver, and the camera breathes a little so the layers slide against each other
  car.position.y = 0;   // the car sits still (the old engine shiver read as jitter)
  for (const [i, c] of (car.userData.charms || []).entries()) c.rotation.z = Math.sin(t * 1.4 + i) * 0.1;   // the charms swing slowly from the bumper
  const shake = near * near * 0.012;     // the ground trembles as the rake thunders over
  // the camera never moves (any camera motion re-draws every edge and made the shop interiors seethe); the rumble of the
  // train shakes the finished picture instead, by whole pixels, a few times a second
  camera.position.x = base.x; camera.position.y = base.y;
  const sk = q.has("noshake") ? 0 : Math.round(near * near * 2), sq = Math.floor(t * 10);   // up to 2 pixels, ten times a second, at the loudest moment
  pic.mat.uniforms.uShake.value.set(sk ? Math.round(Math.sin(sq * 12.9898) * sk) : 0, sk ? Math.round(Math.sin(sq * 78.233) * sk * 0.6) : 0);
  if (intro) {   // the opening: the board drops, the camera follows it down from the sky into the street
    intro.update(dt, frameCv.width, frameCv.height);
    camera.rotation.x = basePitch + intro.lookUp * THREE.MathUtils.degToRad(34);
    pic.mat.uniforms.uSkyShift.value = intro.lookUp * 0.55;
    if (intro.done) { intro = null; pic.mat.uniforms.uSkyShift.value = 0; }
  }
  pic.render(scene, camera, t);
  requestAnimationFrame(frame);
}
window.__stats = { get spark() { return window.__spark; }, ready: true, fonts: [...document.fonts].map((f) => f.family + ':' + f.status).join(',') };
frame();
