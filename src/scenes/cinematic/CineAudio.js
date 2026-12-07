/* ======================================================================
   AUDIO — musica original y efectos generados por codigo (Web Audio API).
   No hay archivos de sonido: todo se sintetiza en el momento.
   ====================================================================== */

import { midi } from './cineUtils.js';
import { buildFullScore } from './extended.js';
import { registerGain } from '../../services/audioBus.js';

export class CineAudio {
  constructor() { this.ctx = null; this.muted = false; this.events = []; this.ei = 0; this.t0 = 0; }
  unlock() {                       // debe llamarse dentro de un gesto del usuario
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      const out = c.createGain(); out.gain.value = 0.78;          // margen para que los impactos no saturen
      this.master.connect(comp); comp.connect(out); out.connect(c.destination);
      this.mus = c.createGain(); this.mus.gain.value = 0.62; this.mus.connect(this.master);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master);
      // los ajustes del jugador mandan sobre la mezcla de la cinemática
      registerGain(this.master, 'master', 0.9);
      registerGain(this.mus, 'music', 0.62);
      registerGain(this.sfx, 'sfx', 0.85);
      // eco para melodias y campanas
      this.echo = c.createGain(); this.echo.gain.value = 1;
      const d = c.createDelay(1); d.delayTime.value = 0.25;
      const fb = c.createGain(); fb.gain.value = 0.34;
      this.echo.connect(this.mus); this.echo.connect(d); d.connect(fb); fb.connect(d); d.connect(this.mus);
      // ruido blanco compartido
      const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), ch = nb.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      if (c.state === 'suspended') { const pr = c.resume(); if (pr && pr.catch) pr.catch(() => {}); }
    } catch (e) { this.ctx = null; }
  }
  get running() { return !!this.ctx && this.ctx.state === 'running'; }
  time() { return this.ctx.currentTime - this.t0; }
  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }
  /** `cine` es la cinematica: la partitura necesita saber quien forma el equipo. */
  start(cine) {
    this.events = buildFullScore(this, cine).sort((a, b) => a.at - b.at);
    this.ei = 0;
  }
  /* alinea la partitura con el segundo t de la cinematica */
  sync(t) {
    if (!this.ctx) return;
    this.t0 = this.ctx.currentTime + 0.06 - t;
    this.ei = 0;
    while (this.ei < this.events.length && this.events[this.ei].at < t) this.ei++;
  }
  /* programa los eventos proximos (ventana de anticipacion) */
  pump(t) {
    if (!this.ctx) return;
    while (this.ei < this.events.length && this.events[this.ei].at < t + 1.0) {
      const e = this.events[this.ei++];
      if (e.at >= t - 0.05) { try { e.fn(e.at); } catch (err) { /* el audio nunca debe romper la escena */ } }
    }
  }
  stop() {
    const c = this.ctx;
    if (!c) return;
    this.ctx = null;
    try { this.master.gain.setTargetAtTime(0, c.currentTime, 0.08); } catch (e) { /* */ }
    setTimeout(() => { try { c.close(); } catch (e) { /* */ } }, 500);
  }
  /* ---- primitivas ---- */
  tone(at, dur, f, o) {
    o = o || {};
    const c = this.ctx, T = this.t0 + at, v = o.vol === undefined ? 0.08 : o.vol;
    const a = o.a === undefined ? 0.006 : o.a, r = Math.min(o.r === undefined ? 0.07 : o.r, dur * 0.8);
    const osc = c.createOscillator(); osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(f, T);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), T + dur);
    if (o.det) osc.detune.value = o.det;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, T);
    g.gain.linearRampToValueAtTime(v, T + a);
    g.gain.setValueAtTime(v, T + dur - r);
    g.gain.linearRampToValueAtTime(0.0001, T + dur);
    let node = osc;
    if (o.lp) {
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || 1;
      fl.frequency.setValueAtTime(o.lp, T);
      if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, T + dur);
      osc.connect(fl); node = fl;
    }
    if (o.vib) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.5; lg.gain.value = o.vib; l.connect(lg); lg.connect(osc.frequency);
      l.start(T); l.stop(T + dur + 0.05);
    }
    node.connect(g); g.connect(o.bus || this.mus);
    osc.start(T); osc.stop(T + dur + 0.05);
  }
  noise(at, dur, o) {
    o = o || {};
    const c = this.ctx, T = this.t0 + at, v = o.vol === undefined ? 0.08 : o.vol;
    const a = o.a === undefined ? 0.004 : o.a, r = Math.min(o.r === undefined ? 0.05 : o.r, dur * 0.9);
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const fl = c.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.Q.value = o.q || 0.8;
    fl.frequency.setValueAtTime(o.f || 1000, T);
    if (o.fTo) fl.frequency.exponentialRampToValueAtTime(o.fTo, T + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, T);
    g.gain.linearRampToValueAtTime(v, T + a);
    if (o.vTo !== undefined) g.gain.linearRampToValueAtTime(o.vTo, T + dur - r);
    else g.gain.setValueAtTime(v, T + dur - r);
    g.gain.linearRampToValueAtTime(0.0001, T + dur);
    src.connect(fl); fl.connect(g); g.connect(o.bus || this.sfx);
    src.start(T, Math.random()); src.stop(T + dur + 0.05);
  }
  kick(at, v) { this.tone(at, 0.26, 150, { type: 'sine', to: 42, vol: v || 0.5, a: 0.002, r: 0.18 }); }
  snare(at, v) {
    this.noise(at, 0.16, { type: 'highpass', f: 1400, vol: v || 0.16, r: 0.13, bus: this.mus });
    this.tone(at, 0.09, 210, { type: 'triangle', to: 120, vol: (v || 0.16) * 0.9, r: 0.07 });
  }
  hat(at, v, open) { this.noise(at, open ? 0.16 : 0.035, { type: 'highpass', f: 7000, vol: v || 0.05, r: open ? 0.14 : 0.03, bus: this.mus }); }
  pad(at, dur, notes, vol, lp, lpTo, a) {
    for (const m of notes) for (const det of [-7, 7])
      this.tone(at, dur, midi(m), { type: 'sawtooth', vol: vol / 2, det, lp, lpTo, a: a === undefined ? 0.6 : a, r: Math.min(0.8, dur * 0.4) });
  }
  boom(at, v) {
    this.tone(at, 1.3, 95, { type: 'sine', to: 28, vol: v, a: 0.003, r: 1.0, bus: this.sfx });
    this.noise(at, 0.9, { type: 'lowpass', f: 900, fTo: 120, vol: v * 0.5, r: 0.8 });
    this.noise(at, 1.6, { type: 'highpass', f: 5000, vol: v * 0.18, r: 1.5 });
  }
}
