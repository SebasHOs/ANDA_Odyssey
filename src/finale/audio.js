/* Sonido del final. Todo se sintetiza con Web Audio salvo las voces, que son MP3 locales.
   El contexto nace dentro de un clic o toque: los navegadores bloquean el audio antes. */

const voices = new Map();
/** Adelanta la descarga de una voz. Se decodifica más tarde, cuando exista el contexto. */
export function prefetch(...names) {
  for (const name of names) {
    if (voices.has(name)) continue;
    voices.set(name, fetch('/assets/final/voces/' + name + '.mp3')
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('voz')))
      .catch(() => { voices.delete(name); return null; }));
  }
}

export class FinalAudio {
  constructor() { this.loops = new Set(); this.buffers = new Map(); }

  get live() { return this.ctx?.state === 'running' && !document.hidden; }

  unlock() {
    if (document.hidden) return;
    this.activated = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && Audio) {
        const ctx = this.ctx = new Audio();
        // El limitador evita picos molestos en los sustos, sobre todo con audífonos.
        this.out = ctx.createGain();
        this.out.gain.value = 0.85;
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -14; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
        this.out.connect(limit); limit.connect(ctx.destination);
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* El final también se puede jugar en silencio. */ }
  }
  sleep() { this.ctx?.suspend().catch(() => {}); }
  wake() { this.ctx?.resume().catch(() => {}); }
  close() { this.hush(); this.ctx?.close().catch(() => {}); }

  /* ------------------------------------------------------- piezas básicas */
  tone(hz, length, gain = 0.05, type = 'sine', offset = 0, endHz = hz) {
    if (!this.live) return;
    const ctx = this.ctx, osc = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endHz), t + length);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.015, length / 3));
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env); env.connect(this.out);
    osc.start(t); osc.stop(t + length);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
  }
  /** Ráfaga de ruido filtrado. */
  hiss(length, gain, { from = 1200, to = from, q = 0.7, type = 'bandpass', offset = 0, attack = 0.005 } = {}) {
    if (!this.live) return;
    const ctx = this.ctx, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain(), t = ctx.currentTime + offset;
    src.buffer = this.noise; src.loop = true;
    filter.type = type; filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter); filter.connect(env); env.connect(this.out);
    src.start(t, Math.random()); src.stop(t + length);
    src.onended = () => { src.disconnect(); filter.disconnect(); env.disconnect(); };
  }

  /* -------------------------------------------------- ambientes continuos */
  /** Zumbido eléctrico (y, con air, aire de la sala). Devuelve {level, pitch, stop}. */
  drone({ hz = 55, gain = 0.05, air = 0, airHz = 400, type = 'sawtooth' } = {}) {
    if (!this.ctx) return null;
    const ctx = this.ctx, bus = ctx.createGain(), low = ctx.createBiquadFilter(), nodes = [];
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.4);
    bus.connect(this.out);
    low.type = 'lowpass'; low.frequency.value = hz * 5; low.connect(bus);
    const oscs = [hz, hz * 2.013, hz * 0.502].map((f, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = i ? 'sine' : type; osc.frequency.value = f; g.gain.value = gain * [0.5, 0.5, 0.9][i];
      osc.connect(g); g.connect(low); osc.start(); nodes.push(osc);
      return [osc, f];
    });
    if (air) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = this.noise; src.loop = true; filter.type = 'lowpass'; filter.frequency.value = airHz; g.gain.value = air;
      src.connect(filter); filter.connect(g); g.connect(bus); src.start(); nodes.push(src);
    }
    const handle = {
      level: (v, s = 0.6) => bus.gain.setTargetAtTime(v, ctx.currentTime, s),
      pitch: (k, s = 0.4) => oscs.forEach(([osc, f]) => osc.frequency.setTargetAtTime(f * k, ctx.currentTime, s)),
      stop: (s = 0.25) => {
        if (!this.loops.delete(handle)) return;
        bus.gain.setTargetAtTime(0, ctx.currentTime, s);
        setTimeout(() => { nodes.forEach(n => { try { n.stop(); } catch { /* Contexto cerrado. */ } }); bus.disconnect(); }, s * 5000);
      }
    };
    this.loops.add(handle);
    return handle;
  }
  /** Sirena de dos tonos con vaivén lento. */
  siren() {
    if (!this.ctx) return null;
    const ctx = this.ctx, osc = ctx.createOscillator(), low = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 410; lfo.frequency.value = 0.9; depth.gain.value = 130;
    low.type = 'lowpass'; low.frequency.value = 1500; g.gain.value = 0.11;
    lfo.connect(depth); depth.connect(osc.frequency); osc.connect(low); low.connect(g); g.connect(this.out);
    osc.start(); lfo.start();
    const handle = { stop: () => {
      if (!this.loops.delete(handle)) return;
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(() => { try { osc.stop(); lfo.stop(); } catch { /* Contexto cerrado. */ } g.disconnect(); }, 400);
    } };
    this.loops.add(handle);
    return handle;
  }
  /** Corta ambientes y voces. */
  hush() { [...this.loops].forEach(l => l.stop(0.05)); this.stopVoice(); }

  /* ------------------------------------------------------------- efectos */
  static(length = 0.5, gain = 0.22) { this.hiss(length, gain, { from: 3200, to: 900, q: 0.4 }); this.tone(90, length, gain * 0.4, 'square', 0, 47); }
  key() { this.hiss(0.025, 0.035, { from: 2600 + Math.random() * 1400, q: 3 }); }
  tick() { this.tone(1250 + Math.random() * 350, 0.03, 0.014, 'square'); }
  clang(gain = 0.05, size = 1) {
    for (const [f, l, g] of [[523, 0.5, 1], [811, 0.38, 0.7], [1276, 0.25, 0.5], [2093, 0.12, 0.3]]) this.tone(f / size, l * size, gain * g, 'triangle', 0, f / size * 0.97);
    this.hiss(0.07 * size, gain * 1.2, { from: 2400 / size });
  }
  servo(gain = 0.03) { this.tone(190, 0.32, gain, 'sawtooth', 0, 420); this.tone(430, 0.16, gain * 0.6, 'square', 0.3, 260); }
  pick() { this.hiss(0.16, 0.12, { from: 500, to: 1500, q: 2 }); this.tone(170, 0.14, 0.06, 'sine', 0, 260); }
  place() { this.hiss(0.2, 0.16, { from: 900, to: 260, q: 1.5 }); this.clang(0.05, 0.8); this.tone(330, 0.5, 0.04, 'sine', 0.12, 990); }
  slip() { this.tone(240, 0.28, 0.08, 'triangle', 0, 90); this.hiss(0.15, 0.1, { from: 700 }); }
  heart(force = 0.5) {
    this.tone(64, 0.2, 0.16 + force * 0.34, 'sine', 0, 38);
    this.tone(52, 0.24, 0.11 + force * 0.26, 'sine', 0.24 - force * 0.05, 32);
  }
  breath(stress = 0, out = false) {
    const span = 1.25 - stress * 0.55;
    this.hiss(span, 0.05 + stress * 0.1, out ? { from: 1000, to: 420, q: 0.8, attack: span * 0.2 } : { from: 520, to: 1250, q: 0.9, attack: span * 0.6 });
  }
  thud(gain = 0.5) { this.tone(88, 0.55, gain, 'sine', 0, 26); this.hiss(0.22, gain * 0.5, { from: 420, to: 120, type: 'lowpass' }); }
  slam() { this.thud(0.6); this.clang(0.16, 2.4); this.hiss(0.6, 0.2, { from: 1800, to: 200 }); }
  /** Entrada de escenario: metales sintetizados. */
  fanfare() {
    for (const [f, t, l] of [[392, 0, 0.15], [523, 0.15, 0.15], [659, 0.3, 0.15], [784, 0.45, 0.32], [659, 0.78, 0.13], [784, 0.92, 0.85]])
      for (const [k, g] of [[1, 0.06], [1.003, 0.04], [0.5, 0.05]]) this.tone(f * k, l, g, 'sawtooth', t);
    this.hiss(0.9, 0.05, { from: 6000, offset: 0.92, attack: 0.02 });
  }
  /** Público: cientos de palmadas sueltas que se apagan. */
  applause(gain = 0.3) {
    if (!this.live) return;
    const ctx = this.ctx, sr = ctx.sampleRate, span = 3.4;
    if (!this.crowd) {
      this.crowd = ctx.createBuffer(2, sr * span, sr);
      for (let i = 0; i < 340; i++) {
        const data = this.crowd.getChannelData(i % 2), at = Math.floor(span * 0.94 * Math.random() ** 1.25 * sr), size = 0.3 + Math.random() * 0.7, fall = 150 + Math.random() * 190;
        for (let k = 0; k < sr * 0.02 && at + k < data.length; k++) data[at + k] += (Math.random() * 2 - 1) * Math.exp(-k / sr * fall) * size * (1 - at / data.length);
      }
    }
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.crowd; band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.45; g.gain.value = gain;
    src.connect(band); band.connect(g); g.connect(this.out); src.start();
    src.onended = () => { src.disconnect(); band.disconnect(); g.disconnect(); };
  }
  /** Aviso de emergencia: dos tonos fijos que se alternan. */
  alert(times = 6) {
    for (let i = 0; i < times; i++) { const f = i % 2 ? 554 : 740; this.tone(f, 0.42, 0.075, 'square', i * 0.46); this.tone(f / 2, 0.42, 0.09, 'sawtooth', i * 0.46); }
  }
  chime() { // Aviso propio de dos notas, del estilo de una app de trabajo.
    for (const [f, t] of [[659, 0], [988, 0.12], [1319, 0.24]]) { this.tone(f, 0.5, 0.07, 'sine', t); this.tone(f * 2, 0.2, 0.018, 'triangle', t); }
  }
  bubble() { this.tone(520, 0.12, 0.05, 'sine', 0, 780); }
  ringing() { this.tone(5200, 4.5, 0.02, 'sine', 0, 4900); }
  crtOff() { this.tone(9800, 0.4, 0.035, 'sine', 0, 160); this.hiss(0.3, 0.14, { from: 4200, to: 300 }); this.thud(0.22); }

  /* --------------------------------------------------------------- voces */
  async buffer(name) {
    if (this.buffers.has(name)) return this.buffers.get(name);
    prefetch(name);
    const bytes = await voices.get(name);
    if (!bytes || !this.ctx) return null;
    const decoded = await this.ctx.decodeAudioData(bytes.slice(0)).catch(() => null);
    if (decoded) this.buffers.set(name, decoded);
    return decoded;
  }
  /** Reproduce una línea. Devuelve su duración, o 0 si no hay audio. warp baja el tono hasta romperla. arena añade eco de escenario. */
  async say(name, { valid = () => true, warp = 0, arena = 0 } = {}) {
    if (!this.ctx || !this.activated) return 0;
    const buffer = await Promise.race([this.buffer(name), new Promise(r => setTimeout(r, 4000, null))]);
    if (!buffer || !valid() || !this.ctx) return 0;
    this.stopVoice();
    const ctx = this.ctx, src = ctx.createBufferSource(), meter = ctx.createAnalyser(), t = ctx.currentTime, d = buffer.duration;
    src.buffer = buffer; meter.fftSize = 256;
    if (warp) {
      // La voz empieza intacta, tartamudea y se hunde.
      src.playbackRate.setValueAtTime(1, t);
      for (let i = 1; i <= 8; i++) src.playbackRate.linearRampToValueAtTime(1 - warp * (i / 8) ** 2 * (i % 2 ? 1 : 0.35), t + d * i / 8);
      const ring = ctx.createOscillator(), depth = ctx.createGain(), wet = ctx.createGain();
      ring.frequency.value = 38; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(warp * 1.6, t + d);
      wet.gain.value = 1; ring.connect(depth); depth.connect(wet.gain); src.connect(wet); wet.connect(meter); ring.start(t); ring.stop(t + d * 1.6);
    } else src.connect(meter);
    // Duplicado corto: le da cuerpo de holograma sin restar claridad.
    const echo = ctx.createDelay(0.1), g = ctx.createGain();
    echo.delayTime.value = 0.023; g.gain.value = 0.2; meter.connect(echo); echo.connect(g); g.connect(this.out);
    meter.connect(this.out);
    if (arena) {
      const hall = ctx.createBiquadFilter(), wet = ctx.createGain();
      hall.type = 'lowpass'; hall.frequency.value = 2600; wet.gain.value = arena; meter.connect(hall); wet.connect(this.out);
      for (const [s, v] of [[0.12, 0.26], [0.21, 0.17], [0.34, 0.1]]) { const d1 = ctx.createDelay(0.5), gv = ctx.createGain(); d1.delayTime.value = s; gv.gain.value = v; hall.connect(d1); d1.connect(gv); gv.connect(wet); }
      src.onended = () => setTimeout(() => wet.disconnect(), 700);
    }
    this.voice = { src, meter, g, data: new Uint8Array(256) };
    src.start();
    return d * (1 + warp * 0.22);
  }
  stopVoice() {
    if (!this.voice) return;
    const { src, meter, g } = this.voice;
    try { src.stop(); } catch { /* Ya terminó. */ }
    src.disconnect(); meter.disconnect(); g.disconnect();
    this.voice = null;
  }
  level() {
    if (!this.voice || !this.live) return 0;
    const { meter, data } = this.voice;
    meter.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / data.length) * 4);
  }
  /** Muchas bocas para una frase: copias con otro tono, retraso y lado. */
  async chorus(name, mouths = 6, gain = 0.5) {
    if (!this.ctx) return 0;
    const buffer = await this.buffer(name);
    if (!buffer || !this.live) return 0;
    const ctx = this.ctx;
    for (let i = 0; i < mouths; i++) {
      const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner?.();
      src.buffer = buffer;
      src.playbackRate.value = [1, 0.84, 1.07, 0.92, 0.76, 1.14, 0.88, 0.97][i % 8];
      g.gain.value = gain * (i ? 0.62 : 1);
      src.connect(g);
      if (pan) { pan.pan.value = i ? (i % 2 ? -1 : 1) * (0.35 + 0.1 * i) : 0; g.connect(pan); pan.connect(this.out); } else g.connect(this.out);
      src.start(ctx.currentTime + i * 0.055 + Math.random() * 0.06 * i);
      src.onended = () => { src.disconnect(); g.disconnect(); pan?.disconnect(); };
    }
    return buffer.duration;
  }
}
