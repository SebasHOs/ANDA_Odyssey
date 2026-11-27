/* Colisiones del interior: mismo contrato que las demas escenas (moveX / moveY). */

export class InteriorCollision {
  constructor(scene) { this.scene = scene; }
  moveX(e, dx) { const nx = e.x + dx; if (!this.scene.free(nx, e.y)) return true; e.x = nx; return false; }
  moveY(e, dy) { const ny = e.y + dy; if (!this.scene.free(e.x, ny)) return true; e.y = ny; return false; }
}
