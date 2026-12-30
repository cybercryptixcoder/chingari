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
    this.board = document.createElement('canvas'); this.board.width = 1360; this.board.height = 800;
    this.ready = document.fonts.load('100px Modak').catch(() => {}).then(() => document.fonts.load('40px Teko').catch(() => {}))
      .then(() => { try { this.paintBoard(); } catch (e) { this.failed = true; } });
    this.sparks = []; this.sound = null; this.fired = {};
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
    const T = this.T, bw = W * 0.84, bh = bw * 800 / 1360, hangY = H * 0.24;
    const leftX = W / 2 - bw * 0.38, rightX = W / 2 + bw * 0.38;
    // where the board is: drop in with a bounce, sway, hang by the right chain, then fall
    let cx = W / 2, cy, rot = 0, chains = 2;
    if (T < 1.0) { const k = ease(T / 1.0); cy = -bh + (hangY + bh) * k + Math.sin(k * Math.PI) * H * 0.03; }
    else if (T < 3.0) { const s = T - 1.0; cy = hangY + Math.sin(s * 9) * Math.exp(-s * 2.2) * H * 0.02; rot = Math.sin(s * 5.5) * Math.exp(-s * 1.6) * 0.06; }
    else if (T < 3.9) {   // the left chain snaps: it swings down on the right one
      chains = 1; const s = T - 3.0; const a = Math.min(1.25, s * s * 4.5 + Math.sin(s * 14) * 0.03 * s) + (s < 0.15 ? Math.sin(s * 60) * 0.03 : 0);   // a jolt as the left chain lets go
      rot = a; const px = rightX, py = hangY - bh / 2;   // pivot at the right chain's hook
      const ox = cx - px, oy = 0 + bh / 2;
      cx = px + ox * Math.cos(a) - oy * Math.sin(a); cy = py + ox * Math.sin(a) + oy * Math.cos(a);
    } else {              // and the right one goes: it drops away through the picture
      chains = 0; const s = T - 3.9; rot = 1.25 + s * 1.6;
      const px = rightX, py = hangY - bh / 2, ox = W / 2 - px, oy = bh / 2;
      cx = px + ox * Math.cos(1.25) - oy * Math.sin(1.25) + s * W * 0.05; cy = py + ox * Math.sin(1.25) + oy * Math.cos(1.25) + 0.5 * 9.8 * s * s * H * 0.09;
    }
    // the sky the camera looks down through: two flat painted cloud strips and two high kites with tails; they rise out of
    // the top as the camera tilts down into the street
    const up = this.lookUp, sh = (1 - up) * H * 0.62;
    g.fillStyle = '#E8806A';
    for (const [cy0, x0, len] of [[0.46, 0.08, 0.55], [0.53, 0.45, 0.45]]) {
      const y = cy0 * H - sh; g.beginPath(); g.moveTo(x0 * W, y);
      for (let k = 0; k <= 20; k++) g.lineTo((x0 + len * k / 20) * W, y - Math.sin(k * 0.9) * H * 0.004 - H * 0.006 * Math.sin(k / 20 * Math.PI));
      for (let k = 20; k >= 0; k--) g.lineTo((x0 + len * k / 20) * W, y + H * 0.008 * Math.sin(k / 20 * Math.PI));
      g.fill();
    }
    for (const [kx, ky, c] of [[0.72, 0.5, '#4A2A6A'], [0.2, 0.62, '#C0251A']]) {
      const x = kx * W + Math.sin(T * 1.3 + kx * 9) * W * 0.01, y = ky * H - sh + Math.sin(T * 0.9 + kx) * H * 0.006, k = W * 0.03;
      g.save(); g.translate(x, y); g.rotate(Math.sin(T * 1.7 + kx) * 0.2);
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -k); g.lineTo(k * 0.7, 0); g.lineTo(0, k); g.lineTo(-k * 0.7, 0); g.fill();
      g.strokeStyle = '#2A1A14'; g.lineWidth = W * 0.002; g.stroke();
      g.strokeStyle = '#F2B632'; g.lineWidth = W * 0.004; g.beginPath(); g.moveTo(0, k);
      for (let j = 1; j < 8; j++) g.lineTo(Math.sin(T * 4 + j) * k * 0.25, k + j * k * 0.22); g.stroke();   // its tail
      g.restore();
      g.strokeStyle = 'rgba(42,26,20,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + k); g.quadraticCurveTo(x - W * 0.1, y + H * 0.2, x - W * 0.2, H + 10); g.stroke();
    }
    // sound cues, once each: the chains clink as it lands, the snap, the whoosh of the fall
    const S = this.sound; const cue = (name, at, fn) => { if (T >= at && !this.fired[name]) { this.fired[name] = 1; if (S && S.ok) fn(S); } };
    cue('clink', 0.95, (S) => S.clink()); cue('snap', 3.0, (S) => S.snap()); cue('snap2', 3.9, (S) => S.snap()); cue('whoosh', 4.0, (S) => S.whoosh());
    // the snap throws a burst of orange sparks from the broken link (it is called Chingari, after all)
    if (T >= 3.0 && !this.fired.sparks) { this.fired.sparks = 1; for (let k = 0; k < 18; k++) { const a = Math.random() * Math.PI * 2, v = W * (0.15 + Math.random() * 0.35); this.sparks.push({ x: leftX, y: hangY - bh / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - W * 0.1, life: 0.25 + Math.random() * 0.3 }); } }
    for (const p of this.sparks) {
      if (p.life <= 0) continue; const dtt = Math.min(0.05, dt); p.life -= dtt; p.x += p.vx * dtt; p.y += p.vy * dtt; p.vy += W * 1.2 * dtt;
      g.strokeStyle = p.life > 0.15 ? '#FFE07A' : '#FF9A2A'; g.lineWidth = W * 0.004; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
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
    for (const hx of [-bw * 0.38, bw * 0.38]) {   // the eye bolts the chains hang from
      g.strokeStyle = '#1E1614'; g.lineWidth = W * 0.008; g.beginPath(); g.arc(hx, -bh / 2 - W * 0.008, W * 0.012, 0, 7); g.stroke();
      g.strokeStyle = '#8C8A88'; g.lineWidth = W * 0.004; g.stroke();
    }
    g.restore();
  }
  paintBoard() {   // the game's title card, painted on a tin plate: a folded lip, corner screws bleeding rust, eye bolts, wear
    const g = this.board.getContext('2d'), BW = 1360, BH = 800, m = 40;
    g.fillStyle = '#6E6A64'; g.beginPath(); g.roundRect(0, 0, BW, BH, 18); g.fill();                     // the folded tin lip
    g.fillStyle = '#9A968E'; g.beginPath(); g.roundRect(6, 6, BW - 12, BH - 12, 14); g.fill();
    g.save(); g.translate(m, m); drawTitleCard(g, BW - 2 * m, BH - 2 * m); g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(14, BH - 14); g.lineTo(14, 14); g.lineTo(BW - 14, 14); g.stroke();   // pressed edge catching light
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(BW - 14, 14); g.lineTo(BW - 14, BH - 14); g.lineTo(14, BH - 14); g.stroke();
    for (const [x, y] of [[m / 2, m / 2], [BW - m / 2, m / 2], [m / 2, BH - m / 2], [BW - m / 2, BH - m / 2]]) {
      const rg = g.createRadialGradient(x, y + 10, 2, x, y + 30, 46); rg.addColorStop(0, 'rgba(138,74,42,0.75)'); rg.addColorStop(1, 'rgba(138,74,42,0)');
      g.fillStyle = rg; g.fillRect(x - 50, y - 20, 100, 110);                                                      // rust bleeding down from the screw
      g.fillStyle = '#B8B2A8'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#2A1A14'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(x - 7, y - 3); g.lineTo(x + 7, y + 3); g.stroke();
    }
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {   // chips and rust specks, thicker toward the edges
      const x = rnd() * BW, y = rnd() * BH, e = Math.min(x, BW - x, y, BH - y) / 200; if (rnd() < e) continue;
      g.fillStyle = rnd() < 0.5 ? 'rgba(122,74,42,0.8)' : 'rgba(232,220,194,0.7)'; g.beginPath(); g.ellipse(x, y, 1 + rnd() * 6, 1 + rnd() * 3.5, rnd() * 3, 0, 7); g.fill();
    }
    this.eyes = [0.38, 0.62].map((f) => f);   // eye bolts are drawn with the chains, at the hooks
  }
  chain(g, x0, y0, x1, y1, W) {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.floor(L / (W * 0.026))), a = Math.atan2(y1 - y0, x1 - x0);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n; g.save(); g.translate(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); g.rotate(a + (k % 2 ? Math.PI / 2 : 0));
      g.strokeStyle = '#1E1614'; g.lineWidth = W * 0.009; g.beginPath(); g.ellipse(0, 0, W * 0.016, W * 0.009, 0, 0, 7); g.stroke();   // heavy dark iron
      g.strokeStyle = k % 3 ? '#4A4440' : '#8A4A2A'; g.lineWidth = W * 0.0045; g.stroke(); g.restore();                                        // rust on every third link
    }
  }
}
