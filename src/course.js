// The course: one long drive down real streets (data/map/route.json, made by tools/route.mjs), with the
// rest of the city kept out of reach the way driving games do it. Nothing reads as a wall:
//  - the drivable road is a corridor down the middle of the real street, 7 to 9 m wide; past its edges
//    the street is filled with what a Bombay street is filled with (parked taxis, handcarts, stalls, lamp posts)
//  - every side street is closed 6 to 12 m in by something that belongs there at night in the monsoon
//    (the design stream's period blockers: police trestles, a lorry being unloaded, handcarts, a taxi rank...)
//  - only the course is lit; side streets fall into darkness and mist a few metres in
//  - traffic drives the course, in both directions, keeping left
import * as THREE from 'three';
import { GeoBuilder, hex, shade } from './geo.js';
import { rng, clamp } from './util.js';
import { sodiumPatch } from './sodium.js';
import { prototypes } from './vehicles.js';
import { districtAt } from './design/districts.js';
import { pickBlocker, drawBarricadePlank, drawRepairBoard } from './design/heromood.js';

const URL0 = new URL('../data/map/route.json', import.meta.url);
export async function loadCourse() { try { return new Course(await (await fetch(URL0)).json()); } catch (e) { console.warn('no course', e); return null; } }

export class Course {
  constructor(d) {
    this.pts = d.pts; this.names = d.names; this.sidesRaw = d.sides; this.stops = d.stops;
    const n = this.pts.length; this.cum = [0]; this.hw = [];
    for (let i = 1; i < n; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.len = this.cum[n - 1];
    // the drivable corridor: the real road's half width, kept between 3.1 and 4.3 m so every street feels close
    for (let i = 0; i < n; i++) this.hw.push(clamp(d.w[i] / 2, 3.1, 4.3));
    // a grid of segments for distance queries anywhere on the map
    this.grid = new Map(); const G = 40;
    for (let i = 0; i + 1 < n; i++) {
      const [x0, z0] = this.pts[i], [x1, z1] = this.pts[i + 1];
      for (let gx = Math.floor((Math.min(x0, x1) - 12) / G); gx <= Math.floor((Math.max(x0, x1) + 12) / G); gx++)
        for (let gz = Math.floor((Math.min(z0, z1) - 12) / G); gz <= Math.floor((Math.max(z0, z1) + 12) / G); gz++) { const k = gx + ',' + gz; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i); }
    }
    this.hint = 0;
  }
  // nearest point on the course to (x, z): segment, distance along the course, side offset (+ is left), direction
  locate(x, z, hint = -1) {
    let best = null, bd = 1e18;
    const test = (i) => {
      const [x0, z0] = this.pts[i], [x1, z1] = this.pts[i + 1], dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1e-9;
      const t = clamp(((x - x0) * dx + (z - z0) * dz) / L2, 0, 1), px = x0 + dx * t, pz = z0 + dz * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (d2 < bd) { bd = d2; const L = Math.sqrt(L2); best = { i, t, px, pz, tx: dx / L, tz: dz / L, s: this.cum[i] + t * L, d: 0, hw: this.hw[i] + (this.hw[i + 1] - this.hw[i]) * t }; }
    };
    if (hint >= 0) for (let i = Math.max(0, hint - 8); i < Math.min(this.pts.length - 1, hint + 9); i++) test(i);
    else for (const i of this.grid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)) || []) test(i);
    if (!best) for (let i = 0; i + 1 < this.pts.length; i++) test(i);
    best.d = Math.sqrt(bd); best.lat = (x - best.px) * -best.tz + (z - best.pz) * best.tx; // signed: + is to the right of travel? (see clampCar)
    return best;
  }
  // distance from (x, z) to the course, or a large number far from it
  dist(x, z) {
    let bd = 1e18;
    for (const i of this.grid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)) || []) {
      const [x0, z0] = this.pts[i], [x1, z1] = this.pts[i + 1], dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1e-9;
      const t = clamp(((x - x0) * dx + (z - z0) * dz) / L2, 0, 1), d2 = (x - x0 - dx * t) ** 2 + (z - z0 - dz * t) ** 2; if (d2 < bd) bd = d2;
    }
    return Math.sqrt(bd);
  }
  // a point s metres along the course, and the way it points
  at(s, out = {}) {
    s = clamp(s, 0, this.len); let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] <= s) lo = m; else hi = m; }
    const i = Math.min(lo, this.pts.length - 2), L = this.cum[i + 1] - this.cum[i] || 1e-6, t = (s - this.cum[i]) / L, [x0, z0] = this.pts[i], [x1, z1] = this.pts[i + 1];
    out.x = x0 + (x1 - x0) * t; out.z = z0 + (z1 - z0) * t; out.fx = (x1 - x0) / L; out.fz = (z1 - z0) / L; out.i = i; out.hw = this.hw[i] + (this.hw[i + 1] - this.hw[i]) * t;
    return out;
  }
  nameAt(i) { let n = ''; for (const [k, s] of this.names) { if (k > i) break; n = s; } return n; }
  // keep the car inside the corridor and between the two ends. The edge is soft: you slide along it, as along a kerb of parked cars
  clampCar(drive) {
    const p = drive.pos, L = this.locate(p.x, p.z, this.hint); this.hint = L.i; this.here = L;
    const lim = L.hw - 0.85;
    if (L.d > lim) {
      const k = (L.d - lim) / L.d; p.x -= (p.x - L.px) * k; p.z -= (p.z - L.pz) * k;
      const fx = -Math.sin(drive.heading), fz = -Math.cos(drive.heading), nx = (L.px - p.x), nz = (L.pz - p.z);
      const into = -(fx * nx + fz * nz) / (Math.hypot(nx, nz) || 1); // heading into the edge
      if (into > 0.2) { drive.v *= 1 - 0.5 * into; drive.hit = Math.max(drive.hit, into * 0.6); }
    }
    if (L.s < 2 && drive.v < 0) drive.v = 0;
    if (L.s > this.len - 8) { drive.v = Math.min(drive.v, 0); }
    return L;
  }
}

// ---------------------------------------------------------------- the dressing: blockers, edge clutter, lamps
const mat = (key) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); m.onBeforeCompile = sodiumPatch; m.customProgramCacheKey = () => key; return m; };
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true, fog: false });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let HALO = null;
function haloTex() { return HALO || (HALO = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,200,140,0.5)'); gr.addColorStop(0.12, 'rgba(255,160,90,0.16)'); gr.addColorStop(0.45, 'rgba(255,130,70,0.035)'); gr.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); })); }

export class CourseDressing {
  constructor(scene, course, toLatLon, month = 6) {
    this.scene = scene; this.course = course; this.lamps = []; this.walls = []; this.group = new THREE.Group(); scene.add(this.group);
    this.P = prototypes(); this.toLatLon = toLatLon; this.month = month;
    this.plankTex = canvasTex(512, 64, (g, w, h) => drawBarricadePlank(g, 0, 0, w, h));
    this.boardTex = canvasTex(512, 256, (g, w, h) => drawRepairBoard(g, 0, 0, w, h));
    this.build();
  }
  build() {
    const C = this.course, g = new GeoBuilder(), glow = new GeoBuilder(), r = rng(1984), P = this.P;
    const place = (proto, x, z, h, y = 0) => { const o = proto.obj.clone(); o.position.set(x, y, z); o.rotation.y = h; this.group.add(o); return o; };
    const halos = []; this.small = []; const addLamp = (x, y, z, halo = 6) => { (halo >= 6 ? this.lamps : this.small).push([x, y, z]); halos.push([x, y, z, halo >= 6 ? halo : 2.6]); };
    const signs = [];
    // the street lamps: only along the course, every 25 to 35 m on alternating sides, some dead
    let side = 1;
    for (let s = 6; s < C.len; ) {
      const a = C.at(s), nx = -a.fz, nz = a.fx; side = -side;
      const lane = a.hw < 3.7; s += lane ? 15 + r() * 5 : 25 + r() * 10; // narrow old-city lanes get bracket lamps closer together
      if (lane) { // a bracket lamp at 5.6 m on a short post at the edge, a little dimmer than the pole lamps on the main roads
        const px = a.x + nx * (a.hw + 0.5) * side, pz = a.z + nz * (a.hw + 0.5) * side, ax = px - nx * 0.9 * side, az = pz - nz * 0.9 * side;
        g.cyl(px, 0, pz, 5.7, 0.07, 0.05, hex('#3d3a35'), 5); g.rod([px, 5.6, pz], [ax, 5.8, az], 0.035, hex('#3d3a35'), 4);
        this.walls.push({ pole: true, x: px, z: pz, r: 0.15 });
        if (r() < 0.06) continue;
        glow.box(ax - 0.09, 5.6, az - 0.09, ax + 0.09, 5.75, az + 0.09, [6, 3.0, 1.0]); addLamp(ax, 5.5, az, 6); continue;
      }
      const px = a.x + nx * (a.hw + 0.4) * side, pz = a.z + nz * (a.hw + 0.4) * side, ax = px - nx * 1.5 * side, az = pz - nz * 1.5 * side;
      g.cyl(px, 0, pz, 7.4, 0.11, 0.07, hex('#3d3a35'), 6); g.rod([px, 7.3, pz], [ax, 7.6, az], 0.05, hex('#3d3a35'), 4);
      g.box(ax - 0.25, 7.45, az - 0.25, ax + 0.25, 7.6, az + 0.25, hex('#2a2724'));
      this.walls.push({ pole: true, x: px, z: pz, r: 0.22 });
      if (r() < 0.08) continue; // a dead lamp: a dark gap
      glow.box(ax - 0.2, 7.38, az - 0.2, ax + 0.2, 7.45, az + 0.2, [6, 2.6, 0.8]);
      addLamp(ax, 7.2, az, 6);
    }
    // the corridor's edges: parked taxis and Ambassadors, handcarts, stalls with a bulb or a tube light, where the street is wider
    for (let s = 4; s < C.len - 4; s += 5 + r() * 9) {
      const a = C.at(s), nx = -a.fz, nz = a.fx, sd = r() < 0.5 ? 1 : -1, hdg = Math.atan2(-a.fx, -a.fz);
      const ex = a.x + nx * (a.hw + 1.1) * sd, ez = a.z + nz * (a.hw + 1.1) * sd;
      if (this.nearSide(ex, ez, 7)) continue;
      const k = r();
      if (k < 0.32) place(r() < 0.6 ? P.taxi : r.pick([P.white, P.grey, P.blue, P.maroon, P.cream]), ex + nx * 0.1 * sd, ez + nz * 0.1 * sd, hdg + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.1);
      else if (k < 0.45) { place(P.cart, ex, ez, hdg + (r() - 0.5) * 0.6); }
      else if (k < 0.8) { // a stall: a plank table, goods, a tarp on poles and a light
        const sx = ex + nx * 0.4 * sd, sz = ez + nz * 0.4 * sd, w = 1.6 + r() * 1.2, dpt = 1.1, tc = hex(r.pick(['#C8231C', '#1E5AA8', '#2E8B57', '#F2B705', '#7A3E9D', '#5a6b3a', '#9c3b2e']));
        const ux = a.fx, uz = a.fz, vx = nx * sd, vz = nz * sd, Q = (u, v, y) => [sx + ux * u + vx * v, y, sz + uz * u + vz * v];
        const quad = (p0, p1, p2, p3, col, gb = g) => gb.quad(p0, p1, p2, p3, [0, 0, 1, 1], col);
        const box = (u0, u1, v0, v1, y0, y1, col) => { // a box turned to the street
          const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
          for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; quad(Q(q[0], q[1], y0), Q(p[0], p[1], y0), Q(p[0], p[1], y1), Q(q[0], q[1], y1), shade(col, i % 2 ? 0.85 : 1)); quad(Q(p[0], p[1], y0), Q(q[0], q[1], y0), Q(q[0], q[1], y1), Q(p[0], p[1], y1), shade(col, 0.7)); }
          quad(Q(u0, v0, y1), Q(u0, v1, y1), Q(u1, v1, y1), Q(u1, v0, y1), shade(col, 1.1)); quad(Q(u0, v0, y1), Q(u1, v0, y1), Q(u1, v1, y1), Q(u0, v1, y1), shade(col, 1.1));
        };
        box(-w / 2, w / 2, -dpt / 2, dpt / 2, 0, 0.85, hex('#5a3a22'));
        for (let u = -w / 2 + 0.2; u < w / 2 - 0.15; u += 0.3 + r() * 0.2) { const gc = hex(r.pick(['#E9B23A', '#C9442F', '#6FA33A', '#E7D7A8', '#F07A2A', '#B8302A', '#F2E3C6'])); box(u, u + 0.24, -0.35, 0.3, 0.85, 0.95 + r() * 0.2, gc); }
        for (const [u, v] of [[-w / 2, -dpt / 2 - 0.2], [w / 2, -dpt / 2 - 0.2], [-w / 2, dpt / 2], [w / 2, dpt / 2]]) box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0, v < 0 ? 2.05 : 2.35, hex('#3a2a1e'));
        quad(Q(-w / 2 - 0.2, -dpt / 2 - 0.5, 2.0), Q(w / 2 + 0.2, -dpt / 2 - 0.5, 2.0), Q(w / 2 + 0.2, dpt / 2 + 0.1, 2.4), Q(-w / 2 - 0.2, dpt / 2 + 0.1, 2.4), tc);
        quad(Q(-w / 2 - 0.2, dpt / 2 + 0.1, 2.4), Q(w / 2 + 0.2, dpt / 2 + 0.1, 2.4), Q(w / 2 + 0.2, -dpt / 2 - 0.5, 2.0), Q(-w / 2 - 0.2, -dpt / 2 - 0.5, 2.0), shade(tc, 0.6));
        const tube = r() < 0.6, L = Q(0, -0.1, 2.12);
        if (tube) glow.box(L[0] - 0.4 * Math.abs(ux) - 0.03, L[1] - 0.03, L[2] - 0.4 * Math.abs(uz) - 0.03, L[0] + 0.4 * Math.abs(ux) + 0.03, L[1], L[2] + 0.4 * Math.abs(uz) + 0.03, [3.2, 4.2, 3.6]);
        else glow.box(L[0] - 0.06, L[1] - 0.12, L[2] - 0.06, L[0] + 0.06, L[1], L[2] + 0.06, [6, 3.4, 1.2]);
        halos.push([L[0], 2.0, L[2], 2.2]); // a stall's own light gets a small halo, but doesn't light the facade behind it
        this.walls.push({ pole: true, x: sx, z: sz, r: 0.9 });
      }
    }
    // the side streets, each closed 6 to 12 m in
    const seenMouth = [];
    for (const [x, z, dx, dz, w, cls, i] of C.sidesRaw) {
      const hw = C.hw[i], d = hw + 6 + r() * 4, mx = x + dx * d, mz = z + dz * d, across = Math.atan2(dz, -dx), half = Math.max(2.5, w / 2 + 1);
      const [lat, lon] = this.toLatLon(mx, mz), dist = districtAt(lat, lon).style, b = pickBlocker(dist, this.month, (i * 131 + Math.round(d * 7)) | 0);
      this.blocker(b.id, mx, mz, dx, dz, half, g, glow, place, addLamp, r);
      // a soft wall across the mouth, hidden by the blocker
      const px = -dz, pz = dx; this.walls.push([mx + px * half, mz + pz * half, mx - px * half, mz - pz * half]);
      seenMouth.push([x, z]);
    }
    // the two ends of the course: a police barricade across the street
    for (const [s, sg] of [[0.5, -1], [C.len - 3, 1]]) { const a = C.at(s), dx = a.fx * sg, dz = a.fz * sg; this.blocker('policeBarricade', a.x + dx * 2, a.z + dz * 2, dx, dz, a.hw + 1.5, g, glow, place, addLamp, r); }
    const m = new THREE.Mesh(g.build(), mat('courseprops')); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
    this.group.add(new THREE.Mesh(glow.build(), glowMat));
    // a soft halo round every light, the way they look in wet air
    const hm = new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (const [x, y, z, s] of halos) { const sp = new THREE.Sprite(hm); sp.position.set(x, y, z); sp.scale.set(s, s, 1); this.group.add(sp); }
  }
  nearSide(x, z, R) { for (const sd of this.course.sidesRaw) if (Math.hypot(sd[0] - x, sd[1] - z) < R) return true; return false; }
  // one period blocker across a side street: (mx, mz) its middle, (dx, dz) the way into the side street
  blocker(id, mx, mz, dx, dz, half, g, glow, place, addLamp, r) {
    const P = this.P, px = -dz, pz = dx, Q = (u, v, y) => [mx + px * u + dx * v, y, mz + pz * u + dz * v];
    const quad = (p0, p1, p2, p3, col, gb = g, uv = [0, 0, 1, 1]) => gb.quad(p0, p1, p2, p3, uv, col);
    const box = (u0, u1, v0, v1, y0, y1, col, gb = g) => {
      const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; quad(Q(b[0], b[1], y0), Q(a[0], a[1], y0), Q(a[0], a[1], y1), Q(b[0], b[1], y1), shade(col, i % 2 ? 0.85 : 1), gb); quad(Q(a[0], a[1], y0), Q(b[0], b[1], y0), Q(b[0], b[1], y1), Q(a[0], a[1], y1), shade(col, 0.8), gb); }
      quad(Q(u0, v0, y1), Q(u0, v1, y1), Q(u1, v1, y1), Q(u1, v0, y1), shade(col, 1.1), gb); quad(Q(u0, v0, y1), Q(u1, v0, y1), Q(u1, v1, y1), Q(u0, v1, y1), shade(col, 1.1), gb);
    };
    const hdgAcross = Math.atan2(-px, -pz), hdgIn = Math.atan2(-dx, -dz);
    const bulb = (u, v, y, col = [6, 3.4, 1.2], lit = 4) => { const p = Q(u, v, y); glow.box(p[0] - 0.07, y - 0.14, p[2] - 0.07, p[0] + 0.07, y, p[2] + 0.07, col); addLamp(p[0], y - 0.1, p[2], lit); g.rod([p[0], y, p[2]], [p[0], y + 1.2, p[2]], 0.008, hex('#222'), 3); };
    const tube = (u, v, y, len = 1.2) => { const p = Q(u, v, y); glow.box(p[0] - Math.abs(px) * len / 2 - 0.03, y - 0.04, p[2] - Math.abs(pz) * len / 2 - 0.03, p[0] + Math.abs(px) * len / 2 + 0.03, y, p[2] + Math.abs(pz) * len / 2 + 0.03, [3.2, 4.4, 3.8]); addLamp(p[0], y - 0.2, p[2], 4); };
    const person = (u, v, shirt) => { const p = Q(u, v, 0); g.cyl(p[0], 0, p[2], 0.85, 0.12, 0.13, hex('#2a2622'), 6); g.cyl(p[0], 0.85, p[2], 1.45, 0.18, 0.16, hex(shirt), 6); g.cyl(p[0], 1.45, p[2], 1.68, 0.1, 0.1, hex('#5a3a2a'), 6); };
    switch (id) {
      case 'unloadingLorry': place(P.truck, mx, mz, hdgAcross + (r() - 0.5) * 0.2); for (let k = 0; k < 5; k++) box(-half + r() * 2 * half - 0.3, 0, 1.6 + r() * 0.8, 2.1 + r() * 0.8, 0, 0.35 + r() * 0.2, hex('#b8a27a')); person(half - 0.8, 1.5, '#d8d2c2'); tube(-1, 3.5, 3.2); break;
      case 'handcartJam': for (let u = -half + 0.9; u < half - 0.5; u += 1.6) { const p = Q(u, (r() - 0.5) * 0.8, 0); place(P.cart, p[0], p[2], hdgIn + (r() - 0.5) * 0.5); } bulb(-half + 0.6, 0.5, 2.0, [6, 3.0, 0.9], 3); break;
      case 'taxiRank': for (let u = -half + 1; u < half - 0.6; u += 1.9) { const p = Q(u, (r() - 0.5) * 0.5, 0); place(P.taxi, p[0], p[2], hdgIn + Math.PI * (r() < 0.5 ? 1 : 0) + (r() - 0.5) * 0.12); } tube(0, 3, 3.4, 1.4); person(half - 0.4, -0.6, '#efe9da'); break;
      case 'chawlGate': {
        box(-half - 0.2, -half + 0.45, -0.25, 0.25, 0, 3.2, hex('#bfae92')); box(half - 0.45, half + 0.2, -0.25, 0.25, 0, 3.2, hex('#bfae92'));
        for (let u = -half + 0.5; u < half - 0.45; u += 0.14) box(u, u + 0.03, -0.03, 0.03, 0.05, 2.4, hex('#2c3b3a'));
        box(-half + 0.45, half - 0.45, -0.05, 0.05, 2.3, 2.45, hex('#2c3b3a')); box(-half + 0.45, half - 0.45, -0.05, 0.05, 1.1, 1.18, hex('#2c3b3a'));
        bulb(0, -0.3, 3.0); person(-half + 1.2, -0.8, '#8fa7b8'); box(-half + 0.9, -half + 1.4, -1.2, -0.7, 0, 0.45, hex('#6a4a2a')); break;
      }
      case 'galliGame': {
        box(-0.45, 0.45, 1.6, 2.5, 0, 0.6, hex('#4a3222')); box(-0.42, 0.42, 1.63, 2.47, 0.6, 0.63, hex('#e4c88c'));
        for (const [u, v] of [[-0.8, 2.05], [0.8, 2.05], [0, 1.1], [0, 3.0]]) { box(u - 0.18, u + 0.18, v - 0.18, v + 0.18, 0, 0.42, hex('#6a4a2a')); person(u, v + (v > 2.5 ? 0.15 : v < 1.5 ? -0.15 : 0), r.pick(['#efe9da', '#c9d6cf', '#d8c7a8', '#b9c4b0'])); }
        tube(0, 2.05, 2.6, 1.2); g.rod(Q(0, 2.05, 2.62), Q(0, 2.05, 6), 0.01, hex('#222'), 3);
        for (let u = -half + 0.4; u < half; u += 1.1) if (Math.abs(u) > 1.2) box(u - 0.25, u + 0.25, 0, 0.5, 0, 0.9, hex(r.pick(['#3b6b8a', '#8a3b2a', '#5a6b3a']))); // a few drums and crates in the gaps
        break;
      }
      case 'marketSpill': {
        for (let u = -half + 0.8; u < half - 0.5; u += 1.8) {
          const tc = hex(r.pick(['#C8231C', '#1E5AA8', '#2E8B57', '#F2B705', '#7A3E9D']));
          box(u - 0.75, u + 0.75, -0.5, 0.5, 0, 0.8, hex('#5a3a22'));
          for (let k = 0; k < 4; k++) { const p = Q(u - 0.5 + k * 0.33, -0.1, 0); g.cyl(p[0], 0.8, p[2], 0.98, 0.16, 0.18, hex(r.pick(['#E9B23A', '#C9442F', '#6FA33A', '#F07A2A'])), 6); }
          quad(Q(u - 0.95, -0.9, 2.1), Q(u + 0.95, -0.9, 2.1), Q(u + 0.95, 0.8, 2.5), Q(u - 0.95, 0.8, 2.5), tc); quad(Q(u - 0.95, 0.8, 2.5), Q(u + 0.95, 0.8, 2.5), Q(u + 0.95, -0.9, 2.1), Q(u - 0.95, -0.9, 2.1), shade(tc, 0.6));
          if (r() < 0.6) bulb(u, -0.2, 2.15, [6, 3.6, 1.4], 3);
        }
        person(-half + 0.4, -1, '#e3c9b8'); person(half - 0.6, -1.3, '#c9d6cf'); break;
      }
      case 'roadDigging': {
        for (let u = -half; u < half; u += 1.6) { box(u, u + 0.06, -0.03, 0.03, 0, 0.9, hex('#c21e1e')); }
        box(-half, half, -0.03, 0.03, 0.82, 0.92, [0.9, 0.9, 0.85]);
        const bp = Q(0, 0.2, 0); this.board(g, bp, px, pz, dx, dz);
        { const p = Q(-half + 0.8, 1.5, 0); g.cyl(p[0], 0, p[2], 0.9, 0.3, 0.3, hex('#151515'), 10); }
        { const p = Q(half - 1, 1.8, 0); g.cyl(p[0], 0, p[2], 0.9, 1.2, 0.05, hex('#b99a6a'), 10); }
        for (const u of [-half + 0.3, half - 0.3]) { const p = Q(u, 0, 0.95); glow.box(p[0] - 0.06, 0.95, p[2] - 0.06, p[0] + 0.06, 1.12, p[2] + 0.06, [5, 0.6, 0.3]); }
        break;
      }
      default: { // police trestles: black and yellow planks with POLICE stencilled, a constable, a bulb on a wire
        const n = Math.max(1, Math.round(half * 2 / 2.4)), w = half * 2 / n;
        for (let k = 0; k < n; k++) {
          const u0 = -half + k * w + 0.1, u1 = u0 + w - 0.2, vv = (k % 2) * 0.25;
          for (const u of [u0 + 0.1, u1 - 0.1]) for (const s of [-1, 1]) { const a = Q(u, vv, 0), b = Q(u, vv + s * 0.35, 0); g.rod([a[0], 1.05, a[2]], [b[0], 0, b[2]], 0.035, hex('#2a2620'), 4); }
          this.plank(Q(u0, vv - 0.04, 0), Q(u1, vv - 0.04, 0), 0.8, 1.05);
        }
        person(half - 0.5, 0.9, '#b8a67a'); bulb(-half + 0.4, 0.6, 2.6, [6, 3.4, 1.2], 4);
      }
    }
  }
  plank(a, b, y0, y1) { // a textured plank between two points, both faces
    if (!this.planks) { this.planks = new GeoBuilder(); }
    const P = this.planks; P.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], [0, 0, 1, 1], [1, 1, 1]); P.quad([b[0], y0, b[2]], [a[0], y0, a[2]], [a[0], y1, a[2]], [b[0], y1, b[2]], [0, 0, 1, 1], [1, 1, 1]);
    if (!this.plankMesh) { this.plankMesh = true; queueMicrotask(() => { const m = new THREE.MeshStandardMaterial({ map: this.plankTex, roughness: 0.7 }); m.onBeforeCompile = sodiumPatch; m.customProgramCacheKey = () => 'courseplank'; this.group.add(new THREE.Mesh(P.build(), m)); }); }
  }
  board(g, p, px, pz, dx, dz) { // the BMC repair board on two legs
    if (!this.boards) this.boards = new GeoBuilder();
    const B = this.boards, w = 1.1, y0 = 1.0, y1 = 1.55, a = [p[0] - px * w / 2, p[2] - pz * w / 2], b = [p[0] + px * w / 2, p[2] + pz * w / 2];
    B.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [0, 0, 1, 1], [1, 1, 1]);
    g.rod([a[0], 0, a[1]], [a[0], y0, a[1]], 0.03, hex('#333'), 4); g.rod([b[0], 0, b[1]], [b[0], y0, b[1]], 0.03, hex('#333'), 4);
    if (!this.boardMesh) { this.boardMesh = true; queueMicrotask(() => { const m = new THREE.MeshStandardMaterial({ map: this.boardTex, roughness: 0.6, side: THREE.DoubleSide }); m.onBeforeCompile = sodiumPatch; m.customProgramCacheKey = () => 'courseboard'; this.group.add(new THREE.Mesh(B.build(), m)); }); }
  }
  lampsNear(x, z, R = 140) { return this.lamps.filter((l) => Math.abs(l[0] - x) < R && Math.abs(l[2] - z) < R).concat(this.small.filter((l) => Math.abs(l[0] - x) < 30 && Math.abs(l[2] - z) < 30)); }
  wallsNear(x, z, R = 16) { return this.walls.filter((w) => w.pole ? Math.abs(w.x - x) < R && Math.abs(w.z - z) < R : Math.min(Math.abs(w[0] - x), Math.abs(w[2] - x)) < R + 6 && Math.min(Math.abs(w[1] - z), Math.abs(w[3] - z)) < R + 6); }
}

// traffic that drives the course itself, both ways, keeping left, so nothing wanders off into a closed street
export class CourseTraffic {
  constructor(scene, course, count = 30) { this.scene = scene; this.C = course; this.P = prototypes(); this.list = []; this.r = rng(77); this.honks = []; this.count = count; this.tmp = {}; }
  pickType() {
    const r = this.r(), P = this.P;
    if (r < 0.38) return P.taxi; if (r < 0.48) return this.r.pick(P.bus); if (r < 0.55) return P.truck;
    if (r < 0.68) return this.r.pick(P.scooter); if (r < 0.76) return this.r.pick(P.cycle); if (r < 0.8) return P.cart;
    return this.r.pick([P.white, P.grey, P.blue, P.maroon, P.cream]);
  }
  place(a, s0) {
    const fwd = this.r() < 0.55; a.s = clamp(s0 + (fwd ? 1 : -1) * (40 + this.r() * 200), 5, this.C.len - 5); a.dir = this.r() < 0.5 ? 1 : -1; a.v = a.want * 0.7;
  }
  update(dt, player) {
    const C = this.C, here = C.here || C.locate(player.pos.x, player.pos.z), ps = here.s, P = this.tmp;
    if (this.list.length < this.count) {
      const type = this.pickType(), want = type === this.P.cart ? 1.4 : type.small ? 5 + this.r() * 3 : type.bus ? 7 + this.r() * 3 : 7 + this.r() * 4;
      const a = { type, mesh: type.obj.clone(), len: type.len, w: type.w, want, v: 0, honkT: 2 + this.r() * 10, x: 0, z: 0, h: 0, s: 0, dir: 1 };
      this.place(a, ps); this.scene.add(a.mesh); this.list.push(a);
    }
    for (const a of this.list) {
      let gap = 1e9, leadV = 0;
      for (const b of this.list) if (b !== a && b.dir === a.dir) { const g = (b.s - a.s) * a.dir - (a.len + b.len) / 2; if (g > -0.5 && g < gap) { gap = g; leadV = b.v; } }
      { const hx = -Math.sin(a.h), hz = -Math.cos(a.h), ddx = player.pos.x - a.x, ddz = player.pos.z - a.z, ah = ddx * hx + ddz * hz, sd = Math.abs(ddx * hz - ddz * hx); if (ah > 0 && ah < 40 && sd < (a.w + 1.7) / 2 + 0.3) { const g = ah - (a.len + 4.4) / 2; if (g < gap) { gap = g; leadV = Math.abs(player.v); } } }
      const s0 = 2.0, T = 0.9, sStar = s0 + Math.max(0, a.v * T + a.v * (a.v - leadV) / 6);
      a.v = Math.max(0, a.v + clamp(2.2 * (1 - (a.v / a.want) ** 4 - (sStar / Math.max(gap, 0.1)) ** 2), -8, 2.2) * dt); a.s += a.v * dt * a.dir;
      if (a.s < 3 || a.s > C.len - 3 || Math.abs(a.s - ps) > 320) this.place(a, ps);
      C.at(a.s, P); const hw = P.hw, off = hw * (a.type.small ? 0.62 : 0.45);
      const fx = P.fx * a.dir, fz = P.fz * a.dir, h = Math.atan2(-fx, -fz);
      a.x = P.x + fz * off; a.z = P.z - fx * off; // keep left: Bombay drives on the left
      let dh = h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); a.h += dh * Math.min(1, dt * 6);
      a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = a.h;
      if (gap < 6 && a.v < 1 && (a.honkT -= dt * 3) < 0) { a.honkT = 3 + this.r() * 8; this.honk(a); }
      if ((a.honkT -= dt) < 0) { a.honkT = 5 + this.r() * 14; if (this.r() < 0.4) this.honk(a); }
    }
  }
  honk(a) { this.honks.push({ x: a.x, z: a.z, kind: a.type.bus || a.type === this.P.truck ? 'deep' : a.type.small ? 'squeak' : 'car' }); }
  obstacles() {
    const out = [];
    for (const a of this.list) { const n = Math.max(1, Math.round(a.len / 1.6)), fx = -Math.sin(a.h), fz = -Math.cos(a.h); for (let i = 0; i < n; i++) { const o = (n > 1 ? i / (n - 1) - 0.5 : 0) * (a.len - a.w); out.push({ x: a.x + fx * o, z: a.z + fz * o, r: a.w / 2, veh: a, onHit: () => { a.v *= 0.3; this.honk(a); } }); } }
    return out;
  }
  setNight(n) {
    for (const k of Object.keys(this.P)) { const arr = Array.isArray(this.P[k]) ? this.P[k] : [this.P[k]]; for (const p of arr) if (p && p.lights) { for (const l of p.lights.head) l.material.emissiveIntensity = n * 4; for (const l of p.lights.tail) l.material.emissiveIntensity = n * 2.5; } }
  }
}
