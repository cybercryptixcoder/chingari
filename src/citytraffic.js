// Traffic on the real road graph: each vehicle drives along a road on the left
// (Bombay keeps left), follows whoever is ahead with the same aggressive gaps as
// the old street, and at a junction picks another road that leaves it. Vehicles
// far from the player are moved to a road out of sight near them.
import * as THREE from 'three';
import { prototypes } from './vehicles.js';
import { rng, clamp } from './util.js';

export class CityTraffic {
  constructor(scene, city, count = 46) {
    this.scene = scene; this.city = city; this.P = prototypes(); this.list = []; this.r = rng(91); this.honks = []; this.count = count; this.tmp = {};
  }
  pickType() {
    const r = this.r(), P = this.P;
    if (r < 0.36) return P.taxi; if (r < 0.46) return this.r.pick(P.bus); if (r < 0.53) return P.truck;
    if (r < 0.66) return this.r.pick(P.scooter); if (r < 0.74) return this.r.pick(P.cycle); if (r < 0.77) return P.cart;
    return this.r.pick([P.white, P.grey, P.blue, P.maroon, P.cream]);
  }
  place(a, px, pz, near) {
    const spot = this.city.randomRoadNear(px, pz, near ? 15 : 110, near ? 200 : 260, this.r); if (!spot) return false;
    a.rd = spot.rd; a.s = spot.s; a.dir = this.r() < 0.5 ? 1 : -1; a.v = a.want * 0.7; a.lane = 0.25 + this.r() * 0.2;
    return true;
  }
  spawn(px, pz, near) {
    const type = this.pickType(), want = type === this.P.cart ? 1.4 : type.small ? 6 + this.r() * 3 : type.bus ? 8 + this.r() * 3 : 9 + this.r() * 5;
    const a = { type, mesh: type.obj.clone(), len: type.len, w: type.w, want, v: 0, honkT: 2 + this.r() * 10, x: 0, z: 0, h: 0 };
    if (!this.place(a, px, pz, near)) return;
    this.scene.add(a.mesh); this.list.push(a);
  }
  update(dt, player) {
    const px = player.pos.x, pz = player.pos.z, city = this.city, P = this.tmp;
    if (this.list.length < this.count && city.nodes.size > 20) this.spawn(px, pz, this.list.length < this.count * 0.6);
    for (const a of this.list) {
      // the nearest thing ahead in our lane: another vehicle or the player
      const fx = -Math.sin(a.h), fz = -Math.cos(a.h);
      let gap = 1e9, leadV = 0;
      const check = (x, z, len, w, v) => {
        const dx = x - a.x, dz = z - a.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (ahead > 0 && ahead < 40 && side < (a.w + w) / 2 + 0.3) { const g = ahead - (a.len + len) / 2; if (g < gap) { gap = g; leadV = v; } }
      };
      for (const b of this.list) if (b !== a && Math.abs(b.x - a.x) < 40 && Math.abs(b.z - a.z) < 40) check(b.x, b.z, b.len, b.w, b.v);
      check(px, pz, 4.4, 1.7, Math.abs(player.v));
      const s0 = 2.0, T = 0.9, sStar = s0 + Math.max(0, a.v * T + a.v * (a.v - leadV) / 6);
      const acc = clamp(2.2 * (1 - (a.v / a.want) ** 4 - (sStar / Math.max(gap, 0.1)) ** 2), -8, 2.2);
      a.v = Math.max(0, a.v + acc * dt); a.s += a.v * dt;
      if (gap < 6 && a.v < 1 && (a.honkT -= dt * 3) < 0) { a.honkT = 3 + this.r() * 8; this.honk(a); }
      if ((a.honkT -= dt) < 0) { a.honkT = 5 + this.r() * 14; if (this.r() < 0.4) this.honk(a); }
      // off the end of the road: take another one from the junction, or turn round at a dead end
      if (a.s > a.rd.len) {
        const opts = city.next(a.rd, a.dir);
        if (opts.length) { const o = opts[(this.r() * opts.length) | 0]; a.s -= a.rd.len; a.rd = o.rd; a.dir = o.dir; }
        else { a.s = 0; a.dir = -a.dir; }
      }
      city.along(a.rd, a.s, a.dir, P);
      const off = a.rd.w * a.lane, h = Math.atan2(-P.fx, -P.fz);
      const tx = P.x + P.fz * off, tz = P.z - P.fx * off; // keep left of the centre line
      a.x = tx; a.z = tz;
      let dh = h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); a.h += dh * Math.min(1, dt * 6);
      a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = a.h;
      if (Math.hypot(a.x - px, a.z - pz) > 330) this.place(a, px, pz, false);
    }
  }
  honk(a) { this.honks.push({ x: a.x, z: a.z, kind: a.type.bus || a.type === this.P.truck ? 'deep' : a.type.small ? 'squeak' : 'car' }); }
  obstacles() {
    const out = [];
    for (const a of this.list) {
      const n = Math.max(1, Math.round(a.len / 1.6)), fx = -Math.sin(a.h), fz = -Math.cos(a.h);
      for (let i = 0; i < n; i++) { const o = (n > 1 ? i / (n - 1) - 0.5 : 0) * (a.len - a.w); out.push({ x: a.x + fx * o, z: a.z + fz * o, r: a.w / 2, veh: a, onHit: () => { a.v *= 0.3; this.honk(a); } }); }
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
