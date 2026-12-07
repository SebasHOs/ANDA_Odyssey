/* ============================================================================
   AUDIO: efectos y musica sintetizados con Web Audio API (sin archivos).
   Secuenciador de 16 pasos con cuatro estados: junta (tranquilo, corporativo),
   alerta (pulso tenso, sin sirena), trabajo (concentrado) y logro (mayor).
   ========================================================================== */

const midi = m => 440 * Math.pow(2, (m - 69) / 12);
/* acordes por compas (notas MIDI): tension -> esperanza -> logro */
const PROG = {
  meeting: [[41, 57, 60, 64], [38, 57, 60, 65], [34, 58, 62, 65], [36, 55, 60, 64]],   // Fmaj7 Dm7 Bbmaj7 C
  alert: [[38, 53, 57, 60], [38, 53, 57, 62], [34, 53, 58, 62], [36, 52, 55, 60]],
  work: [[38, 54, 57, 59], [43, 55, 59, 62], [38, 54, 57, 62], [45, 52, 57, 61]],
  win: [[41, 57, 60, 65], [36, 55, 60, 64], [38, 57, 62, 65], [34, 58, 62, 65]]
};
const MOOD = {                      // pulso, densidad del arpegio, timbre y tension
  meeting: { bpm: 88, arp: 4, kick: 0.30, hat: 0, wave: 'triangle', tense: 0 },
  alert: { bpm: 112, arp: 2, kick: 0.5, hat: 1, wave: 'square', tense: 1 },
  work: { bpm: 96, arp: 2, kick: 0.38, hat: 1, wave: 'triangle', tense: 0.3 },
  win: { bpm: 108, arp: 2, kick: 0.45, hat: 1, wave: 'triangle', tense: 0 }
};

export class Sound {
  constructor() {
    this.ctx = null; this.volume = 0.8; this.muted = false;
    this.mood = 'meeting'; this.playing = false;
    this.step = 0; this.nextT = 0; this.timer = null; this.lastStep = 0;
  }
  /* debe llamarse dentro de un gesto del usuario */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.held) this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
      this.master.connect(comp); comp.connect(c.destination);
      this.mus = c.createGain(); this.mus.gain.value = 0.5; this.mus.connect(this.master);
      this.fx = c.createGain(); this.fx.gain.value = 0.9; this.fx.connect(this.master);
      const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
    } catch (e) { this.ctx = null; }
  }
  setVolume(v) { this.volume = Math.max(0, Math.min(1, v)); this.applyGain(); }
  setMuted(m) { this.muted = !!m; this.applyGain(); }
  applyGain() { if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03); }
  /* la pausa del juego detiene tambien el audio */
  hold(on) {
    this.held = on;
    if (!this.ctx) return;
    if (on) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {});
  }
  dispose() {
    this.stopMusic();
    if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
  }

  /* ------------------------------------------------------- generadores */
  tone(freq, dur, o = {}) {
    const c = this.ctx; if (!c) return;
    const t = (o.at || c.currentTime) + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    const peak = o.gain == null ? 0.2 : o.gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    osc.connect(g); out.connect(o.music ? this.mus : this.fx);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  noise(dur, o = {}) {
    const c = this.ctx; if (!c) return;
    const t = (o.at || c.currentTime) + (o.delay || 0);
    const src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    src.buffer = this.noiseBuf; src.loop = true;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.freq || 1000, t); f.Q.value = o.q || 1;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const peak = o.gain == null ? 0.2 : o.gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.music ? this.mus : this.fx);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
  }

  /* ------------------------------------------------------------ efectos */
  sfx(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    switch (name) {
      case 'step': this.lastStep = 1 - this.lastStep; this.noise(0.045, { freq: this.lastStep ? 700 : 950, q: 2, gain: 0.07 }); break;
      case 'pick': this.tone(520, 0.09, { to: 820, type: 'square', gain: 0.09 }); break;
      case 'place': this.noise(0.09, { type: 'lowpass', freq: 380, gain: 0.3 }); this.tone(170, 0.09, { to: 110, gain: 0.2 }); break;
      case 'drop': this.tone(260, 0.1, { to: 150, gain: 0.12 }); break;
      case 'ok': this.tone(660, 0.09, { gain: 0.16 }); this.tone(990, 0.16, { gain: 0.16, delay: 0.08 }); break;
      case 'bad': this.tone(170, 0.28, { to: 80, type: 'sawtooth', gain: 0.18, lp: 900 }); this.noise(0.18, { freq: 300, gain: 0.12 }); break;
      case 'connect': this.noise(0.12, { type: 'highpass', freq: 3500, gain: 0.12 }); this.tone(784, 0.07, { type: 'square', gain: 0.07 }); this.tone(1175, 0.12, { type: 'square', gain: 0.07, delay: 0.06 }); break;
      case 'process': [880, 1108, 1320].forEach((f, i) => this.tone(f, 0.05, { type: 'square', gain: 0.045, delay: i * 0.05 })); break;
      case 'lever': this.noise(0.05, { freq: 1800, q: 3, gain: 0.18 }); this.tone(120, 0.12, { to: 70, gain: 0.22, delay: 0.04 }); break;
      case 'door': this.noise(1.0, { type: 'lowpass', freq: 180, to: 1400, gain: 0.22, attack: 0.2 }); this.tone(52, 1.0, { type: 'sawtooth', gain: 0.16, lp: 240 }); this.tone(1320, 0.2, { gain: 0.08, delay: 0.95 }); break;
      case 'alarm': [0, 0.22].forEach(d => { this.tone(640, 0.2, { type: 'square', gain: 0.07, delay: d * 2 }); this.tone(480, 0.2, { type: 'square', gain: 0.07, delay: d * 2 + 0.2 }); }); break;
      case 'machine': this.tone(55, 1.3, { to: 240, type: 'sawtooth', gain: 0.16, lp: 700, attack: 0.3 }); this.noise(1.1, { type: 'lowpass', freq: 200, to: 2500, gain: 0.1, attack: 0.4 }); break;
      case 'power': [50, 57, 62, 66, 69, 74].forEach((m, i) => this.tone(midi(m + 12), 0.5, { gain: 0.11, delay: i * 0.09 })); this.tone(midi(38), 1.6, { type: 'sawtooth', gain: 0.14, lp: 500, attack: 0.2 }); break;
      case 'core': this.tone(36, 3.2, { to: 520, type: 'sawtooth', gain: 0.22, lp: 1800, attack: 1.2 }); this.noise(3.0, { type: 'lowpass', freq: 120, to: 6000, gain: 0.16, attack: 1.5 }); [62, 66, 69, 74, 78].forEach((m, i) => this.tone(midi(m), 2.2, { gain: 0.1, delay: 2.6 + i * 0.07 })); break;
      case 'victory': [[62, 0], [66, 0.14], [69, 0.28], [74, 0.42], [78, 0.62], [81, 0.8]].forEach(([m, d]) => { this.tone(midi(m), 0.5, { type: 'square', gain: 0.07, delay: d }); this.tone(midi(m - 12), 0.6, { gain: 0.12, delay: d }); }); break;
      case 'lost': this.tone(420, 0.35, { to: 110, type: 'square', gain: 0.1 }); this.noise(0.3, { freq: 500, to: 120, gain: 0.15 }); break;
      case 'spark': this.noise(0.08, { type: 'highpass', freq: 5000, gain: 0.14 }); break;
      case 'ui': this.tone(980, 0.04, { type: 'square', gain: 0.05 }); break;
      case 'talk': this.tone(540 + Math.random() * 260, 0.035, { type: 'square', gain: 0.022 }); break;
      case 'point': this.tone(1240, 0.07, { to: 1660, gain: 0.08 }); break;
      case 'type': this.noise(0.018, { type: 'highpass', freq: 3800 + Math.random() * 1200, gain: 0.035 }); break;
      case 'correct': [[72, 0], [76, 0.08], [79, 0.16]].forEach(([m, d]) => this.tone(midi(m), 0.22, { gain: 0.13, delay: d })); this.tone(midi(84), 0.4, { type: 'square', gain: 0.04, delay: 0.24 }); break;
      case 'wrong': this.tone(330, 0.16, { to: 250, type: 'square', gain: 0.07, lp: 1400 }); this.tone(247, 0.24, { to: 196, type: 'square', gain: 0.07, lp: 1200, delay: 0.12 }); break;
      case 'alert': [0, 0.5, 1.0].forEach(d => { this.tone(midi(76), 0.12, { type: 'square', gain: 0.07, delay: d }); this.tone(midi(81), 0.12, { type: 'square', gain: 0.07, delay: d + 0.13 }); this.tone(midi(88), 0.2, { gain: 0.09, delay: d + 0.26 }); }); break;
      case 'ping': this.tone(midi(84), 0.09, { gain: 0.09 }); this.tone(midi(91), 0.22, { gain: 0.08, delay: 0.07 }); break;
      case 'combo': [72, 76, 79, 84].forEach((m, i) => this.tone(midi(m), 0.09, { type: 'square', gain: 0.06, delay: i * 0.045 })); this.noise(0.06, { type: 'highpass', freq: 5000, gain: 0.08 }); break;
      case 'snap': this.noise(0.04, { freq: 2400, q: 3, gain: 0.12 }); this.tone(620, 0.06, { to: 880, type: 'square', gain: 0.06 }); break;
      case 'unsnap': this.tone(520, 0.08, { to: 300, type: 'square', gain: 0.05 }); break;
      case 'wire': this.noise(0.1, { type: 'highpass', freq: 3200, gain: 0.08 }); this.tone(784, 0.06, { type: 'square', gain: 0.05 }); this.tone(1175, 0.1, { type: 'square', gain: 0.05, delay: 0.05 }); break;
      case 'run': [60, 64, 67, 72].forEach((m, i) => this.tone(midi(m + 12), 0.1, { type: 'square', gain: 0.05, delay: i * 0.06 })); break;
      case 'mission': this.tone(midi(50), 1.2, { type: 'sawtooth', gain: 0.12, lp: 900, attack: 0.05 }); [62, 69, 74, 78].forEach((m, i) => this.tone(midi(m), 0.6, { type: 'square', gain: 0.05, delay: 0.1 + i * 0.11 })); this.noise(0.8, { type: 'lowpass', freq: 400, to: 3000, gain: 0.08, attack: 0.3 }); break;
      case 'glass': this.noise(0.5, { type: 'bandpass', freq: 900, to: 2600, q: 0.8, gain: 0.1, attack: 0.08 }); this.tone(1568, 0.15, { gain: 0.04, delay: 0.42 }); break;
      case 'whoosh': this.noise(0.5, { type: 'bandpass', freq: 400, to: 2400, q: 0.7, gain: 0.12, attack: 0.15 }); break;
      case 'complete': [[65, 0], [69, 0.12], [72, 0.24], [77, 0.36], [81, 0.56], [84, 0.74]].forEach(([m, d]) => { this.tone(midi(m), 0.5, { type: 'square', gain: 0.06, delay: d }); this.tone(midi(m - 12), 0.7, { gain: 0.12, delay: d }); }); this.tone(midi(41), 2.2, { type: 'sawtooth', gain: 0.12, lp: 700, attack: 0.4, delay: 0.7 }); break;
      case 'elevator': this.tone(48, 3.6, { type: 'sawtooth', gain: 0.16, lp: 260, attack: 0.5 }); this.noise(3.6, { type: 'lowpass', freq: 320, gain: 0.1, attack: 0.5 }); this.tone(880, 0.3, { gain: 0.1, delay: 3.5 }); break;
    }
  }

  /* ------------------------------------------------------------- musica */
  startMusic() {
    if (!this.ctx || this.playing) return;
    this.playing = true; this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  }
  stopMusic() { this.playing = false; if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  /** estado musical: meeting | alert | work | win */
  setMood(m) { if (MOOD[m]) this.mood = m; }
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05;     // tras una pausa larga
    const bpm = MOOD[this.mood].bpm;
    const dur = 60 / bpm / 4;
    while (this.nextT < c.currentTime + 0.18) { this.playStep(this.step, this.nextT, dur); this.step = (this.step + 1) % 64; this.nextT += dur; }
  }
  playStep(n, t, dur) {
    const s = n % 16, bar = Math.floor(n / 16), mo = MOOD[this.mood];
    const chord = PROG[this.mood][bar], M = { at: t, music: true };
    // bombo suave y caja con escobilla
    if (s === 0 || s === 8 || (mo.tense > 0.5 && (s === 6 || s === 14))) this.tone(110, 0.2, { ...M, to: 40, type: 'sine', gain: mo.kick });
    if (s === 4 || s === 12) this.noise(0.1, { ...M, freq: 2600, q: 4, gain: 0.08 + mo.tense * 0.08 });
    if (mo.hat && s % 2 === 0 && s % 4 !== 0) this.noise(0.03, { ...M, type: 'highpass', freq: 7000, gain: 0.05 });
    // bajo
    if ([0, 3, 6, 8, 11, 14].includes(s) || (this.mood === 'meeting' && s === 10)) this.tone(midi(chord[0]), dur * 2.4, { ...M, type: this.mood === 'meeting' ? 'triangle' : 'sawtooth', gain: 0.22, lp: 300 + mo.tense * 300 });
    // colchon de acordes
    if (s === 0) for (const m of chord.slice(1)) this.tone(midi(m), dur * 15, { ...M, type: 'sawtooth', gain: 0.03, lp: this.mood === 'win' ? 1600 : 900, attack: 0.3 });
    // arpegio (marimba en la junta, mas brillante al ganar)
    if (s % mo.arp === 0) {
      const tones = chord.slice(1), k = (s / mo.arp + bar) % tones.length;
      const oct = this.mood === 'win' && s % 8 === 4 ? 24 : 12;
      this.tone(midi(tones[k] + oct), dur * 1.6, { ...M, type: mo.wave, gain: mo.wave === 'square' ? 0.04 : 0.1 });
    }
    // en la alerta, un pitido de sistema cada dos compases (no es una sirena)
    if (mo.tense > 0.5 && s === 0 && bar % 2 === 0) { this.tone(midi(81), dur * 1.2, { ...M, type: 'square', gain: 0.035 }); this.tone(midi(88), dur * 1.2, { ...M, type: 'square', gain: 0.03, delay: dur * 2 }); }
  }
}
