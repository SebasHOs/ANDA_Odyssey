/* ============================================================================
   DESAFIO 1 · MANUAL OVERLOAD (Data Reception)
   El jugador hace a mano lo que despues hara la maquina: recoger cada paquete
   que trae la banda y llevarlo a la estacion de su tipo (5 entregas). La
   llegada se acelera para que se note el limite del trabajo manual. Al
   terminar se instala el modulo que automatiza el reparto.
   ========================================================================== */

import { PAL, TUNING } from '../config.js';
import { C1_TYPES, DONE } from '../texts.js';
import { Belt, Item, Slot } from '../entities.js';
import * as P from '../art/props.js';
import { Challenge } from './base.js';

const ORDER = ['ticket', 'mail', 'task', 'report', 'mail', 'ticket', 'report', 'task', 'mail', 'report'];
const SPEED = 112, GAP = 30;

export class ManualOverload extends Challenge {
  setup() {
    this.goal = this.def.evaluations;
    this.intake = new Belt([this.P(0, 90), this.P(500, 90)]);
    this.stations = C1_TYPES.map((d, i) => {
      const p = this.P(300 + i * 120, 200);
      this.solid(300 + i * 120, 200, 56, 24);
      return { ...d, ...p, route: new Belt([this.P(500, 90), this.P(500, 140), this.P(300 + i * 120, 140), this.P(300 + i * 120, 172)]) };
    });
    this.consolePos = this.P(480, 300);
    this.solid(480, 300, 30, 14);
    this.packets = [];           // sobre la banda: { type, d, rest, route }
    this.loose = [];             // paquetes sueltos (en el suelo o en manos del jugador)
    this.delivered = 0; this.spawned = 0; this.spawnT = 0; this.jam = false; this.auto = false;
    this.module = new Item('crate', 0, 0, { icon: 'flow', color: PAL.green, name: 'Módulo AUTO-TRANSPORTE', desc: 'Lee cada paquete y lo envía solo a su estación.' });
    this.module.hidden = true;
    this.hub = new Slot(this.P(548, 104).x, this.P(548, 104).y, { label: 'DISTRIBUIDOR', name: 'el distribuidor' });
  }
  typeOf(t) { return C1_TYPES.find(d => d.type === t); }
  spawn(d = 0) {
    this.packets.push({ type: ORDER[this.spawned % ORDER.length], d, rest: false });
    this.spawned++;
  }
  seed() {                       // estado inicial: dos esperando y uno de camino
    const left = this.goal - this.delivered;
    const L = this.intake.length;
    for (let i = 0; i < Math.min(TUNING.c1.startOnTray, left); i++) this.spawn(L - i * GAP);
    if (left > TUNING.c1.startOnTray) this.spawn(L * 0.5);
    this.spawnT = this.interval();
  }
  interval() {
    const k = Math.min(1, this.spawned / (this.goal - 1));
    return TUNING.c1.firstInterval + (TUNING.c1.lastInterval - TUNING.c1.firstInterval) * k;
  }
  onBegin() { this.intake.on = true; this.seed(); }
  restart() {
    this.game.setCarry(null);
    this.packets = []; this.loose = []; this.spawned = this.delivered; this.jam = false;
    this.seed();
  }

  tick(dt) {
    const L = this.intake.length;
    this.intake.update(dt, SPEED);
    for (const s of this.stations) s.route.update(dt, TUNING.beltSpeed);
    if (this.active) {
      const resting = this.packets.filter(p => p.rest).length;
      const jam = resting >= TUNING.c1.trayCapacity;
      if (jam && !this.jam) { this.game.audio.sfx('alarm'); this.game.say('¡La banda se ha atascado! Despeja paquetes para que siga llegando trabajo.', { kind: 'bad' }); }
      this.jam = jam; this.intake.on = !jam;
      if (!jam && this.spawned < this.goal) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawn(0); this.spawnT = this.interval(); } }
    } else if (this.auto) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawn(0); this.spawnT = 1.25; }
    }
    // avance con cola: nadie adelanta al de delante
    this.packets.sort((a, b) => (b.route ? 1e6 + b.d : b.d) - (a.route ? 1e6 + a.d : a.d));
    let limit = L;
    for (const p of this.packets) {
      if (p.route) {
        p.d += TUNING.beltSpeed * 1.5 * dt;
        if (p.d >= p.route.route.length) { p.gone = true; this.setFlash(p.type, 'work', 0.35); }
        continue;
      }
      const before = p.d;
      p.d = Math.min(limit, p.d + (this.intake.on ? SPEED * dt : 0));
      p.rest = !this.auto && p.d >= limit - 0.5 && p.d === before;
      if (this.auto && p.d >= L) { p.route = this.stations.find(s => s.type === p.type); p.d = 0; } else limit = p.d - GAP;
    }
    if (this.auto) this.packets = this.packets.filter(p => !p.gone);
  }

  /* ---- interaccion ---- */
  pickables() {
    if (this.state === 'wrap') return this.module.hidden || this.module.slot ? [] : [this.module];
    if (!this.active) return [];
    // los paquetes en reposo se ofrecen como objetos (se crean al recogerlos)
    const out = this.loose.filter(i => !i.held);
    for (const p of this.packets) if (p.rest) {
      const pos = this.intake.posAt(p.d);
      out.push({ proxy: p, x: pos.x, y: pos.y + 8, name: this.typeOf(p.type).name, data: { name: 'Paquete: ' + this.typeOf(p.type).name } });
    }
    return out;
  }
  /** convierte un paquete de la banda en un objeto que se puede cargar */
  take(proxy) {
    const p = proxy.proxy, pos = this.intake.posAt(p.d);
    this.packets.splice(this.packets.indexOf(p), 1);
    const it = new Item('packet', pos.x, pos.y, { type: p.type, name: 'Paquete: ' + this.typeOf(p.type).name });
    this.loose.push(it);
    return it;
  }
  openSlots() { return this.state === 'wrap' && !this.hub.item ? [this.hub] : []; }
  onPlace(slot, item) {
    this.game.audio.sfx('connect'); this.game.audio.sfx('machine');
    this.game.level.spawnParticles(slot.x, slot.y - 16, 18, PAL.green, 70, 0.6);
    item.locked = true; this.auto = true; this.intake.on = true; this.spawnT = 0.2;
    for (const s of this.stations) s.route.on = true;
    this.game.say(DONE[1], { ms: 6000 });
    this.complete();
  }
  usables() {
    if (this.state === 'ready') return [this.consoleThing()];
    if (!this.active) return [];
    return this.stations.map(s => ({
      x: s.x, y: s.y - 12, r: 58, label: 'Entregar en <b>' + s.station + '</b>', accept: it => it.kind === 'packet',
      give: it => this.deliver(s, it)
    }));
  }
  deliver(s, item) {
    const key = 'entrega-' + (this.delivered + 1), ok = item.data.type === s.type;
    this.mark(key, ok, s.x, s.y - 58);
    this.setFlash(s.type, ok ? 'ok' : 'bad', 0.9);
    if (!ok) { this.game.say('Esa estación no procesa ese tipo de paquete. Compara el icono del paquete con el de cada estación.', { kind: 'bad', ms: 3600 }); return false; }
    this.loose.splice(this.loose.indexOf(item), 1);
    this.delivered++;
    this.game.level.spawnParticles(s.x, s.y - 30, 8, s.color, 50, 0.4);
    if (this.delivered >= this.goal) this.finishManual();
    return true;
  }
  finishManual() {
    this.stopClock();
    this.packets = []; this.intake.on = false; this.jam = false;
    const p = this.P(596, 300);
    this.module.hidden = false; this.module.x = this.module.home.x = p.x; this.module.y = this.module.home.y = p.y;
    this.game.level.spawnParticles(p.x, p.y - 16, 22, PAL.green, 80, 0.8);
    this.game.audio.sfx('power');
    this.game.ui.banner(this.goal + ' ENTREGAS A MANO', 'MÓDULO DESBLOQUEADO', 'AUTO-TRANSPORTE');
    this.game.say('Hecho a mano. Ahora recoge la <b>caja verde</b> e instálala en el <b>DISTRIBUIDOR</b>: hará ese trabajo sola.', { ms: 6000 });
  }

  objective() {
    if (this.state === 'wrap') return this.game.carry === this.module ? '<b>Último paso.</b> Coloca el módulo en el zócalo <b>DISTRIBUIDOR</b>, al final de la banda.' : '<b>Último paso.</b> Recoge la <b>caja verde</b> AUTO-TRANSPORTE.';
    return this.game.carry ? 'Llévalo a la estación que tiene <b>su mismo icono</b>.' : 'Recoge el paquete que espera al <b>final de la banda</b>.';
  }
  progress() { return [this.delivered, this.goal]; }
  /* punto que senala la flecha guia (nunca la solucion: solo donde esta lo siguiente) */
  guide() {
    if (this.state === 'wrap') return this.module.hidden || this.module.slot ? null : this.game.carry === this.module ? { x: this.hub.x, y: this.hub.y - 8 } : { x: this.module.x, y: this.module.y - 30 };
    if (!this.active || this.game.carry) return null;
    const end = this.intake.posAt(this.intake.length); return { x: end.x, y: end.y - 14 };
  }
  hint() {
    if (this.state === 'wrap') return 'Recoge la caja verde que apareció junto a la consola y colócala en el zócalo DISTRIBUIDOR.';
    return this.game.carry ? 'Mira el icono del paquete que llevas: la estación con ese mismo icono es su destino.' : 'Recoge el paquete que espera al final de la banda, arriba en el centro.';
  }

  drawFloor(c) {
    for (const s of this.stations) s.route.draw(c);
    this.intake.draw(c);
    this.hub.draw(c, this.t, this.state === 'wrap' && !this.hub.item);
  }
  collect(list) {
    const t = this.t, on = this.state !== 'locked';
    for (const s of this.stations) list.push({ y: s.y, draw: c => P.machine(c, s.x, s.y, { icon: s.icon, color: s.color, label: s.station, on, lamp: this.lamp(s.type, this.auto ? 'ok' : on ? 'idle' : 'off'), t }) });
    this.drawConsole(list);
    const end = this.intake.posAt(this.intake.length);
    list.push({ y: end.y - 4, draw: c => {                                   // tope de la banda con testigo de atasco
      P.shadow(c, end.x + 20, end.y + 12, 10, 0.3);
      c.fillStyle = '#3A5886'; c.fillRect(end.x + 14, end.y - 22, 12, 34);
      c.fillStyle = this.jam && Math.floor(t * 6) % 2 ? PAL.red : this.intake.on ? PAL.green : '#56658A'; c.fillRect(end.x + 17, end.y - 19, 6, 6);
    } });
    for (const p of this.packets) {
      const pos = (p.route ? p.route.route : this.intake).posAt(p.d);
      list.push({ y: pos.y + 2, draw: c => P.packet(c, pos.x, pos.y + 7, p.type, t) });
    }
    for (const it of this.loose) if (!it.held) list.push({ y: it.y, draw: c => it.draw(c, it.x, it.y, t) });
    const m = this.module;
    if (!m.hidden && !m.held) list.push({ y: m.y, draw: c => m.draw(c, m.x, m.y, t, !m.slot) });
  }
}
