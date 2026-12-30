// The tin-sign border drawn over the picture (docs/design/NORTH-STAR.md section 1): worn cream margin with chipped,
// rust-brown edges, a red band with a yellow twisted rope, thin yellow and ink lines, and teal medallions with yellow
// stars at the corners. Drawn once per resize on a 2D canvas laid over the 3D one.
import { rng } from './util.js';
export function drawFrame(cv) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  const u = W / 100, r = rng(42);
  const m = 2.6 * u, band = 2.4 * u, rad = 2.5 * u;
  // the plate: cream margin (only the margin is painted; the picture shows through the middle)
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, rad); g.rect(m + band + 0.5 * u, m + band + 0.5 * u, W - 2 * (m + band + 0.5 * u), H - 2 * (m + band + 0.5 * u)); g.clip('evenodd');
  g.fillStyle = '#E8DCC2'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(219,200,168,0.55)' : 'rgba(240,230,205,0.5)'; const x = r() * W, y = r() * H; g.beginPath(); g.ellipse(x, y, 2 + r() * 14, 2 + r() * 8, r() * 3, 0, 7); g.fill(); }
  // the red band with the rope
  g.fillStyle = '#C8321A'; g.fillRect(m, m, W - 2 * m, band); g.fillRect(m, H - m - band, W - 2 * m, band); g.fillRect(m, m, band, H - 2 * m); g.fillRect(W - m - band, m, band, H - 2 * m);
  const rope = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(L / (band * 0.62)), dx = (x1 - x0) / n, dy = (y1 - y0) / n, a = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const cx = x0 + dx * (i + 0.5), cy = y0 + dy * (i + 0.5);
      g.save(); g.translate(cx, cy); g.rotate(a + 0.6); g.fillStyle = '#F0B83A'; g.strokeStyle = '#2A1A14'; g.lineWidth = Math.max(1, u * 0.12);
      g.beginPath(); g.ellipse(0, 0, band * 0.38, band * 0.17, 0, 0, 7); g.fill(); g.stroke(); g.restore();
    }
  };
  const c = m + band / 2;
  rope(c + band, c, W - c - band, c); rope(c + band, H - c, W - c - band, H - c); rope(c, c + band, c, H - c - band); rope(W - c, c + band, W - c, H - c - band);
  g.restore();
  // inner lines
  const ins = m + band;
  g.strokeStyle = '#F2C14A'; g.lineWidth = 0.3 * u; g.strokeRect(ins + 0.15 * u, ins + 0.15 * u, W - 2 * ins - 0.3 * u, H - 2 * ins - 0.3 * u);
  g.strokeStyle = '#2A1A14'; g.lineWidth = 0.2 * u; g.strokeRect(ins + 0.4 * u, ins + 0.4 * u, W - 2 * ins - 0.8 * u, H - 2 * ins - 0.8 * u);
  g.strokeStyle = '#2A1A14'; g.lineWidth = 0.15 * u; g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  // corner medallions: teal squares with yellow stars, and little scrolls
  const star = (x, y, R) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.42 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); };
  for (const [x, y] of [[c, c], [W - c, c], [c, H - c], [W - c, H - c]]) {
    g.fillStyle = '#237A8E'; g.strokeStyle = '#2A1A14'; g.lineWidth = 0.15 * u;
    g.fillRect(x - band * 0.8, y - band * 0.8, band * 1.6, band * 1.6); g.strokeRect(x - band * 0.8, y - band * 0.8, band * 1.6, band * 1.6);
    g.fillStyle = '#E8B935'; star(x, y, band * 0.62);
  }
  // wear: chips along the edge showing rust, heavier at the corners and bottom; scuffs down the left edge
  for (let i = 0; i < 260; i++) {
    const side = Math.floor(r() * 4); let x, y; const t = r();
    const k = 0.4 + 0.6 * Math.pow(Math.abs(t - 0.5) * 2, 3);
    if (side === 0) { x = t * W; y = r() * m * 1.2; } else if (side === 1) { x = t * W; y = H - r() * m * 1.6; } else if (side === 2) { x = r() * m * 1.3; y = t * H; } else { x = W - r() * m * 1.2; y = t * H; }
    if (r() > k + (side === 1 ? 0.3 : 0)) continue;
    g.fillStyle = r() < 0.5 ? '#7A4A2A' : '#A0683A'; g.beginPath(); g.ellipse(x, y, 0.5 + r() * u * 0.7, 0.5 + r() * u * 0.45, r() * 3, 0, 7); g.fill();
  }
  // cut the rounded corners out
  g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.roundRect(0, 0, W, H, rad); g.fill(); g.globalCompositeOperation = 'source-over';
  return m + band + 0.6 * u;   // the inner picture's margin in pixels
}
