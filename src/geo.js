// Tiny geometry builder: accumulate quads, boxes and cylinders with
// colours and uvs, then emit one BufferGeometry (one draw call).
import * as THREE from 'three';

export class GeoBuilder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; }
  // p0..p3 counter-clockwise seen from the front. uv: [u0,v0,u1,v1] rect or 4 pairs.
  quad(p0, p1, p2, p3, uv = [0, 0, 1, 1], col = [1, 1, 1]) {
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const U = uv.length === 4 ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : uv;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const q = [p0, p1, p2, p3][i]; this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz);
      this.uv.push(U[i][0], U[i][1]); this.c.push(col[0], col[1], col[2]);
    }
  }
  // axis-aligned box from min corner to max corner; skip faces via mask string
  box(x0, y0, z0, x1, y1, z1, col = [1, 1, 1], skip = '', uvScale = 0) {
    const s = uvScale;
    const uvr = (a, b) => (s ? [0, 0, a * s, b * s] : [0, 0, 1, 1]);
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    if (!skip.includes('px')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], uvr(dz, dy), col);
    if (!skip.includes('nx')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], uvr(dz, dy), col);
    if (!skip.includes('py')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uvr(dx, dz), col);
    if (!skip.includes('ny')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], uvr(dx, dz), col);
    if (!skip.includes('pz')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uvr(dx, dy), col);
    if (!skip.includes('nz')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], uvr(dx, dy), col);
  }
  // vertical cylinder (or cone when r0 != r1)
  cyl(x, y0, z, y1, r0, r1, col = [1, 1, 1], seg = 8) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad([x + c0 * r0, y0, z + s0 * r0], [x + c1 * r0, y0, z + s1 * r0], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], [i / seg, 0, (i + 1) / seg, 1], col);
    }
  }
  // cylinder between two arbitrary points (for arms, rails, handles)
  rod(a, b, r, col = [1, 1, 1], seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
    const t = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = t.cross(d).normalize(), v = d.clone().cross(u);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const o0 = u.clone().multiplyScalar(Math.cos(a0) * r).addScaledVector(v, Math.sin(a0) * r);
      const o1 = u.clone().multiplyScalar(Math.cos(a1) * r).addScaledVector(v, Math.sin(a1) * r);
      const p = (P, o) => [P.x + o.x, P.y + o.y, P.z + o.z];
      this.quad(p(A, o0), p(A, o1), p(B, o1), p(B, o0), [0, 0, 1, 1], col);
    }
  }
  // one triangle, counter-clockwise seen from the front
  tri(a, b, c, col = [1, 1, 1]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.uv.push(q[0] * 0.25, q[2] * 0.25); this.c.push(col[0], col[1], col[2]); }
  }
  get empty() { return this.p.length === 0; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
export const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const shade = (col, k) => [col[0] * k, col[1] * k, col[2] * k];
