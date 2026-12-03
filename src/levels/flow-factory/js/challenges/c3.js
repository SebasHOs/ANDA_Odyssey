/* ============================================================================
   DESAFIO 3 · SMART SORTING (Data Processing Center)
   Dos compuertas en serie. En cada una se instala un modulo de condicion y una
   palanca decide por que salida va el "SI". Despues pasan 6 solicitudes por
   las bandas: cada una se evalua al llegar a su destino. Si alguna llega mal,
   la linea se purga y se detiene para que el jugador repare la configuracion.

       entrada --> [A] --(este)--> [B] --(este)--> LISTS
                    |                |
                 (norte)          (norte)
                 REVISION       LISTS + TEAMS
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { C3_CONDS, C3_DEST, C3_KINDS, DONE } from '../texts.js';
import { Belt, Item, Slot } from '../entities.js';
import * as P from '../art/props.js';
import { Challenge } from './base.js';

const KINDS = ['normal', 'urgent', 'incomplete', 'urgent', 'normal', 'incomplete'];     // tantas como evaluaciones (config.js)
const MONDAY = [1, 0, 0, 1, 0, 1];
const EXPECT = { normal: 'lists', urgent: 'alert', incomplete: 'review' };
const CHIP_ORDER = [2, 1, 0];
const TOTAL = KINDS.length;

export class SmartSorting extends Challenge {
  setup() {
    if (TOTAL !== this.def.evaluations) throw new Error('Smart Sorting: KINDS debe tener ' + this.def.evaluations + ' solicitudes');
    const B = pts => new Belt(pts.map(([x, y]) => this.P(x, y)));
    this.belts = {
      in: B([[0, 210], [300, 210]]), ab: B([[300, 210], [560, 210]]),
      aN: B([[300, 210], [300, 100], [180, 100]]), bE: B([[560, 210], [810, 210]]), bN: B([[560, 210], [560, 100], [440, 100]])
    };
    const gate = (x, exits, s) => ({ ...this.P(x, 210), slot: new Slot(this.P(x, 266).x, this.P(x, 266).y, { label: 'CONDICION', name: 'la compuerta', w: 44 }), lever: this.P(x + 54, 272), s, def: s, exits });
    this.gates = [gate(300, ['ab', 'aN'], 1), gate(560, ['bE', 'bN'], 1)];
    this.stations = {
      review: { ...this.P(150, 114), icon: 'search', color: '#7A8798' },
      alert: { ...this.P(410, 114), icon: 'chat', color: '#6B6FD8' },
      lists: { ...this.P(842, 224), icon: 'list', color: '#D8577F' }
    };
    this.solid(150, 114, 56, 24); this.solid(410, 114, 56, 24); this.solid(842, 224, 56, 24);
    this.dest = { aN: 'review', bN: 'alert', bE: 'lists' };
    this.chips = [[650, 384], [730, 384], [810, 384]].map(([x, y], i) => {
      const d = C3_CONDS[CHIP_ORDER[i]], p = this.P(x, y);
      return new Item('crate', p.x, p.y, d);
    });
    this.runConsole = this.P(430, 350); this.solid(430, 350, 30, 14);
    this.consolePos = this.P(120, 400); this.solid(120, 400, 30, 14);
    this.packets = []; this.queue = []; this.resolved = new Set(); this.running = false; this.spawnT = 0; this.autoN = 0;
  }
  onBegin() { this.queue = KINDS.map((k, i) => i); }
  restart() {
    this.game.setCarry(null);
    this.chips.forEach(c => c.goHome()); this.gates.forEach(g => { g.s = g.def; });
    this.stopLine(); this.queue = KINDS.map((k, i) => i).filter(i => !this.resolved.has(i));
  }
  canRestart() { return !this.running; }
  setBelts(on) { for (const k in this.belts) this.belts[k].on = on; }
  stopLine() { this.running = false; this.packets = []; this.setBelts(false); }
  attrs(i) { const k = KINDS[i % TOTAL]; return { kind: k, complete: k !== 'incomplete', urgent: k === 'urgent', monday: !!MONDAY[i % TOTAL] }; }

  tick(dt) {
    for (const k in this.belts) this.belts[k].update(dt, TUNING.c3.speed);
    for (const g of this.gates) if (g.slot.bad > 0) g.slot.bad -= dt;
    if (!this.running) return;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      if (this.done) { this.packets.push({ i: this.autoN++, belt: 'in', d: 0, auto: true }); this.spawnT = 1.9; }
      else if (this.queue.length) { this.packets.push({ i: this.queue.shift(), belt: 'in', d: 0 }); this.spawnT = TUNING.c3.spawnInterval; }
    }
    for (const p of this.packets.slice()) {
      if (!this.packets.includes(p)) continue;              // la linea se purgo durante este mismo fotograma
      p.d += TUNING.c3.speed * dt;
      const belt = this.belts[p.belt];
      if (p.d < belt.length) continue;
      const gi = p.belt === 'in' ? 0 : p.belt === 'ab' ? 1 : -1;
      if (gi >= 0) {                                        // llega a una compuerta: la condicion decide la salida
        const g = this.gates[gi], cond = g.slot.item.data.id, yes = this.attrs(p.i)[cond];
        p.belt = g.exits[yes ? g.s : 1 - g.s]; p.d = 0;
        this.setFlash('g' + gi, 'work', 0.25);
      } else this.arrive(p);
      if (!this.running) return;
    }
  }
  arrive(p) {
    const dest = this.dest[p.belt], st = this.stations[dest], a = this.attrs(p.i);
    this.packets.splice(this.packets.indexOf(p), 1);
    if (p.auto) { this.setFlash(dest, 'work', 0.3); return; }
    const ok = EXPECT[a.kind] === dest;
    this.mark('paquete-' + (p.i + 1), ok, st.x, st.y - 62);
    this.setFlash(dest, ok ? 'ok' : 'bad', ok ? 0.7 : 3);
    if (ok) {
      this.resolved.add(p.i);
      if (this.resolved.size >= TOTAL) { this.stopLine(); this.finish(); }
      return;
    }
    // error: se purga la linea y se devuelve todo lo pendiente a la cola
    this.game.level.spawnParticles(st.x, st.y - 30, 18, PAL.red, 90, 0.7);
    this.game.audio.sfx('alarm'); this.game.shake(0.5);
    this.stopLine();
    this.queue = KINDS.map((k, i) => i).filter(i => !this.resolved.has(i));
    this.gates.forEach(g => { g.slot.bad = 3; });
    this.game.say('Línea detenida: una solicitud <b>' + C3_KINDS[a.kind] + '</b> llegó a ' + C3_DEST[dest] + '. Revisa los módulos y hacia dónde apunta el SÍ, y vuelve a lanzar la prueba.', { kind: 'bad', ms: 7000 });
  }
  finish() {
    this.game.say(DONE[3], { ms: 6000 });
    this.chips.forEach(c => { c.locked = true; });
    this.complete();
    this.running = true; this.setBelts(true); this.spawnT = 1;       // la zona sigue clasificando sola
  }

  /* ---- interaccion ---- */
  pickables() { return this.active ? this.chips.filter(c => !c.held && !c.slot) : []; }
  openSlots() { return this.active ? this.gates.map(g => g.slot) : []; }
  onPlace(slot) { slot.bad = 0; this.game.audio.sfx('connect'); this.game.level.spawnParticles(slot.x, slot.y - 14, 10, PAL.cyan, 60, 0.4); }
  usables() {
    if (this.state === 'ready') return [this.consoleThing()];
    if (!this.active) return [];
    const out = this.gates.map((g, i) => ({
      x: g.lever.x, y: g.lever.y, r: 46, label: 'Palanca: enviar el <b>SÍ</b> hacia el ' + (g.s === 0 ? 'norte' : 'este'),
      use: () => { g.s = 1 - g.s; this.game.audio.sfx('lever'); this.setFlash('g' + i, 'work', 0.3); }
    }));
    if (!this.running) out.push({ x: this.runConsole.x, y: this.runConsole.y, r: 54, label: 'Consola: <b>lanzar la prueba</b> (' + (TOTAL - this.resolved.size) + ' solicitudes)', use: () => {
      this.game.audio.sfx('lever');
      if (this.gates.some(g => !g.slot.item)) { this.game.say('Instala un módulo de condición en cada compuerta antes de lanzar la prueba.', { kind: 'bad', ms: 3400 }); return; }
      this.running = true; this.setBelts(true); this.spawnT = 0.3; this.game.audio.sfx('machine');
    } });
    return out;
  }

  objective() {
    const rules = ' <small>Incompleta → Revisión · Urgente → Lists + Teams · Normal → Lists</small>';
    if (this.running) return 'Prueba en curso: mira adónde llega cada solicitud.' + rules;
    if (this.gates.some(g => !g.slot.item)) return '<b>Paso 1 de 3.</b> Coloca un módulo de condición en cada compuerta.' + rules;
    return '<b>Pasos 2 y 3.</b> Revisa con las palancas por dónde sale el SÍ y lanza la prueba en la consola.' + rules;
  }
  guide() {
    if (!this.active || this.running || this.game.carry) return null;
    if (this.gates.some(g => !g.slot.item)) { if (this.gates.some(g => g.slot.item)) return null; const p = this.P(730, 372); return { x: p.x, y: p.y - 40 }; }
    return { x: this.runConsole.x, y: this.runConsole.y - 44 };
  }
  progress() { return [this.resolved.size, TOTAL]; }
  hint() {
    if (!this.gates[0].slot.item) return 'La primera compuerta debe apartar lo que no se puede procesar: ¿qué pregunta lo detecta?';
    if (!this.gates[1].slot.item) return 'La segunda compuerta solo ve solicitudes completas: ¿qué las separa en dos destinos?';
    return 'Fíjate en los rótulos SÍ y NO de cada compuerta: la palanca los intercambia. Sigue con la vista a dónde iría cada tipo.';
  }

  drawFloor(c) {
    for (const k in this.belts) this.belts[k].draw(c);
    for (const g of this.gates) g.slot.draw(c, this.t, this.active && !g.slot.item);
  }
  collect(list) {
    const t = this.t, on = this.state !== 'locked';
    for (const k in this.stations) { const s = this.stations[k]; list.push({ y: s.y, draw: c => P.machine(c, s.x, s.y, { icon: s.icon, color: s.color, label: C3_DEST[k], on, lamp: this.lamp(k, this.done ? 'ok' : on ? 'idle' : 'off'), t }) }); }
    this.gates.forEach((g, i) => {
      const it = g.slot.item;
      list.push({ y: g.y + 16, draw: c => {
        P.gate(c, g.x, g.y, { on: on && !!it, icon: it ? it.data.icon : null, arm: g.s, t, label: it ? it.data.code : 'COMPUERTA ' + 'AB'[i] });
        P.tag(c, g.s === 0 ? 'SI' : 'NO', g.x + 46, g.y - 26, g.s === 0 ? PAL.green : '#FFB0B0');      // salida este
        P.tag(c, g.s === 1 ? 'SI' : 'NO', g.x + 22, g.y - 74, g.s === 1 ? PAL.green : '#FFB0B0');      // salida norte
      } });
      list.push({ y: g.lever.y, draw: c => P.lever(c, g.lever.x, g.lever.y, { on: g.s === 0, color: PAL.cyan }) });
    });
    const rc = this.runConsole;
    list.push({ y: rc.y, draw: c => P.consoleDesk(c, rc.x, rc.y, { on, t, color: this.running ? PAL.green : PAL.cyan, label: this.active && !this.running ? 'PRUEBA' : '' }) });
    this.drawConsole(list);
    for (const ch of this.chips) if (!ch.held) list.push({ y: ch.y, draw: c => ch.draw(c, ch.x, ch.y, t, false) });
    for (const p of this.packets) {
      const pos = this.belts[p.belt].posAt(p.d), kind = this.attrs(p.i).kind;
      list.push({ y: pos.y + 2, draw: c => P.packet(c, pos.x, pos.y + 7, kind, t) });
    }
  }
}
