/* ============================================================================
   DESAFIO 2 · BUILD THE FLOW (Automation Workshop)
   Puzle de montaje: cuatro zocalos en linea (disparador + 3 acciones) y seis
   modulos en el almacen, dos de ellos innecesarios. Al accionar la
   palanca, un paquete recorre el flujo; cada etapa se evalua la primera vez
   que el paquete llega a ella.
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { C2_MODULES, C2_SLOTS, C2_FAIL, DONE } from '../texts.js';
import { Belt, Item, Slot } from '../entities.js';
import * as P from '../art/props.js';
import { R, rgba } from '../art/pix.js';
import { Challenge } from './base.js';

const SPOTS = [[110, 394], [210, 394], [310, 394], [410, 394], [510, 394], [610, 394]];
const SHUFFLE = [4, 2, 0, 5, 3, 1];              // que modulo cae en cada hueco del almacen
const XS = [310, 450, 590, 730];

export class BuildTheFlow extends Challenge {
  setup() {
    this.line = new Belt([this.P(196, 190), this.P(842, 190)]);
    this.slots = XS.map((x, i) => { const p = this.P(x, 196); return new Slot(p.x, p.y, { label: C2_SLOTS[i], name: 'el paso ' + (i + 1), color: i ? PAL.cyan : PAL.orange, w: 44 }); });
    this.modules = SPOTS.map(([x, y], i) => { const m = C2_MODULES[SHUFFLE[i]], p = this.P(x, y); return new Item('crate', p.x, p.y, m); });
    this.input = this.P(168, 198); this.output = this.P(870, 198);
    this.solid(168, 198, 56, 24); this.solid(870, 198, 56, 24);
    this.lever = { ...this.P(520, 276), on: false };
    this.consolePos = this.P(700, 380);
    this.solid(700, 380, 30, 14);
    this.n = this.slots.length;
    this.stage = this.slots.map(() => null);        // resultado visible de cada etapa
    this.run = null; this.lastFail = -1; this.loopT = 0;
  }
  restart() { this.game.setCarry(null); this.modules.forEach(m => m.goHome()); this.stage.fill(null); this.run = null; this.lever.on = false; this.line.on = false; this.lastFail = -1; }
  canRestart() { return !this.run; }
  filled() { return this.slots.filter(s => s.item).length; }

  startRun(ambient) {
    this.run = { d: 0, stage: 0, wait: 0, ambient };
    this.line.on = true; this.lever.on = true;
    if (!ambient) { this.stage.fill(null); this.game.audio.sfx('machine'); }
  }
  tick(dt) {
    this.line.update(dt, TUNING.beltSpeed);
    for (const s of this.slots) if (s.bad > 0) s.bad -= dt;
    if (this.done && !this.run) { this.loopT -= dt; if (this.loopT <= 0) { this.startRun(true); this.loopT = 3.4; } }
    const r = this.run; if (!r) return;
    const x0 = this.line.pts[0].x, speed = r.ambient ? 150 : 190;
    if (r.wait > 0) {                                  // el modulo esta procesando el paquete
      r.wait -= dt;
      if (r.wait <= 0) this.evaluate(r);
      return;
    }
    r.d += speed * dt;
    const target = r.stage < this.n ? this.slots[r.stage].x - x0 : this.line.length;
    if (r.d >= target) {
      r.d = target;
      if (r.stage >= this.n) { this.finishRun(r); return; }
      r.wait = r.ambient ? 0.18 : TUNING.c2.stageTime;
      this.setFlash('s' + r.stage, 'work', r.wait);
      if (!r.ambient) this.game.audio.sfx('process');
    }
  }
  evaluate(r) {
    const i = r.stage, slot = this.slots[i];
    if (r.ambient) { r.stage++; return; }
    const ok = slot.item.data.role === i;
    this.mark('etapa-' + (i + 1), ok, slot.x, slot.y - 62);
    this.stage[i] = ok ? 'ok' : 'bad';
    if (ok) { r.stage++; return; }
    // fallo: la linea se detiene y el paso queda senalado
    slot.bad = 4; this.lastFail = i; this.run = null; this.line.on = false; this.lever.on = false;
    this.game.level.spawnParticles(slot.x, slot.y - 30, 16, PAL.red, 80, 0.6);
    this.game.audio.sfx('alarm');
    this.game.say('Línea detenida. ' + C2_FAIL[i] + ' Cambia ese módulo y vuelve a probar.', { kind: 'bad', ms: 6000 });
  }
  finishRun(r) {
    this.run = null;
    this.setFlash('out', 'ok', 1.2);
    if (r.ambient) return;
    this.game.level.spawnParticles(this.output.x, this.output.y - 30, 20, PAL.green, 80, 0.7);
    this.game.say(DONE[2], { ms: 6000 });
    this.modules.forEach(m => { m.locked = true; });
    this.complete();
  }

  /* ---- interaccion ---- */
  pickables() { return this.active && !this.run ? this.modules.filter(m => !m.held && !m.slot) : []; }
  openSlots() { return this.active && !this.run ? this.slots : []; }
  onPlace(slot) {
    const i = this.slots.indexOf(slot);
    this.stage[i] = null; slot.bad = 0;
    const linked = (this.slots[i - 1] && this.slots[i - 1].item) || (this.slots[i + 1] && this.slots[i + 1].item) || i === 0 || i === this.n - 1;
    this.game.audio.sfx(linked ? 'connect' : 'place');
    if (linked) this.game.level.spawnParticles(slot.x, slot.y - 14, 10, PAL.cyan, 60, 0.4);
  }
  onTake(slot) { this.stage[this.slots.indexOf(slot)] = null; }
  usables() {
    if (this.state === 'ready') return [this.consoleThing()];
    if (!this.active || this.run) return [];
    return [{ x: this.lever.x, y: this.lever.y, r: 50, label: 'Accionar la palanca: <b>probar el flujo</b>', use: () => {
      this.game.audio.sfx('lever');
      if (this.filled() < this.n) { this.game.say('Faltan módulos: completa los ' + this.n + ' zócalos antes de probar el flujo.', { kind: 'bad', ms: 3200 }); return; }
      this.startRun(false);
    } }];
  }

  objective() {
    if (this.run) return 'Prueba en curso: el paquete recorre tu flujo paso a paso.';
    if (this.filled() < this.n) return '<b>Paso 1 de 2.</b> Llena los ' + this.n + ' zócalos: correo → leerlo → guardarlo en una lista → avisar al equipo.';
    return '<b>Paso 2 de 2.</b> Acciona la <b>palanca</b> para probar el flujo.';
  }
  progress() { return [this.filled(), this.n]; }
  guide() {
    if (!this.active || this.run) return null;
    if (this.filled() >= this.n) return this.game.carry ? null : { x: this.lever.x, y: this.lever.y - 30 };
    if (this.game.carry || this.filled() > 0) return null;
    const p = this.P(360, 372); return { x: p.x, y: p.y - 40 };      // el almacen
  }
  hint() {
    if (!this.slots[0].item) return 'Todo flujo empieza con un disparador: ¿qué evento debe ponerlo en marcha?';
    if (this.lastFail >= 0 && this.stage[this.lastFail] === 'bad') return C2_FAIL[this.lastFail];
    if (this.filled() < this.n) return 'El orden de la misión: llega el correo, se lee, se guarda en una lista y se avisa al equipo.';
    return 'Con los zócalos llenos, acciona la palanca del centro para probarlo.';
  }

  drawFloor(c) {
    this.line.draw(c);
    // enlaces: se iluminan cuando los dos extremos tienen modulo
    const y = this.slots[0].y - 6;
    for (let i = 0; i < this.n - 1; i++) {
      const a = this.slots[i], b = this.slots[i + 1];
      if (a.item && b.item) { R(c, a.x + 22, y - 2, b.x - a.x - 44, 4, rgba(PAL.cyan, 0.5 + 0.3 * Math.sin(this.t * 6 + i))); }
    }
    for (let i = 0; i < this.n; i++) this.slots[i].draw(c, this.t, this.active && !this.slots[i].item);
  }
  collect(list) {
    const t = this.t, on = this.state !== 'locked';
    const io = [[this.input, 'mail', 'ENTRADA', 'in'], [this.output, 'check', 'SALIDA', 'out']];
    for (const [p, ic, lb, k] of io) list.push({ y: p.y, draw: c => P.machine(c, p.x, p.y, { icon: ic, color: PAL.corp, label: lb, on, lamp: this.lamp(k, this.done ? 'ok' : on ? 'idle' : 'off'), t }) });
    this.drawConsole(list);
    const lv = this.lever;
    list.push({ y: lv.y, draw: c => P.lever(c, lv.x, lv.y, { on: lv.on }) });
    for (const m of this.modules) {
      if (m.held) continue;
      const i = m.slot ? this.slots.indexOf(m.slot) : -1;
      list.push({ y: m.y, draw: c => {
        m.draw(c, m.x, m.y, t, false);
        if (i >= 0) {                                   // testigo de la etapa sobre el modulo montado
          const st = this.lamp('s' + i, this.stage[i]);
          c.fillStyle = st === 'ok' ? PAL.green : st === 'bad' ? (Math.floor(t * 6) % 2 ? PAL.red : '#5A1418') : st === 'work' ? '#FFFFFF' : '#0E6E98';
          c.fillRect(m.x - 3, m.y - 40, 6, 6);
        }
      } });
    }
    if (this.run) { const p = this.line.posAt(this.run.d); list.push({ y: p.y - 2, draw: c => P.packet(c, p.x, p.y - 24, 'mail', t) }); }
  }
}
