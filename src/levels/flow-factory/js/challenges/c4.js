/* ============================================================================
   DESAFIO 4 · COPILOT PROTOCOL (Copilot Laboratory)
   La terminal tiene cuatro zocalos: objetivo, contexto, reglas y formato.
   Por el laboratorio hay chips precisos, ambiguos y uno innecesario. Al ejecutar,
   cuatro casos de prueba (uno por componente) muestran que produce el asistente
   con la instruccion montada.

   El "asistente" es una simulacion determinista escrita aqui mismo: no hay
   ninguna IA ni conexion externa. Cada caso depende del chip de su zocalo.
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { C4_CATS, C4_CHIPS, C4_CASES, C4_OFF, DONE } from '../texts.js';
import { Item, Slot } from '../entities.js';
import * as P from '../art/props.js';
import { Challenge } from './base.js';

const SPOTS = [[560, 150], [680, 176], [800, 150], [600, 292], [500, 372], [330, 334], [204, 304], [740, 270], [400, 276]];
const SHUFFLE = [5, 2, 8, 0, 7, 3, 6, 1, 4];
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class CopilotProtocol extends Challenge {
  setup() {
    this.terminal = this.P(280, 64); this.solid(280, 64, 164, 34);
    this.slots = C4_CATS.map((cat, i) => { const p = this.P(160 + i * 80, 166); return new Slot(p.x, p.y, { label: cat.label, name: 'el zócalo ' + cat.label, color: cat.color, key: cat.id, w: 46 }); });
    this.chips = SPOTS.map(([x, y], i) => {
      const d = C4_CHIPS[SHUFFLE[i]], cat = C4_CATS.find(c => c.id === d.cat), p = this.P(x, y);
      return new Item('chip', p.x, p.y, { ...d, code: cat ? cat.code : 'EXT', color: cat ? cat.color : '#6A7686', name: 'Chip de ' + (cat ? cat.label : 'EXTRA'), desc: '«' + d.text + '»' });
    });
    this.runConsole = this.P(280, 244); this.solid(280, 244, 30, 14);
    this.consolePos = this.P(700, 400); this.solid(700, 400, 30, 14);
    this.n = this.slots.length;
    this.run = null; this.status = 'off'; this.results = this.slots.map(() => null); this.printT = 0;
  }
  onBegin() { this.status = 'idle'; }
  restart() { this.game.setCarry(null); this.chips.forEach(c => c.goHome()); this.run = null; this.status = 'idle'; this.game.ui.monitor(''); }
  canRestart() { return !this.run; }
  filled() { return this.slots.filter(s => s.item).length; }

  /** simulacion determinista del asistente para el caso k */
  simulate(k) {
    const chip = this.slots[k].item.data, cs = C4_CASES[k];
    if (chip.cat === cs.cat && chip.good) return { ok: true, text: cs.good };
    return { ok: false, text: chip.cat === cs.cat ? cs.bad : C4_OFF };
  }
  tick(dt) {
    for (const s of this.slots) if (s.bad > 0) s.bad -= dt;
    if (this.done) { this.printT -= dt; if (this.printT <= 0) { this.printT = 3; this.setFlash('print', 'work', 1); } this.status = this.lamp('print', 'ok') === 'work' ? 'work' : 'ok'; }
    const r = this.run; if (!r) return;
    r.t += dt;
    const T = TUNING.c4.caseTime;
    if (!r.revealed && r.t > T * 0.4) {                    // el asistente "responde"
      r.revealed = true; r.out = this.simulate(r.k);
      this.mark('caso-' + (r.k + 1), r.out.ok, this.terminal.x, this.terminal.y - 120);
      this.results[r.k] = r.out.ok; this.status = r.out.ok ? 'ok' : 'bad';
      if (!r.out.ok) this.slots[r.k].bad = 6;
    }
    if (r.t >= T) { r.k++; r.t = 0; r.revealed = false; r.out = null; this.status = 'work'; if (r.k < this.n) this.game.audio.sfx('process'); }
    if (r.k >= this.n) { this.endRun(); return; }
    this.showMonitor(r);
  }
  showMonitor(r) {
    const cs = C4_CASES[r.k];
    const dots = this.results.map((v, i) => '<i class="' + (i === r.k && !r.revealed ? 'ff-cur' : v === true ? 'ff-ok' : v === false ? 'ff-ko' : '') + '"></i>').join('');
    this.game.ui.monitor('<h4><span>PRUEBA ' + (r.k + 1) + '/' + this.n + ' · ' + esc(cs.title.toUpperCase()) + '</span><span class="ff-dots">' + dots + '</span></h4>' +
      '<div class="ff-in">NOTA DE ENTRADA: ' + esc(cs.input) + '</div>' +
      (r.out ? '<div class="ff-out' + (r.out.ok ? '' : ' ff-fail') + '"><b>' + (r.out.ok ? 'RESULTADO CORRECTO' : 'RESULTADO DEFICIENTE') + '</b>' + esc(r.out.text) + '</div>'
        : '<div class="ff-out"><b>PROCESANDO…</b></div>'));
  }
  endRun() {
    this.run = null; this.game.ui.monitor('');
    const bad = this.results.filter(v => !v).length;
    if (bad) {
      this.status = 'idle'; this.game.audio.sfx('alarm');
      this.game.say(bad + ' de ' + this.n + ' casos salieron mal. Los <b>zócalos en rojo</b> tienen un chip ambiguo o que no corresponde: cámbialo y ejecuta de nuevo.', { kind: 'bad', ms: 7000 });
      return;
    }
    this.stopClock(); this.status = 'ok';
    this.game.audio.sfx('power');
    this.game.say('Todos los casos salen bien. Falta lo más importante: que una persona lo revise. <b>Aprueba el reporte</b> en la terminal grande.', { ms: 7000 });
  }

  /* ---- interaccion ---- */
  pickables() { return this.active && !this.run ? this.chips.filter(c => !c.held && !c.slot) : []; }
  openSlots() { return this.active && !this.run ? this.slots : []; }
  onPlace(slot) { slot.bad = 0; this.game.audio.sfx('connect'); }
  usables() {
    if (this.state === 'ready') return [this.consoleThing()];
    if (this.state === 'wrap') return [{ x: this.terminal.x, y: this.terminal.y + 20, r: 70, label: 'Revisar y <b>aprobar el reporte</b>', use: () => {
      this.game.audio.sfx('ok'); this.chips.forEach(c => { c.locked = true; });
      this.game.say(DONE[4], { ms: 6000 }); this.complete();
    } }];
    if (!this.active || this.run) return [];
    return [{ x: this.runConsole.x, y: this.runConsole.y, r: 52, label: 'Consola: <b>ejecutar los casos de prueba</b>', use: () => {
      this.game.audio.sfx('lever');
      if (this.filled() < this.n) { this.game.say('La instrucción está incompleta: instala un chip en cada uno de los ' + this.n + ' zócalos.', { kind: 'bad', ms: 3400 }); return; }
      this.results.fill(null); this.run = { k: 0, t: 0, revealed: false, out: null }; this.status = 'work'; this.game.audio.sfx('machine');
    } }];
  }

  objective() {
    if (this.state === 'wrap') return '<b>Último paso.</b> Revísalo como persona: aprueba el reporte en la <b>terminal grande</b>.';
    if (this.run) return 'Casos de prueba en curso: lee qué produce el asistente con tu instrucción.';
    if (this.filled() < this.n) return '<b>Paso 1 de 2.</b> Coloca el chip <b>preciso</b> de cada tipo en su zócalo: objetivo, contexto, reglas y formato.';
    return '<b>Paso 2 de 2.</b> Ejecuta los casos de prueba en la <b>consola</b>.';
  }
  progress() { const n = this.n; return this.run ? [this.run.k, n] : this.state === 'wrap' || this.done ? [n, n] : [this.filled(), n]; }
  guide() {
    if (this.state === 'wrap') return { x: this.terminal.x, y: this.terminal.y - 4 };
    if (!this.active || this.run || this.game.carry) return null;
    return this.filled() >= this.n ? { x: this.runConsole.x, y: this.runConsole.y - 44 } : null;
  }
  hint() {
    if (this.state === 'wrap') return 'Acércate a la terminal grande y aprueba el reporte.';
    if (this.filled() < this.n) return 'Cada zócalo pide un tipo de chip: fíjate en el color y en las siglas. Hay chips repartidos por el laboratorio.';
    return 'Entre dos chips del mismo tipo, elige el que no deja nada a la imaginación. Un chip gris de «extra» no sirve en ningún zócalo.';
  }

  drawFloor(c) { for (const s of this.slots) s.draw(c, this.t, this.active && !s.item); }
  collect(list) {
    const t = this.t, on = this.state !== 'locked', tm = this.terminal;
    list.push({ y: tm.y, draw: c => P.aiTerminal(c, tm.x, tm.y, t, on ? this.status : 'off') });
    const rc = this.runConsole;
    list.push({ y: rc.y, draw: c => P.consoleDesk(c, rc.x, rc.y, { on, t, color: PAL.violet, label: this.active && !this.run ? 'EJECUTAR' : '' }) });
    this.drawConsole(list);
    for (const ch of this.chips) if (!ch.held) list.push({ y: ch.y, draw: c => ch.draw(c, ch.x, ch.y + (ch.slot ? -4 : 0), t, false) });
  }
}
