// Blue-hour sky and light swatch for the build: sky gradient west->east, fog, ambient, accents.
import './fonts.mjs';
import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs';
const { HERO } = await import('../../src/design/heromood.js');
const W = 1600, H = 700, c = createCanvas(W, H), g = c.getContext('2d'), S = HERO.sky;
const v = g.createLinearGradient(0, 0, 0, 460); v.addColorStop(0, S.zenith); v.addColorStop(0.55, S.mid); v.addColorStop(1, S.horizonEast); g.fillStyle = v; g.fillRect(0, 0, W, 460);
const w = g.createRadialGradient(0, 470, 20, 0, 470, 900); w.addColorStop(0, S.horizonWest); w.addColorStop(0.35, S.horizonWestHigh + 'cc'); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(0, 0, W, 460);
for (let i = 0; i < 14; i++) { const x = (i * 137) % W, y = 120 + (i * 53) % 220, k = 1 - x / W; g.fillStyle = k > 0.5 ? S.clouds.west + 'aa' : S.clouds.east + '88'; g.beginPath(); g.ellipse(x, y, 120 + (i % 3) * 40, 14, 0, 0, 7); g.fill(); }
// street silhouette with haze
const fogC = HERO.fog.color; g.fillStyle = '#4A4650'; for (let x = 0; x < W; x += 90) { const h = 140 + ((x * 7) % 9) * 18; g.fillRect(x, 460 - h, 86, h); }
g.fillStyle = fogC + 'aa'; g.fillRect(0, 300, W, 160);
// accents: lit windows, lamps, shops
for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? HERO.windows.bulb : HERO.windows.tube; g.fillRect((i * 97) % W, 330 + (i * 31) % 110, 10, 12); }
g.fillStyle = '#3A3640'; g.fillRect(0, 460, W, 240);
for (let i = 0; i < 6; i++) { const x = 120 + i * 270; const rg = g.createRadialGradient(x, 470, 4, x, 470, 60); rg.addColorStop(0, HERO.lamps.color); rg.addColorStop(1, 'rgba(255,154,60,0)'); g.fillStyle = rg; g.fillRect(x - 60, 410, 120, 120); }
g.font = '24px Teko'; g.fillStyle = '#FFF4D6'; g.fillText('HERO: blue-hour evening, 6:55 pm, late September. Sky gold in the west, blue overhead; haze is light, not dark.', 20, 600);
const sw = [['zenith', S.zenith], ['mid', S.mid], ['west', S.horizonWest], ['west high', S.horizonWestHigh], ['east', S.horizonEast], ['fog', fogC], ['ambient sky', HERO.ambient.hemiSky], ['ambient ground', HERO.ambient.hemiGround], ['sodium', HERO.lamps.color], ['tube', HERO.shops.tube], ['bulb', HERO.shops.bulb], ['afterglow', HERO.afterglow.color]];
sw.forEach(([n, col], i) => { g.fillStyle = col; g.fillRect(20 + i * 130, 620, 120, 40); g.fillStyle = '#FFF4D6'; g.font = '16px Teko'; g.fillText(n + ' ' + col, 20 + i * 130, 680); });
fs.writeFileSync('../progress/d25-bluehour.png', c.toBuffer('image/png')); console.log('ok');
