/* Modo "Interior": ESCENARIO 1 · interior de HARMAN AME B3.
   La escena resuelve puertas y desafio; este modo la conecta con el motor. */

import { NO_INPUT } from '../config/gameConfig.js';
import { ENTRANCE_LAYOUT as L } from '../scenes/entrance/layout.js';
import { GROUND_FLOOR } from '../scenes/interior/interiorMap.js';

export class InteriorMode {
  constructor(game) { this.game = game; this.leaving = false; }

  bounds() {
    const sc = this.game.interior;
    return { x0: 9, x1: sc.W - 9, y0: 100, y1: sc.H - 3 };
  }
  sceneSize() {
    const sc = this.game.interior;
    return { w: sc.W, h: sc.H + this.game.viewPadBottom() };
  }

  onKey(k) {
    const g = this.game, p = g.player;
    if (g.interior.locked) return;               // secuencia o desafio abiertos
    if (g.interior.seated) {
      if (k === 'e') g.interior.leaveSeat(p);
      return;
    }
    if (k === ' ') p.jump(g.interior);
    if (k === 'e') g.interior.interact(g);
    if (k === '1') p.startAction('wave');
    if (k === '2') p.startAction('celebrate');
    if (k === 'r') { g.interior.arrive(p); g.centerCamera(); g.ui.toast('Posicion restablecida'); }
  }

  /* llega por el acceso principal, mirando al norte */
  enter() {
    const g = this.game;
    g.interior.setFloor(GROUND_FLOOR);
    g.setMode('interior');
    g.interior.arrive(g.player);
    g.centerCamera();
    g.fade(false);
    g.ui.sceneTitle('HARMAN AME B3', 'AME PILOT FACTORY');
  }

  /* vuelve a la fachada con un fundido */
  exit() {
    const g = this.game;
    if (this.leaving) return;
    this.leaving = true;
    g.input.enabled = false;
    g.fade(true);
    setTimeout(() => {
      g.spawn.entrance = { x: (L.doorX0 + L.doorX1) / 2, y: L.plazaBack + 18 };
      g.setMode('entrance');
      g.spawn.interior = null;                        // la proxima entrada vuelve al acceso principal
      g.player.dir = 0;                               // sale de espaldas a las puertas
      g.entrance.doorT = 1; g.entrance.doorOpening = false;   // se cierran tras el jugador
      g.input.enabled = true;
      this.leaving = false;
      g.fade(false);
      g.ui.toast('Has salido al <b>exterior</b> de HARMAN AME B3');
    }, 480);
  }

  update(dt) {
    const g = this.game, sc = g.interior, p = g.player;
    if (sc.seated) p.anim.update(dt, 1);
    else p.update(dt, sc.locked ? NO_INPUT : g.input, g.interiorCol, g);
    sc.update(dt, g);
    const sz = this.sceneSize();
    g.camera.update(dt, p, g.renderer.vw, g.renderer.vh, sz.w, sz.h);   // seguimiento suave
    g.fitCamera(sz);
    if (!(g.touch && g.ui.board.millionShow && g.ui.board.root.open)) {
      const idle = g.touch && !g.presence.peers.size && !sc.esd &&
        (p.anim.name === 'idle' || p.anim.name === 'seated') &&
        this.lastCameraX === g.camera.ox && this.lastCameraY === g.camera.oy &&
        g.camera.zoom === g.zoomTarget && this.lastFloor === sc.map;
      this.idleTime = idle ? (this.idleTime || 0) + dt : 0;
      if (this.idleTime < 1 || g.time - this.lastPaint >= 1/20 || dt === 0) {
        sc.draw(g.renderer.ctx, g.camera, g);
        this.lastPaint = g.time;
      }
      this.lastCameraX = g.camera.ox; this.lastCameraY = g.camera.oy; this.lastFloor = sc.map;
    }
    g.ui.updateHUD();
  }
}
