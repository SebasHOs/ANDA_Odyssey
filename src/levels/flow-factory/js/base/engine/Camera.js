/* Camara 2D con seguimiento suave, limites de escenario y sacudida. */

import { CFG } from '../config/gameConfig.js';
import { clamp, lerp } from '../utils/math.js';

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.follow = true; this.zoom = CFG.ZOOM_DEF; this.shake = 0; }
  update(dt, target, vw, vh, mapW, mapH) {
    if (this.follow && target) {
      const tx = target.x - vw / 2, ty = target.y - 26 - vh / 2;
      const k = 1 - Math.exp(-CFG.CAM_LERP * dt);
      this.x = lerp(this.x, tx, k); this.y = lerp(this.y, ty, k);
    }
    this.x = clamp(this.x, 0, Math.max(0, mapW - vw));
    this.y = clamp(this.y, 0, Math.max(0, mapH - vh));
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
  }
  get ox() { return Math.round(this.x + (this.shake > 0 ? (Math.random() - 0.5) * this.shake * 6 : 0)); }
  get oy() { return Math.round(this.y + (this.shake > 0 ? (Math.random() - 0.5) * this.shake * 6 : 0)); }
}
