/* ============================================================================
   ESCENARIO "HARMAN AME B3 — ENTRADA"
   Fachada, puertas funcionales, escaleras, barandales, guardia y carretera.
   ========================================================================== */

import { ENTRANCE_SIZE as S, ENTRANCE_LAYOUT as L } from './layout.js';
import { buildBackground, buildLeaf } from './entranceArt.js';
import { guardCanvas, GW, GG } from './guard.js';

export class EntranceScene {
  constructor() {
    this.w = S.W; this.h = S.H;
    this.bg = buildBackground();
    this.leafL = buildLeaf('L');
    this.leafR = buildLeaf('R');
    this.guard = [guardCanvas(0), guardCanvas(1), guardCanvas(2), guardCanvas(3)];
    this.gframe = 0; this.gt = 0;
    this.doorT = 0;            // 0 cerrada, 1 abierta
    this.doorOpening = false;
    this.t = 0;
    this.solids = [
      { x: 300, y: L.wallBase, w: 80, h: 10 },   // jardinera izquierda
      { x: 866, y: L.wallBase, w: 80, h: 10 },   // jardinera derecha
      { x: 433, y: L.wallBase, w: 30, h: 8 },    // planta
      { x: L.guardX, y: L.guardY, w: 26, h: 9 }  // guardia
    ];
  }
  update(dt) {
    this.t += dt;
    this.gt += dt;
    if (this.gt > 0.34) { this.gt = 0; this.gframe = (this.gframe + 1) % 4; }
    if (this.doorOpening && this.doorT < 1) this.doorT = Math.min(1, this.doorT + dt * 1.5);
    if (!this.doorOpening && this.doorT > 0) this.doorT = Math.max(0, this.doorT - dt * 1.2);
  }
  /* --------- zonas caminables --------- */
  valid(x, y) {
    if (x < 16 || x > S.W - 16) return false;
    if (y < L.plazaBack || y > L.walkBot) return false;
    if (y > L.plazaFront && y < L.walkTop) {
      if (x < L.stairX0 + 16 || x > L.stairX1 - 16) return false;   // barandal
    }
    for (const s of this.solids) {
      if (Math.abs(x - s.x) < s.w / 2 + 9 && y > s.y - s.h && y < s.y + s.h) return false;
    }
    return true;
  }
  nearGuard(p) {
    return Math.abs(p.x - L.guardX) < 44 && Math.abs(p.y - L.guardY) < 30;
  }
  nearDoor(p) {
    return p.x > L.doorX0 - 26 && p.x < L.doorX1 + 26 && p.y < L.plazaBack + 16;
  }
  /* --------- dibujo --------- */
  draw(ctx, cam, game, player) {
    const cx = cam.ox, cy = cam.oy;
    const vw = game.renderer.vw, vh = game.renderer.vh;
    ctx.fillStyle = '#20242C';
    ctx.fillRect(0, 0, vw, vh);
    const sx = Math.max(0, Math.min(cx, S.W)), sy = Math.max(0, Math.min(cy, S.H));
    const sw = Math.min(vw, S.W - sx), sh = Math.min(vh, S.H - sy);
    if (sw > 0 && sh > 0) ctx.drawImage(this.bg, sx, sy, sw, sh, sx - cx, sy - cy, sw, sh);

    // puertas
    const half = (L.doorX1 - L.doorX0) / 2;
    const open = 1 - this.doorT * 0.86;
    const lw = Math.max(1, Math.round(half * open));
    ctx.drawImage(this.leafL, L.doorX0 - cx, L.doorY0 - cy, lw, L.doorY1 - L.doorY0);
    ctx.drawImage(this.leafR, L.doorX1 - lw - cx, L.doorY0 - cy, lw, L.doorY1 - L.doorY0);
    if (this.doorT > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.doorT * 0.5;
      const g = ctx.createLinearGradient(0, L.doorY0 - cy, 0, L.doorY1 - cy);
      g.addColorStop(0, 'rgba(255,245,210,0.55)');
      g.addColorStop(1, 'rgba(255,245,210,0)');
      ctx.fillStyle = g;
      ctx.fillRect(L.doorX0 - cx, L.doorY0 - cy, L.doorX1 - L.doorX0, L.doorY1 - L.doorY0);
      ctx.restore();
    }

    // guardia y jugador ordenados por profundidad
    const items = [
      { y: L.guardY, draw: () => {
          game.renderer.shadow(ctx, L.guardX - cx, L.guardY - cy, 12, 0.3);
          ctx.drawImage(this.guard[this.gframe], Math.round(L.guardX - GW / 2 - cx), Math.round(L.guardY - GG - cy));
        } },
      { y: player.y, draw: () => game.drawPlayerSprite(ctx, cx, cy) }
    ].sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // indicadores de interaccion
    if (game.cut.phase === 'none') {
      if (this.nearGuard(player)) game.drawPrompt(ctx, Math.round(L.guardX - cx), Math.round(L.guardY - GG - 10 - cy + Math.sin(this.t * 5) * 2));
      else if (this.nearDoor(player)) game.drawPrompt(ctx, Math.round((L.doorX0 + L.doorX1) / 2 - cx), Math.round(L.doorY0 - 18 - cy + Math.sin(this.t * 5) * 2));
    }
  }
}
