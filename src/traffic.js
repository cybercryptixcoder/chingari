// Traffic: vehicles follow lanes (Bombay drives on the left), keep a gap
// to whoever is ahead (you included), change lanes when stuck, and honk.
// Everything is recycled: vehicles that fall far behind reappear ahead.
import * as THREE from 'three';
import { prototypes } from './vehicles.js';
import { rng, clamp } from './util.js';

const LANES = [{ x: -5.3, dir: -1 }, { x: -2.0, dir: -1 }, { x: 2.0, dir: 1 }, { x: 5.3, dir: 1 }];
export class Traffic {
  constructor(scene, count = 34) {
    this.scene = scene; this.P = prototypes(); this.list = []; this.r = rng(77); this.honks = [];
    for (let i = 0; i < count; i++) this.spawn(null, i);
  }
  pickType() {
    const r = this.r(), P = this.P;
    if (r < 0.38) return P.taxi; if (r < 0.5) return this.r.pick(P.bus); if (r < 0.57) return P.truck;
    if (r < 0.7) return this.r.pick(P.scooter); if (r < 0.77) return this.r.pick(P.cycle); if (r < 0.8) return P.cart;
    return this.r.pick([P.white, P.grey, P.blue, P.maroon, P.cream]);
  }
  spawn(v, i, playerZ = 0) {
    const type = this.pickType();
    let lane = this.r.int(0, 3);
    if (type.small || type === this.P.cart) lane = this.r() < 0.5 ? 0 : 3; // slow stuff keeps to the kerb
    if (type.bus && this.r() < 0.7) lane = this.r() < 0.5 ? 0 : 3;
    const L = LANES[lane];
    const z = v ? playerZ - 220 - this.r() * 160 : playerZ - 30 - (i * 13 + this.r() * 8);
    const want = type === this.P.cart ? 1.4 : type.small ? 6 + this.r() * 3 : type.bus ? 9 + this.r() * 3 : 10 + this.r() * 6;
    if (v) { this.scene.remove(v.mesh); }
    const mesh = type.obj.clone(); mesh.rotation.y = L.dir > 0 ? Math.PI : 0;
    this.scene.add(mesh);
    const o = v || {};
    Object.assign(o, { type, mesh, lane, x: L.x + (this.r() - 0.5) * 0.5, z, v: want * 0.8, want, len: type.len, w: type.w, honkT: 2 + this.r() * 10, laneT: 0, targetX: L.x });
    if (!v) this.list.push(o);
    return o;
  }
  update(dt, player) {
    const pz = player.pos.z, px = player.pos.x;
    for (const a of this.list) {
      const L = LANES[a.lane], dir = L.dir;
      // nearest leader in the same lane band (including the player)
      let gap = 1e9, leadV = 0;
      for (const b of this.list) {
        if (b === a || Math.abs(b.x - a.x) > (a.w + b.w) / 2 + 0.2) continue;
        const d = (b.z - a.z) * dir; // distance ahead along travel direction
        if (d > 0 && d < gap) { gap = d - (a.len + b.len) / 2; leadV = b.v * (LANES[b.lane].dir === dir ? 1 : -1); }
      }
      if (Math.abs(px - a.x) < (a.w + 1.7) / 2 + 0.2) {
        const d = (pz - a.z) * dir;
        if (d > 0 && d - (a.len + 4.4) / 2 < gap) { gap = d - (a.len + 4.4) / 2; leadV = dir < 0 ? player.v : -player.v; }
      }
      // IDM-flavoured acceleration: aggressive Bombay gaps (about one car length)
      const s0 = 2.0, T = 0.9, sStar = s0 + Math.max(0, a.v * T + a.v * (a.v - leadV) / 6);
      let acc = 2.2 * (1 - (a.v / a.want) ** 4 - (sStar / Math.max(gap, 0.1)) ** 2);
      acc = clamp(acc, -8, 2.2);
      a.v = Math.max(0, a.v + acc * dt);
      a.z += dir * a.v * dt; // dir -1 travels toward -z
      // blocked? try the other lane on this side, honking
      a.laneT -= dt;
      if (gap < 8 && a.v < a.want * 0.6 && a.laneT <= 0 && !a.type.bus) {
        const other = dir < 0 ? (a.lane === 0 ? 1 : 0) : (a.lane === 2 ? 3 : 2);
        if (this.laneFree(a, other, pz, px)) { a.lane = other; a.targetX = LANES[other].x + (this.r() - 0.5) * 0.6; }
        a.laneT = 2 + this.r() * 3;
        if (this.r() < 0.6) this.honk(a);
      }
      a.x += clamp(a.targetX - a.x, -1.6 * dt, 1.6 * dt);
      a.honkT -= dt; if (a.honkT < 0) { a.honkT = 4 + this.r() * 14; if (this.r() < 0.5) this.honk(a); }
      a.mesh.position.set(a.x, 0, a.z);
      a.mesh.rotation.y = (dir > 0 ? Math.PI : 0) + clamp((a.targetX - a.x) * 0.25, -0.2, 0.2) * -dir;
      // recycle
      const rel = a.z - pz;
      if (rel > 90 || rel < -420) this.spawn(a, 0, pz);
    }
  }
  laneFree(a, lane, pz, px) {
    const x = LANES[lane].x;
    for (const b of this.list) if (b !== a && Math.abs(b.x - x) < 2 && Math.abs(b.z - a.z) < (a.len + b.len) / 2 + 4) return false;
    if (Math.abs(px - x) < 2 && Math.abs(pz - a.z) < (a.len + 4.4) / 2 + 4) return false;
    return true;
  }
  honk(a) { this.honks.push({ x: a.x, z: a.z, kind: a.type.bus || a.type === this.P.truck ? 'deep' : a.type.small ? 'squeak' : 'car' }); }
  obstacles() {
    const out = [];
    for (const a of this.list) {
      const n = Math.max(1, Math.round(a.len / 1.6));
      for (let i = 0; i < n; i++) { const off = (i / Math.max(1, n - 1) - 0.5) * (a.len - a.w); out.push({ x: a.x, z: a.z + (n > 1 ? off : 0), r: a.w / 2, veh: a, onHit: () => { a.v *= 0.3; this.honk(a); } }); }
    }
    return out;
  }
  setNight(n) {
    for (const k of Object.keys(this.P)) {
      const arr = Array.isArray(this.P[k]) ? this.P[k] : [this.P[k]];
      for (const p of arr) if (p && p.lights) { for (const l of p.lights.head) l.material.emissiveIntensity = n * 4; for (const l of p.lights.tail) l.material.emissiveIntensity = n * 2.5; }
    }
  }
}
