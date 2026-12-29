// Small painted emblems for boards: drawn from plain shapes, the way a board
// painter would rough them in with a flat brush.
import { makeCanvas } from './paint.js';
// Each icon is drawn on its own small layer so cut-outs (crescent, eye) never punch through the board.
export function icon(g0, kind, cx, cy, s, color, r) {
  const L = makeCanvas(s * 1.6, s * 1.6), g = L.getContext('2d');
  g.save(); g.translate(s * 0.8, s * 0.8); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  const u = s / 2;
  switch (kind) {
    case 'om': g.font = `${s * 0.8}px "Rozha One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ॐ', 0, u * 0.05); break;
    case 'crescent': g.beginPath(); g.arc(0, 0, u * 0.6, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(u * 0.25, -u * 0.12, u * 0.52, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; star(g, u * 0.35, -u * 0.05, u * 0.16); break;
    case 'kalash': g.beginPath(); g.ellipse(0, u * 0.18, u * 0.42, u * 0.36, 0, 0, 7); g.fill(); g.fillRect(-u * 0.18, -u * 0.3, u * 0.36, u * 0.2); for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(i * u * 0.13, -u * 0.42, u * 0.07, u * 0.2, i * 0.35, 0, 7); g.fill(); } g.beginPath(); g.arc(0, -u * 0.55, u * 0.13, 0, 7); g.fill(); break;
    case 'leaf': g.beginPath(); g.moveTo(-u * 0.55, u * 0.4); g.quadraticCurveTo(-u * 0.5, -u * 0.6, u * 0.55, -u * 0.5); g.quadraticCurveTo(u * 0.4, u * 0.5, -u * 0.55, u * 0.4); g.fill(); break;
    case 'diamond': g.beginPath(); g.moveTo(-u * 0.55, -u * 0.15); g.lineTo(-u * 0.3, -u * 0.45); g.lineTo(u * 0.3, -u * 0.45); g.lineTo(u * 0.55, -u * 0.15); g.lineTo(0, u * 0.55); g.closePath(); g.fill(); break;
    case 'cup': g.beginPath(); g.moveTo(-u * 0.4, -u * 0.25); g.lineTo(u * 0.3, -u * 0.25); g.lineTo(u * 0.2, u * 0.4); g.lineTo(-u * 0.3, u * 0.4); g.fill(); g.lineWidth = u * 0.1; g.beginPath(); g.arc(u * 0.38, u * 0.02, u * 0.16, -1.4, 1.4); g.stroke(); for (const d of [-0.2, 0, 0.2]) { g.beginPath(); g.moveTo(d * u, -u * 0.35); g.quadraticCurveTo(d * u + u * 0.1, -u * 0.5, d * u, -u * 0.65); g.stroke(); } break;
    case 'bolt': g.beginPath(); g.moveTo(u * 0.15, -u * 0.6); g.lineTo(-u * 0.35, u * 0.08); g.lineTo(-u * 0.02, u * 0.08); g.lineTo(-u * 0.15, u * 0.6); g.lineTo(u * 0.35, -u * 0.1); g.lineTo(u * 0.02, -u * 0.1); g.closePath(); g.fill(); break;
    case 'scissors': g.lineWidth = u * 0.1; for (const s2 of [-1, 1]) { g.beginPath(); g.arc(-u * 0.32, s2 * u * 0.25, u * 0.16, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-u * 0.18, s2 * u * 0.17); g.lineTo(u * 0.55, -s2 * u * 0.2); g.stroke(); } break;
    case 'cross': g.fillRect(-u * 0.15, -u * 0.5, u * 0.3, u); g.fillRect(-u * 0.5, -u * 0.15, u, u * 0.3); break;
    case 'eye': g.beginPath(); g.moveTo(-u * 0.6, 0); g.quadraticCurveTo(0, -u * 0.55, u * 0.6, 0); g.quadraticCurveTo(0, u * 0.55, -u * 0.6, 0); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, u * 0.2, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; break;
    case 'hand': g.fillRect(-u * 0.5, -u * 0.18, u * 0.5, u * 0.36); g.fillRect(0, -u * 0.18, u * 0.55, u * 0.12); g.fillRect(-u * 0.7, -u * 0.14, u * 0.18, u * 0.28); break;
    default: star(g, 0, 0, u * 0.55);
  }
  g.restore();
  g0.drawImage(L, cx - s * 0.8, cy - s * 0.8);
}
export function star(g, x, y, R, n = 5) {
  g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, rr = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
}
