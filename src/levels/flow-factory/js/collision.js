// Huella a los pies del personaje en las coordenadas del mapa de Flow Factory.
const PLAYER_FOOTPRINT = { w: 22, h: 12 };

export class CollisionSystem {
  constructor(world) { this.world = world; }
  hits(x, y) {
    const { w, h } = PLAYER_FOOTPRINT;
    const b = this.world.colliders;
    for (let i = 0; i < b.length; i++) {
      const c = b[i];
      if (x - w / 2 < c.x + c.w / 2 && x + w / 2 > c.x - c.w / 2 &&
          y - h < c.y && y > c.y - c.h) return c;
    }
    return null;
  }
  moveX(e, dx) {
    const nx = e.x + dx;
    if (e.z > 14) { e.x = nx; return false; }
    if (this.hits(nx, e.y)) return true;
    e.x = nx; return false;
  }
  moveY(e, dy) {
    const ny = e.y + dy;
    if (e.z > 14) { e.y = ny; return false; }
    if (this.hits(e.x, ny)) return true;
    e.y = ny; return false;
  }
}
