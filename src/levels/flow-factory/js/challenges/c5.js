/* ============================================================================
   DESAFIO 5 · SYSTEM OVERLOAD (The Workflow Core) — jefe final
   Una banda rodea el nucleo y pasa por seis estaciones:
     OUTLOOK recibe -> EXCEL valida -> POWER AUTOMATE clasifica -> LISTS almacena
     -> TEAMS notifica (solo urgentes) -> POWER BI actualiza el centro de mando
   Primero se instalan los dos modulos que faltan. Al accionar la palanca
   maestra pasan 10 paquetes mientras aparecen fallos que bloquean estaciones.
   Un paquete que espera demasiado se pierde. El enemigo es el caos operativo.
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { C5_STATIONS, C5_MODULES, C5_FAULTS, DONE } from '../texts.js';
import { Belt, Item, Slot } from '../entities.js';
import * as P from '../art/props.js';
import { Challenge } from './base.js';

const ORDER = ['outlook', 'excel', 'flow', 'lists', 'teams', 'bi'];
const STOP = { outlook: 120, excel: 320, flow: 780, lists: 1240, teams: 1520, bi: 1830 };
const MACH = { outlook: [120, 408], excel: [116, 300], flow: [480, 108], lists: [844, 300], teams: [640, 496], bi: [330, 496] };
const NEED = { flow: 'CLASIFICAR', bi: 'CENTRO DE MANDO' };
const SPOTS = [[300, 232], [660, 232], [660, 362]];
const SHUFFLE = [2, 0, 1];
const cfg = TUNING.c5;

export class SystemOverload extends Challenge {
  setup() {
    this.total = this.def.evaluations;
    this.belt = new Belt([[0, 430], [180, 430], [180, 130], [780, 130], [780, 430], [330, 430]].map(([x, y]) => this.P(x, y)));
    this.st = {};
    for (const k of ORDER) { this.st[k] = { key: k, ...C5_STATIONS[k], ...this.P(MACH[k][0], MACH[k][1]) }; this.solid(MACH[k][0], MACH[k][1], 56, 22); }
    this.slots = Object.keys(NEED).map(k => new Slot(this.st[k].x, this.st[k].y, { label: NEED[k], name: 'el zócalo ' + NEED[k], color: this.st[k].color, key: k, w: 50, h: 26 }));
    this.modules = SPOTS.map(([x, y], i) => { const p = this.P(x, y); return new Item('crate', p.x, p.y, C5_MODULES[SHUFFLE[i]]); });
    this.core = this.P(480, 318); this.solid(480, 318, 124, 40);
    this.master = { ...this.P(480, 384), on: false };
    this.flowLever = this.P(566, 172);
    this.bins = { review: { ...this.P(62, 214), icon: 'search', color: '#7A8798', label: 'REVISION' } };
    this.solid(62, 214, 40, 16);
    this.consolePos = this.P(560, 528); this.solid(560, 528, 30, 14);
    this.packets = []; this.faults = []; this.pending = []; this.blocked = {};
    this.started = false; this.runT = 0; this.spawnT = 0; this.spawned = 0; this.processed = 0; this.lost = 0; this.sparkT = 0; this.autoN = 0;
  }
  restart() { if (this.started) return; this.game.setCarry(null); this.modules.forEach(m => m.goHome()); }
  canRestart() { return !this.started; }
  installed(k) { return !NEED[k] || !!this.slots.find(s => s.key === k).item; }
  get resolved() { return this.processed + this.lost; }
  tension() { return !this.started || this.done ? 0 : Math.min(1, 0.3 + this.faults.length * 0.3 + this.resolved / this.total * 0.2); }

  launch() {
    this.started = true; this.master.on = true; this.belt.on = true; this.spawnT = 0.4; this.runT = 0;
    this.pending = cfg.faults.map(f => ({ ...f })).sort((a, b) => a.at - b.at);
    this.modules.forEach(m => { m.locked = true; });
    this.game.audio.sfx('machine');
    this.game.ui.banner('PRUEBA FINAL', 'SYSTEM OVERLOAD', this.total + ' PAQUETES', { kind: 'bad' });
  }
  tick(dt) {
    this.belt.update(dt, cfg.speed);
    if (!this.started) return;
    if (this.done) { this.spawnT -= dt; if (this.spawnT <= 0) { this.packets.push({ i: this.autoN++, d: 0, stage: 0, proc: 0, wait: 0, auto: true, kind: this.autoN % 3 ? 'normal' : 'urgent' }); this.spawnT = 2.1; } }
    else {
      this.runT += dt;
      this.spawnT -= dt;
      const last = this.packets[this.packets.length - 1];
      if (this.spawnT <= 0 && this.spawned < this.total && (!last || last.d >= cfg.gap)) {
        this.packets.push({ i: this.spawned, d: 0, stage: 0, proc: 0, wait: 0, kind: this.spawned % 3 === 1 ? 'urgent' : 'normal' });
        this.spawned++; this.spawnT = cfg.spawnInterval;
      }
      this.scheduleFaults();
      this.sparkT -= dt;
      if (this.sparkT <= 0) { this.sparkT = 0.16; for (const f of this.faults) { const s = this.st[f.station]; this.game.level.spawnParticles(s.x + (Math.random() - 0.5) * 40, s.y - 30, 2, Math.random() < 0.5 ? PAL.orange : '#FFFFFF', 70, 0.35); } }
    }
    this.movePackets(dt);
    if (!this.done && this.resolved >= this.total) this.finish();
  }
  scheduleFaults() {
    const left = this.total - this.resolved;
    while (this.pending.length && this.pending[0].at <= this.runT) {
      const f = this.pending[0];
      if (left <= 2) { this.pending.shift(); continue; }
      if (this.blocked[f.station]) break;                    // esa estacion ya tiene un fallo: espera su turno
      this.pending.shift(); this.addFault(f);
    }
  }
  addFault(f) {
    const s = this.st[f.station], fault = { type: f.type, station: f.station, text: C5_FAULTS[f.type].replace('{st}', s.label) };
    if (f.type === 'jam') {
      const p = this.belt.posAt(STOP[f.station]);
      fault.item = new Item('packet', p.x, p.y + 8, { type: 'incomplete', name: 'Registro incompleto', desc: 'Llévalo al contenedor de REVISIÓN.' });
    }
    this.faults.push(fault); this.blocked[f.station] = true;
    this.game.audio.sfx('alarm'); this.game.shake(0.5);
    this.game.say(fault.text + '.', { kind: 'bad', who: 'FALLO', ms: 3600 });
  }
  fix(fault) {
    this.faults.splice(this.faults.indexOf(fault), 1); this.blocked[fault.station] = false;
    const s = this.st[fault.station];
    this.game.audio.sfx('connect'); this.game.float('REPARADO', s.x, s.y - 66, PAL.green);
    this.game.level.spawnParticles(s.x, s.y - 30, 14, PAL.green, 70, 0.5);
  }
  movePackets(dt) {
    let ahead = null;
    for (const p of this.packets.slice()) {
      let max = p.d + cfg.speed * dt, waiting = false;
      const key = ORDER[p.stage];
      if (key) {
        const stop = STOP[key];
        if (p.proc > 0) {
          max = p.d; p.proc -= dt;
          if (p.proc <= 0) { p.stage++; if (key === 'bi') { this.finishPacket(p, true); continue; } }
        } else if (max >= stop) {
          if (key === 'teams' && p.kind !== 'urgent') p.stage++;            // solo las urgentes avisan por Teams
          else if (this.blocked[key]) { max = stop; waiting = true; }
          else { max = stop; p.proc = cfg.processTime; this.setFlash(key, 'work', cfg.processTime); }
        }
      }
      if (ahead && max > ahead.d - cfg.gap) { max = ahead.d - cfg.gap; if (ahead.waiting) waiting = true; }
      p.d = Math.max(p.d, max); p.waiting = waiting;
      if (waiting && !p.auto) { p.wait += dt; if (p.wait >= cfg.maxWait) { this.finishPacket(p, false); continue; } }
      else p.wait = Math.max(0, p.wait - dt * 1.5);
      ahead = p;
    }
  }
  finishPacket(p, ok) {
    this.packets.splice(this.packets.indexOf(p), 1);
    const pos = this.belt.posAt(p.d);
    if (p.auto) { this.setFlash('bi', 'ok', 0.3); return; }
    if (ok) { this.processed++; this.mark('paquete-' + (p.i + 1), true, pos.x, pos.y - 30); this.setFlash('bi', 'ok', 0.5); }
    else {
      this.lost++; this.mark('paquete-' + (p.i + 1), false, pos.x, pos.y - 20);
      this.game.level.spawnParticles(pos.x, pos.y, 14, PAL.red, 80, 0.6); this.game.audio.sfx('lost');
      this.game.say('Un paquete esperó demasiado y se perdió.', { kind: 'bad', who: 'FALLO', ms: 2600 });
    }
  }
  finish() {
    this.faults = []; this.blocked = {}; this.pending = [];
    this.game.say(DONE[5], { ms: 5000 });
    this.complete();
    this.spawnT = 1.2;
  }

  /* ---- interaccion ---- */
  pickables() {
    if (!this.active) return [];
    if (!this.started) return this.modules.filter(m => !m.held && !m.slot);
    return this.faults.filter(f => f.item && !f.item.held).map(f => f.item);
  }
  openSlots() { return this.active && !this.started ? this.slots.filter(s => !s.item) : []; }
  /** los zocalos de esta linea estan codificados: solo aceptan su modulo */
  tryPlace(slot, item) {
    if (item.data.id === slot.key) return true;
    this.game.audio.sfx('bad'); slot.bad = 1.2;
    this.game.say('Ese módulo no encaja: este zócalo pide <b>' + slot.label + '</b>.', { kind: 'bad', ms: 3000 });
    return false;
  }
  onPlace(slot, item) { item.locked = true; this.game.audio.sfx('connect'); this.game.audio.sfx('machine'); this.game.level.spawnParticles(slot.x, slot.y - 24, 16, slot.color, 70, 0.6); }
  usables() {
    if (this.state === 'ready') return [this.consoleThing()];
    if (!this.active) return [];
    if (!this.started) return [{ x: this.master.x, y: this.master.y, r: 52, label: 'Accionar la <b>palanca maestra</b>', use: () => {
      this.game.audio.sfx('lever');
      if (this.slots.some(s => !s.item)) { this.game.say('Al sistema le faltan módulos: instala los dos antes de arrancar.', { kind: 'bad', ms: 3200 }); return; }
      this.launch();
    } }];
    const out = [];
    for (const f of this.faults) {
      const s = this.st[f.station];
      if (f.type === 'cable') out.push({ x: s.x, y: s.y - 10, r: 64, label: 'Reconectar <b>' + s.label + '</b>', use: () => this.fix(f) });
      if (f.type === 'lever') out.push({ x: this.flowLever.x, y: this.flowLever.y, r: 52, label: 'Corregir la condición de <b>POWER AUTOMATE</b>', use: () => { this.game.audio.sfx('lever'); this.fix(f); } });
    }
    for (const k in this.bins) {
      const b = this.bins[k], type = 'jam';
      out.push({ x: b.x, y: b.y - 10, r: 60, label: 'Depositar en <b>' + b.label + '</b>', accept: it => it.kind === 'packet', give: it => {
        const f = this.faults.find(q => q.item === it && q.type === type);
        if (!f) { this.game.audio.sfx('bad'); this.game.say('Ese no es el contenedor de este registro.', { kind: 'bad', ms: 2400 }); return false; }
        this.fix(f); return true;
      } });
    }
    return out;
  }
  alerts() { return this.active ? this.faults.map(f => { const s = f.item && f.item.held ? this.bins.review : f.type === 'lever' ? { x: this.flowLever.x, y: this.flowLever.y + 20 } : this.st[f.station]; return { x: s.x, y: s.y - 30 }; }) : []; }
  faultTexts() { return this.active ? this.faults.map(f => f.text) : []; }

  objective() {
    if (!this.started) return this.slots.some(s => !s.item) ? '<b>Paso 1 de 3.</b> Instala <b>Power Automate</b> y <b>Power BI</b> en los zócalos que parpadean.' : '<b>Paso 2 de 3.</b> Acciona la <b>palanca maestra</b>, bajo el núcleo.';
    return this.faults.length ? '<b>¡Fallo!</b> Ve a la alerta roja y repáralo antes de que los paquetes se pierdan.' : '<b>Paso 3 de 3.</b> El sistema trabaja solo: vigila y repara los fallos que aparezcan.';
  }
  progress() { return this.started ? [this.resolved, this.total] : [this.slots.filter(s => s.item).length, this.slots.length]; }
  guide() {
    if (!this.active || this.game.carry) return null;
    if (!this.started) return this.slots.some(s => !s.item) ? null : { x: this.master.x, y: this.master.y - 30 };
    return null;                                          // durante la prueba mandan las alertas rojas
  }
  hint() {
    if (!this.started) return 'Lee el rótulo de cada zócalo vacío: dice qué paso le falta al sistema. La palanca maestra está bajo el núcleo.';
    if (this.faults.length) return 'La lista roja dice dónde está el fallo. Cables y palancas se arreglan con una pulsación; el registro atascado hay que cargarlo hasta el contenedor de REVISIÓN.';
    return 'Todo fluye. Quédate cerca del centro para llegar rápido al próximo fallo.';
  }

  drawFloor(c) {
    this.belt.draw(c);
    for (const s of this.slots) if (!s.item) s.draw(c, this.t, this.active);
  }
  collect(list) {
    const t = this.t, on = this.state !== 'locked', lvl = this.game.level;
    for (const k of ORDER) {
      const s = this.st[k];
      if (!this.installed(k)) continue;
      const bad = this.blocked[k];
      list.push({ y: s.y, draw: c => {
        P.machine(c, s.x, s.y, { icon: s.icon, color: s.color, label: s.label, on, lamp: bad ? 'bad' : this.lamp(k, this.done ? 'ok' : this.started ? 'idle' : 'off'), t, shake: bad });
      } });
    }
    list.push({ y: this.core.y, draw: c => P.core(c, this.core.x, this.core.y, t, lvl.power[5], this.done ? 1 : this.processed / this.total) });
    const ms = this.master, fl = this.flowLever, leverFault = this.faults.some(f => f.type === 'lever');
    list.push({ y: ms.y, draw: c => P.lever(c, ms.x, ms.y, { on: ms.on, color: PAL.red }) });
    list.push({ y: fl.y, draw: c => P.lever(c, fl.x, fl.y, { on: !leverFault, color: PAL.cyan }) });
    for (const k in this.bins) { const b = this.bins[k]; list.push({ y: b.y, draw: c => P.bin(c, b.x, b.y, b) }); }
    this.drawConsole(list);
    for (const m of this.modules) if (!m.held && !m.slot) list.push({ y: m.y, draw: c => m.draw(c, m.x, m.y, t, false) });
    for (const f of this.faults) if (f.item && !f.item.held) { const it = f.item; list.push({ y: it.y + 3, draw: c => it.draw(c, it.x, it.y, t) }); }
    for (const p of this.packets) {
      const pos = this.belt.posAt(p.d);
      list.push({ y: pos.y + 2, draw: c => P.packet(c, pos.x, pos.y + 7, p.kind, t, p.wait / cfg.maxWait) });
    }
  }
}
