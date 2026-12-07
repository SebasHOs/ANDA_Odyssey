/* ============================================================================
   MAPA: sala de Pilot (caja de vidrio al norte) + area de cubiculos (sur).
   Construye colisionadores, objetos ordenados por profundidad, puerta de
   vidrio, indicadores de pendientes, iluminacion de la alerta y particulas.
   ========================================================================== */

import { PAL, WORLD, WALL, PILOT, TABLE, PODS, STATION, TUNING } from './config.js';
import { makeCanvas } from './base.js';
import { rgba } from './art/pix.js';
import * as A from './art/office.js';

const col = (x, y, w, h) => ({ x, y, w, h });                // { x centro, y base, w, h }

/* asientos de la mesa: fila norte (de frente) y sur (de espaldas) */
export const SEATS_N = [416, 480, 544, 608, 672, 736].map(x => ({ type: 'front', cx: x, cy: 236 }));
export const SEATS_S = [416, 480, 544, 608, 672, 736].map(x => ({ type: 'back', cx: x, cy: 360 }));
/** silla lateral de un cubiculo: pod = [columna, fila], side = -1 izquierda / 1 derecha */
export function podSeat(col, row, side) {
  const px = PODS.xs[col], py = PODS.ys[row];
  return { type: 'side', face: -side, cx: px + side * PODS.chair.off, cy: py + 22, pod: col + row * 4 };
}
export const SPOTS = {
  entry: { x: PILOT.doorX, y: 640 },                     // donde aparece el jugador
  meeting: { x: PILOT.doorX, y: 404 },                   // de pie frente a la mesa
  anda: { x: PILOT.doorX + 46, y: 412 },
  diego: { x: 342, y: 300 },
  screen: { x: 292, y: 266 },
  copier: { x: 1000, y: 214 },
  copierWorker: { x: 1000, y: 244 },
  station: { x: STATION.x, y: STATION.y + 36 },          // donde se para el jugador para usar la estacion
  finalePlayer: { x: 504, y: 1050 },                     // escena final: el jugador junto al pasillo central...
  finaleValeria: { x: 566, y: 1008 }                     // ...y Valeria se acerca desde la sala de Pilot
};

export class Level {
  constructor() {
    this.w = WORLD.w; this.h = WORLD.h;
    const bg = makeCanvas(WORLD.w, WORLD.h);
    this.bg = bg.c; A.paintStatic(bg.x);
    this.door = 0; this.doorOpen = false;
    this.alert = 0; this.alertOn = false;                // iluminacion de la alerta (0..1)
    this.pending = TUNING.pendingStart; this.minutes = TUNING.manualMinutesStart; this.solved = false; this.drain = 0;
    this.pendT = 0; this.minT = 0;
    this.stacks = new Array(8).fill(0).map((_, i) => 4 + ((i * 5) % 7));    // hojas apiladas por cubiculo
    this.particles = []; this.flyers = [];
    this.stationState = 'locked';
    this.screenMode = 'charts';                          // charts | alert | trivia
    this.trivia = { n: 0, of: 5 };
    this.occupied = new Set();                           // asientos con alguien (las sillas las dibuja el personaje)
    this.buildColliders();
  }
  buildColliders() {
    const P = PILOT, d0 = P.doorX - P.doorW / 2, d1 = P.doorX + P.doorW / 2;
    this.static = [
      col(WORLD.w / 2, WALL.top, WORLD.w, WALL.top), col(WALL.side / 2, WORLD.h, WALL.side, WORLD.h), col(WORLD.w - WALL.side / 2, WORLD.h, WALL.side, WORLD.h),
      col(WORLD.w / 2, WORLD.h, WORLD.w, WORLD.h - WALL.bottom + 4),
      // vidrio de la sala de Pilot
      col(P.x0 - 3, P.y1, 12, P.y1 - P.y0), col(P.x1 + 3, P.y1, 12, P.y1 - P.y0),
      col((P.x0 - 9 + d0) / 2, P.y1, d0 - P.x0 + 9, 12), col((d1 + P.x1 + 9) / 2, P.y1, P.x1 + 9 - d1, 12),
      // mesa con la fila norte de sillas, fila sur, pantalla y Diego, silla del extremo
      col(TABLE.x, TABLE.y + 62, TABLE.w + 16, 150), col(TABLE.x, 364, TABLE.w + 16, 30),
      col(316, 312, 96, 44), col(800, 300, 30, 26),
      // oficina: cafe, garrafon, copiadora, tarimas y plantas
      col(150, 178, 150, 40), col(258, 196, 22, 12), col(1000, 214, 66, 30), col(1076, 236, 58, 22), col(1000, 248, 24, 10),
      ...[[52, 474], [222, 474], [930, 474], [1100, 474], [52, 1238], [330, 1238], [822, 1238], [1100, 1238]].map(([x, y]) => col(x, y, 20, 10)),
      // cubiculos y estacion
      ...PODS.xs.flatMap(px => PODS.ys.map(py => col(px, py + 51, 196, 92))),
      col(STATION.x, STATION.y, 156, 62)
    ];
    this.doorCol = col(P.doorX, P.y1, P.doorW, 12);
    this.refresh();
  }
  refresh() { this.colliders = this.door < 0.85 ? this.static.concat([this.doorCol]) : this.static; }
  bounds() { return { x0: WALL.side + 10, x1: WORLD.w - WALL.side - 10, y0: WALL.top + 8, y1: WALL.bottom - 6 }; }
  inPilot(y) { return y < PILOT.y1 + 4; }
  openDoor(on) { this.doorOpen = on; }

  update(dt, t) {
    this.door = Math.max(0, Math.min(1, this.door + (this.doorOpen ? dt : -dt) * 2.2));
    this.refresh();
    this.alert += ((this.alertOn ? 1 : 0) - this.alert) * Math.min(1, dt * 2.4);
    if (!this.solved) {
      this.pendT += dt; this.minT += dt;
      if (this.pendT > TUNING.pendingEvery) { this.pendT = 0; this.pending++; const i = Math.floor(Math.random() * 8); this.stacks[i] = Math.min(14, this.stacks[i] + 1); }
      if (this.minT > 1.5) { this.minT = 0; this.minutes++; }
    } else if (this.pending > 0) {
      this.drain += dt;
      const before = this.pending;
      this.pending = Math.max(0, this.pending - dt * 46);
      if (Math.floor(before / 6) !== Math.floor(this.pending / 6)) {
        const i = Math.floor(Math.random() * 8);
        if (this.stacks[i] > 0) { this.stacks[i]--; this.fly(PODS.xs[i % 4] + 26, PODS.ys[Math.floor(i / 4)] - 24); }
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
    for (let i = this.flyers.length - 1; i >= 0; i--) { const f = this.flyers[i]; f.t += dt / f.dur; if (f.t >= 1) this.flyers.splice(i, 1); }
  }
  /** una hoja vuela de un escritorio a la estacion (el flujo la procesa) */
  fly(x, y) { this.flyers.push({ x0: x, y0: y, x1: STATION.x, y1: STATION.y - 80, t: 0, dur: 0.9 + Math.random() * 0.4 }); }
  burst(x, y, n, colr, spread = 60, life = 0.9) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spread * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, g: 80, t: 0, life: life * (0.6 + Math.random() * 0.4), c: colr || '#FFFFFF' });
    }
  }
  confetti(cx, cy, w) {
    const cols = [PAL.orange, PAL.green, PAL.cyan, PAL.violet, '#FFFFFF', PAL.amber];
    for (let i = 0; i < 90; i++) this.particles.push({ x: cx + (Math.random() - 0.5) * w, y: cy - Math.random() * 60, vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 50, g: 10, t: 0, life: 2.4 + Math.random() * 1.4, c: cols[i % cols.length], sq: 1 });
  }

  /* ------------------------------------------------------------- dibujo */
  drawBackground(c, cam, vw, vh, t) {
    c.drawImage(this.bg, cam.x, cam.y, vw, vh, cam.x, cam.y, vw, vh);
    // tablero de pendientes, letrero, reloj y pantallas del muro
    A.kpiBoard(c, 48, 22, 184, 70, t, this.pending, this.minutes, this.solved);
    A.box(c, 278, 44, 92, 26, '#16263C', PAL.frame); A.bigText(c, 'PILOT', 324, 49, 2, '#CFE6FF');
    A.wallClock(c, 850, 62, 4);
    const alert = this.screenMode === 'alert' || this.alert > 0.5;
    A.wallScreen(c, 396, 30, 156, 74, (cc, x, y, w, h) => alert ? A.alertScreen(cc, x, y, w, h, t, Math.round(this.pending)) : A.chartBars(cc, x, y, w, h, t));
    A.wallScreen(c, 600, 30, 156, 74, (cc, x, y, w, h) => alert ? A.alertScreen(cc, x, y, w, h, t + 0.4, Math.round(this.pending)) : A.chartLine(cc, x, y, w, h, t));
    A.glassSide(c, PILOT.x0 - 3); A.glassSide(c, PILOT.x1 + 3);
    // manchas de luz bajo las lamparas
    c.fillStyle = 'rgba(255,255,255,.035)';
    for (const [x, y] of [[576, 260], [330, 760], [820, 760], [330, 980], [820, 980]]) { c.beginPath(); c.ellipse(x, y, 160, 70, 0, 0, 7); c.fill(); }
  }
  /** objetos que se ordenan por profundidad junto con los personajes */
  collect(list, t) {
    const add = (y, draw) => list.push({ y, draw });
    for (const s of SEATS_N) if (!this.occupied.has(s)) add(s.cy, c => A.chairFront(c, s.cx, s.cy));
    for (const s of SEATS_S) if (!this.occupied.has(s)) add(s.cy, c => A.chairBack(c, s.cx, s.cy));
    add(TABLE.y + TABLE.h / 2 + 12, c => A.conferenceTable(c, t, this.alert > 0.4));
    add(300, c => A.chairSide(c, 800, 300, -1));
    add(SPOTS.screen.y, c => A.standScreen(c, SPOTS.screen.x, SPOTS.screen.y, t, (cc, x, y, w, h) => this.slide(cc, x, y, w, h, t)));
    add(PILOT.y1 + 1, c => A.glassSouth(c, this.door, t, this.doorOpen ? 'ABIERTO' : 'PILOT'));
    add(178, c => A.coffeeBar(c, 150, 178, t));
    add(196, c => A.waterCooler(c, 258, 196));
    add(214, c => A.copier(c, 1000, 214, t, !this.solved));
    add(236, c => A.paperPallet(c, 1076, 236, this.solved ? 2 : 6));
    for (const [x, y] of [[52, 474], [222, 474], [930, 474], [1100, 474], [52, 1238], [330, 1238], [822, 1238], [1100, 1238]]) add(y, c => A.plant(c, x, y, t, y > 1000));
    PODS.ys.forEach((py, r) => PODS.xs.forEach((px, k) => {
      const i = r * 4 + k;
      add(py + 51, c => {
        A.podDesk(c, px, py, t, { busy: !this.solved, glow: this.solved });
        A.paperStack(c, px - 34, py + 28, this.stacks[i], t); A.paperStack(c, px + 34, py - 8, Math.max(0, this.stacks[i] - 3), t);
      });
      for (const side of [-1, 1]) {
        const seat = podSeat(k, r, side);
        if (![...this.occupied].some(o => o.pod === i && o.cx === seat.cx)) add(seat.cy, c => A.chairSide(c, seat.cx, seat.cy, seat.face));
      }
    }));
    add(STATION.y, c => A.station(c, STATION.x, STATION.y, t, this.stationState));
  }
  /** contenido de la pantalla de presentacion de la sala */
  slide(c, x, y, w, h, t) {
    if (this.screenMode === 'alert' || this.alert > 0.5) { A.alertScreen(c, x, y, w, h, t, Math.round(this.pending)); return; }
    c.fillStyle = '#0E2A48'; c.fillRect(x, y, w, h);
    if (this.screenMode === 'trivia') {
      A.bigText(c, this.trivia.n + '/' + this.trivia.of, x + w / 2, y + 6, 2, PAL.orange);
      ['A', 'B', 'C', 'D'].forEach((l, i) => { c.fillStyle = '#1E4A78'; c.fillRect(x + 6 + (i % 2) * 31, y + 24 + Math.floor(i / 2) * 11, 28, 9); A.bigText(c, l, x + 12 + (i % 2) * 31, y + 25 + Math.floor(i / 2) * 11, 1, '#CFE6FF'); });
      return;
    }
    A.bigText(c, 'TOUCH', x + w / 2, y + 6, 1, '#CFE6FF'); A.bigText(c, 'POINT', x + w / 2, y + 15, 1, PAL.orange);
    for (let i = 0; i < 3; i++) { c.fillStyle = i === Math.floor(t / 2) % 3 ? PAL.screenL : '#2C5A86'; c.fillRect(x + 8, y + 28 + i * 6, w - 16 - i * 8, 3); }
  }
  drawParticles(c) {
    for (const p of this.particles) {
      c.globalAlpha = Math.max(0, 1 - p.t / p.life); c.fillStyle = p.c;
      c.fillRect(Math.round(p.x), Math.round(p.y), p.sq ? 3 : 2, p.sq ? 2 : 2);
    }
    c.globalAlpha = 1;
    for (const f of this.flyers) {
      const k = f.t, x = f.x0 + (f.x1 - f.x0) * k, y = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * 60;
      c.fillStyle = '#16263C'; c.fillRect(Math.round(x) - 6, Math.round(y) - 4, 12, 9);
      c.fillStyle = '#FFFFFF'; c.fillRect(Math.round(x) - 5, Math.round(y) - 3, 10, 7);
      c.fillStyle = '#0A6ED1'; c.fillRect(Math.round(x) - 5, Math.round(y) - 3, 10, 2);
    }
  }
  /** iluminacion de la alerta de productividad en la sala de Pilot (ambar, sin rojo de emergencia) */
  drawLighting(c, cam, vw, vh, t) {
    if (this.alert > 0.01) {
      const a = this.alert, P = PILOT;
      c.fillStyle = 'rgba(20,24,58,' + (0.30 * a) + ')'; c.fillRect(P.x0, 0, P.x1 - P.x0, P.y1);
      c.fillStyle = rgba(PAL.amber, (0.12 + 0.09 * Math.sin(t * 5)) * a); c.fillRect(P.x0, 0, P.x1 - P.x0, P.y1);
      for (const x of [474, 678, 292]) {
        const g = c.createRadialGradient(x, 80, 4, x, 120, 160);
        g.addColorStop(0, rgba(PAL.amber, 0.4 * a * (0.7 + 0.3 * Math.sin(t * 5)))); g.addColorStop(1, rgba(PAL.amber, 0));
        c.fillStyle = g; c.fillRect(x - 180, 0, 360, 320);
      }
    }
    if (this.solved) { c.fillStyle = 'rgba(255,255,240,' + Math.min(0.06, this.drain * 0.02) + ')'; c.fillRect(cam.x, cam.y, vw, vh); }
  }
}
