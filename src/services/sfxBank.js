/* Banco de efectos del juego. Todo se sintetiza aquí: ni archivos, ni voces, ni servicios
   externos. El contexto nace con el primer efecto —los navegadores no dejan sonar antes de
   un gesto del jugador— y su salida se registra en el bus de audio del juego, así que el
   volumen general, el de efectos y el silencio de los ajustes se aplican igual que en el
   resto del videojuego. Mismo patrón que los sonidos del menú principal. Lo comparten el
   Reto 01 y el sistema de Easter eggs.

   Si el navegador no deja crear el contexto, cada llamada se descarta sin ruido: el reto
   se juega igual en silencio. */

import { registerGain } from './audioBus.js';
import { settings } from './settings.js';

const QUIET = 0.0001;   // las rampas exponenciales no admiten cero

/* Cada efecto es una lista de voces: notas con su forma de onda y su retardo. */
const VOICES = {
  // Arranque de la misión: acorde ascendente, como un sistema que se enciende.
  mission: [
    { hz: 262, to: 392, dur: 0.3, gain: 0.2, type: 'triangle' },
    { hz: 392, to: 523, dur: 0.3, gain: 0.18, type: 'triangle', at: 0.12 },
    { hz: 523, to: 784, dur: 0.42, gain: 0.16, type: 'triangle', at: 0.24 }
  ],
  // Aparición de un cuadro de diálogo.
  dialog: [{ hz: 330, to: 440, dur: 0.07, gain: 0.16, type: 'sine' }],
  // Una letra del texto que se escribe. Muy corto y muy bajo: suena muchas veces.
  talk: [{ hz: 560, to: 560, dur: 0.022, gain: 0.045, type: 'square' }],
  // Acercarse a un personaje y empezar a hablar con él.
  greet: [
    { hz: 440, to: 587, dur: 0.1, gain: 0.17, type: 'triangle' },
    { hz: 587, to: 659, dur: 0.12, gain: 0.13, type: 'triangle', at: 0.08 }
  ],
  // Mover y elegir una respuesta.
  move: [{ hz: 420, to: 500, dur: 0.05, gain: 0.13, type: 'square' }],
  select: [{ hz: 620, to: 820, dur: 0.08, gain: 0.2, type: 'square' }],
  // Respuesta correcta y respuesta fallada.
  correct: [
    { hz: 659, to: 659, dur: 0.1, gain: 0.2, type: 'triangle' },
    { hz: 880, to: 880, dur: 0.18, gain: 0.2, type: 'triangle', at: 0.09 },
    { hz: 1319, to: 1319, dur: 0.24, gain: 0.1, type: 'sine', at: 0.17 }
  ],
  wrong: [
    { hz: 300, to: 180, dur: 0.22, gain: 0.18, type: 'sawtooth' },
    { hz: 150, to: 110, dur: 0.26, gain: 0.1, type: 'triangle', at: 0.06 }
  ],
  // Puntos que entran al marcador.
  points: [
    { hz: 784, to: 784, dur: 0.06, gain: 0.14, type: 'square' },
    { hz: 988, to: 988, dur: 0.06, gain: 0.14, type: 'square', at: 0.07 },
    { hz: 1175, to: 1175, dur: 0.1, gain: 0.13, type: 'square', at: 0.14 }
  ],
  // Una estación que queda activada.
  station: [
    { hz: 220, to: 880, dur: 0.3, gain: 0.16, type: 'sawtooth' },
    { hz: 880, to: 1320, dur: 0.22, gain: 0.1, type: 'sine', at: 0.2 }
  ],
  // Logro secreto.
  secret: [
    { hz: 523, to: 523, dur: 0.1, gain: 0.16, type: 'triangle' },
    { hz: 659, to: 659, dur: 0.1, gain: 0.16, type: 'triangle', at: 0.1 },
    { hz: 784, to: 784, dur: 0.1, gain: 0.16, type: 'triangle', at: 0.2 },
    { hz: 1047, to: 1047, dur: 0.34, gain: 0.17, type: 'triangle', at: 0.3 }
  ],
  // Secreto encontrado: campanilleo ascendente con brillo.
  egg: [
    { hz: 784, to: 784, dur: 0.09, gain: 0.18, type: 'triangle' },
    { hz: 1047, to: 1047, dur: 0.09, gain: 0.18, type: 'triangle', at: 0.08 },
    { hz: 1319, to: 1319, dur: 0.12, gain: 0.17, type: 'triangle', at: 0.16 },
    { hz: 1568, to: 1568, dur: 0.42, gain: 0.16, type: 'sine', at: 0.25 }
  ],
  // Reto completado: fanfarria corta.
  complete: [
    { hz: 523, to: 523, dur: 0.14, gain: 0.2, type: 'triangle' },
    { hz: 659, to: 659, dur: 0.14, gain: 0.2, type: 'triangle', at: 0.13 },
    { hz: 784, to: 784, dur: 0.14, gain: 0.2, type: 'triangle', at: 0.26 },
    { hz: 1047, to: 1047, dur: 0.5, gain: 0.22, type: 'triangle', at: 0.39 },
    { hz: 1568, to: 1568, dur: 0.5, gain: 0.1, type: 'sine', at: 0.42 }
  ]
};
/* Ráfagas de ruido que acompañan a algunos efectos: aire, chispa, barrido. */
const HISS = {
  correct: { dur: 0.3, gain: 0.07, from: 2400, to: 5200, at: 0.02 },
  station: { dur: 0.36, gain: 0.08, from: 400, to: 3600 },
  complete: { dur: 0.7, gain: 0.07, from: 1200, to: 5600, at: 0.35 },
  secret: { dur: 0.4, gain: 0.05, from: 3000, to: 6000, at: 0.28 },
  egg: { dur: 0.5, gain: 0.06, from: 2600, to: 7000, at: 0.1 }
};

export class SfxBank {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.noise = null;
  }

  /** Crea el contexto la primera vez. Devuelve false si el navegador no lo permite. */
  unlock() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      registerGain(this.out, 'sfx', 0.55);
      this.noise = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 1.5), this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  /** Reproduce un efecto por su nombre. Silencio total si el jugador tiene el audio apagado. */
  play(name) {
    const voices = VOICES[name];
    if (!voices || settings.get().muted) return;
    if (!this.unlock()) return;
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const now = this.ctx.currentTime;
      for (const v of voices) this.tone(v, now);
      if (HISS[name]) this.hiss(HISS[name], now);
    } catch { /* contexto cerrado a media partida: el reto sigue en silencio */ }
  }

  tone({ hz, to = hz, dur, gain, type = 'square', at = 0 }, now) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator(), env = ctx.createGain();
    const t = now + at;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    env.gain.setValueAtTime(QUIET, t);
    env.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur / 3));
    env.gain.exponentialRampToValueAtTime(QUIET, t + dur);
    osc.connect(env).connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
  }

  hiss({ dur, gain, from, to, at = 0 }, now) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    const t = now + at;
    src.buffer = this.noise;
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    env.gain.setValueAtTime(QUIET, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.02);
    env.gain.exponentialRampToValueAtTime(QUIET, t + dur);
    src.connect(filter).connect(env).connect(this.out);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
    src.onended = () => { src.disconnect(); filter.disconnect(); env.disconnect(); };
  }
}
