// Procedural Hindustan-Ambassador-style car. Every surface is generated:
// the body is a parametric "tub" (superellipse sections swept along a
// length profile, with wheel arches carved by lifting the sill), the cabin
// is a second parametric shell with tumblehome, and windows are patches
// sampled from that shell. No models or image files are used.
import * as THREE from 'three';
import { canvas, tex, clamp, smooth, rng } from './util.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const L = 4.33, HALF = L / 2;           // overall length
const FRONT_AXLE = -HALF + 0.74, REAR_AXLE = FRONT_AXLE + 2.47;
export const WHEEL_R = 0.335, TRACK = 0.69;
export const CAR_DIMS = { length: L, width: 1.66, frontAxle: FRONT_AXLE, rearAxle: REAR_AXLE };

// t in [-1,1]: -1 = rear bumper, +1 = nose. z = -t*HALF (front faces -z).
const zOf = (t) => -t * HALF;
const pow = Math.pow;
const sgnPow = (x, p) => Math.sign(x) * pow(Math.abs(x), p);

function archLift(z) {
  let y = 0.35; // sill height
  for (const [az, R, k] of [[FRONT_AXLE, 0.45, 0.9], [REAR_AXLE, 0.43, 0.74]]) { // rear arch partly skirted
    const d = z - az;
    if (Math.abs(d) < R) y = Math.max(y, WHEEL_R - 0.04 + Math.sqrt(R * R - d * d) * k);
  }
  return y;
}
const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const tRA = -REAR_AXLE / HALF, tFA = -FRONT_AXLE / HALF;
// Height of the lower body's top (hood, beltline, boot deck).
function beltTop(t) {
  const nose = smooth(0.72, 1.0, t), tail = smooth(-0.72, -1.0, t);
  return 1.0
    - 0.13 * smooth(0.28, 1.0, t)                 // long hood sloping down from the scuttle to the grille
    - 0.05 * nose * nose                          // rounded nose
    - 0.07 * tail * tail                          // boot deck, rounding off only at the very end
    + 0.025 * bump(t, tRA, 0.22);                 // the hip over the rear wheel
}
function halfWidth(t) {
  const e = t > 0 ? 4.6 : 4.2;                    // blunt nose, rounder tail
  const base = 0.80 * pow(1 - pow(Math.abs(t), e), 1 / e);
  // pontoon front wings over the front wheels, a pronounced hip behind the rear door, slab doors between
  return base * (1 + 0.05 * bump(t, tRA - 0.04, 0.2) + 0.03 * bump(t, tFA, 0.22) - 0.015 * bump(t, 0.05, 0.25));
}
function tubPoint(u, v, out) {
  const t = u * 2 - 1, z = zOf(t);
  const W = halfWidth(t), y0 = archLift(z), y1 = beltTop(t);
  const tuck = 0.07 * Math.min(1, W / 0.6);            // tumble-under toward the sill
  roundedProfile(v, W - tuck, y0, y1, 0.16, -tuck, out);
  // hood sits a little lower than the fender tops toward the front
  const xn = Math.abs(out.x) / Math.max(W, 1e-3), hood = smooth(0.25, 0.7, t) * (1 - smooth(0.92, 1, t));
  out.y += -0.035 * hood * (1 - xn * xn) * smooth(0, 0.6, (out.y - y0) / Math.max(y1 - y0, 1e-3));
  out.y += 0.012 * (1 - xn * xn) * (1 - hood);         // gentle crown elsewhere
  out.z = z;
  // the grille sits recessed between the protruding front wings
  out.z += 0.16 * smooth(0.86, 1.0, t) * Math.exp(-((out.x / 0.42) ** 2)) * smooth(y0 + 0.05, y0 + 0.2, out.y);
  return out;
}

// Cabin: from rear-window base to windshield base.
const CAB_R = 1.42, CAB_F = -0.82, BELT = 0.975, ROOF = 1.60; // long glasshouse: A-pillar just behind the front wheel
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
  const xr = clamp(u / 0.25, 0, 1), xf = clamp((1 - u) / 0.15, 0, 1);
  const f = (1 - pow(1 - xr, 2.0)) * (1 - pow(1 - xf, 2.1));
  const H = (ROOF - BELT) * f;
  const Wb = 0.79 * (1 - 0.05 * pow(Math.abs(2 * u - 1), 6));
  const base = BELT - 0.09; // start below the tub's crown so no gap shows
  roundedProfile(v, Wb, base, BELT + H, 0.22, 0.12 * f, out);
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
  for (const z of [-0.80, 0.24, 1.08]) for (const [a, b] of [[12, 96], [416, 500]]) {
    g.beginPath(); g.moveTo(U(z), a); g.lineTo(U(z), b); g.stroke();
  }
  // hood and boot shut lines across the top
  for (const z of [-0.47, 1.33]) { g.beginPath(); g.moveTo(U(z), 118); g.lineTo(U(z), 394); g.stroke(); }
  // spear crease: a soft highlight + shadow pair running back from the headlamp
  for (const [y, col] of [[70, 'rgba(255,255,255,0.35)'], [74, 'rgba(60,50,40,0.25)'], [438, 'rgba(255,255,255,0.35)'], [442, 'rgba(60,50,40,0.25)']]) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(U(-2.0), y - (y < 256 ? 6 : -6)); g.quadraticCurveTo(U(-1.2), y, U(0.3), y + (y < 256 ? 10 : -10)); g.stroke(); }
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
    steel: new THREE.MeshStandardMaterial({ color: 0x6f6e6a, metalness: 0.5, roughness: 0.45 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x1a201e, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 1.4, clearcoat: 1, depthWrite: false }),
    under: new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x5a2a24, roughness: 0.85 }),
    dashPaint: new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.6 }),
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

export function buildWheel(m, lod = false) {
  const w = new THREE.Group();
  const R = WHEEL_R, Wd = 0.19;
  // tyre: lathe a rounded cross-section around the axle (local y), then lay it on its side
  const prof = [];
  const PS = lod ? 6 : 16;
  for (let i = 0; i <= PS; i++) {
    const a = -Math.PI / 2 + Math.PI * i / PS;
    prof.push([R - 0.085 + Math.cos(a) * 0.085, Math.sin(a) * Wd / 2]);
  }
  const tyre = new THREE.Mesh(lathe([[0.21, -Wd / 2], ...prof, [0.21, Wd / 2]], lod ? 18 : 36), m.tyre);
  tyre.rotation.z = Math.PI / 2; w.add(tyre);
  // steel rim + domed chrome hubcap (the classic Ambassador "moon" cap)
  const rim = new THREE.Mesh(lathe([[0, 0.02], [0.12, 0.015], [0.16, 0.03], [0.2, 0.01], [0.215, -0.02], [0.215, -Wd * 0.45]], 32), m.steel || m.rubber);
  rim.rotation.z = -Math.PI / 2; rim.position.x = Wd * 0.4; rim.material.side = THREE.DoubleSide; w.add(rim);
  const cap = new THREE.Mesh(lathe([[0, 0.05], [0.04, 0.046], [0.08, 0.03], [0.1, 0.01], [0.104, 0]], 28), m.chrome);
  cap.rotation.z = -Math.PI / 2; cap.position.x = Wd * 0.42 + 0.02; w.add(cap);
  w.userData.cap = cap;
  return w;
}

// Build the car. opts.color: paint colour. Returns a Group with
// userData { body, wheels[], lights{} } so the game can animate it.
export function buildAmbassador(opts = {}) {
  const m = sharedMaterials();
  const paint = new THREE.MeshPhysicalMaterial({
    color: opts.color ?? 0xece4d0, roughness: 0.38, metalness: 0.0,
    clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: 0.75, map: bodyDetailTexture(opts.seed ?? 7),
  });
  const car = new THREE.Group();
  const body = new THREE.Group(); car.add(body);      // body rolls/pitches on its springs

  body.add(new THREE.Mesh(paramGeometry(tubPoint, opts.lod ? 60 : 120, opts.lod ? 24 : 48), paint));
  const roofPaint = opts.roof ? new THREE.MeshPhysicalMaterial({ color: opts.roof, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 }) : paint;
  const cab = new THREE.Mesh(paramGeometry(cabinPoint, opts.lod ? 40 : 80, opts.lod ? 24 : 40), roofPaint); body.add(cab);

  // Windows: chrome surround first, glass just outside it.
  const wins = [
    [0.235, 0.51, 0.075, 0.262], [0.545, 0.835, 0.075, 0.262],   // right rear, right front
    [0.235, 0.51, 0.738, 0.925], [0.545, 0.835, 0.738, 0.925],   // left side
    [0.865, 0.988, 0.25, 0.75],                                  // windshield
    [0.02, 0.215, 0.27, 0.73],                                   // rear window
  ];
  for (const [u0, u1, v0, v1] of wins) {
    const du = (u1 - u0) * 0.04, dv = (v1 - v0) * 0.06;
    body.add(new THREE.Mesh(patch(cabinPoint, u0 - du, u1 + du, v0 - dv, v1 + dv, 0.004, 7, opts.lod ? 7 : 18), m.chrome));
    body.add(new THREE.Mesh(patch(cabinPoint, u0, u1, v0, v1, 0.008, 7, opts.lod ? 7 : 18), m.glass));
  }
  // interior: maroon bench seats, painted metal dash, big thin steering wheel
  for (const [z, h] of [[-0.14, 0.62], [0.78, 0.5]]) {
    const back = new THREE.Mesh(new RoundedBoxGeometry(1.26, h, 0.18, 2, 0.06), m.interior); back.position.set(0, 0.62 + h / 2, z + 0.12); back.rotation.x = 0.12; body.add(back);
    const cush = new RoundedBoxGeometry(1.26, 0.16, 0.5, 2, 0.06), c = new THREE.Mesh(cush, m.interior); c.position.set(0, 0.62, z - 0.18); body.add(c);
  }
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.2, 0.32, 2, 0.05), m.dashPaint); dash.position.set(0, 0.86, -0.66); body.add(dash);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.013, 8, 32), m.rubber); sw.position.set(0.36, 1.08, -0.5); sw.rotation.x = -1.15; body.add(sw);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.45, 8), m.rubber); col.position.set(0.36, 0.98, -0.62); col.rotation.x = 1.0; body.add(col);
  // underbody to close the tub, wheel-well liners
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.1, L - 0.5), m.under); under.position.y = 0.37; body.add(under);
  const linerM = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 1, side: THREE.DoubleSide });
  for (const az of [FRONT_AXLE, REAR_AXLE]) for (const sx of [-1, 1]) {
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 20, 1, true, 0, Math.PI), linerM);
    liner.rotation.z = Math.PI / 2; liner.position.set(sx * 0.62, WHEEL_R, az); body.add(liner);
  }

  // where the body surface is, so trim sits on it rather than inside it
  const tOfX = (x, front) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; (halfWidth(front ? mid : -mid) > Math.abs(x)) ? (lo = mid) : (hi = mid); } return lo; };
  const frontZ = (x) => zOf(tOfX(x, true)), rearZ = (x) => zOf(-tOfX(x, false));

  // grille: wide chrome surround with rounded ends, horizontal bars + fine verticals
  const grille = new THREE.Group();
  const gw = 0.86, gh = 0.24, gz = frontZ(0) - 0.012;
  const surround = new THREE.Mesh(new RoundedBoxGeometry(gw + 0.06, gh + 0.06, 0.05, 3, 0.07), m.chrome); grille.add(surround);
  const hole = new THREE.Mesh(new RoundedBoxGeometry(gw, gh, 0.06, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.8 })); hole.position.z = -0.006; grille.add(hole);
  for (let i = 0; i < 5; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(gw - 0.04, 0.012, 0.03), m.chrome); bar.position.set(0, -gh / 2 + 0.035 + i * (gh - 0.07) / 4, -0.02); grille.add(bar); }
  for (let i = 0; i < 23; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.006, gh - 0.02, 0.025), m.chrome); bar.position.set(-gw / 2 + 0.03 + i * (gw - 0.06) / 22, 0, -0.025); grille.add(bar); }
  grille.position.set(0, 0.62, gz + 0.12); body.add(grille);

  const lights = { head: [], tail: [], brake: [], indL: [], indR: [] };
  for (const sx of [-1, 1]) {
    // headlamp pod in body colour, chrome bezel, convex lens
    const hx = sx * 0.575, hy = 0.76, hz = frontZ(0.62) - 0.02;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.22, 32), paint); pod.rotation.x = Math.PI / 2; pod.position.set(hx, hy, hz + 0.02); body.add(pod);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 36), m.chrome); bezel.position.set(hx, hy, hz - 0.09); body.add(bezel);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 12, 0, Math.PI * 2, 0, 0.55), m.lens.clone());
    lens.rotation.x = -Math.PI / 2; lens.position.set(hx, hy, hz - 0.035); body.add(lens); lights.head.push(lens);
    // parking lamps at the grille ends, indicators below the bumper
    const park = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 8), m.amber.clone()); park.scale.z = 0.5;
    park.position.set(sx * 0.52, 0.6, frontZ(0.52) - 0.02); body.add(park); (sx < 0 ? lights.indL : lights.indR).push(park);
    // tail lamp cluster: tall rounded lens in a chrome rim on the wing tip
    const tz = rearZ(0.64);
    const rim = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.24, 0.04, 2, 0.04), m.chrome); rim.position.set(sx * 0.64, 0.76, tz + 0.0); body.add(rim);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.2, 0.04, 2, 0.035), m.tail.clone()); tl.position.set(sx * 0.64, 0.77, tz + 0.012); body.add(tl); lights.tail.push(tl);
    const rev = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.05, 0.03, 2, 0.015), m.lens); rev.position.set(sx * 0.64, 0.66, tz + 0.01); body.add(rev);
  }
  // fender mirror on the driver's (right) wing
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.15, 8), m.chrome); stalk.position.set(0.6, 1.04, -1.25); body.add(stalk);
  const mir = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10), m.chrome); mir.scale.set(1, 0.8, 0.4); mir.position.set(0.6, 1.13, -1.25); body.add(mir);
  // chrome side strip along the flank and drip rails along the roof edge
  const strip = (pts, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 6); body.add(new THREE.Mesh(g, m.chrome)); };
  for (const sx of [-1, 1]) {
    const pts = [], q = new THREE.Vector3();
    for (let i = 0; i <= 24; i++) { const t = 0.82 - i / 24 * 1.7; const W = halfWidth(t); pts.push(new THREE.Vector3(sx * (W + 0.004), 0.8, zOf(t))); }
    strip(pts, 0.008);
    const rail = [];
    for (let i = 0; i <= 30; i++) { const u = 0.2 + i / 30 * 0.66; cabinPoint(u, sx > 0 ? 0.25 : 0.75, q); rail.push(q.clone().add(new THREE.Vector3(sx * 0.006, 0.004, 0))); }
    strip(rail, 0.009);
  }
  // door handles, boot handle
  for (const sx of [-1, 1]) for (const z of [-0.62, 0.36]) { const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.09, 4, 6), m.chrome); h.rotation.x = Math.PI / 2; h.position.set(sx * (halfWidth(-z / HALF) + 0.012), 0.9, z + 0.18); body.add(h); }
  const bh = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.16, 4, 8), m.chrome); bh.rotation.z = Math.PI / 2; bh.position.set(0, 0.86, rearZ(0) - 0.08); body.add(bh);

  // bumpers: chrome blade wrapping round the corners, with overriders
  const bumper = (z, dir, y) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = -1 + 2 * i / 24; pts.push(new THREE.Vector3(a * 0.85, y, z + dir * 0.16 * Math.pow(Math.abs(a), 5))); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.06, 12);
    const b = new THREE.Mesh(geo, m.chrome); b.scale.y = 0.7; b.position.y = y * 0.3; body.add(b);
    for (const sx of [-0.36, 0.36]) {
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 4, 12), m.chrome);
      o.position.set(sx, y + 0.04, z - dir * 0.025); body.add(o);
    }
  };
  bumper(frontZ(0) - 0.07, 1, 0.43); bumper(rearZ(0) + 0.07, -1, 0.46);
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), opts.taxi ? m.taxiPlate : m.plate); pf.position.set(0, 0.33, frontZ(0) - 0.06); pf.rotation.y = Math.PI; body.add(pf);
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), opts.taxi ? m.taxiPlate : m.plate); pr.position.set(0, 0.62, rearZ(0) + 0.025); pr.rotation.x = -0.25; body.add(pr);

  // wheels live outside the sprung body so they stay planted
  const wheels = [];
  for (const az of [FRONT_AXLE, REAR_AXLE]) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * TRACK, WHEEL_R, az);
    const wh = buildWheel(m, opts.lod); if (sx < 0) wh.rotation.y = Math.PI;
    pivot.add(wh); car.add(pivot);
    wheels.push({ pivot, wheel: wh, front: az === FRONT_AXLE, side: sx });
  }
  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // windscreen wipers: two black arms parked at the base of the glass, sweeping in its plane
  const wipers = [];
  {
    const A = new THREE.Vector3(), B = new THREE.Vector3(); cabinPoint(0.982, 0.5, A); cabinPoint(0.87, 0.5, B);
    const up = B.clone().sub(A).normalize(), right = new THREE.Vector3(1, 0, 0), nrm = new THREE.Vector3().crossVectors(right, up).normalize();
    const basis = new THREE.Matrix4().makeBasis(right, up, nrm), wm = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.6, metalness: 0.3 });
    for (const px of [-0.42, 0.08]) {
      const frame = new THREE.Group(); frame.quaternion.setFromRotationMatrix(basis); frame.position.copy(A).addScaledVector(nrm, 0.018).add(new THREE.Vector3(px, 0, 0)); body.add(frame);
      const arm = new THREE.Group(); frame.add(arm);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.46, 0.006), wm); rod.position.y = 0.23; arm.add(rod);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.4, 0.009), wm); blade.position.set(0, 0.3, 0.005); arm.add(blade);
      arm.rotation.z = -1.45; // parked flat along the base of the glass
      wipers.push(arm);
    }
  }
  car.userData = { body, wheels, lights, paint, wipers };
  return car;
}
