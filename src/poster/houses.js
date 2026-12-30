// Houses, each one built from its own seed so no two are alike: storeys, width, wall colour and its chosen side colour,
// window rhythm, shutters, balconies with laundry, tiled / tin / flat roofs, water tanks, antennas, drain pipes, signs.
import * as THREE from 'three';
import { PAL } from './look.js';
import { rng, pick, sideOf, shade, mixHex } from './util.js';

// a pitched roof over a w x d box (ridge along x), made of strips so the tile or sheet rows read as ink lines
function pitchedRoof(B, r, { x, y, z, w, d, ry = 0, kind, color, over = 0.35, pitch = 0.42 }) {
  const rows = kind === 'tile' ? 7 : 6, hw = w / 2 + over, hd = d / 2 + over, rise = hd * pitch;
  const geo = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 1) / rows;
      const z0 = side * hd * (1 - t0), z1 = side * hd * (1 - t1), y0 = rise * t0, y1 = rise * t1;
      let c = color;
      if (kind === 'tile') c = i % 2 ? shade(color, 0.92) : color;
      else c = (r() < 0.22 ? mixHex(color, 0x8a4a2a, 0.55 + r() * 0.3) : i % 2 ? shade(color, 0.93) : color);
      const g = new THREE.BufferGeometry();
      const lip = kind === 'tile' ? 0.05 : 0.02;
      const p = [-hw, y0 - lip, z0, hw, y0 - lip, z0, hw, y1, z1, -hw, y0 - lip, z0, hw, y1, z1, -hw, y1, z1];
      if (side < 0) for (let k = 0; k < p.length; k += 9) { const t = p.slice(k + 3, k + 6); p.splice(k + 3, 3, ...p.slice(k + 6, k + 9)); p.splice(k + 6, 3, ...t); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.push([g, c]);
    }
  }
  // gable ends (painted wall colour is supplied by caller as 'gable')
  return { geo, rise };
}

export function buildHouse(B, seed, o) {
  const r = rng(seed * 7919 + 13);
  const floors = o.floors ?? (2 + Math.floor(r() * 3));
  const fh = o.fh ?? (2.9 + r() * 0.5);
  const w = o.w ?? (4.5 + r() * 4.5), d = o.d ?? (5 + r() * 3);
  const wall = o.wall ?? pick(r, PAL.walls), side = o.side ?? sideOf(wall, 0.74 + r() * 0.08);
  const trim = o.trim ?? pick(r, [0xf7f0dc, 0xf3e3b8, shade(wall, 0.7), 0x2b6fb3, 0x7a3d1f]);
  const wood = pick(r, PAL.wood), shutter = o.shutter ?? pick(r, [0x2f8f6a, 0x2b6fb3, 0x7a3d1f, 0x9b5224, 0x3c9fa0, 0xc0392b]);
  const { x, y, z } = o; const ry = o.ry ?? 0, H = floors * fh;
  const R = (dx, dy, dz) => { const v = new THREE.Vector3(dx, dy, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); return [x + v.x, y + v.y, z + v.z]; };
  const box = (bw, bh, bd, c, dx, dy, dz, glow = 0) => { const p = R(dx, dy, dz); return B.pbox(bw, bh, bd, typeof c === 'object' ? c : { front: c, side: shade(c, 0.85), top: shade(c, 1.05) }, p[0], p[1], p[2], ry, glow); };
  // body: front face at local z = +d/2
  box(w, H, d, { front: wall, side, top: shade(wall, 0.9), under: shade(side, 0.7) }, 0, H / 2, 0);
  // plinth band and floor bands
  box(w + 0.06, 0.35, d + 0.06, { front: shade(wall, 0.62), side: shade(side, 0.62) }, 0, 0.17, 0);
  for (let f = 1; f < floors; f++) if (r() < 0.7) box(w + 0.08, 0.16, d + 0.08, { front: trim, side: shade(trim, 0.85) }, 0, f * fh, 0);
  // windows per floor: a rhythm chosen for this house
  const nWin = Math.max(1, Math.round(w / (1.5 + r() * 0.9)));
  const style = Math.floor(r() * 4);           // 0 shuttered, 1 barred, 2 arched-ish tall, 3 small pairs
  const balconyFloor = floors >= 2 && r() < 0.75 ? 1 + Math.floor(r() * (floors - 1)) : -1;
  const balcony2 = floors >= 3 && r() < 0.4 ? (balconyFloor === floors - 1 ? 1 : floors - 1) : -1;
  const lit = o.lit ?? 0.35;
  for (let f = (o.shopFloor ? 1 : 0); f < floors; f++) {
    for (let i = 0; i < nWin; i++) {
      const wx = -w / 2 + (i + 0.5) * w / nWin + (r() - 0.5) * 0.15;
      const ww = style === 3 ? 0.55 : 0.8 + r() * 0.25, wh = style === 2 ? 1.6 : 1.15 + r() * 0.2;
      const wy = f * fh + 0.95 + wh / 2 - (style === 2 ? 0.2 : 0);
      const on = r() < lit;
      box(ww + 0.18, wh + 0.18, 0.08, { front: trim, side: shade(trim, 0.8) }, wx, wy, d / 2 + 0.02);              // frame
      box(ww, wh, 0.06, on ? pick(r, [0xffd27a, 0xffc85a, 0xffe29a]) : pick(r, [0x2a2230, 0x3a2a2a, 0x263040]), wx, wy, d / 2 + 0.05, on ? 1 : 0);
      box(ww + 0.3, 0.09, 0.22, { front: shade(trim, 0.9), side: shade(trim, 0.75) }, wx, wy - wh / 2 - 0.12, d / 2 + 0.1); // sill
      if (style === 0 || (style === 2 && r() < 0.5)) {        // shutters, some open, some half
        const open = r();
        for (const sgn of [-1, 1]) {
          if (open < 0.3) box(ww / 2, wh, 0.05, { front: shutter, side: shade(shutter, 0.7) }, wx + sgn * ww / 4, wy, d / 2 + 0.09);
          else { const p = R(wx + sgn * (ww / 2 + ww / 4), wy, d / 2 + 0.12); B.pbox(ww / 2, wh, 0.05, { front: shutter, side: shade(shutter, 0.7) }, p[0], p[1], p[2], ry + sgn * (open < 0.7 ? 0.35 : 0.08)); }
        }
      }
      if (style === 1) for (let k = 1; k < 5; k++) box(0.03, wh, 0.03, 0x3a3030, wx - ww / 2 + k * ww / 5, wy, d / 2 + 0.1);
      if (r() < 0.45) { // a small sunshade over the window: tin or tile
        box(ww + 0.4, 0.07, 0.5, { front: shade(wall, 0.65), side: shade(wall, 0.55), top: pick(r, [0x9aa3a8, 0xc2522f, 0x8a6a4a]) }, wx, wy + wh / 2 + 0.22, d / 2 + 0.26);
      }
    }
    if (f === balconyFloor || f === balcony2) {   // a wooden balcony across the front, with laundry
      const by = f * fh + 0.25, bd = 0.95 + r() * 0.3;
      box(w + 0.2, 0.14, bd, { front: wood, side: shade(wood, 0.8), top: shade(wood, 1.08) }, 0, by, d / 2 + bd / 2);
      box(w + 0.2, 0.08, 0.08, wood, 0, by + 1.0, d / 2 + bd);
      const nb = Math.round((w + 0.2) / 0.22);
      for (let k = 0; k <= nb; k++) box(0.05, 0.9, 0.05, shade(wood, 1.15), -w / 2 - 0.1 + k * (w + 0.2) / nb, by + 0.52, d / 2 + bd);
      for (const sx of [-1, 1]) box(0.1, fh - 0.2, 0.1, wood, sx * (w / 2 + 0.05), by + fh / 2, d / 2 + bd);
      box(w + 0.6, 0.06, bd + 0.4, { front: shade(wood, 0.9), side: shade(wood, 0.7), top: pick(r, [0x9aa3a8, 0xa8806a, 0xc2522f]) }, 0, by + fh - 0.25, d / 2 + bd / 2 + 0.1);
      // laundry on a line along the rail
      let lx = -w / 2 + 0.2;
      while (lx < w / 2 - 0.4) {
        const cw = 0.35 + r() * 0.5, ch = 0.4 + r() * 0.5;
        if (r() < 0.8) box(cw, ch, 0.03, pick(r, PAL.cloth), lx + cw / 2, by + 1.0 - ch / 2 + 0.05, d / 2 + bd + 0.06);
        lx += cw + 0.08 + r() * 0.3;
      }
    }
  }
  // the roof
  const roof = o.roof ?? pick(r, ['tile', 'tile', 'tin', 'tin', 'flat']);
  const top = H;
  if (roof === 'flat') {
    box(w + 0.1, 0.7, d + 0.1, { front: shade(wall, 0.92), side: shade(side, 0.92), top: shade(wall, 0.55) }, 0, top + 0.35, 0);
    const nt = r() < 0.8 ? 1 + Math.floor(r() * 2) : 0;
    for (let k = 0; k < nt; k++) {
      const tx = (r() - 0.5) * (w - 1.5), tz = (r() - 0.5) * (d - 1.5), tc = pick(r, [0x2a2a2e, 0x2a2a2e, 0x8a8f94, 0x2d4a7a]);
      const p = R(tx, top + 1.2, tz); const g = new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12); B.add(g, tc, p[0], p[1], p[2]);
      const p2 = R(tx, top + 0.55, tz); B.add(new THREE.BoxGeometry(1.1, 0.3, 1.1), 0x6a6a6a, p2[0], p2[1], p2[2], ry);
    }
    if (r() < 0.5) { // a small room on the roof (mumty) with a tin lid
      const mw = 1.8 + r(), mx = (r() - 0.5) * (w - mw);
      box(mw, 2.2, 1.8, { front: shade(wall, 1.05), side: shade(side, 1.05) }, mx, top + 1.1, -d / 4);
      box(mw + 0.3, 0.08, 2.1, { front: 0x8a6a4a, side: 0x7a5a3a, top: pick(r, PAL.roofTin) }, mx, top + 2.25, -d / 4);
    }
  } else {
    const kind = roof, color = kind === 'tile' ? pick(r, PAL.roofTile) : pick(r, PAL.roofTin);
    const { geo, rise } = pitchedRoof(B, r, { x: 0, y: 0, z: 0, w, d, kind, color, over: 0.35 + r() * 0.2, pitch: kind === 'tile' ? 0.5 : 0.32 });
    for (const [g, c] of geo) {
      const t = B.add(g, c, 0, 0, 0, 0, 0); // added at origin; move into place
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + top, z); t.applyMatrix4(m);
    }
    // gable triangles
    for (const sx of [-1, 1]) {
      const g = new THREE.BufferGeometry(); const hd = d / 2;
      const p = sx > 0 ? [w / 2, 0, hd, w / 2, 0, -hd, w / 2, rise * 0.9, 0] : [-w / 2, 0, -hd, -w / 2, 0, hd, -w / 2, rise * 0.9, 0];
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const t = B.add(g, side, 0, 0, 0, 0, 0); t.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + top, z));
    }
    if (r() < 0.35) { const p = R((r() - 0.5) * w * 0.5, top + rise + 0.5, 0); B.add(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 12), pick(r, [0x2a2a2e, 0x8a8f94]), p[0], p[1], p[2]); }
  }
  // antenna on some roofs
  if (r() < 0.45) {
    const ax = (r() - 0.5) * w * 0.6, ah = 2.5 + r() * 2;
    box(0.06, ah, 0.06, 0x3a3a3a, ax, top + ah / 2 + 0.5, 0);
    for (let k = 0; k < 3; k++) box(1.2 - k * 0.3, 0.04, 0.04, 0x3a3a3a, ax, top + 0.5 + ah - k * 0.35, 0);
  }
  // a drain pipe down one corner, and rust streaks under some sills are left to the wear pass
  if (r() < 0.6) box(0.1, H, 0.1, shade(wall, 0.5), (r() < 0.5 ? -1 : 1) * (w / 2 - 0.1), H / 2, d / 2 + 0.06);
  return { w, d, H, top: H + (roof === 'flat' ? 0.7 : 1.2), wall, side };
}
