// Traffic vehicles, all procedural: Ambassador and kaali-peeli taxi
// variants, a red double-decker bus, a painted goods truck, scooters,
// bicycles and a handcart. Each prototype is flattened to one mesh per
// material so a street full of traffic stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildAmbassador, buildWheel } from './ambassador.js';
import { canvas, tex, rng } from './util.js';
import { drawBusBoard } from './signs.js';
import { drawTailgate } from './design/truck.js';
import { drawBusSide, drawRouteBoard } from './design/bus.js';
import { drawTaxiRearGlass } from './design/taxi.js';

export function flatten(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    const key = o.material.uuid;
    if (!byMat.has(key)) byMat.set(key, { m: o.material, gs: [] });
    byMat.get(key).gs.push(g);
  });
  const out = new THREE.Group();
  for (const { m, gs } of byMat.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(gs), m); mesh.castShadow = true; mesh.receiveShadow = true; out.add(mesh);
  }
  return out;
}

const mat = (o) => new THREE.MeshStandardMaterial(o);
function busTexture(route, dest) {
  const [c, g] = canvas(1024, 512); // side of bus: 10 m x 4.4 m
  try { drawBusSide(g, 0, 0, 1024, 512, { route, dest, seed: route.length * 31 + dest.length, ad: true }); return tex(c); } catch (e) { /* fall back to the plain livery below */ }
  g.fillStyle = '#b3161b'; g.fillRect(0, 0, 1024, 512);
  for (const y0 of [70, 300]) { // window rows (dark glass with pillars)
    g.fillStyle = '#1a2026'; g.fillRect(30, y0, 964, 110);
    const sky = g.createLinearGradient(0, y0, 0, y0 + 110); sky.addColorStop(0, 'rgba(200,190,170,0.25)'); sky.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sky; g.fillRect(30, y0, 964, 110);
    g.fillStyle = '#b3161b'; for (let x = 30; x < 1000; x += 107) g.fillRect(x, y0, 10, 110);
    // passengers' heads
    for (let x = 50; x < 990; x += 30 + Math.random() * 40) { g.fillStyle = '#2b1a12'; g.beginPath(); g.arc(x, y0 + 70, 11, 0, 7); g.fill(); }
  }
  g.fillStyle = '#eadfc4'; g.fillRect(0, 205, 1024, 34); g.fillRect(0, 440, 1024, 14); // cream bands
  g.fillStyle = '#1a2026'; g.fillRect(860, 300, 120, 200); // entry door at the back
  g.fillStyle = '#222'; g.fillRect(0, 490, 1024, 22);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(60,30,20,${Math.random() * 0.2})`; g.fillRect(Math.random() * 1024, 380 + Math.random() * 130, 3, 3); }
  g.font = '40px "Teko", sans-serif'; g.fillStyle = '#f5e9c8'; g.fillText(route, 60, 232);
  return tex(c);
}
function busFront(route, dest) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#b3161b'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#1a2026'; g.fillRect(20, 50, 216, 60); g.fillRect(20, 140, 216, 70);
  try { drawRouteBoard(g, 30, 6, 196, 40, { route, dest }); } catch (e) { drawBusBoard(g, 30, 8, 196, 36, `${route}  ${dest}`); }
  g.fillStyle = '#eadfc4'; g.fillRect(0, 115, 256, 16);
  return tex(c);
}

const PROTOS = {};
export function prototypes() {
  if (PROTOS.ready) return PROTOS;
  const amb = (color, extra = {}) => { const c = buildAmbassador({ color, lod: true, seed: color, ...extra }); return { obj: flatten(c), lights: c.userData.lights, len: 4.4, w: 1.7 }; };
  // Premier Padmini-style kaali-peeli taxi: smaller and boxier than the Ambassador,
  // flat sides, a short upright cabin, a wide grille with round lamps, roof rack.
  PROTOS.taxi = (() => {
    const g = new THREE.Group();
    const black = new THREE.MeshPhysicalMaterial({ color: 0x0f0f0f, roughness: 0.35, clearcoat: 0.6 });
    const yellow = new THREE.MeshPhysicalMaterial({ color: 0xf2c51a, roughness: 0.4, clearcoat: 0.4 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1a2226, roughness: 0.08, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0xfff8e8, roughness: 0.05, emissive: 0xffe7b0, emissiveIntensity: 0 });
    const tail = new THREE.MeshPhysicalMaterial({ color: 0x8a0a06, roughness: 0.2, emissive: 0xff1500, emissiveIntensity: 0 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.66, 3.95, 4, 0.16), black); body.position.y = 0.64; g.add(body);
    // tapered glasshouse: a rounded box whose top is pulled in (tumblehome) and raked front and back
    const taper = (geo, h, rakeF, rakeR, tumble) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), k = (y + h / 2) / h; // 0 bottom .. 1 top
        p.setX(i, p.getX(i) * (1 - tumble * k));
        const z = p.getZ(i); p.setZ(i, z < 0 ? z + rakeF * k : z - rakeR * k);
      }
      geo.computeVertexNormals(); return geo;
    };
    const gh = taper(new RoundedBoxGeometry(1.4, 0.5, 2.05, 4, 0.12), 0.5, 0.38, 0.3, 0.12);
    const glassHouse = new THREE.Mesh(gh, glass); glassHouse.position.set(0, 1.21, 0.12); g.add(glassHouse);
    const roofG = taper(new RoundedBoxGeometry(1.24, 0.08, 1.42, 4, 0.04), 0.08, 0.02, 0.02, 0.02);
    const roof = new THREE.Mesh(roofG, yellow); roof.position.set(0, 1.47, 0.16); g.add(roof);
    // pillars in roof yellow: A (raked), B, C (raked)
    for (const sx of [-1, 1]) {
      const pa = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.08), yellow); pa.position.set(sx * 0.655, 1.21, -0.71); pa.rotation.x = 0.65; pa.rotation.z = sx * 0.12; g.add(pa);
      const pb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.1), yellow); pb.position.set(sx * 0.665, 1.21, 0.12); pb.rotation.z = sx * 0.12; g.add(pb);
      const pc = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.22), yellow); pc.position.set(sx * 0.65, 1.21, 0.99); pc.rotation.x = -0.54; pc.rotation.z = sx * 0.12; g.add(pc);
    }
    // the driver's own painted words and stickers on the rear glass (design stream)
    try {
      const [rc, rg] = canvas(512, 256); rg.clearRect(0, 0, 512, 256); drawTaxiRearGlass(rg, 0, 0, 512, 256, { seed: 21 });
      const rt = tex(rc), rm = new THREE.MeshStandardMaterial({ map: rt, transparent: true, alphaTest: 0.25, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
      const rp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.46), rm); rp.position.set(0, 1.2, 1.0); rp.rotation.x = -0.54; g.add(rp);
    } catch (e) { /* plain glass */ }
    const sill = new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.05, 2.1, 2, 0.02), chrome); sill.position.set(0, 0.97, 0.12); g.add(sill);
    // nose: wide grille, two round headlamps, chrome bumpers
    const gr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.02), dark); gr.position.set(0, 0.66, -1.985); g.add(gr);
    for (let i = 0; i < 4; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.02), chrome); bar.position.set(0, 0.6 + i * 0.04, -1.99); g.add(bar); }
    const lights = { head: [], tail: [] };
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), lens); l.position.set(sx * 0.58, 0.67, -1.99); l.rotation.y = Math.PI; g.add(l); lights.head.push(l);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 20), chrome); ring.position.set(sx * 0.58, 0.67, -1.992); g.add(ring);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.02), tail); t.position.set(sx * 0.56, 0.68, 1.985); g.add(t); lights.tail.push(t);
    }
    for (const z of [-2.0, 2.0]) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.1, 0.08, 2, 0.03), chrome); b.position.set(0, 0.42, z); g.add(b); }
    // meter flag on the left front wing, roof rack
    const flagM = new THREE.MeshStandardMaterial({ color: 0xc8231c, roughness: 0.6 });
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.25, 0.03), dark); pole.position.set(-0.66, 1.02, -1.25); g.add(pole);
    const meter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.1), dark); meter.position.set(-0.66, 1.2, -1.25); g.add(meter);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.12), flagM); flag.position.set(-0.66, 1.37, -1.25); g.add(flag);
    const steel = new THREE.MeshStandardMaterial({ color: 0x9a9a96, metalness: 0.7, roughness: 0.4 });
    for (const x of [-0.5, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1.4), steel); r.position.set(x, 1.56, 0.2); g.add(r); }
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.03, 0.03), steel); r.position.set(0, 1.56, -0.45 + i * 0.32); g.add(r); }
    for (const az of [-1.2, 1.2]) for (const sx of [-1, 1]) { const w = buildWheel({ tyre: dark, chrome, steel }, true); w.scale.setScalar(0.9); w.position.set(sx * 0.68, 0.3, az); if (sx < 0) w.rotation.y = Math.PI; g.add(w); }
    return { obj: flatten(g), lights, len: 3.95, w: 1.55 };
  })();
  PROTOS.white = amb(0xeae6dc); PROTOS.grey = amb(0x8d8f8a); PROTOS.blue = amb(0x2b4a73); PROTOS.maroon = amb(0x6a1d22); PROTOS.cream = amb(0xd8c7a0);
  // double-decker bus
  const routes = [['123', 'COLABA'], ['66', 'DADAR'], ['84', 'WORLI'], ['1', 'MUSEUM'], ['138', 'BACKBAY']];
  PROTOS.bus = routes.map(([r, d]) => {
    const g = new THREE.Group(), side = mat({ map: busTexture(r, d), roughness: 0.55 }), front = mat({ map: busFront(r, d), roughness: 0.5 });
    const red = mat({ color: 0xb3161b, roughness: 0.5 }), black = mat({ color: 0x141414, roughness: 0.9 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.45, 4.1, 10.2, 3, 0.25), red); body.position.y = 2.55; g.add(body);
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 4.0), side); p.position.set(sx * 1.231, 2.55, 0); p.rotation.y = sx * Math.PI / 2; if (sx < 0) p.scale.x = -1; g.add(p);
    }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.9), front); f.position.set(0, 2.55, -5.11); f.rotation.y = Math.PI; g.add(f);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.9), front); back.position.set(0, 2.55, 5.11); g.add(back);
    for (const z of [-3.4, 3.2]) for (const sx of [-1, 1]) { const w = buildWheel({ tyre: black, chrome: black, steel: black }, true); w.scale.setScalar(1.5); w.position.set(sx * 1.0, 0.5, z); g.add(w); }
    return { obj: flatten(g), len: 10.2, w: 2.45, bus: true };
  });
  // goods truck: rounded cab, wooden cargo box painted with folk art
  const truck = () => {
    const g = new THREE.Group(), [c, x] = canvas(512, 256);
    try { drawTailgate(x, 0, 0, 512, 256, { seed: 9 }); } catch (e) { x.fillStyle = '#d96a1c'; x.fillRect(0, 0, 512, 256); }
    const art = mat({ map: tex(c), roughness: 0.8 }), cab = mat({ color: 0x2f6b9a, roughness: 0.45 }), wood = mat({ color: 0xc0501a, roughness: 0.85 }), black = mat({ color: 0x131313, roughness: 0.9 });
    const glass = mat({ color: 0x1d262c, roughness: 0.1, metalness: 0.2 });
    const cb = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.9, 1.8, 3, 0.25), cab); cb.position.set(0, 1.75, -2.6); g.add(cb);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.7), glass); ws.position.set(0, 2.15, -3.51); ws.rotation.y = Math.PI; g.add(ws);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 4.4), wood); box.position.set(0, 2.0, 0.6); g.add(box);
    const rear = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.75), art); rear.position.set(0, 2.0, 2.81); g.add(rear);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 6.6), black); chassis.position.set(0, 0.85, -0.3); g.add(chassis);
    for (const z of [-2.6, 1.6]) for (const sx of [-1, 1]) { const w = buildWheel({ tyre: black, chrome: black, steel: black }, true); w.scale.setScalar(1.35); w.position.set(sx * 0.95, 0.45, z); g.add(w); }
    return { obj: flatten(g), len: 6.6, w: 2.3 };
  };
  PROTOS.truck = truck();
  // two-wheelers and a handcart, with simple riders
  const rider = (g, shirt, y = 0.75) => {
    const skin = mat({ color: 0x6b4430, roughness: 0.8 }), cloth = mat({ color: shirt, roughness: 0.9 }), trousers = mat({ color: 0x2a2a30, roughness: 0.9 });
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 4, 8), cloth); t.position.set(0, y + 0.45, 0.05); t.rotation.x = -0.15; g.add(t);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), skin); h.position.set(0, y + 0.92, -0.02); g.add(h);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, 7, 0, 1.5), mat({ color: 0x111111 })); hair.position.copy(h.position).add(new THREE.Vector3(0, 0.02, 0.01)); g.add(hair);
    for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 6), trousers); l.position.set(sx * 0.12, y - 0.05, -0.18); l.rotation.x = 1.2; g.add(l);
      const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.4, 4, 6), cloth); a.position.set(sx * 0.24, y + 0.55, -0.22); a.rotation.x = 1.0; g.add(a); }
  };
  PROTOS.scooter = [0x7fa7b8, 0xc6d7c0, 0xd8d2c2].map((col, i) => {
    const g = new THREE.Group(), body = mat({ color: col, roughness: 0.35 }), black = mat({ color: 0x141414, roughness: 0.9 });
    const rear = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), body); rear.scale.set(0.75, 0.75, 1.1); rear.position.set(0, 0.48, 0.35); g.add(rear);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.55, 0.12), body); legs.position.set(0, 0.5, -0.45); g.add(legs);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.6), black); floor.position.set(0, 0.25, -0.12); g.add(floor);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.55), black); seat.position.set(0, 0.85, 0.3); g.add(seat);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), black); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.05, -0.5); g.add(bar);
    for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 6, 14), black); w.rotation.y = Math.PI / 2; w.position.set(0, 0.2, z); g.add(w); }
    rider(g, [0xe8e4d8, 0x8aa6c8, 0xc89a6a][i], 0.7);
    return { obj: flatten(g), len: 1.8, w: 0.7, small: true };
  });
  PROTOS.cycle = [0xf2f0ea, 0x9a3a2a].map((shirt) => {
    const g = new THREE.Group(), black = mat({ color: 0x151515, roughness: 0.6, metalness: 0.4 });
    for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 20), black); w.rotation.y = Math.PI / 2; w.position.set(0, 0.36, z); g.add(w); }
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.0), black); fr.position.set(0, 0.7, 0); fr.rotation.x = 0.2; g.add(fr);
    rider(g, shirt, 0.72);
    return { obj: flatten(g), len: 1.8, w: 0.6, small: true };
  });
  PROTOS.cart = (() => { // thela: wooden handcart loaded with sacks, pushed by a porter
    const g = new THREE.Group(), wood = mat({ color: 0x7a5232, roughness: 0.9 }), sack = mat({ color: 0xc8b07a, roughness: 1 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 2.2), wood); bed.position.y = 0.7; g.add(bed);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), sack); s.scale.set(1, 0.6, 1.3); s.position.set((i % 2 - 0.5) * 0.5, 0.95 + (i > 3 ? 0.3 : 0), -0.7 + (i % 3) * 0.6); g.add(s); }
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16), wood); w.rotation.y = Math.PI / 2; w.position.set(sx * 0.62, 0.4, 0); g.add(w); }
    const p = new THREE.Group(); rider(p, 0xd8d0c0, 0.45); p.position.set(0, 0.05, 1.5); p.rotation.y = 0; g.add(p);
    return { obj: flatten(g), len: 3.2, w: 1.3, small: true };
  })();
  PROTOS.ready = true;
  return PROTOS;
}
