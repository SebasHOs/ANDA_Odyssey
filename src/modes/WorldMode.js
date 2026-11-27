/* Modo "Mundo": el jardin de entrenamiento (mapa de baldosas con props,
   colisiones por cajas y objetos interactuables). */

import { SPAWN } from '../config/gameConfig.js';
import { clamp } from '../utils/math.js';

export class WorldMode {
  constructor(game) { this.game = game; }

  bounds() {
    const w = this.game.world;
    return { x0: 20, x1: w.w - 20, y0: 42, y1: w.h - 12 };
  }
  sceneSize() {
    const w = this.game.world;
    return { w: w.w, h: w.h + this.game.viewPadBottom() };
  }

  onKey(k) {
    const g = this.game, p = g.player;
    if (k === ' ') p.jump(g.world);
    if (k === 'e') g.interaction.trigger();
    if (k === '1') p.startAction('wave');
    if (k === '2') p.startAction('celebrate');
    if (k === '3') { p.startAction('attack'); g.camera.shake = 0.4; }
    if (k === '4') { p.startAction('special'); g.camera.shake = 0.7; }
    if (k === 'r') {
      p.x = SPAWN.world.x; p.y = SPAWN.world.y;
      p.vx = p.vy = p.z = p.vz = 0;
      p.actionLock = false; p.state = 'IDLE';
      g.ui.toast('Posicion restablecida');
    }
  }

  update(dt) {
    const g = this.game;
    g.player.update(dt, g.input, g.collision, g);
    g.world.update(dt);
    g.interaction.update();
    const sz = this.sceneSize();
    g.camera.update(dt, g.player, g.renderer.vw, g.renderer.vh, sz.w, sz.h);
    if (g.chestGlow > 0) g.chestGlow -= dt;
    this.draw();
    g.ui.updateHUD();
  }

  draw() {
    const g = this.game, world = g.world;
    const r = g.renderer, ctx = r.ctx;
    const cx = g.camera.ox, cy = g.camera.oy;
    ctx.fillStyle = '#20301F';
    ctx.fillRect(0, 0, r.vw, r.vh);
    // suelo (solo la porcion visible, recortada al mapa)
    const gx = clamp(cx, 0, world.w), gy = clamp(cy, 0, world.h);
    const gw = Math.min(r.vw, world.w - gx), gh = Math.min(r.vh, world.h - gy);
    if (gw > 0 && gh > 0) ctx.drawImage(world.ground, gx, gy, gw, gh, gx - cx, gy - cy, gw, gh);

    // luz calida de los faroles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of world.lamps) {
      const sx = l.x - cx, sy = l.y - cy - 60;
      if (sx < -120 || sx > r.vw + 120 || sy < -120 || sy > r.vh + 120) continue;
      const pulse = 0.82 + Math.sin(g.time * 2.2 + l.x) * 0.06;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 72 * pulse);
      grad.addColorStop(0, 'rgba(247,224,138,0.30)');
      grad.addColorStop(1, 'rgba(247,224,138,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 80, sy - 80, 160, 160);
    }
    ctx.restore();

    /* ---- lista de dibujo ordenada por profundidad ---- */
    const list = [];
    const pad = 140;
    for (const p of world.props) {
      if (p.x < cx - pad || p.x > cx + r.vw + pad || p.y < cy - pad || p.y > cy + r.vh + pad * 2) continue;
      list.push(p);
    }
    const P = g.player;
    list.push({ player: true, x: P.x, y: P.y });
    list.sort((a, b) => a.y - b.y);

    for (const o of list) {
      if (o.player) {
        g.drawPlayerSprite(ctx, cx, cy);
      } else {
        let img = o.s.c;
        if (o.kind === 'terminal') img = world.sprites.terminal[(g.time * 6 | 0) % 4].c;
        if (o.kind === 'npc') img = world.sprites.npc[(g.time * 1.6 | 0) % 2].c;
        const sx = Math.round(o.x - cx - o.s.ox), sy = Math.round(o.y - cy - o.s.oy);
        if (o.s.cw > 6 && o.type !== 'house' && o.type !== 'fence') {
          r.shadow(ctx, Math.round(o.x - cx), Math.round(o.y - cy) - 1, o.s.cw * 0.5, 0.26);
        }
        ctx.drawImage(img, sx, sy);
        // indicador de interaccion
        if (g.interaction.near === o) {
          const bob = Math.sin(g.time * 5) * 2;
          g.drawPrompt(ctx, Math.round(o.x - cx), Math.round(o.y - cy - o.s.oy - 12 + bob));
        }
      }
    }

    // motas ambientales flotando
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const sp = 7 + (i % 5) * 2.6;
      const ax = ((i * 137.5 + g.time * sp) % (r.vw + 40)) - 20;
      const ay = ((i * 211.3 + Math.sin(g.time * 0.6 + i) * 14 + g.time * 9) % (r.vh + 40)) - 20;
      ctx.globalAlpha = 0.10 + (i % 4) * 0.045;
      ctx.fillStyle = i % 3 ? '#E7F0C8' : '#F7E08A';
      ctx.fillRect(ax | 0, ay | 0, 1 + (i % 2), 1 + (i % 2));
    }
    ctx.restore();

    // particulas
    for (const p of world.particles) {
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), 2, 2);
    }
    ctx.globalAlpha = 1;

    // brillo del cofre al abrirse
    if (g.chestGlow > 0) {
      const c = world.chest;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(c.x - cx, c.y - cy - 20, 2, c.x - cx, c.y - cy - 20, 70);
      grad.addColorStop(0, 'rgba(250,227,145,' + (0.5 * g.chestGlow).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(250,227,145,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(c.x - cx - 80, c.y - cy - 100, 160, 160);
      ctx.restore();
    }
  }
}
