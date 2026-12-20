/* ============================================================================
   5. Procedural soundscape — WebAudio synthesis + synthesized PA voice
   ========================================================================== */
class AudioEngine {
  constructor() {
    this.ctx = null; this.ready = false; this.muted = false; this.volume = 0.86;
    this.rainTarget = 0.0; this.rainLevel = 0.0; this.trainTarget = 0.0; this.trainLevel = 0.0; this.trainSpeed = 0;
    this._lastDrip = 0; this._voices = []; this._voicePicked = false;
  }
  init() {
    if (this.ready) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = this.ctx = new AC({ latencyHint: 'interactive' });
      const master = this.master = ctx.createGain(); master.gain.value = this.volume;
      const comp = this.comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 3.2; comp.attack.value = 0.006; comp.release.value = 0.22;
      master.connect(comp); comp.connect(ctx.destination);
      // reverb impulse
      const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.1) * (1 - 0.55 * Math.exp(-t * 18)); } }
      const conv = this.conv = ctx.createConvolver(); conv.buffer = ir;
      const wet = this.reverb = ctx.createGain(); wet.gain.value = 0.5; conv.connect(wet); wet.connect(master);
      // buffers
      this.white = this._noise(2.4, false); this.brown = this._noise(3.2, true);
      // ambient layers
      this.amb = ctx.createGain(); this.amb.gain.value = 0.9; this.amb.connect(master);
      // deep tunnel rumble bed
      this._loop(this.brown, { type: 'lowpass', freq: 130, q: 0.5, gain: 0.13, dest: this.amb });
      // air handling
      this._loop(this.white, { type: 'bandpass', freq: 320, q: 0.45, gain: 0.028, dest: this.amb });
      // rain (outside)
      this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0; this.rainGain.connect(master);
      this.rainFilter = ctx.createBiquadFilter(); this.rainFilter.type = 'bandpass'; this.rainFilter.frequency.value = 1500; this.rainFilter.Q.value = 0.5; this.rainFilter.connect(this.rainGain);
      const rainSrc = ctx.createBufferSource(); rainSrc.buffer = this.white; rainSrc.loop = true; rainSrc.connect(this.rainFilter); rainSrc.start();
      // fluorescent buzz & hum
      const hum = ctx.createGain(); hum.gain.value = 0.016; hum.connect(master);
      [60, 120, 180, 240].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = [0.5, 0.35, 0.2, 0.1][i]; o.connect(g); g.connect(hum); o.start(); });
      this._loop(this.white, { type: 'bandpass', freq: 5200, q: 2.0, gain: 0.008, dest: this.amb });
      // train rumble layer
      this.trainGain = ctx.createGain(); this.trainGain.gain.value = 0; this.trainGain.connect(master);
      this.trainFilter = ctx.createBiquadFilter(); this.trainFilter.type = 'bandpass'; this.trainFilter.frequency.value = 150; this.trainFilter.Q.value = 0.7; this.trainFilter.connect(this.trainGain);
      const trSrc = ctx.createBufferSource(); trSrc.buffer = this.brown; trSrc.loop = true; trSrc.playbackRate.value = 0.9; trSrc.connect(this.trainFilter); trSrc.start();
      this.trainOsc = ctx.createOscillator(); this.trainOsc.type = 'sawtooth'; this.trainOsc.frequency.value = 36; const tog = ctx.createGain(); tog.gain.value = 0.11; const tlp = ctx.createBiquadFilter(); tlp.type = 'lowpass'; tlp.frequency.value = 130; this.trainOsc.connect(tog); tog.connect(tlp); tlp.connect(this.trainGain); this.trainOsc.start();
      // choose voice when voices load
      if ('speechSynthesis' in window) {
        const pick = () => {
          const vs = speechSynthesis.getVoices() || [];
          if (!vs.length) return;
          const pref = [/Google US English/i, /Samantha/i, /Aria/i, /Jenny/i, /Microsoft.*English.*United States/i, /Alex/i, /en[-_]US/i, /^en/i];
          for (const p of pref) { const v = vs.find(v => p.test(v.name) || p.test(v.lang)); if (v) { this._voices = [v, ...vs.filter(x => x !== v && /^en/i.test(x.lang))]; this._voicePicked = true; return; } }
          this._voices = vs; this._voicePicked = true;
        };
        pick(); speechSynthesis.onvoiceschanged = pick;
      }
      this.ready = true;
    } catch (e) { console.warn('Audio init failed', e); }
  }
  _noise(sec, brown) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.4; } else d[i] = w; }
    return buf;
  }
  _loop(buf, { type = 'bandpass', freq = 800, q = 1, gain = 0.05, dest, rate = 1 }) {
    const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = gain; src.connect(f); f.connect(g); g.connect(dest || this.master); src.start(); return { src, f, g };
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.08); if (m && 'speechSynthesis' in window) speechSynthesis.cancel(); }
  setRain(level) { this.rainTarget = level; }
  setTrain(level, speed = 0) { this.trainTarget = level; this.trainSpeed = speed; }
  update(dt, t) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    this.rainLevel += (this.rainTarget - this.rainLevel) * Math.min(1, dt * 3.2);
    this.trainLevel += (this.trainTarget - this.trainLevel) * Math.min(1, dt * (this.trainTarget > this.trainLevel ? 2.2 : 1.3));
    this.rainGain.gain.setTargetAtTime(this.rainLevel * 0.22, now, 0.15);
    this.trainGain.gain.setTargetAtTime(this.trainLevel * 0.4, now, 0.12);
    this.trainOsc.frequency.setTargetAtTime(34 + this.trainSpeed * 22, now, 0.2);
    this.trainFilter.frequency.setTargetAtTime(110 + this.trainSpeed * 160 + this.trainLevel * 60, now, 0.2);
    // random drips
    if (t - this._lastDrip > 1.4 + Math.random() * 2.6) { this._lastDrip = t; this.drip(0.6 + Math.random() * 0.5); }
  }
  _env(g, t0, a, d, peak) { g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
  tone(freq, dur, { type = 'sine', gain = 0.08, when = 0, slideTo = null, dest = null, attack = 0.005 } = {}) {
    if (!this.ready) return; const ctx = this.ctx, t0 = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = ctx.createGain(); this._env(g, t0, attack, dur, gain); o.connect(g); g.connect(dest || this.master); o.start(t0); o.stop(t0 + dur + 0.08);
  }
  noise(dur, { type = 'bandpass', freq = 900, q = 1, gain = 0.1, when = 0, slideTo = null, dest = null, attack = 0.004, rate = 1 } = {}) {
    if (!this.ready) return; const ctx = this.ctx, t0 = ctx.currentTime + when;
    const s = ctx.createBufferSource(); s.buffer = this.white; s.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur); f.Q.value = q;
    const g = ctx.createGain(); this._env(g, t0, attack, dur, gain);
    s.connect(f); f.connect(g); g.connect(dest || this.master); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.1);
  }
  footstep(surface = 'hall', run = false) {
    if (!this.ready) return; const h = Math.random() * 0.16 - 0.08, g = run ? 1.35 : 1.0;
    if (surface === 'train') { this.noise(0.085, { freq: 1500 + h * 800, q: 3.5, gain: 0.14 * g }); this.tone(128 + h * 60, 0.07, { type: 'triangle', gain: 0.07 * g, slideTo: 70 }); this.noise(0.03, { type: 'highpass', freq: 3200, gain: 0.035 * g, when: 0.025 }); }
    else if (surface === 'stairs') { this.noise(0.07, { freq: 1900 + h * 600, q: 2.2, gain: 0.1 * g }); this.tone(190 + h * 30, 0.055, { type: 'triangle', gain: 0.065 * g, slideTo: 120 }); }
    else if (surface === 'platform') { this.noise(0.08, { freq: 980 + h * 420, q: 1.3, gain: 0.085 * g }); this.tone(92 + h * 20, 0.07, { type: 'sine', gain: 0.1 * g, slideTo: 58 }); this.noise(0.11, { type: 'highpass', freq: 3800, gain: 0.018 * g, when: 0.012 }); }
    else { this.noise(0.07, { freq: 760 + h * 300, q: 1.2, gain: 0.08 * g }); this.tone(84 + h * 16, 0.075, { type: 'sine', gain: 0.12 * g, slideTo: 52 }); this.noise(0.1, { type: 'highpass', freq: 4200, gain: 0.016 * g, when: 0.01 }); }
    this.noise(0.16, { freq: 520, q: 0.8, gain: 0.035 * g, dest: this.conv });
  }
  drip(v = 1) { this.tone(1500 + Math.random() * 500, 0.1, { gain: 0.022 * v, slideTo: 720, dest: this.conv }); this.tone(2100 + Math.random() * 400, 0.03, { gain: 0.012 * v }); }
  gateBeep() { this.tone(1240, 0.09, { type: 'square', gain: 0.045 }); this.noise(0.05, { freq: 2600, q: 2, gain: 0.03 }); setTimeout(() => { this.tone(860, 0.1, { type: 'square', gain: 0.03 }); }, 90); }
  gateTurn() { this.noise(0.07, { freq: 2400, q: 3.5, gain: 0.06 }); this.tone(520, 0.05, { type: 'square', gain: 0.022 }); setTimeout(() => { this.noise(0.05, { freq: 1700, q: 3.0, gain: 0.05 }); }, 380); }
  denied() { this.tone(180, 0.16, { type: 'sawtooth', gain: 0.035, slideTo: 130 }); this.tone(150, 0.16, { type: 'square', gain: 0.02, slideTo: 120 }); }
  register() { this.tone(1318, 0.12, { gain: 0.05 }); this.tone(1760, 0.22, { gain: 0.045, when: 0.09 }); this.noise(0.08, { freq: 1400, q: 1.2, gain: 0.03 }); }
  pickup() { [659, 880, 1319].forEach((f, i) => this.tone(f, 0.4, { gain: 0.045, when: i * 0.085, dest: this.conv })); }
  chime() {
    [0, 0.24, 0.48].forEach(w => { this.tone(988, 0.22, { type: 'triangle', gain: 0.075, when: w }); this.tone(784, 0.34, { type: 'triangle', gain: 0.07, when: w + 0.13 }); });
    // reverb tail
    this.tone(988, 0.3, { type: 'triangle', gain: 0.025, when: 0, dest: this.conv }); this.tone(784, 0.4, { type: 'triangle', gain: 0.025, when: 0.13, dest: this.conv });
  }
  hiss() { this.noise(0.5, { type: 'highpass', freq: 2000, gain: 0.05, attack: 0.05 }); this.noise(0.35, { freq: 900, q: 0.8, gain: 0.05 }); }
  squeal(len = 0.9, vol = 1) {
    if (!this.ready) return; const ctx = this.ctx, t0 = ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2300 + k * 500; f.Q.value = 5;
      const base = 2500 + k * 420; o.frequency.setValueAtTime(base, t0); o.frequency.linearRampToValueAtTime(base * 1.08, t0 + len * 0.25); o.frequency.exponentialRampToValueAtTime(base * 0.62, t0 + len);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.035 * vol, t0 + 0.08); g.gain.setValueAtTime(0.03 * vol, t0 + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.conv); o.start(t0); o.stop(t0 + len + 0.1);
    }
    this.noise(len * 0.8, { freq: 1900, q: 2.4, gain: 0.035 * vol, slideTo: 1200 });
  }
  clack(strength = 0.5) { // rail joint
    this.noise(0.05, { type: 'lowpass', freq: 240, gain: 0.16 * strength, rate: 0.7 }); this.noise(0.035, { freq: 1100, q: 1.6, gain: 0.045 * strength }); this.tone(58, 0.09, { type: 'triangle', gain: 0.12 * strength, slideTo: 40 });
  }
  brakeHiss() { this.noise(1.2, { type: 'highpass', freq: 2300, gain: 0.045, attack: 0.08 }); this.noise(0.8, { freq: 560, q: 0.8, gain: 0.05 }); }
  announceChime() { [523, 659, 784].forEach((f, i) => { this.tone(f, 0.35, { type: 'sine', gain: 0.055, when: i * 0.16, dest: this.conv }); this.tone(f, 0.28, { gain: 0.035, when: i * 0.16 }); }); }
  speak(text, { rate = 0.92, pitch = 0.82, volume = 0.95 } = {}) {
    if (!('speechSynthesis' in window) || this.muted) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (this._voices && this._voices.length) u.voice = this._voices[0];
      u.lang = 'en-US'; u.rate = rate; u.pitch = pitch; u.volume = volume;
      speechSynthesis.speak(u);
      this._utter = u;
    } catch (e) { }
  }
  stopSpeech() { if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { } } }
}
const AudioX = new AudioEngine();
