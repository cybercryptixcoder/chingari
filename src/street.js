// The endless street. The road is cut into 48 m chunks generated from a
// seed as you drive; each chunk paints its own facade atlas (one canvas
// that is literally the elevation of both sides of the street), its own
// sign atlas, and merges all its geometry into a handful of draw calls.
import * as THREE from 'three';
import { rng, hash, canvas, tex } from './util.js';
import { GeoBuilder, hex, shade } from './geo.js';
import { roadTexture, roadRoughness, footpathTexture, kerbTexture, plasterTexture, ROAD } from './textures.js';
import { drawBoard } from './design/board.js';
import { drawGlowSign } from './design/glow.js';
import { drawCafeFascia } from './design/cafe.js';
import { drawCartBoard } from './design/stalls.js';
import { drawHoarding } from './design/hoarding.js';
import { drawShutter } from './design/shutter.js';
import { drawWallAd } from './design/wallad.js';

const JD = 34; // how deep a cross street runs before a building closes it
const DISTRICT_NAMES = ['kalbadevi', 'girgaon', 'bhendi', 'fort', 'lamington'];

export const CHUNK = 48, PXM = 40, AW = 2048, AH = 1024;
// No footpaths: asphalt to |x| ~ 6.2, packed-earth shoulder to the building line.
export const FOOT = { inner: ROAD.half + 0.2, outer: ROAD.ground, h: 0 };
const BL = FOOT.outer; // building line

let M; // shared materials
// Wet road: blend a planar reflection (rendered by main.js when it rains) into the road's own shading,
// strongest in the smooth patches (puddles in the roughness map) and at grazing angles.
import { sodiumPatch } from './sodium.js';
import { asphalt, heightToNormal, MATERIAL_SCALE } from './design/materials.js';
import { BAKED } from './baked.js';
// the design stream's asphalt (tar patches, cracks, oil, dust, puddle hollows) laid over every road in world metres
let ASPH = null;
function asphaltMaps() {
  if (ASPH) return ASPH;
  const tA = performance.now();
  if (BAKED.asphalt) {
    const B = BAKED.asphalt, mk = (img, srgb) => { const t = new THREE.Texture(img); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
    ASPH = { tAsph: { value: mk(B.albedo, true) }, tAsphN: { value: mk(B.normal, false) }, tAsphR: { value: mk(B.rough, false) }, tAsphW: { value: mk(B.wet, false) }, asphAvg: { value: B.avg } };
    if (window.__load) window.__load.asphaltMs = Math.round(performance.now() - tA);
    return ASPH;
  }
  const a = asphalt(512, { lane: true, dust: 0.35, seed: 4 });
  const d = a.albedo.getContext('2d').getImageData(0, 0, 512, 512).data; let avg = 0;
  for (let i = 0; i < d.length; i += 16) avg += Math.pow((d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255, 2.2);
  avg /= d.length / 16;
  const nrm = heightToNormal(a.height, MATERIAL_SCALE.asphalt.normal * 2);
  ASPH = { canvases: { albedo: a.albedo, rough: a.rough, normal: nrm, wet: a.wet, avg }, tAsph: { value: tex(a.albedo, { repeat: true }) }, tAsphN: { value: tex(nrm, { srgb: false, repeat: true }) },
    tAsphR: { value: tex(a.rough, { srgb: false, repeat: true }) }, tAsphW: { value: tex(a.wet, { srgb: false, repeat: true }) }, asphAvg: { value: avg } };
  if (window.__load) window.__load.asphaltMs = Math.round(performance.now() - tA);
  return ASPH;
}
export function wetRoad(U) {
  const road = materials().road;
  road.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, asphaltMaps()); sodiumPatch(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 reflMatrix; varying vec4 vReflUv; varying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = modelMatrix * vec4(transformed, 1.0); vWp = wp4.xyz; vReflUv = reflMatrix * wp4;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl, tAsph, tAsphN, tAsphR, tAsphW; uniform float wet, rtime, asphAvg; varying vec4 vReflUv; varying vec3 vWp;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 au = vWp.xz / 4.0;
        float ldx = length(dFdx(au)) + length(dFdy(au)), adet = 1.0 - smoothstep(0.08, 0.5, ldx); // fade the detail where it would shimmer
        vec3 ad = texture2D(tAsph, au).rgb;
        diffuseColor.rgb *= mix(vec3(1.0), ad / asphAvg, 0.3 * adet + 0.08); // a calmer road surface: texture as a hint, not blotches
        { float rl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(rl) * vec3(0.86, 0.9, 1.06) * 1.25, 0.65); } // a clean blue-grey road, not brown
        float hollow = texture2D(tAsphW, au * 0.5).r;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, texture2D(tAsphR, au).g, 0.5);
        roughnessFactor = mix(roughnessFactor, 0.04, wet * hollow); roughnessFactor = mix(roughnessFactor, 0.32, wet * 0.6 * (1.0 - hollow));
        diffuseColor.rgb *= 1.0 - wet * (0.18 + 0.3 * hollow); // damp, not black`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 an = texture2D(tAsphN, au).xyz * 2.0 - 1.0; vec3 wn = normalize(vec3(an.x, an.z, -an.y));
          vec3 vn = normalize((viewMatrix * vec4(wn, 0.0)).xyz); normal = normalize(mix(normal, vn, 0.6 * adet * (1.0 - wet * hollow))); }`)
      .replace('#include <opaque_fragment>', `
        if (wet > 0.01) {
          float rough = texture2D(roughnessMap, vRoughnessMapUv).g;
          float puddle = max((1.0 - smoothstep(0.62, 0.9, rough)) * 0.25, hollow); // puddles follow the organic hollows, not the road tiles' patches
          float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
          vec2 rip = vec2(sin(vWp.x * 9.0 + rtime * 3.0) + sin(vWp.z * 7.0 - rtime * 2.3), cos(vWp.z * 8.0 + rtime * 2.7)) * 0.0022;
          vec4 ru = vReflUv; ru.xy += rip * ru.w;
          // streaked, not a mirror: smear the reflection up and down the screen (wet asphalt stretches lights into streaks), sharper only in puddles
          float sm = mix(0.035, 0.008, puddle);
          vec3 refl = texture2DProj(tRefl, ru).rgb * 0.28;
          refl += texture2DProj(tRefl, ru + vec4(0.0, sm, 0.0, 0.0) * ru.w).rgb * 0.2 + texture2DProj(tRefl, ru - vec4(0.0, sm, 0.0, 0.0) * ru.w).rgb * 0.2;
          refl += texture2DProj(tRefl, ru + vec4(0.0, sm * 2.3, 0.0, 0.0) * ru.w).rgb * 0.16 + texture2DProj(tRefl, ru - vec4(0.0, sm * 2.3, 0.0, 0.0) * ru.w).rgb * 0.16;
          float k = wet * clamp((0.04 + 0.75 * puddle) * (0.3 + 0.7 * fr), 0.0, 0.9);
          outgoingLight = outgoingLight * (1.0 - k * 0.55) + refl * k; // the reflection adds to the lit road, so the headlight pool still shows
        }
        #include <opaque_fragment>`);
  };
  road.customProgramCacheKey = () => 'wetroad';
  road.needsUpdate = true;
}
export function sharedMaterials() { return materials(); }
// for tools/bake.mjs: paint everything and hand back the images
export function bakeOut(atlasFn) {
  const A = atlasFn().canvases, R = asphaltMaps().canvases;
  const url = (c, t, qq) => { if (c.toDataURL) return c.toDataURL(t, qq); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); return k.toDataURL(t, qq); };
  return { 'atlas.jpg': url(A.c, 'image/jpeg', 0.92), 'atlas_lit.png': url(A.cl, 'image/png'), 'atlas_depth.png': url(A.cd, 'image/png'),
    'asphalt.jpg': url(R.albedo, 'image/jpeg', 0.92), 'asphalt_rough.png': url(R.rough, 'image/png'), 'asphalt_normal.png': url(R.normal, 'image/png'), 'asphalt_wet.png': url(R.wet, 'image/png'), asphAvg: R.avg };
}
function materials() {
  if (M) return M;
  const road = roadTexture(4);
  M = {
    road: new THREE.MeshStandardMaterial({ map: road, roughnessMap: roadRoughness(), roughness: 0.95, metalness: 0 }),
    foot: new THREE.MeshStandardMaterial({ map: footpathTexture(), roughness: 0.92 }),
    kerb: new THREE.MeshStandardMaterial({ map: kerbTexture(), roughness: 0.8 }),
    plaster: new THREE.MeshStandardMaterial({ map: plasterTexture(), vertexColors: true, roughness: 0.95 }),
    detail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x3a3020, emissive: 0xffa040, emissiveIntensity: 0 }),
    tube: new THREE.MeshStandardMaterial({ color: 0xdfe8e4, emissive: 0xe8fff4, emissiveIntensity: 0 }),
    wire: new THREE.LineBasicMaterial({ color: 0x0f0e0d, transparent: true, opacity: 0.85 }),
    pool: new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffa64a, fog: true }),
    railing: new THREE.MeshStandardMaterial({ map: railingTexture(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.2 }),
    roof: new THREE.MeshStandardMaterial({ map: tileTexture(), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
    sidewall: new THREE.MeshStandardMaterial({ map: sideWallTexture(), vertexColors: true, roughness: 0.93 }),
    zebra: new THREE.MeshStandardMaterial({ color: 0xe6e1d4, roughness: 0.9, transparent: true, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -3 }),
    facades: [], signs: [], boards: [],
  };
  return M;
}
// one 3 m x 3 m bay of a side or back wall: a window with its frame, a chajja shadow and the mould under
// it. Repeats across walls seen down side streets, tinted by the wall colour in the vertex colours.
function sideWallTexture() {
  const [c, g] = canvas(256, 256); const r = rng(77);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,55,45'},${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 4 + r() * 14, 4 + r() * 14); }
  const wx = 78, wy = 70, ww = 100, wh = 120;
  const st = g.createLinearGradient(0, wy + wh, 0, 256); st.addColorStop(0, 'rgba(25,27,22,0.55)'); st.addColorStop(1, 'rgba(25,27,22,0)');
  g.fillStyle = st; g.fillRect(wx - 6, wy + wh, ww + 12, 256 - wy - wh);
  for (let i = 0; i < 6; i++) { const x = wx + r() * ww, l = 30 + r() * 90; const gr = g.createLinearGradient(0, wy + wh, 0, wy + wh + l); gr.addColorStop(0, 'rgba(20,22,18,0.6)'); gr.addColorStop(1, 'rgba(20,22,18,0)'); g.fillStyle = gr; g.fillRect(x, wy + wh, 3 + r() * 8, l); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(wx - 16, wy - 22, ww + 32, 16);
  g.fillStyle = '#d8d0c0'; g.fillRect(wx - 16, wy - 26, ww + 32, 8);
  g.fillStyle = '#e8e0d0'; g.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
  g.fillStyle = '#1a1814'; g.fillRect(wx, wy, ww, wh);
  g.fillStyle = '#2f5a6a'; g.fillRect(wx, wy, ww * 0.3, wh); g.fillRect(wx + ww * 0.7, wy, ww * 0.3, wh); // open shutters
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = wy; y < wy + wh; y += 8) { g.fillRect(wx, y, ww * 0.3, 2); g.fillRect(wx + ww * 0.7, y, ww * 0.3, 2); }
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; for (let x = wx + ww * 0.3 + 8; x < wx + ww * 0.7; x += 10) { g.beginPath(); g.moveTo(x, wy); g.lineTo(x, wy + wh); g.stroke(); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function poolTexture() {
  const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c);
}
function tileTexture() { // Mangalore clay tiles: overlapping rows of half-round lips
  const [c, g] = canvas(256, 256); const r = rng(31);
  g.fillStyle = '#8e4a2e'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) {
    const v = 0.8 + r() * 0.35; g.fillStyle = `rgb(${150 * v | 0},${72 * v | 0},${44 * v | 0})`;
    g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x, y + 8); g.quadraticCurveTo(x + 16, y - 4, x + 32, y + 8); g.lineTo(x + 32, y + 30); g.fill();
    g.fillStyle = 'rgba(40,20,10,0.45)'; g.fillRect(x, y + 28, 32, 4);
    if (r() < 0.25) { g.fillStyle = `rgba(30,30,25,${0.3 + r() * 0.4})`; g.fillRect(x, y, 32, 32); } // black monsoon mould
  }
  return tex(c, { repeat: true });
}
function railingTexture() { // cast-iron balcony railing with alpha
  const [c, g] = canvas(128, 128); g.clearRect(0, 0, 128, 128); g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 8); g.fillRect(0, 120, 128, 8);
  for (let x = 4; x < 128; x += 14) g.fillRect(x, 0, 4, 128);
  g.lineWidth = 3; g.strokeStyle = '#ffffff';
  for (let x = 0; x < 128; x += 28) { g.beginPath(); g.arc(x + 14, 64, 11, 0, 7); g.stroke(); }
  return tex(c, { repeat: true });
}

// --- building styles ------------------------------------------------------
// Colour washes taken from photos of old south Bombay: ochre, sky blue,
// mint, pink, peach, turquoise and lime-white, faded but loud.
const WASH = ['#e2b84c', '#8fbcdc', '#a6d6b4', '#e8a8a2', '#f2bd8e', '#6cb4b2', '#efe6cc', '#c9b2dc', '#e6d36a', '#7fc0e0', '#f0c8c8'];
const STYLES = {
  colonial: { walls: ['#c9b48a', '#d8c08e', '#b9a27c', ...WASH], shutters: ['#2f6b3a', '#7a2a22', '#1f5c8c', '#2a7a7a', '#5a3a1a'], gh: 4.4, fh: 3.6 },
  deco: { walls: ['#f2e2c0', '#f0c0b4', '#bfe0cc', '#f0e4b8', '#c8dcec', '#f6d6a0'], shutters: ['#2a2a2a', '#30404a'], gh: 4.2, fh: 3.2 },
  chawl: { walls: WASH, shutters: ['#1f6e9c', '#7d3a2a', '#1f7b4a', '#a03030', '#3a3aa0', '#c07a10'], gh: 3.8, fh: 3.0 },
  modern: { walls: ['#b7b4ac', '#cdc6b8', '#e8dcc0', '#a8c4d8'], shutters: ['#3a3a3a', '#4a5a6a'], gh: 4.0, fh: 3.0 },
};
const RAIL = ['#2d6b3a', '#1f4f80', '#e8e4d8', '#7a2a22', '#2a7a7a', '#222222', '#c08a20'];
const BUILDING_NAMES = ['Shanti Niwas', 'Kismet Mansion', 'Sea View', 'Laxmi Bhuvan', 'Gulistan', 'Dariya Mahal', 'Jehangir Building', 'Navjivan Chawl', 'Hari Om Apts', 'Prabhat Court'];

function planSide(r, side, J) {
  const out = []; let s = 0;
  while (s < CHUNK - 0.5) {
    if (J && s >= J.s - 0.01 && s < J.s + J.w) { s = J.s + J.w; continue; } // the cross street
    if (r() < 0.1 && s > 3 && s < CHUNK - 8 && !(J && s > J.s - 8 && s < J.s + J.w + 3)) { s += 2.2 + r() * 1.6; continue; } // narrow galli
    let w = 7 + r() * 10; if (s + w > CHUNK) w = CHUNK - s; if (w < 3) { out[out.length - 1] && (out[out.length - 1].w += w); break; }
    if (J && s < J.s && s + w > J.s) { w = J.s - s; if (w < 3) { if (out.length) out[out.length - 1].w += w; else w = 3; if (out.length) { s = J.s + J.w; continue; } } }
    const style = r.pick(['colonial', 'colonial', 'deco', 'chawl', 'chawl', 'modern']);
    const S = STYLES[style];
    const floors = style === 'chawl' ? r.int(2, 4) : r.int(2, 5);
    const H = S.gh + floors * S.fh + 0.9;
    out.push({ s, w, style, floors, H, gh: S.gh, fh: S.fh, wall: r.pick(S.walls), shutter: r.pick(S.shutters), seed: r() * 1e9 | 0, side,
      gable: style !== 'modern' && style !== 'deco' && r() < 0.65, balconies: style === 'colonial' && r() < 0.6, rail: r.pick(RAIL),
      name: style === 'deco' || r() < 0.2 ? r.pick(BUILDING_NAMES) : null, hoarding: false });
    s += w;
  }
  if (J) for (const b of out) { b.jNext = Math.abs(b.s + b.w - J.s) < 0.05; b.jPrev = Math.abs(b.s - J.s - J.w) < 0.05; }
  return out;
}

// --- facade painting --------------------------------------------------------
function streaks(g, x, y, w, r, n = 6, len = 60) { // black monsoon mould running down from every ledge
  // a soft dark band right under the ledge, then drips of different lengths
  const band = g.createLinearGradient(0, y, 0, y + len * 0.35); band.addColorStop(0, 'rgba(22,24,20,0.7)'); band.addColorStop(1, 'rgba(22,24,20,0)');
  g.fillStyle = band; g.fillRect(x, y, w, len * 0.35);
  for (let i = 0; i < n * 2; i++) {
    const sx = x + r() * w, l = len * (0.4 + r() * 1.8), wd = 3 + r() * 16;
    const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(20,22,18,${0.45 + r() * 0.45})`); gr.addColorStop(1, 'rgba(20,22,18,0)');
    g.fillStyle = gr; g.fillRect(sx, y, wd, l);
  }
}
function windowPx(g, ge, b, x, y, w, h, r, kind) {
  // frame and recess
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  const lit = r() < 0.42, warm = r() < 0.7;
  const open = r();
  const interior = () => {
    g.fillStyle = '#15110e'; g.fillRect(x, y, w, h);
    if (r() < 0.6) { g.fillStyle = `hsl(${r() * 360},45%,${25 + r() * 20}%)`; g.fillRect(x + w * r() * 0.3, y, w * (0.3 + r() * 0.4), h); } // curtain
    if (lit) { ge.fillStyle = warm ? `rgba(255,${190 + r() * 30},${110 + r() * 40},1)` : 'rgba(210,235,255,1)'; ge.fillRect(x + 2, y + 2, w - 4, h - 4); }
  };
  if (kind === 'arch') {
    interior();
    g.fillStyle = b.wall; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + w + 4, y - 4); g.lineTo(x + w + 4, y + w * 0.5);
    g.arc(x + w / 2, y + w * 0.5, w / 2, 0, Math.PI, true); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,250,235,0.55)'; g.lineWidth = 4; g.beginPath(); g.arc(x + w / 2, y + w * 0.5, w / 2 + 3, Math.PI, 0); g.stroke();
  } else interior();
  if (kind === 'steel') { // deco steel glazing bars
    g.strokeStyle = 'rgba(40,40,40,0.9)'; g.lineWidth = 2;
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x, y + h * k / 4); g.lineTo(x + w, y + h * k / 4); g.stroke(); }
    g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
  }
  if (kind !== 'steel' && open > 0.35) { // louvred wooden shutters, some ajar
    const sw = w / 2, ajar = open > 0.75 ? 0.35 : 1;
    for (const sx of [x, x + w - sw * ajar]) {
      g.fillStyle = b.shutter; g.fillRect(sx, y + (kind === 'arch' ? w * 0.5 : 0), sw * ajar, h - (kind === 'arch' ? w * 0.5 : 0));
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let ly = y + (kind === 'arch' ? w * 0.5 : 0); ly < y + h; ly += 5) g.fillRect(sx, ly, sw * ajar, 2);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(sx, y, 2, h);
    }
  }
  if (r() < 0.45 && kind !== 'arch') { // iron grille
    g.strokeStyle = 'rgba(25,25,25,0.85)'; g.lineWidth = 1.5;
    for (let gx = x + 6; gx < x + w; gx += 8) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx, y + h); g.stroke(); }
  }
  // sill
  g.fillStyle = 'rgba(255,248,230,0.35)'; g.fillRect(x - 6, y + h, w + 12, 5);
  streaks(g, x - 4, y + h + 5, w + 8, r, 3, 40);
  if (r() < 0.12 && b.style !== 'colonial') { g.fillStyle = '#c9c4b8'; g.fillRect(x + w * 0.55, y + h - 26, 34, 22); g.fillStyle = '#555'; g.fillRect(x + w * 0.55 + 4, y + h - 22, 26, 3); } // window AC, early 90s
  if (r() < 0.2) { g.fillStyle = '#2e5a28'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + r() * w, y + h - 4, 4 + r() * 5, 0, 7); g.fill(); } } // potted tulsi / plants
}

function shopsPx(g, ge, b, x0, wpx, r, gtop) {
  // ground floor shops: pillars, dark interiors with goods, shutters
  const base = AH, gh = gtop;
  let x = x0;
  const count = Math.max(1, Math.round(wpx / (PXM * (3.5 + r() * 1.5))));
  const sw = wpx / count;
  const shops = [];
  for (let i = 0; i < count; i++) {
    const sx = x + i * sw, pw = 10;
    g.fillStyle = shade3(b.wall, 0.8); g.fillRect(sx, base - gh, pw, gh); // pillar
    const ox = sx + pw, ow = sw - pw * 2, oy = base - gh + PXM * 1.0, oh = gh - PXM * 1.0;
    const gr = g.createLinearGradient(0, oy, 0, base); gr.addColorStop(0, '#120e0b'); gr.addColorStop(1, '#2a2119');
    g.fillStyle = gr; g.fillRect(ox, oy, ow, oh);
    // shelves of goods
    for (let sy = oy + 12; sy < base - 30; sy += 18) {
      g.fillStyle = 'rgba(90,70,50,0.8)'; g.fillRect(ox + 4, sy + 12, ow - 8, 3);
      for (let gx = ox + 6; gx < ox + ow - 10; gx += 5 + r() * 6) { g.fillStyle = r() < 0.6 ? `hsl(${20 + r() * 30},${20 + r() * 25}%,${25 + r() * 30}%)` : `hsl(${r() * 360},${35 + r() * 30}%,${35 + r() * 25}%)`; g.fillRect(gx, sy + 2 + r() * 4, 3 + r() * 4, 10 - r() * 4); }
    }
    g.fillStyle = 'rgba(70,50,35,0.9)'; g.fillRect(ox + ow * 0.1, base - 38, ow * 0.8, 38); // counter
    const shutter = r(); let sh = 0;
    if (shutter < 0.25) sh = oh; else if (shutter < 0.5) sh = oh * (0.15 + r() * 0.3);
    if (sh > 0) { // rolling shutter with the shop's name painted across it (design stream)
      try { drawShutter(g, ox, oy, ow, oh, { seed: r() * 1e9 | 0, open: 1 - sh / oh }); }
      catch (e) { for (let yy = oy; yy < oy + sh; yy += 4) { g.fillStyle = (yy / 4) % 2 ? '#6d6a64' : '#8a867e'; g.fillRect(ox, yy, ow, 4); } }
    }
    if (sh < oh) { ge.fillStyle = r() < 0.6 ? 'rgba(220,240,255,0.95)' : 'rgba(255,210,140,0.95)'; ge.fillRect(ox, oy + sh, ow, oh - sh); }
    shops.push({ s0: (ox - x0) / PXM, s1: (ox + ow - x0) / PXM });
  }
  // posters pasted on pillars and walls
  for (let k = 0; k < 4; k++) {
    if (r() < 0.5) continue;
    g.fillStyle = `hsl(${r() * 60},70%,${60 + r() * 25}%)`; const px = x0 + r() * wpx, py = base - PXM * (0.6 + r() * 1.2);
    g.fillRect(px, py, 18 + r() * 14, 24 + r() * 10); g.fillStyle = 'rgba(160,20,20,0.8)'; g.fillRect(px + 3, py + 4, 14, 5);
  }
  return shops;
}
const shade3 = (hexs, k) => { const c = new THREE.Color(hexs); c.multiplyScalar(k); return '#' + c.getHexString(); };

function paintBuilding(g, ge, b, x0, r) {
  const wpx = b.w * PXM, hpx = b.H * PXM, top = AH - hpx;
  g.fillStyle = b.wall; g.fillRect(x0, top, wpx, hpx);
  // plaster mottling and soot
  for (let i = 0; i < wpx * hpx / 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,250,240' : '40,36,30'},${r() * 0.07})`; g.fillRect(x0 + r() * wpx, top + r() * hpx, 3 + r() * 12, 3 + r() * 12); }
  for (let i = 0; i < 3; i++) if (r() < 0.5) { // patches repainted in a slightly different wash
    const c = new THREE.Color(b.wall).offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.2, (r() - 0.5) * 0.12);
    const px = x0 + r() * wpx * 0.8, pw = Math.min(40 + r() * 120, x0 + wpx - px);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(px, top + r() * hpx * 0.7, pw, 30 + r() * 90);
  }
  for (let i = 0; i < wpx / 30; i++) { // blotchy greenish-black damp creeping across the wall
    const px = x0 + r() * wpx, py = top + r() * hpx, rr = 6 + r() * 26;
    const gd = g.createRadialGradient(px, py, 0, px, py, rr); gd.addColorStop(0, `rgba(34,40,28,${0.18 + r() * 0.25})`); gd.addColorStop(1, 'rgba(34,40,28,0)');
    g.fillStyle = gd; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
  if (r() < 0.35) for (let i = 0; i < 3; i++) { // fallen plaster showing brick
    const px = x0 + r() * wpx, py = top + r() * hpx * 0.8, pw = 20 + r() * 40, ph = 14 + r() * 24;
    g.fillStyle = '#9a5a40'; g.fillRect(px, py, pw, ph); g.fillStyle = 'rgba(60,30,20,0.5)';
    for (let yy = py; yy < py + ph; yy += 6) g.fillRect(px, yy, pw, 1);
  }
  const gtop = b.gh * PXM;
  const shops = shopsPx(g, ge, b, x0, wpx, r, gtop);
  // upper floors
  const bays = Math.max(1, Math.round(b.w / (b.style === 'chawl' ? 2.4 : 3.0)));
  const bw = wpx / bays;
  for (let f = 0; f < b.floors; f++) {
    const fy = AH - gtop - (f + 1) * b.fh * PXM; // top of floor f
    // floor band / string course
    g.fillStyle = 'rgba(255,248,232,0.25)'; g.fillRect(x0, fy + b.fh * PXM - 6, wpx, 6);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x0, fy + b.fh * PXM, wpx, 3);
    for (let k = 0; k < bays; k++) {
      const cx = x0 + bw * (k + 0.5);
      if (b.style === 'chawl') { // doors and small windows behind the gallery
        const dw = bw * 0.36, dh = PXM * 2.1;
        g.fillStyle = b.shutter; g.fillRect(cx - dw * 1.05, fy + b.fh * PXM - dh, dw, dh);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(cx - dw * 1.05 + dw / 2 - 1, fy + b.fh * PXM - dh, 2, dh);
        windowPx(g, ge, b, cx + bw * 0.08, fy + b.fh * PXM - dh * 0.95, bw * 0.3, PXM * 1.1, r, 'plain');
      } else {
        const ww = Math.min(bw * 0.5, PXM * 1.5), wh = PXM * (b.style === 'colonial' ? 2.1 : 1.7);
        windowPx(g, ge, b, cx - ww / 2, fy + PXM * 0.75, ww, wh, r, b.style === 'colonial' ? 'arch' : b.style === 'deco' ? 'steel' : 'plain');
      }
    }
    streaks(g, x0, fy + b.fh * PXM + 3, wpx, r, Math.ceil(b.w / 2), 90);
  }
  // parapet + cornice and the black monsoon mould that lives under it
  g.fillStyle = shade3(b.wall, 0.9); g.fillRect(x0, top, wpx, PXM * 0.9);
  const mg = g.createLinearGradient(0, top + PXM * 0.9, 0, top + PXM * 3);
  mg.addColorStop(0, 'rgba(20,22,18,0.55)'); mg.addColorStop(1, 'rgba(20,22,18,0)');
  g.fillStyle = mg; g.fillRect(x0, top + PXM * 0.9, wpx, PXM * 2.1);
  streaks(g, x0, top + PXM * 0.9, wpx, r, Math.ceil(b.w), 160);
  if (b.name) { // building name in relief, deco style
    g.font = `${PXM * 0.55}px "Rozha One", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillText(b.name.toUpperCase(), x0 + wpx / 2 + 2, top + PXM * 0.5 + 2);
    g.fillStyle = shade3(b.wall, 1.15); g.fillText(b.name.toUpperCase(), x0 + wpx / 2, top + PXM * 0.5);
  }
  // dark band of grime along the bottom (splash from the road)
  const bg = g.createLinearGradient(0, AH - PXM * 1.6, 0, AH); bg.addColorStop(0, 'rgba(50,40,30,0)'); bg.addColorStop(1, 'rgba(50,40,30,0.7)');
  g.fillStyle = bg; g.fillRect(x0, AH - PXM * 1.6, wpx, PXM * 1.6);
  return shops;
}

// Goods, stalls and clutter that spill from a shop onto the road edge.
function spill(det, r, sx, zA, zB, carts) {
  const zc = (zA + zB) / 2, X = (d) => sx * (BL - d);
  const k = r();
  if (k < 0.3) { // fruit / vegetable cart: wooden bed piled with colour
    const x = X(1.6 + r() * 1.2), z = zc + (r() - 0.5) * 2;
    det.box(Math.min(x - 0.6, x + 0.6), 0.75, z - 1.0, Math.max(x - 0.6, x + 0.6), 0.85, z + 1.0, hex('#6e4a2c'));
    for (const dz of [-0.8, 0.8]) det.cyl(x - 0.62, 0.38, z + dz, 0.42, 0.38, 0.38, hex('#4a3420'), 8);
    const fruit = r.pick(['#e8a020', '#c8301c', '#5a8a2a', '#f0d040', '#e06a1a']);
    for (let i = 0; i < 26; i++) { const fx = x + (r() - 0.5) * 1.0, fz = z + (r() - 0.5) * 1.8, fy = 0.85 + r() * 0.25; det.box(fx - 0.07, fy, fz - 0.07, fx + 0.07, fy + 0.12, fz + 0.07, hex(r() < 0.8 ? fruit : '#3a6a2a')); }
    if (carts) { // tin board on two sticks, facing the road (painted by the design stream)
      const bx = x - sx * 0.62; carts.push({ x: bx, z, sx, seed: r() * 1e9 | 0 });
      for (const dz of [-0.55, 0.55]) det.rod([bx, 0.85, z + dz], [bx, 1.95, z + dz], 0.02, hex('#3a3027'), 4);
    }
  } else if (k < 0.55) { // sacks of grain and stacked crates
    for (let i = 0; i < 5; i++) { const x = X(0.6 + r() * 1.4), z = zc + (r() - 0.5) * (Math.abs(zA - zB) - 1); det.box(x - 0.3, 0, z - 0.25, x + 0.3, 0.55 + r() * 0.2, z + 0.25, hex(r.pick(['#c8b07a', '#b89a62', '#d8c8a0']))); }
    const x = X(1.2), z = zc + 1; for (let h = 0; h < 3; h++) det.box(x - 0.35, h * 0.32, z - 0.3, x + 0.35, h * 0.32 + 0.3, z + 0.3, hex(h % 2 ? '#8a6a3a' : '#7a5a30'));
  } else if (k < 0.7) { // bench and a parked bicycle
    const x = X(1.0); det.box(x - 0.2, 0.42, zc - 0.9, x + 0.2, 0.48, zc + 0.9, hex('#5a3a22'));
    for (const dz of [-0.8, 0.8]) det.box(x - 0.15, 0, zc + dz - 0.04, x + 0.15, 0.42, zc + dz + 0.04, hex('#4a3020'));
    const bx = X(2.2); for (const dz of [-0.5, 0.5]) det.cyl(bx, 0, zc + 1.5 + dz, 0.68, 0.02, 0.02, hex('#151515'), 4);
    det.rod([bx, 0.7, zc + 1.0], [bx, 0.7, zc + 2.0], 0.025, hex('#151515'), 4);
  } else if (k < 0.82) { // paan / cigarette kiosk: a little wooden box on stilts
    const x = X(1.3), z = zc; det.box(x - 0.6, 0.7, z - 0.7, x + 0.6, 1.7, z + 0.7, hex('#2f5a3a'));
    det.box(x - 0.65, 1.7, z - 0.75, x + 0.65, 1.8, z + 0.75, hex('#c8231c'));
    for (const dx of [-0.5, 0.5]) for (const dz of [-0.6, 0.6]) det.box(x + dx - 0.04, 0, z + dz - 0.04, x + dx + 0.04, 0.7, z + dz + 0.04, hex('#3a2a1a'));
  }
  if (r() < 0.5) for (let i = 0; i < 3; i++) { // steel and brass pots, tins, buckets on display
    const x = X(0.4 + r() * 0.5), z = zA + (zB - zA) * r(); det.cyl(x, 0, z, 0.25 + r() * 0.2, 0.14, 0.17, hex(r.pick(['#a8a8a8', '#b8902a', '#3a6aa0', '#c8301c'])), 8);
  }
}

// --- chunk -------------------------------------------------------------
export class Chunk {
  constructor(k, seed) { this.k = k; this.seed = seed; this.hoardings = []; this.mats = []; this.texList = []; this.group = new THREE.Group(); this.ready = false; this.lamps = []; this.spots = []; this.colliders = []; }
  get z0() { return -this.k * CHUNK; }             // near end
  zAt(s) { return this.z0 - s; }                    // s: metres along the chunk
  *build() {
    const m = materials(), r = rng(hash(this.seed, this.k));
    // neighbourhoods change every few chunks: Gujarati trade, Marathi chawls, Bhendi Bazaar, Fort, Lamington Road
    this.district = DISTRICT_NAMES[hash(this.seed, Math.floor(this.k / 4)) % DISTRICT_NAMES.length];
    const z0 = this.z0, z1 = z0 - CHUNK;
    // ground: one uneven surface from building line to building line
    const G = ROAD.ground, nx = 24, nz = 24, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = -G + 2 * G * i / nx, z = z0 - CHUNK * j / nz;
      const edge = Math.abs(x) > ROAD.half ? 0.03 + Math.sin(z * 0.7 + x) * 0.02 : 0; // shoulders sit a touch high and lumpy
      const y = Math.sin(x * 1.3 + z * 0.21) * 0.012 + Math.sin(z * 0.9 + x * 0.4) * 0.01 + edge;
      pos.push(x, y, z); uv.push(i / nx, -z / ROAD.tileLen);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    this.add(new THREE.Mesh(rg, m.road), false, true);
    yield;

    // buildings: one facade atlas for both sides (left in top half? no: each side its own canvas)
    // every fifth chunk a cross street opens on both sides (visual only for now: you can't turn into it)
    this.junction = this.k % 5 === 3 ? { s: 17 + (hash(this.seed, this.k * 7) % 600) / 100, w: 11 } : null;
    if (this.junction) this.buildJunction(m, r);
    const sides = [-1, 1];
    for (const sx of sides) {
      const [c, g] = canvas(AW, AH), [ce, ge] = canvas(AW, AH);
      g.fillStyle = '#6f675c'; g.fillRect(0, 0, AW, AH); ge.fillStyle = '#000'; ge.fillRect(0, 0, AW, AH);
      const plan = planSide(r, sx, this.junction);
      const sideW = new GeoBuilder();
      const facade = new GeoBuilder(), plaster = new GeoBuilder(), det = new GeoBuilder(), rails = new GeoBuilder();
      const signs = [], carts = [];
      for (const b of plan) {
        // canvas x: left side reads with s, right side mirrored
        const x0 = sx < 0 ? b.s * PXM : (CHUNK - b.s - b.w) * PXM;
        const br = rng(b.seed);
        const shops = paintBuilding(g, ge, b, x0, br);
        const zA = this.zAt(b.s), zB = this.zAt(b.s + b.w), y0 = 0, H = b.H + y0;
        const u0 = x0 / AW, u1 = (x0 + b.w * PXM) / AW, v1 = b.H * PXM / AH;
        if (sx < 0) facade.quad([-BL, y0, zA], [-BL, y0, zB], [-BL, H, zB], [-BL, H, zA], [u0, 0, u1, v1]);
        else facade.quad([BL, y0, zB], [BL, y0, zA], [BL, H, zA], [BL, H, zB], [u0, 0, u1, v1]);
        const wc = hex(b.wall), D = b.jNext || b.jPrev ? JD : 14;
        const xo = sx * (BL + D);
        // roof + side walls (plaster, tinted to the wall colour); the wall that faces a cross street gets windows
        const xa = Math.min(sx * BL, xo), xb = Math.max(sx * BL, xo);
        plaster.box(xa, y0, zB, xb, H, zA, shade(wc, 0.85), (sx < 0 ? 'px ny' : 'nx ny') + (b.jNext ? ' nz' : '') + (b.jPrev ? ' pz' : ''), 0.25);
        if (b.jNext) sideW.quad([xb, y0, zB], [xa, y0, zB], [xa, H, zB], [xb, H, zB], [0, 0, (xb - xa) / 3, H / 3], shade(wc, 0.9));
        if (b.jPrev) sideW.quad([xa, y0, zA], [xb, y0, zA], [xb, H, zA], [xa, H, zA], [0, 0, (xb - xa) / 3, H / 3], shade(wc, 0.9));
        // cornice and parapet lip
        const out = (d) => sx * (BL - d);
        det.box(Math.min(out(0.35), sx * BL), H - 0.95, zB - 0.1, Math.max(out(0.35), sx * BL), H - 0.75, zA + 0.1, shade(wc, 0.95));
        // chajjas (window hoods) on every upper floor
        for (let f = 0; f < b.floors; f++) {
          const yf = y0 + b.gh + f * b.fh + (b.style === 'chawl' ? b.fh - 0.15 : 0.75 + (b.style === 'colonial' ? 2.1 : 1.7) * 1 + 0.12);
          const depth = b.style === 'deco' ? 0.75 : 0.5;
          if (b.style === 'chawl') {
            // gallery: slab + cast-iron railing along the whole front
            const gy = y0 + b.gh + f * b.fh;
            det.box(Math.min(out(1.3), sx * BL), gy - 0.12, zB, Math.max(out(1.3), sx * BL), gy + 0.02, zA, shade(wc, 0.8));
            const rx = out(1.25);
            if (sx < 0) rails.quad([rx, gy, zA], [rx, gy, zB], [rx, gy + 1.0, zB], [rx, gy + 1.0, zA], [0, 0, b.w / 1.2, 1], hex(b.rail));
            else rails.quad([rx, gy, zB], [rx, gy, zA], [rx, gy + 1.0, zA], [rx, gy + 1.0, zB], [0, 0, b.w / 1.2, 1], hex(b.rail));
            // laundry on the railing: saris, shirts, towels
            for (let q = 0; q < b.w / 1.4; q++) if (br() < 0.55) {
              const zz = zA - (q + 0.3) * 1.4 * Math.sign(zA - zB), lw = 0.4 + br() * 0.7, lh = 0.6 + br() * 0.9;
              const cc = hex(new THREE.Color().setHSL(br(), 0.55 + br() * 0.4, 0.4 + br() * 0.35));
              const xq = rx + sx * 0.04;
              det.box(Math.min(xq, xq + sx * 0.02), gy + 1.0 - lh, zz - lw / 2, Math.max(xq, xq + sx * 0.02), gy + 1.02, zz + lw / 2, cc);
            }
          } else {
            det.box(Math.min(out(depth), sx * BL), yf, zB + 0.05, Math.max(out(depth), sx * BL), yf + 0.09, zA - 0.05, shade(wc, 0.9));
            if (b.balconies) { // deep balcony on every floor: slab, wooden posts, painted railing
              const by = y0 + b.gh + f * b.fh + 0.05, D = 1.3, rc = hex(b.rail);
              det.box(Math.min(out(D), sx * BL), by - 0.18, zB, Math.max(out(D), sx * BL), by, zA, shade(hex(b.wall), 0.85));
              const rx = out(D - 0.05);
              if (sx < 0) rails.quad([rx, by, zA], [rx, by, zB], [rx, by + 1.0, zB], [rx, by + 1.0, zA], [0, 0, b.w / 1.2, 1], rc);
              else rails.quad([rx, by, zB], [rx, by, zA], [rx, by + 1.0, zA], [rx, by + 1.0, zB], [0, 0, b.w / 1.2, 1], rc);
              for (let q = 0; q <= Math.round(b.w / 2.6); q++) { const zq = zB + (zA - zB) * q / Math.round(b.w / 2.6); det.box(rx - 0.07, by, zq - 0.07, rx + 0.07, by + b.fh - 0.2, zq + 0.07, shade(rc, 0.8)); }
              det.box(Math.min(out(D + 0.1), sx * BL), by - 0.24, zB, Math.max(out(D + 0.1), sx * BL), by - 0.18, zA, shade(rc, 0.9)); // fascia
              for (let q = 0; q < b.w / 1.6; q++) if (br() < 0.35) { // washing hung out
                const zz = zA - (q + 0.4) * 1.6 * Math.sign(zA - zB), lw = 0.4 + br() * 0.6, lh = 0.5 + br() * 0.8, xq = rx + sx * 0.05;
                det.box(Math.min(xq, xq + sx * 0.02), by + 1.0 - lh, zz - lw / 2, Math.max(xq, xq + sx * 0.02), by + 1.02, zz + lw / 2, hex(new THREE.Color().setHSL(br(), 0.6 + br() * 0.35, 0.45 + br() * 0.3)));
              }
            } else if (b.style === 'colonial' && br() < 0.4) { // balcony with iron railing
              const by = y0 + b.gh + f * b.fh + 0.05;
              det.box(Math.min(out(0.9), sx * BL), by - 0.15, zB + 0.3, Math.max(out(0.9), sx * BL), by, zA - 0.3, shade(wc, 0.8));
              const rx = out(0.86);
              if (sx < 0) rails.quad([rx, by, zA - 0.3], [rx, by, zB + 0.3], [rx, by + 1.0, zB + 0.3], [rx, by + 1.0, zA - 0.3], [0, 0, (b.w - 0.6) / 1.2, 1], hex(b.rail));
              else rails.quad([rx, by, zB + 0.3], [rx, by, zA - 0.3], [rx, by + 1.0, zA - 0.3], [rx, by + 1.0, zB + 0.3], [0, 0, (b.w - 0.6) / 1.2, 1], hex(b.rail));
            }
          }
        }
        if (b.gable) { // tiled roof with its gable facing the street
          const gh = Math.min(4, b.w * 0.32), zc = (zA + zB) / 2, xf = sx * (BL - 0.45), xb = sx * (BL + 14), ov = 0.35;
          const za = zA + Math.sign(zA - zB) * ov, zb = zB - Math.sign(zA - zB) * ov, tc = shade([1, 1, 1], 0.8 + br() * 0.3);
          const gf = sx * (BL - 0.02);
          if (sx < 0) det.quad([gf, H, zA], [gf, H, zB], [gf, H + gh, zc], [gf, H + gh, zc], [0, 0, 1, 1], hex(b.wall));
          else det.quad([gf, H, zB], [gf, H, zA], [gf, H + gh, zc], [gf, H + gh, zc], [0, 0, 1, 1], hex(b.wall));
          const roofG = this.roofG || (this.roofG = new GeoBuilder());
          const L = Math.hypot(gh, Math.abs(za - zc)) / 1.0;
          roofG.quad([xf, H - 0.1, za], [xb, H - 0.1, za], [xb, H + gh, zc], [xf, H + gh, zc], [0, 0, 14, L], tc);
          roofG.quad([xb, H - 0.1, zb], [xf, H - 0.1, zb], [xf, H + gh, zc], [xb, H + gh, zc], [0, 0, 14, L], tc);
          det.rod([xf, H - 0.1, za], [xf, H + gh, zc], 0.06, hex('#efe8da'), 4); det.rod([xf, H - 0.1, zb], [xf, H + gh, zc], 0.06, hex('#efe8da'), 4);
          det.cyl(sx * (BL - 0.01), H + gh * 0.4, zc, H + gh * 0.4 + 0.02, 0.35, 0.35, hex('#2a2420'), 10); // round vent in the gable
        }
        // roof clutter: water tank, TV antennas
        if (br() < 0.7) det.cyl(sx * (BL + 2 + br() * 6), H, (zA + zB) / 2 + (br() - 0.5) * b.w * 0.5, H + 1.2, 0.6, 0.6, hex('#1d1d1d'), 10);
        for (let a = 0; a < 3; a++) if (br() < 0.6) {
          const ax = sx * (BL + 0.8 + br() * 4), az = zB + (zA - zB) * br(), ah = 2 + br() * 2.5;
          det.rod([ax, H, az], [ax, H + ah, az], 0.025, hex('#2a2a2a'), 4);
          for (let e = 0; e < 4; e++) det.rod([ax, H + ah - e * 0.25, az - 0.5], [ax, H + ah - e * 0.25, az + 0.5], 0.012, hex('#333'), 3);
        }
        // shop signs above each shopfront
        for (const sh of shops) {
          const sA = sx < 0 ? b.s + sh.s0 : b.s + b.w - sh.s1, sB = sx < 0 ? b.s + sh.s1 : b.s + b.w - sh.s0;
          signs.push({ zA: this.zAt(sA), zB: this.zAt(sB), y: y0 + b.gh - 1.3, seed: br() * 1e9 | 0, sx });
          // awning on some shops
          if (br() < 0.4) {
            const ay = y0 + b.gh - 1.25, col = hex(br.pick(['#b33a2a', '#2a5a9a', '#e0a020', '#2f7a4a', '#f2efe6']));
            const za = this.zAt(sA), zb = this.zAt(sB), xin = sx * BL, xout = sx * (BL - 2.3);
            const stripes = Math.max(2, Math.round((sB - sA) / 0.5));
            for (let q = 0; q < stripes; q++) {
              const qa = za + (zb - za) * q / stripes, qb = za + (zb - za) * (q + 1) / stripes, cc = q % 2 ? col : hex('#efe8d8');
              if (sx < 0) det.quad([xout, ay - 0.6, qa], [xout, ay - 0.6, qb], [xin, ay, qb], [xin, ay, qa], [0, 0, 1, 1], cc);
              else det.quad([xout, ay - 0.6, qb], [xout, ay - 0.6, qa], [xin, ay, qa], [xin, ay, qb], [0, 0, 1, 1], cc);
            }
            for (const zz of [za, zb]) det.rod([xout, 0, zz], [xout, ay - 0.6, zz], 0.025, hex('#3a3027'), 4); // bamboo poles
            {
            }
          }
          this.spots.push({ type: 'shop', x: sx * (BL - 0.8), z: this.zAt((sA + sB) / 2), side: sx });
          spill(det, br, sx, this.zAt(sA), this.zAt(sB), carts);
        }
        if (!this.hoardings.some((h) => h.sx === sx) && b.style !== 'chawl' && !b.gable && b.w > 8 && r() < 0.4) { b.hoarding = true; this.hoardings.push({ b, sx, zA, zB, H }); }
        this.colliders.push({ side: sx, zA, zB });
        if ((sx < 0 && b === plan[plan.length - 1]) || true) yield;
      }
      // painted wall ads on blind side walls left exposed where a tall building meets a short one
      const ads = [];
      for (let i = 0; i + 1 < plan.length; i++) {
        const A = plan[i], B = plan[i + 1]; if (Math.abs(A.s + A.w - B.s) > 0.01) continue;
        const z = this.zAt(B.s);
        if (B.H > A.H + 4) ads.push({ z, face: 1, y0: A.H + 0.6, y1: Math.min(B.H - 0.6, A.H + 7) });   // seen when driving ahead
        else if (A.H > B.H + 4) ads.push({ z, face: -1, y0: B.H + 0.6, y1: Math.min(A.H - 0.6, B.H + 7) });
      }
      if (ads.length) {
        const [ca, ga] = canvas(1024, 512), ag = new GeoBuilder();
        ads.slice(0, 2).forEach((ad, i) => {
          try { drawWallAd(ga, i * 512, 0, 512, 512, { seed: r() * 1e9 | 0, ghost: r() < 0.4 }); } catch (e) { ga.fillStyle = '#c8231c'; ga.fillRect(i * 512, 0, 512, 512); }
          const hgt = ad.y1 - ad.y0, wd = Math.min(7, hgt), x0 = sx * (BL + 0.8), x1 = sx * (BL + 0.8 + wd), zz = ad.z + ad.face * 0.03, u0 = i / 2, u1 = (i + 1) / 2;
          const pA = [x0, ad.y0, zz], pB = [x1, ad.y0, zz], pC = [x1, ad.y0 + wd, zz], pD = [x0, ad.y0 + wd, zz];
          // wind the quad so it faces the open side
          if ((ad.face > 0) === (sx > 0)) ag.quad(pA, pB, pC, pD, [u0, 0, u1, 1]); else ag.quad(pB, pA, pD, pC, [u1, 0, u0, 1]);
        });
        const at = tex(ca), am = new THREE.MeshStandardMaterial({ map: at, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
        this.mats.push(am); this.texList.push(at); this.add(new THREE.Mesh(ag.build(), am), false, true);
      }
      // signs: atlas of 2 x 8 hand-painted boards (512 x 128 each), from the design stream
      // a second atlas holds what each board gives off at night: painted boards only catch their tube
      // light, glow signs (backlit perspex, neon) light up properly
      const [cs, gs] = canvas(1024, 1024), [cn, gn] = canvas(1024, 1024), sg = new GeoBuilder(), tubes = new GeoBuilder();
      gn.fillStyle = '#000'; gn.fillRect(0, 0, 1024, 1024);
      const glowP = this.district === 'lamington' || this.district === 'fort' ? 0.35 : 0.14;
      let cafes = 0;
      signs.slice(0, 16).forEach((sgn, i) => {
        const col = i % 2, row = i / 2 | 0, X = col * 512, Y = row * 128;
        const pick = (sgn.seed % 1000) / 1000;
        sgn.glow = false;
        try {
          if (pick < 0.09 && !cafes && this.district !== 'lamington') { // an Irani café on the corner: long maroon or black board with gold
            cafes++; drawCafeFascia(gs, X + 2, Y + 2, 508, 124, { seed: sgn.seed });
            gn.drawImage(cs, X, Y, 512, 128, X, Y, 512, 128); gn.fillStyle = 'rgba(0,0,0,0.78)'; gn.fillRect(X, Y, 512, 128);
          } else if (pick < 0.09 + glowP) {
            sgn.glow = true;
            drawGlowSign(gs, X + 2, Y + 2, 508, 124, { seed: sgn.seed, night: 0 });
            drawGlowSign(gn, X + 2, Y + 2, 508, 124, { seed: sgn.seed, night: 1 });
          } else {
            drawBoard(gs, X + 2, Y + 2, 508, 124, { seed: sgn.seed, district: this.district, wear: 0.25 + (sgn.seed % 100) / 160 });
            gn.drawImage(cs, X, Y, 512, 128, X, Y, 512, 128); gn.fillStyle = 'rgba(0,0,0,0.78)'; gn.fillRect(X, Y, 512, 128);
          }
        } catch (e) { gs.fillStyle = '#c8231c'; gs.fillRect(X + 2, Y + 2, 508, 124); }
        const u0 = X / 1024, u1 = (X + 512) / 1024, v0 = 1 - (Y + 128) / 1024, v1 = 1 - Y / 1024;
        const xs = sgn.sx * (BL - 0.12), len = Math.abs(sgn.zA - sgn.zB), h = Math.min(1.25, len / 4);
        if (sgn.sx < 0) sg.quad([xs, sgn.y, sgn.zA], [xs, sgn.y, sgn.zB], [xs, sgn.y + h, sgn.zB], [xs, sgn.y + h, sgn.zA], [u0, v0, u1, v1]);
        else sg.quad([xs, sgn.y, sgn.zB], [xs, sgn.y, sgn.zA], [xs, sgn.y + h, sgn.zA], [xs, sgn.y + h, sgn.zB], [u0, v0, u1, v1]);
        if (!sgn.glow) tubes.box(Math.min(xs - sgn.sx * 0.25, xs), sgn.y + h + 0.08, Math.min(sgn.zA, sgn.zB) + len * 0.2, Math.max(xs - sgn.sx * 0.25, xs), sgn.y + h + 0.13, Math.max(sgn.zA, sgn.zB) - len * 0.2);
        const xb = xs + sgn.sx * 0.015; det.box(Math.min(xb, sgn.sx * BL), sgn.y - 0.04, Math.min(sgn.zA, sgn.zB), Math.max(xb, sgn.sx * BL), sgn.y + h + 0.04, Math.max(sgn.zA, sgn.zB), hex('#3a3027'));
      });
      // hawker cart boards in the atlas slots the shop boards left free, two per slot (256 x 128 each)
      carts.slice(0, (16 - Math.min(16, signs.length)) * 2).forEach((ct, j) => {
        const i = Math.min(16, signs.length) + (j >> 1), X = (i % 2) * 512 + (j & 1) * 256, Y = (i / 2 | 0) * 128;
        try { drawCartBoard(gs, X + 2, Y + 2, 252, 124, { seed: ct.seed }); } catch (e) { gs.fillStyle = '#ffd23a'; gs.fillRect(X + 2, Y + 2, 252, 124); }
        gn.drawImage(cs, X, Y, 256, 128, X, Y, 256, 128); gn.fillStyle = 'rgba(0,0,0,0.85)'; gn.fillRect(X, Y, 256, 128);
        const u0 = X / 1024, u1 = (X + 256) / 1024, v0 = 1 - (Y + 128) / 1024, v1 = 1 - Y / 1024, zA = ct.z + 0.6, zB = ct.z - 0.6, y = 1.3, h = 0.6, xs = ct.x;
        if (ct.sx < 0) sg.quad([xs, y, zA], [xs, y, zB], [xs, y + h, zB], [xs, y + h, zA], [u0, v0, u1, v1]);
        else sg.quad([xs, y, zB], [xs, y, zA], [xs, y + h, zA], [xs, y + h, zB], [u0, v0, u1, v1]);
      });
      yield;
      // lit areas glow with the colours painted there (goods, curtains), not flat white
      ge.globalCompositeOperation = 'multiply'; ge.drawImage(c, 0, 0); ge.globalCompositeOperation = 'source-over';
      const ft = tex(c, { aniso: 16 }), et = tex(ce, { aniso: 4 });
      const fm = new THREE.MeshStandardMaterial({ map: ft, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.92 });
      m.facades.push(fm); this.mats.push(fm);
      this.add(new THREE.Mesh(facade.build(), fm), true, true);
      this.add(new THREE.Mesh(plaster.build(), m.plaster), true, true);
      if (!sideW.empty) this.add(new THREE.Mesh(sideW.build(), m.sidewall), true, true);
      this.add(new THREE.Mesh(det.build(), m.detail), true, true);
      if (!rails.empty) this.add(new THREE.Mesh(rails.build(), m.railing), true, false);
      if (this.roofG) { this.add(new THREE.Mesh(this.roofG.build(), m.roof), true, true); this.roofG = null; }
      const sm = new THREE.MeshStandardMaterial({ map: tex(cs, { aniso: 8 }), roughness: 0.7, emissive: 0xffffff, emissiveMap: tex(cn, { aniso: 4 }), emissiveIntensity: 0 });
      m.boards.push(sm); this.mats.push(sm); this.texList.push(sm.emissiveMap);
      this.add(new THREE.Mesh(sg.build(), sm), true, true);
      if (!tubes.empty) this.add(new THREE.Mesh(tubes.build(), m.tube), false, false);
      this.texList.push(ft, et, sm.map);
      yield;
    }
    // cinema hoardings on rooftops (design stream generator, heads cut out above the frame)
    for (const hd of this.hoardings) {
      const { sx, zA, zB, H } = hd, [ch, gh] = canvas(1024, 410);
      gh.clearRect(0, 0, 1024, 410);
      try { drawHoarding(gh, 0, 0, 1024, 410, { seed: r() * 1e9 | 0 }); } catch (e) { gh.fillStyle = '#b3161b'; gh.fillRect(0, 0, 1024, 410); }
      const t = tex(ch), mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, alphaTest: 0.5, side: THREE.DoubleSide });
      this.mats.push(mat); m.signs.push(mat); this.texList.push(t);
      const w = Math.min(12, Math.abs(zA - zB) + 1), hh = w * 0.4, zc = (zA + zB) / 2, x = sx * (BL + 0.6), hb = new GeoBuilder(), y0 = H + 1.2;
      if (sx < 0) hb.quad([x, y0, zc + w / 2], [x, y0, zc - w / 2], [x, y0 + hh, zc - w / 2], [x, y0 + hh, zc + w / 2]);
      else hb.quad([x, y0, zc - w / 2], [x, y0, zc + w / 2], [x, y0 + hh, zc + w / 2], [x, y0 + hh, zc - w / 2]);
      this.add(new THREE.Mesh(hb.build(), mat), true, false);
      const fr = new GeoBuilder();
      for (const dz of [-w / 2 + 0.8, 0, w / 2 - 0.8]) { fr.rod([x + sx * 0.3, H, zc + dz], [x + sx * 0.3, y0 + hh * 0.8, zc + dz], 0.07, hex('#2b2b2b'), 4); fr.rod([x + sx * 1.8, H, zc + dz], [x + sx * 0.3, y0 + hh * 0.5, zc + dz], 0.05, hex('#2b2b2b'), 4); }
      for (let i = 0; i < 3; i++) fr.box(Math.min(x, x + sx * 0.6), y0 - 0.3, zc - w / 2 + i * w / 3 + 0.3, Math.max(x, x + sx * 0.6), y0 - 0.22, zc - w / 2 + (i + 1) * w / 3 - 0.3, hex('#2b2b2b'));
      this.add(new THREE.Mesh(fr.build(), m.metal), true, false);
      // flood lamps that light it at night
      const lg = new GeoBuilder(); for (const dz of [-w / 3, 0, w / 3]) lg.box(Math.min(x - sx * 1.2, x - sx * 0.9), y0 - 0.5, zc + dz - 0.15, Math.max(x - sx * 1.2, x - sx * 0.9), y0 - 0.3, zc + dz + 0.15);
      this.add(new THREE.Mesh(lg.build(), m.tube), false, false);
    }
    // lamp posts with curved arms, light pools, overhead wires
    const poles = new GeoBuilder(), lampG = new GeoBuilder(), pools = new GeoBuilder(), wires = [];
    const tops = { '-1': [], '1': [] };
    for (const sx of [-1, 1]) for (let s = (sx < 0 ? 6 : 18); s < CHUNK; s += 24) {
      const x = sx * (FOOT.inner + 1.0), z = this.zAt(s), h = 8.2;
      poles.cyl(x, 0, z, h, 0.11, 0.07, hex('#4d4a44'), 8);
      const ax = x - sx * 2.2;
      poles.rod([x, h - 0.2, z], [x - sx * 0.8, h + 0.35, z], 0.05, hex('#4d4a44'), 5);
      poles.rod([x - sx * 0.8, h + 0.35, z], [ax, h + 0.2, z], 0.045, hex('#4d4a44'), 5);
      lampG.box(ax - 0.28, h - 0.05, z - 0.14, ax + 0.28, h + 0.17, z + 0.14);
      const pr = 5.5; pools.quad([ax - pr, 0.02, z + pr], [ax + pr, 0.02, z + pr], [ax + pr, 0.02, z - pr], [ax - pr, 0.02, z - pr]);
      this.lamps.push({ x: ax, y: h, z });
      tops[sx].push([x, h - 0.6, z]);
      this.colliders.push({ pole: true, x, z, r: 0.2 });
    }
    // sagging wires: between poles, across the street, and to buildings
    const sag = (a, b, droop, n = 10) => {
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - droop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
        wires.push(...p(t0), ...p(t1));
      }
    };
    for (const sx of [-1, 1]) {
      const T = tops[sx];
      for (const t of T) {
        // run along to the next chunk's pole position and back, a few wires each
        for (let w = 0; w < 3; w++) sag([t[0], t[1] - w * 0.25, t[2]], [t[0], t[1] - w * 0.25, t[2] - 24], 0.7 + r() * 0.5);
        if (r() < 0.7) sag(t, [sx * (BL + 0.1), 4.5 + r() * 3, t[2] - 3 + r() * 6], 0.5 + r() * 0.6, 8);
        if (r() < 0.45) sag(t, [-sx * (BL + 0.1), 5 + r() * 3, t[2] - 4 + r() * 8], 1.4 + r() * 0.8, 14);
      }
    }
    this.add(new THREE.Mesh(poles.build(), m.metal), true, false);
    this.add(new THREE.Mesh(lampG.build(), m.lamp), false, false);
    const pm = new THREE.Mesh(pools.build(), m.pool); pm.renderOrder = 2; this.add(pm, false, false);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
    this.group.add(new THREE.LineSegments(wg, m.wire));
    // spots on the footpath for pedestrians/hawkers to use
    
    this.ready = true;
  }
  buildJunction(m, r) {
    const J = this.junction, zA = this.zAt(J.s), zB = this.zAt(J.s + J.w), zc = (zA + zB) / 2, g = new GeoBuilder(), walls = new GeoBuilder(), zeb = new GeoBuilder();
    // the side street's surface, continuing the road texture
    const rg = new GeoBuilder();
    for (const sx of [-1, 1]) {
      const xi = sx * BL, xo = sx * (BL + JD);
      if (sx < 0) rg.quad([xo, 0.01, zA], [xi, 0.01, zA], [xi, 0.01, zB], [xo, 0.01, zB], [0, 0, 1, JD / ROAD.tileLen]);
      else rg.quad([xi, 0.01, zA], [xo, 0.01, zA], [xo, 0.01, zB], [xi, 0.01, zB], [0, 0, 1, JD / ROAD.tileLen]);
      // a building closes the view at the end of the side street
      const xe = sx * (BL + JD - 0.5), H = 11 + r() * 6, wc = hex(r.pick(WASH));
      if (sx < 0) walls.quad([xe, 0, zA], [xe, 0, zB], [xe, H, zB], [xe, H, zA], [0, 0, J.w / 3, H / 3], wc);
      else walls.quad([xe, 0, zB], [xe, 0, zA], [xe, H, zA], [xe, H, zB], [0, 0, J.w / 3, H / 3], wc);
    }
    this.add(new THREE.Mesh(rg.build(), m.road), false, true);
    this.add(new THREE.Mesh(walls.build(), m.sidewall), true, true);
    // zebra crossings either side of the junction, worn
    for (const zz of [zA + 2.2, zB - 2.2]) for (let x = -ROAD.half + 0.4; x < ROAD.half - 0.4; x += 1.0) {
      if (r() < 0.12) continue;
      zeb.quad([x, 0.04, zz + 1.4], [x + 0.5, 0.04, zz + 1.4], [x + 0.5, 0.04, zz - 1.4], [x, 0.04, zz - 1.4]);
    }
    this.add(new THREE.Mesh(zeb.build(), m.zebra), false, true);
    // traffic policeman on his painted drum, under a striped umbrella
    g.cyl(0, 0, zc, 0.38, 0.55, 0.5, hex('#e8e4d8'), 14); g.cyl(0, 0.38, zc, 0.42, 0.52, 0.52, hex('#16120f'), 14);
    g.cyl(0, 0.42, zc, 3.1, 0.03, 0.03, hex('#3a3a3a'), 6);
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2, a1 = (i + 1) / 8 * Math.PI * 2, c = hex(i % 2 ? '#f2ede0' : '#c8231c');
      g.quad([0, 3.15, zc], [Math.cos(a1) * 1.3, 2.75, zc + Math.sin(a1) * 1.3], [Math.cos(a0) * 1.3, 2.75, zc + Math.sin(a0) * 1.3], [0, 3.15, zc], [0, 0, 1, 1], c);
      g.quad([0, 3.15, zc], [Math.cos(a0) * 1.3, 2.75, zc + Math.sin(a0) * 1.3], [Math.cos(a1) * 1.3, 2.75, zc + Math.sin(a1) * 1.3], [0, 3.15, zc], [0, 0, 1, 1], c); }
    const ky = 0.42, khaki = hex('#a8925e');
    for (const dx of [-0.1, 0.1]) g.box(dx - 0.07, ky, zc - 0.07, dx + 0.07, ky + 0.82, zc + 0.07, hex('#8a7648'));
    g.box(-0.2, ky + 0.8, zc - 0.12, 0.2, ky + 1.42, zc + 0.12, khaki); g.box(-0.22, ky + 0.78, zc - 0.13, 0.22, ky + 0.86, zc + 0.13, hex('#3a2a1a'));
    g.box(-0.1, ky + 1.44, zc - 0.1, 0.1, ky + 1.66, zc + 0.1, hex('#6b4430'));
    g.cyl(0, ky + 1.64, zc, ky + 1.76, 0.13, 0.12, hex('#1d3a8a'), 10); g.box(-0.13, ky + 1.62, zc - 0.17, 0.13, ky + 1.65, zc - 0.05, hex('#f0c020'));
    g.rod([-0.22, ky + 1.38, zc], [-0.75, ky + 1.62, zc], 0.05, khaki, 5); // one arm out, waving the traffic on
    g.rod([0.22, ky + 1.38, zc], [0.28, ky + 0.95, zc], 0.05, khaki, 5);
    this.add(new THREE.Mesh(g.build(), m.detail), true, true);
    this.colliders.push({ pole: true, x: 0, z: zc, r: 0.62 });
  }
  add(mesh, cast, receive) { mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); this.group.add(mesh); }
  dispose() {
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const t of this.texList || []) t.dispose();
    for (const mt of this.mats || []) { mt.dispose(); const L = M.facades.indexOf(mt); if (L >= 0) M.facades.splice(L, 1); const S = M.signs.indexOf(mt); if (S >= 0) M.signs.splice(S, 1); const B = M.boards.indexOf(mt); if (B >= 0) M.boards.splice(B, 1); }
  }
}

export class Street {
  constructor(scene, seed = 1985) { this.scene = scene; this.seed = seed; this.chunks = new Map(); this.queue = []; this.behind = 2; this.ahead = 9; }
  // keep chunks around the player's z; build queued chunks within a time budget
  update(z, budgetMs = 6, force = false) {
    const k = Math.max(0, Math.floor(-z / CHUNK));
    for (let i = k - this.behind; i <= k + this.ahead; i++) {
      if (i < 0 || this.chunks.has(i)) continue;
      const c = new Chunk(i, this.seed); this.chunks.set(i, c); this.queue.push({ c, it: c.build() });
    }
    this.queue.sort((a, b) => a.c.k - b.c.k);
    for (const [i, c] of this.chunks) if (i < k - this.behind || i > k + this.ahead + 1) {
      this.scene.remove(c.group); c.dispose(); this.chunks.delete(i); this.queue = this.queue.filter((q) => q.c !== c);
    }
    const t0 = performance.now();
    while (this.queue.length && (force || performance.now() - t0 < budgetMs)) {
      const q = this.queue[0];
      if (q.it.next().done) { this.scene.add(q.c.group); this.queue.shift(); }
    }
  }
  setNight(n) { const m = materials();
    for (const f of m.facades) f.emissiveIntensity = n * 2.2;
    for (const s of m.signs) s.emissiveIntensity = n * 0.25;
    for (const s of m.boards) s.emissiveIntensity = n * 1.1;
    m.lamp.emissiveIntensity = n * 6; m.tube.emissiveIntensity = n * 4; m.pool.opacity = n * 0.55; }
  setWet(k) { // rain darkens plaster and turns the road into a dull mirror
    if (Math.abs(k - (this.wet ?? -1)) < 0.004) return; this.wet = k; const m = materials();
    m.road.roughness = 0.95 - 0.7 * k; m.road.color.setScalar(1 - 0.42 * k); m.road.envMapIntensity = 1 + 1.5 * k;
    for (const f of m.facades) f.color.setScalar(1 - 0.2 * k);
    for (const x of [m.plaster, m.sidewall, m.detail, m.roof]) { x.color.setScalar(1 - 0.22 * k); }
    m.roof.roughness = 0.85 - 0.45 * k;
  }
  junctionAt(z) { // the cross street at this z, if the chunk there has one
    const c = this.chunks.get(Math.floor(-z / CHUNK)); if (!c || !c.ready || !c.junction) return null;
    return { zA: c.zAt(c.junction.s), zB: c.zAt(c.junction.s + c.junction.w), depth: JD };
  }
  colliders(z) { const out = []; for (const c of this.chunks.values()) if (c.ready && Math.abs(c.z0 - CHUNK / 2 - z) < CHUNK * 1.2) out.push(...c.colliders); return out; }
}
