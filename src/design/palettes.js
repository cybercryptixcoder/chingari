// Chingari colour system: the sign painter's enamel tins.
// Every colour in a board, hoarding or vehicle comes from here, so the whole
// street reads as painted by the same city of painters.

// Named enamels (synthetic enamel / "Asian Paints"-style tins of the period).
export const ENAMEL = {
  signalRed:   '#D7261E', // the loudest tin: names, borders, Horn OK Please
  postRed:     '#B3191B', // post boxes, BEST buses, deeper reds
  maroon:      '#7A1F2B', // old firms, jewellers, Fort-area boards
  kesari:      '#F3731F', // saffron: temples, sweets, Marathi boards
  marigold:    '#F7A823', // genda yellow-orange, flower stalls, film titles
  chromeYellow:'#FFD21F', // backgrounds that must be seen from a bus
  lemon:       '#F4E44A', // highlights, fresh boards
  raniPink:    '#E5197A', // film posters, sari shops, truck art
  peacock:     '#007C8C', // peacock blue-green, Irani cafés, truck art
  skyBlue:     '#4FA9DE', // shutters, chawl walls, cheap shopfront ground
  ultramarine: '#1F3FA6', // deep blue grounds, Gujarati trading firms
  prussian:    '#14285C', // darkest blue, shades and keylines
  parrot:      '#3DAA3A', // bright green, vegetables, mosque-area boards
  bottle:      '#0E5A36', // dark green grounds, chemists
  leaf:        '#7BC043', // light green accents
  violet:      '#6A2C91', // film posters, rare grounds
  chocolate:   '#5A3218', // wooden boards, shades
  ivory:       '#FFF4D6', // off-white grounds (never pure white on old boards)
  white:       '#FFFFFF', // fresh lettering, shine strokes
  lampBlack:   '#16120F', // lettering, outlines, taxi black
  aluminium:   '#B9BDBF', // silver paint on shutters, rails
  gold:        '#C9962B', // gold paint (ochre + bronze powder look)
};
const E = ENAMEL;

// Shop-board schemes. ground = board colour, letter = main name,
// shade = block shadow behind letters, key = outline / keyline,
// accent = second line, ribbons and ornaments.
// The rule: three loud colours that fight, held together by black or white.
export const BOARD_SCHEMES = [
  { name: 'Haldi',       ground: E.chromeYellow, letter: E.signalRed, shade: E.lampBlack, key: E.white,  accent: E.ultramarine },
  { name: 'Lal Pila',    ground: E.signalRed,    letter: E.chromeYellow, shade: E.lampBlack, key: E.white, accent: E.white },
  { name: 'Neela',       ground: E.ultramarine,  letter: E.white,     shade: E.signalRed, key: E.chromeYellow, accent: E.chromeYellow },
  { name: 'Hara',        ground: E.bottle,       letter: E.chromeYellow, shade: E.lampBlack, key: E.white, accent: E.ivory },
  { name: 'Kala',        ground: E.lampBlack,    letter: E.chromeYellow, shade: E.signalRed, key: E.white, accent: E.parrot },
  { name: 'Safed',       ground: E.ivory,        letter: E.signalRed, shade: E.prussian, key: E.lampBlack, accent: E.bottle },
  { name: 'Maroon Firm', ground: E.maroon,       letter: E.ivory,     shade: E.lampBlack, key: E.gold, accent: E.gold },
  { name: 'Kesari',      ground: E.kesari,       letter: E.white,     shade: E.maroon, key: E.lampBlack, accent: E.lampBlack },
  { name: 'Aasmani',     ground: E.skyBlue,      letter: E.white,     shade: E.prussian, key: E.signalRed, accent: E.signalRed },
  { name: 'Peacock',     ground: E.peacock,      letter: E.lemon,     shade: E.lampBlack, key: E.white, accent: E.raniPink },
  { name: 'Rani',        ground: E.raniPink,     letter: E.white,     shade: E.violet, key: E.chromeYellow, accent: E.chromeYellow },
  { name: 'Patel Bros',  ground: E.white,        letter: E.ultramarine, shade: E.signalRed, key: E.lampBlack, accent: E.signalRed },
];

// Film-title fills: vertical "split" gradients the poster painters loved.
export const TITLE_FILLS = [
  [E.lemon, E.marigold, E.signalRed],
  [E.white, E.chromeYellow, E.kesari],
  [E.leaf, E.parrot, E.bottle],
  [E.white, E.skyBlue, E.ultramarine],
  [E.chromeYellow, E.raniPink, E.violet],
];

// Truck-art set (Bombay-Pune goods carriers, Tata/Ashok Leyland bodies).
export const TRUCK = [E.signalRed, E.chromeYellow, E.parrot, E.raniPink, E.peacock, E.kesari, E.white, E.lampBlack, E.ultramarine];

// District moods (weights over schemes) used by pickScheme(district).
export const DISTRICTS = {
  kalbadevi: { label: 'Kalbadevi / Bhuleshwar (Gujarati trade)', schemes: ['Haldi', 'Patel Bros', 'Neela', 'Lal Pila', 'Maroon Firm'], scripts: ['gu', 'deva', 'en'] },
  girgaon:   { label: 'Girgaon / Dadar (Marathi chawls)',          schemes: ['Kesari', 'Aasmani', 'Safed', 'Haldi', 'Neela'],        scripts: ['deva', 'en'] },
  bhendi:    { label: 'Mohammed Ali Road / Bhendi Bazaar',          schemes: ['Hara', 'Peacock', 'Safed', 'Kala'],                    scripts: ['ur', 'en', 'deva'] },
  fort:      { label: 'Fort / Kala Ghoda (old firms)',              schemes: ['Maroon Firm', 'Safed', 'Kala', 'Hara'],               scripts: ['en', 'deva'] },
  lamington: { label: 'Lamington Rd / Grant Rd (cinemas, radios)',  schemes: ['Rani', 'Kala', 'Lal Pila', 'Peacock', 'Neela'],        scripts: ['en', 'deva'] },
  // Added for the real-map street (see docs/design/MAP.md). `shops` borrows shop pools.
  colaba:    { label: 'Colaba Causeway (tourists, Irani cafés, arcades)', schemes: ['Safed', 'Maroon Firm', 'Kala', 'Peacock', 'Haldi'], scripts: ['en', 'deva'], shops: ['fort', 'lamington'] },
  marine:    { label: 'Marine Drive / Churchgate (Art Deco seafront)',  schemes: ['Safed', 'Kala', 'Maroon Firm', 'Aasmani'],        scripts: ['en'], shops: ['fort'] },
  parel:     { label: 'Parel / Lalbaug (Girangaon mills)',              schemes: ['Kesari', 'Safed', 'Lal Pila', 'Aasmani', 'Hara'],    scripts: ['deva', 'en'], shops: ['girgaon'] },
  dadar:     { label: 'Dadar (Marathi middle class, markets)',          schemes: ['Kesari', 'Haldi', 'Neela', 'Aasmani', 'Safed'],      scripts: ['deva', 'en'], shops: ['girgaon', 'lamington'] },
  bandra:    { label: 'Bandra (Hill Road, Catholic villages)',          schemes: ['Safed', 'Aasmani', 'Peacock', 'Hara', 'Maroon Firm'], scripts: ['en', 'deva'], shops: ['fort', 'lamington'] },
};
export function pickScheme(r, district) {
  const d = DISTRICTS[district];
  const pool = d ? BOARD_SCHEMES.filter((s) => d.schemes.includes(s.name)) : BOARD_SCHEMES;
  return r.pick(pool);
}

// Colour maths shared by the wear and light passes.
export function hexToRgb(h) { let x = h.slice(1); if (x.length === 3) x = x.replace(/./g, '$&$&'); const n = parseInt(x.slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function rgbToHex([r, g, b]) { return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); }
// Sun fading: reds and pinks go chalky toward salmon, blues toward grey-blue,
// everything drifts toward the colour of dust (#E8DCC4).
export function sunFade(hex, t) {
  const [r, g, b] = hexToRgb(hex);
  const red = r > g + 40 && r > b + 40; // reds bleach fastest
  const k = Math.min(1, t * (red ? 1.25 : 1));
  return mix(rgbToHex([r, g, b]), '#E8DCC4', k * 0.55);
}
