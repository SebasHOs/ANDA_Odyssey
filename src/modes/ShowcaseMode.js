/* Modo "Character Showcase": visor de animaciones del personaje activo
   (animacion, direccion, pausa, fotograma a fotograma, escala y guias). */

import { ANIMS } from '../characters/index.js';
import { CFG } from '../config/gameConfig.js';
import { clamp } from '../utils/math.js';

export class ShowcaseMode {
  constructor(game) { this.game = game; }

  update(dt) {
    const g = this.game, s = g.show;
    const a = ANIMS[s.anim];
    if (!s.paused) {
      s.t += dt * a.fps;
      while (s.t >= 1) { s.t -= 1; s.frame = (s.frame + 1) % a.frames; }
    }
    if (s.spin) {
      s.spinT = (s.spinT || 0) + dt;
      if (s.spinT > 0.85) { s.spinT = 0; s.dir = (s.dir + 1) % 8; }
    }
    g.camera.update(dt, null, g.renderer.vw, g.renderer.vh, g.world.w, g.world.h);
    this.draw();
    g.ui.updateShowcase(s, a);
    g.ui.updateHUD();
  }

  draw() {
    const g = this.game;
    const r = g.renderer, ctx = r.ctx, s = g.show;
    const W = r.vw, H = r.vh;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2A2535'); bg.addColorStop(0.55, '#231F2D'); bg.addColorStop(1, '#17141E');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const cx = Math.round(W / 2), base = Math.round(H / 2 + CFG.SPR_H * clamp(s.scale, 1, Math.max(1, Math.floor((H - 48) / CFG.SPR_H))) / 2 + 10 - 3);
    if (s.grid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (let x = (cx % 16); x < W; x += 16) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
      for (let y = (base % 16); y < H; y += 16) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(247,224,138,0.16)';
      ctx.beginPath(); ctx.moveTo(cx + 0.5, 0); ctx.lineTo(cx + 0.5, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, base + 0.5); ctx.lineTo(W, base + 0.5); ctx.stroke();
    }
    // halo
    const hg = ctx.createRadialGradient(cx, base - 40, 10, cx, base - 40, 150);
    hg.addColorStop(0, 'rgba(120,160,120,0.16)');
    hg.addColorStop(1, 'rgba(120,160,120,0)');
    ctx.fillStyle = hg; ctx.fillRect(cx - 160, base - 190, 320, 300);

    const maxFit = Math.max(1, Math.floor((H - 48) / CFG.SPR_H));
    const sc = clamp(s.scale, 1, maxFit);
    s.fit = maxFit;
    const sprite = g.chars.get(s.dir, s.anim, s.frame);
    const top = Math.round((H - CFG.SPR_H * sc) / 2 + 10);
    const bs = top + CFG.FOOT * sc;
    r.shadow(ctx, cx, bs, 13 * sc * 0.5, 0.3);
    ctx.drawImage(sprite, cx - ((CFG.SPR_W * sc) / 2 | 0), top, CFG.SPR_W * sc, CFG.SPR_H * sc);
  }
}
