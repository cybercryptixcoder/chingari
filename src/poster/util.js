import * as THREE from 'three';
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
export const lerp = (a, b, t) => a + (b - a) * t;
// a chosen second colour for a side face: the same pigment mixed with a little umber and pushed slightly warmer,
// the way a sign painter mixes the shadow side rather than greying it
export function sideOf(hex, k = 0.78) {
  const c = new THREE.Color(hex), u = new THREE.Color(0x5a3020);
  const hsl = {}; c.getHSL(hsl); c.setHSL((hsl.h + 0.985) % 1, Math.min(1, hsl.s * 1.05), hsl.l * k); c.lerp(u, 0.12);
  return c.getHex();
}
export function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return c.getHex(); }
export function mixHex(a, b, t) { const c = new THREE.Color(a); c.lerp(new THREE.Color(b), t); return c.getHex(); }
// a hanging catenary between two points, as a list of points
export function sag(a, b, droop, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= droop * 4 * t * (1 - t); out.push(p); }
  return out;
}
