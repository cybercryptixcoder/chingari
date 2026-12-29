// All sound is synthesised with Web Audio: the Ambassador's engine (a
// detuned sawtooth pair + rumble through a low-pass that opens with
// throttle), its horn, honks from other traffic placed in stereo by
// distance, and a street bed of filtered noise with the odd bicycle bell.
export class Audio {
  constructor() { this.ctx = null; this.muted = false; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = new (window.AudioContext || window.webkitAudioContext)(); this.ctx = C;
    this.master = C.createGain(); this.master.gain.value = 0.7; this.master.connect(C.destination);
    // engine
    this.eGain = C.createGain(); this.eGain.gain.value = 0;
    this.eFilt = C.createBiquadFilter(); this.eFilt.type = 'lowpass'; this.eFilt.frequency.value = 400; this.eFilt.Q.value = 3;
    this.o1 = C.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = C.createOscillator(); this.o2.type = 'sawtooth'; this.o2.detune.value = 18;
    this.sub = C.createOscillator(); this.sub.type = 'triangle';
    const sg = C.createGain(); sg.gain.value = 0.6;
    for (const o of [this.o1, this.o2]) { o.connect(this.eFilt); o.start(); }
    this.sub.connect(sg); sg.connect(this.eFilt); this.sub.start();
    // a little lumpy "putt-putt" via an amplitude LFO
    this.lfo = C.createOscillator(); this.lfoG = C.createGain(); this.lfoG.gain.value = 0.25; this.lfo.connect(this.lfoG); this.lfoG.connect(this.eGain.gain); this.lfo.start();
    this.eFilt.connect(this.eGain); this.eGain.connect(this.master);
    // noise buffer shared by ambience and tyres
    const len = C.sampleRate * 2, buf = C.createBuffer(1, len, C.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; } // brown noise
    this.noise = buf;
    const amb = C.createBufferSource(); amb.buffer = buf; amb.loop = true;
    const af = C.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 500; af.Q.value = 0.4;
    this.ambG = C.createGain(); this.ambG.gain.value = 0.25; amb.connect(af); af.connect(this.ambG); this.ambG.connect(this.master); amb.start();
    const road = C.createBufferSource(); road.buffer = buf; road.loop = true; this.roadG = C.createGain(); this.roadG.gain.value = 0;
    const rf = C.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 900; road.connect(rf); rf.connect(this.roadG); this.roadG.connect(this.master); road.start();
    // horn: two detuned square waves, the classic two-note bleat
    this.hornG = C.createGain(); this.hornG.gain.value = 0;
    const hf = C.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 900; hf.Q.value = 1.2;
    for (const f of [392, 494]) { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(hf); o.start(); }
    hf.connect(this.hornG); this.hornG.connect(this.master);
    this.bellT = 3;
    // monsoon: hiss of rain on tin and tar, under the street
    const rs = C.createBufferSource(); rs.buffer = buf; rs.loop = true; rs.playbackRate.value = 1.7;
    const rh = C.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 700; this.rainG = C.createGain(); this.rainG.gain.value = 0;
    rs.connect(rh); rh.connect(this.rainG); this.rainG.connect(this.master); rs.start();
  }
  setRain(k) { if (this.rainG) this.rainG.gain.setTargetAtTime(0.55 * k, this.ctx.currentTime, 0.5); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.7; }
  update(dt, drive, inp) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, rpm = drive.rpm, f = rpm / 60 * 2; // 4-stroke 4-cyl: 2 pulses per rev
    this.o1.frequency.setTargetAtTime(f, t, 0.05); this.o2.frequency.setTargetAtTime(f * 1.005, t, 0.05); this.sub.frequency.setTargetAtTime(f / 2, t, 0.05);
    this.lfo.frequency.setTargetAtTime(f / 4, t, 0.05);
    this.eFilt.frequency.setTargetAtTime(250 + inp.throttle * 900 + rpm * 0.12, t, 0.08);
    this.eGain.gain.setTargetAtTime(0.09 + inp.throttle * 0.1, t, 0.1);
    this.roadG.gain.setTargetAtTime(Math.min(0.25, Math.abs(drive.v) / 120), t, 0.2);
    this.hornG.gain.setTargetAtTime(inp.horn ? 0.22 : 0, t, 0.015);
    this.bellT -= dt; if (this.bellT < 0) { this.bellT = 4 + Math.random() * 9; this.bell(); }
  }
  honk(kind, dx, dz) { // traffic honk at offset (dx, dz) from the player
    if (!this.ctx || this.muted) return;
    const C = this.ctx, t = C.currentTime, dist = Math.hypot(dx, dz); if (dist > 120) return;
    const g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null;
    const vol = 0.18 / (1 + dist / 12), dur = 0.15 + Math.random() * 0.45, freqs = kind === 'deep' ? [233, 277] : kind === 'squeak' ? [880, 990] : [415 + Math.random() * 120, 523 + Math.random() * 60];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500 / (1 + dist / 40);
    for (const fr of freqs) { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + dur + 0.1); }
    f.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, dx / 15)); g.connect(p); p.connect(this.master); } else g.connect(this.master);
  }
  bell() { // a bicycle bell somewhere on the street
    const C = this.ctx, t = C.currentTime, g = C.createGain(); g.gain.value = 0;
    for (let k = 0; k < 2; k++) { const s = t + k * 0.13; g.gain.setValueAtTime(0.04, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.12); }
    for (const fr of [2400, 3600]) { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + 0.4); }
    const p = C.createStereoPanner(); p.pan.value = Math.random() * 2 - 1; g.connect(p); p.connect(this.master);
  }
}
