/* Colisiones por bandas: delega en scene.valid(x, y). La usa la escena de entrada. */

export class BandCollision {
  constructor(scene) { this.scene = scene; }
  moveX(e, dx) {
    const nx = e.x + dx;
    if (!this.scene.valid(nx, e.y)) return true;
    e.x = nx; return false;
  }
  moveY(e, dy) {
    const ny = e.y + dy;
    if (!this.scene.valid(e.x, ny)) return true;
    e.y = ny; return false;
  }
}
