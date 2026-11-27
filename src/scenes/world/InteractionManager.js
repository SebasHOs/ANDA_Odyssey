/* Interacciones del jardin: detecta el objeto mas cercano y ejecuta su accion (tecla E). */

import { CFG } from '../../config/gameConfig.js';

export class InteractionManager {
  constructor(game) { this.game = game; this.near = null; }
  update() {
    const p = this.game.player, w = this.game.world;
    let best = null, bd = CFG.INTERACT_R;
    for (const it of w.interactables) {
      const d = Math.hypot(it.x - p.x, it.y - p.y - 6);
      if (d < bd) { bd = d; best = it; }
    }
    this.near = best;
  }
  trigger() {
    const it = this.near, g = this.game;
    if (!it) { g.ui.toast('No hay nada cerca para interactuar'); return; }
    g.player.startAction('interact');
    if (it.kind === 'chest') {
      if (!it.open) {
        it.open = true; it.v = 1; it.s = g.world.sprites.chest[1];
        g.world.spawnParticles(it.x, it.y - 24, 26, '#FAE391', 54, 1.1);
        g.camera.shake = 0.5;
        g.ui.toast('Cofre abierto · Has obtenido el <b>Nucleo Solar</b>');
        g.chestGlow = 1.6;
      } else g.ui.toast('El cofre ya esta vacio');
    } else if (it.kind === 'terminal') {
      g.ui.openTerminal();
    } else if (it.kind === 'npc') {
      g.ui.openDialog();
    }
  }
}
