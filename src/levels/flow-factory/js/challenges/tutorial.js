/* ============================================================================
   TUTORIAL: practica guiada de tres pasos en la zona de llegada: recoger,
   colocar (= conectar) y ejecutar una prueba. Despues ANDA resume la
   puntuacion. No tiene cronometro ni puntos y se puede saltar.
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { INTRO, TUTORIAL } from '../texts.js';
import { at, box } from '../level.js';
import { Belt, Item, Slot } from '../entities.js';
import * as P from '../art/props.js';

const L = (x, y) => at(1, x, y);

export class Tutorial {
  constructor(game) {
    this.game = game; this.state = 'idle'; this.t = 0;
    this.crate = new Item('crate', L(330, 408).x, L(330, 408).y, { icon: 'star', color: PAL.cyan, name: 'Caja de práctica', desc: 'Sirve para practicar: recógela y colócala en el zócalo.' });
    this.slot = new Slot(L(400, 388).x, L(400, 388).y, { label: 'PRACTICA', name: 'el zócalo de práctica' });
    this.lever = { ...L(462, 410), on: false };
    this.machine = L(552, 402);
    this.belt = new Belt([L(424, 388), L(520, 388)]);
    this.packet = null;
    this.andaPos = L(236, 372);
    game.level.addCollider(box(this.machine.x, this.machine.y, 56, 22));
  }
  get running() { return this.state !== 'idle' && this.state !== 'done'; }

  start() {
    this.state = 'intro';
    this.game.ui.dialog(INTRO, { skip: 'Saltar tutorial', onSkip: () => this.skip(), onDone: () => { this.state = 'pick'; } });
  }
  skip() {
    this.state = 'done';
    this.game.say(TUTORIAL.skipped, { ms: 6500 });
    this.game.tutorialFinished();
  }
  step(next) { this.state = next; this.game.audio.sfx('ok'); }

  update(dt) {
    this.t += dt;
    const g = this.game;
    this.belt.update(dt, TUNING.beltSpeed);
    if (this.state === 'pick' && g.carry === this.crate) this.step('place');
    else if (this.state === 'watch') {
      const p = this.packet; p.d += 60 * dt;
      if (p.d >= this.belt.length) {
        this.packet = null; this.belt.on = false;
        g.feedback(true, this.machine.x, this.machine.y - 50, false);
        this.state = 'after';
        g.ui.dialog(TUTORIAL.after, { last: 'Entendido', onDone: () => { this.state = 'done'; g.tutorialFinished(); } });
      }
    }
  }
  /* ---- interaccion ---- */
  pickables() { return (this.state === 'pick' || this.state === 'place') && !this.crate.slot ? [this.crate] : []; }
  openSlots() { return this.state === 'place' ? [this.slot] : []; }
  usables() {
    if (this.state !== 'run') return [];
    return [{ x: this.lever.x, y: this.lever.y, r: 50, label: 'Accionar la palanca de prueba', use: () => {
      this.lever.on = true; this.belt.on = true; this.packet = { d: 0 }; this.state = 'watch';
      this.game.audio.sfx('lever'); this.game.audio.sfx('machine');
    } }];
  }
  onPlace() { this.game.audio.sfx('connect'); this.game.level.spawnParticles(this.slot.x, this.slot.y - 14, 12, PAL.cyan, 60, 0.5); this.state = 'run'; }
  objective() { const t = TUTORIAL[this.state]; return typeof t === 'string' ? t : t ? TUTORIAL.intro : ''; }
  progress() { const i = ['pick', 'place', 'run', 'watch'].indexOf(this.state); return i < 0 ? [0, 0] : [i, 3]; }
  hint() { return this.objective(); }
  guide() {
    if (this.state === 'pick') return { x: this.crate.x, y: this.crate.y - 30 };
    if (this.state === 'place') return { x: this.slot.x, y: this.slot.y - 8 };
    if (this.state === 'run') return { x: this.lever.x, y: this.lever.y - 30 };
    return null;
  }

  drawFloor(c) {
    const t = this.t;
    this.belt.draw(c);
    this.slot.draw(c, t, this.state === 'place');
  }
  collect(list) {
    const t = this.t, on = this.state === 'done' || this.state === 'after' || this.state === 'watch';
    const m = this.machine, lv = this.lever, cr = this.crate;
    list.push({ y: m.y, draw: c => P.machine(c, m.x, m.y, { icon: 'star', color: PAL.cyan, label: 'PRACTICA', on, lamp: on ? 'ok' : 'off', t }) });
    list.push({ y: lv.y, draw: c => P.lever(c, lv.x, lv.y, { on: lv.on }) });
    if (!cr.held) list.push({ y: cr.y, draw: c => cr.draw(c, cr.x, cr.y, t, this.state === 'pick') });
    if (this.packet) { const p = this.belt.posAt(this.packet.d); list.push({ y: p.y + 1, draw: c => P.packet(c, p.x, p.y + 6, 'demo', t) }); }
  }
}
