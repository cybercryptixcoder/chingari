// Sound, made in WebAudio from noise and oscillators (no files): the street's murmur, the local train heard far off,
// then thundering over the bridge with the clack of its wheels on the rail joints and a two-tone horn, then fading.
// Browsers only allow sound after a tap or a key, so it starts on the first one.
export class Sound {
  constructor() { this.ok = false; }
  start() {
    if (this.ok) return; this.ok = true;
    const C = this.c = new (window.AudioContext || window.webkitAudioContext)();
    const noise = (sec = 2) => { const b = C.createBuffer(1, C.sampleRate * sec, C.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } return b; };
    const white = (sec = 1) => { const b = C.createBuffer(1, C.sampleRate * sec, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    this.master = C.createGain(); this.master.gain.value = 0.8; this.master.connect(C.destination);
    // the street: a low warm murmur
    const st = C.createBufferSource(); st.buffer = noise(4); st.loop = true; const sf = C.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 420; sf.Q.value = 0.6;
    const sg = C.createGain(); sg.gain.value = 0.10; st.connect(sf).connect(sg).connect(this.master); st.start();
    // the train: a rumble whose loudness and brightness follow the distance
    const tr = C.createBufferSource(); tr.buffer = noise(4); tr.loop = true; this.tf = C.createBiquadFilter(); this.tf.type = 'lowpass'; this.tf.frequency.value = 200;
    this.tg = C.createGain(); this.tg.gain.value = 0; tr.connect(this.tf).connect(this.tg).connect(this.master); tr.start();
    this.white = white(0.2); this.lastClack = 0; this.hornDone = false;
  }
  clack(gain) {   // a wheel set crossing a rail joint: a short filtered knock
    const C = this.c, s = C.createBufferSource(); s.buffer = this.white; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 300; f.Q.value = 2;
    const g = C.createGain(); g.gain.setValueAtTime(gain, C.currentTime); g.gain.exponentialRampToValueAtTime(0.001, C.currentTime + 0.09); s.connect(f).connect(g).connect(this.master); s.start(); s.stop(C.currentTime + 0.12);
  }
  clink() {   // iron chain links knocking: three quick bright knocks
    for (let k = 0; k < 3; k++) setTimeout(() => this.clack(0.25), k * 70 + Math.random() * 30);
  }
  snap() {    // a chain link giving way: a sharp crack and a ring
    const C = this.c, t = C.currentTime; this.clack(0.6);
    const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = 1800 + Math.random() * 400; const g = C.createGain();
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.55);
  }
  whoosh() {  // the board falling past: filtered noise sweeping down
    const C = this.c, t = C.currentTime, s = C.createBufferSource(); s.buffer = this.white; s.loop = true;
    const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(250, t + 0.9);
    const g = C.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 0.95);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 1.0);
  }
  horn() {
    const C = this.c, t = C.currentTime;
    for (const [f0, at, len] of [[440, 0, 0.45], [370, 0.5, 0.7]]) {
      for (const f of [f0, f0 * 1.5]) {
        const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
        const g = C.createGain(); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(0.05, t + at + 0.05); g.gain.setValueAtTime(0.05, t + at + len - 0.08); g.gain.linearRampToValueAtTime(0, t + at + len);
        o.connect(lp).connect(g).connect(this.master); o.start(t + at); o.stop(t + at + len + 0.05);
      }
    }
  }
  // d: distance of the train's middle from the bridge's centre (m); v: speed (m/s); near: 0..1
  update(d, v, near, t) {
    if (!this.ok) return;
    const C = this.c, k = 1 / (1 + (d / 45) ** 2);
    this.tg.gain.setTargetAtTime(0.03 + 0.55 * k, C.currentTime, 0.15); this.tf.frequency.setTargetAtTime(120 + 900 * k, C.currentTime, 0.2);
    if (k > 0.12 && t - this.lastClack > 23 / Math.max(v, 1) * (Math.random() < 0.5 ? 0.12 : 0.2)) { this.lastClack = t; this.clack(0.04 + 0.3 * k); }
    if (d < 140 && d > 90 && !this.hornDone) { this.hornDone = true; this.horn(); }
    if (d > 160) this.hornDone = false;
  }
}
