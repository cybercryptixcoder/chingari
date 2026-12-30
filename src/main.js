// Chingari: entry point. Sets up the renderer, world and loop.
import * as THREE from 'three';
import { buildAmbassador } from './ambassador.js';
import { Sky } from './sky.js';
import { Street } from './street.js';
import { FONTS as SIGN_FONTS } from './signs.js';
import { FONTS as DESIGN_FONTS } from './design/paint.js';
import { drawTitleCard, drawSpeedo } from './design/ui.js';
import { Rain } from './rain.js';
import { Post } from './post.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { wetRoad } from './street.js';
const FONTS = [...new Set([...SIGN_FONTS, ...Object.values(DESIGN_FONTS).flat()])];
import { Drive, ChaseCam } from './drive.js';
import { Traffic } from './traffic.js';
import { People } from './people.js';
import { City } from './map.js';
import { CityTraffic } from './citytraffic.js';
import { Audio } from './audio.js';
import { Weather } from './weather.js';
import { loadBaked } from './baked.js';
import { paintAtlas } from './map.js';
import { bakeOut } from './street.js';
import { updateSodium, SODIUM } from './sodium.js';
import { loadCourse, CourseDressing, CourseTraffic } from './course.js';
import { loadModels } from './models.js';
import { HERO } from './design/heromood.js';
import { GRADE_PRESETS } from './design/grade.js';
// the illustrated look (Shrek, Dec 30 09:37: "does it look like an environment you want to be part of?"): the playfulness of 60s-90s
// Bombay illustration as the style of the whole 3D world. Clean saturated colour, a painted golden-hour sky, ink lines, no mud.
const ILLU = new URLSearchParams(location.search).get('style') !== '0';
GRADE_PRESETS.illustrated = { toe: 0.03, shoulder: 0.86, contrast: 1.08, warm: 0.02, shTint: [-0.02, 0.0, 0.05], hiTint: [0.03, 0.015, -0.01], sat: 1.38, redBoost: 0.06, skyShift: 0.0, olive: 0.0,
  black: [0.05, 0.04, 0.09], white: [1.0, 0.98, 0.94], grain: 0.0, vignette: 0.16, haze: [0.98, 0.86, 0.80], hazeAmt: 0.0, bloom: { strength: 0.35, threshold: 0.9, radius: 0.55, tint: [1.0, 0.75, 0.55] } };

const q = new URLSearchParams(location.search);
const LOAD = window.__load = { start: Math.round(performance.now()) }; const mark = (k) => { if (LOAD[k] === undefined) LOAD[k] = Math.round(performance.now()); };
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1400);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

const sky = new Sky(renderer, scene); sky.setHour(q.get('hour') ? +q.get('hour') : 10.5);
await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(`40px "${f}"`))), new Promise((r) => setTimeout(r, 3000))]);
// the real city (default) or the old endless street (?mode=street)
mark('fonts');
LOAD.baked = await loadBaked(); mark('bakedLoaded');
if (q.get('bake') === '1') window.__bake = () => bakeOut(paintAtlas);
const MAPMODE = q.get('mode') !== 'street';
const city = MAPMODE ? new City(scene) : null; mark('cityMade');
// the course: one long drive down real streets, side streets closed off (?free=1 for the old open city)
const modelsP = MAPMODE && q.get('models') === '1' ? loadModels() : Promise.resolve({}); // the Blender-built assets (?models=1 while they're being checked; they stall the slow test renderer for now)
const course = MAPMODE && q.get('free') !== '1' ? await loadCourse() : null; if (course) city.course = course;
if (MAPMODE) { city.setModels(await modelsP); mark('models'); }
// the hero mood: a monsoon night just after the shower (?mood=weather for the changing weather and time of day)
const HEROON = q.get('mood') !== 'weather';
const HERO_HOUR = ILLU ? 17.7 : (HERO.hour || 18.9); // illustrated: the golden hour before dusk, warm sun on the facades, long shadows // blue hour (Shrek, Dec 30 07:04: a decent street, not a dark one)
if (HEROON && !q.get('hour')) sky.setHour(HERO_HOUR);
const HC = { v: new THREE.Vector3(), lav: new THREE.Color('#7F88AE'), zen: new THREE.Color(HERO.sky.zenith), mid: new THREE.Color(HERO.sky.mid || HERO.sky.zenith), west: new THREE.Color(HERO.sky.horizonWest || '#F2A65A'), hs: new THREE.Color(HERO.ambient.hemiSky), hg: new THREE.Color(HERO.ambient.hemiGround), fog: new THREE.Color(HERO.fog.color), westFog: new THREE.Color(HERO.fog.westTint || '#C9A98E') };
const street = MAPMODE ? { update() {}, setNight(n) { city.setNight(n); }, setWet(k) { city.setWet(k); }, junctionAt: () => null, colliders: () => [] } : new Street(scene);
let snapped = !MAPMODE;
// minimap: the real roads around the car, turned so the way you're facing is up; the road's period name under it
const mapbox = document.getElementById('mapbox'), mm = document.getElementById('minimap').getContext('2d'), whereEl = document.getElementById('where');
if (MAPMODE) mapbox.classList.add('on');
let mmT = 0, lastWhere = '';
const RCOL = { motorway: '#f2c14a', trunk: '#f2c14a', primary: '#f0d28a', secondary: '#efe2bd', tertiary: '#e6dccb' };
function drawMinimap(dt) {
  mmT -= dt; if (mmT > 0 || !city || !city.index) return; mmT = 0.12;
  const S = 360, R = 230, k = S / 2 / R, x = car.position.x, z = car.position.z, h = drive.heading;
  mm.save(); mm.clearRect(0, 0, S, S); mm.beginPath(); mm.arc(S / 2, S / 2, S / 2, 0, 7); mm.clip();
  mm.fillStyle = '#2b2622'; mm.fillRect(0, 0, S, S);
  mm.translate(S / 2, S / 2); mm.rotate(h); mm.lineCap = 'round'; mm.lineJoin = 'round';
  for (const pass of [0, 1]) for (const rd of city.roadsNear(x, z, R)) {
    mm.strokeStyle = pass ? (RCOL[rd.cls] || '#bdb3a2') : '#16120f'; mm.lineWidth = Math.max(2.5, rd.w * k) + (pass ? 0 : 3);
    if (course && pass) mm.strokeStyle = '#6b6258';
    mm.beginPath(); rd.pts.forEach((p, i) => { const px = (p[0] - x) * k, pz = (p[1] - z) * k; i ? mm.lineTo(px, pz) : mm.moveTo(px, pz); }); mm.stroke();
  }
  if (course) { mm.strokeStyle = '#f2c14a'; mm.lineWidth = 9; mm.beginPath(); let on = false; for (const p of course.pts) { const px = (p[0] - x) * k, pz = (p[1] - z) * k; if (Math.abs(px) > S || Math.abs(pz) > S) { on = false; continue; } on ? mm.lineTo(px, pz) : mm.moveTo(px, pz); on = true; } mm.stroke(); }
  mm.restore();
  // the car: a red arrow pointing up
  mm.fillStyle = '#d7261e'; mm.strokeStyle = '#fff3dc'; mm.lineWidth = 3; mm.beginPath(); mm.moveTo(S / 2, S / 2 - 16); mm.lineTo(S / 2 + 11, S / 2 + 12); mm.lineTo(S / 2, S / 2 + 6); mm.lineTo(S / 2 - 11, S / 2 + 12); mm.closePath(); mm.fill(); mm.stroke();
  const nr = city.nearestRoad(x, z, 18), name = nr ? city.roadName(nr.rd) : '';
  const [lat, lon] = city.toLatLon(x, z), area = city.areaName(lat, lon), w = `${name || '&nbsp;'}<small>${area}</small>`;
  if (w !== lastWhere) { whereEl.innerHTML = w; lastWhere = w; }
} window.__dbgCity = q.get('dbg');
const car = buildAmbassador({ color: 0xefe9da }); car.position.set(-1.6, 0, -6 - (+q.get('z') || 0)); scene.add(car); // ?z=metres starts further down the street
// the street itself in the paint, chrome and glass: a small cube camera at the car, refreshed a few times a second
const carEnvRTs = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType })); let envI = 0;
const carEnvCam = new THREE.CubeCamera(0.5, 160, carEnvRTs[0]); scene.add(carEnvCam);
const carMats = new Set(); car.traverse((o) => { if (o.material && (o.material.isMeshPhysicalMaterial || o.material.metalness > 0.4)) carMats.add(o.material); });
if (MAPMODE) { carMats.add(city.m.wall); city.m.wall.envMapIntensity = 0.9; } // the windows reflect the street too
let carEnvT = 0;
function updateCarEnv(dt) {
  if (q.get('env') === '0') return;
  carEnvT -= dt; if (carEnvT > 0) return; carEnvT = quality === 'high' ? 0.25 : 1.0;
  // two cubes taken in turn, so nothing samples the cube while it is being drawn
  const carEnvRT = carEnvRTs[envI]; envI = 1 - envI; carEnvCam.renderTarget = carEnvRT;
  carEnvCam.position.set(car.position.x, 1.2, car.position.z);
  const sAU = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; // reuse this frame's shadows instead of redrawing them six times
  car.visible = false; carEnvCam.update(renderer, scene); car.visible = true; renderer.shadowMap.autoUpdate = sAU;
  for (const m of carMats) { const first = !m.envMap; m.envMap = carEnvRT.texture; if (first) { m.envMapIntensity = m.envMapIntensity || 1; m.needsUpdate = true; } }
}
const drive = new Drive(car), chase = new ChaseCam(cam);
// headlights: one spot light that the car carries, on after dusk
const beam = new THREE.SpotLight(0xffe2b0, 0, 70, 0.55, 0.6, 1.4); beam.position.set(0, 0.8, -2.1); beam.target.position.set(0, 0, -20);
if (HEROON) { beam.angle = 0.59; beam.distance = 40; beam.penumbra = 0.45; beam.decay = 1.2; } // 34°, 42 m: the road ahead is the brightest thing you see
car.add(beam, beam.target);
// a cool fill light that rides with the camera, the way racing games keep the car readable at night: short range, so only the car takes it
const carFill = new THREE.PointLight(0x9fb4d8, 0, 10, 1.6); scene.add(carFill);
street.update(car.position.z, 0, true);
let dressing = null; if (course) { await city.ready; dressing = new CourseDressing(scene, course, (x, z) => city.toLatLon(x, z), 6); }
const traffic = course ? new CourseTraffic(scene, course) : MAPMODE ? new CityTraffic(scene, city) : new Traffic(scene);
const people = new People(scene, course ? 220 : 170, MAPMODE ? city : null, course);
const audio = new Audio();
const rain = new Rain(scene); // N toggles the monsoon; ?rain=1 starts in it
const weather = new Weather(q); // seasons, clouds, haze and rain that change like Bombay's weather
if (q.get('rain')) { weather.override = 'rain'; rain.target = 1; rain.amount = 1; } else if (HEROON) weather.override = 'dry'; // just after the shower: no rain falling, the road still wet
window.__weather = weather;
if (q.get('cam')) chase.mode = +q.get('cam') % 5; // ?cam=1 driver's seat, 2 bonnet, 3 aerial, 4 sky
const carVel = new THREE.Vector3();
const post = new Post(renderer, scene, cam, q.get('local') ? 0 : 4); if (q.get('post') === '0') post.enabled = false; // G toggles bloom + grade
// wet-road reflection: a mirror camera under a plane just above the tarmac, rendered at half size only while wet
const mirror = new Reflector(new THREE.PlaneGeometry(10, 10), { textureWidth: Math.round(innerWidth / 2), textureHeight: Math.round(innerHeight / 2), clipBias: 0.003, multisample: 0 });
mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.045; mirror.updateMatrixWorld(true);
const wetU = { tRefl: { value: mirror.getRenderTarget().texture }, reflMatrix: { value: new THREE.Matrix4() }, wet: { value: 0 }, rtime: { value: 0 } };
wetRoad(wetU);
// rain on the windscreen in the driver's seat: drops gather on a 2D canvas and the wiper wipes them in an arc
const glass = document.getElementById('glass'), gg = glass.getContext('2d'); let wipePhase = 0, lastWipeA = -1.45, drops = [];
function glassUpdate(dt, k, angle, on) {
  glass.style.display = on ? 'block' : 'none'; if (!on) { drops.length = 0; return; }
  const W = Math.round(innerWidth / 2), H = Math.round(innerHeight / 2); if (glass.width !== W || glass.height !== H) { glass.width = W; glass.height = H; }
  const add = k * dt * 140 * (1 + Math.abs(drive.v) * 0.04); for (let i = 0; i < add; i++) if (drops.length < 900) drops.push({ x: Math.random() * W, y: Math.random() * H * 0.82, r: 0.8 + Math.random() * 2.6 * (W / 640), t: 0 });
  // the wiper's pivot sits low on the glass; anything its sweep passed since the last frame is cleared
  const a0 = Math.min(lastWipeA, angle), a1 = Math.max(lastWipeA, angle), py = H * 1.02, L = H * 0.98;
  if (a1 - a0 > 1e-3) for (const px of [W * 0.12, W * 0.55]) drops = drops.filter((d) => { const ang = Math.atan2(py - d.y, d.x - px) - Math.PI / 2; return !(Math.hypot(d.x - px, d.y - py) < L && ang >= a0 - 0.02 && ang <= a1 + 0.02); });
  for (const d of drops) { d.t += dt; if (d.r > 2.4 && Math.random() < dt * 0.6) d.y += d.r * 3; } // heavy drops run down
  gg.clearRect(0, 0, W, H);
  for (const d of drops) {
    gg.fillStyle = 'rgba(200,210,220,0.18)'; gg.beginPath(); gg.arc(d.x, d.y, d.r, 0, 7); gg.fill();
    gg.fillStyle = 'rgba(255,255,255,0.35)'; gg.beginPath(); gg.arc(d.x - d.r * 0.3, d.y - d.r * 0.35, d.r * 0.35, 0, 7); gg.fill();
  }
  lastWipeA = angle;
}
const mirrorInv = new THREE.Matrix4(), blankTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blankTex.needsUpdate = true;
for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => { audio.start(); document.getElementById('start').classList.add('gone'); });
if (q.get('auto')) document.getElementById('start').classList.add('gone');

// input: keyboard + touch buttons
const keys = new Set();
addEventListener('keydown', (e) => { keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); onKey(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
const touch = { steer: 0, throttle: 0, brake: 0 };
for (const el of document.querySelectorAll('[data-touch]')) {
  const k = el.dataset.touch;
  const on = (v) => (e) => { e.preventDefault(); if (k === 'left') touch.steer = v ? 1 : 0; if (k === 'right') touch.steer = v ? -1 : 0; if (k === 'gas') touch.throttle = v; if (k === 'brake') touch.brake = v; };
  el.addEventListener('pointerdown', on(1)); el.addEventListener('pointerup', on(0)); el.addEventListener('pointerleave', on(0));
}
function onKey(code) {
  if (code === 'KeyC') chase.mode = (chase.mode + 1) % 3;
  if (code === 'KeyT') { sky.setHour(sky.hour + 2); }
  if (code === 'KeyR') { drive.heading = 0; drive.v = 0; car.position.x = -1.6; }
  if (code === 'KeyP') sky.auto = !sky.auto;
  if (code === 'KeyM') audio.setMuted(!audio.muted);
  if (code === 'KeyN') weather.cycleOverride(); // auto -> rain -> dry -> auto
  if (code === 'KeyY') weather.jumpMonth();
  if (code === 'KeyG') post.enabled = !post.enabled;
  if (code === 'KeyQ') setQuality(quality === 'high' ? 'low' : 'high');
}
function input() {
  const L = keys.has('ArrowLeft') || keys.has('KeyA'), R = keys.has('ArrowRight') || keys.has('KeyD');
  return {
    steer: (L ? 1 : 0) - (R ? 1 : 0) + touch.steer,
    throttle: (keys.has('ArrowUp') || keys.has('KeyW')) ? 1 : touch.throttle,
    brake: (keys.has('ArrowDown') || keys.has('KeyS')) ? 1 : touch.brake,
    handbrake: keys.has('Space'), horn: keys.has('KeyH'),
  };
}

// Q: high quality (facade relief, full resolution) or low (flat facades, lower resolution) for slower machines
let quality = q.get('q') === 'low' ? 'low' : 'high';
function setQuality(v) {
  quality = v; if (MAPMODE) city.U.relief.value = v === 'high' ? 1 : 0;
  renderer.setPixelRatio(v === 'high' ? Math.min(devicePixelRatio, 1.75) : Math.min(devicePixelRatio, 1) * 0.75);
  renderer.setSize(innerWidth, innerHeight); post.resize();
}
if (quality === 'low') setQuality('low');
const hud = { speed: document.getElementById('speed'), gear: document.getElementById('gear'), clock: document.getElementById('clock'), season: document.getElementById('season') };
// painted title card and enamel speed dial from the design stream; plain HTML stays as the fallback
let speedo = null, speedoKey = '';
try {
  const tc = document.getElementById('titlecard');
  drawTitleCard(tc.getContext('2d'), tc.width, tc.height);
  document.getElementById('card').classList.add('painted');
  const sc = document.getElementById('speedo');
  speedo = sc.getContext('2d'); document.getElementById('hud').classList.add('painted');
} catch (e) { console.warn('painted UI unavailable', e); speedo = null; }
function drawHudDial(kmh, gear) {
  const key = Math.round(kmh) + '|' + gear; if (!speedo || key === speedoKey) return; speedoKey = key;
  try { speedo.clearRect(0, 0, 360, 360); drawSpeedo(speedo, 180, 180, 170, kmh, String(gear)); }
  catch (e) { document.getElementById('hud').classList.remove('painted'); speedo = null; }
}
const world = { obstacles: [] };
const auto = q.get('auto') ? 1 : 0; // automated screenshot runs drive themselves
let last = performance.now(), frames = 0, fpsT = 0;
window.__stats = {}; window.__scene = scene; // for the test harness
let frameN = 0, ftAcc = 0, ftN = 0;
function frame(now) {
  const fStart = performance.now(); frameN++; if (frameN === 1) mark('firstFrameStart');
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const inp = input();
  if (auto && !q.get('stay')) { inp.throttle = 0.6; if (!drive.v) drive.v = 11;
    if (course && course.here) { const a = course.at(course.here.s + 10), tx = a.x + a.fz * a.hw * 0.4 - car.position.x, tz = a.z - a.fx * a.hw * 0.4 - car.position.z; let dh = Math.atan2(-tx, -tz) - drive.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); inp.steer = Math.max(-1, Math.min(1, dh * 3)); } }
  if (MAPMODE) {
    city.update(car.position, LOAD.streetReady ? 6 : 28);
    if (course && !snapped && city.lat0 !== undefined) { // start on the course: ?at=lat,lon or ?s=metres along it
      let s = +(q.get('s') || 8); if (q.get('at')) { const [la, lo] = q.get('at').split(',').map(Number), [ax, az] = city.toXZ(la, lo); s = course.locate(ax, az).s; }
      const a = course.at(s); car.position.set(a.x + a.fz * a.hw * 0.4, 0, a.z - a.fx * a.hw * 0.4); drive.heading = Math.atan2(-a.fx, -a.fz) + (+q.get('yaw') || 0); course.hint = a.i; snapped = true;
    }
    if (!snapped && city.lat0 !== undefined && q.get('at') && !car.userData.atSet) { // ?at=lat,lon starts somewhere else
      const [la, lo] = q.get('at').split(',').map(Number), [ax, az] = city.toXZ(la, lo); car.position.set(ax, 0, az); car.userData.atSet = true;
    }
    if (!snapped && (!q.get('at') || car.userData.atSet)) { // start on the nearest real road, pointing along it
      const nr = city.nearestRoad(car.position.x, car.position.z, 400);
      if (nr) { const [x0, z0] = nr.rd.pts[nr.k], [x1, z1] = nr.rd.pts[nr.k + 1]; car.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); drive.heading = nr.dir; snapped = true; }
    }
    const near = city.wallsNear(car.position.x, car.position.z);
    world.walls = near.walls; world.obstacles = near.poles.concat(traffic.obstacles());
    if (dressing) { const dw = dressing.wallsNear(car.position.x, car.position.z); for (const w of dw) (w.pole ? world.obstacles : world.walls).push(w); }
  } else {
    world.junction = street.junctionAt(car.position.z);
    world.obstacles = street.colliders(car.position.z).filter((c) => c.pole).concat(traffic.obstacles());
  }
  traffic.update(dt, drive); traffic.setNight(sky.nightLevel); people.update(dt, drive, traffic);
  audio.update(dt, drive, inp);
  for (const h of traffic.honks.splice(0)) audio.honk(h.kind, h.x - car.position.x, h.z - car.position.z);
  drive.update(dt, inp, world);
  if (course && snapped) course.clampCar(drive);
  weather.update(dt, sky.hour); weather.apply(sky); if (post.enabled && post.flags.air && quality === 'high') sky.fogMul *= 0.5; rain.target = weather.rain; if (weather.firstFrame) rain.amount = weather.rain;
  const wet = HEROON && !q.get('rain') ? (ILLU ? 0.12 : HERO.wet ?? 0.55) : weather.updateWet(dt, rain.amount);
  sky.rain = rain.amount; sky.update(dt, car.position);
  if (HEROON) { // one mood: blue hour, about 6:50 pm. The sky still glows gold low down under a deep blue, the lamps and shops have just come on,
    // and there's enough light left that faces, buildings and the car read; a little mist ends the view
    if (ILLU) { // a painted sky: clear blue overhead, peach and gold at the horizon; soft bright ambient; a light pastel haze instead of brown smog
      const u = sky.uniforms; u.zenith.value.set('#3f74c4'); u.horizon.value.set('#9cc0ea'); u.haze.value.set('#f7d3a8');
      sky.hemi.color.set('#b9d0f5'); sky.hemi.groundColor.set('#d9a67e'); sky.hemi.intensity = 1.05; sky.sun.intensity *= 1.25;
      scene.fog.color.set('#e9cdb8'); scene.fog.density = 0.0045; renderer.toneMappingExposure = 1.05; sky.nightLevel = Math.max(sky.nightLevel, 0.25);
    } else {
    sky.nightLevel = Math.max(sky.nightLevel, 0.72);
    const u = sky.uniforms; const wf = cam.getWorldDirection(HC.v), westness = Math.max(0, -wf.x / (Math.hypot(wf.x, wf.z) || 1) - 0.77) / 0.23; // gold only when you face within about 40 degrees of west
    u.zenith.value.copy(HC.zen); u.horizon.value.copy(HC.mid); u.haze.value.copy(HC.lav).lerp(HC.west, 0.7 * westness); // blue overhead, lavender-blue at the horizon, a gold band toward the west
    sky.hemi.color.copy(HC.hs); sky.hemi.groundColor.copy(HC.hg); sky.hemi.intensity = HERO.ambient.intensity; // soft blue-violet ambient is the main light
    scene.fog.color.copy(HC.fog).lerp(HC.westFog, 0.6 * westness); scene.fog.density = HERO.fog.density * 0.72; renderer.toneMappingExposure = HERO.exposure; // distance goes into light haze, never black
    }
  }  street.setNight(sky.nightLevel); street.setWet(wet); people.rain = rain.amount; audio.setRain(rain.amount);
  beam.intensity = sky.nightLevel * (HEROON ? 140 : 60); // in the hero mood the headlights are the key light
  carFill.intensity = HEROON ? sky.nightLevel * 5 : 0; carFill.position.copy(cam.position).lerp(car.position, 0.35); carFill.position.y += 1.2;
  for (const l of car.userData.lights.head) l.material.emissiveIntensity = sky.nightLevel * 5;
  for (const l of car.userData.lights.tail) l.material.emissiveIntensity = sky.nightLevel * 2 + (inp.brake ? 3 : 0);
  street.update(car.position.z);
  chase.walls = world.walls; chase.update(dt, drive);
  carVel.set(-Math.sin(drive.heading) * drive.v, 0, -Math.cos(drive.heading) * drive.v);
  rain.update(dt, cam, carVel, sky.nightLevel);
  // wipers run while it rains, and finish their stroke before parking
  if (rain.amount > 0.1 || Math.sin(wipePhase / 2) ** 2 > 0.002) wipePhase += dt * 4.2;
  const wipeA = -1.45 + 1.55 * Math.sin(wipePhase / 2) ** 2;
  for (const w of car.userData.wipers) w.rotation.z = wipeA;
  glassUpdate(dt, rain.amount, wipeA, chase.mode === 1 && rain.amount > 0.05);
  wetU.wet.value = wet; wetU.rtime.value += dt;
  if (wet > 0.02) {
    mirror.position.set(cam.position.x, 0.045, cam.position.z); mirror.updateMatrixWorld(true);
    rain.mesh.visible = false; wetU.tRefl.value = blankTex; wetU.wet.value = 0; // the road must not sample the target it is drawn into
    mirror.onBeforeRender(renderer, scene, cam);
    rain.mesh.visible = true; wetU.tRefl.value = mirror.getRenderTarget().texture; wetU.wet.value = wet;
    wetU.reflMatrix.value.copy(mirror.material.uniforms.textureMatrix.value).multiply(mirrorInv.copy(mirror.matrixWorld).invert());
  }
  updateCarEnv(dt);
  if (MAPMODE) { cam.updateMatrixWorld(); updateSodium(dressing ? dressing.lampsNear(car.position.x, car.position.z) : city.lampsNear(), cam, sky.nightLevel * (HEROON ? 0.85 : 1), sky.sun); SODIUM.giOn.value = quality === 'high' ? 1 : 0; }
  { // light shafts: strongest with a low sun in hazy or misty air, gone under cloud and at night
    const sd = sky.uniforms.sunDir.value, low = 1 - Math.min(1, Math.max(0, (sd.y - 0.08) / 0.5));
    const k = (0.35 + 0.65 * low) * Math.max(0, Math.min(1, sd.y * 8)) * sky.sunMul * (1 - rain.amount) * Math.min(1.6, weather.fogMul + 0.3) * (quality === 'high' ? 1.2 : 0);
    post.setSun(cam, sd, k, sky.sun.color);
  }
  { // smoke and air, focus on the car
    const sc = sky.sun.color.clone().multiplyScalar(sky.sun.intensity * (HEROON ? 0.03 : 0.12));
    post.setAir({ sunDir: sky.uniforms.sunDir.value, sunCol: sc, haze: scene.fog.color, density: scene.fog.density * 0.6 + 0.0004, falloff: weather.season === 'winter' ? 24 : 34,
      mist: weather.mistNow || 0, wind: weather.wind, lampsV: SODIUM.lampV.value, lampK: sky.nightLevel * (HEROON ? 0.9 : 2.2), time: performance.now() / 1000,
      focus: Math.max(15, chase.mode === 0 ? cam.position.distanceTo(car.position) + 0.3 : 30), quality });
  }
  post.preset = HEROON ? (ILLU ? 'illustrated' : HERO.grade || 'bluehour') : null; post.illustrated = ILLU; post.style.uniforms.k.value = ILLU ? 1 : 0; post.update(dt, sky.nightLevel, rain.amount, sky.hour, weather.season); post.render(scene, cam);
  if (MAPMODE) drawMinimap(dt);
  hud.speed.textContent = Math.round(drive.speedKmh); hud.gear.textContent = drive.v < -0.2 ? 'R' : drive.gear;
  drawHudDial(Math.abs(drive.speedKmh), hud.gear.textContent);
  const hh = Math.floor(sky.hour), mm = Math.floor((sky.hour - hh) * 60);
  hud.clock.textContent = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
  if (hud.season) hud.season.textContent = HEROON ? (ILLU ? 'Evening' : 'Evening · after the rain') : weather.label;
  { const ft = performance.now() - fStart; if (frameN === 1) mark('firstFrameEnd'); if (frameN > 5) { ftAcc += ft; ftN++; LOAD.frameMs = +(ftAcc / ftN).toFixed(1); LOAD.lastFrameMs = +ft.toFixed(1); }
    if (MAPMODE && city.index && frameN % 10 === 0) { const st = city.loadState(car.position); if (st.near) mark('streetReady'); if (st.kit) mark('buildingsReady'); LOAD.cells = st.cells; LOAD.tris = renderer.info.render.triangles; } }
  frames++; fpsT += dt; if (fpsT > 1) { window.__stats = { fps: Math.round(frames / fpsT), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, z: Math.round(car.position.z), x: +car.position.x.toFixed(1), car: [car.position.x, car.position.z].map((v) => +v.toFixed(1)), cam: [cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(1)), heading: +drive.heading.toFixed(2) }; frames = 0; fpsT = 0; }
}
renderer.setAnimationLoop((t) => { frame(t); const ft = performance.now() - (window.__fs || 0); });

document.body.classList.add('ready');
