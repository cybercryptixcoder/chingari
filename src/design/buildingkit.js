// Building kit: hand-built, parametric building types for 1980s Bombay.
// planBuilding() returns a plan in metres (floors, bays, parts, colours, signs)
// for the build to turn into real geometry; drawElevation() draws the plan as a
// facade so we can check variety. Sources and what's inferred: BUILDINGS.md.
//
// The rule that kills monotony: a building is designed once by its builder, then
// changed for decades by each tenant. So the type sets the bones (proportions,
// rhythm, ornament), and every flat (one bay on one floor) varies on top of it:
// its own shutter colour, an enclosed balcony, a grille, a missing louvre,
// plants, laundry, a signboard. Later floors added in a different style are common.
import { rng } from './rng.js';
import { mix } from './palettes.js';

export const TYPES = {
  chawl: { // bar chawl: G+2..4, a long common gallery on every floor facing the street, one door + one window per room
    label: 'Chawl (bar type, galleries)', floors: [3, 5], floorH: [3.2, 3.5], bayW: [3.0, 3.6], plinth: 0.45,
    ground: ['shops', 'shops', 'rooms'], upper: 'gallery', galleryDepth: [1.2, 1.6],
    railing: ['timber-balusters', 'cast-iron', 'ms-bars', 'timber-balusters'], posts: 'timber', roof: ['tile-slope', 'flat-parapet'],
    eaves: 0.6, cornice: false, stringCourse: true,
    walls: ['#E9DDB8', '#CFE0C8', '#BFD6DE', '#EADCC5', '#F0E2A8', '#D8C9E0'], trims: ['#2F6B4F', '#7A3B1E', '#3E5E7E', '#5A3218', '#1F6E5C'],
    wear: [0.6, 0.9], signs: ['fascia', 'gallery-rail', 'wall-painted'],
  },
  wadi: { // Girgaon/Kalbadevi timber-balcony house: G+2..3, carved timber balconies on brackets, louvred shutters, tiled roof with eaves
    label: 'Timber-balcony house (Girgaon, Kalbadevi)', floors: [3, 4], floorH: [3.3, 3.6], bayW: [2.4, 3.0], plinth: 0.3,
    ground: ['shops'], upper: 'balcony', balconyDepth: [0.9, 1.2], brackets: true,
    railing: ['timber-carved', 'timber-balusters', 'cast-iron'], roof: ['tile-slope'], eaves: 0.9, cornice: false, stringCourse: true,
    walls: ['#E7D7B2', '#D9C29A', '#F1E4C6', '#C8D9C4', '#E6C3A8'], trims: ['#3B2416', '#5A3218', '#2E5A43', '#4A2F2A'],
    wear: [0.55, 0.85], signs: ['fascia', 'projecting', 'balcony-board'],
  },
  bhendi: { // Bhendi Bazaar / Mohammed Ali Road: G+3..5, tall arched openings, timber or cast-iron balconies, green louvres, Urdu signs
    label: 'Bazaar tenement (Bhendi Bazaar, Mohammed Ali Road)', floors: [4, 6], floorH: [3.2, 3.5], bayW: [2.6, 3.2], plinth: 0.3,
    ground: ['shops'], upper: 'balcony-arched', balconyDepth: [0.8, 1.1], brackets: true,
    railing: ['cast-iron', 'timber-balusters', 'ms-curly'], roof: ['flat-parapet', 'tile-slope'], eaves: 0.4, cornice: true, stringCourse: true,
    walls: ['#D7E3D3', '#E8DCC0', '#CDE0E4', '#E9D3B8', '#F0EAD8'], trims: ['#1E6B4A', '#2F6B4F', '#14285C', '#6B2A2A'],
    wear: [0.65, 0.95], signs: ['fascia', 'projecting', 'balcony-board', 'wall-painted'],
  },
  fortStone: { // Fort commercial: Gothic or Indo-Saracenic, basalt with buff stone dressings, arcaded ground floor (verandah over the footpath)
    label: 'Fort stone commercial (arcaded)', floors: [3, 5], floorH: [4.2, 4.8], bayW: [3.6, 4.4], plinth: 0.6,
    ground: ['arcade'], upper: 'stone-windows', arcadeDepth: [3.0, 3.6],
    railing: ['stone-balustrade', 'cast-iron'], roof: ['flat-parapet', 'tile-slope'], eaves: 0.3, cornice: true, stringCourse: true,
    walls: ['#6E6A63', '#8C8478', '#C9B28A'], trims: ['#C9B28A', '#E2D3AE', '#B79F72'],
    wear: [0.5, 0.8], signs: ['arcade-board', 'fascia', 'brass-plate'],
  },
  deco: { // Marine Drive, Oval, Dadar Parsi Colony, Matunga: RCC, rounded corner, long eyebrow chajjas, vertical fin with name, porthole, ziggurat parapet
    label: 'Art Deco apartment block', floors: [3, 5], floorH: [3.0, 3.2], bayW: [3.4, 4.2], plinth: 0.6,
    ground: ['flats', 'flats', 'shops'], upper: 'deco', eyebrow: [0.5, 0.8],
    railing: ['ms-sunburst', 'ms-wave', 'ship-rail'], roof: ['ziggurat'], eaves: 0, cornice: false, stringCourse: false,
    walls: ['#F2E6CF', '#F0D9C4', '#E9D8B4', '#DCE3D2', '#F1DCCF', '#E8E1D2'], trims: ['#9A8466', '#B98A6A', '#6E8C86', '#C2A26E'],
    wear: [0.35, 0.65], signs: ['name-fin', 'brass-plate'],
  },
  society: { // 1960s-80s RCC co-op society block (Dadar, Matunga, Bandra, suburbs): box chajjas over every window, MS grilles, balconies being enclosed
    label: 'RCC co-op society block (1960s-80s)', floors: [4, 7], floorH: [2.9, 3.0], bayW: [3.0, 3.8], plinth: 0.6,
    ground: ['stilts', 'flats', 'shops'], upper: 'rcc', chajja: [0.45, 0.6],
    railing: ['ms-crisscross', 'ms-bars', 'ms-curly', 'ms-sunburst'], roof: ['flat-parapet'], eaves: 0, cornice: false, stringCourse: false,
    walls: ['#EFE6D0', '#E6DCC4', '#DDE4D6', '#E9D9CB', '#D9E0E6'], trims: ['#E6E1D4', '#8C8A84', '#3E6E6A'],
    wear: [0.4, 0.7], signs: ['society-board', 'fascia'],
  },
  cottage: { // Bandra/Ranwar Portuguese-style cottage: G+1, front porch (balcao) on timber posts, Mangalore tile roof, pastel walls, white trim
    label: 'Bandra cottage (porch, tiled roof)', floors: [1, 2], floorH: [3.2, 3.5], bayW: [2.6, 3.2], plinth: 0.6,
    ground: ['porch'], upper: 'cottage', roof: ['tile-slope'], eaves: 0.9, cornice: false, stringCourse: false,
    railing: ['timber-balusters', 'masonry-seat'], walls: ['#F2C7C0', '#CFE3EE', '#F4E3A6', '#D8EAD0', '#F0D3E6', '#FFFFFF'], trims: ['#FFFFFF', '#2B5D8C', '#7A3B1E'],
    wear: [0.4, 0.75], signs: ['nameplate'],
  },
  mill: { // Parel/Lalbaug mill: long brick shed, sawtooth roof, arched windows, chimney; compound wall with gate
    label: 'Textile mill shed (Parel, Lalbaug)', floors: [1, 2], floorH: [5.5, 7], bayW: [4.5, 5.5], plinth: 0.3,
    ground: ['mill'], upper: 'mill', roof: ['sawtooth'], eaves: 0.2, cornice: true, stringCourse: true,
    railing: [], walls: ['#8E4430', '#7E4A36', '#9C5A40'], trims: ['#C9B28A', '#3A3530'], wear: [0.7, 0.95], signs: ['painted-name'],
  },
};

// which types a district builds, with weights (footprint area also nudges: mills need big footprints, cottages small)
export const DISTRICT_TYPES = {
  kalbadevi: { wadi: 5, chawl: 3, bhendi: 1, society: 1 },
  girgaon: { chawl: 5, wadi: 4, society: 1, deco: 0.5 },
  bhendi: { bhendi: 6, chawl: 2, wadi: 1 },
  fort: { fortStone: 6, deco: 2, society: 1 },
  lamington: { chawl: 3, society: 3, wadi: 2, deco: 1 },
  colaba: { fortStone: 2, deco: 3, society: 2, wadi: 1 },
  marine: { deco: 8, society: 1 },
  parel: { chawl: 5, mill: 3, society: 2 },
  dadar: { deco: 3, society: 5, chawl: 2 },
  bandra: { cottage: 4, society: 4, deco: 1 },
};

export function pickType(district, areaM2 = 300, seed = 1) {
  const r = rng(seed), w = { ...(DISTRICT_TYPES[district] || DISTRICT_TYPES.girgaon) };
  if (w.mill && areaM2 < 1500) delete w.mill; if (w.mill && areaM2 > 2500) w.mill *= 4;
  if (w.cottage && areaM2 > 400) w.cottage *= 0.2;
  const tot = Object.values(w).reduce((a, b) => a + b, 0); let x = r() * tot;
  for (const [k, v] of Object.entries(w)) { x -= v; if (x <= 0) return k; } return Object.keys(w)[0];
}

const SHUTTER_PAINT = ['#2F6B4F', '#1F6E5C', '#3E5E7E', '#7A3B1E', '#5A3218', '#14285C', '#6B2A2A', '#2B7A8C', '#B3191B', '#4F7F3A'];

/** Plan a building facade. frontage in metres. Returns floors -> bays -> parts, plus colours and sign spots. */
export function planBuilding(type, frontage, seed = 1, opts = {}) {
  const T = TYPES[type], r = rng(seed);
  const nF = opts.floors ?? r.int(T.floors[0], T.floors[1]), fh = r.range(T.floorH[0], T.floorH[1]);
  const nB = Math.max(1, Math.round(frontage / r.range(T.bayW[0], T.bayW[1]))), bw = frontage / nB;
  const wall = r.pick(T.walls), trim = r.pick(T.trims), railing = T.railing.length ? r.pick(T.railing) : null;
  const age = r.range(T.wear[0], T.wear[1]);
  const plan = { type, label: T.label, frontage, wall, trim, railing, roof: r.pick(T.roof), eaves: T.eaves, cornice: T.cornice, stringCourse: T.stringCourse, plinth: T.plinth, age, floors: [], signs: [] };
  // a later storey added on top in RCC: common on old types
  const addedTop = ['chawl', 'wadi', 'bhendi'].includes(type) && r.chance(0.3);
  for (let f = 0; f < nF + (addedTop ? 1 : 0); f++) {
    const isGround = f === 0, isAdded = addedTop && f === nF;
    const kind = isGround ? r.pick(T.ground) : isAdded ? 'rcc' : T.upper;
    const floor = { level: f, h: isGround ? fh * (kind === 'arcade' || kind === 'shops' ? 1.15 : 1) : fh, kind, added: isAdded, wall: isAdded ? r.pick(TYPES.society.walls) : wall, bays: [] };
    for (let b = 0; b < nB; b++) {
      const t = rng(seed * 977 + f * 131 + b * 17); // each flat's own choices
      const bay = { w: bw, parts: [] };
      const own = t.chance(0.55) ? trim : t.pick(SHUTTER_PAINT); // tenants repaint their own woodwork
      switch (kind) {
        case 'shops': bay.parts.push({ p: 'shopOpening', depth: t.range(0.8, 2.5), shutter: t.chance(0.25) ? t.range(0, 0.9) : 0 }, { p: 'fasciaBoard', h: t.range(0.6, 1.0) });
          if (t.chance(0.5)) bay.parts.push({ p: 'awning', kind: t.pick(['canvas-stripe', 'tin', 'tarp']), depth: t.range(0.8, 1.6) });
          if (t.chance(0.3)) bay.parts.push({ p: 'projectingSign' }); plan.signs.push({ spot: 'fascia', floor: f, bay: b }); break;
        case 'arcade': bay.parts.push({ p: 'arch', shape: t.chance(0.7) ? 'pointed' : 'round', depth: r.range(T.arcadeDepth[0], T.arcadeDepth[1]) }, { p: 'arcadeBoard' }); plan.signs.push({ spot: 'arcade-board', floor: f, bay: b }); break;
        case 'stilts': bay.parts.push({ p: 'stiltBay', open: true }); break;
        case 'porch': bay.parts.push({ p: b === Math.floor(nB / 2) ? 'porchSteps' : 'porchPost' }); break;
        case 'mill': bay.parts.push({ p: 'archWindow', panes: 'iron-grid' }); break;
        case 'rooms': case 'flats': bay.parts.push({ p: t.chance(0.5) ? 'door' : 'window', grille: t.pick(['ms-bars', 'ms-curly', 'none']), shutter: own }); break;
        case 'gallery': bay.parts.push({ p: 'galleryBay', door: own, window: true, depth: r.range(T.galleryDepth[0], T.galleryDepth[1]) });
          if (t.chance(0.25)) bay.parts.push({ p: 'enclosure', kind: t.pick(['tin', 'ms-grille', 'timber-jali']) }); break;
        case 'balcony': case 'balcony-arched': bay.parts.push({ p: kind === 'balcony-arched' ? 'archWindow' : 'window', shutter: own, louvreMissing: t.chance(0.2) });
          if (t.chance(0.7)) bay.parts.push({ p: 'balcony', depth: r.range(T.balconyDepth[0], T.balconyDepth[1]), brackets: T.brackets, railing, enclosed: t.chance(0.15) ? t.pick(['tin', 'glass']) : null }); break;
        case 'stone-windows': bay.parts.push({ p: t.chance(0.6) ? 'gothicWindow' : 'archWindow', shutter: own, hood: true }); if (f === 1 && t.chance(0.3)) bay.parts.push({ p: 'balcony', depth: 0.9, railing }); break;
        case 'deco': bay.parts.push({ p: 'decoWindow', eyebrow: r.range(T.eyebrow[0], T.eyebrow[1]), grille: railing });
          if (b % 2 === 1 && t.chance(0.6)) bay.parts.push({ p: 'balcony', depth: 1.0, railing, rounded: b === nB - 1 }); break;
        case 'rcc': bay.parts.push({ p: 'window', chajja: r.range(0.45, 0.6), grille: t.pick(['ms-crisscross', 'ms-bars', 'ms-curly', 'ms-sunburst']), shutter: own });
          if (t.chance(0.4)) bay.parts.push({ p: 'balcony', depth: 1.0, railing: t.pick(['ms-crisscross', 'ms-bars']), enclosed: t.chance(0.35) ? t.pick(['grille', 'glass', 'tin']) : null }); break;
        case 'cottage': bay.parts.push({ p: 'window', shutter: own, grille: 'none', fanlight: true }); break;
      }
      // what tenants add, on upper floors
      if (f > 0) { if (t.chance(0.14)) bay.parts.push({ p: 'laundry' }); if (t.chance(0.12)) bay.parts.push({ p: 'plants' }); if (t.chance(0.08)) bay.parts.push({ p: 'boardOnRail' }); if (t.chance(0.06)) bay.parts.push({ p: 'cageBird' }); }
      floor.bays.push(bay);
    }
    plan.floors.push(floor);
  }
  if (type === 'deco') plan.nameFin = { bay: r.int(0, nB - 1), name: null };
  if (type === 'society') plan.signs.push({ spot: 'society-board', floor: 0, bay: 0 });
  if (type === 'mill') plan.chimney = { x: r.range(0.2, 0.8), h: r.range(25, 40) };
  return plan;
}

// ---- elevation drawing (preview and a usable facade texture) ----
const darken = (c, k) => mix(c, '#000000', k), lighten = (c, k) => mix(c, '#FFFFFF', k);
export function drawElevation(g, x0, yBase, ppm, plan, seed = 1) {
  const r = rng(seed); let y = yBase;
  const W = plan.frontage * ppm;
  const H = plan.floors.reduce((a, f) => a + f.h, 0) * ppm;
  // plinth
  g.fillStyle = darken(plan.wall, 0.35); g.fillRect(x0, yBase - plan.plinth * ppm * 0.5, W, plan.plinth * ppm * 0.5);
  for (const fl of plan.floors) {
    const fh = fl.h * ppm, top = y - fh;
    g.fillStyle = fl.wall; g.fillRect(x0, top, W, fh);
    // per-floor dirt: darker at the foot of each floor
    const gr = g.createLinearGradient(0, top, 0, y); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(40,35,25,${0.12 + plan.age * 0.15})`); g.fillStyle = gr; g.fillRect(x0, top, W, fh);
    let bx = x0;
    fl.bays.forEach((bay, bi) => {
      const bw = bay.w * ppm, cx = bx + bw / 2;
      for (const P of bay.parts) drawPart(g, P, bx, top, bw, fh, ppm, plan, fl, r);
      bx += bw;
    });
    if (plan.stringCourse && fl.level < plan.floors.length - 1) { g.fillStyle = lighten(fl.wall, 0.25); g.fillRect(x0 - 3, top - 4, W + 6, 6); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x0 - 3, top + 2, W + 6, 3); }
    if (fl.added) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x0, y - 3, W, 3); }
    y = top;
  }
  // roof
  if (plan.cornice) { g.fillStyle = lighten(plan.wall, 0.15); g.fillRect(x0 - 8, y - 10, W + 16, 10); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 - 8, y, W + 16, 4); }
  if (plan.roof === 'tile-slope') { g.fillStyle = '#9C4A32'; g.beginPath(); g.moveTo(x0 - plan.eaves * ppm, y); g.lineTo(x0 + W + plan.eaves * ppm, y); g.lineTo(x0 + W - 0.5 * ppm, y - 2.2 * ppm); g.lineTo(x0 + 0.5 * ppm, y - 2.2 * ppm); g.fill();
    g.strokeStyle = '#7A3524'; g.lineWidth = 1; for (let k = 0; k < 10; k++) { const yy = y - k * 0.22 * ppm; g.beginPath(); g.moveTo(x0 - plan.eaves * ppm + k * 2, yy); g.lineTo(x0 + W + plan.eaves * ppm - k * 2, yy); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0, y, W, 6); }
  else if (plan.roof === 'ziggurat') { g.fillStyle = lighten(plan.wall, 0.1); const s = [1, 0.7, 0.4]; s.forEach((k, i) => g.fillRect(x0 + W * (1 - k) / 2, y - (i + 1) * 0.5 * ppm, W * k, 0.5 * ppm)); }
  else if (plan.roof === 'sawtooth') { g.fillStyle = '#6E716F'; for (let x = x0; x < x0 + W; x += 4 * ppm) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 2.5 * ppm); g.lineTo(x + 4 * ppm, y); g.fill(); g.fillStyle = '#9AA6A8'; g.fillRect(x, y - 2.5 * ppm, 3, 2.5 * ppm); g.fillStyle = '#6E716F'; } }
  else { g.fillStyle = lighten(plan.wall, 0.1); g.fillRect(x0, y - 1.0 * ppm, W, 1.0 * ppm); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x0, y - 0.1 * ppm, W, 0.1 * ppm); }
  if (plan.chimney) { const cx = x0 + W * plan.chimney.x; g.fillStyle = '#7E3A28'; g.beginPath(); g.moveTo(cx - 0.9 * ppm, y); g.lineTo(cx - 0.6 * ppm, y - plan.chimney.h * ppm); g.lineTo(cx + 0.6 * ppm, y - plan.chimney.h * ppm); g.lineTo(cx + 0.9 * ppm, y); g.fill(); }
  if (plan.nameFin) { const fx = x0 + (plan.nameFin.bay + 0.5) * plan.floors[0].bays[0].w * ppm; const fw = 1.4 * ppm, ft = yBase - H - 2 * ppm, fhh = H + 2 * ppm - plan.floors[0].h * ppm; g.fillStyle = lighten(plan.wall, 0.12); g.fillRect(fx - fw / 2, ft, fw, fhh); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(fx + fw / 2 - 3, ft, 3, fhh); g.fillStyle = darken(plan.trim, 0.2); for (let k = 0; k < 6; k++) g.fillRect(fx - fw * 0.25, ft + 10 + k * fhh / 7, fw * 0.5, fhh / 10); }
  // weathering: streaks down from every floor line, heavier with age
  for (let i = 0; i < plan.frontage * plan.age * 2; i++) { const sx = x0 + r() * W, sy = yBase - H + r() * H * 0.9, l = (0.6 + r() * 1.4) * ppm; const s = g.createLinearGradient(0, sy, 0, sy + l); s.addColorStop(0, `rgba(30,30,26,${0.15 + plan.age * 0.3})`); s.addColorStop(1, 'rgba(30,30,26,0)'); g.fillStyle = s; g.fillRect(sx, sy, 1 + r() * 3, l); }
  const dmp = g.createLinearGradient(0, yBase - 1.0 * ppm, 0, yBase); dmp.addColorStop(0, 'rgba(60,66,44,0)'); dmp.addColorStop(1, `rgba(60,66,44,${0.3 + plan.age * 0.4})`); g.fillStyle = dmp; g.fillRect(x0, yBase - 1.0 * ppm, W, 1.0 * ppm);
}

function railingDraw(g, kind, x, y, w, h, col) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); railingInner(g, kind, x, y, w, h, col); g.restore();
}
function railingInner(g, kind, x, y, w, h, col) {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.5; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 2, w, 2);
  if (!kind || kind === 'timber-carved' || kind === 'timber-balusters') { for (let k = x + 3; k < x + w; k += 5) { g.fillRect(k, y + 3, 2.5, h - 5); } if (kind === 'timber-carved') { g.fillRect(x, y + h * 0.5, w, 2); } }
  else if (kind === 'ms-crisscross') { for (let k = -h; k < w; k += 8) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.moveTo(x + k, y); g.lineTo(x + k + h, y + h); g.stroke(); } }
  else if (kind === 'ms-sunburst') { for (let k = x + h; k < x + w; k += 2 * h) { for (let a = 0; a < 7; a++) { const an = Math.PI + a / 6 * Math.PI; g.beginPath(); g.moveTo(k, y + h); g.lineTo(k + Math.cos(an) * h, y + h + Math.sin(an) * h); g.stroke(); } } }
  else if (kind === 'ms-wave' || kind === 'ms-curly') { for (let k = x; k < x + w; k += 10) { g.beginPath(); g.arc(k + 5, y + h / 2, 4, 0, 7); g.stroke(); } }
  else if (kind === 'ship-rail') { for (let k = 1; k < 4; k++) g.fillRect(x, y + k * h / 4, w, 2); }
  else { for (let k = x + 3; k < x + w; k += 6) g.fillRect(k, y, 1.5, h); } // bars, cast iron
}

function drawPart(g, P, bx, top, bw, fh, ppm, plan, fl, r) {
  const wall = fl.wall, trim = plan.trim, cx = bx + bw / 2;
  const win = (w, h, yo, shutter, arch) => { const x = cx - w / 2, yy = top + yo; g.fillStyle = darken(wall, 0.2); g.fillRect(x - 3, yy - 3, w + 6, h + 6); g.fillStyle = '#1b1712'; g.fillRect(x, yy, w, h); if (arch) { g.beginPath(); g.arc(cx, yy, w / 2, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(200,170,90,0.35)'; g.beginPath(); g.arc(cx, yy, w / 2 - 3, Math.PI, 0); g.fill(); }
    if (shutter) { g.fillStyle = shutter; g.fillRect(x - w * 0.42, yy, w * 0.4, h); g.fillRect(x + w * 1.02, yy, w * 0.4, h); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = yy + 3; k < yy + h; k += 4) { g.fillRect(x - w * 0.42, k, w * 0.4, 1); g.fillRect(x + w * 1.02, k, w * 0.4, 1); } }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, yy, w, 4); };
  switch (P.p) {
    case 'shopOpening': { const x = bx + bw * 0.06, w = bw * 0.88, yy = top + fh * 0.3, h = fh * 0.7; g.fillStyle = '#241c14'; g.fillRect(x, yy, w, h); g.fillStyle = 'rgba(255,220,160,0.12)'; g.fillRect(x + 4, yy + 4, w - 8, h * 0.5);
      for (let s = yy + 8; s < yy + h - 10; s += 9) for (let k = x + 4; k < x + w - 6; k += 4 + r() * 4) { g.fillStyle = `hsl(${r() * 360},40%,${35 + r() * 25}%)`; g.fillRect(k, s, 3, 7); }
      if (P.shutter) { g.fillStyle = '#8A8D88'; g.fillRect(x, yy, w, h * P.shutter); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let k = yy; k < yy + h * P.shutter; k += 3) g.fillRect(x, k, w, 1); } break; }
    case 'fasciaBoard': { g.fillStyle = mix(['#D7261E', '#FFD21F', '#1F3FA6', '#FFF4D6', '#E5197A', '#3DAA3A'][Math.floor(r() * 6)], wall, 0.15); g.fillRect(bx + bw * 0.04, top + fh * 0.08, bw * 0.92, P.h * ppm); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(bx + bw * 0.2, top + fh * 0.08 + P.h * ppm * 0.35, bw * 0.6, P.h * ppm * 0.3); break; }
    case 'awning': { g.fillStyle = P.kind === 'tin' ? '#8C8F8C' : P.kind === 'tarp' ? '#2E5E9C' : r() < 0.5 ? '#C9442F' : '#2E6E5C'; g.fillRect(bx + 2, top + fh * 0.22, bw - 4, P.depth * ppm * 0.35); if (P.kind === 'canvas-stripe') { g.fillStyle = '#F3EEDF'; for (let k = bx + 2; k < bx + bw; k += 10) g.fillRect(k, top + fh * 0.22, 5, P.depth * ppm * 0.35); } g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(bx + 2, top + fh * 0.22 + P.depth * ppm * 0.35, bw - 4, 5); break; }
    case 'projectingSign': { g.fillStyle = '#FFD21F'; g.fillRect(bx + bw - 10, top - fh * 0.5, 9, fh * 0.45); break; }
    case 'arch': { const w = bw * 0.78, x = cx - w / 2, yy = top + fh * 0.35; g.fillStyle = '#2a241c'; g.fillRect(x, yy, w, fh * 0.65); g.beginPath(); if (P.shape === 'pointed') { g.moveTo(x, yy); g.quadraticCurveTo(x, top + fh * 0.1, cx, top + fh * 0.05); g.quadraticCurveTo(x + w, top + fh * 0.1, x + w, yy); } else g.arc(cx, yy, w / 2, Math.PI, 0); g.fill(); g.fillStyle = trim; g.fillRect(bx, top + fh * 0.05, 6, fh * 0.95); break; }
    case 'arcadeBoard': { g.fillStyle = '#FFF4D6'; g.fillRect(cx - bw * 0.3, top + fh * 0.4, bw * 0.6, fh * 0.1); break; }
    case 'stiltBay': { g.fillStyle = 'rgba(30,26,20,0.75)'; g.fillRect(bx + 8, top + fh * 0.1, bw - 16, fh * 0.9); break; }
    case 'porchPost': { g.fillStyle = 'rgba(30,26,20,0.35)'; g.fillRect(bx, top + fh * 0.15, bw, fh * 0.85); g.fillStyle = '#F2EEE6'; g.fillRect(bx + 2, top + fh * 0.1, 7, fh * 0.9); railingDraw(g, 'timber-balusters', bx, top + fh * 0.62, bw, fh * 0.3, '#F2EEE6'); break; }
    case 'porchSteps': { g.fillStyle = 'rgba(30,26,20,0.35)'; g.fillRect(bx, top + fh * 0.15, bw, fh * 0.85); g.fillStyle = '#5A3218'; g.fillRect(cx - bw * 0.2, top + fh * 0.3, bw * 0.4, fh * 0.7); break; }
    case 'archWindow': win(bw * 0.45, fh * 0.48, fh * 0.32, P.shutter, true); break;
    case 'gothicWindow': { win(bw * 0.4, fh * 0.5, fh * 0.32, P.shutter, true); g.fillStyle = lighten(trim, 0.1); g.fillRect(cx - bw * 0.3, top + fh * 0.12, bw * 0.6, 5); break; }
    case 'window': { win(bw * 0.42, fh * 0.48, fh * 0.28, P.shutter, false); if (P.chajja) { g.fillStyle = lighten(wall, 0.2); g.fillRect(cx - bw * 0.36, top + fh * 0.2, bw * 0.72, 5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(cx - bw * 0.3, top + fh * 0.2 + 5, bw * 0.6, P.chajja * ppm * 0.35); } if (P.grille && P.grille !== 'none') railingDraw(g, P.grille, cx - bw * 0.21, top + fh * 0.28, bw * 0.42, fh * 0.48, '#E9E4D6'); if (P.fanlight) { g.fillStyle = '#7FB3C9'; g.beginPath(); g.arc(cx, top + fh * 0.28, bw * 0.21, Math.PI, 0); g.fill(); } break; }
    case 'decoWindow': { const w = bw * 0.7; g.fillStyle = '#2a2a2a'; g.fillRect(cx - w / 2, top + fh * 0.3, w, fh * 0.45); g.strokeStyle = '#d8d2c2'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(cx - w / 2 + k * w / 4, top + fh * 0.3); g.lineTo(cx - w / 2 + k * w / 4, top + fh * 0.75); g.stroke(); }
      g.fillStyle = lighten(wall, 0.2); g.fillRect(cx - bw * 0.5, top + fh * 0.22, bw, 4); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(cx - bw * 0.5, top + fh * 0.22 + 4, bw, P.eyebrow * ppm * 0.4); break; }
    case 'galleryBay': { const d = P.depth; g.fillStyle = darken(wall, 0.38); g.fillRect(bx, top, bw, fh); // the gallery is in shadow: the room wall is set back
      g.fillStyle = P.door; g.fillRect(bx + bw * 0.12, top + fh * 0.25, bw * 0.25, fh * 0.75); g.fillStyle = '#1b1712'; g.fillRect(bx + bw * 0.55, top + fh * 0.35, bw * 0.28, fh * 0.35); g.fillStyle = P.door; g.fillRect(bx + bw * 0.5, top + fh * 0.35, bw * 0.05, fh * 0.35); g.fillRect(bx + bw * 0.83, top + fh * 0.35, bw * 0.05, fh * 0.35);
      g.fillStyle = darken(plan.trim, 0.1); g.fillRect(bx, top, 5, fh); railingDraw(g, plan.railing, bx, top + fh * 0.62, bw, fh * 0.3, darken(plan.trim, 0.05)); g.fillStyle = lighten(wall, 0.1); g.fillRect(bx, top, bw, fh * 0.07); break; }
    case 'enclosure': { g.fillStyle = P.kind === 'tin' ? '#7E8481' : P.kind === 'timber-jali' ? '#6B4A2E' : 'rgba(40,40,40,0.6)'; g.fillRect(bx + 4, top + fh * 0.1, bw - 8, fh * 0.55); if (P.kind === 'tin') { g.fillStyle = 'rgba(140,70,30,0.5)'; g.fillRect(bx + 4, top + fh * 0.4, bw - 8, fh * 0.25); } break; }
    case 'balcony': { const d = P.depth * ppm * 0.3, yy = top + fh * 0.62; g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(bx + 4, yy + fh * 0.32, bw - 8, d); g.fillStyle = darken(wall, 0.1); g.fillRect(bx + 2, yy + fh * 0.3, bw - 4, 5);
      if (P.brackets) { g.fillStyle = darken(plan.trim, 0.1); for (const k of [bx + 8, bx + bw - 14]) { g.beginPath(); g.moveTo(k, yy + fh * 0.33); g.lineTo(k + 6, yy + fh * 0.33); g.lineTo(k + 6, yy + fh * 0.5); g.fill(); } }
      if (P.enclosed) { g.fillStyle = P.enclosed === 'tin' ? '#7E8481' : P.enclosed === 'glass' ? 'rgba(150,190,200,0.75)' : 'rgba(30,30,30,0.5)'; g.fillRect(bx + 2, top + fh * 0.1, bw - 4, fh * 0.55); }
      railingDraw(g, P.railing || plan.railing, bx + 2, yy, bw - 4, fh * 0.3, P.railing && P.railing.startsWith('ms') ? '#2a2a2a' : darken(plan.trim, 0.05)); break; }
    case 'laundry': { const yy = top + fh * 0.58; for (let k = 0; k < 3; k++) { g.fillStyle = ['#D7261E', '#E5197A', '#F7A823', '#007C8C', '#FFF4D6', '#1F3FA6', '#6A2C91'][Math.floor(r() * 7)]; g.fillRect(bx + 6 + k * bw * 0.3, yy, bw * 0.22, fh * (0.2 + r() * 0.25)); } break; }
    case 'plants': { g.fillStyle = '#4E7A36'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(bx + bw * (0.25 + k * 0.25), top + fh * 0.6, 5 + r() * 4, 0, 7); g.fill(); } break; }
    case 'boardOnRail': { g.fillStyle = '#FFD21F'; g.fillRect(bx + bw * 0.15, top + fh * 0.66, bw * 0.7, fh * 0.16); break; }
    case 'cageBird': { g.strokeStyle = '#C9962B'; g.lineWidth = 1; g.strokeRect(bx + bw * 0.7, top + fh * 0.2, 8, 10); break; }
    case 'door': { g.fillStyle = P.shutter; g.fillRect(cx - bw * 0.18, top + fh * 0.2, bw * 0.36, fh * 0.8); break; }
  }
}
