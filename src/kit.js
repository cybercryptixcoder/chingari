// The building kit: real street fronts, built in code bay by bay and floor by
// floor, for the real footprints near the car. Every opening is cut through
// the wall with its reveal, and holds glass, shutters, a grille or a door.
// Around them: sills, chajjas (sunshades), pilasters, string courses,
// cornices, parapets and tiled eaves. In front of them: balconies of the
// family's own kind (chawl galleries with cast-iron railings, carved wooden
// balconies, Deco eyebrows and ship rails), drainpipes, the odd AC box,
// laundry and pots. Which family, how many floors, what colour and how worn
// come from the design stream's district dress (src/design/districts.js),
// seeded per building, so no two neighbours match.
import * as THREE from 'three';
import { sodiumPatch } from './sodium.js';

// kinds of surface: the kit material draws each one differently
export const K = { PLASTER: 0, LOUVRE: 1, GLASS: 2, IRON: 3, WOOD: 4, CLOTH: 5, TIN: 6, RAIL_IRON: 7, JALI: 8, SHIP_RAIL: 9, GRILLE: 10, TILES: 11, STONE: 12 };

export class KitBuilder {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.A = []; }
  get empty() { return this.P.length === 0; }
  // one triangle; the winding is fixed to match the intended normal
  tri(a, b, c, n, col, ua, ub, uc, kind, age, lit) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(col[0], col[1], col[2]); this.U.push(u[0], u[1]); this.A.push(kind, age, lit); }
  }
  quad(a, b, c, d, n, col, uvs, kind, age = 0.5, lit = 0) {
    this.tri(a, b, c, n, col, uvs[0], uvs[1], uvs[2], kind, age, lit);
    this.tri(a, c, d, n, col, uvs[0], uvs[2], uvs[3], kind, age, lit);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('kuv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('kit', new THREE.Float32BufferAttribute(this.A, 3));
    g.computeBoundingSphere(); return g;
  }
}

// a wall's own frame: u along the wall from p, v up, w out of the wall
class Frame {
  constructor(p, q, nx, nz) { const ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez); this.px = p[0]; this.pz = p[1]; this.ux = ex / l; this.uz = ez / l; this.nx = nx; this.nz = nz; this.len = l; }
  at(u, v, w) { return [this.px + this.ux * u + this.nx * w, v, this.pz + this.uz * u + this.nz * w]; }
  get N() { return [this.nx, 0, this.nz]; }
  get Uv() { return [this.ux, 0, this.uz]; }
}

// boxes and panels in a wall's frame
function boxL(B, F, u0, u1, v0, v1, w0, w1, col, kind, age, faces = 'fbtlrd') {
  const P = (u, v, w) => F.at(u, v, w), n = F.N, U = F.Uv, neg = (a) => [-a[0], -a[1], -a[2]];
  const du = u1 - u0, dv = v1 - v0, dw = w1 - w0;
  if (faces.includes('f')) B.quad(P(u0, v0, w1), P(u1, v0, w1), P(u1, v1, w1), P(u0, v1, w1), n, col, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], kind, age);
  if (faces.includes('t')) B.quad(P(u0, v1, w0), P(u1, v1, w0), P(u1, v1, w1), P(u0, v1, w1), [0, 1, 0], col, [[u0, 0], [u1, 0], [u1, dw], [u0, dw]], kind, age);
  if (faces.includes('d')) B.quad(P(u0, v0, w0), P(u1, v0, w0), P(u1, v0, w1), P(u0, v0, w1), [0, -1, 0], shadeC(col, 0.8), [[u0, 0], [u1, 0], [u1, dw], [u0, dw]], kind, age);
  if (faces.includes('l')) B.quad(P(u0, v0, w0), P(u0, v0, w1), P(u0, v1, w1), P(u0, v1, w0), neg(U), shadeC(col, 0.92), [[0, v0], [dw, v0], [dw, v1], [0, v1]], kind, age);
  if (faces.includes('r')) B.quad(P(u1, v0, w0), P(u1, v0, w1), P(u1, v1, w1), P(u1, v1, w0), U, shadeC(col, 0.92), [[0, v0], [dw, v0], [dw, v1], [0, v1]], kind, age);
  if (faces.includes('b')) B.quad(P(u0, v0, w0), P(u1, v0, w0), P(u1, v1, w0), P(u0, v1, w0), neg(n), col, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], kind, age);
  return du + dv; // keeps lint quiet about unused sizes
}
// a flat panel facing out of the wall at depth w (kuv runs from the panel's own corner, in metres)
function panelL(B, F, u0, u1, v0, v1, w, col, kind, age, lit = 0, local = true) {
  const P = (u, v) => F.at(u, v, w);
  const uv = local ? [[0, 0], [u1 - u0, 0], [u1 - u0, v1 - v0], [0, v1 - v0]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  B.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), F.N, col, uv, kind, age, lit);
}
// a panel across the wall's frame at fixed u (the ends of balconies), from w0 to w1
function sidePanelL(B, F, u, v0, v1, w0, w1, col, kind, age) {
  const P = (w, v) => F.at(u, v, w);
  B.quad(P(w0, v0), P(w1, v0), P(w1, v1), P(w0, v1), F.Uv, col, [[0, 0], [Math.abs(w1 - w0), 0], [Math.abs(w1 - w0), v1 - v0], [0, v1 - v0]], kind, age);
}
// a vertical pipe (square, four faces) at u, from v0 to v1, standing w off the wall
function pipeL(B, F, u, v0, v1, w, r, col, kind, age) { boxL(B, F, u - r, u + r, v0, v1, w - r, w + r, col, kind, age, 'fblr'); }

const shadeC = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const hexC = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// the outline of an opening, in wall metres: rectangle, round arch, pointed (Gothic) arch, or segmental arch
function openingShape(shape, x0, x1, y0, y1) {
  const pts = [[x0, y0], [x1, y0]]; const w = x1 - x0, cx = (x0 + x1) / 2;
  if (shape === 'rect') { pts.push([x1, y1], [x0, y1]); return pts; }
  if (shape === 'round') { const r = w / 2, sy = y1 - r; pts.push([x1, sy]); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; pts.push([cx + Math.cos(a) * r, sy + Math.sin(a) * r]); } pts.push([x0, sy]); return pts; }
  if (shape === 'pointed') { // two arcs meeting at a point, centres on the springing line
    const r = w * 0.85, am = Math.acos((r - w / 2) / r), sy = y1 - r * Math.sin(am);
    const out = [[x0, y0], [x1, y0], [x1, sy]];
    for (let i = 1; i <= 5; i++) { const t = am * i / 5; out.push([x1 - r + r * Math.cos(t), sy + r * Math.sin(t)]); }
    for (let i = 4; i >= 1; i--) { const t = am * i / 5; out.push([x0 + r - r * Math.cos(t), sy + r * Math.sin(t)]); }
    out.push([x0, sy]); return dedupe(out);
  }
  // segmental: a shallow arc
  pts.push([x1, y1 - w * 0.12]); for (let i = 1; i < 6; i++) { const t = i / 6; pts.push([x1 - w * t, y1 - w * 0.12 + Math.sin(t * Math.PI) * w * 0.12]); } pts.push([x0, y1 - w * 0.12]); return pts;
}
function dedupe(pts) { const out = []; for (const p of pts) { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-3) out.push(p); } return out; }

// the wall of one bay on one floor, with its opening cut out, then the reveal round the opening
function wallWithOpening(B, F, u0, u1, v0, v1, open, depth, col, kind, age) {
  const outer = [new THREE.Vector2(u0, v0), new THREE.Vector2(u1, v0), new THREE.Vector2(u1, v1), new THREE.Vector2(u0, v1)];
  const hole = open.map((p) => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(hole)) hole.reverse();
  const all = outer.concat(hole), tris = THREE.ShapeUtils.triangulateShape(outer, [hole]);
  for (const [a, b, c] of tris) B.tri(F.at(all[a].x, all[a].y, 0), F.at(all[b].x, all[b].y, 0), F.at(all[c].x, all[c].y, 0), F.N, col, [all[a].x, all[a].y], [all[b].x, all[b].y], [all[c].x, all[c].y], kind, age, 0);
  // reveal: a strip from each edge of the opening back into the wall
  const rc = shadeC(col, 0.86), n = open.length;
  let cx = 0, cy = 0; for (const p of open) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  for (let i = 0; i < n; i++) {
    const a = open[i], b = open[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy, l = Math.hypot(mx, my) || 1;
    const nn = [-(F.ux * mx / l), -my / l, -(F.uz * mx / l)]; // faces into the opening
    const el = Math.hypot(b[0] - a[0], b[1] - a[1]);
    B.quad(F.at(a[0], a[1], 0), F.at(b[0], b[1], 0), F.at(b[0], b[1], -depth), F.at(a[0], a[1], -depth), nn, rc, [[0, a[1]], [el, b[1]], [el, b[1] - depth], [0, a[1] - depth]], kind, age);
  }
}
// what fills an opening, set back in it: glass, closed louvres, a door
function fillOpening(B, F, open, w, col, kind, age, lit) {
  const pts = open.map((p) => new THREE.Vector2(p[0], p[1])), tris = THREE.ShapeUtils.triangulateShape(pts, []);
  let x0 = 1e9, y0 = 1e9; for (const p of open) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); }
  for (const [a, b, c] of tris) B.tri(F.at(pts[a].x, pts[a].y, w), F.at(pts[b].x, pts[b].y, w), F.at(pts[c].x, pts[c].y, w), F.N, col, [pts[a].x - x0, pts[a].y - y0], [pts[b].x - x0, pts[b].y - y0], [pts[c].x - x0, pts[c].y - y0], kind, age, lit);
}

const SHUTTERS = ['#2F6B4F', '#3E7C8C', '#8C3B2E', '#5B4A3A', '#4A6FA0', '#C9A23A', '#6F7A7C', '#2E5E7E', '#7A4A2A', '#3F5F3A'].map(hexC);
const CLOTH = ['#C8231C', '#F2B705', '#1E5AA8', '#E86A92', '#2E8B57', '#F5F0E6', '#7A3E9D', '#FF7F2A', '#00897B', '#D4E157'].map(hexC);
const RUST = hexC('#5A3A28'), IRONC = hexC('#24211E'), WOODC = hexC('#5A3A22'), GLASSC = hexC('#1E2629'), CONCRETE = hexC('#9A958A'), TINC = hexC('#8A8F8C');

/**
 * Build the detailed front of one building wall into B.
 * spec: { p, q, nx, nz, y0 (where the detail starts: top of the shop row, or 0), H (roof), fh (floor height),
 *         family, balcony, wash (rgb), id (seed), style }
 */
export function buildFront(B, spec, rnd) {
  const F = new Frame(spec.p, spec.q, spec.nx, spec.nz), L = F.len;
  const fam = spec.family, age = 0.25 + rnd() * 0.75;
  const stone = fam === 'gothic' || fam === 'stone', deco = fam === 'deco' || fam === 'cinema', chawl = fam === 'chawl', timber = fam === 'timber', mill = fam === 'mill', cottage = fam === 'cottage', arched = fam === 'arched' || fam === 'arcade';
  // limewash is chalky: cap the wall's saturation and lift it a little; strong colour belongs on woodwork, signs and laundry
  const wc = new THREE.Color(spec.wash[0], spec.wash[1], spec.wash[2]), hsl = {}; wc.getHSL(hsl);
  wc.setHSL(hsl.h, Math.min(hsl.s, stone ? 0.3 : 0.35), Math.min(0.92, hsl.l + 0.06));
  const wall = [wc.r, wc.g, wc.b], kindW = stone ? K.STONE : K.PLASTER;
  const top = spec.H, y0 = spec.y0, fh = spec.fh;
  const nF = Math.max(1, Math.floor((top - y0 - 0.7) / fh + 0.15));
  const bayW = mill ? 4.2 : deco ? 3.8 + rnd() * 0.8 : chawl ? 3.0 + rnd() * 0.4 : 2.6 + rnd() * 1.0;
  const nB = Math.max(1, Math.round(L / bayW)), bw = L / nB;
  // the opening's shape and size, chosen once per building so the front reads as one design
  const shape = stone ? (rnd() < 0.7 ? 'pointed' : 'round') : arched || mill ? 'round' : deco ? 'rect' : rnd() < 0.25 ? 'segmental' : 'rect';
  const ow = Math.min(bw - 0.7, bw * (deco ? 0.62 : mill ? 0.55 : 0.46 + rnd() * 0.1)), oh = Math.min(fh - 0.75, fh * (mill ? 0.72 : 0.58 + rnd() * 0.08));
  const sill = Math.min(fh - oh - 0.2, chawl ? 0.25 : 0.75 + rnd() * 0.15);
  const depth = stone ? 0.38 : deco ? 0.16 : 0.24 + rnd() * 0.08;
  const shutterC = SHUTTERS[(spec.id >>> 3) % SHUTTERS.length], frameC = mixC(wall, [1, 1, 1], 0.35);
  const hasChajja = !deco && !stone && rnd() < 0.85, chajjaD = 0.45 + rnd() * 0.3, chajjaTin = rnd() < 0.3;
  const balconyEvery = chawl ? 1 : spec.balcony === 'carved-wood' ? 1 : spec.balcony === 'cast-iron' ? (rnd() < 0.5 ? 2 : 1) : spec.balcony === 'ship-rail' ? 0 : 0;
  const gallery = chawl || spec.balcony === 'gallery-wood' || spec.balcony === 'gallery-iron';
  const galleryD = 1.3 + rnd() * 0.4, railKind = spec.balcony === 'gallery-wood' || spec.balcony === 'carved-wood' ? K.JALI : K.RAIL_IRON;
  const railC = railKind === K.JALI ? shadeC(WOODC, 0.9 + rnd() * 0.3) : shadeC(IRONC, 0.9 + rnd() * 0.4);
  // pilasters between bays on stone fronts, and at the ends of most others
  if (stone || (rnd() < 0.4 && !deco)) for (let b = 0; b <= nB; b++) { const u = b * bw; boxL(B, F, Math.max(0, u - 0.22), Math.min(L, u + 0.22), y0, top - 0.3, 0, stone ? 0.22 : 0.1, shadeC(wall, stone ? 0.95 : 1.02), kindW, age, 'flr'); }
  for (let f = 0; f < nF; f++) {
    const v0 = y0 + f * fh, v1 = Math.min(top, v0 + fh), lastF = f === nF - 1;
    // floor band (string course) at the foot of each floor above the first
    if (f > 0 && !gallery) boxL(B, F, 0, L, v0 - 0.08, v0 + 0.1, 0, stone ? 0.18 : deco ? 0.06 : 0.12, shadeC(wall, 0.94), kindW, age, 'ftd');
    if (deco) boxL(B, F, 0, L, v0 + sill + oh + 0.08, v0 + sill + oh + 0.16, 0, 0.55, shadeC(wall, 1.04), K.PLASTER, age, 'ftdlr'); // Deco eyebrow running the whole width
    if (gallery && v1 - v0 >= 2.3) { // a chawl gallery: one long balcony with posts, a railing and laundry, doors and windows behind
      boxL(B, F, -0.1, L + 0.1, v0 - 0.02, v0 + 0.14, 0, galleryD, CONCRETE, K.PLASTER, age, 'ftdlr');
      panelL(B, F, -0.05, L + 0.05, v0 + 0.14, v0 + 1.1, galleryD - 0.03, railC, railKind, age);
      sidePanelL(B, F, -0.05, v0 + 0.14, v0 + 1.1, 0, galleryD, railC, railKind, age); sidePanelL(B, F, L + 0.05, v0 + 0.14, v0 + 1.1, 0, galleryD, railC, railKind, age);
      for (let b = 0; b <= nB; b++) boxL(B, F, b * bw - 0.07, b * bw + 0.07, v0 + 0.14, v1, galleryD - 0.16, galleryD - 0.02, railKind === K.JALI ? WOODC : IRONC, railKind === K.JALI ? K.WOOD : K.IRON, age, 'fblr');
      if (rnd() < 0.6) { // a washing line along the gallery, clothes pegged out
        const lv = v0 + 2.1 + rnd() * 0.3; boxL(B, F, 0.2, L - 0.2, lv, lv + 0.012, galleryD - 0.35, galleryD - 0.33, IRONC, K.IRON, age, 'fd');
        for (let u = 0.4 + rnd(); u < L - 0.8; u += 0.5 + rnd() * 1.1) { const cw = 0.35 + rnd() * 0.5, ch = 0.4 + rnd() * 0.7; panelL(B, F, u, u + cw, lv - ch, lv, galleryD - 0.34, CLOTH[(rnd() * CLOTH.length) | 0], K.CLOTH, 0); }
      }
    }
    for (let b = 0; b < nB; b++) {
      const u0 = b * bw, u1 = u0 + bw, cx = (u0 + u1) / 2;
      const door = gallery && b % 2 === 0;
      const x0 = cx - (door ? 0.55 : ow / 2), x1 = cx + (door ? 0.55 : ow / 2), yA = v0 + (door ? 0.05 : sill), yB = Math.min(v1 - 0.3, yA + (door ? Math.min(2.2, fh - 0.5) : oh));
      if (v1 - v0 < 2.3 || x0 < u0 + 0.12 || x1 > u1 - 0.12 || yB - yA < 0.9 || yB > v1 - 0.12) { panelL(B, F, u0, u1, v0, v1, 0, wall, kindW, age, 0, false); continue; } // no room for an opening: plain wall
      const open = openingShape(door ? 'rect' : shape, x0, x1, yA, yB);
      wallWithOpening(B, F, u0, u1, v0, v1, open, depth, wall, kindW, age);
      // what is in it
      const r = rnd(), lit = rnd() < 0.55 ? (rnd() < 0.4 ? 2 : 1) : 0;
      if (door) fillOpening(B, F, open, -depth + 0.02, shadeC(shutterC, 0.8), K.WOOD, age, 0);
      else if (r < 0.22) fillOpening(B, F, open, -depth * 0.45, shutterC, K.LOUVRE, age, 0); // shutters closed against the sun
      else {
        fillOpening(B, F, open, -depth + 0.03, GLASSC, K.GLASS, age, lit);
        if (!deco && rnd() < 0.8) { // shutters folded open against the wall either side
          const sw = (x1 - x0) / 2; panelL(B, F, x0 - sw - 0.02, x0 - 0.02, yA, Math.min(yB, yA + oh), 0.03, shutterC, K.LOUVRE, age); panelL(B, F, x1 + 0.02, x1 + sw + 0.02, yA, Math.min(yB, yA + oh), 0.03, shutterC, K.LOUVRE, age);
        }
        if ((timber || spec.style === 'bhendi' || f === 0) && rnd() < 0.45) panelL(B, F, x0, x1, yA, yB, -0.06, IRONC, K.GRILLE, age); // an iron grille
      }
      // sill and chajja
      if (!door && !gallery) boxL(B, F, x0 - 0.08, x1 + 0.08, yA - 0.07, yA, 0, 0.1, shadeC(wall, 0.9), kindW, age, 'ftlr');
      if (hasChajja && !gallery) {
        const cy = Math.min(v1 - 0.1, yB + 0.18); boxL(B, F, x0 - 0.25, x1 + 0.25, cy, cy + 0.07, 0, chajjaD, chajjaTin ? TINC : shadeC(CONCRETE, 0.95 + rnd() * 0.1), chajjaTin ? K.TIN : K.PLASTER, age, 'ftdlr');
      }
      if (stone && shape === 'pointed') boxL(B, F, x0 - 0.12, x1 + 0.12, yB + 0.05, yB + 0.22, 0, 0.12, shadeC(wall, 0.9), K.STONE, age, 'ftd'); // hood moulding
      // balconies of the family's own kind
      const wantBal = !gallery && balconyEvery && f > 0 - (y0 > 0 ? 1 : 0) && (b % balconyEvery === 0) && rnd() < 0.8;
      if (wantBal) {
        const bd = timber ? 0.75 : 0.9 + rnd() * 0.3, bx0 = x0 - 0.35, bx1 = x1 + 0.35;
        boxL(B, F, bx0, bx1, v0 - 0.02, v0 + 0.12, 0, bd, CONCRETE, K.PLASTER, age, 'ftdlr');
        if (timber) { // a carved wooden balcony, closed in with jali screens
          panelL(B, F, bx0, bx1, v0 + 0.12, v0 + fh * 0.8, bd, shadeC(WOODC, 1.1), K.JALI, age);
          sidePanelL(B, F, bx0, v0 + 0.12, v0 + fh * 0.8, 0, bd, shadeC(WOODC, 1.1), K.JALI, age); sidePanelL(B, F, bx1, v0 + 0.12, v0 + fh * 0.8, 0, bd, shadeC(WOODC, 1.1), K.JALI, age);
          boxL(B, F, bx0 - 0.05, bx1 + 0.05, v0 + fh * 0.8, v0 + fh * 0.86, 0, bd + 0.08, WOODC, K.WOOD, age, 'ftdlr');
        } else {
          panelL(B, F, bx0, bx1, v0 + 0.12, v0 + 1.08, bd, railC, railKind, age);
          sidePanelL(B, F, bx0, v0 + 0.12, v0 + 1.08, 0, bd, railC, railKind, age); sidePanelL(B, F, bx1, v0 + 0.12, v0 + 1.08, 0, bd, railC, railKind, age);
          if (rnd() < 0.3) boxL(B, F, bx0 + 0.15, bx0 + 0.45, v0 + 0.12, v0 + 0.42, bd - 0.4, bd - 0.1, hexC('#8A4A2A'), K.PLASTER, age); // a pot
          if (rnd() < 0.25) { const cw = 0.4 + rnd() * 0.5; panelL(B, F, cx - cw / 2, cx + cw / 2, v0 + 1.08 - 0.6 - rnd() * 0.4, v0 + 1.08, bd + 0.02, CLOTH[(rnd() * CLOTH.length) | 0], K.CLOTH, 0); } // a sari or towel over the rail
        }
      }
      if (deco && (b === 0 || b === nB - 1) && f > 0 && rnd() < 0.7) { // ship-rail balconies on the end bays
        const bd = 0.9; boxL(B, F, u0 + 0.2, u1 - 0.2, v0 - 0.02, v0 + 0.1, 0, bd, shadeC(wall, 1.03), K.PLASTER, age, 'ftdlr');
        panelL(B, F, u0 + 0.2, u1 - 0.2, v0 + 0.1, v0 + 1.05, bd, hexC('#D8D8D0'), K.SHIP_RAIL, age);
      }
      if (!deco && !stone && rnd() < 0.06 && !gallery) boxL(B, F, cx - 0.33, cx + 0.33, yA - 0.5, yA - 0.08, 0, 0.5, hexC('#B9B6AC'), K.TIN, age); // a window AC box
    }
    if (deco && rnd() < 0.5) boxL(B, F, L / 2 - 0.12, L / 2 + 0.12, v0, v1, 0, 0.45, shadeC(wall, 1.04), K.PLASTER, age, 'flrt'); // a Deco fin
    if (lastF) { /* the top floor is followed by the parapet below */ }
  }
  // drainpipes, from the roof to the ground, with a dark streak behind
  const nPipes = L > 6 ? 1 + (rnd() < 0.5 ? 1 : 0) : (rnd() < 0.5 ? 1 : 0);
  for (let i = 0; i < nPipes; i++) { const u = Math.round((0.2 + rnd() * 0.6) * nB) * bw + (rnd() < 0.5 ? 0.3 : -0.3); if (u > 0.3 && u < L - 0.3) pipeL(B, F, u, 0, top, 0.1, 0.055, rnd() < 0.5 ? hexC('#2E2C29') : hexC('#5C5A52'), K.IRON, age); }
  // the top: parapet and coping, a heavier cornice on stone and Deco, a tiled eave on cottages and tile-roofed chawls
  const roofTile = spec.roof === 'tile';
  if (roofTile) { // an eave of clay tiles sloping out over the front
    const e0 = top, d = Math.max(0.9 + rnd() * 0.4, gallery ? galleryD + 0.35 : 0); const tc = hexC(rnd() < 0.5 ? '#9C4A2E' : '#7E3E2A');
    B.quad(F.at(-0.2, e0 + 0.55, -0.3), F.at(L + 0.2, e0 + 0.55, -0.3), F.at(L + 0.2, e0 - 0.1, d), F.at(-0.2, e0 - 0.1, d), [F.nx * 0.6, 0.8, F.nz * 0.6], tc, [[0, 0], [L + 0.4, 0], [L + 0.4, d + 0.3], [0, d + 0.3]], K.TILES, age);
    boxL(B, F, -0.2, L + 0.2, e0 - 0.22, e0 - 0.1, d - 0.08, d, WOODC, K.WOOD, age, 'fd'); // fascia board
  } else {
    if (gallery) boxL(B, F, -0.15, L + 0.15, top - 0.12, top + 0.04, 0, galleryD + 0.12, CONCRETE, K.PLASTER, age, 'ftdlr'); // the top gallery's roof slab
    const cd = stone ? 0.45 : deco ? 0.3 : 0.25 + rnd() * 0.1;
    boxL(B, F, -0.15, L + 0.15, top - 0.35, top - 0.12, 0, cd, shadeC(wall, 0.92), kindW, age, 'ftdlr');
    boxL(B, F, 0, L, top - 0.12, top + 0.8, 0, 0.18, shadeC(wall, 1.0), kindW, age, 'ftlrb'); // parapet
    boxL(B, F, -0.05, L + 0.05, top + 0.8, top + 0.9, -0.02, 0.24, shadeC(CONCRETE, 0.95), K.PLASTER, age, 'ftd'); // coping
  }
  return nF * nB;
}

// one material for the whole kit: each kind of surface drawn by the shader, weathering in wall metres,
// cut-out patterns for railings, jali and grilles, glass that reflects the street and glows at night
export function kitMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sodiumPatch(sh); sh.uniforms.night = U.night; sh.uniforms.wet = U.wet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kuv; attribute vec3 kit; varying vec2 vKuv; varying vec3 vKit; varying vec3 vKw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKuv = kuv; vKit = kit; vKw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float night, wet; varying vec2 vKuv; varying vec3 vKit; varying vec3 vKw;
      float kh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1, 0)), f.x), mix(kh(i + vec2(0, 1)), kh(i + vec2(1, 1)), f.x), f.y); }
      float kf(vec2 p) { return kn(p) * .5 + kn(p * 2.03) * .25 + kn(p * 4.1) * .125; }`)
      .replace('#include <map_fragment>', `
        float kind = floor(vKit.x + 0.5), kage = vKit.y, klit = vKit.z;
        vec2 q = vKuv; float kr = 0.9, km = 0.0; vec3 kglow = vec3(0.0);
        // cut-out patterns: cast-iron railings, wooden jali, ship rails, window grilles
        if (kind == 7.0) { float bar = step(abs(fract(q.x / 0.12) - 0.5) * 0.12, 0.011); float rails = step(q.y, 0.06) + step(0.9, q.y) + step(abs(q.y - 0.55), 0.018);
          vec2 c = vec2(fract(q.x / 0.24) - 0.5, (q.y - 0.73) / 0.24); float ring = step(abs(length(c) - 0.32), 0.06) * step(abs(q.y - 0.73), 0.12);
          if (bar + rails + ring < 0.5) discard; kr = 0.55; km = 0.4; }
        if (kind == 8.0) { float a = abs(fract((q.x + q.y) / 0.16) - 0.5), b = abs(fract((q.x - q.y) / 0.16) - 0.5); float edge = step(q.y, 0.06) + step(fract(q.x / 0.9), 0.06);
          if (a > 0.14 && b > 0.14 && edge < 0.5) discard; diffuseColor.rgb *= 0.85 + 0.3 * kn(q * vec2(3.0, 40.0)); kr = 0.7; }
        if (kind == 9.0) { float t = step(abs(q.y - 0.32), 0.025) + step(abs(q.y - 0.62), 0.025) + step(0.93, q.y) + step(abs(fract(q.x / 1.3) - 0.5) * 1.3, 0.03);
          if (t < 0.5) discard; kr = 0.35; km = 0.6; }
        if (kind == 10.0) { float t = step(abs(fract(q.x / 0.13) - 0.5) * 0.13, 0.008) + step(abs(fract(q.y / 0.45) - 0.5) * 0.45, 0.012);
          if (t < 0.5) discard; kr = 0.6; km = 0.4; }
        if (kind == 1.0) { float s = smoothstep(0.0, 0.5, abs(fract(q.y / 0.055) - 0.5)); diffuseColor.rgb *= 0.62 + 0.38 * s; diffuseColor.rgb *= 0.9 + 0.2 * kn(q * 3.0 + kage * 9.0); kr = 0.75; }
        if (kind == 2.0) { // glass in painted wooden frames, glazing bars every half metre; at night the lit rooms behind it
          vec2 g = abs(fract(q / vec2(0.5, 0.55)) - 0.5) * vec2(0.5, 0.55); float bar = step(min(g.x, g.y), 0.022) + step(q.x, 0.04) + step(q.y, 0.04);
          float isBar = clamp(bar, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.5, 0.42), isBar);
          kr = mix(0.06, 0.7, isBar);
          if (klit > 0.5) { vec3 lc = klit > 1.5 ? vec3(0.75, 0.95, 0.85) : vec3(1.0, 0.66, 0.36);
            float curtain = step(0.45, kn(floor(vKw.xz * 0.7) + floor(vKw.y / 3.0) * 7.0));
            vec3 cc = vec3(kh(floor(vKw.xz)), kh(floor(vKw.xz) + 3.1), kh(floor(vKw.xz) + 7.7)) * 0.6 + 0.3;
            kglow = lc * mix(vec3(1.0), cc, curtain * 0.8) * (1.0 - isBar) * night * 1.6; }
        }
        if (kind == 3.0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.35, 0.2, 0.12), kn(q * vec2(2.0, 6.0) + kage * 5.0) * 0.5 * kage); kr = 0.55; km = 0.45; }
        if (kind == 4.0) { diffuseColor.rgb *= 0.8 + 0.35 * kn(vec2(q.x * 30.0, q.y * 2.0)); kr = 0.65; }
        if (kind == 5.0) { kr = 0.95; }
        if (kind == 6.0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.26, 0.16), smoothstep(0.55, 0.85, kf(q * 2.0 + kage * 3.0)) * kage); kr = 0.5; km = 0.35; }
        if (kind == 11.0) { float row = fract(q.y / 0.22); float tile = fract(q.x / 0.24 + floor(q.y / 0.22) * 0.5);
          diffuseColor.rgb *= (0.7 + 0.3 * smoothstep(0.0, 0.25, row)) * (0.85 + 0.25 * kh(floor(vec2(q.x / 0.24 + floor(q.y / 0.22) * 0.5, q.y / 0.22)))) * (0.9 + 0.1 * smoothstep(0.0, 0.1, abs(tile - 0.5)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.22, 0.18), smoothstep(0.5, 0.8, kf(q * 0.8)) * 0.5); kr = 0.8; }
        if (kind == 0.0 || kind == 12.0) { // plaster and stone: blotches, rain streaks, damp low down, bleaching high up, fine render texture
          float blot = kf(q * vec2(0.45, 0.3) + kage * 11.0);
          float streak = smoothstep(0.55, 0.95, kn(vec2(q.x * 4.5, q.y * 0.18 + kage * 7.0)));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.58, 0.53), clamp(blot * 0.6 * kage + streak * 0.55 * kage, 0.0, 0.85));
          float damp = 1.0 - smoothstep(0.3, 1.1, vKw.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.45, 0.36), damp * kage);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.08, clamp((vKw.y - 6.0) / 30.0, 0.0, 0.25));
          diffuseColor.rgb *= 0.9 + 0.2 * kn(q * 9.0);
          if (kind == 12.0) { vec2 bq = vec2(q.x / 0.6 + floor(q.y / 0.32) * 0.5, q.y / 0.32); vec2 j = abs(fract(bq) - 0.5); diffuseColor.rgb *= 0.86 + 0.14 * step(max(j.x * 0.6, j.y * 0.32), 0.15) + 0.06 * kh(floor(bq)); }
        }
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = kr; roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.35), wet * 0.6);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = km;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kglow;');
  };
  m.customProgramCacheKey = () => 'citykit';
  return m;
}

// a depth material for shadows that honours the cut-outs, so railings cast lace-like shadows
export function kitDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kuv; attribute vec3 kit; varying vec2 vKuv; varying vec3 vKit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKuv = kuv; vKit = kit;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKuv; varying vec3 vKit;')
      .replace('void main() {', `void main() {
        float kind = floor(vKit.x + 0.5); vec2 q = vKuv;
        if (kind == 7.0) { float bar = step(abs(fract(q.x / 0.12) - 0.5) * 0.12, 0.011); float rails = step(q.y, 0.06) + step(0.9, q.y) + step(abs(q.y - 0.55), 0.018); if (bar + rails < 0.5) discard; }
        if (kind == 8.0) { float a = abs(fract((q.x + q.y) / 0.16) - 0.5), b = abs(fract((q.x - q.y) / 0.16) - 0.5); if (a > 0.14 && b > 0.14) discard; }
        if (kind == 9.0) { float t = step(abs(q.y - 0.32), 0.025) + step(abs(q.y - 0.62), 0.025) + step(0.93, q.y); if (t < 0.5) discard; }
        if (kind == 10.0) { float t = step(abs(fract(q.x / 0.13) - 0.5) * 0.13, 0.008) + step(abs(fract(q.y / 0.45) - 0.5) * 0.45, 0.012); if (t < 0.5) discard; }
        if (kind == 2.0) discard; // glass lets the sun in
      `);
  };
  m.customProgramCacheKey = () => 'citykitdepth';
  return m;
}
