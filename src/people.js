// Pedestrians: instanced, animated walkers in saris, shirts, kurtas and
// safari suits. They stroll both ways on the footpaths, stand at shops,
// and some step out to cross the road, backing off when traffic comes.
import * as THREE from 'three';
import { rng, clamp } from './util.js';
import { FOOT } from './street.js';
import { pickOutfit } from './design/stalls.js';
import { pickUmbrella } from './design/monsoon.js';

const PARTS = {
  torso: new THREE.CapsuleGeometry(0.17, 0.42, 2, 8),
  head: new THREE.SphereGeometry(0.11, 9, 7),
  hair: new THREE.SphereGeometry(0.117, 9, 5, 0, Math.PI * 2, 0, 1.7),
  leg: new THREE.CapsuleGeometry(0.075, 0.68, 2, 6).translate(0, -0.41, 0),
  arm: new THREE.CapsuleGeometry(0.052, 0.5, 2, 5).translate(0, -0.3, 0),
  skirt: new THREE.ConeGeometry(0.34, 0.95, 10, 1, true).translate(0, -0.47, 0),
  drape: new THREE.BoxGeometry(0.06, 0.62, 0.3), // sari pallu over the shoulder
  umb: new THREE.ConeGeometry(0.52, 0.26, 10, 1, true).translate(0, 0.13, 0), // the black monsoon umbrella
  stick: new THREE.CylinderGeometry(0.012, 0.012, 0.62, 4).translate(0, -0.31, 0),
};
const SARI = ['#c8231c', '#e2a01c', '#2a6b4a', '#7a2a6a', '#1d4fa0', '#e86a8a', '#f0e6d0', '#8a3a1a'];
const SHIRT = ['#f2efe6', '#e8e4d8', '#c9d6e6', '#d8c49a', '#9aa7b0', '#7d5a3a', '#e6d3a8', '#b0c8b0', '#3a4a6a'];
const PANTS = ['#2a2a30', '#4a4038', '#c8bfa8', '#5a5a62', '#e8e2d0'];
const SKIN = ['#6b4430', '#7d5038', '#5a3828', '#8a5c40', '#704a34'];

export class People {
  constructor(scene, n = 170, city = null, course = null) {
    this.city = city; this.course = course; this.tmp2 = {};
    this.n = n; this.r = rng(4242); this.list = []; this.rain = 0;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    this.mesh = {};
    for (const k of Object.keys(PARTS)) {
      const m = new THREE.InstancedMesh(PARTS[k], mat, n * (k === 'leg' || k === 'arm' ? 2 : 1));
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m); this.mesh[k] = m;
    }
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const p = { i }; this.reset(p, 0, true); this.list.push(p);
      const set = (k, j, hex) => this.mesh[k].setColorAt(j, c.set(hex));
      set('torso', i, p.top); set('head', i, p.skin); set('hair', i, '#121010'); set('skirt', i, p.top); set('drape', i, p.drapeC); set('umb', i, p.umbC); set('stick', i, '#2a2018');
      for (const s of [0, 1]) { set('leg', i * 2 + s, p.sari ? p.skin : p.pants); set('arm', i * 2 + s, p.sleeve ? p.top : p.skin); }
    }
    for (const m of Object.values(this.mesh)) m.instanceColor.needsUpdate = true;
    this.d = new THREE.Object3D(); this.base = new THREE.Matrix4(); this.tmp = new THREE.Matrix4();
  }
  reset(p, pz, first) {
    const r = this.r;
    p.woman = r() < 0.42; p.sari = p.woman && r() < 0.8;
    p.top = p.sari ? r.pick(SARI) : r.pick(SHIRT); p.pants = r.pick(PANTS); p.skin = r.pick(SKIN); p.sleeve = r() < 0.5 || p.sari;
    p.drapeC = p.top; p.kid = false;
    p.umb = r() < 0.8; p.umbC = r() < 0.82 ? '#141414' : r.pick(['#1d3a8a', '#7a1a1a', '#2a5a3a', '#5a3a6a']);
    try { const u = pickUmbrella(r() * 1e9 | 0); p.umbC = u.canopy.startsWith('#') ? u.canopy : u.colors[0]; } catch (e) { /* keep the plain mix */ } // design stream's monsoon palette
    try { // 1980s crowd palette from the design stream: pale shirts, dark trousers, strong saris with borders
      const o = pickOutfit(r() * 1e9 | 0);
      p.woman = o.kind === 'sari' || o.kind === 'salwar'; p.sari = o.kind === 'sari'; p.salwar = o.kind === 'salwar';
      p.kid = o.kind === 'school'; p.top = o.top; p.pants = o.bottom; p.drapeC = o.border || o.dupatta || o.top;
      if (p.sari) p.top = o.bottom; p.sleeve = r() < 0.5 || p.woman;
    } catch (e) { /* keep the plain palette */ }
    if (this.course) { // the illustrated look: clothes in clear, cheerful colours, never mud
      const bright = (h) => { const c = new THREE.Color(h), o = {}; c.getHSL(o); if (o.s < 0.15 && o.l > 0.7) return h; c.setHSL(o.h, Math.min(0.85, o.s * 1.5 + 0.25), Math.min(0.72, Math.max(0.42, o.l + 0.1))); return '#' + c.getHexString(); };
      const SH = ['#f7f3ea', '#ffd166', '#7fd1c7', '#f28482', '#84a9ff', '#c3e88d', '#ffb4a2', '#a0c4ff', '#ffffff', '#e5989b'];
      if (!p.woman && r() < 0.65) p.top = r.pick(SH); p.top = bright(p.top); p.drapeC = bright(p.drapeC); if (p.pants && r() < 0.4) p.pants = r.pick(['#33415c', '#5c4d7d', '#2b2d42', '#f1e3c8']);
    }
    p.side = r() < 0.5 ? -1 : 1;
    if (this.course) { // walk the edges of the course, ahead and behind the car, never right under the camera
      const C = this.course, ps = C.here ? C.here.s : 0; p.s = Math.max(2, Math.min(C.len - 2, ps + (C.here ? -40 + r() * 230 : r() * 230))); if (Math.abs(p.s - ps) < 10) p.s += 14; // spread along the street ahead, never spawning under the camera
      p.off = 0.5 + r() * 2.6; p.rd = null; p.dir = r() < 0.5 ? -1 : 1;
    } else if (this.city) { // walk the edge of a real road: in the dust between the tarmac and the shops
      const spot = this.city.nodes.size > 20 && this.city.randomRoadNear(this.px || 0, this.pz || 0, first ? 5 : 60, first ? 160 : 170, r, false);
      p.rd = spot ? spot.rd : null; p.s = spot ? spot.s : 0; p.off = 0.8 + r() * 2.6;
    }
    p.x = p.side * (FOOT.inner - 0.3 + r() * 2.9);
    p.z = first ? pz + 40 - r() * 380 : pz - 200 - r() * 160;
    p.dir = r() < 0.5 ? -1 : 1; p.speed = 0.9 + r() * 0.7; p.phase = r() * 10;
    p.mode = r() < 0.18 ? 'stand' : 'walk'; p.h = p.kid ? 0.68 + r() * 0.1 : 0.92 + r() * 0.14; p.cross = 0; p.crossT = 5 + r() * 40; p.scare = 0;
    p.yaw = p.dir < 0 ? 0 : Math.PI;
  }
  update(dt, player, traffic) {
    const pz = player.pos.z, r = this.r;
    this.px = player.pos.x; this.pz = pz;
    let n = 0;
    for (const p of this.list) {
      if (!this.city && (p.z - pz > 60 || p.z - pz < -380)) this.reset(p, pz, false);
      let moving = 0;
      if (this.course) {
        const C = this.course, ps = C.here ? C.here.s : 0;
        if (Math.abs(p.s - ps) > 230) this.reset(p, pz, false);
        if (p.mode === 'walk') { p.s += p.dir * p.speed * dt; moving = p.speed; } else if (r() < dt * 0.02) p.mode = 'walk';
        const P = C.at(p.s, this.tmp2), off = P.hw + p.off;
        p.x = P.x + P.fz * off * p.side; p.z = P.z - P.fx * off * p.side; p.yaw = Math.atan2(-P.fx * p.dir, -P.fz * p.dir);
      } else if (this.city) {
        if (!p.rd || Math.hypot(p.x - player.pos.x, p.z - pz) > 190) { this.reset(p, pz, !p.rd); if (!p.rd) { p.x = 1e5; } }
        if (p.rd) {
          if (p.mode === 'walk') { p.s += p.speed * dt; moving = p.speed; } else if (r() < dt * 0.02) p.mode = 'walk';
          if (p.s > p.rd.len) { const o = this.city.next(p.rd, p.dir); if (o.length) { const q = o[(r() * o.length) | 0]; p.s -= p.rd.len; p.rd = q.rd; p.dir = q.dir; } else { p.s = 0; p.dir = -p.dir; } }
          const P = this.city.along(p.rd, p.s, p.dir, this.tmp2), off = p.rd.w / 2 + p.off;
          p.x = P.x + P.fz * off * p.side; p.z = P.z - P.fx * off * p.side; p.yaw = Math.atan2(-P.fx, -P.fz);
        }
      } else if (p.cross) { // crossing the road, nervously
        const tx = -p.side * (FOOT.inner + 1.2);
        let danger = false;
        for (const o of [player.pos, ...traffic.list.map((a) => ({ x: a.x, z: a.z }))]) if (Math.abs(o.z - p.z) < 9 && Math.abs(o.x - p.x) < 2.4) danger = true;
        if (Math.abs(player.pos.z - p.z) < 6 + Math.abs(player.v) * 0.4 && Math.abs(player.pos.x - p.x) < 3) { danger = true; p.scare = 1; }
        const goal = danger ? p.side * (FOOT.inner + 0.6) : tx;
        const dx = goal - p.x, step = Math.sign(dx) * Math.min(Math.abs(dx), (danger ? 2.6 : 1.3) * dt);
        p.x += step; moving = Math.abs(step) / dt; p.yaw = step > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (Math.abs(p.x - tx) < 0.05) { p.cross = 0; p.side = -p.side; p.mode = 'walk'; }
        else if (danger && Math.abs(p.x - goal) < 0.05) { p.cross = 0; p.crossT = 3 + r() * 6; }
      } else if (p.mode === 'walk') {
        p.z += p.dir * p.speed * dt; moving = p.speed; p.yaw = p.dir < 0 ? 0 : Math.PI;
        p.crossT -= dt;
        if (p.crossT < 0) { p.crossT = 20 + r() * 50; if (r() < 0.35 && Math.abs(p.z - pz) > 25) p.cross = 1; }
      } else if (r() < dt * 0.02) p.mode = 'walk';
      // keep out of the car's way on the footpath too
      const dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d < 2.6 && d > 0.01) { p.x += dx / d * (2.6 - d) * 0.5; p.z += dz / d * (2.6 - d) * 0.5; }
      p.phase += dt * moving * 4.6;
      const sw = Math.sin(p.phase) * clamp(moving, 0, 1.5) * 0.42, bob = Math.abs(Math.cos(p.phase)) * 0.03 * clamp(moving, 0, 1);
      const y0 = (!this.city && Math.abs(p.x) > FOOT.inner ? FOOT.h : 0) + bob, hip = 0.86 * p.h;
      this.base.compose(new THREE.Vector3(p.x, y0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw), new THREE.Vector3(p.h, p.h, p.h));
      const put = (k, j, x, y, z, rx = 0, sx = 1, sy = 1, sz = 1) => {
        this.d.position.set(x, y, z); this.d.rotation.set(rx, 0, 0); this.d.scale.set(sx, sy, sz); this.d.updateMatrix();
        this.tmp.multiplyMatrices(this.base, this.d.matrix); this.mesh[k].setMatrixAt(j, this.tmp);
      };
      const i = p.i;
      put('torso', i, 0, 1.18, 0, 0, p.woman ? 0.9 : 1, 1, 0.8);
      const hk = this.course ? 1.3 : 1; // a slightly bigger head reads friendlier and clearer at a distance
      put('head', i, 0, 1.6 + (hk - 1) * 0.1, -0.02, 0, hk, hk, hk);
      put('hair', i, 0, 1.62 + (hk - 1) * 0.12, 0.01, -0.2, hk, (p.woman ? 1.25 : 1) * hk, hk);
      put('leg', i * 2, -0.1, hip, 0, sw); put('leg', i * 2 + 1, 0.1, hip, 0, -sw);
      put('arm', i * 2, -0.23, 1.42, 0, -sw * 0.8); put('arm', i * 2 + 1, 0.23, 1.42, 0, sw * 0.8);
      put('skirt', i, 0, p.sari ? hip + 0.08 : p.salwar ? hip + 0.12 : -10, 0, 0, p.salwar ? 0.75 : 1, p.sari ? 1 : p.salwar ? 0.55 : 0.01, p.salwar ? 0.75 : 1); // sari, or a knee-length kameez
      const ur = p.umb && this.rain > 0.15 ? Math.min(1, (this.rain - 0.15) * 3) : 0.001; // umbrellas open as the rain comes
      put('umb', i, 0.08, ur > 0.01 ? 2.02 : -10, 0.06, 0.05, ur, ur, ur); put('stick', i, 0.08, ur > 0.01 ? 2.02 : -10, 0.06, 0.05, 1, ur, 1);
      const dr = p.sari || p.salwar; put('drape', i, dr ? 0.12 : 0, dr ? 1.28 : -10, 0.05, 0.1, dr ? 1 : 0.01, 1, 1);
      n++;
    }
    for (const m of Object.values(this.mesh)) m.instanceMatrix.needsUpdate = true;
  }
}
