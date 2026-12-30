// The opening (his idea, Dec 30 09:48; his pick: keep the game's own Chingari board): the painted title board drops in
// on two chains, swings and settles, one chain snaps and it hangs by the other, then the second goes and it falls away
// down through the picture while the camera follows it from the evening sky down into the street.
// Tap or any key skips it. `?still` or `?nointro` leaves it out.
import { drawTitleCard } from '../design/ui.js';

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export class Intro {
  constructor(wrap) {
    this.cv = document.createElement('canvas'); wrap.appendChild(this.cv);
    Object.assign(this.cv.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' });
    this.board = document.createElement('canvas'); this.board.width = 1280; this.board.height = 720;
    this.ready = document.fonts.load('100px Modak').catch(() => {}).then(() => document.fonts.load('40px Teko').catch(() => {}))
      .then(() => { try { drawTitleCard(this.board.getContext('2d'), 1280, 720); } catch (e) { this.failed = true; } });
    this.T = 0; this.done = false; this.skipAt = Infinity; this.LEN = 5.6;
    const skip = () => { if (this.T < this.LEN) this.skipAt = Math.min(this.skipAt, this.T); };
    addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  }
  // how far the camera still looks up (0 = the poster view), for the caller to add to its pitch
  get lookUp() { return this.done ? 0 : 1 - ease((this.T - 0.9) / (this.LEN - 1.3)); }
  update(dt, W, H) {
    if (this.done) return;
    // a tap fast-forwards: time runs 6x from the moment of the tap
    this.T += dt * (this.T > this.skipAt ? 6 : 1);
    const cv = this.cv; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    if (this.T >= this.LEN) { this.done = true; cv.remove(); return; }
    if (this.failed) return;
    const T = this.T, bw = W * 0.8, bh = bw * 720 / 1280, hangY = H * 0.24;
    const leftX = W / 2 - bw * 0.38, rightX = W / 2 + bw * 0.38;
    // where the board is: drop in with a bounce, sway, hang by the right chain, then fall
    let cx = W / 2, cy, rot = 0, chains = 2;
    if (T < 1.0) { const k = ease(T / 1.0); cy = -bh + (hangY + bh) * k + Math.sin(k * Math.PI) * H * 0.03; }
    else if (T < 3.0) { const s = T - 1.0; cy = hangY + Math.sin(s * 9) * Math.exp(-s * 2.2) * H * 0.02; rot = Math.sin(s * 5.5) * Math.exp(-s * 1.6) * 0.06; }
    else if (T < 3.9) {   // the left chain snaps: it swings down on the right one
      chains = 1; const s = T - 3.0; const a = Math.min(1.25, s * s * 4.5 + Math.sin(s * 14) * 0.03 * s);
      rot = a; const px = rightX, py = hangY - bh / 2;   // pivot at the right chain's hook
      const ox = cx - px, oy = 0 + bh / 2;
      cx = px + ox * Math.cos(a) - oy * Math.sin(a); cy = py + ox * Math.sin(a) + oy * Math.cos(a);
    } else {              // and the right one goes: it drops away through the picture
      chains = 0; const s = T - 3.9; rot = 1.25 + s * 1.6;
      const px = rightX, py = hangY - bh / 2, ox = W / 2 - px, oy = bh / 2;
      cx = px + ox * Math.cos(1.25) - oy * Math.sin(1.25) + s * W * 0.05; cy = py + ox * Math.sin(1.25) + oy * Math.cos(1.25) + 0.5 * 9.8 * s * s * H * 0.09;
    }
    // chains: links of small rounded rings from the top edge to the board's hooks
    const hooks = [[-bw * 0.38, -bh / 2], [bw * 0.38, -bh / 2]].map(([x, y]) => [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    const anchors = [[leftX, 0], [rightX, 0]];
    for (let i = 0; i < 2; i++) {
      if (chains === 0 || (chains === 1 && i === 0)) {   // a snapped chain: a short end still swinging from the top
        if (T < 3.9 + 0.8 || i === 1) {
          const [ax] = anchors[i]; const len = H * 0.07, sw = Math.sin(T * 8 + i) * 0.4;
          this.chain(g, ax, 0, ax + Math.sin(sw) * len, Math.cos(sw) * len, W);
        }
        continue;
      }
      this.chain(g, anchors[i][0], 0, hooks[i][0], hooks[i][1], W);
    }
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.fillStyle = 'rgba(26,20,16,0.35)'; g.fillRect(-bw / 2 + W * 0.012, -bh / 2 + W * 0.014, bw, bh);   // its shadow on the picture
    g.drawImage(this.board, -bw / 2, -bh / 2, bw, bh);
    g.restore();
  }
  chain(g, x0, y0, x1, y1, W) {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.floor(L / (W * 0.018))), a = Math.atan2(y1 - y0, x1 - x0);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n; g.save(); g.translate(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); g.rotate(a + (k % 2 ? Math.PI / 2 : 0));
      g.strokeStyle = '#2A1A14'; g.lineWidth = W * 0.006; g.beginPath(); g.ellipse(0, 0, W * 0.011, W * 0.006, 0, 0, 7); g.stroke();
      g.strokeStyle = '#8C8A88'; g.lineWidth = W * 0.003; g.stroke(); g.restore();
    }
  }
}
