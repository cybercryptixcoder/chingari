// What moves: the commuters' train crossing, the spark, crows and kites, people on the street, the lemon-and-chilli
// charm under the car. Everything is painted flat like the set (look.js), built here from simple solids.
import * as THREE from 'three';
import { Bucket, paintMaterial, PAL } from './look.js';
import { rng, pick, shade } from './util.js';

const mat = paintMaterial({ side: THREE.DoubleSide });
const SKIN = [0x8a5a3a, 0xa06a44, 0x6e4630, 0xb07a50, 0x7a4e34];
const SARI = [0xd4384e, 0xff8a2a, 0xf6c445, 0x2ec4c4, 0x8e5bd6, 0x3fbf7f, 0xe8413c];
const SHIRT = [0xf7f0dc, 0x3d8bd8, 0xe8413c, 0xf6c445, 0x3fbf7f, 0xe9e2cf, 0xff8a2a, 0x2b6fb3];

// a person, painted flat like the set: legs and arms are their own pieces so walkers swing them; a head with hair (a bun,
// a cap, a topi), a sari with its pallu and border, a shirt over trousers or a lungi. Faces -z unless turned.
const HAIR = [0x1a1412, 0x221a16, 0x2a201a, 0x3a2c22];
const PANTS = [0xf7f0dc, 0x2a2a3a, 0x5a4a3a, 0x3a4a6a, 0x6a5a48, 0xe9e2cf];
const LUNGI = [0x2b6fb3, 0x3fbf7f, 0xc0392b, 0x8e5bd6, 0xf7f0dc];
function limb(color, len, r0, r1, x, y, z) {          // a hanging limb whose pivot is at its top (shoulder or hip)
  const B = new Bucket(); B.add(new THREE.CylinderGeometry(r0, r1, len, 7), color, 0, -len / 2, 0);
  const m = B.mesh(mat); m.position.set(x, y, z); return m;
}
export function person(seed, kind = 'man', opt = {}) {
  const r = rng(seed), B = new Bucket(), sk = pick(r, SKIN), child = kind === 'child';
  const h = child ? 1.1 + r() * 0.15 : kind === 'woman' ? 1.58 + r() * 0.12 : 1.66 + r() * 0.16;
  const g = new THREE.Group(), legs = [], arms = [];
  const hip = h * 0.48, sh = h * 0.8, head = child ? 0.13 : 0.115;
  let sleeve;
  if (kind === 'woman') {
    const sari = opt.sari ?? pick(r, SARI), border = pick(r, [0xf6c445, 0xd4384e, 0x2b6fb3, 0x3fbf7f].filter((c) => c !== sari));
    B.add(new THREE.CylinderGeometry(0.17, 0.3, hip + 0.06, 10), sari, 0, (hip + 0.06) / 2, 0);            // the pleated skirt
    B.add(new THREE.CylinderGeometry(0.302, 0.305, 0.07, 10), border, 0, 0.05, 0);                          // its border
    B.add(new THREE.CylinderGeometry(0.15, 0.17, sh - hip, 9), shade(sari, 0.88), 0, (sh + hip) / 2, 0);   // the blouse under it
    const pallu = new THREE.BoxGeometry(0.2, sh - hip + 0.35, 0.04); pallu.rotateZ(0.35);
    B.add(pallu, sari, -0.07, (sh + hip) / 2 - 0.05, 0.13);                                                // the pallu across the chest
    B.add(new THREE.BoxGeometry(0.26, sh - 0.2, 0.03), sari, -0.08, sh / 2 + 0.25, -0.16);                // and down the back
    sleeve = sk;
    for (const sx of [-1, 1]) legs.push(limb(sk, 0.08, 0.035, 0.035, sx * 0.07, 0.08, 0));              // ankles under the hem
  } else {
    const shirt = opt.shirt ?? (child ? pick(r, [0xe8413c, 0xf6c445, 0x2ec4c4]) : pick(r, SHIRT));
    const lungi = !child && kind === 'man' && r() < 0.35;
    B.add(new THREE.CylinderGeometry(0.17, 0.155, sh - hip + 0.08, 9), shirt, 0, (sh + hip) / 2 - 0.02, 0);
    B.add(new THREE.CylinderGeometry(0.19, 0.17, 0.07, 9), shade(shirt, 0.9), 0, sh - 0.02, 0);           // shoulders
    if (lungi) {
      const c = pick(r, LUNGI); B.add(new THREE.CylinderGeometry(0.16, 0.2, hip * 0.8, 9), c, 0, hip * 0.6, 0);
      B.add(new THREE.CylinderGeometry(0.202, 0.205, 0.05, 9), shade(c, 0.6), 0, hip * 0.25, 0);
      for (const sx of [-1, 1]) legs.push(limb(sk, hip * 0.25, 0.04, 0.035, sx * 0.08, hip * 0.22, 0));
    } else {
      const c = child ? 0x2b4a8a : pick(r, PANTS);
      for (const sx of [-1, 1]) legs.push(limb(c, hip, 0.07, 0.055, sx * 0.085, hip, 0));
    }
    sleeve = r() < 0.5 ? shirt : sk;
  }
  B.add(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 6), sk, 0, sh + 0.04, 0);                             // neck
  B.add(new THREE.IcosahedronGeometry(head, 1), sk, 0, sh + 0.08 + head, 0);                                 // head
  const hair = pick(r, HAIR), hy = sh + 0.08 + head;
  const cap = new THREE.SphereGeometry(head * 1.06, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.5); cap.rotateX(-0.35);
  B.add(cap, hair, 0, hy + 0.005, 0.012);
  if (kind === 'woman') { B.add(new THREE.IcosahedronGeometry(0.06, 0), hair, 0, hy - 0.01, 0.11); B.add(new THREE.IcosahedronGeometry(0.018, 0), 0xd4384e, 0, hy + 0.04, -head * 0.98); }
  if (kind === 'cap') B.add(new THREE.CylinderGeometry(head * 1.02, head * 1.05, 0.09, 10), 0xf7f0dc, 0, hy + head * 0.55, 0);   // a Gandhi topi
  if (kind === 'man' && r() < 0.4) B.add(new THREE.BoxGeometry(0.14, 0.03, 0.04), hair, 0, hy - head * 0.45, -head * 0.95);       // a moustache
  B.add(new THREE.IcosahedronGeometry(0.13, 1), 0x2a1a14, 0.33, 0.06, 0); B.add(new THREE.ConeGeometry(0.07, 0.18, 4).rotateZ(Math.PI / 2), 0xd4a020, 0.5, 0.05, 0);   // round head, beak
    B.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, -0.55, 0, -0.16, -0.55, 0, 0.16], 3)), 0x2a1a14);   // fanned tail
    const body = B.mesh(mat); g.add(body);
  for (const sx of [-1, 1]) {
    const a = limb(sleeve, sh - hip - 0.05, 0.045, 0.04, sx * 0.21, sh - 0.03, 0); a.rotation.z = sx * 0.12; g.add(a); arms.push(a);
    const hand = new Bucket(); hand.add(new THREE.IcosahedronGeometry(0.045, 0), sk, 0, -(sh - hip) + 0.02, 0); a.add(hand.mesh(mat));
  }
  for (const l of legs) g.add(l);
  for (const l of legs) { const f = new Bucket(); f.box(0.09, 0.05, 0.2, 0x2a1a14, 0, -l.position.y + 0.025, -0.04); l.add(f.mesh(mat)); }
  g.userData = { h, legs, arms }; return g;
}

// the black-and-yellow auto-rickshaw that pootles up and down the deep street
export function auto(seed) {
  const r = rng(seed), B = new Bucket(), Y = 0xf6c445, K = 0x1f2a22;
  B.pbox(1.25, 0.55, 2.3, { front: K, side: K, top: 0x2a3a30 }, 0, 0.55, 0);                    // the tub
  B.pbox(1.3, 0.1, 2.35, { front: Y, side: Y }, 0, 0.86, 0);                                     // the yellow waist band
  B.pbox(1.35, 0.08, 2.0, { front: 0x1a1a1a, side: 0x1a1a1a, top: 0x1a1a1a }, 0, 1.92, 0.15);   // the canvas roof
  B.pbox(1.3, 0.9, 0.06, { front: Y, side: Y }, 0, 1.45, -0.95);                                // the cowl round the windscreen
  B.pbox(1.0, 0.5, 0.03, { front: 0x9fd2e0, side: 0x9fd2e0 }, 0, 1.45, -0.99);
  for (const sx of [-1, 1]) B.box(0.05, 1.05, 0.05, Y, sx * 0.64, 1.4, 0.95);
  B.pbox(1.3, 0.9, 0.06, { front: K, side: K }, 0, 1.45, 1.05);
  B.box(0.3, 0.12, 0.1, 0xffe070, 0, 0.75, -1.18, 0, 1);                                          // headlamp
  for (const [x, z] of [[0, -1.0], [-0.55, 0.8], [0.55, 0.8]]) B.add(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12).rotateZ(Math.PI / 2), 0x1a1a1a, x, 0.24, z);
  const m = B.mesh(mat);
  const driver = person(Math.floor(r() * 1e6), 'man'); driver.scale.setScalar(0.85); driver.position.set(0, 0.35, -0.45); m.add(driver);
  return m;
}

export function buildLife(scene, meta) {
  const live = { people: [], crows: [], kites: [] };
  const r = rng(9);
  // people: a few hand-placed groups like his image (left: a mother and child, a man in a cap, a shopkeeper; right: the
  // vegetable cart woman, the cook) plus walkers going up and down the street
  const place = (kind, x, z, ry = 0, walk = 0, pose = 0, opt = {}) => {
    const p = person(Math.floor(r() * 1e6), kind, opt); p.position.set(x, 0, z); p.rotation.y = ry; scene.add(p);
    if (pose) for (const a of p.userData.arms) a.rotation.x = -pose * (0.6 + r() * 0.5);    // reaching, gesturing, holding
    live.people.push({ m: p, walk, x0: x, z0: z, ph: r() * 6, speed: 0.9 + r() * 0.5, idle: !walk }); return p;
  };
  // the near groups, like his image: a mother and child at the cafe counter, a man in a topi, the cook and his customer
  place('woman', -3.7, -9.6, 0.7); place('child', -3.15, -9.2, 0.4); place('cap', -2.7, -12.6, 0.2);
  place('man', -4.3, -14.0, 1.3, 0, 1); place('woman', 3.0, -12.4, -0.7, 0, 1); place('man', 4.2, -9.9, -1.4, 0, 1);
  place('man', 3.4, -9.4, 2.4); place('child', -2.3, -16.5, 0.1);
  // right beside the car, at the stalls spilling onto the road: the cafe's man behind his jars, a mother and child buying,
  // the cook at his kadhai and a customer waiting
  place('cap', -3.2, -3.9, Math.PI - 0.55, 0, 1, { shirt: 0xf7f0dc });   // the cafe man in white behind his jars
  { // the mother turned three-quarters, a hand on her child's shoulder
    const m = place('woman', -1.35, -2.4, 0.5, 0, 0, { sari: 0xd4384e }); m.scale.setScalar(1.15); m.userData.arms[0].rotation.set(-0.5, 0, 0.5); live.people.at(-1).idle = false;
    const c = place('child', -0.95, -2.85, 0.6); c.scale.setScalar(1.15);
  }   // his poster's red-sari mother and child, lower left
  { const cook = place('man', 3.55, -5.7, Math.PI / 2 + 0.3, 0, 1); cook.scale.setScalar(1.15); cook.rotation.x = 0; cook.children[0].rotation.x = 0.0; cook.rotation.z = -0.18; }   // the cook leaning over his kadhai place('man', 1.75, -6.3, -Math.PI / 2 + 0.5);
  for (let i = 0; i < 34; i++) {     // the crowd thickens down the street, the way it does near a station
    const side = r() < 0.5 ? -1 : 1, kind = pick(r, ['man', 'man', 'woman', 'cap', 'man', 'woman', 'child']);
    const z = -14 - Math.pow(r(), 0.8) * 44;
    place(kind, side * (0.6 + r() * (z < -27 ? 2.6 : 3.4)), z, r() < 0.5 ? 0 : Math.PI, r() < 0.65 ? (r() < 0.5 ? 1 : -1) : 0, r() < 0.3 ? 1 : 0);
  }
  // the street round the car is busy (design R8): a man in a white kurta and topi on the left, the orange-sari vegetable
  // seller at her handcart on the right, and a few more crossing just ahead
  { const k = place('cap', -1.7, -7.2, 0.4, 0, 0, { shirt: 0xf7f0dc }); k.scale.setScalar(1.15); k.userData.legs[0].rotation.x = 0.4; k.userData.legs[1].rotation.x = -0.35; k.userData.arms[0].rotation.x = -0.3; k.userData.arms[1].rotation.x = 0.3; live.people.at(-1).idle = false; }   // mid-step place('woman', 2.0, -10.4, -0.9, 0, 1, { sari: 0xff8a2a });
  place('man', 1.5, -8.0, Math.PI - 0.3); place('child', -0.8, -9.2, 0.2); place('man', -2.2, -10.5, Math.PI + 0.4, 1); place('woman', 0.9, -12.5, 0.1, -1);
  live.auto = auto(5); live.auto.position.set(-1.2, 0, -48); scene.add(live.auto);
  // the vegetable handcart on the right and the cook's stall
  const cart = new Bucket();
  cart.box(1.6, 0.12, 0.9, 0x8f6123, 0, 0.75, 0); cart.box(1.7, 0.2, 1.0, 0x5a3a1e, 0, 0.62, 0);
  for (let i = 0; i < 26; i++) cart.add(new THREE.IcosahedronGeometry(0.09 + r() * 0.05, 0), pick(r, [0xe8413c, 0xff8a2a, 0x3fbf7f, 0xf6c445, 0x9ad04f]), (r() - 0.5) * 1.4, 0.88 + r() * 0.12, (r() - 0.5) * 0.7);
  for (const s of [-1, 1]) cart.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12).rotateZ(Math.PI / 2), 0x5a3a1e, s * 0.4 + 0.1, 0.42, 0.52 * 1, 0, 0);
  const cm = cart.mesh(mat); cm.position.set(2.6, 0, -11.2); cm.rotation.y = -0.4; scene.add(cm);
  const stall = new Bucket();
  stall.box(1.3, 0.95, 0.8, 0x9aa3a8, 0, 0.47, 0); stall.box(1.35, 0.06, 0.85, 0x6a6a6a, 0, 0.97, 0);
  stall.add(new THREE.CylinderGeometry(0.28, 0.2, 0.12, 12), 0x2a2a2e, -0.3, 1.06, 0); stall.add(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 10), 0x8a8f94, 0.35, 1.12, 0);
  const st = stall.mesh(mat); st.position.set(4.1, 0, -8.6); st.rotation.y = -0.9; scene.add(st);
  live.steam = []; // little puffs off the kettle
  for (let i = 0; i < 5; i++) { const b = new Bucket(); b.add(new THREE.IcosahedronGeometry(0.07, 0), 0xf7f0dc); const m = b.mesh(mat); scene.add(m); live.steam.push({ m, ph: i / 5 }); }
  live.steamAt = new THREE.Vector3(2.54, 1.2, -5.03);     // the cook's kadhai (city_set.py: table at (2.9, 5.2), turned 0.45)
  // crows: flat dark shapes that flap; kites: diamonds with tails on long strings
  for (let i = 0; i < 9; i++) {     // four near crows, five tiny far birds
    const g = new THREE.Group(); const B = new Bucket(); B.box(0.5, 0.18, 0.18, 0x2a1a14, 0, 0, 0);
    B.add(new THREE.IcosahedronGeometry(0.13, 1), 0x2a1a14, 0.33, 0.06, 0); B.add(new THREE.ConeGeometry(0.07, 0.18, 4).rotateZ(Math.PI / 2), 0xd4a020, 0.5, 0.05, 0);   // round head, beak
    B.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, -0.55, 0, -0.16, -0.55, 0, 0.16], 3)), 0x2a1a14);   // fanned tail
    const body = B.mesh(mat); g.add(body);
    const wings = [];
    for (const s of [-1, 1]) {   // a crow's wing: the arm up to a raised wrist, then the hand swept back, ending in fingered primaries
      const v = [0, 0, 0, 0.22, 0, s * 0.12, -0.05, 0.12, s * 0.55,   0, 0, 0, -0.05, 0.12, s * 0.55, -0.28, 0, s * 0.2,
                 -0.05, 0.12, s * 0.55, 0.08, 0.08, s * 0.62, -0.42, 0.02, s * 1.05];
      for (let f = 0; f < 4; f++) { const a0 = -0.42 + f * 0.1; v.push(a0, 0.02, s * (1.05 - f * 0.04), a0 + 0.08, 0.03, s * (1.02 - f * 0.05), a0 - 0.02, 0.0, s * (1.22 - f * 0.05)); }
      const W = new Bucket(); W.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), 0x2a1a14); const w = W.mesh(mat); g.add(w); wings.push({ w, s });
    }
    g.scale.setScalar(i < 4 ? 1.8 : 0.8); scene.add(g);      // four big crows on the left, two small ones further off
    live.crows.push({ g, wings, cx: i < 4 ? -16 + r() * 9 : -12 + r() * 24, cy: i < 4 ? 56 + r() * 10 : 60 + r() * 10, cz: i < 4 ? -72 - r() * 8 : -95 - r() * 10, rad: 4 + r() * 6, sp: 0.25 + r() * 0.2, ph: r() * 6 });
  }
  for (let i = 0; i < 3; i++) {
    const B = new Bucket(); const c = pick(r, [0x4a2a6a, 0x3a2058, 0x5a2f7a]);
    B.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1.1, 0, -0.8, 0, 0, 0, -1.1, 0, 0, 1.1, 0, 0, -1.1, 0, 0.8, 0, 0], 3)), c);
    B.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -1.1, 0, -0.25, -2.2, 0, 0.25, -2.2, 0], 3)), 0xf6c445);
    const k = B.mesh(mat); scene.add(k);
    const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x2a1a14 }));
    scene.add(string);
    live.kites.push({ k, string, x: 9 + i * 4.5 + r() * 1.5, y: 44 + i * 2.5 + r() * 1.5, z: -50 - r() * 4, ph: r() * 6, anchor: new THREE.Vector3(5 + i * 4, 22, -40) });   // near enough that the evening haze doesn't swallow them
  }
  return live;
}

const tmp = new THREE.Vector3();
export function animateLife(live, t, dt, trainNear) {
  for (const p of live.people) {
    const u = p.m.userData;
    if (p.walk) {
      p.m.position.z += p.walk * p.speed * dt * -1; if (p.m.position.z < -58) p.m.position.z = -14; if (p.m.position.z > -12) p.m.position.z = -56;
      p.m.rotation.y = p.walk > 0 ? 0 : Math.PI;
      const st = t * 4.2 * p.speed + p.ph;
      p.m.position.y = Math.abs(Math.sin(st)) * 0.035;
      u.legs.forEach((l, i) => { l.rotation.x = Math.sin(st + i * Math.PI) * 0.45; });
      u.arms.forEach((a, i) => { a.rotation.x = Math.sin(st + (1 - i) * Math.PI) * 0.35; });
    } else if (p.idle) {      // standing people shift their weight and talk with their hands now and then
      p.m.rotation.y += Math.sin(t * 0.3 + p.ph) * 0.0015;
      if (Math.sin(t * 0.7 + p.ph * 3) > 0.85) u.arms[1].rotation.x = -0.5 - Math.sin(t * 5 + p.ph) * 0.3;
    }
  }
  if (live.auto) {     // the auto creeps toward the camera, stops at the cafe, then goes back for another fare
    const k = (t * 0.035 + 0.3) % 1, f = k < 0.5 ? k * 2 : 2 - k * 2;
    live.auto.position.z = -52 + f * 26; live.auto.rotation.y = k < 0.5 ? Math.PI : 0; live.auto.position.x = k < 0.5 ? 1.3 : -1.3;
    live.auto.position.y = Math.abs(Math.sin(t * 9)) * 0.02;
  }
  for (const s of live.steam) {
    const k = (t * 0.45 + s.ph) % 1; s.m.position.copy(live.steamAt).add(tmp.set(Math.sin(k * 6 + s.ph * 9) * 0.08, k * 0.9, 0));
    s.m.scale.setScalar(0.6 + k * 2.2); s.m.visible = k < 0.92;
  }
  for (const c of live.crows) {
    const lift = trainNear * 6;
    const a = t * c.sp + c.ph; c.g.position.set(c.cx + Math.cos(a) * c.rad, c.cy + Math.sin(a * 1.3) * 1.2 + lift, c.cz + Math.sin(a) * c.rad * 0.4);
    c.g.rotation.y = -a + Math.PI / 2;
    const f = Math.sin(t * (2.6 + trainNear * 8) + c.ph) * 0.35;   // a slow, heavy flap for (const w of c.wings) w.w.rotation.x = w.s * (0.3 + f);    // a soft V, flapping
  }
  for (const k of live.kites) {
    const dip = trainNear * 1.5;
    k.k.position.set(k.x + Math.sin(t * 0.7 + k.ph) * 1.2, k.y + Math.sin(t * 0.9 + k.ph * 2) * 0.8 - dip, k.z); k.k.rotation.z = Math.sin(t * 1.3 + k.ph) * 0.25;
    k.k.scale.setScalar(1.1);
    k.string.geometry.setFromPoints([k.k.position.clone(), new THREE.Vector3((k.k.position.x + k.anchor.x) / 2, (k.k.position.y + k.anchor.y) / 2 - 4, (k.k.position.z + k.anchor.z) / 2), k.anchor]);
  }
}

// at both rear corners, a marigold string with a lemon and green chillies (nimbu-mirchi) on a black thread, as his image
// has them; they swing a little as the engine idles
export function charm(car) {
  const charms = [];
  for (const sx of [-0.52, 0.52]) {
    const B = new Bucket();
    B.box(0.01, 0.5, 0.01, 0x1a1412, 0, -0.25, 0);
    for (let i = 0; i < 6; i++) B.add(new THREE.IcosahedronGeometry(0.05, 0), i % 2 ? 0xff8a1a : 0xf6b21a, 0, -0.06 - i * 0.075, 0);   // marigolds
    B.add(new THREE.IcosahedronGeometry(0.07, 1), 0xf2d22a, 0, -0.56, 0);                                                          // the lemon
    for (let i = 0; i < 7; i++) B.add(new THREE.ConeGeometry(0.02, 0.2, 5).rotateZ(Math.PI), i % 2 ? 0x2f8f2a : 0x3fa83a, (i - 3) * 0.026, -0.72, 0);
    B.add(new THREE.IcosahedronGeometry(0.055, 1), 0xf2d22a, 0, -0.86, 0);
    const m = B.mesh(mat); m.position.set(sx, 0.72, 2.28); m.scale.setScalar(0.8); car.add(m); charms.push(m);
  }
  car.userData.charms = charms;
}
