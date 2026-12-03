/* ============================================================================
   AUDIO: efectos y musica sintetizados con Web Audio API (sin archivos).
   La musica es un secuenciador de 16 pasos que cambia con el progreso: empieza
   como un pulso industrial tenso en menor y termina en mayor, mas luminoso.
   ========================================================================== */

const midi = m => 440 * Math.pow(2, (m - 69) / 12);
/* acordes por compas (notas MIDI): tension -> esperanza -> logro */
const PROG = {
  minor: [[38, 53, 57, 60], [38, 53, 57, 62], [34, 53, 58, 62], [36, 52, 55, 60]],
  dorian: [[38, 54, 57, 59], [43, 55, 59, 62], [38, 54, 57, 62], [45, 52, 57, 61]],
  major: [[38, 54, 57, 62], [43, 55, 59, 62], [35, 54, 59, 62], [45, 52, 57, 61]]
};

export class Sound {
  constructor() {
    this.ctx = null; this.volume = 0.8; this.muted = false;
    this.progress = 0; this.boss = 0; this.mood = 'minor'; this.playing = false;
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
  /** progress: zonas restauradas (0..5) · boss: tension del jefe final (0..1) */
  setState(progress, boss = 0) {
    this.progress = progress; this.boss = boss;
    this.mood = progress >= 5 ? 'major' : progress >= 3 ? 'dorian' : 'minor';
  }
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05;     // tras una pausa larga
    const bpm = this.boss > 0 ? 112 + this.boss * 20 : this.mood === 'major' ? 104 : 92;
    const dur = 60 / bpm / 4;
    while (this.nextT < c.currentTime + 0.18) { this.playStep(this.step, this.nextT, dur); this.step = (this.step + 1) % 64; this.nextT += dur; }
  }
  playStep(n, t, dur) {
    const s = n % 16, bar = Math.floor(n / 16), p = this.progress, boss = this.boss;
    const chord = PROG[this.mood][bar], M = { at: t, music: true };
    // bombo y golpes metalicos: el pulso de la fabrica
    if (s === 0 || s === 8 || (boss > 0 && (s === 6 || s === 14))) this.tone(110, 0.2, { ...M, to: 38, type: 'sine', gain: 0.5 });
    if (s === 4 || s === 12) this.noise(0.12, { ...M, freq: 2300, q: 7, gain: 0.2 });
    if (boss > 0.5 && s % 4 === 2) this.noise(0.06, { ...M, freq: 3400, q: 9, gain: 0.12 });
    // charles: aparece al avanzar; en el jefe va a semicorcheas
    if ((p >= 1 && s % 2 === 0 && s % 4 !== 0) || (boss > 0 && s % 2 === 1)) this.noise(0.03, { ...M, type: 'highpass', freq: 7000, gain: 0.07 });
    // bajo
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.tone(midi(chord[0]), dur * 2.4, { ...M, type: 'sawtooth', gain: 0.26, lp: 260 + p * 110 + boss * 300 });
    // colchon
    if (s === 0) for (const m of chord.slice(1)) this.tone(midi(m), dur * 15, { ...M, type: 'sawtooth', gain: 0.035 + p * 0.006, lp: 700 + p * 260, attack: 0.3 });
    // arpegio: mas denso y agudo con cada zona restaurada
    const every = p <= 0 ? 0 : p === 1 ? 4 : 2;
    if (every && s % every === 0) {
      const tones = chord.slice(1), k = (s / every + bar) % tones.length;
      const oct = (p >= 3 && s % 8 === 4) || this.mood === 'major' ? 12 : 0;
      this.tone(midi(tones[k] + 12 + oct), dur * 1.6, { ...M, type: this.mood === 'minor' ? 'square' : 'triangle', gain: this.mood === 'minor' ? 0.05 : 0.11 });
    }
    // sirena del jefe final
    if (boss > 0 && s === 0 && bar % 2 === 0) this.tone(700, dur * 8, { ...M, to: 460, type: 'sawtooth', gain: 0.04 + boss * 0.03, lp: 1500 });
  }
}
