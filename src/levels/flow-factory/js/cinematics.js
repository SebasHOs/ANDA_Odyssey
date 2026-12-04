/* ============================================================================
   CINEMATICAS
   Intro: descenso en el ascensor industrial (pantalla propia, sin mapa).
   Final: secuencia dentro del propio escenario: el nucleo arranca, la camara
   recorre las cinco zonas ya automatizadas y ANDA despide al jugador.
   Ninguna otorga puntos ni corre con el cronometro.
   ========================================================================== */

import { CFG, drawText, textW } from './base.js';
import { PAL, ZONES, ROOM, TUNING } from './config.js';
import { FINALE } from './texts.js';
import { R, rgba, tiny } from './art/pix.js';

const INTRO_TIME = TUNING.introTime;

/** dibuja el descenso; t en segundos desde que empezo */
export function drawIntro(c, vw, vh, t, game) {
  R(c, 0, 0, vw, vh, '#12305A');
  const cx = Math.round(vw / 2), cy = Math.round(vh / 2) + 20;
  const k = Math.min(1, t / INTRO_TIME), ease = 1 - Math.pow(1 - k, 2.2);
  const scroll = ease * 1500;                               // lo que ha bajado la cabina
  // pozo: vigas y luces que suben
  R(c, cx - 110, 0, 220, vh, '#1F4476');
  R(c, cx - 110, 0, 6, vh, '#4B6CA0'); R(c, cx + 104, 0, 6, vh, '#4B6CA0');
  for (let y = -((scroll * 1) % 90); y < vh + 90; y += 90) {
    R(c, cx - 104, y, 208, 8, '#2C4E82'); R(c, cx - 104, y, 208, 1, '#7FA2D6');
    const lit = Math.floor((y + scroll) / 90) % 3 === 0;
    R(c, cx - 98, y + 12, 6, 14, lit ? '#FFC53D' : '#35E0F5'); R(c, cx + 92, y + 12, 6, 14, lit ? '#FFC53D' : '#35E0F5');
    if (lit) { c.fillStyle = rgba('#FFC53D', 0.10); c.fillRect(cx - 110, y - 20, 220, 80); }
  }
  for (let y = -((scroll * 1.6) % 46); y < vh + 46; y += 46) { R(c, cx - 150, y, 20, 2, '#2C5A96'); R(c, cx + 130, y, 20, 2, '#2C5A96'); }
  // cabina
  const shake = k < 0.94 ? Math.round(Math.sin(t * 38) * 1) : 0;
  const bx = cx - 62, by = cy - 96 + shake;
  R(c, cx - 2, 0, 4, by, '#6F92C4');
  R(c, bx, by, 124, 150, '#22365A'); R(c, bx + 4, by + 4, 116, 120, '#35568A');
  for (let i = 0; i < 6; i++) R(c, bx + 8 + i * 19, by + 8, 13, 112, i % 2 ? '#3D6096' : '#456AA4');
  R(c, bx, by, 124, 4, '#9BBBE6'); R(c, bx, by + 124, 124, 26, '#33497A');
  for (let i = 0; i < 124; i += 12) R(c, bx + i, by + 144, 6, 5, '#E8B62C');
  const sprite = game.chars.get(0, 'idle', Math.floor(t * 7) % 8);
  c.drawImage(sprite, cx - CFG.SPR_W / 2, by + 124 - CFG.FOOT + 2);
  for (let i = 0; i < 5; i++) R(c, bx + 6 + i * 23, by + 6, 2, 118, 'rgba(200,225,255,.4)');   // reja
  // contador de profundidad y rotulo
  const depth = '-' + String(Math.round(ease * 42)).padStart(2, '0') + ' M';
  R(c, bx + 34, by - 22, 56, 16, '#10223E'); drawText(c, depth, bx + 62 - textW(depth, 1) / 2, by - 18, 1, PAL.orange);
  if (t > 0.5) {
    const a = Math.min(1, (t - 0.5) / 0.6) * (t > INTRO_TIME - 0.6 ? Math.max(0, (INTRO_TIME - t) / 0.6) : 1);
    c.globalAlpha = a;
    const t1 = 'HARMAN PLANTA 3', t2 = 'NIVEL SUBTERRANEO';
    drawText(c, t1, cx - textW(t1, 2) / 2, Math.max(14, by - 78), 2, '#E8F4FF');
    drawText(c, t2, cx - textW(t2, 1) / 2, Math.max(36, by - 56), 1, PAL.cyan);
    c.globalAlpha = 1;
  }
  if (k > 0.86) { c.fillStyle = rgba('#12305A', (k - 0.86) / 0.14); c.fillRect(0, 0, vw, vh); }
}

/** secuencia final; el motor llama a update(dt) y drawOverlay() */
export class Finale {
  constructor(game) { this.game = game; this.t = 0; this.stage = -1; this.flash = 0; this.ring = -1; this.done = false; }
  start() {
    const g = this.game, core = g.challenges[4].core, p = g.player;
    this.t = 0; this.stage = 0;
    g.locked = true; g.releaseCarry(); g.ui.prompt(''); g.ui.faults([]);
    p.x = core.x - 84; p.y = core.y + 92; p.vx = p.vy = 0; p.dir = 3; p.actionLock = false; p.anim.play('idle', true);
    g.ui.showHud(false);
    g.focus = { x: core.x, y: core.y - 30 };
    g.level.alarm = 0; g.audio.sfx('core'); g.audio.setState(5, 0);
    g.anda.mood = 'happy'; g.anda.trail.length = 0;
    g.anda.fixed = { x: core.x + 84, y: core.y + 96 };
    if (Math.hypot(g.anda.x - core.x, g.anda.y - core.y) > 320) { g.anda.x = core.x + 200; g.anda.y = core.y + 110; }
  }
  cut(point) { this.flash = 1; this.game.focus = point; this.game.snapCamera(); }
  update(dt) {
    if (this.stage < 0 || this.done) return;
    const g = this.game, core = g.challenges[4].core;
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 3.2);
    if (this.ring >= 0) this.ring += dt;
    const at = (s, time, fn) => { if (this.stage === s && this.t >= time) { this.stage++; fn(); } };
    at(0, 0.5, () => { g.level.setPower(5, true); });                         // el nucleo empieza a girar
    at(1, 1.8, () => { this.ring = 0; g.shake(1); g.level.spawnParticles(core.x, core.y - 46, 60, PAL.cyan, 220, 1.2); });
    // la energia llega a cada zona: la camara las recorre de abajo arriba
    ZONES.slice(0, 4).forEach((z, i) => at(2 + i, 2.9 + i * 0.95, () => this.cut({ x: ROOM.x0 + 480, y: z.y0 + z.h / 2 - 20 })));
    at(6, 6.8, () => {
      this.cut({ x: core.x, y: core.y - 10 });
      g.player.dir = 0; g.player.startAction('celebrate');
      g.audio.sfx('victory');
    });
    at(7, 8.0, () => {
      g.ui.dialog(FINALE, { last: 'Ver resultados', onDone: () => { this.done = true; g.showResults(); } });
    });
  }
  drawWorld(c) {                                             // onda de energia que sale del nucleo
    if (this.ring < 0 || this.ring > 1.6) return;
    const core = this.game.challenges[4].core, r = this.ring * 520;
    c.strokeStyle = rgba('#CFF5FF', Math.max(0, 0.8 - this.ring * 0.5)); c.lineWidth = 6;
    c.beginPath(); c.ellipse(core.x, core.y - 20, r, r * 0.55, 0, 0, 7); c.stroke();
  }
  drawOverlay(c, vw, vh) {
    if (this.stage < 0) return;
    const bar = Math.round(Math.min(1, this.t / 0.6) * vh * 0.09);            // franjas de cine
    R(c, 0, 0, vw, bar, '#0B2850'); R(c, 0, vh - bar, vw, bar, '#0B2850');
    if (this.stage >= 3 && this.stage <= 6) {
      const z = ZONES[Math.min(3, this.stage - 3)], txt = z.name + '  ONLINE';
      tiny(c, txt, 12, vh - bar - 16, PAL.green, 2);
    }
    if (this.flash > 0) { c.fillStyle = rgba('#DFF8FF', this.flash * 0.85); c.fillRect(0, 0, vw, vh); }
  }
}
