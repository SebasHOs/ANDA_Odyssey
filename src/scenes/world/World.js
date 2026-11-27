/* Jardin de entrenamiento: mapa de baldosas, props, colisionadores,
   objetos interactuables y particulas. Se genera con una semilla fija. */

import { CFG } from '../../config/gameConfig.js';
import { makeCanvas } from '../../graphics/canvas.js';
import { rnd } from '../../utils/random.js';
import {
  px, featherEdge, makeGroundTiles, makeTree, makeBush, makeRock, makeBench, makeLamp,
  makeFence, makeHouse, makeFlower, makeChest, makeTerminal, makeNPC
} from './worldArt.js';

export class World {
  constructor() {
    this.tile = CFG.TILE;
    this.w = CFG.MAP_W * CFG.TILE;
    this.h = CFG.MAP_H * CFG.TILE;
    this.colliders = [];
    this.props = [];
    this.decals = [];
    this.interactables = [];
    this.sprites = {};
    this.particles = [];
    this.build();
  }
  build() {
    const rand = rnd(20260101);
    /* --- sprites --- */
    this.sheet = makeGroundTiles();
    this.sprites.tree = [makeTree(0), makeTree(1), makeTree(2)];
    this.sprites.bush = [makeBush(0), makeBush(1), makeBush(2)];
    this.sprites.rock = [makeRock(0), makeRock(1)];
    this.sprites.bench = [makeBench()];
    this.sprites.lamp = [makeLamp()];
    this.sprites.fence = [makeFence()];
    this.sprites.house = [makeHouse()];
    this.sprites.flower = [makeFlower(0), makeFlower(1), makeFlower(2)];
    this.sprites.chest = [makeChest(false), makeChest(true)];
    this.sprites.terminal = [makeTerminal(0), makeTerminal(1), makeTerminal(2), makeTerminal(3)];
    this.sprites.npc = [makeNPC(0), makeNPC(1)];

    /* --- mapa de terreno --- */
    const W = CFG.MAP_W, H = CFG.MAP_H;
    this.map = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.map[y * W + x] = (rand() * 4) | 0;
    // plaza central de losas
    const plaza = { x0: 22, y0: 17, x1: 34, y1: 27 };
    for (let y = plaza.y0; y < plaza.y1; y++) for (let x = plaza.x0; x < plaza.x1; x++) this.map[y * W + x] = 5;
    // caminos de tierra en cruz
    for (let x = 4; x < W - 4; x++) for (let d = 0; d < 3; d++) {
      const y = 21 + d + ((Math.sin(x * 0.3) * 1.4) | 0);
      if (this.map[y * W + x] !== 5) this.map[y * W + x] = 4;
    }
    for (let y = 6; y < H - 6; y++) for (let d = 0; d < 3; d++) {
      const x = 27 + d + ((Math.sin(y * 0.25) * 1.2) | 0);
      if (this.map[y * W + x] !== 5) this.map[y * W + x] = 4;
    }
    this.prerender();

    /* --- props --- */
    const T = CFG.TILE;
    const add = (type, v, tx, ty, solid) => {
      const s = this.sprites[type][v];
      const p = { type, v, x: tx * T + T / 2, y: ty * T + T, s };
      this.props.push(p);
      if (solid !== false && s.cw) this.colliders.push({ x: p.x, y: p.y, w: s.cw, h: s.ch });
      return p;
    };
    // casa
    add('house', 0, 12, 10);
    // vallas junto a la casa
    for (let i = 0; i < 5; i++) add('fence', 0, 4 + i, 13);
    for (let i = 0; i < 4; i++) add('fence', 0, 20, 7 + i * 1);
    // bosque perimetral
    const occupied = (tx, ty) => this.props.some(p => Math.abs(p.x - (tx * T + T / 2)) < 44 && Math.abs(p.y - (ty * T + T)) < 44);
    for (let i = 0; i < 90; i++) {
      const tx = 1 + ((rand() * (W - 2)) | 0), ty = 2 + ((rand() * (H - 3)) | 0);
      const edge = tx < 6 || tx > W - 7 || ty < 5 || ty > H - 5;
      if (!edge && rand() > 0.22) continue;
      if (this.map[ty * W + tx] >= 4 || occupied(tx, ty)) continue;
      add('tree', (rand() * 3) | 0, tx, ty);
    }
    for (let i = 0; i < 46; i++) {
      const tx = 2 + ((rand() * (W - 4)) | 0), ty = 3 + ((rand() * (H - 4)) | 0);
      if (this.map[ty * W + tx] >= 4 || occupied(tx, ty)) continue;
      add(rand() > 0.45 ? 'bush' : 'rock', (rand() * 2) | 0, tx, ty);
    }
    for (let i = 0; i < 70; i++) {
      const tx = 2 + ((rand() * (W - 4)) | 0), ty = 3 + ((rand() * (H - 4)) | 0);
      if (this.map[ty * W + tx] >= 4) continue;
      add('flower', (rand() * 3) | 0, tx, ty, false);
    }
    // mobiliario de la plaza
    add('bench', 0, 24, 18); add('bench', 0, 31, 18);
    this.lamps = [];
    for (const [lx, ly] of [[22, 17], [34, 17], [22, 27], [34, 27], [27, 11], [27, 33]]) {
      this.lamps.push(add('lamp', 0, lx, ly));
    }

    /* --- interactuables --- */
    this.chest = add('chest', 0, 24, 24);
    this.chest.kind = 'chest'; this.chest.open = false;
    this.terminal = add('terminal', 0, 31, 22);
    this.terminal.kind = 'terminal';
    this.npc = add('npc', 0, 28, 16);
    this.npc.kind = 'npc';
    this.interactables = [this.chest, this.terminal, this.npc];
  }
  prerender() {
    const T = CFG.TILE, W = CFG.MAP_W, H = CFG.MAP_H;
    const g = makeCanvas(this.w, this.h);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = this.map[y * W + x];
      g.x.drawImage(this.sheet, t * T, 0, T, T, x * T, y * T, T, T);
    }
    // difuminado de las juntas entre hierba, tierra y piedra
    const kind = t => t >= 5 ? 2 : t === 4 ? 1 : 0;
    const COLS = [['#44743A', '#3F6D35'], ['#6E5637', '#7B6341'], ['#77736E', '#878279']];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = kind(this.map[y * W + x]);
      const nb = [[0, -1, 0], [0, 1, 1], [-1, 0, 2], [1, 0, 3]];
      for (const [dx, dy, d] of nb) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nk = kind(this.map[ny * W + nx]);
        if (nk >= k) continue;
        featherEdge(g.x, x * T, y * T, T, d, COLS[nk], (x * 73856093) ^ (y * 19349663) ^ d);
      }
    }

    // mosaico solar en el centro de la plaza
    const mx = 28 * T, my = 22 * T;
    const ring = (rr, col) => {
      for (let a = 0; a < 360; a += 3) {
        const rad = a * Math.PI / 180;
        px(g.x, col, (mx + Math.cos(rad) * rr) | 0, (my + Math.sin(rad) * rr * 0.72) | 0, 2, 2);
      }
    };
    ring(46, '#9A958B'); ring(44, '#B0A48C'); ring(30, '#9A958B');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      for (let d = 30; d < 44; d += 2) {
        px(g.x, i % 2 ? '#C9A24A' : '#A89270', (mx + Math.cos(a) * d) | 0, (my + Math.sin(a) * d * 0.72) | 0, 2, 2);
      }
    }
    for (let r0 = 16; r0 > 0; r0 -= 2) ring(r0, r0 > 10 ? '#C9A24A' : '#E3B02C');
    px(g.x, '#FAE391', mx - 3, my - 3, 6, 5);

    // vineteado suave de los bordes del mapa
    const grd = g.x.createLinearGradient(0, 0, 0, this.h);
    grd.addColorStop(0, 'rgba(10,16,10,0.30)');
    grd.addColorStop(0.12, 'rgba(10,16,10,0)');
    grd.addColorStop(0.88, 'rgba(10,16,10,0)');
    grd.addColorStop(1, 'rgba(10,16,10,0.30)');
    g.x.fillStyle = grd; g.x.fillRect(0, 0, this.w, this.h);
    this.ground = g.c;
  }
  spawnParticles(x, y, n, color, spread, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 12 + Math.random() * spread;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 26,
        life: life || 0.8, t: 0, c: color
      });
    }
  }
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
  }
}
