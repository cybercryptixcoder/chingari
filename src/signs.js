// Hand-painted shop signs and cinema hoardings, drawn in code with
// period lettering (Devanagari, Gujarati, English), paint wobble and wear.
import { rng } from './util.js';

export const FONTS = ['Yatra One', 'Rozha One', 'Teko', 'Alfa Slab One', 'Mukta Vaani'];
const NAMES = [
  ['Laxmi Vilas', 'लक्ष्मी विलास', 'Pure Veg Hotel'], ['Kohinoor Stores', 'कोहिनूर स्टोर्स', 'Provisions & Grain'],
  ['Bombay Tailors', 'बॉम्बे टेलर्स', 'Suits · Safari · Shirts'], ['New Empire Café', 'न्यू एम्पायर कैफे', 'Bun Maska · Chai · Kheema'],
  ['Ganesh Electricals', 'गणेश इलेक्ट्रिकल्स', 'Fans · Bulbs · Repairs'], ['Sai Darshan Lodge', 'साई दर्शन लॉज', 'Rooms Available'],
  ['Shree Krishna Sweets', 'श्री कृष्ण मिठाई', 'Pedha · Barfi · Farsan'], ['Ratna Hair Cutting Saloon', 'रत्न केश कर्तनालय', 'A/C'],
  ['Mahalaxmi Chemists', 'महालक्ष्मी केमिस्ट', '24 Hours'], ['Patel Brothers', 'પટેલ બ્રધર્સ', 'Cloth Merchants'],
  ['Hind Radio House', 'हिंद रेडियो हाउस', 'Transistors · Cassettes'], ['Diamond Watch Co.', 'डायमंड वॉच कं.', 'Repairs Done Here'],
  ['Shanti Bhuvan', 'शांति भुवन', 'Udupi Restaurant'], ['Modern Optical', 'मॉडर्न ऑप्टिकल', 'Eyes Tested Free'],
  ['Jai Hind Cycle Mart', 'जय हिंद सायकल मार्ट', 'Cycles on Hire'], ['Mehta Jewellers', 'મહેતા જ્વેલર્સ', 'Gold · Silver'],
  ['Sagar Pan House', 'सागर पान हाउस', 'Meetha · Saada'], ['Star Photo Studio', 'स्टार फोटो स्टूडियो', 'Passport Photos'],
  ['Universal Book Depot', 'युनिव्हर्सल बुक डेपो', 'School Books'], ['Taj Gramophone', 'ताज ग्रामोफोन', 'LP · EP · 78'],
  ['Annapurna Bhojanalay', 'अन्नपूर्णा भोजनालय', 'Thali Rs. 6'], ['Rex Typewriters', 'रेक्स टाइपराइटर्स', 'Sales & Service'],
  ['Kamat Hardware', 'कामत हार्डवेयर', 'Paints · Pipes · Tools'], ['Bharat Steel Utensils', 'भारत स्टील', 'Wholesale'],
];
const PALETTES = [
  ['#c8231c', '#ffd23a', '#1a1a1a'], ['#1d4fa0', '#ffffff', '#f2c230'], ['#f4d03f', '#b0161c', '#1a1a1a'],
  ['#0f6b45', '#fff3c4', '#e8b52a'], ['#ffffff', '#c41f2a', '#1b3d8f'], ['#1a1a1a', '#f6d24a', '#e23b2b'],
  ['#8b1e3f', '#ffe9a8', '#ffffff'], ['#f08a24', '#1a1a1a', '#ffffff'],
];
const FILMS = [['Raat Ka Raja', 'रात का राजा'], ['Lohe Ka Dil', 'लोहे का दिल'], ['Samundar Ki Kasam', 'समुंदर की कसम'],
  ['Chingari Express', 'चिंगारी एक्सप्रेस'], ['Do Dushman', 'दो दुश्मन'], ['Bijli Gire', 'बिजली गिरे']];

// Draw text with a hand-painted look: drop shadow, outline, slight wobble.
function painted(g, text, x, y, size, font, fill, shadow, r, maxW) {
  g.font = `${size}px "${font}", sans-serif`;
  let w = g.measureText(text).width;
  if (w > maxW) { size *= maxW / w; g.font = `${size}px "${font}", sans-serif`; w = maxW; }
  let cx = x - w / 2;
  for (const ch of text) {
    const cw = g.measureText(ch).width;
    g.save(); g.translate(cx + cw / 2, y + (r() - 0.5) * size * 0.04); g.rotate((r() - 0.5) * 0.04);
    g.fillStyle = shadow; g.fillText(ch, size * 0.05, size * 0.06);
    g.lineWidth = size * 0.06; g.strokeStyle = shadow; g.strokeText(ch, 0, 0);
    g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore(); cx += cw;
  }
}
function wear(g, x, y, w, h, r, amt = 1) {
  for (let i = 0; i < 260 * amt; i++) { g.fillStyle = `rgba(${60 + r() * 40},${50 + r() * 30},${40},${r() * 0.3})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2); }
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(50,40,30,${0.25 * amt})`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  for (let i = 0; i < 6 * amt; i++) { g.fillStyle = `rgba(70,55,40,${r() * 0.25})`; g.fillRect(x + r() * w, y, 1 + r() * 3, h * (0.3 + r() * 0.7)); } // rust runs
}

// A shop fascia board into (x,y,w,h) of g.
export function drawShopSign(g, x, y, w, h, seed) {
  const r = rng(seed), [bg, fg, ac] = PALETTES[Math.floor(r() * PALETTES.length)], n = NAMES[Math.floor(r() * NAMES.length)];
  g.fillStyle = bg; g.fillRect(x, y, w, h);
  g.strokeStyle = ac; g.lineWidth = h * 0.05; g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h - h * 0.12);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const local = n[1], eng = n[0];
  const layout = r();
  if (layout < 0.5) {
    painted(g, local, x + w / 2, y + h * 0.34, h * 0.42, r() < 0.5 ? 'Yatra One' : 'Rozha One', fg, 'rgba(0,0,0,0.55)', r, w * 0.9);
    painted(g, eng.toUpperCase(), x + w / 2, y + h * 0.74, h * 0.30, r() < 0.5 ? 'Alfa Slab One' : 'Teko', ac, 'rgba(0,0,0,0.5)', r, w * 0.85);
  } else {
    painted(g, eng.toUpperCase(), x + w / 2, y + h * 0.38, h * 0.44, r() < 0.5 ? 'Alfa Slab One' : 'Teko', fg, 'rgba(0,0,0,0.55)', r, w * 0.9);
    painted(g, local + '  ·  ' + n[2], x + w / 2, y + h * 0.77, h * 0.24, 'Yatra One', ac, 'rgba(0,0,0,0.45)', r, w * 0.9);
  }
  wear(g, x, y, w, h, r, 0.6 + r());
}

// Big cinema hoarding: an invented film, painted portrait shapes and title.
export function drawHoarding(g, x, y, w, h, seed) {
  const r = rng(seed), f = FILMS[Math.floor(r() * FILMS.length)];
  const hue = r() * 360, gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, `hsl(${hue},80%,45%)`); gr.addColorStop(0.55, `hsl(${(hue + 40) % 360},85%,25%)`); gr.addColorStop(1, `hsl(${(hue + 200) % 360},70%,15%)`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  // rays behind the hero
  g.save(); g.globalAlpha = 0.18; g.fillStyle = '#ffe9b0';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; g.beginPath(); g.moveTo(x + w * 0.3, y + h * 0.45); g.lineTo(x + w * 0.3 + Math.cos(a) * w, y + h * 0.45 + Math.sin(a) * w); g.lineTo(x + w * 0.3 + Math.cos(a + 0.12) * w, y + h * 0.45 + Math.sin(a + 0.12) * w); g.fill(); }
  g.restore();
  // stylised painted faces (ovals with dramatic two-tone light)
  const face = (cx, cy, s, skin) => {
    g.fillStyle = '#1a0f0a'; g.beginPath(); g.ellipse(cx, cy - s * 0.25, s * 0.62, s * 0.55, 0, 0, 7); g.fill(); // hair
    const fg = g.createLinearGradient(cx - s, cy, cx + s, cy); fg.addColorStop(0, skin); fg.addColorStop(1, '#5a2a18');
    g.fillStyle = fg; g.beginPath(); g.ellipse(cx, cy, s * 0.48, s * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0f0a'; g.fillRect(cx - s * 0.28, cy - s * 0.12, s * 0.18, s * 0.05); g.fillRect(cx + s * 0.1, cy - s * 0.12, s * 0.18, s * 0.05);
    g.fillStyle = '#7a1a1a'; g.fillRect(cx - s * 0.13, cy + s * 0.3, s * 0.26, s * 0.05);
    g.fillStyle = '#2a1810'; g.beginPath(); g.moveTo(cx - s * 0.6, cy + s * 1.6); g.quadraticCurveTo(cx, cy + s * 0.55, cx + s * 0.6, cy + s * 1.6); g.fill();
  };
  face(x + w * 0.27, y + h * 0.42, h * 0.34, '#e0a070');
  face(x + w * 0.52, y + h * 0.5, h * 0.24, '#f0b88a');
  face(x + w * 0.12, y + h * 0.62, h * 0.18, '#d09060');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  painted(g, f[1], x + w * 0.74, y + h * 0.36, h * 0.2, 'Yatra One', '#ffe14a', '#3a0a0a', r, w * 0.46);
  painted(g, f[0].toUpperCase(), x + w * 0.74, y + h * 0.6, h * 0.12, 'Alfa Slab One', '#ffffff', '#b0161c', r, w * 0.46);
  painted(g, 'DAILY 3 SHOWS · 3 · 6 · 9', x + w * 0.74, y + h * 0.82, h * 0.06, 'Teko', '#ffd23a', '#000', r, w * 0.4);
  wear(g, x, y, w, h, r, 1.4);
}
export function drawBusBoard(g, x, y, w, h, text) {
  g.fillStyle = '#111'; g.fillRect(x, y, w, h); g.fillStyle = '#ffe48a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${h * 0.7}px "Teko", sans-serif`; g.fillText(text, x + w / 2, y + h * 0.55);
}
