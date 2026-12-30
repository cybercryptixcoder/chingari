// Climate and weather: an in-game calendar moves through Bombay's seasons
// (dry winter haze, hot summer, pre-monsoon storms building through the
// afternoon, the monsoon's bursts and lulls, October's clear heat), and a seeded
// random walk inside each season drives cloud cover, cloud type, wind, haze,
// rain and how wet the streets are. Puddles outlast the rain. The season comes
// from the design stream (src/design/seasons.js, docs/design/WEATHER.md).
// N overrides the rain (auto -> rain -> dry -> auto); Y jumps a month ahead.
import { SEASONS, seasonFor } from './design/seasons.js';
import { rng, clamp, smooth } from './util.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LABEL = { winter: 'Winter', summer: 'Summer', premonsoon: 'Pre-monsoon', monsoon: 'Monsoon', october: 'October heat' };

export class Weather {
  constructor(q) {
    const now = new Date();
    this.month = now.getMonth() + 1; this.day = now.getDate();
    if (q.get('date')) { const [m, d] = q.get('date').split('-').map(Number); this.month = m; this.day = d || 15; }
    const seasonStart = { winter: [1, 10], summer: [4, 10], premonsoon: [6, 3], monsoon: [7, 20], october: [10, 20] };
    if (q.get('season') && seasonStart[q.get('season')]) [this.month, this.day] = seasonStart[q.get('season')];
    this.r = rng(1987); this.override = 'auto';
    // live state
    this.cover = 0.2; this.cirrus = 0; this.stratus = 0; this.tower = 0; this.dark = 0; this.rain = 0; this.wet = 0;
    this.wind = { x: 1.2, z: 0.6 }; this.windT = { x: 0, y: 0 }; this.gust = 0; this.fogMul = 1;
    this.burst = { raining: false, t: 0 }; this.storm = 0; this.lastHour = null;
    this.pickDayMood();
  }
  get season() { return seasonFor(this.month, this.day); }
  get label() { return `${this.day} ${MONTHS[this.month - 1]} · ${LABEL[this.season]}${this.override !== 'auto' ? (this.override === 'rain' ? ' · rain (N)' : ' · dry (N)') : ''}`; }
  advanceDay(n = 1) {
    for (let i = 0; i < n; i++) { this.day++; if (this.day > DAYS[this.month - 1]) { this.day = 1; this.month = this.month % 12 + 1; } }
    this.pickDayMood();
  }
  jumpMonth() { this.month = this.month % 12 + 1; this.day = Math.min(this.day, DAYS[this.month - 1]); this.pickDayMood(); }
  cycleOverride() { this.override = this.override === 'auto' ? 'rain' : this.override === 'rain' ? 'dry' : 'auto'; }
  // each day has a mood inside its season: how cloudy, how hazy, whether a storm comes
  pickDayMood() {
    const r = this.r, s = this.season;
    this.mood = {
      winter: { cover: 0.05 + r() * 0.2, cirrus: 0.4 + r() * 0.5, haze: 1.5 + r() * 0.4, mist: 0.5 + r() * 0.5 },
      summer: { cover: 0.1 + r() * 0.25, cirrus: r() * 0.3, haze: 1.0 + r() * 0.2, mist: 0 },
      premonsoon: { cover: 0.3 + r() * 0.3, cirrus: 0.2, haze: 1.25 + r() * 0.2, storm: r() < 0.55, stormHour: 16.5 + r() * 3, mist: 0 },
      monsoon: { cover: 0.85 + r() * 0.15, cirrus: 0, haze: 2.0 + r() * 0.4, heavy: 0.5 + r() * 0.5, mist: 0 },
      october: { cover: 0.12 + r() * 0.25, cirrus: 0.2 + r() * 0.3, haze: 0.7 + r() * 0.15, mist: 0 },
    }[s];
    this.moodSeason = s;
  }
  update(dt, hour) {
    if (this.lastHour !== null && hour < this.lastHour - 12) this.advanceDay(); // the clock passed midnight
    this.lastHour = hour;
    const s = this.season, m = this.mood, r = this.r, k = this.started ? 1 - Math.exp(-dt / 20) : 1; // weather moves over ~20 s; the first frame starts settled
    let coverT = m.cover, stratusT = 0, towerT = 0, darkT = 0, rainT = 0;
    if (s === 'premonsoon') { // cumulus build through the afternoon; some days break into a storm at dusk
      const build = smooth(11, 17, hour) * (1 - smooth(21, 23, hour));
      coverT = m.cover * 0.5 + build * 0.5; towerT = build;
      if (m.storm && hour > m.stormHour && hour < m.stormHour + 1.6) { rainT = 0.7 + 0.3 * Math.sin(hour * 9); darkT = 0.7; coverT = 0.95; stratusT = 0.5; this.gust = 1; }
      else this.gust = Math.max(0, this.gust - dt * 0.1) + build * 0.3 * dt;
    } else if (s === 'monsoon') { // rain in bursts with lulls of a few minutes between
      this.burst.t -= dt;
      if (this.burst.t <= 0) { this.burst.raining = !this.burst.raining; this.burst.t = this.burst.raining ? 50 + r() * 140 : 40 + r() * 160; this.burst.amt = (0.45 + r() * 0.55) * m.heavy + 0.2; }
      rainT = this.burst.raining ? this.burst.amt : 0.03; stratusT = 0.55 + rainT * 0.35; darkT = 0.25 + rainT * 0.5;
    }
    if (this.override === 'rain') { rainT = 0.9; stratusT = Math.max(stratusT, 0.7); darkT = Math.max(darkT, 0.6); coverT = Math.max(coverT, 0.9); }
    if (this.override === 'dry') { rainT = 0; }
    this.cover += (coverT - this.cover) * k; this.stratus += (stratusT - this.stratus) * k; this.tower += (towerT - this.tower) * k;
    this.dark += (darkT - this.dark) * k; this.cirrus += (m.cirrus - this.cirrus) * k; this.rain = rainT;
    if (!this.started) { this.started = true; this.wet = rainT > 0.1 ? 1 : (s === 'monsoon' ? 0.6 : 0); this.firstFrame = true; } else this.firstFrame = false;
    // wind turns slowly; clouds drift with it
    const a = Math.sin(performance.now() / 90000) * 0.8 + (s === 'monsoon' ? 2.2 : 0.4);
    const sp = (s === 'monsoon' ? 2.4 : s === 'premonsoon' ? 1.6 + this.gust : 0.9);
    this.wind.x = Math.cos(a) * sp; this.wind.z = Math.sin(a) * sp;
    this.windT.x += this.wind.x * dt * 0.0016; this.windT.y += this.wind.z * dt * 0.0016;
    // morning mist in winter, haze by season
    const mist = (m.mist || 0) * (1 - smooth(8, 10.5, hour)) * smooth(4.5, 6.5, hour);
    this.fogMul = 0.45 * (m.haze || 1) * (1 + mist * 1.2);
    this.mistNow = mist + (s === 'monsoon' ? 0.25 : 0) + this.rain * 0.3;
  }
  // after the rain stops the streets stay wet for a few minutes and dry slowly
  updateWet(dt, rainAmount) { this.wet = Math.max(rainAmount, this.wet - dt / (this.season === 'monsoon' ? 420 : 180)); return this.wet; }
  apply(sky) {
    const u = sky.uniforms;
    u.cloudAmt.value = this.cover; u.cirrus.value = this.cirrus; u.stratus.value = this.stratus; u.tower.value = this.tower; u.dark.value = this.dark;
    u.windT.value.set(this.windT.x, this.windT.y);
    sky.fogMul = this.fogMul; sky.sunMul = clamp(1 - this.stratus * 0.7 - this.cover * 0.25, 0.15, 1);
    sky.weatherKey = this.cover + this.stratus + this.dark;
    sky.season = SEASONS[this.season];
  }
}
