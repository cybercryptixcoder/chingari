// Procedural Hindustan-Ambassador-style car. Every surface is generated:
// the body is a parametric "tub" (superellipse sections swept along a
// length profile, with wheel arches carved by lifting the sill), the cabin
// is a second parametric shell with tumblehome, and windows are patches
// sampled from that shell. No models or image files are used.
import * as THREE from 'three';
import { canvas, tex, clamp, smooth, rng } from './util.js';

const L = 4.33, HALF = L / 2;           // overall length
const FRONT_AXLE = -HALF + 0.74, REAR_AXLE = FRONT_AXLE + 2.47;
export const WHEEL_R = 0.335, TRACK = 0.69;
export const CAR_DIMS = { length: L, width: 1.66, frontAxle: FRONT_AXLE, rearAxle: REAR_AXLE };

// t in [-1,1]: -1 = rear bumper, +1 = nose. z = -t*HALF (front faces -z).
const zOf = (t) => -t * HALF;
const pow = Math.pow;
const sgnPow = (x, p) => Math.sign(x) * pow(Math.abs(x), p);

function archLift(z) {
  let y = 0.33; // sill height
  for (const az of [FRONT_AXLE, REAR_AXLE]) {
    const d = z - az, R = 0.44;
    if (Math.abs(d) < R) y = Math.max(y, WHEEL_R - 0.02 + Math.sqrt(R * R - d * d) * 0.86);
  }
  return y;
}
// Height of the lower body's top surface (hood / beltline / boot).
function beltTop(t) {
  const front = smooth(0.55, 1.0, t), rear = smooth(-0.55, -1.0, t);
  return 1.0 + 0.012 * Math.sin(t * 1.4) - 0.05 * front * front - 0.15 * rear * rear;
}
function halfWidth(t) {
  const e = t > 0 ? 4.2 : 4.8;                // nose a little rounder than tail
  return 0.83 * pow(1 - pow(Math.abs(t), e), 1 / e);
}
function tubPoint(u, v, out) {
  const t = u * 2 - 1, z = zOf(t);
  const W = halfWidth(t), y0 = archLift(z), y1 = beltTop(t);
  const th = v * Math.PI, n = 4.2;
  const c = Math.cos(th), s = Math.sin(th);
  // fender crown: sides sit a touch higher than hood centre near the nose
  const x = W * sgnPow(c, 2 / n);
  const crown = 0.03 * smooth(0.3, 0.9, t) * pow(Math.abs(c), 1.5);
  const y = y0 + (y1 - y0) * pow(Math.abs(s), 2 / n) + crown * pow(Math.abs(s), 4);
  return out.set(x, y, z);
}

// Cabin: from rear-window base to windshield base.
const CAB_R = 1.24, CAB_F = -0.56, BELT = 0.975, ROOF = 1.60;
// Rounded-box half profile parametrised by arc length: v=0 right sill,
// v=0.5 roof centre, v=1 left sill. Sides lean in by `lean` (tumblehome).
function roundedProfile(v, W, yb, yt, r, lean, out) {
  r = Math.max(0.001, Math.min(r, yt - yb, W * 0.9));
  const side = Math.hypot(yt - r - yb, lean), arc = Math.PI / 2 * r, top = Math.max(0, W - lean - r);
  const half = side + arc + top;
  let s = (v <= 0.5 ? v : 1 - v) * 2 * half, x, y;
  if (s < side) { const k = s / side; x = W - lean * k; y = yb + (yt - r - yb) * k; }
  else if (s < side + arc) { const a = (s - side) / r; x = W - lean - r + r * Math.cos(a); y = yt - r + r * Math.sin(a); }
  else { x = Math.max(0, top - (s - side - arc)); y = yt; }
  return out.set(v <= 0.5 ? x : -x, y, 0);
}
function cabinPoint(u, v, out) {
  const z = CAB_R + (CAB_F - CAB_R) * u;
  // roof profile: sloped rear window, long flat roof, steeper windshield
  // flat roof between a sloped rear window and a raked windshield
  const xr = clamp(u / 0.34, 0, 1), xf = clamp((1 - u) / 0.27, 0, 1);
  const f = (1 - pow(1 - xr, 2.4)) * (1 - pow(1 - xf, 2.1));
  const H = (ROOF - BELT) * f;
  const Wb = 0.79 * (1 - 0.05 * pow(Math.abs(2 * u - 1), 6));
  const base = BELT - 0.09; // start below the tub's crown so no gap shows
  roundedProfile(v, Wb, base, BELT + H, 0.24, 0.11 * f, out);
  out.z = z;
  return out;
}

function paramGeometry(fn, nu, nv, uv = true) {
  const pos = [], uvs = [], idx = [], p = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    fn(i / nu, j / nv, p); pos.push(p.x, p.y, p.z); uvs.push(i / nu, j / nv);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// A patch of a parametric surface over a rounded uv rectangle, pushed out
// along the surface normal. Used for glass and chrome window surrounds.
function patch(fn, u0, u1, v0, v1, off, round = 4, n = 18) {
  const p = new THREE.Vector3(), pu = new THREE.Vector3(), pv = new THREE.Vector3(), nrm = new THREE.Vector3();
  return paramGeometry((a, b, out) => {
    let x = a * 2 - 1, y = b * 2 - 1;
    const sq = Math.max(Math.abs(x), Math.abs(y));
    if (sq > 1e-6) { const se = pow(pow(Math.abs(x), round) + pow(Math.abs(y), round), 1 / round); x *= sq / se; y *= sq / se; }
    const u = u0 + (u1 - u0) * (x + 1) / 2, v = v0 + (v1 - v0) * (y + 1) / 2;
    fn(u, v, p); fn(u + 1e-3, v, pu); fn(u, v + 1e-3, pv);
    pu.sub(p); pv.sub(p); nrm.crossVectors(pu, pv).normalize();
    return out.copy(p).addScaledVector(nrm, off);
  }, n, n, true);
}

// Paint detail texture in body uv space: panel seams, grime at the sills,
// dust on the upper surfaces, a few chips. Greyscale, multiplied by paint.
function bodyDetailTexture(seed) {
  const r = rng(seed);
  const [c, g] = canvas(1024, 512);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512);
  const U = (z) => ((-z / HALF) + 1) / 2 * 1024;   // z -> canvas x
  // door seams (sides of the tub are near v=0.1..0.35 and 0.65..0.9)
  g.strokeStyle = 'rgba(40,36,32,0.85)'; g.lineWidth = 2;
  for (const z of [-0.50, 0.36, 1.22]) for (const [a, b] of [[30, 175], [337, 482]]) {
    g.beginPath(); g.moveTo(U(z), a); g.lineTo(U(z), b); g.stroke();
  }
  // hood and boot shut lines across the top
  for (const z of [-0.47, 1.33]) { g.beginPath(); g.moveTo(U(z), 175); g.lineTo(U(z), 337); g.stroke(); }
  // grime: darker toward the sills (v near 0 and 1)
  for (const [y0, y1] of [[0, 70], [512, 442]]) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, 'rgba(70,58,44,0.55)'); gr.addColorStop(1, 'rgba(70,58,44,0)');
    g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), 1024, 70);
  }
  for (let i = 0; i < 2600; i++) {
    const y = r() < 0.5 ? r() * 90 : 512 - r() * 90;
    g.fillStyle = `rgba(${90 + r() * 40},${75 + r() * 30},${55 + r() * 20},${r() * 0.25})`;
    g.fillRect(r() * 1024, y, 1 + r() * 3, 1 + r() * 2);
  }
  for (let i = 0; i < 18; i++) { // stone chips
    g.fillStyle = 'rgba(60,50,45,0.7)'; const s = 1 + r() * 2.5;
    g.fillRect(U(-HALF + r() * 0.6), r() * 512, s, s);
  }
  return tex(c);
}

let shared;
function sharedMaterials() {
  if (shared) return shared;
  shared = {
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.85 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.92 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x223038, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.55, envMapIntensity: 1.6, clearcoat: 1 }),
    under: new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.9 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0xfff8e8, roughness: 0.05, transmission: 0, emissive: 0xffe7b0, emissiveIntensity: 0 }),
    tail: new THREE.MeshPhysicalMaterial({ color: 0x8a0a06, roughness: 0.2, emissive: 0xff1500, emissiveIntensity: 0 }),
    amber: new THREE.MeshPhysicalMaterial({ color: 0xd98a1a, roughness: 0.2, emissive: 0xff8a00, emissiveIntensity: 0 }),
    plate: plateMaterial('MRL 2468'), taxiPlate: plateMaterial('BMT 7310', '#f2d23c', '#111'),
  };
  return shared;
}
function plateMaterial(text, bg = '#111', fg = '#eee') {
  const [c, g] = canvas(256, 64);
  g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56);
  g.fillStyle = fg; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.5 });
}

function lathe(points, segs = 28) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}

export function buildWheel(m) {
  const w = new THREE.Group();
  const R = WHEEL_R, Wd = 0.19;
  // tyre: lathe a rounded cross-section around the axle (local y), then lay it on its side
  const prof = [];
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + Math.PI * i / 16;
    prof.push([R - 0.085 + Math.cos(a) * 0.085, Math.sin(a) * Wd / 2]);
  }
  const tyre = new THREE.Mesh(lathe([[0.21, -Wd / 2], ...prof, [0.21, Wd / 2]], 36), m.tyre);
  tyre.rotation.z = Math.PI / 2; w.add(tyre);
  // steel rim + domed chrome hubcap (the classic Ambassador "moon" cap)
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, Wd * 0.9, 28), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: 0.6, roughness: 0.5 }));
  rim.rotation.z = Math.PI / 2; w.add(rim);
  const cap = new THREE.Mesh(lathe([[0, 0.055], [0.06, 0.05], [0.13, 0.032], [0.17, 0.012], [0.178, 0]], 28), m.chrome);
  cap.rotation.z = -Math.PI / 2; cap.position.x = Wd * 0.45; w.add(cap);
  w.userData.cap = cap;
  return w;
}

// Build the car. opts.color: paint colour. Returns a Group with
// userData { body, wheels[], lights{} } so the game can animate it.
export function buildAmbassador(opts = {}) {
  const m = sharedMaterials();
  const paint = new THREE.MeshPhysicalMaterial({
    color: opts.color ?? 0xefe9da, roughness: 0.34, metalness: 0.0,
    clearcoat: 0.6, clearcoatRoughness: 0.22, map: bodyDetailTexture(opts.seed ?? 7),
  });
  const car = new THREE.Group();
  const body = new THREE.Group(); car.add(body);      // body rolls/pitches on its springs

  body.add(new THREE.Mesh(paramGeometry(tubPoint, opts.lod ? 60 : 120, opts.lod ? 24 : 48), paint));
  const roofPaint = opts.roof ? new THREE.MeshPhysicalMaterial({ color: opts.roof, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 }) : paint;
  const cab = new THREE.Mesh(paramGeometry(cabinPoint, opts.lod ? 40 : 80, opts.lod ? 24 : 40), roofPaint); body.add(cab);

  // Windows: chrome surround first, glass just outside it.
  const wins = [
    [0.17, 0.44, 0.10, 0.23], [0.48, 0.76, 0.10, 0.23],     // right rear, right front
    [0.17, 0.44, 0.77, 0.90], [0.48, 0.76, 0.77, 0.90],     // left side
    [0.80, 0.985, 0.25, 0.75],                                 // windshield
    [0.015, 0.2, 0.26, 0.74],                                   // rear window
  ];
  for (const [u0, u1, v0, v1] of wins) {
    const du = (u1 - u0) * 0.04, dv = (v1 - v0) * 0.06;
    body.add(new THREE.Mesh(patch(cabinPoint, u0 - du, u1 + du, v0 - dv, v1 + dv, 0.004, 7), m.chrome));
    body.add(new THREE.Mesh(patch(cabinPoint, u0, u1, v0, v1, 0.008, 7), m.glass));
  }
  // simple interior silhouette so the glass has something behind it
  const seatGeo = new THREE.BoxGeometry(1.2, 0.5, 0.16);
  for (const z of [0.05, 0.9]) { const s = new THREE.Mesh(seatGeo, m.interior); s.position.set(0, 1.02, z); body.add(s); }
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.35), m.interior); dash.position.set(0, 0.9, -0.5); body.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 8, 28), m.rubber);
  wheel.position.set(0.38, 1.12, -0.2); wheel.rotation.x = -1.1; body.add(wheel); // right-hand drive
  // underbody to close the open bottom of the tub
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, L - 0.4), m.under); under.position.y = 0.36; body.add(under);
  for (const az of [FRONT_AXLE, REAR_AXLE]) for (const sx of [-1, 1]) { // wheel-well liners
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 20, 1, true, 0, Math.PI), m.under);
    liner.material = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 1, side: THREE.DoubleSide });
    liner.rotation.set(0, 0, Math.PI / 2); liner.rotation.order = 'ZYX';
    liner.position.set(sx * 0.66, WHEEL_R + 0.02, az); body.add(liner);
  }

  // Front end: grille, headlamps, parking lamps, bumper with overriders.
  const nose = -HALF + 0.035;
  // z of the nose surface at lateral offset x (sides are near-vertical, so x alone decides)
  const frontZ = (x) => -HALF * Math.pow(1 - Math.pow(Math.min(Math.abs(x) / 0.83, 0.999), 4.2), 1 / 4.2);
  const rearZ = (x) => HALF * Math.pow(1 - Math.pow(Math.min(Math.abs(x) / 0.83, 0.999), 4.8), 1 / 4.8);
  const grille = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), m.chrome);
  frame.scale.set(0.37, 0.115, 1); grille.add(frame);
  const back = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.8 }));
  back.scale.set(0.36, 0.11, 1); back.position.z = 0.01; grille.add(back);
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.66 * Math.sqrt(1 - (i / 4) ** 2), 0.012, 0.02), m.chrome);
    slat.position.y = i * 0.029; grille.add(slat);
  }
  for (let i = -7; i <= 7; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.2 * Math.sqrt(1 - (i / 8) ** 2), 0.02), m.chrome);
    bar.position.x = i * 0.044; grille.add(bar);
  }
  grille.position.set(0, 0.68, -HALF - 0.012); grille.rotation.y = Math.PI; body.add(grille);

  const lights = { head: [], tail: [], brake: [], indL: [], indR: [] };
  for (const sx of [-1, 1]) {
    const hx = sx * 0.56, hy = 0.79, hz = frontZ(0.56) - 0.06;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.022, 10, 32), m.chrome);
    bezel.position.set(hx, hy, hz - 0.015); body.add(bezel);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.14, 28), m.under);
    pod.rotation.x = Math.PI / 2; pod.position.set(hx, hy, hz + 0.06); body.add(pod);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, 0.6), m.lens.clone());
    lens.rotation.x = -Math.PI / 2; lens.position.set(hx, hy, hz + 0.065); body.add(lens); lights.head.push(lens);
    const park = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 8, 0, Math.PI * 2, 0, 0.9), m.amber.clone());
    park.rotation.x = -Math.PI / 2; park.position.set(sx * 0.6, 0.56, frontZ(0.6) - 0.01); body.add(park);
    (sx < 0 ? lights.indL : lights.indR).push(park);
    // tail lamps: tall rounded lenses at the ends of the rear wings
    const tl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), m.tail.clone());
    tl.scale.set(0.055, 0.11, 0.03); tl.position.set(sx * 0.66, 0.74, rearZ(0.66) + 0.005); body.add(tl);
    lights.tail.push(tl);
    // fender mirror on the front wing
    if (sx > 0) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.16, 8), m.chrome);
      stalk.position.set(0.66, 1.05, -1.05); body.add(stalk);
      const mir = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 8), m.chrome);
      mir.scale.set(1, 1, 0.45); mir.position.set(0.66, 1.15, -1.05); body.add(mir);
    }
  }
  // bumpers: chrome bar wrapping round the corners, plus overriders
  const bumper = (z, dir, y) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const a = -1 + 2 * i / 20; pts.push(new THREE.Vector3(a * 0.84, y, z + dir * 0.14 * Math.pow(Math.abs(a), 4))); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.052, 10);
    const b = new THREE.Mesh(geo, m.chrome); b.scale.y = 0.75; b.position.y = y * 0.25; body.add(b);
    for (const sx of [-0.33, 0.33]) {
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 4, 10), m.chrome);
      o.position.set(sx, y + 0.03, z - dir * 0.03); body.add(o);
    }
  };
  bumper(-HALF - 0.04, 1, 0.45); bumper(HALF + 0.03, -1, 0.47);
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), opts.taxi ? m.taxiPlate : m.plate); pf.position.set(0, 0.36, -HALF - 0.02); pf.rotation.y = Math.PI; body.add(pf);
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), opts.taxi ? m.taxiPlate : m.plate); pr.position.set(0, 0.62, HALF - 0.05); body.add(pr);

  // wheels live outside the sprung body so they stay planted
  const wheels = [];
  for (const az of [FRONT_AXLE, REAR_AXLE]) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * TRACK, WHEEL_R, az);
    const wh = buildWheel(m); if (sx < 0) wh.rotation.y = Math.PI;
    pivot.add(wh); car.add(pivot);
    wheels.push({ pivot, wheel: wh, front: az === FRONT_AXLE, side: sx });
  }
  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  car.userData = { body, wheels, lights, paint };
  return car;
}
