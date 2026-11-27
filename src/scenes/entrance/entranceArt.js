/* Arte de la fachada HARMAN AME B3: fondo estatico y hojas de la puerta.
   Todo dibujado por codigo; ningun recurso externo. */

import { makeCanvas } from '../../graphics/canvas.js';
import { drawText, textW } from '../../graphics/pixelFont.js';
import { rnd } from '../../utils/random.js';
import { ENTRANCE_SIZE as S, ENTRANCE_LAYOUT as L } from './layout.js';

const C = {
  panel: ['#9BA3B0', '#AFB7C3', '#868E9C', '#6E7684'],
  panelHi: '#C2C9D3',
  blue: ['#1E3A6B', '#2B4E8C', '#15294D'],
  navy: ['#15294D', '#1D3A68', '#0E1C36'],
  glass: ['#2C4878', '#3E63A0', '#1C3053', '#5E8AC8'],
  door: ['#C3C9D2', '#D7DCE3', '#9CA3AD', '#7A818C'],
  metal: ['#AEB8C4', '#DCE3EB', '#78818E', '#59616C'],
  floor: ['#AEB4BD', '#C0C6CE', '#949AA3', '#868C95'],
  walk: ['#A8AEB7', '#BCC2CA', '#8E949D'],
  curb: ['#8A9099', '#9EA4AD', '#70767E'],
  road: ['#3B3E44', '#45484F', '#2F3237'],
  yellow: ['#D9A52E', '#F0C95A', '#A87C16'],
  white: '#E6EAF0',
  leafA: ['#3C7A32', '#58A444', '#2A5826', '#78C25C'],
  leafB: ['#35702C', '#4E9A3C', '#245020', '#6CB450'],
  pot: ['#C9CFD7', '#E0E5EB', '#A5ABB4'],
  ink: '#141A24'
};

const px = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, w | 0, h | 0); };

/* ===================================================== FONDO ESTATICO */
export function buildBackground() {
  const { c, x } = makeCanvas(S.W, S.H);
  const rand = rnd(77);

  /* ---------- muro de la fachada ---------- */
  px(x, C.panel[0], 0, 0, S.W, L.wallBase);
  // paneles con juntas
  for (let py = L.topBand + 6, row = 0; py < L.wallBase; py += 46, row++) {
    for (let pxx = -10 + (row % 2 ? 40 : 0); pxx < S.W; pxx += 118) {
      px(x, C.panel[2], pxx, py, 118, 46);
      px(x, C.panel[1], pxx + 2, py + 2, 113, 41);
      px(x, C.panelHi, pxx + 2, py + 2, 113, 2);
      px(x, C.panel[0], pxx + 2, py + 30, 113, 13);
      px(x, C.panel[3], pxx + 114, py + 2, 2, 41);
    }
    px(x, C.panel[3], 0, py - 1, S.W, 2);
  }
  // banda azul superior
  px(x, C.blue[2], 0, 0, S.W, L.topBand);
  px(x, C.blue[1], 0, 0, S.W, L.topBand - 3);
  px(x, C.blue[0], 0, L.topBand - 4, S.W, 2);
  px(x, C.panel[3], 0, L.topBand, S.W, 2);
  // rodapie oscuro del muro
  px(x, C.panel[2], 0, L.wallBase - 10, S.W, 10);
  px(x, C.panel[3], 0, L.wallBase - 10, S.W, 1);

  /* ---------- letrero ---------- */
  const sx = L.signX0, sy = L.signY0, sw = L.signX1 - L.signX0, sh = L.signY1 - L.signY0;
  px(x, C.navy[2], sx - 3, sy, sw + 6, sh + 3);
  px(x, C.navy[1], sx, sy, sw, sh);
  px(x, C.navy[0], sx + 2, sy + 2, sw - 4, sh - 4);
  px(x, '#2A4E86', sx + 2, sy + 2, sw - 4, 1);
  // emblema propio: dos arcos que enmarcan el texto (pixel-perfect)
  const arc = (ccx, ccy, rx, ry, a0, a1, col, th) => {
    x.fillStyle = col;
    const n = Math.ceil((a1 - a0) * Math.max(rx, ry) * 0.9);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      x.fillRect(Math.round(ccx + Math.cos(a) * rx), Math.round(ccy + Math.sin(a) * ry), th, th);
    }
  };
  const ecx = sx + sw / 2, ecy = sy + 40;
  arc(ecx, ecy, 80, 30, Math.PI * 1.08, Math.PI * 1.92, '#2E82BE', 2);
  arc(ecx, ecy, 80, 30, Math.PI * 1.20, Math.PI * 1.62, '#7FD2F2', 2);
  arc(ecx, ecy - 2, 62, 26, Math.PI * 0.10, Math.PI * 0.90, '#2E82BE', 2);
  arc(ecx, ecy - 2, 62, 26, Math.PI * 0.42, Math.PI * 0.86, '#7FD2F2', 2);
  // texto
  const t1 = 'HARMAN', t2 = 'AME B3';
  drawText(x, t1, sx + (sw - textW(t1, 3)) / 2 | 0, sy + 16, 3, C.white);
  drawText(x, t2, sx + (sw - textW(t2, 2)) / 2 | 0, sy + 44, 2, '#A9D8F2');

  /* ---------- ventanal derecho ---------- */
  const w0 = L.winX0, w1 = L.winX1, wy0 = L.winY0, wy1 = L.winY1;
  px(x, C.panel[3], w0 - 5, wy0 - 5, w1 - w0 + 10, wy1 - wy0 + 10);
  px(x, C.metal[0], w0 - 3, wy0 - 3, w1 - w0 + 6, wy1 - wy0 + 6);
  px(x, C.glass[2], w0, wy0, w1 - w0, wy1 - wy0);
  px(x, C.glass[0], w0, wy0, w1 - w0, wy1 - wy0 - 6);
  // interior insinuado
  px(x, '#243C63', w0 + 6, wy1 - 34, w1 - w0 - 12, 20);
  for (let i = 0; i < 5; i++) px(x, '#1B2E4E', w0 + 12 + i * 32, wy1 - 30, 18, 14);
  px(x, '#6E9AD8', w0 + 10, wy0 + 6, 46, 4);
  px(x, '#6E9AD8', w0 + 112, wy0 + 6, 46, 4);
  // reflejos diagonales
  x.save(); x.beginPath(); x.rect(w0, wy0, w1 - w0, wy1 - wy0); x.clip();
  x.fillStyle = 'rgba(150,190,240,0.22)';
  for (let i = -2; i < 7; i++) {
    x.beginPath();
    x.moveTo(w0 + i * 34, wy1); x.lineTo(w0 + i * 34 + 26, wy1);
    x.lineTo(w0 + i * 34 + 70, wy0); x.lineTo(w0 + i * 34 + 44, wy0);
    x.closePath(); x.fill();
  }
  x.restore();
  px(x, C.metal[1], w0, wy0, w1 - w0, 1);
  // montantes
  px(x, C.metal[2], (w0 + w1) / 2 | 0, wy0, 3, wy1 - wy0);

  /* ---------- hueco de la puerta (interior oscuro) ---------- */
  const dx0 = L.doorX0, dx1 = L.doorX1, dy0 = L.doorY0, dy1 = L.doorY1;
  px(x, C.panel[3], dx0 - 12, dy0 - 14, dx1 - dx0 + 24, dy1 - dy0 + 14);
  px(x, C.panel[1], dx0 - 9, dy0 - 11, dx1 - dx0 + 18, dy1 - dy0 + 11);
  px(x, C.panelHi, dx0 - 9, dy0 - 11, dx1 - dx0 + 18, 2);
  px(x, C.panel[2], dx0 - 9, dy0 - 11, 3, dy1 - dy0 + 11);
  px(x, C.panel[2], dx1 + 6, dy0 - 11, 3, dy1 - dy0 + 11);
  // vestibulo que se ve al abrir
  px(x, '#16202E', dx0, dy0, dx1 - dx0, dy1 - dy0);
  px(x, '#1D2A3C', dx0 + 4, dy0 + 6, dx1 - dx0 - 8, dy1 - dy0 - 6);
  px(x, '#27394F', dx0 + 18, dy1 - 54, dx1 - dx0 - 36, 48);
  px(x, '#3A5572', dx0 + 30, dy1 - 50, dx1 - dx0 - 60, 36);
  px(x, '#F3E7B8', dx0 + 46, dy0 + 12, 58, 5);   // luminaria
  px(x, '#FFF6D8', dx0 + 52, dy0 + 13, 46, 2);

  /* ---------- piso de la plaza (perspectiva) ---------- */
  px(x, C.floor[0], 0, L.wallBase, S.W, L.stairTop - L.wallBase);
  for (let i = 0; i < 4; i++) {
    const yy = L.wallBase + 2 + i * 9;
    px(x, C.floor[1], 0, yy, S.W, 7);
    px(x, C.floor[2], 0, yy + 7, S.W, 1);
  }
  for (let gx = -40; gx < S.W; gx += 42) {
    for (let i = 0; i < 4; i++) {
      const yy = L.wallBase + 2 + i * 9;
      const off = (i - 1.6) * 3;
      px(x, C.floor[3], gx + off + (gx - S.W / 2) * 0.012 * (i + 1), yy, 1, 8);
    }
  }
  px(x, C.floor[2], 0, L.wallBase, S.W, 1);

  /* ---------- franja amarilla y escalones ---------- */
  px(x, C.yellow[2], L.stairX0 - 6, L.plazaFront, L.stairX1 - L.stairX0 + 12, 4);
  px(x, C.yellow[0], L.stairX0 - 6, L.plazaFront, L.stairX1 - L.stairX0 + 12, 3);
  px(x, C.yellow[1], L.stairX0 - 6, L.plazaFront, L.stairX1 - L.stairX0 + 12, 1);

  // frente del pedestal a los lados de la escalera
  const platFront = (x0, x1) => {
    px(x, C.floor[2], x0, L.stairTop, x1 - x0, L.stairBot - L.stairTop);
    px(x, C.blue[1], x0, L.stairTop + 2, x1 - x0, 14);
    px(x, C.blue[0], x0, L.stairTop + 15, x1 - x0, 2);
    px(x, C.floor[1], x0, L.stairTop + 18, x1 - x0, L.stairBot - L.stairTop - 18);
    px(x, C.floor[3], x0, L.stairBot - 3, x1 - x0, 3);
    for (let gx = x0 + 30; gx < x1; gx += 56) px(x, C.floor[2], gx, L.stairTop + 18, 1, L.stairBot - L.stairTop - 21);
  };
  platFront(0, L.stairX0);
  platFront(L.stairX1, S.W);

  // escalones
  const stepH = (L.stairBot - L.stairTop) / L.STEPS;
  for (let i = 0; i < L.STEPS; i++) {
    const yy = L.stairTop + i * stepH;
    const inset = i * 1.2;
    const a = L.stairX0 + 8 - inset, b = L.stairX1 - 8 + inset;
    px(x, C.floor[2], a, yy, b - a, stepH);
    px(x, C.floor[1], a, yy + 2, b - a, stepH - 4);
    px(x, C.panelHi, a, yy + 2, b - a, 1);
    px(x, C.floor[3], a, yy + stepH - 2, b - a, 2);
  }

  /* ---------- acera, banqueta y carretera ---------- */
  px(x, C.walk[0], 0, L.stairBot, S.W, L.curb - L.stairBot);
  px(x, C.walk[1], 0, L.stairBot + 2, S.W, L.curb - L.stairBot - 5);
  for (let gx = 0; gx < S.W; gx += 48) px(x, C.walk[2], gx, L.stairBot + 2, 1, L.curb - L.stairBot - 5);
  px(x, C.walk[2], 0, L.stairBot + 13, S.W, 1);
  px(x, C.curb[0], 0, L.curb, S.W, L.road - L.curb);
  px(x, C.curb[1], 0, L.curb, S.W, 2);
  px(x, C.curb[2], 0, L.road - 2, S.W, 2);
  px(x, C.road[0], 0, L.road, S.W, S.H - L.road);
  px(x, C.road[1], 0, L.road, S.W, 3);
  for (let i = 0; i < 260; i++) px(x, C.road[2], (rand() * S.W) | 0, L.road + 4 + ((rand() * (S.H - L.road - 6)) | 0), 2, 1);
  px(x, C.yellow[0], 0, L.road + 6, S.W, 3);
  px(x, C.yellow[1], 0, L.road + 6, S.W, 1);
  for (let gx = 10; gx < S.W; gx += 96) px(x, '#CFD4DB', gx, L.road + 18, 44, 4);

  /* ---------- jardineras ---------- */
  const planter = (cx, w, h, variant) => {
    const y0 = L.wallBase - h;
    const Lf = variant % 2 ? C.leafB : C.leafA;
    // arbusto
    const rr = rnd(cx * 13 + 5);
    for (const [bx, by, bw, bh] of [[0, -16, w - 4, 20], [-w * 0.3, -10, w * 0.5, 14], [w * 0.3, -10, w * 0.5, 14], [0, -26, w * 0.55, 16]]) {
      px(x, Lf[2], cx + bx - bw / 2, y0 + by, bw, bh);
      px(x, Lf[0], cx + bx - bw / 2, y0 + by - 1, bw - 1, bh - 1);
      px(x, Lf[1], cx + bx - bw / 2 + 2, y0 + by - 2, bw - 6, bh - 6);
    }
    for (let i = 0; i < 26; i++) px(x, Lf[3], cx - w / 2 + ((rr() * w) | 0), y0 - 28 + ((rr() * 28) | 0), 2, 2);
    // maceta
    px(x, C.pot[2], cx - w / 2 - 2, y0, w + 4, h);
    px(x, C.pot[0], cx - w / 2 - 2, y0, w + 2, h - 2);
    px(x, C.pot[1], cx - w / 2 - 2, y0, w + 2, 2);
    px(x, C.pot[2], cx - w / 2 - 2, y0 + h - 3, w + 4, 3);
  };
  planter(300, 74, 30, 0);
  planter(866, 74, 30, 1);
  // planta ornamental junto a la puerta
  (function () {
    const cx = 433, y0 = L.wallBase - 24;
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.26;
      const ln = 26 - Math.abs(i) * 3;
      x.strokeStyle = i % 2 ? C.leafA[1] : C.leafA[0];
      x.lineWidth = 3;
      x.beginPath(); x.moveTo(cx, y0 + 2);
      x.lineTo(cx + Math.sin(a) * ln, y0 + 2 - Math.cos(a) * ln);
      x.stroke();
    }
    px(x, C.pot[2], cx - 13, y0, 26, 24);
    px(x, C.pot[0], cx - 13, y0, 24, 22);
    px(x, C.pot[1], cx - 13, y0, 24, 2);
  })();

  /* ---------- barandales ---------- */
  const railing = (x0, x1) => {
    const top = 196, bot = L.plazaFront - 2;
    for (let p = x0 + 6; p < x1 - 4; p += 56) {
      px(x, C.metal[2], p, top, 4, bot - top);
      px(x, C.metal[0], p, top, 3, bot - top);
      px(x, C.metal[1], p, top, 1, bot - top);
      px(x, C.metal[2], p - 4, bot - 4, 12, 5);
      px(x, C.metal[0], p - 4, bot - 5, 11, 5);
    }
    for (const yy of [top, top + 13]) {
      px(x, C.metal[2], x0, yy, x1 - x0, 5);
      px(x, C.metal[0], x0, yy, x1 - x0, 4);
      px(x, C.metal[1], x0, yy + 1, x1 - x0, 1);
    }
  };
  railing(0, L.stairX0 - 4);
  railing(L.stairX1 + 4, S.W);
  // barandal inclinado de la escalera
  const slope = (bx, dir) => {
    const x0 = bx, y0 = L.plazaFront - 18, x1 = bx + dir * 34, y1 = L.stairBot - 4;
    x.save();
    x.lineCap = 'butt';
    for (const [col, w, off] of [[C.metal[2], 7, 0], [C.metal[0], 5, -1], [C.metal[1], 2, -2]]) {
      x.strokeStyle = col; x.lineWidth = w;
      x.beginPath(); x.moveTo(x0 + off, y0 + off); x.lineTo(x1 + off, y1 + off); x.stroke();
    }
    x.restore();
    px(x, C.metal[2], x1 - 7, y1 - 2, 14, 10);
    px(x, C.metal[0], x1 - 7, y1 - 3, 13, 10);
    px(x, C.metal[2], x0 - 5, y0 - 4, 11, 26);
    px(x, C.metal[0], x0 - 5, y0 - 5, 10, 26);
  };
  slope(L.stairX0 + 4, -1);
  slope(L.stairX1 - 4, 1);

  return c;
}

/* ====================================================== HOJAS DE PUERTA */
export function buildLeaf(side) {
  const w = (L.doorX1 - L.doorX0) / 2, h = L.doorY1 - L.doorY0;
  const { c, x } = makeCanvas(w, h);
  px(x, C.door[3], 0, 0, w, h);
  px(x, C.door[0], 1, 1, w - 2, h - 2);
  px(x, C.door[1], 2, 2, w - 5, h - 5);
  px(x, C.door[2], 2, h - 4, w - 4, 3);
  // cristal
  const gx0 = 10, gy0 = 14, gw = w - 20, gh = 52;
  px(x, C.door[3], gx0 - 3, gy0 - 3, gw + 6, gh + 6);
  px(x, C.glass[1], gx0, gy0, gw, gh);
  px(x, C.glass[0], gx0, gy0 + gh - 10, gw, 10);
  x.save(); x.beginPath(); x.rect(gx0, gy0, gw, gh); x.clip();
  x.fillStyle = 'rgba(220,236,255,0.30)';
  for (let i = -1; i < 4; i++) {
    x.beginPath();
    x.moveTo(gx0 + i * 22, gy0 + gh); x.lineTo(gx0 + i * 22 + 9, gy0 + gh);
    x.lineTo(gx0 + i * 22 + 34, gy0); x.lineTo(gx0 + i * 22 + 25, gy0);
    x.closePath(); x.fill();
  }
  x.restore();
  px(x, C.door[3], gx0, gy0, gw, 1);
  // panel inferior
  px(x, C.door[2], 8, gy0 + gh + 16, w - 16, 2);
  px(x, C.door[2], 8, h - 24, w - 16, 2);
  // manija vertical
  const hxp = side === 'L' ? w - 10 : 6;
  px(x, '#1D2430', hxp, 60, 4, 34);
  px(x, '#39424F', hxp, 60, 2, 34);
  px(x, '#1D2430', hxp - 1, 58, 6, 3);
  px(x, '#1D2430', hxp - 1, 92, 6, 3);
  return c;
}
