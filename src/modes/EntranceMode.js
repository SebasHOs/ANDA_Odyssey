/* Modo "Entrada": fachada de HARMAN AME B3. Hablar con el guardia y la
   secuencia de abrir las puertas, caminar al vestibulo y fundir al interior. */

import { SPAWN } from '../config/gameConfig.js';
import { clamp } from '../utils/math.js';
import { ENTRANCE_SIZE as S, ENTRANCE_LAYOUT as L } from '../scenes/entrance/layout.js';

export class EntranceMode {
  constructor(game) { this.game = game; }

  bounds() { return { x0: 16, x1: S.W - 16, y0: L.plazaBack, y1: L.walkBot }; }
  sceneSize() { return { w: S.W, h: S.H }; }

  onKey(k) {
    const g = this.game, p = g.player;
    if (g.cut.phase !== 'none') return;          // secuencia de la puerta en curso
    if (k === ' ') p.jump(g.entrance);
    if (k === 'e') this.interact();
    if (k === '1') p.startAction('wave');
    if (k === '2') p.startAction('celebrate');
    if (k === 'r') {
      p.x = SPAWN.entrance.x; p.y = SPAWN.entrance.y;
      p.vx = p.vy = 0;
      g.ui.toast('Posicion restablecida');
    }
  }

  interact() {
    const g = this.game, e = g.entrance, p = g.player;
    if (e.nearGuard(p)) {
      p.dir = p.x > L.guardX ? 6 : 2;
      p.startAction('interact');
      g.ui.openGuardDialog();
    } else if (e.nearDoor(p)) {
      g.cut.phase = 'open'; g.cut.t = 0;
      e.doorOpening = true;
      p.vx = p.vy = 0;
      g.ui.hint('');
      g.ui.closeDialog();
    } else {
      g.ui.toast('Acercate al guardia o a la puerta');
    }
  }

  update(dt) {
    const g = this.game, e = g.entrance, p = g.player;
    e.update(dt);

    if (g.cut.phase === 'none') {
      p.update(dt, g.input, g.entranceCol, g);
      if (e.nearGuard(p)) g.ui.hint('Presiona <kbd>E</kbd> para hablar');
      else if (e.nearDoor(p)) g.ui.hint('Presiona <kbd>E</kbd> para entrar');
      else g.ui.hint('');
    } else {
      g.cut.t += dt;
      const doorCx = (L.doorX0 + L.doorX1) / 2;
      if (g.cut.phase === 'open') {
        p.dir = 4;
        p.anim.play('interact'); p.anim.update(dt, 1);
        if (e.doorT >= 1) { g.cut.phase = 'walk'; g.cut.t = 0; }
      } else if (g.cut.phase === 'walk') {
        // caminata automatica hacia el vestibulo
        const dx = doorCx - p.x;
        if (Math.abs(dx) > 2) {
          p.x += Math.sign(dx) * Math.min(Math.abs(dx), 54 * dt);
          p.dir = dx > 0 ? 2 : 6;
        } else {
          p.x = doorCx;
          p.y -= 42 * dt;
          p.dir = 4;
        }
        p.anim.play('walk'); p.anim.update(dt, 1);
        if (p.y <= L.plazaBack - 12) { g.cut.phase = 'fade'; g.cut.t = 0; g.fade(true); }
      } else if (g.cut.phase === 'fade') {
        p.anim.update(dt, 1);
        if (g.cut.t > 0.55) {
          g.cut.phase = 'none'; g.cut.t = 0;
          g.spawn.entrance = { x: doorCx, y: L.plazaBack + 18 };
          e.doorOpening = false; e.doorT = 0;
          if (g.interior && g.interior.ready) { g.enterInterior(); return; }
          // sin interior disponible (la imagen no cargo): se pasa al jardin
          g.setMode('world');
          p.x = g.spawn.world.x; p.y = g.spawn.world.y;
          p.dir = 0;
          g.camera.x = p.x - g.renderer.vw / 2;
          g.camera.y = p.y - g.renderer.vh / 2;
          g.fade(false);
          g.ui.toast('Has entrado a <b>HARMAN AME B3</b>');
        }
      }
    }

    const sz = this.sceneSize();
    g.camera.update(dt, p, g.renderer.vw, g.renderer.vh, sz.w, sz.h);
    const vh = g.renderer.vh;
    g.camera.y = sz.h <= vh ? -Math.round((vh - sz.h) / 2)
      : clamp(p.y - vh * 0.78, 0, sz.h - vh);
    e.draw(g.renderer.ctx, g.camera, g, p);
    g.ui.updateHUD();
  }
}
