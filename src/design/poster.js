// Poster style constants for the north-star scene (docs/design/NORTH-STAR.md).
// Rule: every object face is ONE solid colour; only light may be a gradient; wear sits on top.
// Fractions are of the inner 9:16 picture: x 0..1 from left to right, y 0..1 from top to bottom.

export const FORMAT = { aspect: 9 / 16, wall: '#1A1410' };

export const COMPOSITION = {
  vanishing: [0.47, 0.73],
  car: { x: 0.47, bumperY: 0.95, roofY: 0.78, width: 0.27 },
  leftBlock: { x1: 0.30, roofY: [0.42, 0.55] }, rightBlock: { x0: 0.82, roofY: 0.52 },
  bridge: { x0: 0.27, deckY: [0.55, 0.60] },
  train: { frontX: 0.31, y: [0.44, 0.54], widthFrac: 0.70 },
  city: { y: [0.22, 0.44] }, sky: { y: [0, 0.25] },
  camera: { height: 2.0, behind: 5.0, pitchDeg: 8, vfovDeg: 62 },
};

// Named solid palette per element. Side faces use the paired `side` colour (chosen, not auto-darkened).
export const WALLS = [
  { name: 'mustard', face: '#E8B735', side: '#C9922A' },
  { name: 'turquoise', face: '#3FA1C4', side: '#2F7E9E' },
  { name: 'coral', face: '#D8553A', side: '#B3402C' },
  { name: 'tangerine', face: '#E56631', side: '#C24E24' },
  { name: 'seaGreen', face: '#5FB29B', side: '#478E7B' },
  { name: 'mint', face: '#7CC3AE', side: '#5FA38F' },
  { name: 'orange', face: '#E07A3A', side: '#BC5E28' },
  { name: 'teal', face: '#4FB3A0', side: '#3A8F7F' },
  { name: 'creamOchre', face: '#E8C98A', side: '#C9A866' },
  { name: 'yolk', face: '#EBC24A', side: '#C89E2E' },
  { name: 'farPink', face: '#C9A0A8', side: '#B0868F' },
  { name: 'farLilac', face: '#B88896', side: '#9C6F7D' },
];
export const ROOFS = { tile: '#C2522F', tileLine: '#8E3720', tin: '#A8806A', tinRust: '#8A4A2A', greyTin: '#9A938A', tank: '#2A2A2E', tankGrey: '#7E7C78' };
export const WOOD = { balcony: '#8F6123', shutter: '#7A4A22', dark: '#5A3A1E' };
export const AWNINGS = [['#D9452F', '#F4EAD8'], ['#3A78B8', '#F4EAD8'], ['#F2B632', '#D9452F'], ['#3F9A5A', '#F4EAD8'], ['#E5197A', '#F4EAD8']];
export const SIGNS = [ // board, letters, drop line
  { board: '#F2E2A8', ink: '#C0251A', drop: '#2A1A14' },
  { board: '#2D57A8', ink: '#F4EAD8', drop: '#14233F' },
  { board: '#F4D03F', ink: '#C0251A', drop: '#2A1A14' },
  { board: '#C0251A', ink: '#F4D03F', drop: '#2A1A14' },
  { board: '#F4EAD8', ink: '#1F5FA8', drop: '#2A1A14' },
];
export const TRAIN = { body: '#F2D36A', band: '#9A2B2E', roof: '#B9B6B0', window: '#FFD27A', door: '#3A2A22', bogie: '#3A3532' };
export const BRIDGE = { steel: '#8C8A88', seam: '#6E6A66', rivet: '#C9C4BC', under: '#5D5650' };
export const STREET = { road: '#8E7A78', patch: '#7A6766', kerbStall: '#B58A5A' };
export const CAR = { body: '#E9D9A6', chrome: '#D8D4CC', plate: '#E6A223', tail: '#D6261C', tyre: '#1E1A1A' };
export const PEOPLE = ['#D4384E', '#E0602A', '#F4EAD8', '#3A78B8', '#3F9A5A', '#E8B735', '#7A4FA0', '#C0251A']; // clothes; skin '#8A5A3C' '#6A4030' '#A0704A'
export const SKY_STOPS = [[0.00, '#5878AB'], [0.30, '#7C74A8'], [0.48, '#AC729B'], [0.66, '#E1705F'], [0.84, '#F39032'], [1.00, '#F7A93A']]; // 0 = top of the picture, 1 = rooftop line (y ~0.25)

export const INK = { colour: '#2A1A14', silhouette: 0.0017, detail: 0.0008, wobblePx: 0.6 }; // weights are fractions of the poster's width
export const HATCH = { spacing: 0.004, angleDeg: 35, alpha: 0.55, where: ['eaves', 'under-balcony', 'under-awning', 'under-bridge', 'inner-corners'] };

// Light is the only gradient. It's applied in screen space after the flat render.
export const LIGHT = {
  wash: { by: 'screenY', top: ['#FFB060', 0.10], bottom: ['#FFD8A0', 0.04], mode: 'softlight' }, // sunset behind the city
  deepStreet: { by: 'depthAlongStreet', colour: '#E8B870', max: 0.30, from: 20, to: 80 }, // only layer with haze
  farLift: { by: 'layer', L4: 0.0, L5: 0.06, L6: 0.16, toward: '#F2B88A' }, // value lift, not blur
  glows: { bulb: ['#FFD27A', 0.9], shop: ['#FFC070', 0.7], spark: ['#9FE8FF', 1.0], window: ['#FFD27A', 0.5] }, // additive
};

export const WEAR = {
  chips: { where: 'edges+corners', reveal: ['#D9CFC0', 'olderPaint'], density: 0.6 },
  rust: { colours: ['#8A4A2A', '#A0683A'], streaks: 'down from roof edges, sills, sign bolts', tinMottle: 0.5 },
  fade: { signs: 0.15 }, specks: { alpha: 0.12, density: 0.3 },
};

export const EMBOSS = { // post pass: the whole image reads as painted tin
  heightFrom: ['ink', 'colourEdges'], blurPx: 1.2, depthPx: 1.5,
  light: { dirDeg: 135, strength: 0.35 }, grain: { type: 'hammered', contrast: 0.04 },
  sheen: { strength: 0.06, driftWithCamera: true }, noMirror: true, noVisibleMetalEdge: true,
};

export const FRAME = { // truck-art tin border, fractions of poster width
  cream: '#E8DCC2', creamAged: '#DBC8A8', margin: 0.026, cornerRadius: 0.025,
  band: { colour: '#C8321A', width: 0.024, rope: '#F0B83A', ropeInk: '#2A1A14' },
  innerLine: { yellow: '#F2C14A', yellowW: 0.003, ink: '#2A1A14', inkW: 0.002 },
  medallion: { disc: '#237A8E', star: '#E8B935', radius: 0.03 }, scrolls: '#F0B83A',
  wear: { rust: ['#7A4A2A', '#A0683A'], heaviest: ['corners', 'bottom'] },
};

export const LAYERS = ['L0 street + people', 'L1 near shop blocks', 'L2 deep street under the bridge', 'L3 bridge + train', 'L4 hill tier 1 (big, closest)', 'L5 hill tier 2', 'L6 far pale tier', 'sky'];
