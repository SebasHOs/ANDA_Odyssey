/* Música del Piso Pilot, sintetizada (sin archivos), con dos ambientes que se cruzan:

     dark   apagón: dron grave que respira, un racimo disonante, latidos y campanas lejanas
     light  energía restablecida: acordes suaves y un arpegio tranquilo

   Usa su propio AudioContext, como los demás módulos de audio, y registra su salida en el bus
   de música: responde al volumen de música, al general y al silencio de los ajustes.
   PilotMode llama ping() en cada cuadro; si deja de llamarlo (otro escenario, pestaña oculta)
   la música se apaga sola y vuelve al regresar. */

import { registerGain } from '../services/audioBus.js';

const LOOKAHEAD = 0.35;   // segundos que se programan por adelantado
const IDLE_MS = 700;      // sin ping durante este tiempo, la música se apaga
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// Energía restablecida: Re mayor, cuatro acordes de dos compases a 88 pulsos por minuto.
const CHORDS = [[62, 66, 69, 73], [67, 71, 74, 78], [59, 62, 66, 69], [57, 61, 64, 69]];
const BEAT = 60 / 88;
// Apagón: notas de las campanas, en Re frigio grave.
const BELLS = [50, 51, 53, 57, 58, 62];

export class PilotMusic {
  constructor() {
    this.ctx = null;
    this.mood = null;
    this.crossUntil = 0;
    this.lastPing = 0;
    this.timer = 0;
  }

  /** Lo llama PilotMode en cada cuadro con el ambiente que toca. */
  ping(mood) {
    this.lastPing = performance.now();
    if (!this.ctx) this.start();
    if (!this.ctx) return;
    // Una sola petición a la vez: sin gesto previo del jugador, resume() queda esperando.
    if (this.ctx.state === 'suspended' && !this.resuming) {
      this.resuming = this.ctx.resume().catch(() => {}).finally(() => { this.resuming = null; });
    }
    if (!this.timer) {
      // Al volver se programa desde ahora: nada de notas atrasadas sonando de golpe.
      const t = this.ctx.currentTime;
      this.next = { beat: t + 0.1, step: 0, bell: t + 2, pulse: t + 0.6 };
      this.timer = setInterval(() => this.tick(), 100);
    }
    if (mood !== this.mood) this.setMood(mood);
  }

  start() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.out = ctx.createGain();
      this.out.gain.value = 0;
      this.out.connect(ctx.destination);
      this.unregister = registerGain(this.bus = ctx.createGain(), 'music', 0.55);
      this.bus.connect(this.out);
      this.dark = ctx.createGain();
      this.light = ctx.createGain();
      this.dark.gain.value = this.light.gain.value = 0;
      this.dark.connect(this.bus);
      this.light.connect(this.bus);
      this.buildDrone();
    } catch { this.ctx = null; }
  }

  /* Dron del apagón: dos sierras graves desafinadas bajo un filtro que abre y cierra despacio,
     un seno de sub y un racimo de segunda menor casi inaudible. Suenan siempre; el cruce de
     ambientes sólo mueve las ganancias. */
  buildDrone() {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;   // pasa armónicos medios: que se oiga en bocinas de teléfono
    filter.Q.value = 5;
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = 180;
    lfo.connect(depth).connect(filter.frequency);
    lfo.start();
    const drone = ctx.createGain();
    drone.gain.value = 0.12;
    filter.connect(drone).connect(this.dark);
    for (const [note, detune, type] of [[38, -7, 'sawtooth'], [45, 8, 'sawtooth'], [26, 0, 'sine']]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = midi(note);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start();
    }
    const cluster = ctx.createGain(), tremolo = ctx.createOscillator(), amount = ctx.createGain();
    cluster.gain.value = 0.03;
    tremolo.frequency.value = 0.23;
    amount.gain.value = 0.022;
    tremolo.connect(amount).connect(cluster.gain);
    tremolo.start();
    cluster.connect(this.dark);
    for (const note of [62, 63]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midi(note);
      osc.connect(cluster);
      osc.start();
    }
  }

  setMood(mood) {
    const ctx = this.ctx, t = ctx.currentTime;
    const first = this.mood === null;
    this.mood = mood;
    const fade = first ? 1.2 : 3;
    this.crossUntil = t + fade;
    for (const [bus, on] of [[this.dark, mood === 'dark'], [this.light, mood === 'light']]) {
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(on ? 1 : 0, t + fade);
    }
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(this.out.gain.value, t);
    this.out.gain.linearRampToValueAtTime(1, t + 0.8);
  }

  /* Programa las notas que caen en los próximos LOOKAHEAD segundos. Sin ping, se apaga. */
  tick() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (performance.now() - this.lastPing > IDLE_MS) {
      clearInterval(this.timer);
      this.timer = 0;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setValueAtTime(this.out.gain.value, t);
      this.out.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => { if (!this.timer && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 900);
      this.mood = null;
      return;
    }
    const n = this.next;
    // Sólo se crean las voces del ambiente que se oye (las dos mientras se cruzan).
    const crossing = t < this.crossUntil, light = crossing || this.mood === 'light', dark = crossing || this.mood === 'dark';
    // Arpegio y acordes del ambiente con luz.
    while (n.beat < t + LOOKAHEAD) {
      const chord = CHORDS[Math.floor(n.step / 16) % CHORDS.length];
      if (light && n.step % 8 === 0) for (const note of chord) this.pad(midi(note - 12), n.beat, BEAT * 8);
      const arp = [0, 1, 2, 3, 2, 1, 2, 3][n.step % 8];
      if (light) this.pluck(midi(chord[arp]), n.beat + (n.step % 2 ? BEAT * 0.04 : 0), n.step % 4 === 0 ? 0.12 : 0.08);
      n.beat += BEAT / 2;
      n.step++;
    }
    // Latido lento del apagón.
    while (n.pulse < t + LOOKAHEAD) {
      if (dark) { this.thump(n.pulse, 0.16); this.thump(n.pulse + 0.28, 0.1); }
      n.pulse += 1.9;
    }
    // Campana lejana y desafinada cada pocos segundos.
    if (n.bell < t + LOOKAHEAD) {
      if (dark) this.bell(midi(BELLS[Math.floor(Math.random() * BELLS.length)]), n.bell);
      n.bell += 4 + Math.random() * 5;
    }
  }

  voice(bus, type, freq, at, attack, length, peak) {
    const ctx = this.ctx, osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(peak, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(env).connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.05);
    return osc;
  }
  pad(freq, at, length) { this.voice(this.light, 'triangle', freq, at, 1.2, length, 0.06); }
  pluck(freq, at, peak) { this.voice(this.light, 'sine', freq, at, 0.01, 0.9, peak); }
  thump(at, peak) {
    const osc = this.voice(this.dark, 'sine', 62, at, 0.01, 0.35, peak);
    osc.frequency.setValueAtTime(70, at);
    osc.frequency.exponentialRampToValueAtTime(38, at + 0.3);
  }
  bell(freq, at) {
    // Parcial inarmónico: suena a metal lejano, no a instrumento.
    this.voice(this.dark, 'sine', freq, at, 0.02, 5, 0.07);
    this.voice(this.dark, 'sine', freq * 2.76, at, 0.02, 2.6, 0.025);
    this.voice(this.dark, 'sine', freq * 0.5 * 1.006, at, 0.4, 6, 0.03);
  }

  /** Corte inmediato (al salir del piso). */
  stop() {
    this.lastPing = 0;
    this.tick();
  }
}
