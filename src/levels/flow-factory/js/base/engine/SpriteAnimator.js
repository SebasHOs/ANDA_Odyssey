/* Reproductor de animaciones: avanza fotogramas segun el fps de cada animacion. */

import { ANIMS } from '../characters/index.js';
import { clamp } from '../utils/math.js';

export class SpriteAnimator {
  constructor() { this.name = 'idle'; this.frame = 0; this.t = 0; this.done = false; this.hold = -1; }
  play(name, restart) {
    if (this.name === name && !restart) return;
    this.name = name; this.frame = 0; this.t = 0; this.done = false; this.hold = -1;
  }
  update(dt, speedScale) {
    const a = ANIMS[this.name];
    if (this.hold >= 0) { this.frame = clamp(this.hold, 0, a.frames - 1); return; }
    this.t += dt * a.fps * (speedScale || 1);
    while (this.t >= 1) {
      this.t -= 1;
      this.frame++;
      if (this.frame >= a.frames) {
        if (a.loop) this.frame = 0;
        else { this.frame = a.frames - 1; this.done = true; break; }
      }
    }
  }
}
