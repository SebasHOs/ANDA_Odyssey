/* ============================================================================
   NIVEL: mapa, colisiones, puertas, energia de cada zona, luces y particulas.
   No sabe nada de los desafios: solo ofrece el escenario y su estado.
   ========================================================================== */

import { PAL, ROOM, WALL, WORLD, ZONES, DOOR_W, zoneById } from './config.js';
import { paintWorld } from './art/tiles.js';
import * as P from './art/props.js';
import { R, rgba, mix } from './art/pix.js';

/** coordenadas locales de una zona -> mundo */
export const at = (zoneId, x, y) => ({ x: ROOM.x0 + x, y: zoneById(zoneId).y0 + y });
/** caja de colision en el formato del juego base: x = centro, y = borde inferior */
export const box = (x, y, w, h) => ({ x, y, w, h });

/* decorado solido de cada zona: [tipo, x local, y local, extra] */
const DECOR = {
  1: [['server', 890, 300], ['server', 930, 300], ['pallet', 870, 424, 2], ['shelf', 912, 176], ['barrel', 40, 190, PAL.corp], ['barrel', 64, 200, PAL.orange], ['plant', 660, 428], ['plant', 204, 300], ['plant', 30, 428]],
  2: [['shelf', 916, 118], ['shelf', 60, 118], ['barrel', 930, 428, PAL.orange], ['pallet', 880, 428, 2], ['plant', 34, 440], ['server', 930, 250], ['plant', 934, 318]],
  3: [['server', 880, 110], ['server', 922, 110], ['server', 48, 320], ['desk', 890, 410], ['plant', 934, 300], ['plant', 34, 436], ['plant', 560, 420]],
  4: [['desk', 640, 78], ['desk', 820, 78], ['desk', 76, 330], ['desk', 430, 410], ['server', 930, 420], ['shelf', 920, 180], ['plant', 34, 436], ['plant', 934, 330], ['plant', 524, 70]],
  5: [['server', 50, 70], ['server', 92, 70], ['server', 868, 70], ['server', 910, 70], ['server', 50, 548], ['server', 910, 548], ['plant', 300, 562], ['plant', 700, 562], ['plant', 934, 330]]
};
const FOOT = { server: [36, 14], barrel: [20, 10], pallet: [44, 12], shelf: [52, 14], desk: [72, 18], plant: [18, 10] };

export class Level {
  constructor() {
    this.w = WORLD.w; this.h = WORLD.h;
    this.bg = paintWorld();
    this.time = 0;
    this.power = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };          // 0 = apagada, 1 = restaurada (valor animado)
    this.powerTarget = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    this.alarm = 0;                                         // intensidad extra de alarma (jefe final)
    this.particles = [];
    this.staticColliders = [];
    this.extraColliders = [];                               // maquinas que aportan los desafios
    this.colliders = [];
    this.decor = [];
    this.doors = [];
    this.build();
  }

  build() {
    const S = this.staticColliders;
    // muros entre zonas (con el hueco de la puerta) y puertas
    for (let i = 0; i < ZONES.length - 1; i++) {
      const z = ZONES[i], y1 = z.y0, y0 = y1 - WALL.block, gx = z.doorX - DOOR_W / 2;
      S.push(box((ROOM.x0 + gx) / 2, y1, gx - ROOM.x0, y1 - y0));
      S.push(box((gx + DOOR_W + ROOM.x1) / 2, y1, ROOM.x1 - gx - DOOR_W, y1 - y0));
      this.doors.push({ zone: z.id, x: z.doorX, y: z.y0, open: 0, unlocked: false, collider: box(z.doorX, y1, DOOR_W, 14) });
    }
    for (const z of ZONES) {
      for (const d of DECOR[z.id]) {
        const p = at(z.id, d[1], d[2]), f = FOOT[d[0]];
        this.decor.push({ type: d[0], x: p.x, y: p.y, extra: d[3], zone: z.id });
        S.push(box(p.x, p.y, f[0], f[1]));
      }
    }
    // faroles de emergencia repartidos por el muro norte de cada sala
    this.beacons = [];
    for (const z of ZONES) for (const lx of [120, 360, 600, 840]) {
      if (Math.abs(ROOM.x0 + lx - z.doorX) < 70) continue;
      this.beacons.push({ x: ROOM.x0 + lx, y: z.y0 - 78, zone: z.id });
    }
    this.refreshColliders();
  }
  refreshColliders() {
    this.colliders = this.staticColliders.concat(this.extraColliders, this.doors.filter(d => d.open < 0.9).map(d => d.collider));
  }
  addCollider(c) { this.extraColliders.push(c); this.refreshColliders(); return c; }
  removeCollider(c) { const i = this.extraColliders.indexOf(c); if (i >= 0) { this.extraColliders.splice(i, 1); this.refreshColliders(); } }

  door(zoneId) { return this.doors.find(d => d.zone === zoneId); }
  unlockDoor(zoneId) { const d = this.door(zoneId); if (d) d.unlocked = true; }
  setPower(zoneId, on) { this.powerTarget[zoneId] = on ? 1 : 0; }
  /** zona a la que pertenece una altura del mapa (incluye su muro norte) */
  zoneAt(y) {
    for (const z of ZONES) if (y >= z.y0 - WALL.block && y < z.y0 + z.h + 1) return z;
    return y < ZONES[4].y0 ? ZONES[4] : ZONES[0];
  }
  /** limites que el jugador no puede cruzar (los muros interiores van por colision) */
  bounds() { return { x0: ROOM.x0 + 12, x1: ROOM.x1 - 12, y0: ZONES[4].y0 + 2, y1: ZONES[0].y0 + ZONES[0].h - 4 }; }

  spawnParticles(x, y, n, color, speed = 40, life = 0.5, up = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - up, c: color, t: 0, life: life * (0.6 + Math.random() * 0.6) });
    }
  }

  update(dt) {
    this.time += dt;
    let moved = false;
    for (const d of this.doors) {
      const target = d.unlocked ? 1 : 0, before = d.open;
      if (d.open !== target) { d.open = Math.max(0, Math.min(1, d.open + Math.sign(target - d.open) * dt * 0.9)); if ((before < 0.9) !== (d.open < 0.9)) moved = true; }
    }
    if (moved) this.refreshColliders();
    for (const id in this.power) {
      const tg = this.powerTarget[id];
      if (this.power[id] !== tg) this.power[id] = Math.max(0, Math.min(1, this.power[id] + Math.sign(tg - this.power[id]) * dt * 0.55));
    }
    // vapor ocasional en las zonas apagadas
    if (Math.random() < dt * 5) {
      const z = ZONES[Math.floor(Math.random() * 5)];
      if (this.power[z.id] < 0.5) this.particles.push({ x: ROOM.x0 + 30 + Math.random() * 900, y: z.y0 - 20, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, c: 'rgba(170,190,215,.22)', t: 0, life: 1.6, big: true });
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.big) p.vy += 60 * dt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  drawBackground(c, cam, vw, vh) {
    const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y);
    const w = Math.min(vw, this.w - sx), h = Math.min(vh, this.h - sy);
    if (w > 0 && h > 0) c.drawImage(this.bg, sx, sy, w, h, sx, sy, w, h);
    // energia recorriendo la tuberia principal de las zonas restauradas
    const t = this.time;
    for (const z of ZONES) {
      const p = this.power[z.id], y = z.y0 - WALL.face + 52;
      if (p <= 0.02 || y < cam.y - 10 || y > cam.y + vh + 10) continue;
      R(c, ROOM.x0, y, ROOM.w, 3, rgba(PAL.cyan, 0.25 * p));
      for (let x = ROOM.x0 + ((t * 150) % 64); x < ROOM.x1 - 16; x += 64) R(c, x, y, 18, 3, rgba('#CFF5FF', 0.9 * p));
    }
    for (const b of this.beacons) if (b.y > cam.y - 20 && b.y < cam.y + vh + 20) P.beacon(c, b.x, b.y, t, this.power[b.zone]);
  }

  /** entidades solidas del escenario para la lista ordenada por profundidad */
  collect(list, cam, vw, vh) {
    const t = this.time;
    for (const d of this.decor) {
      if (d.y < cam.y - 20 || d.y > cam.y + vh + 80 || d.x < cam.x - 96 || d.x > cam.x + vw + 96) continue;
      const on = this.power[d.zone] > 0.5;
      list.push({ y: d.y, draw: c => {
        if (d.type === 'server') P.server(c, d.x, d.y, t, on);
        else if (d.type === 'barrel') P.barrel(c, d.x, d.y, d.extra);
        else if (d.type === 'pallet') P.pallet(c, d.x, d.y, d.extra);
        else if (d.type === 'shelf') P.shelf(c, d.x, d.y);
        else if (d.type === 'desk') P.desk(c, d.x, d.y, t, on);
        else if (d.type === 'plant') P.plant(c, d.x, d.y, t);
      } });
    }
    for (const d of this.doors) {
      if (d.y < cam.y - 20 || d.y > cam.y + vh + 110) continue;
      list.push({ y: d.y - 1, draw: c => P.door(c, d.x, d.y, d.open, d.unlocked, t) });
    }
  }

  /** las zonas sin energia se ven algo mas apagadas (luz ambar de espera); las restauradas, a plena luz */
  drawLighting(c, cam, vw, vh) {
    const t = this.time;
    for (const z of ZONES) {
      const top = z.id === 5 ? 0 : z.y0 - WALL.block, bottom = z.id === 1 ? this.h : z.y0 + z.h;
      if (bottom < cam.y || top > cam.y + vh) continue;
      const p = this.power[z.id];
      if (p < 0.99) {
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = mix('#C6CFE6', '#FFFFFF', p);
        c.fillRect(0, top, this.w, bottom - top);
      }
      c.globalCompositeOperation = 'lighter';
      const alarm = z.id === 5 ? this.alarm : 0;
      const red = alarm * (0.035 + 0.03 * Math.sin(t * 9));
      if (red > 0.004) { c.fillStyle = rgba(PAL.red, red); c.fillRect(0, top, this.w, bottom - top); }
      for (const b of this.beacons) {
        if (b.zone !== z.id || b.y < cam.y - 150 || b.y > cam.y + vh + 150 || b.x < cam.x - 130 || b.x > cam.x + vw + 130) continue;
        const sweep = p > 0.5 ? 1 : 0.7 + 0.3 * Math.sin(t * 2.2 + b.x);
        const col = p > 0.5 ? '#BFF1FF' : '#FFC46A', rad = p > 0.5 ? 130 : 92;
        const g = c.createRadialGradient(b.x, b.y + 10, 2, b.x, b.y + 10, rad);
        g.addColorStop(0, rgba(col, (p > 0.5 ? 0.22 : 0.20) * sweep)); g.addColorStop(1, rgba(col, 0));
        c.fillStyle = g; c.fillRect(b.x - rad, b.y + 10 - rad, rad * 2, rad * 2);
      }
    }
    c.globalCompositeOperation = 'source-over';
  }

  drawParticles(c) {
    for (const p of this.particles) {
      c.globalAlpha = Math.max(0, 1 - p.t / p.life);
      c.fillStyle = p.c;
      const s = p.big ? 3 + Math.floor(p.t * 3) : 2;
      c.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
    c.globalAlpha = 1;
  }
}
