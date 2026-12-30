// Painted film-poster figures (head and shoulders), built from shapes.
// Technique copied from how the poster painters blocked a face in: a warm
// lit side, a hard-edged coloured shadow (blue, green, violet, crimson),
// a hot rim light along the shadow edge, then highlights on brow, nose and
// cheekbone. Figures are generic types (hero, heroine, villain, elder,
// comic), never likenesses of real actors.
import { makeCanvas } from './paint.js';

const SKIN = [['#F6C08E', '#D98A52'], ['#EFA977', '#C2703C'], ['#E09A64', '#AA5D2C'], ['#F3C9A0', '#D69565']];
export const RIM = { blue: ['#22408F', '#6FE0FF'], green: ['#16593F', '#8CFF9E'], violet: ['#4B2180', '#FF7BDA'], red: ['#7A1717', '#FFC04A'] };
const CLOTH = { hero: ['#F4F0E6', '#1F3FA6', '#D7261E', '#16120F'], heroine: ['#E5197A', '#F3731F', '#007C8C', '#D7261E'], villain: ['#16120F', '#3a2d22', '#6A2C91'], elder: ['#F4F0E6', '#C9962B'], comic: ['#F7A823', '#3DAA3A'] };

/** Head-and-shoulders figure centred on the face at (cx, cy); s = head height. */
export function face(g, cx, cy, s, type, r, o = {}) {
  const W = s * 2.4, H = s * 2.6, C = makeCanvas(W, H), f = C.getContext('2d');
  const ox = W / 2, oy = s * 1.05, flip = o.flip ? -1 : 1;
  const [lit, mid] = r.pick(SKIN);
  const [shadow, rim] = RIM[o.rim || (type === 'villain' ? 'green' : r.pick(['blue', 'violet', 'red']))];
  const fem = type === 'heroine';
  const fw = s * (fem ? 0.62 : 0.7), fh = s * 0.9;
  const hair = type === 'elder' ? '#d9d3c9' : '#150d0b';
  const cloth = r.pick(CLOTH[type] || CLOTH.hero);
  f.save(); f.translate(ox, oy); f.scale(flip, 1); f.rotate(o.tilt ?? (r() - 0.5) * 0.16);

  // --- shoulders and clothes ------------------------------------------
  const sy = fh * 0.62;
  f.fillStyle = cloth;
  f.beginPath(); f.moveTo(-fw * 1.25, H); f.lineTo(-fw * 1.2, sy + fh * 0.35); f.quadraticCurveTo(-fw * 1.0, sy + fh * 0.05, -fw * 0.3, sy);
  f.lineTo(fw * 0.3, sy); f.quadraticCurveTo(fw * 1.0, sy + fh * 0.05, fw * 1.2, sy + fh * 0.35); f.lineTo(fw * 1.25, H); f.closePath(); f.fill();
  // cloth shading: the same coloured shadow as the face
  f.save(); f.clip(); f.fillStyle = shadow; f.globalAlpha = 0.55; f.fillRect(fw * 0.2, sy - fh, fw * 2, H); f.restore();
  if (fem) { // sari pallu across one shoulder with a gold border
    f.fillStyle = r.pick(['#FFD21F', '#E5197A', '#3DAA3A', '#F3731F']); f.beginPath(); f.moveTo(-fw * 1.1, sy + fh * 0.2); f.lineTo(-fw * 0.2, sy + fh * 0.05); f.lineTo(fw * 0.7, H); f.lineTo(-fw * 0.4, H); f.fill();
    f.strokeStyle = '#C9962B'; f.lineWidth = fw * 0.05; f.beginPath(); f.moveTo(-fw * 0.2, sy + fh * 0.05); f.lineTo(fw * 0.7, H); f.stroke();
  } else { // big 1970s-80s collar, open neck
    f.fillStyle = cloth === '#16120F' ? '#F4F0E6' : '#fffaf0'; f.globalAlpha = cloth === '#F4F0E6' ? 0.0 : 1;
    for (const sd of [-1, 1]) { f.beginPath(); f.moveTo(sd * fw * 0.18, sy - fh * 0.02); f.lineTo(sd * fw * 0.75, sy + fh * 0.12); f.lineTo(sd * fw * 0.32, sy + fh * 0.45); f.closePath(); f.fill(); }
    f.globalAlpha = 1;
    f.strokeStyle = 'rgba(0,0,0,0.35)'; f.lineWidth = fw * 0.02;
    for (const sd of [-1, 1]) { f.beginPath(); f.moveTo(sd * fw * 0.18, sy - fh * 0.02); f.lineTo(sd * fw * 0.75, sy + fh * 0.12); f.lineTo(sd * fw * 0.32, sy + fh * 0.45); f.stroke(); }
  }
  // neck with open V of chest
  f.fillStyle = mid; f.beginPath(); f.moveTo(-fw * 0.24, fh * 0.25); f.lineTo(fw * 0.24, fh * 0.25); f.lineTo(fw * 0.22, sy); f.lineTo(0, sy + fh * (fem ? 0.18 : 0.34)); f.lineTo(-fw * 0.22, sy); f.closePath(); f.fill();
  f.fillStyle = shadow; f.globalAlpha = 0.8; f.beginPath(); f.moveTo(-fw * 0.24, fh * 0.3); f.lineTo(fw * 0.24, fh * 0.3); f.lineTo(fw * 0.22, fh * 0.48); f.quadraticCurveTo(0, fh * 0.56, -fw * 0.22, fh * 0.42); f.closePath(); f.fill(); f.globalAlpha = 1;
  if (!fem && r.chance(0.5)) { f.strokeStyle = '#C9962B'; f.lineWidth = fw * 0.025; f.beginPath(); f.arc(0, sy - fh * 0.05, fw * 0.26, 0.5, 2.6); f.stroke(); } // gold chain

  // --- heroine's hair falls behind the face ---------------------------
  if (fem) {
    f.fillStyle = hair; f.beginPath(); f.moveTo(-fw * 0.5, -fh * 0.3);
    f.bezierCurveTo(-fw * 0.95, fh * 0.1, -fw * 0.9, fh * 0.6, -fw * 0.7, fh * 0.9); f.lineTo(fw * 0.7, fh * 0.9);
    f.bezierCurveTo(fw * 0.9, fh * 0.6, fw * 0.95, fh * 0.1, fw * 0.5, -fh * 0.3); f.closePath(); f.fill();
  }
  // --- face -------------------------------------------------------------
  const facePath = () => {
    f.beginPath(); f.moveTo(0, -fh * 0.52);
    f.bezierCurveTo(fw * 0.52, -fh * 0.52, fw * 0.54, -fh * 0.05, fw * 0.46, fh * 0.12);
    f.bezierCurveTo(fw * 0.4, fh * 0.32, fw * (fem ? 0.2 : 0.28), fh * 0.5, 0, fh * 0.52);
    f.bezierCurveTo(-fw * (fem ? 0.2 : 0.28), fh * 0.5, -fw * 0.4, fh * 0.32, -fw * 0.46, fh * 0.12);
    f.bezierCurveTo(-fw * 0.54, -fh * 0.05, -fw * 0.52, -fh * 0.52, 0, -fh * 0.52); f.closePath();
  };
  // ears
  f.fillStyle = mid; for (const sd of [-1, 1]) { f.beginPath(); f.ellipse(sd * fw * 0.48, fh * 0.02, fw * 0.07, fh * 0.11, 0, 0, 7); f.fill(); }
  facePath(); f.fillStyle = mid; f.fill();
  f.save(); facePath(); f.clip();
  // lit side: soft warm light from the left
  const L = f.createRadialGradient(-fw * 0.25, -fh * 0.15, 0, -fw * 0.25, -fh * 0.15, fw * 0.6);
  L.addColorStop(0, lit); L.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = L; f.fillRect(-fw, -fh, fw * 2, fh * 2);
  // hard-edged coloured shadow: follows the brow, down the nose, round the cheek
  f.fillStyle = shadow;
  f.beginPath(); f.moveTo(fw * 0.12, -fh * 0.6); f.bezierCurveTo(fw * 0.05, -fh * 0.25, fw * 0.02, -fh * 0.05, fw * 0.1, fh * 0.12);
  f.bezierCurveTo(fw * 0.2, fh * 0.28, fw * 0.05, fh * 0.45, -fw * 0.05, fh * 0.6); f.lineTo(fw, fh); f.lineTo(fw, -fh); f.closePath(); f.fill();
  // half-tone band between light and shadow
  f.globalAlpha = 0.5; f.strokeStyle = mix2(mid, shadow); f.lineWidth = fw * 0.1;
  f.beginPath(); f.moveTo(fw * 0.07, -fh * 0.6); f.bezierCurveTo(0, -fh * 0.25, -fw * 0.03, -fh * 0.05, fw * 0.05, fh * 0.12); f.bezierCurveTo(fw * 0.15, fh * 0.28, 0, fh * 0.45, -fw * 0.1, fh * 0.6); f.stroke(); f.globalAlpha = 1;
  // rim light
  f.strokeStyle = rim; f.lineWidth = fw * 0.055; f.beginPath(); f.ellipse(fw * 0.04, 0, fw * 0.48, fh * 0.52, 0, -1.25, 1.15); f.stroke();
  // highlights on forehead, nose bridge, cheekbone, chin
  for (const [hx, hy, rx, ry, a] of [[-0.15, -0.3, 0.16, 0.07, 0.22], [-0.02, 0.02, 0.022, 0.11, 0.35], [-0.27, 0.1, 0.1, 0.05, 0.25], [-0.06, 0.43, 0.06, 0.025, 0.2]]) {
    const hg = f.createRadialGradient(fw * hx, fh * hy, 0, fw * hx, fh * hy, fw * rx * 1.4); hg.addColorStop(0, `rgba(255,240,215,${a})`); hg.addColorStop(1, 'rgba(255,240,215,0)');
    f.save(); f.translate(fw * hx, fh * hy); f.scale(1, ry / rx); f.translate(-fw * hx, -fh * hy); f.fillStyle = hg; f.beginPath(); f.arc(fw * hx, fh * hy, fw * rx * 1.4, 0, 7); f.fill(); f.restore();
  }
  f.restore();

  // eyes
  const ey = -fh * 0.06, ex = fw * 0.2, eyeW = fw * (fem ? 0.14 : 0.115);
  for (const sd of [-1, 1]) {
    const x = sd * ex;
    f.fillStyle = sd > 0 ? mix2('#ece4dc', shadow) : '#fbf3ea';
    f.beginPath(); f.moveTo(x - eyeW, ey); f.quadraticCurveTo(x, ey - eyeW * 0.7, x + eyeW, ey); f.quadraticCurveTo(x, ey + eyeW * 0.45, x - eyeW, ey); f.fill();
    f.save(); f.clip();
    f.fillStyle = '#3a1c0c'; f.beginPath(); f.arc(x + (o.look ?? 0.2) * eyeW, ey - eyeW * 0.05, eyeW * 0.42, 0, 7); f.fill();
    f.fillStyle = '#0c0503'; f.beginPath(); f.arc(x + (o.look ?? 0.2) * eyeW, ey - eyeW * 0.05, eyeW * 0.2, 0, 7); f.fill();
    f.restore();
    f.fillStyle = '#fff'; f.beginPath(); f.arc(x + (o.look ?? 0.2) * eyeW - eyeW * 0.15, ey - eyeW * 0.18, eyeW * 0.09, 0, 7); f.fill();
    f.strokeStyle = '#140806'; f.lineCap = 'round'; f.lineWidth = fw * (fem ? 0.035 : 0.022);
    f.beginPath(); f.moveTo(x - eyeW * 1.1, ey + eyeW * 0.05); f.quadraticCurveTo(x, ey - eyeW * 0.85, x + eyeW * 1.2, ey - eyeW * 0.15); f.stroke(); // lid + kajal
    if (fem) { f.beginPath(); f.moveTo(x + sd * eyeW * 1.0, ey - eyeW * 0.1); f.lineTo(x + sd * eyeW * 1.45, ey - eyeW * 0.4); f.stroke(); } // winged liner
    f.lineWidth = fw * (fem ? 0.022 : 0.045); f.strokeStyle = type === 'elder' ? '#9a948c' : '#150d0b';
    const lift = type === 'villain' ? sd * eyeW * 0.5 : 0;
    f.beginPath(); f.moveTo(x - sd * eyeW * 1.1, ey - eyeW * 1.15 - lift); f.quadraticCurveTo(x, ey - eyeW * (fem ? 1.9 : 1.6), x + sd * eyeW * 1.2, ey - eyeW * 1.25 + lift * 0.3); f.stroke(); // brow
  }
  // nose
  f.fillStyle = 'rgba(60,20,8,0.5)'; f.beginPath(); f.moveTo(fw * 0.04, fh * 0.17); f.quadraticCurveTo(fw * 0.1, fh * 0.21, fw * 0.02, fh * 0.23); f.quadraticCurveTo(-fw * 0.07, fh * 0.21, -fw * 0.08, fh * 0.18); f.quadraticCurveTo(-fw * 0.02, fh * 0.2, fw * 0.04, fh * 0.17); f.fill();
  // mouth
  const my = fh * 0.33, mw = fw * (fem ? 0.14 : 0.16);
  f.fillStyle = fem ? '#C8102E' : '#8f3d2b';
  f.beginPath(); f.moveTo(-mw, my); f.quadraticCurveTo(-mw * 0.3, my - fw * 0.05, 0, my - fw * 0.025); f.quadraticCurveTo(mw * 0.3, my - fw * 0.05, mw, my); f.quadraticCurveTo(0, my + fw * (fem ? 0.09 : 0.05), -mw, my); f.fill();
  f.strokeStyle = 'rgba(40,8,4,0.7)'; f.lineWidth = fw * 0.012; f.beginPath(); f.moveTo(-mw, my); f.quadraticCurveTo(0, my + fw * 0.01, mw, my); f.stroke();
  if (type === 'villain') { f.fillStyle = '#f2ead8'; f.fillRect(-mw * 0.5, my - fw * 0.005, mw, fw * 0.02); }
  if (fem) { f.fillStyle = 'rgba(255,255,255,0.5)'; f.beginPath(); f.ellipse(-mw * 0.3, my + fw * 0.025, mw * 0.25, fw * 0.012, 0, 0, 7); f.fill(); }
  // moustache
  if (!fem && (type !== 'hero' || r.chance(0.55))) {
    f.fillStyle = hair; f.beginPath(); f.moveTo(-mw * 1.25, my + fw * 0.01); f.quadraticCurveTo(-mw * 0.5, my - fw * 0.11, 0, my - fw * 0.07); f.quadraticCurveTo(mw * 0.5, my - fw * 0.11, mw * 1.25, my + fw * 0.01); f.quadraticCurveTo(0, my - fw * 0.04, -mw * 1.25, my + fw * 0.01); f.fill();
  }
  if (type === 'villain' && r.chance(0.6)) { f.strokeStyle = '#5a1010'; f.lineWidth = fw * 0.02; f.beginPath(); f.moveTo(fw * 0.28, -fh * 0.25); f.lineTo(fw * 0.36, fh * 0.05); f.stroke(); } // scar

  // --- front hair --------------------------------------------------------
  f.fillStyle = hair;
  if (fem) {
    f.beginPath(); f.moveTo(0, -fh * 0.42);
    f.bezierCurveTo(-fw * 0.3, -fh * 0.45, -fw * 0.5, -fh * 0.2, -fw * 0.52, fh * 0.15);
    f.bezierCurveTo(-fw * 0.62, -fh * 0.3, -fw * 0.45, -fh * 0.68, 0, -fh * 0.66);
    f.bezierCurveTo(fw * 0.45, -fh * 0.68, fw * 0.62, -fh * 0.3, fw * 0.52, fh * 0.15);
    f.bezierCurveTo(fw * 0.5, -fh * 0.2, fw * 0.3, -fh * 0.45, 0, -fh * 0.42); f.fill();
    f.fillStyle = '#C8102E'; f.beginPath(); f.arc(0, -fh * 0.21, fw * 0.028, 0, 7); f.fill(); // bindi
    f.strokeStyle = '#C8102E'; f.lineWidth = fw * 0.02; f.beginPath(); f.moveTo(0, -fh * 0.42); f.lineTo(0, -fh * 0.6); f.stroke(); // sindoor parting
    f.fillStyle = '#E8B23A'; for (const sd of [-1, 1]) { f.beginPath(); f.arc(sd * fw * 0.5, fh * 0.17, fw * 0.045, 0, 7); f.fill(); f.beginPath(); f.arc(sd * fw * 0.5, fh * 0.26, fw * 0.03, 0, 7); f.fill(); }
  } else if (type !== 'villain' || r.chance(0.4)) {
    // 80s hero: puffed, side-parted, covering the ears, with sideburns
    f.beginPath(); f.moveTo(-fw * 0.5, fh * 0.05);
    f.bezierCurveTo(-fw * 0.6, -fh * 0.35, -fw * 0.45, -fh * 0.75, fw * 0.02, -fh * 0.76);
    f.bezierCurveTo(fw * 0.5, -fh * 0.77, fw * 0.64, -fh * 0.4, fw * 0.5, fh * 0.05);
    f.lineTo(fw * 0.44, fh * 0.06); f.bezierCurveTo(fw * 0.44, -fh * 0.22, fw * 0.3, -fh * 0.38, fw * 0.1, -fh * 0.4);
    f.bezierCurveTo(-fw * 0.05, -fh * 0.33, -fw * 0.3, -fh * 0.45, -fw * 0.44, -fh * 0.2);
    f.lineTo(-fw * 0.44, fh * 0.06); f.closePath(); f.fill();
  } else { // villain: receding, slicked
    f.beginPath(); f.moveTo(-fw * 0.48, -fh * 0.05); f.quadraticCurveTo(-fw * 0.5, -fh * 0.55, -fw * 0.1, -fh * 0.58); f.lineTo(-fw * 0.25, -fh * 0.38); f.quadraticCurveTo(-fw * 0.42, -fh * 0.3, -fw * 0.44, -fh * 0.05); f.fill();
    f.beginPath(); f.moveTo(fw * 0.48, -fh * 0.05); f.quadraticCurveTo(fw * 0.5, -fh * 0.55, fw * 0.1, -fh * 0.58); f.lineTo(fw * 0.25, -fh * 0.38); f.quadraticCurveTo(fw * 0.42, -fh * 0.3, fw * 0.44, -fh * 0.05); f.fill();
  }
  // hair sheen in the rim colour, as short strokes
  f.strokeStyle = rim; f.lineCap = 'round'; f.globalAlpha = 0.6;
  for (let i = 0; i < 9; i++) { f.lineWidth = fw * (0.012 + r() * 0.02); const a = -2.7 + i * 0.16 + r() * 0.05, R = fw * (0.5 + r() * 0.1); f.beginPath(); f.arc(fw * 0.02, -fh * 0.15, R, a, a + 0.12); f.stroke(); }
  f.globalAlpha = 1;
  f.restore();
  brush(f, W, H, r, s);
  g.drawImage(C, cx - W / 2, cy - oy);
}
function mix2(a, b) { const p = (h) => { if (h.length === 4) h = '#' + h.slice(1).replace(/./g, '$&$&'); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }; const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round((v + B[i]) / 2).toString(16).padStart(2, '0')).join(''); }

// Brush texture over a layer (source-atop): short directional strokes.
export function brush(f, W, H, r, s) {
  f.save(); f.globalCompositeOperation = 'source-atop'; f.lineCap = 'round';
  const n = Math.floor(W * H / (s * s) * 140);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, len = s * (0.02 + r() * 0.06), a = -0.9 + r() * 0.5;
    f.strokeStyle = r() < 0.5 ? `rgba(255,240,220,${0.03 + r() * 0.05})` : `rgba(30,10,0,${0.03 + r() * 0.06})`;
    f.lineWidth = s * (0.008 + r() * 0.016); f.beginPath(); f.moveTo(x, y); f.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); f.stroke();
  }
  f.restore();
}
