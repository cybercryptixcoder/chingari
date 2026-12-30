// The real city: Overture Maps / OpenStreetMap road segments and building
// footprints for Colaba to Dadar (data/map/, packed by tools/map/build_tiles.py),
// streamed in 200 m cells around the car. Buildings are extruded on their real
// footprints and dressed procedurally: a facade atlas of painted window bays
// and shopfronts (with the design stream's boards), washed in each district's
// colours, lit windows after dark. Roads are ribbons of the old rough tarmac at
// their real widths. Map data: Overture Maps Foundation; © OpenStreetMap contributors.
import * as THREE from 'three';
import { rng, hash, canvas, tex, clamp } from './util.js';
import { sodiumPatch } from './sodium.js';
import { BAKED } from './baked.js';
import { GeoBuilder, hex, shade } from './geo.js';
import { ROAD } from './textures.js';
import { sharedMaterials } from './street.js';
import { drawBoard } from './design/board.js';
import { drawShutter } from './design/shutter.js';
import { drawShopInterior } from './design/shopfront.js';
import { districtAt, dressBuilding } from './design/districts.js';
import { rooftopKit } from './design/rooftop.js';
import { KitWorker, geometryFrom, kitMaterial, kitDepthMaterial } from './kit.js';
import { periodName, drawGothicStone, drawDecoFacade } from './design/landmarks.js';
import { drawVTBay } from './design/landmarks2.js';

const BASE = './data/map/';
export const DETAIL_R = 200, CELL = 200;
const LOAD_R = 430, DROP_R = 620;
const NOCAR = { service: 1, living_street: 1 };

// --- facade atlas: 8 x 8 cells of 256 px --------------------------------------
const CLOTHS_HEX = ['#C8231C', '#F2B705', '#1E5AA8', '#E86A92', '#2E8B57', '#F5F0E6', '#7A3E9D', '#FF7F2A'];
const mixC3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const SHUTTERS_HEX = ['#2F6B4F', '#3E7C8C', '#8C3B2E', '#5B4A3A', '#4A6FA0', '#6F7A7C'];
const STYLE_KEYS = ['colaba', 'fort', 'marine', 'kalbadevi', 'girgaon', 'bhendi', 'lamington', 'parel', 'dadar', 'bandra'];
const WASH = {
  colaba: ['#e9d9b8', '#d8c7a0', '#c9dccb', '#efe2c6', '#e6c9a8'],
  fort: ['#c9b48a', '#bda67c', '#d2bf96', '#b7a27a', '#cdb99a'],
  marine: ['#f2e2c0', '#f0c8b8', '#c8e0d0', '#f0e6b8', '#cddff0', '#f6d6a0'],
  kalbadevi: ['#e2b84c', '#f2bd8e', '#e8a8a2', '#e6d36a', '#a6d6b4', '#8fbcdc'],
  girgaon: ['#7fc0e0', '#efe6cc', '#e8a8a2', '#a6d6b4', '#c9b2dc', '#e2b84c'],
  bhendi: ['#6cb4b2', '#a6d6b4', '#e8d0a0', '#d8e8e0', '#c8a8d8', '#f0c8c8'],
  lamington: ['#cdc6b8', '#e8dcc0', '#b7b4ac', '#d8c8b0', '#a8c4d8'],
  parel: ['#a8a49a', '#9a968c', '#b8b0a0', '#8f8b84', '#c0b8a8'],
  dadar: ['#f0e4b8', '#e8d0b0', '#c8dcec', '#f2e2c0', '#d8e8c8'],
  bandra: ['#f2ede0', '#e8c8a8', '#c8e0d0', '#f0d8c0', '#d8c0d8'],
};
const SHUTTER = ['#2f6b3a', '#7a2a22', '#1f5c8c', '#2a7a7a', '#5a3a1a', '#1f6e9c', '#a03030', '#3a3aa0', '#c07a10', '#30404a'];

function paintBay(g, gl, X, Y, S, r, style, k) {
  // white ground, tinted per building by vertex colour
  g.fillStyle = '#ffffff'; g.fillRect(X, Y, S, S);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,55,45'},${r() * 0.07})`; g.fillRect(X + r() * S, Y + r() * S, 3 + r() * 12, 3 + r() * 12); }
  const sh = SHUTTER[(k * 3 + 1) % SHUTTER.length];
  const deco = style === 'marine' || style === 'dadar', stone = style === 'fort', mill = style === 'parel';
  const ww = mill ? S * 0.28 : deco ? S * 0.56 : S * 0.42, wh = mill ? S * 0.3 : S * 0.5, wx = X + (S - ww) / 2, wy = Y + S * 0.2;
  // depth map (white = wall face, darker = deeper): frame reveal, then the opening set back into the wall
  D.fillStyle = '#d0d0d0'; D.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); if (stone) { D.beginPath(); D.arc(wx + ww / 2, wy, ww / 2 + 6, Math.PI, 0); D.fill(); }
  D.fillStyle = '#383838'; D.fillRect(wx, wy, ww, wh); if (stone) { D.beginPath(); D.arc(wx + ww / 2, wy, ww / 2, Math.PI, 0); D.fill(); }
  D.fillStyle = '#ffffff'; D.fillRect(wx - 16, wy - 18, ww + 32, 7); // the hood stands proud
  // chajja (window hood) and its shadow
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(wx - 14, wy - 12, ww + 28, 12);
  g.fillStyle = stone ? '#cfc2a2' : '#e4ddd0'; g.fillRect(wx - 16, wy - 18, ww + 32, 7);
  // black monsoon streaks running down from the sill and the hood
  for (let i = 0; i < 7; i++) {
    const sx = wx - 10 + r() * (ww + 20), l = 20 + r() * 80, y0 = r() < 0.5 ? wy + wh + 6 : wy - 11;
    const gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, `rgba(22,24,20,${0.35 + r() * 0.35})`); gr.addColorStop(1, 'rgba(22,24,20,0)');
    g.fillStyle = gr; g.fillRect(sx, y0, 3 + r() * 9, l);
  }
  // frame, glass, shutters
  g.fillStyle = stone ? '#e2d6b8' : '#efe8dc'; g.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
  if (stone) { g.beginPath(); g.arc(wx + ww / 2, wy, ww / 2 + 6, Math.PI, 0); g.fill(); }
  g.fillStyle = '#17150f'; g.fillRect(wx, wy, ww, wh);
  if (stone) { g.beginPath(); g.arc(wx + ww / 2, wy, ww / 2, Math.PI, 0); g.fill(); }
  // what glows at night: the glass and a curtain behind it
  gl.fillStyle = r() < 0.6 ? '#ffd9a0' : '#e8f4ff'; gl.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
  g.fillStyle = `hsl(${r() * 360},${30 + r() * 30}%,${28 + r() * 18}%)`; g.fillRect(wx + ww * 0.15, wy + 4, ww * 0.3, wh - 8);
  if (!deco && !mill) { // louvred shutters folded open
    g.fillStyle = sh; g.fillRect(wx - ww * 0.32, wy, ww * 0.3, wh); g.fillRect(wx + ww + ww * 0.02, wy, ww * 0.3, wh);
    D.fillStyle = '#f4f4f4'; D.fillRect(wx - ww * 0.32, wy, ww * 0.3, wh); D.fillRect(wx + ww + ww * 0.02, wy, ww * 0.3, wh);
    D.fillStyle = '#c8c8c8'; for (let y = wy; y < wy + wh; y += 7) { D.fillRect(wx - ww * 0.32, y, ww * 0.3, 2); D.fillRect(wx + ww * 1.02, y, ww * 0.3, 2); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = wy; y < wy + wh; y += 7) { g.fillRect(wx - ww * 0.32, y, ww * 0.3, 2); g.fillRect(wx + ww * 1.02, y, ww * 0.3, 2); }
  } else { g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; D.strokeStyle = '#909090'; D.lineWidth = 3; for (let x = wx + ww / 3; x < wx + ww; x += ww / 3) { g.beginPath(); g.moveTo(x, wy); g.lineTo(x, wy + wh); g.stroke(); D.beginPath(); D.moveTo(x, wy); D.lineTo(x, wy + wh); D.stroke(); } }
  if (style === 'girgaon' || style === 'colaba' || (style === 'kalbadevi' && k % 2)) { // a little balcony rail and laundry
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X + 10, wy + wh + 6, S - 20, 6);
    g.strokeStyle = SHUTTER[(k + 4) % SHUTTER.length]; g.lineWidth = 3; g.strokeRect(X + 12, wy + wh - 22, S - 24, 28);
    for (let x = X + 16; x < X + S - 16; x += 9) { g.beginPath(); g.moveTo(x, wy + wh - 22); g.lineTo(x, wy + wh + 6); g.stroke(); }
    if (r() < 0.7) { g.fillStyle = `hsl(${r() * 360},70%,55%)`; g.fillRect(X + 20 + r() * (S - 80), wy + wh - 20, 30 + r() * 30, 40 + r() * 20); }
  }
  // string course at floor level
  g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(X, Y + S - 5, S, 5); D.fillStyle = '#e6e6e6'; D.fillRect(X, Y + S - 5, S, 5);
}
function paintShop(g, gl, X, Y, S, r, k, district) {
  g.fillStyle = '#ffffff'; g.fillRect(X, Y, S, S);
  const bh = S * 0.24, oy = Y + bh + 8, oh = S - bh - 8;
  // painted board across the top (design stream)
  try { drawBoard(g, X + 2, Y + 2, S - 4, bh, { seed: k * 7919 + 13, district, wear: 0.3 + r() * 0.5 }); } catch (e) { g.fillStyle = '#c8231c'; g.fillRect(X + 2, Y + 2, S - 4, bh); }
  gl.fillStyle = 'rgba(255,255,255,0.35)'; gl.fillRect(X + 2, Y + 2, S - 4, bh);
  // opening with goods on shelves, a counter; or a shutter
  D.fillStyle = '#ffffff'; D.fillRect(X + 2, Y + 2, S - 4, bh); // the board stands proud
  // the open shop: back wall, irregular shelves of mostly muted goods, a counter, its own tube or bulb (design stream's shopfront painter)
  const KINDS = { kalbadevi: ['kirana', 'cloth', 'sweets'], bhendi: ['kirana', 'cloth', 'sweets', 'hardware'], fort: ['chemist', 'irani', 'electrical'], colaba: ['chemist', 'irani', 'tailor'] };
  const kinds = KINDS[district] || ['kirana', 'cloth', 'sweets', 'chemist', 'tailor', 'electrical', 'hardware', 'irani'];
  drawShopInterior(g, gl, D, X + 10, oy, S - 20, oh, { seed: k * 131 + 7, kind: kinds[(k * 7 + 3) % kinds.length] });
  if (r() < 0.2) { // a shutter part way down on about one shop in five; at blue hour most are open, the shop's name painted across it
    const open = r() * 0.6;
    try { drawShutter(g, X + 10, oy, S - 20, oh, { seed: k * 31 + 7, open }); } catch (e) { /* plain */ }
    gl.fillStyle = '#000'; gl.fillRect(X + 10, oy, S - 20, oh * (1 - open)); D.fillStyle = '#b0b0b0'; D.fillRect(X + 10, oy, S - 20, oh * (1 - open));
  }
  // pillars either side, grime at the foot
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(X, oy, 10, oh); g.fillRect(X + S - 10, oy, 10, oh);
  const bg = g.createLinearGradient(0, Y + S - 50, 0, Y + S); bg.addColorStop(0, 'rgba(50,40,30,0)'); bg.addColorStop(1, 'rgba(50,40,30,0.6)');
  g.fillStyle = bg; g.fillRect(X, Y + S - 50, S, 50);
}
let ATLAS = null, D = null;
export { atlas as paintAtlas };
function atlas() {
  if (ATLAS) return ATLAS;
  const tA = performance.now();
  if (BAKED.atlas) { // the painting was done once ahead of time (tools/bake.mjs)
    const mk = (img, srgb, aniso) => { const t = new THREE.Texture(img); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t; };
    ATLAS = { t: mk(BAKED.atlas.atlas, true, 8), tl: mk(BAKED.atlas.lit, true, 4), td: mk(BAKED.atlas.depth, false, 4) };
    if (window.__load) window.__load.atlasMs = Math.round(performance.now() - tA);
    return ATLAS;
  }
  const N = 8, S = 256, [c, g] = canvas(N * S, 10 * S), [cl, gl] = canvas(N * S, 10 * S), [cd, gd] = canvas(N * S, 10 * S);
  D = gd; gd.fillStyle = '#ffffff'; gd.fillRect(0, 0, N * S, 10 * S);
  gl.fillStyle = '#000'; gl.fillRect(0, 0, N * S, 10 * S);
  // row 8: Victorian Gothic stone (0-2) and the VT bay (3); Art Deco (4-7). Each covers two floors, full colour.
  for (let i = 0; i < 8; i++) {
    const X = i * S, Y = 8 * S;
    try {
      if (i < 3) drawGothicStone(g, X, Y, S, S, { seed: 40 + i }); else if (i === 3) drawVTBay(g, X, Y, S, S, { seed: 3 });
      else drawDecoFacade(g, X, Y, S, S, { seed: 60 + i, floors: 2 });
    } catch (e) { g.fillStyle = '#c9a36b'; g.fillRect(X, Y, S, S); }
    gl.fillStyle = 'rgba(255,214,150,0.25)'; gl.fillRect(X + S * 0.2, Y + S * 0.2, S * 0.6, S * 0.25);
  }
  // row 9: plain coloured stone/plaster without openings, for blank side walls of landmarks
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#c9a36b', '#bfa174', '#d2b07e', '#cda86f', '#ead9c0', '#e3d3d6', '#d6e2da', '#f0e2b8'][i]; g.fillRect(i * S, 9 * S, S, S); }
  for (let i = 0; i < 32; i++) { const si = Math.min(9, Math.floor(i / 3)); paintBay(g, gl, (i % 8) * S, Math.floor(i / 8) * S, S, rng(900 + i), STYLE_KEYS[si], i); }
  for (let i = 0; i < 32; i++) paintShop(g, gl, (i % 8) * S, (4 + Math.floor(i / 8)) * S, S, rng(500 + i), i, STYLE_KEYS[i % 10]);
  // landmark row: depth from the painting itself (dark openings and joints recede)
  { const im = g.getImageData(0, 8 * S, N * S, S), dd = gd.getImageData(0, 8 * S, N * S, S);
    for (let i = 0; i < im.data.length; i += 4) { const l = (im.data[i] * 0.3 + im.data[i + 1] * 0.55 + im.data[i + 2] * 0.15) / 255, v = Math.max(0, Math.min(255, (0.25 + l * 1.4) * 255)); dd.data[i] = dd.data[i + 1] = dd.data[i + 2] = v; }
    gd.putImageData(dd, 0, 8 * S); }
  const t = tex(c, { aniso: 8 }), tl = tex(cl, { aniso: 4 }), td = tex(cd, { srgb: false, aniso: 4 });
  ATLAS = { t, tl, td, canvases: { c, cl, cd } }; if (typeof window !== 'undefined' && window.__load) window.__load.atlasMs = Math.round(performance.now() - tA);
  return ATLAS;
}

// wall material: the atlas tiled by world metres, a different cell per building
function wallMaterial(U) {
  const A = atlas();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tAtlas = { value: A.t }; sh.uniforms.tLit = { value: A.tl }; sh.uniforms.tDepth = { value: A.td };
    sh.uniforms.night = U.night; sh.uniforms.wet = U.wet; sh.uniforms.relief = U.relief;
    sodiumPatch(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wuv; attribute vec4 cells; attribute vec2 gh;\nvarying vec2 vW; varying vec4 vCells; varying vec2 vGh;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvW = wuv; vCells = cells; vGh = gh;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tAtlas, tLit, tDepth; uniform float night, wet, relief; varying vec2 vW; varying vec4 vCells; varying vec2 vGh;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return vn(p) * .5 + vn(p * 2.03) * .25 + vn(p * 4.1) * .125 + vn(p * 8.3) * .0625; }
      // where a point in wall metres falls in the atlas: shop row at street level, a floor bay above, landmark bays two floors high
      vec2 atlasUV(vec2 w, out vec2 tileId, out float shopOut) {
        w.y = max(w.y, 0.03); // a ray that dips below the street stays on the bottom row instead of wrapping to the top of the tile
        bool shop = w.y < vGh.x; shopOut = shop ? 1. : 0.;
        vec2 cell = shop ? vCells.zw : vCells.xy;
        vec2 period = shop ? vec2(4.2, vGh.x) : (vCells.y > 7.5 ? vec2(6.4, 6.4) : vec2(3.2, 3.2));
        vec2 q = shop ? w / period : vec2(w.x / period.x, (w.y - vGh.x) / period.y);
        tileId = floor(q); vec2 f = fract(q);
        vec2 auv = (cell + 0.012 + vec2(f.x, 1.0 - f.y) * 0.976) / vec2(8.0, 10.0); auv.y = 1.0 - auv.y;
        return auv;
      }
      float depthAt(vec2 w, vec2 gx, vec2 gy) { vec2 t; float s; return 1.0 - textureGrad(tDepth, atlasUV(w, t, s), gx, gy).r; }`)
      .replace('#include <map_fragment>', `
        // relief: march the view ray into the facade's depth map, so windows, reveals and shop openings sit back in the wall
        float bid = mod(floor(vGh.y + 0.5), 251.0); // building id, rounded: an interpolated varying wobbles and would flicker the hashes
        vec3 Nv = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition);
        vec2 dw1 = dFdx(vW), dw2 = dFdy(vW);
        vec3 dp2p = cross(dp2, Nv), dp1p = cross(Nv, dp1);
        vec3 Tv = dp2p * dw1.x + dp1p * dw2.x, Bv = dp2p * dw1.y + dp1p * dw2.y;
        float im = inversesqrt(max(dot(Tv, Tv), dot(Bv, Bv))); Tv *= im; Bv *= im;
        vec3 Vv = normalize(vViewPosition);
        vec3 vt = vec3(dot(Vv, Tv), dot(Vv, Bv), dot(Vv, Nv));
        bool shop0 = vW.y < vGh.x;
        vec2 per0 = shop0 ? vec2(4.2, vGh.x) : (vCells.y > 7.5 ? vec2(6.4, 6.4) : vec2(3.2, 3.2));
        vec2 gsc = vec2(1.0 / 8.0, 1.0 / 10.0) * 0.976 / per0;
        vec2 gx = dw1 * gsc, gy = dw2 * gsc;
        float DEP = (shop0 ? 0.7 : 0.3) * relief;
        vec2 wp = vW; float dd = 0.0;
        if (DEP > 0.0 && vt.z > 0.05) {
          float nS = mix(28.0, 8.0, vt.z);                       // more steps when the wall is seen at a grazing angle
          vec2 stepW = -vt.xy / max(vt.z, 0.18) * DEP / nS; float sd = 1.0 / nS;
          float hd = depthAt(wp, gx, gy);
          for (int i = 0; i < 28; i++) { if (dd >= hd || float(i) >= nS) break; wp += stepW; dd += sd; hd = depthAt(wp, gx, gy); }
          for (int i = 0; i < 5; i++) { stepW *= 0.5; sd *= 0.5; if (dd >= hd) { wp -= stepW; dd -= sd; } else { wp += stepW; dd += sd; } hd = depthAt(wp, gx, gy); } // refine the hit
        }
        vec2 tileId; float isShop;
        vec2 auv = atlasUV(wp, tileId, isShop);
        vec4 tc = textureGrad(tAtlas, auv, gx, gy);
        float dep = depthAt(wp, gx, gy);
        // relief normal from the depth map, in view space
        float e = 0.025;
        float dX = depthAt(wp + vec2(e, 0.), gx, gy) - depthAt(wp - vec2(e, 0.), gx, gy);
        float dY = depthAt(wp + vec2(0., e), gx, gy) - depthAt(wp - vec2(0., e), gx, gy);
        // plaster roughness: a fine render texture in world metres
        float fine = clamp(1.0 - length(dw1 + dw2) * 12.0, 0.0, 1.0); // fade fine detail out where it would shimmer
        float pn = mix(0.5, fb(wp * 9.0 + bid), fine);
        float pX = vn(wp * 9.0 + vec2(.05, 0.)) - vn(wp * 9.0 - vec2(.05, 0.)), pY = vn(wp * 9.0 + vec2(0., .05)) - vn(wp * 9.0 - vec2(0., .05));
        vec3 tn = normalize(vec3(clamp(dX / (2.0 * e) * DEP, -3., 3.) + pX * 0.25 * fine, clamp(dY / (2.0 * e) * DEP, -3., 3.) + pY * 0.25 * fine, 1.0));
        vec3 reliefN = normalize(Tv * tn.x + Bv * tn.y + Nv * tn.z);
        // weathering in world space, so it never repeats with the tiles
        float age = 0.35 + 0.65 * h21(vec2(bid, 3.7));
        float blot = fb(vW * vec2(0.45, 0.3) + bid * 1.7);
        float streak = smoothstep(0.55, 0.95, vn(vec2(vW.x * 4.5, vW.y * 0.18 + bid))) * smoothstep(0.0, 4.0, vW.y);
        float footH = 0.45 + 0.35 * vn(vec2(vW.x * 0.8, bid));
        float damp = (1.0 - smoothstep(footH - 0.15, footH + 0.1, vW.y)) * (0.5 + 0.5 * age);
        vec3 grime = mix(vec3(1.0), vec3(0.62, 0.6, 0.55), clamp(blot * 0.55 * age + streak * 0.45 * age, 0.0, 0.8));
        diffuseColor.rgb *= tc.rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.45, 0.36), damp * (1.0 - isShop * 0.5));
        diffuseColor.rgb *= grime;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * 1.08, clamp((vW.y - 6.0) / 30.0, 0.0, 0.25)); // sun bleaching higher up
        diffuseColor.rgb *= 0.92 + 0.16 * pn;
        // the inside of a reveal or a shop is darker: light only gets in from the front
        float occ = mix(1.0, 0.55, smoothstep(0.08, 0.7, dep));
        diffuseColor.rgb *= occ;
        float glass = (1.0 - isShop) * smoothstep(0.55, 0.7, dep);
        vec3 lit = textureGrad(tLit, auv, gx, gy).rgb;
        float on = step(isShop > 0.5 ? 0.25 : 0.55, h21(mod(tileId, 61.0) + bid * 0.37));
        float side = smoothstep(2.0, 8.0, abs(dX) / (2.0 * e)) * step(0.15, dep); // the inside face of a reveal or shop opening
        diffuseColor.rgb *= 1.0 - 0.45 * side;
        vec3 tcm = mix(vec3(dot(tc.rgb, vec3(0.3, 0.59, 0.11))), tc.rgb, isShop > 0.5 ? 0.4 : 1.0) * (isShop > 0.5 ? vec3(1.0, 0.82, 0.62) : vec3(1.0)); // shop goods read as warm light, not a wall of coloured pixels
        vec3 glow = (1.0 - side) * lit * on * max(night, isShop > 0.5 ? 0.55 : 0.0) * mix(vec3(1.0), tcm * 1.6 + 0.08, isShop > 0.5 ? 0.85 : 0.6) * (isShop > 0.5 ? 0.34 : 0.9); // open shops glow warm or tube-white against the blue street
      `)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = reliefN;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, glass * 0.85); roughnessFactor = mix(roughnessFactor, 0.4, wet * 0.6 * (1.0 - glass));');
  };
  m.customProgramCacheKey = () => 'citywall';
  return m;
}

function groundTexture() {
  const [c, g] = canvas(256, 256), r = rng(41);
  g.fillStyle = '#7a6e5e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { const v = 90 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 20},${0.15 + r() * 0.3})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 6, 1 + r() * 6); }
  for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(40,35,28,${0.04 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 8 + r() * 30, 5 + r() * 20, r() * 3, 0, 7); g.fill(); }
  const t = tex(c, { repeat: true }); return t;
}

// landmarks: the real buildings there get their architecture instead of a district wash
const LANDMARKS = [
  { name: 'Victoria Terminus', lat: 18.9400, lon: 72.8354, r: 170, kind: 'vt' },
  { name: 'Municipal Corporation', lat: 18.9405, lon: 72.8336, r: 70, kind: 'gothic' },
  { name: 'Crawford Market', lat: 18.9473, lon: 72.8343, r: 90, kind: 'gothic' },
  { name: 'Bombay University', lat: 18.9298, lon: 72.8296, r: 110, kind: 'gothic' },
  { name: 'High Court', lat: 18.9312, lon: 72.8298, r: 90, kind: 'gothic' },
  { name: 'Prince of Wales Museum', lat: 18.9269, lon: 72.8326, r: 80, kind: 'gothic' },
  { name: 'Taj Mahal Hotel', lat: 18.9217, lon: 72.8331, r: 70, kind: 'gothic' },
  { name: 'Elphinstone College', lat: 18.9275, lon: 72.8318, r: 60, kind: 'gothic' },
  { name: 'Oval Maidan Deco row', lat: 18.9305, lon: 72.8270, r: 200, kind: 'deco' },
];
function landmarkStyle(lat, lon, area) {
  if (lat > 18.934 && lat < 18.952 && lon < 72.8245) return 'deco';   // Marine Drive's sea face
  for (const L of LANDMARKS) if (Math.hypot((lat - L.lat) * 110574, (lon - L.lon) * 105280) < L.r && area > (L.kind === 'deco' ? 150 : 300)) return L.kind;
  return null;
}
export const PLACES = [{ name: 'Flora Fountain', lat: 18.9322, lon: 72.8317, r: 70 }, ...LANDMARKS.filter((l) => l.kind !== 'deco')];

// --- data -------------------------------------------------------------------
export class City {
  constructor(scene) {
    this.scene = scene; this.index = null; this.regions = new Map(); this.cells = new Map(); this.queue = [];
    this.U = { night: { value: 0 }, wet: { value: 0 }, relief: { value: 1 } };
    const m = sharedMaterials();
    this.m = { road: m.road, metal: m.metal, lamp: m.lamp, wall: wallMaterial(this.U), roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }) };
    this.m.trim.onBeforeCompile = sodiumPatch; this.m.trim.customProgramCacheKey = () => 'citytrim';
    this.m.kit = kitMaterial(this.U); this.m.kitDepth = kitDepthMaterial(); this.kitQueue = []; this.kitWorker = new KitWorker();
    const gt = groundTexture(); gt.repeat.set(400, 400);
    const gm = new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }); gm.onBeforeCompile = sodiumPatch; gm.customProgramCacheKey = () => 'cityground';
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), gm);
    this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = -0.03; this.ground.receiveShadow = true; scene.add(this.ground);
    this.nodes = new Map(); // road graph: rounded end point -> roads that start or end there
    this.ready = this.load();
  }
  async load() {
    this.index = await (await fetch(BASE + 'index.json')).json();
    this.have = new Set(this.index.regions.map((r) => r[0] + ',' + r[1]));
    const [lat0, lon0] = this.index.origin; this.lat0 = lat0; this.lon0 = lon0; this.MX = 111320 * Math.cos(lat0 * Math.PI / 180); this.MZ = 110574;
    this.flora();
  }
  toXZ(lat, lon) { return [(lon - this.lon0) * this.MX, -(lat - this.lat0) * this.MZ]; }
  // Flora Fountain: the 1864 fountain in the middle of the junction, stone basin, carved pedestal, Flora on top
  flora() {
    const [x, z] = this.toXZ(18.9322, 72.8317), g = new GeoBuilder(), stone = hex('#d4c6a4'), dark = hex('#a89a7a'), green = hex('#5e7d6a');
    g.cyl(x, 0, z, 0.35, 6.2, 6.2, shade(stone, 0.85), 16);             // kerb of the island
    g.cyl(x, 0.35, z, 0.9, 4.6, 4.6, stone, 16); g.cyl(x, 0.85, z, 0.95, 4.2, 4.2, hex('#3f5a5e'), 16); // basin and its water
    g.cyl(x, 0.9, z, 2.4, 1.8, 1.5, stone, 8); g.cyl(x, 2.4, z, 2.7, 2.2, 2.2, dark, 8);         // pedestal and cornice
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.cyl(x + Math.cos(a) * 1.6, 2.7, z + Math.sin(a) * 1.6, 4.0, 0.35, 0.3, stone, 8); } // corner figures
    g.cyl(x, 2.7, z, 6.2, 0.9, 0.7, stone, 10); g.cyl(x, 6.2, z, 6.6, 1.1, 1.1, dark, 10);       // column
    g.cyl(x, 6.6, z, 8.6, 0.45, 0.3, shade(stone, 1.05), 10); g.cyl(x, 8.6, z, 8.95, 0.22, 0.15, shade(stone, 1.05), 8); // Flora
    const disc = (y, r, col, n = 24) => { for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; g.tri([x, y, z], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], col); } };
    disc(0.35, 6.2, green); disc(0.9, 4.6, stone); disc(0.93, 4.2, hex('#3f5a5e')); disc(2.4, 1.5, stone); disc(2.7, 2.2, dark); disc(6.6, 1.1, dark); // grass, basin rim, water, caps
    const m = new THREE.Mesh(g.build(), this.m.metal.clone()); m.material.metalness = 0; m.material.roughness = 0.85; m.castShadow = true; m.receiveShadow = true;
    this.scene.add(m); this.floraXZ = [x, z]; if (typeof window !== "undefined" && window.__dbgCity) console.log("flora", x, z, g.p.length);
  }
  toLatLon(x, z) { return [this.lat0 - z / this.MZ, this.lon0 + x / this.MX]; }
  region(i, j) {
    const key = i + ',' + j; if (this.regions.has(key)) return this.regions.get(key);
    const rec = { data: null, p: null }; this.regions.set(key, rec);
    if (!this.have || !this.have.has(key)) { rec.data = { b: [], r: [], n: [] }; this.bucket(rec, i, j); return rec; }
    rec.p = fetch(BASE + `r_${i}_${j}.json`).then((r) => r.json()).then((d) => { rec.data = d; this.bucket(rec, i, j); }).catch(() => { rec.data = { b: [], r: [], n: [] }; this.bucket(rec, i, j); });
    return rec;
  }
  // decode a region into absolute metres and sort it into cells
  bucket(rec, i, j) {
    const R = this.index ? this.index.region : 1000, ox = i * R, oz = j * R, d = rec.data;
    const dec = (a) => { const out = []; for (let k = 0; k < a.length; k += 2) out.push([ox + a[k] / 10, oz + a[k + 1] / 10]); return out; };
    rec.roads = d.r.map(([cls, ni, w, pts]) => ({ cls, name: d.n[ni] || '', w, pts: dec(pts) }));
    rec.bld = d.b.map(([h, f, cls, pts], k) => ({ h: h / 10, f, cls, pts: dec(pts), id: hash(i, j, k) }));
    rec.cells = new Map();
    const put = (cx, cz, kind, o) => { const key = cx + ',' + cz; if (!rec.cells.has(key)) rec.cells.set(key, { b: [], r: [] }); rec.cells.get(key)[kind].push(o); };
    for (const b of rec.bld) { let x = 0, z = 0; for (const p of b.pts) { x += p[0]; z += p[1]; } b.cx = x / b.pts.length; b.cz = z / b.pts.length; put(Math.floor(b.cx / CELL), Math.floor(b.cz / CELL), 'b', b); }
    for (const rd of rec.roads) { // a road goes into every cell its points touch
      const seen = new Set(); for (const p of rd.pts) { const k = Math.floor(p[0] / CELL) + ',' + Math.floor(p[1] / CELL); if (!seen.has(k)) { seen.add(k); const [a, b] = k.split(',').map(Number); put(a, b, 'r', rd); } }
    }
  }
  // all roads and buildings of a cell, wherever their region file is
  cellData(cx, cz) {
    const R = this.index.region, i = Math.floor(cx * CELL / R), j = Math.floor(cz * CELL / R), out = { b: [], r: [] }, seenR = new Set();
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const rec = this.region(i + di, j + dj); if (!rec.data) return null;
      const c = rec.cells.get(cx + ',' + cz); if (!c) continue;
      out.b.push(...c.b); for (const rd of c.r) if (!seenR.has(rd)) { seenR.add(rd); out.r.push(rd); }
    }
    return out;
  }
  update(pos, budgetMs = 6) {
    if (!this.index) return;
    this.ground.position.x = Math.round(pos.x / 50) * 50; this.ground.position.z = Math.round(pos.z / 50) * 50;
    const pcx = Math.floor(pos.x / CELL), pcz = Math.floor(pos.z / CELL), n = Math.ceil(LOAD_R / CELL);
    for (let a = pcx - n; a <= pcx + n; a++) for (let b = pcz - n; b <= pcz + n; b++) {
      const key = a + ',' + b; if (this.cells.has(key)) continue;
      const d = Math.hypot((a + 0.5) * CELL - pos.x, (b + 0.5) * CELL - pos.z); if (d > LOAD_R + CELL * 0.71) continue;
      const c = { key, a, b, group: new THREE.Group(), walls: [], roads: [], lamps: [], fronts: [], ready: false, it: null }; this.cells.set(key, c); this.queue.push(c);
    }
    for (const [key, c] of this.cells) if (Math.hypot((c.a + 0.5) * CELL - pos.x, (c.b + 0.5) * CELL - pos.z) > DROP_R) {
      this.scene.remove(c.group); c.group.traverse((o) => o.geometry && o.geometry.dispose()); this.cells.delete(key); this.queue = this.queue.filter((q) => q !== c);
    }
    this.queue.sort((p, q) => Math.hypot((p.a + 0.5) * CELL - pos.x, (p.b + 0.5) * CELL - pos.z) - Math.hypot((q.a + 0.5) * CELL - pos.x, (q.b + 0.5) * CELL - pos.z));
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < budgetMs) {
      const c = this.queue[0];
      if (!c.it) { const d = this.cellData(c.a, c.b); if (!d) break; c.data = d; c.it = this.build(c); }
      if (c.it.next().done) { c.ready = true; this.scene.add(c.group); this.queue.shift(); }
    }
    // hand-built fronts for the buildings near the car; the painted fronts stand in further away
    for (const c of this.cells.values()) {
      if (!c.ready) continue;
      const d = Math.hypot((c.a + 0.5) * CELL - pos.x, (c.b + 0.5) * CELL - pos.z);
      if (d < DETAIL_R && !c.kit && !c.kitPending && c.fronts.length) { c.kitPending = true; this.requestKit(c); }
      else if (d > DETAIL_R + 90 && c.kit) { c.group.remove(c.kit); if (c.kit.geometry) c.kit.geometry.dispose(); c.kit = null; if (c.models) { c.group.remove(c.models); c.models = null; } if (c.frontMesh) c.frontMesh.visible = true; if (c.frontTrim) c.frontTrim.visible = true; }
    }
  }
  requestKit(c) {
    // chawl fronts are built from the Blender-modelled chawl (assets/models/chawl.glb), repeated along the wall and up the floors;
    // every other front comes from the hand-built kit in the worker
    const isModel = (f) => this.models && this.models.chawl && f.family === 'chawl' && !f.side;
    const mf = c.fronts.filter(isModel), kf = c.fronts.filter((f) => !isModel(f));
    const hide = () => { if (c.frontMesh) c.frontMesh.visible = false; if (c.frontTrim) c.frontTrim.visible = false; };
    if (mf.length && !c.models) { c.models = this.buildModels(mf); c.group.add(c.models); hide(); }
    if (!kf.length) { c.kitPending = false; c.kit = c.kit || new THREE.Group(); return; }
    this.kitWorker.build(kf).then((a) => {
      c.kitPending = false;
      if (!this.cells.has(c.key) || c.kit || !a || !a.P.length) { if (!c.kit && c.models) c.kit = new THREE.Group(); return; }
      const mesh = new THREE.Mesh(geometryFrom(a), this.m.kit); mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = this.m.kitDepth;
      c.kit = mesh; c.group.add(mesh); hide();
    });
  }
  // the Blender chawl: one gallery bay per bay and floor, the tiled eave along the top; walls tinted per building, doors and shutters painted per building
  setModels(models) { this.models = models; }
  buildModels(fronts) {
    const { bay, eave, W: MW, H: MH } = this.models.chawl, mats = [], m4 = new THREE.Matrix4(), S = new THREE.Matrix4(), col = new THREE.Color();
    const place = [], tint = [];
    for (const f of fronts) {
      const ex = f.q[0] - f.p[0], ez = f.q[1] - f.p[1], L = Math.hypot(ex, ez), tx = ex / L, tz = ez / L;
      const nB = Math.max(1, Math.round(L / MW)), sx = L / (nB * MW), fh = f.fh || 3.2, sy = fh / MH, nF = Math.max(1, Math.floor((f.H - f.y0 - 0.6) / fh));
      // local x along the wall, y up, local -z out to the street (Blender's +y, after glTF's y-up turn)
      const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-f.nx, 0, -f.nz));
      let flip = basis.determinant() < 0, ox = f.p[0], oz = f.p[1];
      if (flip) { basis.makeBasis(new THREE.Vector3(-tx, 0, -tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-f.nx, 0, -f.nz)); ox = f.q[0]; oz = f.q[1]; }
      const dir = flip ? -1 : 1, wc = new THREE.Color(f.wash[0], f.wash[1], f.wash[2]), hsl = {}; wc.getHSL(hsl); wc.setHSL(hsl.h, Math.min(0.62, hsl.s * 1.4 + 0.08), Math.min(0.9, hsl.l + 0.06));
      const doorC = new THREE.Color(SHUTTERS_HEX[(f.id >>> 3) % SHUTTERS_HEX.length]);
      for (let b = 0; b < nB; b++) {
        const along = b * MW * sx;
        for (let k = 0; k <= nF; k++) {
          const y = f.y0 + k * fh, x = ox + tx * along * dir, z = oz + tz * along * dir;
          m4.copy(basis).setPosition(x, y, z); S.makeScale(sx, k < nF ? sy : 1, 1); m4.multiply(S);
          place.push([k < nF ? 'bay' : 'eave', m4.clone()]); tint.push([wc.clone(), doorC]);
        }
      }
    }
    const g = new THREE.Group();
    for (const [name, src] of [['bay', bay], ['eave', eave]]) {
      const idx = place.map((p, i) => p[0] === name ? i : -1).filter((i) => i >= 0); if (!idx.length) continue;
      for (const part of src) {
        const im = new THREE.InstancedMesh(part.geometry, part.material, idx.length); im.castShadow = true; im.receiveShadow = true;
        idx.forEach((i, j) => { im.setMatrixAt(j, place[i][1]); im.setColorAt(j, part.tint === 'wall' ? tint[i][0] : part.tint === 'door' ? tint[i][1] : col.set(1, 1, 1)); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); g.add(im);
      }
    }
    return g;
  }
  // for the load timings: are the streets round the car built, and their hand-built fronts?
  loadState(pos) {
    let near = true, kit = true, n = 0;
    for (let a = Math.floor((pos.x - 250) / CELL); a <= Math.floor((pos.x + 250) / CELL); a++) for (let b = Math.floor((pos.z - 250) / CELL); b <= Math.floor((pos.z + 250) / CELL); b++) {
      const c = this.cells.get(a + ',' + b); if (!c) { near = false; kit = false; continue; }
      if (!c.ready) near = false; else n++;
      const d = Math.hypot((c.a + 0.5) * CELL - pos.x, (c.b + 0.5) * CELL - pos.z); if (d < DETAIL_R && c.fronts.length && !c.kit) kit = false;
    }
    return { near, kit: near && kit, cells: n };
  }
  *build(c) {
    const { b: blds, r: roads } = c.data, m = this.m;
    // roads: ribbons at their real width, bigger roads drawn over smaller ones
    const RANK = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, residential: 1 };
    const rg = new GeoBuilder(), lamps = new GeoBuilder(), heads = new GeoBuilder(), wires = new GeoBuilder();
    for (const rd of roads) {
      const y = 0.015 + (RANK[rd.cls] || 0) * 0.004, hw = rd.w / 2; let v = 0;
      c.roads.push(rd); this.indexRoad(rd);
      for (let k = 0; k + 1 < rd.pts.length; k++) {
        const [x0, z0] = rd.pts[k], [x1, z1] = rd.pts[k + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1e-6;
        const nx = -dz / L * hw, nz = dx / L * hw, v1 = v + L / ROAD.tileLen, ext = Math.min(hw, 2) / L; // overlap a little at bends
        const ax = x0 - dx * ext, az = z0 - dz * ext, bx = x1 + dx * ext, bz = z1 + dz * ext;
        rg.quad([ax - nx, y, az - nz], [ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [1, v, 0, v1]);
        // street lamps along the bigger roads, on alternate sides
        if ((RANK[rd.cls] || 0) >= 1 && !this.course) for (let s = (hash(c.a, c.b, k) % 30); s < L; s += (RANK[rd.cls] >= 2 ? 34 : 42)) {
          const t = s / L, side = (Math.floor((v * ROAD.tileLen + s) / 34) % 2) ? 1 : -1, px = x0 + dx * t + nx / hw * (hw + 0.8) * side, pz = z0 + dz * t + nz / hw * (hw + 0.8) * side;
          if (Math.floor(px / CELL) !== c.a || Math.floor(pz / CELL) !== c.b) continue;
          lamps.cyl(px, 0, pz, 7.6, 0.1, 0.065, hex('#4d4a44'), 6);
          const ax2 = px - nx / hw * 1.4 * side, az2 = pz - nz / hw * 1.4 * side;
          lamps.rod([px, 7.5, pz], [ax2, 7.7, az2], 0.045, hex('#4d4a44'), 4);
          heads.box(ax2 - 0.22, 7.5, az2 - 0.22, ax2 + 0.22, 7.62, az2 + 0.22, [1, 1, 1]); c.lamps.push([ax2, 7.3, az2]);
          c.walls.push({ pole: true, x: px, z: pz, r: 0.2 });
        }
        // overhead wires slung across the street, sagging, in bundles of two or three
        if (rd.cls !== 'service' && L > 6) for (let s = 6 + (hash(c.a, c.b, k, 7) % 20); s < L; s += 26 + (hash(k, s | 0) % 14)) {
          const t = s / L, cx0 = x0 + dx * t, cz0 = z0 + dz * t; if (Math.floor(cx0 / CELL) !== c.a || Math.floor(cz0 / CELL) !== c.b) continue;
          const ux = nx / hw, uz = nz / hw, span = hw + 1.6, nW = 1 + (hash(k, s | 0, 3) % 3), skew = ((hash(k, s | 0, 5) % 100) / 100 - 0.5) * 3;
          for (let wI = 0; wI < nW; wI++) {
            const h0 = 6.4 + wI * 0.35 + (hash(k, s | 0, wI) % 10) / 10, sag = 0.35 + wI * 0.1, off = wI * 0.5;
            let prev = null;
            for (let j = 0; j <= 6; j++) {
              const f = j / 6, a2 = -span + 2 * span * f, along = off + skew * (f - 0.5);
              const pt = [cx0 + ux * a2 + dx / L * along, h0 - sag * 4 * f * (1 - f), cz0 + uz * a2 + dz / L * along];
              if (prev) wires.rod(prev, pt, 0.028, hex('#141312'), 3);
              prev = pt;
            }
          }
        }
        v = v1;
      }
    }
    if (!rg.empty) { const mr = new THREE.Mesh(rg.build(), m.road); mr.receiveShadow = true; c.group.add(mr); }
    if (!lamps.empty) { const ml = new THREE.Mesh(lamps.build(), m.metal); ml.castShadow = true; c.group.add(ml); }
    if (!heads.empty) c.group.add(new THREE.Mesh(heads.build(), m.lamp));
    if (!wires.empty) { const mwz = new THREE.Mesh(wires.build(), m.metal); mwz.castShadow = true; c.group.add(mwz); }
    yield;
    // infill: where the map has no building beside a road, line it with procedural ones so streets
    // read as the continuous walls of shops and chawls they were (OSM coverage of Bombay is patchy)
    const RANKB = { primary: 1, secondary: 1, tertiary: 1, residential: 1, unclassified: 1, living_street: 1, trunk: 1, unknown: 1 };
    const bbox = blds.map((b) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of b.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0, z0, x1, z1]; });
    const occupied = (x, z) => { for (let i = 0; i < blds.length; i++) { const bb = bbox[i]; if (x < bb[0] - 1 || x > bb[2] + 1 || z < bb[1] - 1 || z > bb[3] + 1) continue; if (inPoly(x, z, blds[i].pts)) return true; } return false; };
    const onRoad = (x, z) => { for (const rd of roads) for (let k = 0; k + 1 < rd.pts.length; k++) if (segDist(x, z, rd.pts[k], rd.pts[k + 1]) < rd.w / 2 + 0.4) return true; return false; };
    const infill = [];
    for (const rd of roads) {
      if (!RANKB[rd.cls]) continue;
      const rr = rng(hash(Math.round(rd.pts[0][0] * 10), Math.round(rd.pts[0][1] * 10)));
      for (let k = 0; k + 1 < rd.pts.length; k++) {
        const [x0, z0] = rd.pts[k], [x1, z1] = rd.pts[k + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 9) continue;
        const tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
        for (const side of [-1, 1]) for (let s = 2; s + 5 < L - 2; ) {
          const w = 5 + rr() * 8, dep = 9 + rr() * 7, off = rd.w / 2 + 1.6 + rr() * 1.2;
          if (s + w > L - 2) break;
          const a = [x0 + tx * s + nx * off * side, z0 + tz * s + nz * off * side], b = [a[0] + tx * w, a[1] + tz * w];
          const c2 = [b[0] + nx * dep * side, b[1] + nz * dep * side], d2 = [a[0] + nx * dep * side, a[1] + nz * dep * side];
          const mx = (a[0] + c2[0]) / 2, mz = (a[1] + c2[1]) / 2;
          s += w + (rr() < 0.12 ? 2 + rr() * 3 : 0); // the odd galli between buildings
          if (Math.floor(mx / CELL) !== c.a || Math.floor(mz / CELL) !== c.b) continue;
          const ins = (p, t) => [p[0] + nx * side * t, p[1] + nz * side * t];
          const probe = [[mx, mz], ins(a, 0.4), ins(b, 0.4), c2, d2, [(c2[0] + d2[0]) / 2, (c2[1] + d2[1]) / 2], ins([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0.4)];
          if (this.floraXZ && Math.hypot(mx - this.floraXZ[0], mz - this.floraXZ[1]) < 22) continue;
          if (probe.some(([px, pz]) => occupied(px, pz) || onRoad(px, pz)) || infill.some((q) => inPoly(mx, mz, q.pts))) continue;
          const pts = [a, b, c2, d2]; if (polySigned(pts) < 0) pts.reverse();
          const nb = { pts, cx: mx, cz: mz, h: 0, f: 0, cls: 'infill', id: hash(Math.round(mx * 10), Math.round(mz * 10)) };
          infill.push(nb);
        }
      }
    }
    yield;
    blds.push(...infill); if (typeof window !== "undefined" && window.__dbgCity) console.log("cell", c.key, "real", blds.length - infill.length, "infill", infill.length, "roads", roads.length, roads.map((r) => r.cls).join("/").slice(0, 80));
    // split whole-block footprints into plots 8 to 15 m wide along their street front, each with its own height,
    // colour and roof, with party walls between: Overture often draws a whole block as one building
    {
      const nearR = (x, z) => { let best = 1e9; for (const rd of roads) for (let k = 0; k + 1 < rd.pts.length; k++) { const d = segDist(x, z, rd.pts[k], rd.pts[k + 1]) - rd.w / 2; if (d < best) best = d; } return best; };
      const clip = (poly, ax, az, ox, oz, t, keepAbove) => { // keep the part of poly where (pt - o).a >= t (or <= t)
        const out = [], f = (p) => ((p[0] - ox) * ax + (p[1] - oz) * az - t) * (keepAbove ? 1 : -1);
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
          if (fa >= 0) out.push(a);
          if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
        }
        return out;
      };
      const split = [];
      for (const b of blds) {
        const area = polyArea(b.pts), P = b.pts, L = P.length;
        if (b.cls === 'infill' || area < 160 || area > 6000 || L < 4) { split.push(b); continue; }
        const [lat, lon] = this.toLatLon(b.cx, b.cz), st = districtAt(lat, lon).style;
        if (st === 'parel' || landmarkStyle(lat, lon, area)) { split.push(b); continue; }
        // the frontage: the longest edge that faces a street
        let bk = -1, bl = 0;
        for (let k = 0; k < L; k++) { const p = P[k], q = P[(k + 1) % L], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > bl && nearR((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < 12) { bl = l; bk = k; } }
        if (bk < 0 || bl < 20) { split.push(b); continue; }
        const p = P[bk], q = P[(bk + 1) % L], ax = (q[0] - p[0]) / bl, az = (q[1] - p[1]) / bl;
        let t0 = 1e9, t1 = -1e9; for (const v of P) { const t = (v[0] - p[0]) * ax + (v[1] - p[1]) * az; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
        const r = rng(b.id ^ 0x5eed), cuts = [t0]; let t = t0;
        while (t1 - t > 18) { t += 8 + r() * 7; cuts.push(t); }
        cuts.push(t1);
        for (let i = 0; i + 1 < cuts.length; i++) {
          let poly = P;
          if (i > 0) poly = clip(poly, ax, az, p[0], p[1], cuts[i], true);
          if (i + 2 < cuts.length) poly = clip(poly, ax, az, p[0], p[1], cuts[i + 1], false);
          if (poly.length < 3 || polyArea(poly) < 20) continue;
          let cx = 0, cz = 0; for (const v of poly) { cx += v[0]; cz += v[1]; } cx /= poly.length; cz /= poly.length;
          const rh = r(), h = b.h > 2 ? Math.max(4, b.h + (rh < 0.3 ? -3.2 : rh > 0.75 ? 3.2 : 0)) : 0;
          split.push({ pts: poly, cx, cz, h, f: b.h > 2 ? 0 : b.f ? Math.max(1, b.f + (rh < 0.3 ? -1 : rh > 0.75 ? 1 : 0)) : 0, cls: b.cls, id: hash(b.id, 101 + i) });
        }
      }
      blds.length = 0; blds.push(...split);
    }
    // buildings: extruded footprints, the facade atlas wrapped round them
    const P = [], N = [], C = [], W = [], CE = [], GH = [], roof = new GeoBuilder(), trim = new GeoBuilder();
    const FP = [], FN = [], FC = [], FW = [], FCE = [], FGH = [], ftrim = new GeoBuilder();
    // a slab standing out of the wall along p..q (cornices, floor bands, chajjas): its underside, face and top, so it throws a real shadow
    const slab = (p, q, nx, nz, y0, y1, d, col, tb = trim) => {
      const ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez), ux = ex / el * d * 0.6, uz = ez / el * d * 0.6;
      const a = [p[0] - ux, p[1] - uz], b = [q[0] + ux, q[1] + uz], A = [a[0] + nx * d, a[1] + nz * d], B = [b[0] + nx * d, b[1] + nz * d];
      tb.quad([a[0], y0, a[1]], [A[0], y0, A[1]], [B[0], y0, B[1]], [b[0], y0, b[1]], undefined, shade(col, 0.82));
      tb.quad([A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0, B[1]], undefined, col);
      tb.quad([A[0], y1, A[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], undefined, shade(col, 1.05));
    };
    const AWN = ['#9c3b2e', '#2f6b4f', '#2c4f7c', '#b58a2a', '#7d7a73', '#8a4a6a', '#a8553a', '#5a6b3a'].map(hex);
    const near = (x, z) => { let best = 1e9; for (const rd of roads) for (let k = 0; k + 1 < rd.pts.length; k++) { const d = segDist(x, z, rd.pts[k], rd.pts[k + 1]) - rd.w / 2; if (d < best) best = d; } return best; };
    // is a point inside some other building? (a wall that touches a neighbour gets no hand-built side)
    const bb = blds.map((o) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of o.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; });
    const insideOther = (x, z, self) => { for (let i = 0; i < blds.length; i++) { const o = blds[i], e = bb[i]; if (o === self || x < e[0] || x > e[2] || z < e[1] || z > e[3]) continue; let ins = false; const P = o.pts; for (let a = 0, b2 = P.length - 1; a < P.length; b2 = a++) { if ((P[a][1] > z) !== (P[b2][1] > z) && x < (P[b2][0] - P[a][0]) * (z - P[a][1]) / (P[b2][1] - P[a][1]) + P[a][0]) ins = !ins; } if (ins) return true; } return false; };
    let n = 0;
    for (const b of blds) {
      if (this.floraXZ && Math.hypot(b.cx - this.floraXZ[0], b.cz - this.floraXZ[1]) < 9) continue; // the fountain stands here
      const r = rng(b.id), [lat, lon] = this.toLatLon(b.cx, b.cz), dist = districtAt(lat, lon);
      const style = r() < dist.nextWeight ? dist.next : dist.style, si = Math.max(0, STYLE_KEYS.indexOf(style));
      const area = polyArea(b.pts);
      let floors = b.f || 0, H;
      if (b.h > 2) H = b.h;
      else {
        if (!floors) floors = area > 2500 ? 1 + (r() * 2 | 0) : area < 50 ? 1 + (r() * 2 | 0) : area < 200 ? 2 + (r() * 3 | 0) : 3 + (r() * 4 | 0);
        if (style === 'parel' && area > 800) floors = Math.min(floors, 2);
        if (r() < 0.3 && style !== 'parel') floors += 1; // a later RCC floor on top, so the skyline steps
        H = 4.2 + (floors - 1) * 3.2 + 0.8;
      }
      const dress = dressBuilding(style, area, b.id);
      const gh = Math.min(4.2, H - 0.5), pal = r() < 0.25 && style !== 'parel' ? WASH.kalbadevi : (WASH[style] || WASH.kalbadevi);
      // the district's own muted washes most of the time, a brighter painted one now and then; no two neighbours alike
      const wash0 = r() < 0.7 ? hex(dress.wash) : hex(r.pick(pal)), wc0 = new THREE.Color(...wash0), hs0 = {}; wc0.getHSL(hs0); wc0.setHSL(hs0.h, Math.min(0.62, hs0.s * 1.5 + 0.12), Math.min(0.88, hs0.l + 0.06)); // clear, cheerful washes (the illustrated look), not chalky mud
      const wash = [wc0.r, wc0.g, wc0.b], wallC = shade(wash, 0.9 + r() * 0.14);
      const up = 3 * Math.min(si, 9) + (r() * 3 | 0); let upCell = [Math.min(31, up) % 8, Math.floor(Math.min(31, up) / 8)];
      const lm = b.cls === 'infill' ? null : landmarkStyle(lat, lon, area); let special = false;
      if (lm === 'vt') { upCell = [r() < 0.5 ? 3 : (r() * 3 | 0), 8]; special = true; }
      else if (lm === 'gothic') { upCell = [r() * 3 | 0, 8]; special = true; }
      else if (lm === 'deco' || ((style === 'marine' || style === 'dadar') && r() < 0.35)) { upCell = [4 + (r() * 4 | 0), 8]; special = true; }
      if (special && lm && lm !== 'deco') { H = Math.max(H, 16 + r() * 6); }
      const wallUse = special ? [1, 1, 1] : wallC;
      let u = 0; const pts = b.pts, L = pts.length; let sa = 0; for (let k = 0; k < L; k++) { const a = pts[k], bq = pts[(k + 1) % L]; sa += a[0] * bq[1] - bq[0] * a[1]; }
      for (let k = 0; k < L; k++) {
        let p = pts[k], q = pts[(k + 1) % L]; const ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez); if (el < 0.05) continue;
        // which way is out: away from the centre
        let nx = -ez / el, nz = ex / el;
        if (sa > 0) { nx = -nx; nz = -nz; [p, q] = [q, p]; } // outward from the ring's winding, right for concave footprints too
        const front = el > 2.5 && near((p[0] + q[0]) / 2 + nx * 2, (p[1] + q[1]) / 2 + nz * 2) < 9;
        const shopI = hash(b.id, k) % 32, sc = [shopI % 8, 4 + Math.floor(shopI / 8)];
        const g0 = front && !special ? gh : 0;
        // two triangles: p0 p1 q1, p0 q1 q0 (normal out)
        // a front near a street gets a hand-built front when the car is near; its painted stand-in goes in a mesh of its own
        const mxw = (p[0] + q[0]) / 2, mzw = (p[1] + q[1]) / 2;
        const side = !front && !special && el >= 4 && H >= 6 && near(mxw + nx * 2, mzw + nz * 2) < 45 && !insideOther(mxw + nx * 1.2, mzw + nz * 1.2, b) && !insideOther(p[0] + (q[0] - p[0]) * 0.15 + nx * 1.2, p[1] + (q[1] - p[1]) * 0.15 + nz * 1.2, b) && !insideOther(p[0] + (q[0] - p[0]) * 0.85 + nx * 1.2, p[1] + (q[1] - p[1]) * 0.85 + nz * 1.2, b);
        const detail = side || front && !special && el >= 2.6 && H - g0 >= 2.8 && b.cls !== 'infill' || (front && b.cls === 'infill' && el >= 3 && H - g0 >= 2.8 && r() < 0.8);
        // an arcade over the pavement where the street has room for one: Fort and Colaba's stone and arcade fronts
        const roadGap = front ? near(mxw + nx * 0.1, mzw + nz * 0.1) : 0;
        const arcade = detail && !side && g0 > 0 && roadGap > 3.2 && dist.name !== 'Ballard Estate' && (dress.facade === 'arcade' || ((style === 'fort' || style === 'colaba') && (dress.facade === 'gothic' || dress.facade === 'stone') && r() < 0.6)) ? Math.min(3, roadGap - 0.8) : 0;
        const pieces = detail ? (g0 > 0 ? [[0, g0, false], [g0, H, true]] : [[0, H, true]]) : [[0, H, false]];
        for (const [ya, yb, up] of pieces) {
          const quad = [[p[0], ya, p[1], u, ya], [q[0], ya, q[1], u + el, ya], [q[0], yb, q[1], u + el, yb], [p[0], yb, p[1], u, yb]];
          const [aP, aN, aC, aW, aCE, aGH] = up ? [FP, FN, FC, FW, FCE, FGH] : [P, N, C, W, CE, GH];
          for (const i of [0, 1, 2, 0, 2, 3]) {
            const v = quad[i]; aP.push(v[0], v[1], v[2]); aN.push(nx, 0, nz); aC.push(...wallUse); aW.push(v[3], v[4]);
            aCE.push(upCell[0], upCell[1], sc[0], sc[1]); aGH.push(g0, b.id % 977);
          }
        }
        if (detail) c.fronts.push({ p, q, nx, nz, y0: g0, H, fh: dress.floorHeight, family: dress.facade, balcony: dress.balcony, roof: dress.roof, wash: wallC, id: hash(b.id, k), style, side, arcade });
        c.walls.push([p[0], p[1], q[0], q[1]]);
        if (arcade) c.walls.push([p[0] + nx * arcade, p[1] + nz * arcade, q[0] + nx * arcade, q[1] + nz * arcade]); // the arcade's columns stop the car
        u += el;
        // depth you can see: a cornice at the roof, string courses at each floor, a chajja over the shops and, on some, an awning
        if (el > 1.5 && b.cls !== 'infill' || el > 2.5) {
          const tb = detail ? ftrim : trim; // the stand-in's cornice and bands go with it when the hand-built front takes over
          slab(p, q, nx, nz, H - 0.38, H + 0.12, 0.32, shade(wallC, 0.9), tb);
          if (!special) for (let y = g0 + 3.2; y < H - 1.5; y += 3.2) slab(p, q, nx, nz, y - 0.1, y + 0.06, 0.14, shade(wallC, 0.95), tb);
          if (g0 > 0) {
            slab(p, q, nx, nz, g0 - 0.02, g0 + 0.12, 0.75, shade(wallC, 0.85));
            if (r() < 0.55 && el > 3) { // a cloth or tin awning under it, sloping out over the goods
              const ac = shade(AWN[r() * AWN.length | 0], 0.75 + r() * 0.35), ins = 0.25, ux = (q[0] - p[0]) / el, uz = (q[1] - p[1]) / el;
              const s0 = r() * Math.max(0, el - 6), s1 = Math.min(el, s0 + 3 + r() * 5);
              const a = [p[0] + ux * (s0 + ins), p[1] + uz * (s0 + ins)], bb = [p[0] + ux * (s1 - ins), p[1] + uz * (s1 - ins)], out = 1.3 + r() * 0.6, drop = 0.55 + r() * 0.3, y0 = g0 - 0.12;
              const A = [a[0] + nx * out, a[1] + nz * out], B = [bb[0] + nx * out, bb[1] + nz * out];
              trim.quad([a[0], y0, a[1]], [bb[0], y0, bb[1]], [B[0], y0 - drop, B[1]], [A[0], y0 - drop, A[1]], undefined, ac);
              trim.quad([A[0], y0 - drop, A[1]], [B[0], y0 - drop, B[1]], [B[0], y0 - drop - 0.22, B[1]], [A[0], y0 - drop - 0.22, A[1]], undefined, shade(ac, 0.9));
            }
          }
        }
      }
      const pitched = dress.roof === 'tile' && !special && b.cls !== 'infill' && area < 500;
      if (pitched) { // a Mangalore-tile roof: two slopes meeting at a ridge along the front, eaves overhanging, gables walled up
        let lk = 0, lmax = 0; for (let k = 0; k < L; k++) { const a = pts[k], q = pts[(k + 1) % L], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > lmax) { lmax = l; lk = k; } }
        const ax = (pts[(lk + 1) % L][0] - pts[lk][0]) / lmax, az = (pts[(lk + 1) % L][1] - pts[lk][1]) / lmax, bx = -az, bz = ax, o = pts[lk];
        const U = (v) => (v[0] - o[0]) * ax + (v[1] - o[1]) * az, V = (v) => (v[0] - o[0]) * bx + (v[1] - o[1]) * bz;
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const v of pts) { u0 = Math.min(u0, U(v)); u1 = Math.max(u1, U(v)); v0 = Math.min(v0, V(v)); v1 = Math.max(v1, V(v)); }
        const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, uh = Math.max(0.5, (u1 - u0) / 2), vh = Math.max(0.5, (v1 - v0) / 2), ov = 0.55;
        const rise = Math.min(3.2, (vh + ov) * 0.55), hAt = (v) => H + rise * Math.max(0, 1 - Math.abs(v - vm) / (vh + ov));
        const tileC = mixC3(hex('#9C4A32'), hex('#6E3424'), r() * 0.8), underC = shade(tileC, 0.45);
        const big = pts.map((v) => { const u = um + (U(v) - um) * (uh + ov) / uh, w = vm + (V(v) - vm) * (vh + ov) / vh; return [o[0] + ax * u + bx * w, o[1] + az * u + bz * w]; });
        const clipV = (poly, keepAbove) => { const out = [], f = (p) => (V(p) - vm) * (keepAbove ? 1 : -1); for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length], fa = f(a), fc = f(c); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fc >= 0)) { const k = fa / (fa - fc); out.push([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]); } } return out; };
        const triUp = (A, B2, C2, col, up) => { const e1 = [B2[0] - A[0], B2[2] - A[2]], e2 = [C2[0] - A[0], C2[2] - A[2]], ny = e1[1] * e2[0] - e1[0] * e2[1]; if ((ny > 0) === up) roof.tri(A, B2, C2, col); else roof.tri(A, C2, B2, col); };
        for (const half of [clipV(big, true), clipV(big, false)]) {
          if (half.length < 3) continue;
          const sh = half.map((v) => new THREE.Vector2(v[0], v[1])), tr = THREE.ShapeUtils.triangulateShape(sh, []), tc = shade(tileC, 0.9 + r() * 0.15);
          for (const [i0, i1, i2] of tr) { const A = [half[i0][0], hAt(V(half[i0])), half[i0][1]], B2 = [half[i1][0], hAt(V(half[i1])), half[i1][1]], C2 = [half[i2][0], hAt(V(half[i2])), half[i2][1]];
            triUp(A, B2, C2, tc, true); triUp([A[0], A[1] - 0.08, A[2]], [B2[0], B2[1] - 0.08, B2[2]], [C2[0], C2[1] - 0.08, C2[2]], underC, false); }
        }
        const re = [um - uh - ov, um + uh + ov].map((u) => [o[0] + ax * u + bx * vm, H + rise + 0.05, o[1] + az * u + bz * vm]);
        roof.rod(re[0], re[1], 0.12, shade(tileC, 0.7), 4); // the ridge cap
        for (let k = 0; k < L; k++) { // gables and the strip under the eaves, walled up to the roof
          let p = pts[k], q = pts[(k + 1) % L]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2) continue; if (sa > 0) [p, q] = [q, p];
          const vp = V(p), vq = V(q), hp = hAt(vp), hq = hAt(vq), gc = shade(wallC, 0.93);
          if ((vp - vm) * (vq - vm) < 0) { const k2 = (vm - vp) / (vq - vp), m = [p[0] + (q[0] - p[0]) * k2, p[1] + (q[1] - p[1]) * k2], hm = H + rise * (1 - 0 / (vh + ov));
            roof.quad([p[0], H, p[1]], [m[0], H, m[1]], [m[0], hm, m[1]], [p[0], hp, p[1]], [0, 0, 1, 1], gc); roof.quad([m[0], H, m[1]], [q[0], H, q[1]], [q[0], hq, q[1]], [m[0], hm, m[1]], [0, 0, 1, 1], gc); }
          else roof.quad([p[0], H, p[1]], [q[0], H, q[1]], [q[0], hq, q[1]], [p[0], hp, p[1]], [0, 0, 1, 1], gc);
        }
      } else {
      // a flat terrace: weathered cement with tar patches, or the white broken-tile "china mosaic" waterproofing
      const shape = pts.map((p) => new THREE.Vector2(p[0], p[1])), tris = THREE.ShapeUtils.triangulateShape(shape, []);
      const surf = r(), rc = surf < 0.3 && style !== 'parel' ? shade(hex('#E8E6E0'), 0.88 + r() * 0.1) : surf < 0.42 ? shade(hex('#2E2B28'), 1 + r() * 0.3) : shade(hex('#8A8781'), 0.8 + r() * 0.25);
      for (const [a0, a1, a2] of tris) roof.tri([pts[a0][0], H, pts[a0][1]], [pts[a2][0], H, pts[a2][1]], [pts[a1][0], H, pts[a1][1]], rc);
      // a parapet all round the terrace: outer face, inner face and coping, so the roofline has thickness
      const parH = 0.85 + r() * 0.3, parC = shade(wallC, 0.92), copC = shade(wallC, 1.05), pt = 0.2;
      for (let k = 0; k < L; k++) {
        let p = pts[k], q = pts[(k + 1) % L]; const ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez); if (el < 0.3) continue;
        let nx = -ez / el, nz = ex / el; if (sa > 0) { nx = -nx; nz = -nz; [p, q] = [q, p]; }
        const tx = (q[0] - p[0]) / el * pt, tz = (q[1] - p[1]) / el * pt;
        const P0 = [p[0] - tx, p[1] - tz], Q0 = [q[0] + tx, q[1] + tz], Pi = [p[0] - nx * pt, p[1] - nz * pt], Qi = [q[0] - nx * pt, q[1] - nz * pt];
        roof.quad([P0[0], H, P0[1]], [Q0[0], H, Q0[1]], [Q0[0], H + parH, Q0[1]], [P0[0], H + parH, P0[1]], [0, 0, el, parH], parC);
        roof.quad([Qi[0], H, Qi[1]], [Pi[0], H, Pi[1]], [Pi[0], H + parH, Pi[1]], [Qi[0], H + parH, Qi[1]], [0, 0, el, parH], shade(parC, 0.85));
        roof.quad([P0[0], H + parH, P0[1]], [Q0[0], H + parH, Q0[1]], [Qi[0], H + parH + 0.04, Qi[1]], [Pi[0], H + parH + 0.04, Pi[1]], [0, 0, 1, 1], copC);
      }
      // the stair tower (mumty) that comes up onto the terrace, and a concrete water tank on stilts; oriented with the longest wall
      if (area > 40) {
        let lk = 0, lmax = 0; for (let k = 0; k < L; k++) { const a = pts[k], q = pts[(k + 1) % L], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > lmax) { lmax = l; lk = k; } }
        const ax = (pts[(lk + 1) % L][0] - pts[lk][0]) / lmax, az = (pts[(lk + 1) % L][1] - pts[lk][1]) / lmax;
        const inPoly = (x, z) => { let ins = false; for (let a = 0, b2 = L - 1; a < L; b2 = a++) { if ((pts[a][1] > z) !== (pts[b2][1] > z) && x < (pts[b2][0] - pts[a][0]) * (z - pts[a][1]) / (pts[b2][1] - pts[a][1]) + pts[a][0]) ins = !ins; } return ins; };
        const obox = (cx, cz, w, d, y0, y1, col) => { // a box turned to the building's own axes
          const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [cx + ax * u - az * v, cz + az * u + ax * v]);
          for (let i = 0; i < 4; i++) { const a = c[i], e = c[(i + 1) % 4]; roof.quad([e[0], y0, e[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [e[0], y1, e[1]], [0, 0, 1, 1], shade(col, i % 2 ? 0.9 : 1)); }
          roof.quad([c[0][0], y1, c[0][1]], [c[3][0], y1, c[3][1]], [c[2][0], y1, c[2][1]], [c[1][0], y1, c[1][1]], [0, 0, 1, 1], shade(col, 1.08));
          return c;
        };
        const spot = (f) => { for (let t = 0; t < 6; t++) { const v = pts[(r() * L) | 0], x = b.cx + (v[0] - b.cx) * f, z = b.cz + (v[1] - b.cz) * f; let ok = inPoly(x, z); for (const [dx, dz] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]]) ok = ok && inPoly(x + dx, z + dz); if (ok) return [x, z]; } return null; };
        const st = floors >= 3 && area > 70 && !special ? spot(0.5) : null;
        if (st) { // stair tower with its door and a slab roof that overhangs
          const sw = 2.6 + r() * 0.6, sd = 2.8 + r() * 0.5, sh = 2.7;
          obox(st[0], st[1], sw, sd, H, H + sh, shade(wallC, 0.95));
          obox(st[0], st[1], sw + 0.5, sd + 0.5, H + sh, H + sh + 0.14, shade(hex('#8a8378'), 0.95));
          const dx = st[0] + az * (sd / 2 + 0.01), dz = st[1] - ax * (sd / 2 + 0.01), hw = 0.45;
          roof.quad([dx + ax * hw, H, dz + az * hw], [dx - ax * hw, H, dz - az * hw], [dx - ax * hw, H + 2.05, dz - az * hw], [dx + ax * hw, H + 2.05, dz + az * hw], [0, 0, 1, 1], r() < 0.5 ? hex('#3a2a1e') : shade(hex(SHUTTERS_HEX[(b.id >>> 2) % SHUTTERS_HEX.length]), 0.8));
        }
        const tk = floors >= 2 && area > 50 && r() < 0.75 ? spot(0.35) : null;
        if (tk && (!st || Math.hypot(tk[0] - st[0], tk[1] - st[1]) > 3.6)) { // a square concrete tank on four stilts
          const ts = 1.6 + r() * 0.9, leg = 0.7 + r() * 0.8, tc = shade(hex('#7d776c'), 0.85 + r() * 0.2), lc = shade(tc, 0.8);
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = tk[0] + ax * u * (ts / 2 - 0.15) - az * v * (ts / 2 - 0.15), lz = tk[1] + az * u * (ts / 2 - 0.15) + ax * v * (ts / 2 - 0.15); roof.box(lx - 0.09, H, lz - 0.09, lx + 0.09, H + leg, lz + 0.09, lc); }
          obox(tk[0], tk[1], ts, ts, H + leg, H + leg + ts * 0.75, tc);
        } else if (r() < 0.4) roof.cyl(b.cx + (r() - 0.5) * 3, H, b.cz + (r() - 0.5) * 3, H + 1.3, 0.6, 0.6, hex('#1c1c1c'), 10);
              // terrace clutter: a tin shed, a laundry line between two posts, a drying mat (the design stream's rooftop kit)
        const kitR = rooftopKit(8, 8, b.id, style);
        for (const it of kitR.items) {
          if (it.type === 'tinShed' && area > 60) { const sp = spot(0.3); if (sp && (!st || Math.hypot(sp[0] - st[0], sp[1] - st[1]) > 3.5)) { obox(sp[0], sp[1], it.w, it.d, H, H + it.h, shade(hex('#8A8F8C'), 0.8 + r() * 0.3)); obox(sp[0], sp[1], it.w + 0.3, it.d + 0.3, H + it.h, H + it.h + 0.05, shade(hex('#7d6a58'), 0.9 + r() * 0.2)); } }
          else if (it.type === 'laundry') { const s0 = spot(0.55), s1 = spot(0.55); if (s0 && s1 && Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) > 3) {
            const lh = H + 1.7, lc = hex('#3a3936'); roof.cyl(s0[0], H, s0[1], lh, 0.03, 0.03, lc, 4); roof.cyl(s1[0], H, s1[1], lh, 0.03, 0.03, lc, 4); roof.rod([s0[0], lh, s0[1]], [s1[0], lh, s1[1]], 0.008, lc, 3);
            const dl = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), ux = (s1[0] - s0[0]) / dl, uz = (s1[1] - s0[1]) / dl;
            for (let t = 0.4; t < dl - 0.5; t += 0.5 + r() * 0.9) { const cw = 0.35 + r() * 0.5, ch = 0.45 + r() * 0.6, x0 = s0[0] + ux * t, z0 = s0[1] + uz * t, x1 = x0 + ux * cw, z1 = z0 + uz * cw, cc = hex(CLOTHS_HEX[(r() * CLOTHS_HEX.length) | 0]);
              roof.quad([x0, lh - ch, z0], [x1, lh - ch, z1], [x1, lh, z1], [x0, lh, z0], [0, 0, 1, 1], cc); roof.quad([x1, lh - ch, z1], [x0, lh - ch, z0], [x0, lh, z0], [x1, lh, z1], [0, 0, 1, 1], cc); }
          } }
          else if (it.type === 'dryingMat') { const sp = spot(0.4); if (sp) obox(sp[0], sp[1], it.w, it.d, H + 0.01, H + 0.03, hex(it.color)); }
        }
      }
      }
      const nAnt = style === 'fort' || style === 'parel' ? (r() < 0.4 ? 1 : 0) : floors >= 2 && area > 40 ? 1 + (r() * 3 | 0) : 0;
      for (let ai = 0; ai < nAnt; ai++) { // fishbone TV antennas, the 80s kind, all pointing roughly the same way
        const ax = b.cx + (r() - 0.5) * 4, az = b.cz + (r() - 0.5) * 4, Hr = pitched ? H + 0.3 : H, ah = 2.2 + r() * 1.8, ang = 0.4 + (r() - 0.5) * 0.3, cs = Math.cos(ang), sn = Math.sin(ang), mc = hex('#3a3936');
        roof.cyl(ax, Hr, az, Hr + ah, 0.03, 0.025, mc, 4);
        roof.rod([ax - cs * 0.9, Hr + ah - 0.05, az - sn * 0.9], [ax + cs * 0.9, Hr + ah - 0.05, az + sn * 0.9], 0.015, mc, 3);
        for (let e = 0; e < 5; e++) { const o = -0.8 + e * 0.4, w = 0.55 - e * 0.07; roof.rod([ax + cs * o - sn * w, Hr + ah - 0.05, az + sn * o + cs * w], [ax + cs * o + sn * w, Hr + ah - 0.05, az + sn * o - cs * w], 0.01, mc, 3); }
      }
      if (++n % 120 === 0) yield;
    }
    if (P.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('wuv', new THREE.Float32BufferAttribute(W, 2));
      g.setAttribute('cells', new THREE.Float32BufferAttribute(CE, 4)); g.setAttribute('gh', new THREE.Float32BufferAttribute(GH, 2));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(W.length), 2));
      const mw = new THREE.Mesh(g, m.wall); mw.castShadow = true; mw.receiveShadow = true; c.group.add(mw);
    }
    if (FP.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(FP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(FN, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(FC, 3)); g.setAttribute('wuv', new THREE.Float32BufferAttribute(FW, 2));
      g.setAttribute('cells', new THREE.Float32BufferAttribute(FCE, 4)); g.setAttribute('gh', new THREE.Float32BufferAttribute(FGH, 2));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(FW.length), 2));
      const mf = new THREE.Mesh(g, m.wall); mf.castShadow = true; mf.receiveShadow = true; c.group.add(mf); c.frontMesh = mf;
    }
    if (!ftrim.empty) { const mt = new THREE.Mesh(ftrim.build(), this.m.trim); mt.castShadow = true; mt.receiveShadow = true; c.group.add(mt); c.frontTrim = mt; }
    if (!trim.empty) { const mt = new THREE.Mesh(trim.build(), this.m.trim); mt.castShadow = true; mt.receiveShadow = true; c.group.add(mt); }
    if (!roof.empty) { const mr = new THREE.Mesh(roof.build(), m.roof); mr.castShadow = true; mr.receiveShadow = true; c.group.add(mr); }
  }
  indexRoad(rd) {
    if (rd.cum) return;
    rd.cum = [0]; for (let k = 1; k < rd.pts.length; k++) rd.cum.push(rd.cum[k - 1] + Math.hypot(rd.pts[k][0] - rd.pts[k - 1][0], rd.pts[k][1] - rd.pts[k - 1][1]));
    rd.len = rd.cum[rd.cum.length - 1];
    for (const end of [0, 1]) {
      const p = end ? rd.pts[rd.pts.length - 1] : rd.pts[0], key = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
      if (!this.nodes.has(key)) this.nodes.set(key, []); this.nodes.get(key).push({ rd, end }); rd['n' + end] = key;
    }
  }
  // point and forward direction at distance s along a road (dir +1 along its points, -1 against)
  along(rd, s, dir, out) {
    const d = dir > 0 ? clamp(s, 0, rd.len) : clamp(rd.len - s, 0, rd.len);
    let k = 0; while (k < rd.cum.length - 2 && rd.cum[k + 1] < d) k++;
    const a = rd.pts[k], b = rd.pts[k + 1], L = rd.cum[k + 1] - rd.cum[k] || 1e-6, t = (d - rd.cum[k]) / L;
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.fx = (b[0] - a[0]) / L * dir; out.fz = (b[1] - a[1]) / L * dir;
    return out;
  }
  // roads that continue from where a vehicle on (rd, dir) arrives
  next(rd, dir) {
    const key = dir > 0 ? rd.n1 : rd.n0, opts = (this.nodes.get(key) || []).filter((o) => o.rd !== rd && o.rd.len > 4 && !NOCAR[o.rd.cls]);
    return opts.map((o) => ({ rd: o.rd, dir: o.end === 0 ? 1 : -1 }));
  }
  randomRoadNear(x, z, rMin, rMax, rand, cars = true) {
    const list = []; for (const rd of this.roadsNear(x, z, rMax)) if (rd.len > 15 && (!cars || !NOCAR[rd.cls])) list.push(rd);
    for (let tries = 0; tries < 12 && list.length; tries++) {
      const rd = list[(rand() * list.length) | 0], s = rand() * rd.len, p = this.along(rd, s, 1, {}), d = Math.hypot(p.x - x, p.z - z);
      if (d > rMin && d < rMax) return { rd, s };
    }
    return null;
  }
  // --- queries used by the game --------------------------------------------
  wallsNear(x, z, R = 14) {
    const out = [], poles = [];
    if (this.floraXZ && Math.hypot(this.floraXZ[0] - x, this.floraXZ[1] - z) < 30) poles.push({ x: this.floraXZ[0], z: this.floraXZ[1], r: 6.0 });
    for (const c of this.cells.values()) {
      if (!c.ready || Math.abs((c.a + 0.5) * CELL - x) > CELL / 2 + R || Math.abs((c.b + 0.5) * CELL - z) > CELL / 2 + R) continue;
      for (const w of c.walls) {
        if (w.pole) { if (Math.abs(w.x - x) < R && Math.abs(w.z - z) < R) poles.push(w); continue; }
        if (Math.min(w[0], w[2]) - R > x || Math.max(w[0], w[2]) + R < x || Math.min(w[1], w[3]) - R > z || Math.max(w[1], w[3]) + R < z) continue;
        out.push(w);
      }
    }
    return { walls: out, poles };
  }
  nearestRoad(x, z, R = 40) {
    let best = null, bd = R;
    for (const c of this.cells.values()) {
      if (!c.ready || Math.abs((c.a + 0.5) * CELL - x) > CELL / 2 + R || Math.abs((c.b + 0.5) * CELL - z) > CELL / 2 + R) continue;
      for (const rd of c.roads) for (let k = 0; k + 1 < rd.pts.length; k++) {
        const d = segDist(x, z, rd.pts[k], rd.pts[k + 1]);
        if (d < bd) { bd = d; const [x0, z0] = rd.pts[k], [x1, z1] = rd.pts[k + 1]; best = { rd, d, dir: Math.atan2(-(x1 - x0), -(z1 - z0)), k }; }
      }
    }
    return best;
  }
  areaName(lat, lon) { for (const P of PLACES) if (Math.hypot((lat - P.lat) * 110574, (lon - P.lon) * 105280) < P.r) return P.name; return districtAt(lat, lon).name; }
  roadName(rd) { return rd && rd.name ? periodName(rd.name) : ''; }
  setNight(n) { this.U.night.value = n; this.m.lamp.emissiveIntensity = n * 6; }
  setWet(k) { this.U.wet.value = k; }
  lampsNear() { const out = []; for (const c of this.cells.values()) if (c.ready) for (const p of c.lamps) out.push(p); return out; }
  // roads around a point, for the minimap (absolute metres)
  roadsNear(x, z, R) {
    const out = new Set();
    for (const c of this.cells.values()) if (c.ready && Math.abs((c.a + 0.5) * CELL - x) < CELL / 2 + R && Math.abs((c.b + 0.5) * CELL - z) < CELL / 2 + R) for (const rd of c.roads) out.add(rd);
    return out;
  }
}
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
function inPoly(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; }
function polySigned(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
