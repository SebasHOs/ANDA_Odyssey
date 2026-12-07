/* Sonidos del menú: tres notas cortas sintetizadas, sin archivos. Comparten el bus de
   audio del juego, así que responden al volumen general y al silencio de los ajustes.
   El contexto nace en el primer clic: los navegadores no dejan sonar antes. */

import { registerGain } from '../../services/audioBus.js';

const VOICES = {
  move: { freq: 420, to: 520, dur: 0.07, gain: 0.25, type: 'square' },
  select: { freq: 620, to: 780, dur: 0.09, gain: 0.3, type: 'square' },
  confirm: { freq: 520, to: 1040, dur: 0.18, gain: 0.34, type: 'triangle' },
  back: { freq: 460, to: 300, dur: 0.1, gain: 0.26, type: 'triangle' }
};

export class MenuAudio {
  constructor() { this.ctx = null; this.out = null; }
  unlock() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      registerGain(this.out, 'sfx', 0.5);
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }
  play(name) {
    const v = VOICES[name] || VOICES.move;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), env = this.ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, t);
      osc.frequency.exponentialRampToValueAtTime(v.to, t + v.dur);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(v.gain, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0008, t + v.dur);
      osc.connect(env).connect(this.out);
      osc.start(t); osc.stop(t + v.dur + 0.02);
    } catch { /* contexto cerrado */ }
  }
  dispose() {
    const ctx = this.ctx;
    this.ctx = null; this.out = null;
    if (ctx) ctx.close().catch(() => {});
  }
}
