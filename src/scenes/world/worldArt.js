/* ============================================================================
   ARTE DEL JARDIN (sprites procedurales)
   Cada prop se dibuja una sola vez en un canvas interno y se reutiliza.
   ========================================================================== */

import { makeCanvas } from '../../graphics/canvas.js';
import { rnd } from '../../utils/random.js';

/* --------------------------------------------------- paleta del entorno */
export const E = {
  grass: ['#44743A', '#4A7D3B', '#3F6D35', '#375F2E'],
  grassDot: ['#68A050', '#2E5228'],
  dirt: ['#6E5637', '#7B6341', '#5E4A2C'],
  stone: ['#77736E', '#878279', '#615D59', '#9A958B'],
  bark: ['#4A3222', '#63432D', '#332217'],
  leafA: ['#2C5E2E', '#3C7A3A', '#4E9949', '#1E4320'],
  leafB: ['#395F26', '#4C7A31', '#62993F', '#27421A'],
  rock: ['#6C6C74', '#85858D', '#4E4E56', '#9C9CA4'],
  wood: ['#7A5230', '#926540', '#5C3C22'],
  roof: ['#7C3B35', '#9A4E45', '#5C2A26'],
  wall: ['#B9A684', '#D2C09C', '#93826A'],
  metal: ['#4A5560', '#606D7A', '#343C45'],
  glow: ['#F7E08A', '#FFF4C2', '#D9A93C'],
  water: ['#2A5E7A', '#3A7D9A', '#1E475C'],
  cyan: ['#2EC2C9', '#8FF4F7', '#1A7A80'],
  chest: ['#8A5A2E', '#AD7742', '#5B3A1B'],
  gold: ['#E3B02C', '#FAE391', '#9C700F'],
  shadow: 'rgba(12,10,18,0.34)'
};

export function px(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
export function poly(ctx, pts, col) {
  let minY = 1e9, maxY = -1e9;
  for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
  ctx.fillStyle = col;
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs = [], sy = y + 0.5;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy))
        xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]);
      ctx.fillRect(x0, y, Math.max(1, x1 - x0 + 1), 1);
    }
  }
}
export function outline(ctx, w, h, color) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const al = (i) => d[i * 4 + 3];
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (al(i)) continue;
    if ((x > 0 && al(i - 1)) || (x < w - 1 && al(i + 1)) || (y > 0 && al(i - w)) || (y < h - 1 && al(i + w))) add.push(i);
  }
  const col = color || [26, 20, 26];
  for (const i of add) { d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}

/* ----------------------------------------------------------- vegetacion */
export function makeTree(variant) {
  const w = 76, h = 116, { c, x } = makeCanvas(w, h);
  const rand = rnd(1000 + variant * 77);
  const L = variant % 2 ? E.leafB : E.leafA;
  const cx = w / 2, trunkTop = h - 54;
  // tronco
  px(x, E.bark[2], cx - 6, trunkTop, 12, 54);
  px(x, E.bark[0], cx - 5, trunkTop, 10, 54);
  px(x, E.bark[1], cx - 5, trunkTop, 4, 54);
  for (let i = 0; i < 6; i++) px(x, E.bark[2], cx - 4 + ((rand() * 8) | 0), trunkTop + 6 + i * 7, 3, 2);
  // raices
  px(x, E.bark[2], cx - 11, h - 7, 7, 5); px(x, E.bark[2], cx + 4, h - 7, 7, 5);
  px(x, E.bark[0], cx - 11, h - 7, 6, 4); px(x, E.bark[0], cx + 5, h - 7, 6, 4);
  // copa
  const blobs = [
    [cx, 30, 30, 24], [cx - 18, 42, 22, 18], [cx + 18, 42, 22, 18],
    [cx - 10, 18, 18, 14], [cx + 11, 20, 17, 13], [cx - 9, 56, 22, 14], [cx + 9, 56, 22, 14],
    [cx, 50, 28, 18]
  ];
  for (const [bx, by, bw, bh] of blobs) {
    px(x, L[3], bx - bw / 2, by - bh / 2, bw, bh);
    px(x, L[0], bx - bw / 2, by - bh / 2 - 1, bw - 1, bh - 1);
    px(x, L[1], bx - bw / 2 + 1, by - bh / 2 - 2, bw - 5, bh - 5);
  }
  // hojas sueltas y luces
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2, rr = rand() * 26;
    const bx = cx - 3 + Math.cos(a) * rr, by = 36 + Math.sin(a) * rr * 0.85;
    px(x, L[2], bx | 0, by | 0, 2 + ((rand() * 2) | 0), 2);
  }
  for (let i = 0; i < 10; i++) {
    const a = rand() * Math.PI * 2, rr = 22 + rand() * 10;
    px(x, L[0], (cx + Math.cos(a) * rr) | 0, (34 + Math.sin(a) * rr * 0.8) | 0, 3, 3);
  }
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 18, ch: 9 };
}

export function makeBush(variant) {
  const w = 40, h = 30, { c, x } = makeCanvas(w, h);
  const rand = rnd(300 + variant * 31);
  const L = variant % 2 ? E.leafA : E.leafB;
  for (const [bx, by, bw, bh] of [[20, 20, 26, 16], [10, 22, 16, 12], [30, 22, 16, 12], [20, 13, 18, 12]]) {
    px(x, L[3], bx - bw / 2, by - bh / 2, bw, bh);
    px(x, L[0], bx - bw / 2, by - bh / 2 - 1, bw - 1, bh - 1);
    px(x, L[1], bx - bw / 2 + 1, by - bh / 2 - 2, bw - 5, bh - 4);
  }
  for (let i = 0; i < 10; i++) px(x, L[2], (4 + rand() * 32) | 0, (8 + rand() * 14) | 0, 2, 2);
  if (variant % 3 === 0) for (let i = 0; i < 5; i++) px(x, '#E8617A', (6 + rand() * 28) | 0, (8 + rand() * 14) | 0, 2, 2);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 16, ch: 8 };
}

export function makeRock(variant) {
  const w = 36, h = 28, { c, x } = makeCanvas(w, h);
  const sc = variant % 2 ? 1 : 0.78;
  const pts = [[6, 26], [9, 14], [16, 8], [25, 11], [30, 20], [29, 26]]
    .map(p => [18 + (p[0] - 18) * sc, 28 - (28 - p[1]) * sc]);
  poly(x, pts, E.rock[2]);
  poly(x, pts.map(p => [p[0] - 1, p[1] - 1]), E.rock[0]);
  poly(x, pts.map(p => [p[0] - 2.4, p[1] - 2.6]), E.rock[1]);
  px(x, E.rock[3], 18 - 4 * sc, 28 - 17 * sc, 4, 2);
  px(x, E.rock[2], 18 + 2 * sc, 28 - 13 * sc, 5, 2);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 16, ch: 7 };
}

export function makeBench() {
  const w = 52, h = 34, { c, x } = makeCanvas(w, h);
  px(x, E.wood[2], 6, 22, 6, 12); px(x, E.wood[2], 40, 22, 6, 12);
  px(x, E.wood[0], 6, 22, 5, 11); px(x, E.wood[0], 40, 22, 5, 11);
  px(x, E.wood[2], 2, 18, 48, 6); px(x, E.wood[0], 2, 17, 47, 5);
  px(x, E.wood[1], 3, 17, 45, 2);
  px(x, E.wood[2], 4, 6, 44, 5); px(x, E.wood[0], 4, 5, 43, 4);
  px(x, E.wood[1], 5, 5, 41, 1);
  px(x, E.wood[2], 7, 10, 4, 9); px(x, E.wood[2], 41, 10, 4, 9);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 44, ch: 10 };
}

export function makeLamp() {
  const w = 24, h = 72, { c, x } = makeCanvas(w, h);
  px(x, E.metal[2], 9, 14, 6, 54); px(x, E.metal[0], 9, 14, 5, 54);
  px(x, E.metal[1], 9, 14, 2, 54);
  px(x, E.metal[2], 5, 66, 14, 6); px(x, E.metal[0], 5, 65, 13, 6);
  // farol
  px(x, E.metal[2], 4, 4, 16, 14); px(x, E.metal[0], 4, 3, 15, 13);
  px(x, E.glow[2], 6, 6, 12, 9); px(x, E.glow[0], 7, 6, 10, 8); px(x, E.glow[1], 8, 7, 6, 5);
  px(x, E.metal[2], 8, 0, 8, 4); px(x, E.metal[0], 8, 0, 7, 3);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 10, ch: 6, light: { x: 12, y: 10, r: 86 } };
}

export function makeFence() {
  const w = 32, h = 30, { c, x } = makeCanvas(w, h);
  px(x, E.wood[2], 2, 8, 5, 22); px(x, E.wood[0], 2, 7, 4, 22);
  px(x, E.wood[2], 25, 8, 5, 22); px(x, E.wood[0], 25, 7, 4, 22);
  px(x, E.wood[2], 0, 12, 32, 4); px(x, E.wood[0], 0, 11, 32, 4);
  px(x, E.wood[2], 0, 21, 32, 4); px(x, E.wood[0], 0, 20, 32, 4);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 32, ch: 6 };
}

export function makeHouse() {
  const w = 176, h = 156, { c, x } = makeCanvas(w, h);
  // cuerpo
  px(x, E.wall[2], 16, 56, 144, 96);
  px(x, E.wall[0], 16, 54, 142, 96);
  px(x, E.wall[1], 20, 58, 60, 40);
  // piedras
  const rand = rnd(7);
  for (let i = 0; i < 46; i++) {
    const bx = 18 + ((rand() * 136) | 0), by = 58 + ((rand() * 88) | 0);
    px(x, E.wall[2], bx, by, 6 + ((rand() * 6) | 0), 4);
  }
  // techo
  for (let i = 0; i < 34; i++) {
    const yy = 56 - i * 1.4, half = 88 - i * 2.4;
    if (half < 4) break;
    px(x, E.roof[2], 88 - half, yy, half * 2, 3);
    px(x, E.roof[0], 88 - half, yy - 1, half * 2 - 2, 3);
    if (i % 4 === 0) px(x, E.roof[1], 88 - half + 3, yy - 1, half * 2 - 8, 1);
  }
  px(x, E.roof[2], 0, 50, 176, 10); px(x, E.roof[0], 0, 48, 174, 10);
  // puerta
  px(x, E.wood[2], 72, 104, 32, 48); px(x, E.wood[0], 73, 104, 30, 48);
  px(x, E.wood[1], 75, 106, 4, 44);
  px(x, E.gold[0], 98, 128, 3, 3);
  px(x, E.wood[2], 68, 100, 40, 6); px(x, E.wood[0], 68, 99, 39, 6);
  // ventanas
  for (const wx of [34, 120]) {
    px(x, E.wood[2], wx - 2, 74, 28, 28); px(x, E.metal[2], wx, 76, 24, 24);
    px(x, E.glow[2], wx + 1, 77, 22, 22); px(x, E.glow[0], wx + 2, 78, 10, 10);
    px(x, E.metal[2], wx + 11, 76, 2, 24); px(x, E.metal[2], wx, 87, 24, 2);
  }
  // escalon
  px(x, E.stone[2], 64, 146, 48, 10); px(x, E.stone[0], 64, 145, 47, 9);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 140, ch: 40 };
}

/* ------------------------------------------------------- interactuables */
export function makeChest(open) {
  const w = 44, h = 42, { c, x } = makeCanvas(w, h);
  if (open) {
    // tapa abatida hacia atras
    poly(x, [[14, 0], [30, 0], [34, 9], [10, 9]], E.chest[2]);
    poly(x, [[14, 0], [29, 0], [32, 8], [10, 8]], E.chest[0]);
    poly(x, [[15, 1], [19, 1], [15, 7], [12, 7]], E.chest[1]);
    // costados abiertos
    px(x, '#3A2411', 7, 9, 4, 14); px(x, '#3A2411', 33, 9, 4, 14);
    // interior y tesoro
    px(x, '#241408', 7, 14, 30, 10);
    px(x, E.gold[2], 9, 16, 26, 8); px(x, E.gold[0], 10, 15, 24, 8);
    px(x, E.gold[1], 12, 15, 8, 3); px(x, E.gold[1], 25, 17, 4, 2);
    px(x, '#FFF8D8', 16, 14, 2, 2); px(x, '#FFF8D8', 29, 16, 2, 2);
  }
  // cuerpo
  px(x, E.chest[2], 6, 22, 32, 18); px(x, E.chest[0], 6, 21, 31, 18);
  px(x, E.chest[1], 8, 23, 6, 15);
  px(x, E.gold[2], 6, 28, 32, 4); px(x, E.gold[0], 6, 27, 31, 4);
  if (!open) {
    px(x, E.chest[2], 6, 10, 32, 13); px(x, E.chest[0], 6, 9, 31, 13);
    px(x, E.chest[1], 8, 10, 6, 11);
    px(x, E.gold[2], 6, 13, 32, 3); px(x, E.gold[0], 6, 12, 31, 3);
    px(x, E.gold[2], 18, 19, 8, 8); px(x, E.gold[0], 18, 18, 7, 8); px(x, '#5B3A1B', 21, 21, 2, 3);
  }
  px(x, E.chest[2], 4, 38, 36, 3); px(x, E.chest[0], 4, 37, 35, 3);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 30, ch: 12 };
}

export function makeTerminal(frame) {
  const w = 40, h = 62, { c, x } = makeCanvas(w, h);
  px(x, E.metal[2], 6, 50, 28, 10); px(x, E.metal[0], 6, 49, 27, 10);
  px(x, E.metal[2], 14, 34, 12, 18); px(x, E.metal[0], 14, 33, 11, 18);
  px(x, E.metal[2], 4, 4, 32, 32); px(x, E.metal[0], 4, 3, 31, 32);
  px(x, '#10242B', 7, 6, 26, 24);
  const rand = rnd(9 + frame);
  for (let i = 0; i < 7; i++) {
    const lw = 6 + ((rand() * 18) | 0);
    px(x, i === frame % 7 ? E.cyan[1] : E.cyan[0], 9, 9 + i * 3, lw, 2);
  }
  px(x, E.cyan[1], 9, 9 + (frame % 7) * 3, 3, 2);
  px(x, E.cyan[2], 7, 6, 26, 1);
  px(x, E.glow[0], 30, 32, 3, 2);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 22, ch: 10 };
}

/* NPC: erudito encapuchado, 2 fotogramas de respiracion */
export function makeNPC(frame) {
  const w = 48, h = 78, { c, x } = makeCanvas(w, h);
  const b = frame ? 1 : 0;
  const robe = ['#3A3D6B', '#4C5188', '#272A4D'];
  const skin = ['#D9A87C', '#F0C49C', '#A8784F'];
  // baston (detras)
  px(x, '#5A3E22', 37, 12 + b, 4, 62); px(x, '#7D5730', 37, 11 + b, 3, 62);
  px(x, '#1E7F86', 33, 5 + b, 10, 10); px(x, '#4EC9D4', 34, 5 + b, 8, 8);
  px(x, '#A9F4FA', 35, 6 + b, 4, 3);
  // tunica
  const rb = [[17, 28 + b], [31, 28 + b], [40, 74], [8, 74]];
  poly(x, rb, robe[2]);
  poly(x, rb.map(p => [p[0] - 1, p[1] - 1]), robe[0]);
  poly(x, [[18, 31 + b], [23, 31 + b], [16, 72], [10, 72]], robe[1]);
  poly(x, [[25, 34 + b], [28, 34 + b], [31, 72], [27, 72]], robe[2]);
  // cinto dorado
  px(x, '#9C700F', 13, 46 + b, 23, 4); px(x, '#E3B02C', 13, 45 + b, 22, 4);
  px(x, '#FAE391', 15, 45 + b, 8, 1);
  // manga y mano sobre el baston
  poly(x, [[30, 34 + b], [36, 38 + b], [38, 50 + b], [31, 46 + b]], robe[2]);
  poly(x, [[30, 33 + b], [35, 37 + b], [37, 49 + b], [31, 45 + b]], robe[0]);
  px(x, skin[2], 34, 46 + b, 7, 7); px(x, skin[1], 34, 45 + b, 6, 7);
  // capucha
  const hd = [[16, 10 + b], [32, 10 + b], [36, 22 + b], [33, 32 + b], [15, 32 + b], [12, 22 + b]];
  poly(x, hd, robe[2]);
  poly(x, hd.map(p => [p[0] - 1, p[1] - 1]), robe[0]);
  poly(x, [[17, 12 + b], [22, 10 + b], [17, 30 + b], [14, 24 + b]], robe[1]);
  // rostro en sombra
  px(x, skin[2], 19, 17 + b, 11, 13);
  px(x, skin[1], 19, 18 + b, 10, 12);
  px(x, '#5C4A6B', 19, 17 + b, 11, 3);
  px(x, '#2A2030', 21, 22 + b, 2, 2); px(x, '#2A2030', 26, 22 + b, 2, 2);
  px(x, '#C9C9D6', 19, 26 + b, 11, 7); px(x, '#EDEDF5', 20, 26 + b, 9, 5);
  px(x, '#A8605C', 23, 25 + b, 3, 1);
  // punta de la capucha
  poly(x, [[22, 10 + b], [30, 10 + b], [27, 2 + b], [23, 4 + b]], robe[2]);
  poly(x, [[22, 9 + b], [29, 9 + b], [26, 2 + b], [23, 4 + b]], robe[0]);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 24, ch: 10 };
}

export function makeFlower(variant) {
  const w = 16, h = 16, { c, x } = makeCanvas(w, h);
  const col =[['#E8617A', '#F8A9B8'], ['#EDD15C', '#F8EDA6'], ['#9A7BE0', '#C9B4F2']][variant % 3];
  px(x, '#2F5429', 7, 8, 2, 7);
  px(x, '#4A7D3B', 4, 10, 3, 2); px(x, '#4A7D3B', 9, 11, 3, 2);
  px(x, col[0], 5, 4, 6, 6); px(x, col[1], 6, 4, 4, 4);
  px(x, '#F8EDA6', 7, 6, 2, 2);
  outline(x, w, h);
  return { c, ox: w / 2, oy: h, cw: 0, ch: 0 };
}

/* ------------------------------------------------------------ terreno   */
export function makeGroundTiles() {
  const T = 32, sheet = makeCanvas(T * 6, T);
  const x = sheet.x, rand = rnd(42);
  for (let t = 0; t < 4; t++) {           // 4 variantes de hierba sobre una misma base
    const ox = t * T;
    px(x, E.grass[0], ox, 0, T, T);
    for (let i = 0; i < 9; i++) {         // manchas suaves, sin damero
      const a = (rand() * T) | 0, b = (rand() * T) | 0;
      const w = 5 + ((rand() * 7) | 0), h = 3 + ((rand() * 5) | 0);
      px(x, rand() > 0.5 ? E.grass[1] : E.grass[2], ox + a, b, w, h);
    }
    for (let i = 0; i < 24; i++) {
      const a = (rand() * T) | 0, b = (rand() * T) | 0;
      px(x, E.grass[(rand() * 4) | 0], ox + a, b, 2, 2);
    }
    for (let i = 0; i < 8; i++) {         // briznas
      const a = (rand() * (T - 4)) | 0, b = (rand() * (T - 6)) | 0;
      px(x, E.grassDot[0], ox + a, b + 2, 1, 3);
      px(x, E.grassDot[1], ox + a + 1, b + 3, 1, 2);
    }
  }
  // camino de tierra
  px(x, E.dirt[0], T * 4, 0, T, T);
  for (let i = 0; i < 12; i++) {
    const a = (rand() * T) | 0, b = (rand() * T) | 0;
    px(x, rand() > 0.5 ? E.dirt[1] : E.dirt[2], T * 4 + a, b, 4 + ((rand() * 6) | 0), 3);
  }
  for (let i = 0; i < 26; i++) {
    const a = (rand() * T) | 0, b = (rand() * T) | 0;
    px(x, E.dirt[(rand() * 3) | 0], T * 4 + a, b, 2, 2);
  }
  for (let i = 0; i < 5; i++) {           // guijarros
    const a = (rand() * (T - 3)) | 0, b = (rand() * (T - 3)) | 0;
    px(x, '#8C7A5E', T * 4 + a, b, 2, 2); px(x, '#5E4A2C', T * 4 + a, b + 2, 2, 1);
  }
  // losas de piedra
  px(x, E.stone[2], T * 5, 0, T, T);
  for (let r0 = 0; r0 < 2; r0++) for (let c0 = 0; c0 < 2; c0++) {
    const a = T * 5 + c0 * 16 + 1, b = r0 * 16 + 1;
    px(x, E.stone[0], a, b, 14, 14);
    px(x, E.stone[1], a, b, 13, 13);
    px(x, E.stone[3], a + 1, b + 1, 6, 2);
    for (let i = 0; i < 4; i++) px(x, E.stone[0], a + ((rand() * 11) | 0), b + ((rand() * 11) | 0), 2, 2);
    if (rand() > 0.6) px(x, E.stone[2], a + 3, b + 6, 7, 1);
  }
  return sheet.c;
}

/* difumina el borde entre dos tipos de tile con pixeles sueltos */
export function featherEdge(ctx, tx, ty, T, dir, colors, seed) {
  const rand = rnd(seed);
  for (let i = 0; i < 9; i++) {
    const t = (rand() * T) | 0, d = (rand() * 4) | 0;
    let a, b;
    if (dir === 0) { a = tx + t; b = ty + d; }
    else if (dir === 1) { a = tx + t; b = ty + T - 1 - d; }
    else if (dir === 2) { a = tx + d; b = ty + t; }
    else { a = tx + T - 1 - d; b = ty + t; }
    px(ctx, colors[(rand() * colors.length) | 0], a, b, 2, d > 2 ? 1 : 2);
  }
}
