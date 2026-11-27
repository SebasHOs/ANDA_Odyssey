/* Jugador: movimiento en 8 direcciones, salto, acciones y maquina de estados. */

import { CFG } from '../config/gameConfig.js';
import { clamp } from '../utils/math.js';
import { SpriteAnimator } from './SpriteAnimator.js';

export class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.dir = 0;             // indice en DIRS
    this.landT = 0;
    this.state = 'IDLE';
    this.anim = new SpriteAnimator();
    this.actionLock = false;
    this.speed = 0;
  }
  get animName() { return this.anim.name; }
  startAction(name) {
    if (this.actionLock || this.z > 0) return;
    this.actionLock = true;
    this.state = 'ACTION';
    this.anim.play(name, true);
    this.vx = this.vy = 0;
  }
  update(dt, input, col, game) {
    /* ---- entrada direccional ---- */
    let ax = 0, ay = 0;
    if (!this.actionLock) {
      if (input.down('a', 'ArrowLeft')) ax -= 1;
      if (input.down('d', 'ArrowRight')) ax += 1;
      if (input.down('w', 'ArrowUp')) ay -= 1;
      if (input.down('s', 'ArrowDown')) ay += 1;
    }
    const running = input.down('Shift') && (ax || ay);
    const maxV = running ? CFG.RUN : CFG.WALK;
    if (ax || ay) {
      const L = Math.hypot(ax, ay);     // diagonal normalizada
      ax /= L; ay /= L;
      this.vx += ax * CFG.ACCEL * dt;
      this.vy += ay * CFG.ACCEL * dt;
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > maxV) { this.vx = this.vx / sp * maxV; this.vy = this.vy / sp * maxV; }
      this.dir = this.dirFrom(ax, ay);
    } else {
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > 0) {
        const dec = Math.min(sp, CFG.FRICTION * dt);
        this.vx -= this.vx / sp * dec; this.vy -= this.vy / sp * dec;
        if (Math.hypot(this.vx, this.vy) < 2) { this.vx = 0; this.vy = 0; }
      }
    }
    /* ---- movimiento con colisiones ---- */
    if (col.moveX(this, this.vx * dt)) this.vx = 0;
    if (col.moveY(this, this.vy * dt)) this.vy = 0;
    const B = game.bounds();
    this.x = clamp(this.x, B.x0, B.x1);
    this.y = clamp(this.y, B.y0, B.y1);
    this.speed = Math.hypot(this.vx, this.vy);

    /* ---- salto ---- */
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= CFG.GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0; this.vz = 0;
        this.state = 'LAND'; this.landT = 0.14;
        game.world.spawnParticles(this.x, this.y, 7, '#CFE0B4', 20, 0.4);
      }
    }

    /* ---- maquina de estados ---- */
    if (this.actionLock) {
      this.anim.update(dt, 1);
      if (this.anim.done) { this.actionLock = false; this.state = 'IDLE'; }
    } else if (this.z > 0 || this.vz !== 0) {
      this.state = 'JUMP';
      this.anim.play('jump');
      // el fotograma depende de la fase del salto
      const f = this.vz > 60 ? 1 : this.vz > 0 ? 2 : this.vz > -60 ? 3 : 4;
      this.anim.hold = f;
      this.anim.update(dt, 1);
    } else if (this.landT > 0) {
      this.landT -= dt;
      this.anim.play('jump'); this.anim.hold = 5; this.anim.update(dt, 1);
      this.state = 'LAND';
      if (this.landT <= 0) this.state = 'IDLE';
    } else {
      this.anim.hold = -1;
      if (this.speed > CFG.WALK + 12) { this.state = 'RUN'; this.anim.play('run'); }
      else if (this.speed > 6) { this.state = 'WALK'; this.anim.play('walk'); }
      else { this.state = 'IDLE'; this.anim.play('idle'); }
      const scale = this.state === 'WALK' ? clamp(this.speed / CFG.WALK, 0.55, 1.25)
        : this.state === 'RUN' ? clamp(this.speed / CFG.RUN, 0.7, 1.2) : 1;
      this.anim.update(dt, scale);
    }
  }
  dirFrom(ax, ay) {
    const ang = Math.atan2(-ay, ax);           // 0 = este
    let i = Math.round(ang / (Math.PI / 4));   // 0..8
    i = ((i % 8) + 8) % 8;
    // indice de atan2 -> indice de DIRS (S,SE,E,NE,N,NW,W,SW)
    return [2, 3, 4, 5, 6, 7, 0, 1][i];
  }
  jump(world) {
    if (this.z > 0 || this.actionLock) return;
    this.vz = CFG.JUMP_V;
    this.z = 0.01;
    this.anim.play('jump', true);
    if (world && world.spawnParticles) world.spawnParticles(this.x, this.y, 6, '#D7E8BB', 16, 0.35);
  }
}
