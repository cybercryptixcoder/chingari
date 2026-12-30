// Art direction (Dec 30 09:40): Chingari is a painted, illustrated 1980s Bombay, not fake photorealism.
// The test for every frame: is this a place you'd want to be?
// Read with docs/design/ART-DIRECTION.md. Everything here is data the build can use directly.

export const PAINT = {
  // walls: limewash pastels with real colour (saturation 30-45%), never mud
  walls: ['#F1D9A7', '#EBB9A1', '#BFDCCF', '#AFC9E6', '#F3E4C8', '#E2B26E', '#D9C2E6', '#F2C7C0', '#C9E0A8', '#F4E3A6'],
  trims: ['#1F6E5C', '#B3341F', '#2E4E8F', '#6B3A1E', '#2B7A8C', '#7A2B4A', '#E2A33A'],
  stone: ['#D6B98A', '#C9AB7C', '#B9A48A'],
  roofTile: ['#B5532F', '#A0472A'],
  shadow: '#4B4E86',        // shadows are violet-blue, mixed multiply 45-60% over the lit colour, never grey or brown
  shadowStrength: 0.5,
  halfTone: 0.78,           // three-tone shading: lit 1.0, half 0.78, shadow -> shadow colour
  terminatorSoftness: 0.12, // smoothstep width between tones: soft, painted, not hard cel
  rim: '#FFD7A0',           // warm rim on edges facing the gold west sky
  ink: '#2A1E16', inkWidthPx: [1.6, 0.6], inkFadeM: [8, 60], // outlines on silhouettes and big creases only, thinning with distance
  road: { dry: '#9A9080', damp: '#7C7A86', puddle: 'sky', markings: '#EDE6D2' },
  footpath: '#B8AC98', kerb: '#D8D0BE',
  paperGrain: 0.03,         // paper texture overlay; no film grain on top of it
};

export const SKY = {
  // painted blue hour: three bands and flat clouds with lit undersides
  bands: [{ at: 0.0, c: '#2E4B8F' }, { at: 0.45, c: '#5F7FC0' }, { at: 0.78, c: '#9FB2D8' }, { at: 1.0, c: '#F2B880' }], // top -> horizon (gold strongest toward the west)
  clouds: { body: '#8C93C4', underLit: '#F4A98A', edge: 'soft lower edge, crisp top', coverage: 0.3, shape: 'long flat strata and a few puffs' },
  aerial: { color: '#9FB2D8', start: 25, full: 160 }, // distance shifts toward the sky colour, not toward grey
};

export const LIGHT = {
  lamps: '#FFC27A', tube: '#E8F8EE', neon: ['#FF4F7B', '#3FD9F2', '#FFB13B'],
  windowsLit: 0.4, shopsOpen: 0.85,
  bloom: { threshold: 0.9, strength: 0.35, radius: 0.6, onlyEmissive: true },
};

// street life density per 10 m of street (both sides together)
export const DENSITY = {
  people: [4, 7], groups: 0.5 /* share in pairs or threes */, vendors: 1, stalls: [0.5, 1],
  signLevels: 3 /* fascia, projecting, upper wall or rooftop */, hanging: [2, 4] /* laundry, plants, cages, bunting */,
  wires: 'every span', traffic: { bus: 0.15, taxi: 0.6, cyclist: 0.8, handcart: 0.3, cow: 0.03, scooter: 0.3 },
  minPersonDistanceM: 4,
};

// people: simple and charming, read by silhouette and colour, not detail
export const PEOPLE = {
  build: { headsTall: 6.2, head: 'sphere, hair as one shape', torso: 'tapered rounded box', limbs: 'capsules', hands: 'mitten spheres', face: 'none beyond a nose bump and a shadow under the brow' },
  clothing: 'flat colour from PAINT trims + 3 brights; one accent each (sari border, dupatta, cap, bag)',
  archetypes: ['office-goer with tiffin bag', 'woman in sari with jasmine and a cloth bag', 'schoolkids in white and navy', 'hawker with basket on head', 'cyclist with milk cans', 'porter with a sack', 'policeman in khaki', 'old man with umbrella as walking stick', 'couple sharing a cone of peanuts', 'boy with a kite', 'paanwala at his stall', 'taxi driver leaning on his car'],
  motion: 'bouncy walk, heads turn, pairs face each other, someone always mid-gesture',
};

export const CHECKLIST = [
  'Is this a place you would want to be? If not, add warmth, people and colour before detail.',
  'Can you name three colours in the frame that are not brown or grey?',
  'Is there a lit, inviting thing within 30 m (open shop, cafe, stall, neon)?',
  'Are there people at more than one height (street, balcony, window)?',
  'Does the far distance melt into sky colour, not grey or black?',
  'Is there something overhead (wires, bunting, signs, laundry) framing the road?',
];

// Playfulness in 3D (his clarification Dec 30 09:38): the illustrations' spirit, not their images.
// These are modelling rules for the Blender kit and the street dressing.
export const SHAPE = {
  handmade: { verticalLeanDeg: [-1.2, 1.2], floorOffsetM: [-0.06, 0.06], parapetWobbleM: 0.08, windowJitterM: 0.05, noPerfectRepeat: true }, // nothing ruler-straight
  bevel: { buildingsM: 0.04, propsM: 0.02, carM: 0.03 },  // every edge softly rounded so light rolls over it
  exaggerate: {
    buildingHeight: 1.12, buildingWidth: 0.92,            // a touch taller and narrower: the canyon feels cosy, not wide
    balconyDepth: 1.25, chajjaDepth: 1.3, corniceSize: 1.3, // the parts that throw shadow get chunkier
    windowSize: 1.15, shutterThickness: 1.4,
    signScale: 1.3, signTiltDeg: [-4, 4],                 // signs big, a few slightly crooked
    lampHeadScale: 1.3, wireSag: 1.6,
    carRoundness: 1.15, wheelScale: 1.08,                 // the Ambassador a little chubbier, a little bigger in the wheels
    peopleHeadScale: 1.25,                                // slightly big heads read as friendly at distance
  },
  stacking: 'upper floors overhang the lower by 0.1-0.4 m in old types; additions sit slightly off-axis',
  silhouette: 'every roofline broken by something: a tank, an antenna, a shed, a plant, a kite',
};

// ---- NORTH STAR (his words, Dec 30 09:40): "this dreamy, fantasy, beautiful version or rendition of Bombay,
// not a realistic replica... leaning into this proceduralism and using that to create an artistic style of our own."
// The signature style is called DREAMLIGHT. Seven pillars, each one something procedural code does beautifully.
export const DREAMLIGHT = {
  pillars: [
    'Gradient-lit shapes: colour comes from smooth ramps (by height, facing and distance), not from textures',
    'Stage-flat depth: the street reads as layers of cut-outs, saturated near, pastel mid, sky-coloured far',
    'Pattern as ornament: crisp procedural motifs (truck art, block print, jali, rangoli) on shutters, rails, buses, saris, road edges',
    'Light as jewels: strings of bulbs, lanterns, tube lights and neon as glowing points with soft halos',
    'Sparks: the game is Chingari; warm embers and motes drift up from stalls, tea fires and incense, and catch the light',
    'A big painted sky: oversized soft sun or moon, gradient bands, long clouds, flocks of birds and kites',
    'Soft, chunky, slightly wonky geometry with gentle life everywhere: flutter, sway, bob, walk',
  ],
  ramps: { // vertex-colour gradients per building: base colour at the street, lighter and warmer toward the top (last light on the upper floors)
    wallBottom: 0.82, wallTop: 1.12, topWarm: '#FFD7A0', topWarmAmount: 0.25, facingSkyCool: '#9FB2D8', facingSkyAmount: 0.18 },
  depthBands: [ // distance bands: near, mid, far
    { toM: 30, sat: 1.0, mixToSky: 0.0 }, { toM: 90, sat: 0.8, mixToSky: 0.35 }, { toM: 400, sat: 0.4, mixToSky: 0.8, silhouette: true } ],
  patterns: ['truck-art lotus and paisley borders', 'block-print bootis (small repeated flowers)', 'jali grids (stars, hexagons)', 'rangoli dots at doorsteps', 'shutter stripes and painted letters', 'checker bands on kerbs (black and yellow)', 'sunburst grilles'],
  jewels: { bulbStrings: { spacingM: 0.6, colors: ['#FFD27A', '#FF8A5C', '#FFF2C4', '#7FE0FF'], twinkle: 0.15 }, kandils: { colors: ['#FF5A3C', '#FFB13B', '#E5197A'], glow: 1.2 }, tube: '#E8F8EE', haloPx: 18 },
  sparks: { colors: ['#FFB347', '#FF7A3C', '#FFE0A0'], perStall: [6, 20], riseMs: [0.3, 0.8], lifeS: [1.5, 4], sizePx: [1.5, 3.5], drift: 'curl noise, slow', additive: true }, // the signature particle
  sky: { sunDisc: { radiusDeg: 3.2, color: '#FFE2A8', halo: 0.35, sitsOnHorizonWest: true }, birds: { flocks: [1, 3], boids: true, size: 'crow' }, kites: { count: [3, 8], colors: ['#E5197A', '#FFD21F', '#3DAA3A', '#1F6E9C', '#FF5A3C'], tails: true } },
  life: { laundryFlutter: true, buntingSway: true, signSwing: 0.03, lampFlicker: 0.04, peopleBob: true, crowsOnWires: true },
};

// Dreamlight per district: wall washes, accents, signature dressing. Each district should be recognisable in one glance.
export const DISTRICT_DREAM = {
  colaba:    { walls: ['#F3E4C8', '#F2C7C0', '#BFDCCF', '#F1D9A7'], accent: '#2B7A8C', dressing: ['cafe awnings in stripes', 'gulmohar and palm trees', 'horse carriage (victoria) at the kerb', 'bulb strings over cafe doors'], sky: 'sea-light: a touch more blue and pink' },
  fort:      { walls: ['#E8CFA0', '#D6B98A', '#F3E4C8', '#C9AB7C'], accent: '#7A2B4A', dressing: ['stone arcades glowing gold inside', 'pavement booksellers', 'black-and-yellow taxis', 'clock faces lit'], sky: 'gold, statues and domes in silhouette' },
  kalbadevi: { walls: ['#F4B860', '#7FD0C8', '#F2C7C0', '#F4E3A6'], accent: '#E5197A', dressing: ['signs stacked three high', 'bulb strings every 8 m', 'cloth bolts spilling out', 'handcarts'], sky: 'mostly hidden by signs and strings' },
  bhendi:    { walls: ['#BFDCCF', '#D9EFE6', '#F3E4C8', '#AFC9E6'], accent: '#1F6E5C', dressing: ['green louvres everywhere', 'lanterns and tube lights', 'food stalls with sparks', 'carved timber balconies'], sky: 'warm haze through steam' },
  girgaon:   { walls: ['#F1D9A7', '#BFDCCF', '#D9C2E6', '#F4E3A6'], accent: '#E2A33A', dressing: ['chawl galleries with laundry', 'festival bunting', 'tulsi pots and rangoli at doors', 'carrom under a tube light'], sky: 'kites' },
  lamington: { walls: ['#F3E4C8', '#AFC9E6', '#F2C7C0'], accent: '#B3341F', dressing: ['cinema neon', 'Irani cafe corner', 'radio shop with a speaker'], sky: 'neon against blue' },
  marine:    { walls: ['#F4E3D0', '#F2D0C4', '#D9EFE6', '#F3E6B8'], accent: '#3FB7C9', dressing: ['ice-cream pastel deco fronts', 'the sea wall and a long curve of lamps', 'bhel carts with sparks', 'couples on the wall'], sky: 'the biggest sky: sun on the sea' },
  parel:     { walls: ['#C9714E', '#E8B48A', '#F1D9A7', '#BFDCCF'], accent: '#F2C318', dressing: ['mill chimneys with soft smoke', 'chawls', 'workers with tiffins', 'a temple bell and lamps'], sky: 'chimney silhouettes and smoke' },
  dadar:     { walls: ['#F4E3A6', '#BFDCCF', '#F2C7C0', '#F3E4C8'], accent: '#F7A823', dressing: ['marigold garlands heaped at the flower market', 'deco blocks', 'a temple spire', 'BEST depot'], sky: 'gold' },
  bandra:    { walls: ['#F2C7C0', '#AFC9E6', '#F4E3A6', '#C9E0A8', '#FFFFFF'], accent: '#2B5D8C', dressing: ['cottages with porches and crosses', 'bougainvillea in magenta', 'church lamps', 'the sea at the lane ends'], sky: 'pink sea light' },
};
