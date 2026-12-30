// Open shopfront interiors for the facade atlas: what you see inside a lit
// 1980s Bombay shop at evening. Paints three layers into the same cell:
//   g  - albedo (colour), gl - night/emissive light (black = unlit), D - depth (white = wall face, black = deep)
// Shelves are irregular, goods are mostly muted (browns, tins, cloth, glass) with a few bright items, and
// every interior has a light source you can see (a tube light or a bare bulb) plus a counter and a person-height gap.
// kinds: kirana, cloth, sweets, chemist, tailor, electrical, hardware, irani
import { rng } from './rng.js';
import { mix } from './palettes.js';

export const SHOP_KINDS = ['kirana', 'cloth', 'sweets', 'chemist', 'tailor', 'electrical', 'hardware', 'irani'];
const MUTED = ['#7A5A3A', '#8C6B45', '#5E4A36', '#9C8466', '#6E6A60', '#A8957A', '#4E5A4A', '#7E6E58', '#B39C7C', '#5A4636'];
const BRIGHT = ['#D7261E', '#F7A823', '#1F6E9C', '#3DAA3A', '#E5197A', '#FFD21F', '#F3F0E6'];

export function drawShopInterior(g, gl, D, x, y, w, h, opts = {}) {
  const r = rng(opts.seed ?? 1), kind = opts.kind || r.pick(SHOP_KINDS), tube = r.chance(0.6);
  const lightC = tube ? '#E4F7EA' : '#FFC27A';
  const wallC = r.pick(['#C9C2A8', '#B8C9BC', '#D6C7A6', '#AFC3C9', '#CDB7A0']); // limewashed back wall, lit
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // back wall and ceiling, lit from the top
  const bw = g.createLinearGradient(0, y, 0, y + h); bw.addColorStop(0, mix(wallC, '#FFFFFF', 0.15)); bw.addColorStop(1, mix(wallC, '#000000', 0.45)); g.fillStyle = bw; g.fillRect(x, y, w, h);
  g.fillStyle = mix(wallC, '#000000', 0.25); g.fillRect(x, y, w, h * 0.06); // ceiling edge
  if (D) { D.fillStyle = '#000000'; D.fillRect(x, y, w, h); }
  const shelfFront = (sy, sh) => { if (D) { D.fillStyle = '#3A3A3A'; D.fillRect(x, sy, w, sh); } };
  const goods = (x0, x1, base, maxH, fn) => { let gx = x0; while (gx < x1 - 4) { const gw = 4 + r() * 12, gh = maxH * (0.45 + r() * 0.55); fn(gx, base - gh, gw, gh); if (D) { D.fillStyle = '#4A4A4A'; D.fillRect(gx, base - gh, gw, gh); } gx += gw + r() * 3; } };
  const pickC = (brightP = 0.15) => r.chance(brightP) ? r.pick(BRIGHT) : r.pick(MUTED);
  const nShelves = kind === 'irani' ? 1 : 3 + r.int(0, 1);
  const shelfTop = y + h * 0.12, shelfBot = y + h * 0.62;
  if (kind === 'irani') {
    // marble-top tables, bentwood chairs, a mirror and a glass cake counter
    g.fillStyle = '#6E7C74'; g.fillRect(x + w * 0.1, y + h * 0.15, w * 0.8, h * 0.28); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + w * 0.12, y + h * 0.17, w * 0.76, h * 0.06); // mirror
    for (let i = 0; i < 3; i++) { const tx = x + w * (0.15 + i * 0.3); g.fillStyle = '#E8E2D4'; g.fillRect(tx, y + h * 0.66, w * 0.2, 4); g.fillStyle = '#2A1E16'; g.fillRect(tx + w * 0.09, y + h * 0.67, 3, h * 0.2); g.strokeStyle = '#3A2A1E'; g.lineWidth = 2; g.beginPath(); g.arc(tx - 6, y + h * 0.7, 7, Math.PI, 0); g.stroke(); }
  } else {
    for (let s = 0; s < nShelves; s++) {
      const sb = shelfTop + (shelfBot - shelfTop) * ((s + 1) / nShelves), sh = (shelfBot - shelfTop) / nShelves;
      g.fillStyle = '#4A3826'; g.fillRect(x, sb - 3, w, 3); shelfFront(sb - 3, 3);
      if (kind === 'kirana') goods(x + 4, x + w - 4, sb - 3, sh * 0.8, (a, b, c, d) => { const col = pickC(0.12); g.fillStyle = col; g.fillRect(a, b, c, d); if (r.chance(0.5)) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(a + 1, b + 1, 1.5, d - 2); } }); // tins and jars, glint on tins
      if (kind === 'cloth') goods(x + 4, x + w - 4, sb - 3, sh * 0.75, (a, b, c, d) => { const col = r.chance(0.35) ? r.pick(BRIGHT) : r.pick(['#E9DCC0', '#C9B8A0', '#8C9AAE', '#B07A6A', '#6E7E5A']); g.fillStyle = col; for (let k = 0; k < 3; k++) g.fillRect(a, b + k * d / 3, c, d / 3 - 1); }); // folded bolts in stacks
      if (kind === 'chemist') goods(x + 4, x + w - 4, sb - 3, sh * 0.6, (a, b, c, d) => { g.fillStyle = r.pick(['#5E3A1E', '#3E6E5A', '#E9E4D6', '#7A4A2E', '#9CB0B8']); g.fillRect(a, b, Math.min(c, 6), d); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(a + 1, b + 2, 1, d - 4); }); // bottles
      if (kind === 'electrical') goods(x + 4, x + w - 4, sb - 3, sh * 0.7, (a, b, c, d) => { g.fillStyle = r.pick(['#3A2E26', '#5E4A36', '#2A2A2A', '#8C8A84', '#6E4A2E']); g.fillRect(a, b, c, d); if (r.chance(0.3)) { g.fillStyle = '#C9B8A0'; g.fillRect(a + 2, b + 2, c * 0.4, d * 0.4); } }); // radios, boxes
      if (kind === 'hardware') goods(x + 4, x + w - 4, sb - 3, sh * 0.7, (a, b, c, d) => { g.fillStyle = r.pick(['#6E716F', '#8A8D88', '#5A4636', '#9C4A32', '#2F6B4F']); g.fillRect(a, b + d * 0.3, c, d * 0.7); }); // paint tins, coils, pipes
      if (kind === 'sweets') goods(x + 4, x + w - 4, sb - 3, sh * 0.45, (a, b, c, d) => { g.fillStyle = r.pick(['#E9C98A', '#F2E2B8', '#D9A15A', '#F3F0E6', '#E8B0A0', '#9C5A2E']); g.beginPath(); g.ellipse(a + c / 2, b + d * 0.6, c / 2, d * 0.35, 0, 0, 7); g.fill(); }); // trays of mithai
      if (kind === 'tailor') { for (let k = 0; k < 6; k++) { const hx = x + w * (0.08 + k * 0.15), hy = y + h * 0.14; g.fillStyle = r.chance(0.4) ? r.pick(BRIGHT) : r.pick(['#E9DCC0', '#8C9AAE', '#B07A6A', '#F3F0E6']); g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + w * 0.06, hy + h * 0.04); g.lineTo(hx + w * 0.05, hy + h * 0.3); g.lineTo(hx - w * 0.05, hy + h * 0.3); g.lineTo(hx - w * 0.06, hy + h * 0.04); g.fill(); } break; } // hanging shirts and blouses
    }
  }
  // counter: wood or glass, with a person behind it sometimes
  const cy = y + h * 0.66;
  if (r.chance(0.55)) { g.fillStyle = '#2A2420'; g.beginPath(); g.arc(x + w * (0.3 + r() * 0.4), cy - h * 0.12, h * 0.05, 0, 7); g.fill(); g.fillRect(x + w * 0.45 - h * 0.05, cy - h * 0.08, h * 0.1, h * 0.09); }
  const glassCounter = kind === 'sweets' || kind === 'chemist' || kind === 'irani';
  g.fillStyle = glassCounter ? 'rgba(160,190,190,0.55)' : '#5A3E28'; g.fillRect(x + w * 0.05, cy, w * 0.9, h * 0.34); g.fillStyle = glassCounter ? '#C9D6D2' : '#7A5A3A'; g.fillRect(x + w * 0.04, cy - 3, w * 0.92, 4);
  if (glassCounter) for (let i = 0; i < 6; i++) { g.fillStyle = r.pick(['#E9C98A', '#D9A15A', '#E9E4D6', '#9C5A2E']); g.fillRect(x + w * (0.08 + i * 0.14), cy + h * 0.12, w * 0.1, h * 0.06); }
  if (D) { D.fillStyle = '#7A7A7A'; D.fillRect(x + w * 0.05, cy, w * 0.9, h * 0.34); }
  // the light itself: a tube on the back wall or a bare bulb hanging
  if (tube) { g.fillStyle = '#F4FBF6'; g.fillRect(x + w * 0.3, y + h * 0.08, w * 0.4, 3); } else { g.strokeStyle = '#2A2420'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h * 0.1); g.stroke(); g.fillStyle = '#FFE6B0'; g.beginPath(); g.arc(x + w / 2, y + h * 0.11, 3, 0, 7); g.fill(); }
  // a calendar or framed picture of a deity on the back wall
  if (r.chance(0.6)) { g.fillStyle = r.pick(['#D7261E', '#F7A823', '#1F6E9C']); g.fillRect(x + w * (0.78 + r() * 0.1), y + h * 0.15, w * 0.08, h * 0.12); g.fillStyle = '#F3F0E6'; g.fillRect(x + w * (0.8 + r() * 0.06), y + h * 0.19, w * 0.04, h * 0.06); }
  g.restore();
  // emissive: the interior seen lit = albedo tinted by the light, brightest near the source, dimmer low down
  if (gl) {
    gl.save(); gl.beginPath(); gl.rect(x, y, w, h); gl.clip();
    const lg = gl.createLinearGradient(0, y, 0, y + h); lg.addColorStop(0, mix(lightC, '#000000', 0.25)); lg.addColorStop(0.65, mix(lightC, '#000000', 0.6)); lg.addColorStop(1, mix(lightC, '#000000', 0.85));
    gl.globalCompositeOperation = 'source-over'; gl.drawImage(g.canvas, x, y, w, h, x, y, w, h); gl.globalCompositeOperation = 'multiply'; gl.fillStyle = lg; gl.fillRect(x, y, w, h); gl.globalCompositeOperation = 'source-over';
    if (tube) { gl.fillStyle = '#FFFFFF'; gl.fillRect(x + w * 0.3, y + h * 0.08, w * 0.4, 3); } else { gl.fillStyle = '#FFF2D0'; gl.beginPath(); gl.arc(x + w / 2, y + h * 0.11, 3.5, 0, 7); gl.fill(); }
    gl.restore();
  }
  return { kind, light: lightC };
}
