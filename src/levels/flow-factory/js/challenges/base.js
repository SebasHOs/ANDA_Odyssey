/* ============================================================================
   BASE DE LOS DESAFIOS
   Cada desafio vive en una zona, tiene su reloj y sus evaluaciones, y ofrece al
   motor tres listas para la interaccion:
     pickables()  objetos que ahora se pueden recoger
     openSlots()  zocalos disponibles
     usables()    cosas que se accionan o reciben objetos (palancas, estaciones)
   Estados: locked -> ready -> active -> wrap (reloj parado, falta el remate) -> done
   ========================================================================== */

import { SCORING, zoneById } from '../config.js';
import { at, box } from '../level.js';
import * as P from '../art/props.js';
import { PAL } from '../config.js';

export class Challenge {
  constructor(game, id) {
    this.game = game; this.id = id;
    this.def = SCORING.challenges[id - 1];
    this.zone = zoneById(id);
    this.state = 'locked';
    this.t = 0;
    this.flash = {};                       // testigos de estacion: clave -> { kind, t }
    this.consolePos = { x: 0, y: 0 };
  }
  /** coordenadas locales de la sala -> mundo */
  P(x, y) { return at(this.id, x, y); }
  solid(x, y, w, h) { const p = this.P(x, y); return this.game.level.addCollider(box(p.x, p.y, w, h)); }

  get active() { return this.state === 'active'; }
  get done() { return this.state === 'done'; }
  get hits() { return this.game.score.hits(this.id); }

  unlock() { if (this.state === 'locked') this.state = 'ready'; }
  begin() { this.state = 'active'; this.game.score.start(this.id); this.onBegin(); }
  /** detiene el cronometro: el desafio ya esta resuelto aunque falte el remate */
  stopClock() { if (this.state === 'active') { this.state = 'wrap'; this.game.score.finish(this.id); } }
  complete() { this.stopClock(); this.state = 'done'; this.game.challengeFinished(this); }
  /** registra una evaluacion (solo cuenta la primera vez) y da la respuesta visual y sonora */
  mark(key, ok, x, y) {
    const first = this.game.score.record(this.id, key, ok);
    this.game.feedback(ok, x, y, first);
    return first;
  }
  lamp(key, fallback) { const f = this.flash[key]; return f && f.t > 0 ? f.kind : fallback; }
  setFlash(key, kind, t = 0.9) { this.flash[key] = { kind, t }; }

  update(dt) {
    this.t += dt;
    for (const k in this.flash) if (this.flash[k].t > 0) this.flash[k].t -= dt;
    this.tick(dt);
  }

  /* consola de inicio: mientras el desafio espera, abre las instrucciones */
  consoleThing() {
    return {
      x: this.consolePos.x, y: this.consolePos.y, r: 56,
      label: 'Ver la misión y empezar <b>' + this.def.name + '</b>',
      use: () => this.game.openBriefing(this)
    };
  }
  drawConsole(list) {
    const { x, y } = this.consolePos, t = this.t;
    list.push({ y, draw: c => P.consoleDesk(c, x, y, { on: this.state !== 'locked', t, color: this.state === 'ready' ? PAL.orange : PAL.cyan, label: this.state === 'ready' ? 'INICIO' : '' }) });
  }

  /* ---- a implementar por cada desafio ---- */
  setup() {}
  onBegin() {}
  tick(dt) {}
  restart() {}
  canRestart() { return true; }
  drawFloor(c) {}
  collect(list) {}
  pickables() { return []; }
  openSlots() { return []; }
  usables() { return []; }
  objective() { return ''; }
  progress() { return [0, 0]; }
  hint() { return ''; }
  /** punto que senala la flecha guia, o null */
  guide() { return null; }
  alerts() { return []; }
}
