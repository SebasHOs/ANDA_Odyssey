/* ============================================================================
   ARTE DE LA OFICINA (pixel art por codigo)
   Recrea las imagenes de referencia: piso de losetas gris azulado, muro azul
   marino, sala de Pilot con mesa de madera, sillas turquesa y pantallas con
   graficas; cubiculos de dos escritorios blancos con divisor de vidrio,
   monitores y sillas laterales; plantas en maceta.
   (x, y) de cada objeto = centro inferior, igual que los personajes.
   ========================================================================== */

import { PAL, WORLD, WALL, PILOT, TABLE, PODS } from '../config.js';
import { R, mix, rgba, tinyC, tiny, icon } from './pix.js';
import { drawText, textW } from '../base.js';

const O = PAL.deskEdge;                                       // contorno azul muy oscuro de la referencia
export const box = (c, x, y, w, h, fill, line = O) => { R(c, x, y, w, h, line); R(c, x + 1, y + 1, w - 2, h - 2, fill); };
export const shadow = (c, x, y, rx, ry, a = 0.26) => { c.fillStyle = 'rgba(40,52,66,' + a + ')'; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, 7); c.fill(); };
export const bigText = (c, txt, cx, y, sc, col) => drawText(c, txt, Math.round(cx - textW(txt, sc) / 2), y, sc, col);

/* ---------------------------------------------------------------- fondo fijo */
/** pinta en un lienzo aparte todo lo que nunca cambia: piso, muro y zocalos */
export function paintStatic(c) {
  R(c, 0, 0, WORLD.w, WORLD.h, PAL.wallD);
  // piso de losetas grandes con junta oscura (como en las referencias)
  const fx0 = WALL.side, fx1 = WORLD.w - WALL.side;
  R(c, fx0, WALL.top, fx1 - fx0, WALL.bottom - WALL.top, PAL.floor);
  for (let y = WALL.top; y < WALL.bottom; y += 64) for (let x = fx0; x < fx1; x += 64) {
    R(c, x, y, 64, 2, PAL.floorLine); R(c, x, y, 2, 64, PAL.floorLine);
    R(c, x + 2, y + 2, 62, 1, PAL.floorL); R(c, x + 2, y + 2, 1, 62, PAL.floorL);
    if (((x * 7 + y * 3) >> 6) % 5 === 0) R(c, x + 18, y + 30, 6, 1, PAL.floorL);
  }
  // sombra suave al pie del muro norte
  const g = c.createLinearGradient(0, WALL.top, 0, WALL.top + 36);
  g.addColorStop(0, 'rgba(22,38,60,.32)'); g.addColorStop(1, 'rgba(22,38,60,0)');
  c.fillStyle = g; c.fillRect(fx0, WALL.top, fx1 - fx0, 36);
  // muro norte: remate, cara de paneles y pasamanos metalico
  R(c, 0, 0, WORLD.w, 18, PAL.wallD); R(c, 0, 16, WORLD.w, 2, '#0F1B2F');
  R(c, 0, 18, WORLD.w, WALL.top - 18, PAL.wall);
  for (let x = 0; x < WORLD.w; x += 96) { R(c, x, 22, 1, WALL.top - 40, PAL.wallL); R(c, x + 1, 22, 1, WALL.top - 40, '#183049'); }
  R(c, 0, WALL.top - 22, WORLD.w, 6, PAL.rail); R(c, 0, WALL.top - 22, WORLD.w, 1, PAL.railL); R(c, 0, WALL.top - 17, WORLD.w, 1, '#3E5266');
  R(c, 0, WALL.top - 16, WORLD.w, 16, PAL.wallL); R(c, 0, WALL.top - 2, WORLD.w, 2, PAL.wallD);
  // muros laterales y sur (remates)
  R(c, 0, 0, fx0, WORLD.h, PAL.wallD); R(c, fx0 - 2, WALL.top, 2, WORLD.h, PAL.wallL);
  R(c, fx1, 0, WALL.side, WORLD.h, PAL.wallD); R(c, fx1, WALL.top, 2, WORLD.h, '#0F1B2F');
  R(c, 0, WALL.bottom, WORLD.w, WORLD.h - WALL.bottom, PAL.wallD); R(c, 0, WALL.bottom, WORLD.w, 2, PAL.wallL);
  // ventanas del muro norte en la zona de copiado
  for (const x of [930, 1020]) {
    box(c, x, 26, 74, 50, '#7FB6D6', PAL.wallD);
    R(c, x + 2, 28, 70, 14, '#A9D6EE'); R(c, x + 36, 27, 2, 48, PAL.wallD); R(c, x + 2, 50, 70, 1, '#6AA2C4');
    for (let i = 0; i < 3; i++) R(c, x + 8 + i * 20, 58 - i * 4, 10, 16 + i * 4, '#5D8FB0');    // edificios lejanos
  }
  // zona de trabajo: marcas en el piso del pasillo central hacia la estacion
  for (let y = 560; y < 1080; y += 40) R(c, PILOT.doorX - 2, y, 4, 18, 'rgba(255,255,255,.18)');
}

/* ------------------------------------------------------ elementos del muro */
/** pantalla de pared con marco; draw(c, x, y, w, h) pinta el contenido */
export function wallScreen(c, x, y, w, h, draw) {
  R(c, x - 2, y - 2, w + 4, h + 4, PAL.wallD); R(c, x, y, w, h, '#1B3148');
  R(c, x + 3, y + 3, w - 6, h - 6, '#16293F');
  c.save(); c.beginPath(); c.rect(x + 3, y + 3, w - 6, h - 6); c.clip(); draw(c, x + 3, y + 3, w - 6, h - 6); c.restore();
  R(c, x + w - 10, y + h - 6, 4, 1, PAL.screenL);
}
export function chartBars(c, x, y, w, h, t) {
  R(c, x + 6, y + 6, 40, 3, PAL.screenL);
  const hs = [0.32, 0.5, 0.4, 0.72, 0.55, 0.86];
  hs.forEach((v, i) => {
    const bh = Math.round((h - 26) * (v + 0.04 * Math.sin(t * 1.3 + i)));
    R(c, x + 10 + i * Math.floor((w - 20) / 6), y + h - 6 - bh, Math.floor((w - 20) / 6) - 5, bh, i === 5 ? '#E8B04A' : PAL.screenL);
  });
  R(c, x + 6, y + h - 5, w - 12, 1, '#2C4A64');
}
export function chartLine(c, x, y, w, h, t) {
  R(c, x + 6, y + 6, 40, 3, PAL.screenL);
  for (let i = 0; i < 3; i++) R(c, x + 6, y + 22 + i * 16, w - 12, 1, '#24405A');
  let py = y + h - 14;
  for (let i = 0; i < w - 16; i += 4) {
    const ny = Math.round(y + h - 14 - i * (h - 34) / (w - 16) + 5 * Math.sin(i * 0.25 + t * 0.6));
    R(c, x + 8 + i, Math.min(py, ny), 4, Math.abs(py - ny) + 2, PAL.screenL); py = ny;
  }
}
/** pantalla en alerta de productividad (ambar, no de emergencia) */
export function alertScreen(c, x, y, w, h, t, pending) {
  const on = Math.floor(t * 2.4) % 2 === 0;
  R(c, x, y, w, h, on ? '#4A3412' : '#2E220E');
  R(c, x, y, w, 12, on ? PAL.amber : '#C78A2E'); tinyC(c, 'ALERTA DE PRODUCTIVIDAD', x + w / 2, y + 4, '#2A1700');
  bigText(c, String(pending), x + w / 2, y + 22, 3, on ? '#FFE3B0' : PAL.amber);
  tinyC(c, 'SOLICITUDES PENDIENTES', x + w / 2, y + h - 22, '#FFD08A');
  const k = (t * 0.7) % 1; R(c, x + 8, y + h - 12, w - 16, 4, '#5A3C10'); R(c, x + 8, y + h - 12, Math.round((w - 16) * (0.55 + 0.45 * k)), 4, PAL.amber);
}
export function wallClock(c, x, y, hour = 4) {
  c.fillStyle = PAL.wallD; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill();
  c.fillStyle = '#F2F5F7'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(c, x + Math.round(Math.sin(a) * 11) - (i % 3 ? 0 : 1), y - Math.round(Math.cos(a) * 11) - (i % 3 ? 0 : 1), i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#36475A'); }
  const hand = (a, len, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); c.stroke(); };
  hand(hour / 12 * Math.PI * 2, 7, '#16263C', 2); hand(0, 10, '#16263C', 1.5);
  R(c, x - 1, y - 1, 2, 2, PAL.orange);
}
/** tablero de la oficina: pendientes y tiempo manual acumulado */
export function kpiBoard(c, x, y, w, h, t, pending, minutes, solved) {
  R(c, x - 2, y - 2, w + 4, h + 4, PAL.wallD); R(c, x, y, w, h, solved ? '#0F3A2E' : '#2A1E12');
  const col = solved ? PAL.green : PAL.amber;
  R(c, x, y, w, 11, col); tinyC(c, solved ? 'SOLICITUDES AL DIA' : 'SOLICITUDES PENDIENTES', x + w / 2, y + 3, '#1A1204');
  bigText(c, String(Math.max(0, Math.round(pending))), x + w / 2, y + 17, 3, solved ? '#BFFFE6' : (Math.floor(t * 2) % 2 ? '#FFE3B0' : PAL.amber));
  const hrs = Math.floor(minutes / 60), mins = Math.round(minutes % 60);
  tinyC(c, solved ? 'TIEMPO RECUPERADO' : 'TIEMPO MANUAL HOY', x + w / 2, y + h - 20, solved ? '#9FF0CF' : '#FFD08A');
  tinyC(c, hrs + ' H ' + String(mins).padStart(2, '0') + ' MIN', x + w / 2, y + h - 11, '#FFFFFF');
}

/* ------------------------------------------------------- sala de Pilot */
/** silla de la mesa vista de frente (fila norte): respaldo arriba, asiento debajo */
export function chairFront(c, x, y, part) {
  if (part !== 'seat') {
    shadow(c, x, y - 2, 15, 4, 0.22);
    R(c, x - 11, y - 10, 2, 10, PAL.frame); R(c, x + 9, y - 10, 2, 10, PAL.frame);
    box(c, x - 11, y - 40, 22, 19, PAL.chairD); R(c, x - 10, y - 39, 20, 3, '#3A7A84'); R(c, x - 10, y - 36, 20, 1, PAL.chairD);
  }
  if (part !== 'back') { box(c, x - 13, y - 22, 26, 12, PAL.chair); R(c, x - 12, y - 21, 24, 2, PAL.chairL); }
}
/** silla de la mesa vista desde atras (fila sur): el respaldo tapa a quien se sienta */
export function chairBack(c, x, y) {
  shadow(c, x, y - 2, 15, 4, 0.22);
  R(c, x - 11, y - 9, 2, 9, PAL.frame); R(c, x + 9, y - 9, 2, 9, PAL.frame);
  box(c, x - 13, y - 36, 26, 28, PAL.chair); R(c, x - 12, y - 35, 24, 4, PAL.chairL); R(c, x - 12, y - 12, 24, 3, PAL.chairD);
  R(c, x - 6, y - 26, 12, 1, PAL.chairD);
}
/** silla de perfil (mira hacia `face`: 1 derecha, -1 izquierda). back = parte del respaldo */
export function chairSide(c, x, y, face, part) {
  const bx = x - face * 13;
  if (part !== 'front') {
    shadow(c, x, y - 2, 16, 4, 0.24);
    box(c, bx - 3, y - 50, 7, 34, PAL.chairD); R(c, bx - 2, y - 49, 5, 3, '#3A7A84');
  }
  if (part !== 'back') {
    box(c, x - 15, y - 20, 30, 9, PAL.chair); R(c, x - 14, y - 19, 28, 2, PAL.chairL);
    R(c, x - 1, y - 11, 3, 9, PAL.frame); R(c, x - 9, y - 3, 19, 2, PAL.frame);
  }
}
export function conferenceTable(c, t, alert) {
  const { x, y, w, h } = TABLE, x0 = x - w / 2, y0 = y - h / 2, cut = 12;
  shadow(c, x, y + h / 2 + 18, w / 2 + 8, 12, 0.26);
  R(c, x0 + 40, y + h / 2 + 10, 10, 16, PAL.frame); R(c, x0 + w - 50, y + h / 2 + 10, 10, 16, PAL.frame);
  const oct = (inset, col) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x0 + cut + inset, y0 + inset); c.lineTo(x0 + w - cut - inset, y0 + inset); c.lineTo(x0 + w - inset, y0 + cut + inset);
    c.lineTo(x0 + w - inset, y0 + h + 12 - cut - inset); c.lineTo(x0 + w - cut - inset, y0 + h + 12 - inset); c.lineTo(x0 + cut + inset, y0 + h + 12 - inset);
    c.lineTo(x0 + inset, y0 + h + 12 - cut - inset); c.lineTo(x0 + inset, y0 + cut + inset); c.closePath(); c.fill();
  };
  oct(0, O); oct(2, PAL.woodD);
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); oct(2, PAL.wood); c.restore();
  R(c, x0 + 22, y0 + 8, w - 44, 1, PAL.woodL);
  for (let i = 0; i < 5; i++) R(c, x0 + 40 + i * 70, y0 + 22 + (i % 2) * 30, 34, 1, mix(PAL.wood, PAL.woodD, 0.25));
  // altavoz de conferencias, papeles, laptops y tazas
  box(c, x - 24, y - 6, 48, 12, '#3A4E62'); R(c, x - 20, y - 3, 40, 4, '#7FB6C8'); R(c, x - 2, y + 2, 4, 1, alert ? PAL.amber : PAL.green);
  R(c, x + 44, y + 6, 30, 10, '#F1E6C8'); R(c, x + 46, y + 9, 20, 1, '#C9BE9E'); R(c, x + 46, y + 12, 16, 1, '#C9BE9E');
  for (const [lx, ly] of [[x - 96, y0 + 8], [x + 96, y0 + 8], [x - 160, y0 + h - 30]]) {
    box(c, lx - 14, ly, 28, 18, '#C9D3DB'); R(c, lx - 12, ly + 2, 24, 10, alert ? '#7A5A20' : '#3E6A86'); R(c, lx - 10, ly + 4, 12, 1, alert ? PAL.amber : PAL.screenL);
  }
  for (const [cx2, cy2] of [[x - 40, y0 + 14], [x + 150, y0 + h - 22]]) { box(c, cx2 - 4, cy2, 8, 8, '#F4F6F8'); R(c, cx2 - 2, cy2 + 2, 4, 3, '#6B4A2E'); }
}
/** pantalla sobre pie al frente de la sala; content(c,x,y,w,h) */
export function standScreen(c, x, y, t, content) {
  shadow(c, x, y - 1, 22, 5);
  R(c, x - 2, y - 40, 4, 38, '#4A5A6A'); R(c, x - 14, y - 4, 28, 4, PAL.frame);
  wallScreen(c, x - 34, y - 92, 68, 52, content);
}
/** muro de vidrio sur de la sala de Pilot con su puerta corrediza (open 0..1) */
export function glassSouth(c, open, t, label) {
  const { x0, x1, y1, doorX, doorW } = PILOT, top = y1 - 44;
  const d0 = doorX - doorW / 2, d1 = doorX + doorW / 2;
  const pane = (a, b) => {
    c.fillStyle = 'rgba(84,147,180,.30)'; c.fillRect(a, top, b - a, 44);
    R(c, a, top, b - a, 2, PAL.frame); R(c, a, y1 - 3, b - a, 3, PAL.frame); R(c, a, top + 2, b - a, 1, 'rgba(255,255,255,.35)');
    for (let x = a + 18; x < b - 6; x += 46) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, top + 6, 4, 30); c.fillRect(x + 6, top + 10, 2, 22); }
  };
  pane(x0 - 6, d0); pane(d1, x1 + 6);
  for (let x = x0 - 6; x <= x1 + 6; x += 80) if (x < d0 - 4 || x > d1 + 4) R(c, x, top - 2, 4, 46, PAL.frame);
  // puerta: dos hojas que se deslizan hacia los lados
  const slide = Math.round(open * (doorW / 2 - 4));
  for (const s of [-1, 1]) {
    const px = s < 0 ? d0 - slide : doorX + slide;
    c.fillStyle = 'rgba(120,180,210,.42)'; c.fillRect(px, top + 2, doorW / 2, 40);
    R(c, px, top + 2, doorW / 2, 2, PAL.frame); R(c, px + (s < 0 ? doorW / 2 - 2 : 0), top + 2, 2, 40, PAL.frame);
    R(c, px + (s < 0 ? doorW / 2 - 6 : 4), top + 18, 2, 10, PAL.railL);
  }
  R(c, d0 - 4, top - 6, 4, 50, PAL.frame); R(c, d1, top - 6, 4, 50, PAL.frame); R(c, d0 - 4, top - 8, doorW + 8, 4, PAL.frame);
  // letrero sobre la puerta
  box(c, doorX - 26, top - 20, 52, 12, '#16263C', PAL.frame); tinyC(c, label, doorX, top - 17, open > 0.5 ? PAL.green : '#CFE6FF');
}
/** paredes laterales de vidrio (vistas desde arriba: una franja con postes) */
export function glassSide(c, x) {
  const { y0, y1 } = PILOT;
  c.fillStyle = 'rgba(84,147,180,.45)'; c.fillRect(x - 5, y0, 10, y1 - y0);
  R(c, x - 5, y0, 2, y1 - y0, PAL.frame); R(c, x + 3, y0, 2, y1 - y0, PAL.frame); R(c, x - 2, y0, 1, y1 - y0, 'rgba(255,255,255,.35)');
  for (let y = y0 + 40; y < y1; y += 96) R(c, x - 6, y, 12, 6, PAL.frame);
}

/* ------------------------------------------------------------ cubiculos */
/** isla de dos escritorios (vista superior como en la referencia). px,py = centro de la cubierta */
export function podDesk(c, px, py, t, o = {}) {
  const { w, h, face } = PODS.desk, x0 = px - w / 2, y0 = py - h / 2;
  shadow(c, px, y0 + h + face + 6, w / 2 + 6, 10, 0.3);
  box(c, x0, y0, w, h + face, PAL.desk);
  R(c, x0 + 2, y0 + 2, w - 4, 3, '#FFFFFF');
  R(c, x0 + 1, y0 + h, w - 2, face - 1, PAL.deskD); R(c, x0 + 6, y0 + h + 4, w / 2 - 10, 5, '#3E5266'); R(c, px + 4, y0 + h + 4, w / 2 - 10, 5, '#3E5266');
  // teclados, raton y bandejas
  for (const s of [-1, 1]) {
    const kx = px + s * 40;
    R(c, kx - 4, y0 + 16, 8, 30, '#6E8394'); R(c, kx - 3, y0 + 17, 6, 28, '#B7C8D4');
    R(c, kx - 4 + s * 2, y0 + 54, 7, 7, '#6E8394');
  }
  // monitores de canto a ambos lados del divisor
  for (const s of [-1, 1]) {
    const mx = px + s * 13 - 6;
    box(c, mx, y0 + 10, 12, 44, PAL.screen); R(c, mx + 2, y0 + 12, 8, 4, o.glow ? PAL.green : '#8FD8E0');
    if (o.glow || o.busy) R(c, mx + 3, y0 + 20 + Math.floor((t * 3 + s) % 6) * 4, 6, 2, o.glow ? '#9FF0CF' : '#C8EFF4');
  }
  // divisor de vidrio que sobresale
  R(c, px - 4, y0 - 12, 8, h + 8, PAL.frame); R(c, px - 3, y0 - 11, 6, h + 6, PAL.divider); R(c, px - 1, y0 - 11, 2, h + 6, '#D6F6FA');
  R(c, px - 4, y0 - 13, 8, 3, '#5E7C8A');
}
/** pila de papeles sobre el escritorio (n hojas) */
export function paperStack(c, x, y, n, t) {
  for (let i = 0; i < n; i++) {
    const dx = ((i * 37) % 5) - 2;
    R(c, x - 8 + dx, y - i * 2 - 2, 16, 2, i % 2 ? '#F4F6F8' : '#DDE3E8'); R(c, x - 8 + dx, y - i * 2 - 1, 16, 1, '#AAB6C0');
  }
}
/** estacion de automatizacion: escritorio con monitor grande de cara al jugador */
export function station(c, x, y, t, state) {
  shadow(c, x, y + 2, 84, 12, 0.3);
  box(c, x - 76, y - 58, 152, 46, PAL.desk); R(c, x - 74, y - 56, 148, 3, '#FFFFFF');
  box(c, x - 76, y - 13, 152, 13, PAL.deskD); R(c, x - 70, y - 9, 60, 5, '#3E5266'); R(c, x + 10, y - 9, 60, 5, '#3E5266');
  // teclado y taza
  R(c, x - 26, y - 26, 52, 9, '#6E8394'); R(c, x - 25, y - 25, 50, 7, '#B7C8D4');
  box(c, x + 44, y - 32, 10, 10, '#F4F6F8'); R(c, x + 46, y - 30, 6, 4, '#6B4A2E');
  // monitor grande
  const lit = state !== 'locked';
  R(c, x - 4, y - 66, 8, 14, '#4A5A6A'); R(c, x - 16, y - 54, 32, 4, '#3E5266');
  box(c, x - 42, y - 110, 84, 48, PAL.frame, '#0B1626');
  const sx = x - 38, sy = y - 106, sw = 76, sh = 40;
  R(c, sx, sy, sw, sh, lit ? '#0E2A48' : '#1B2836');
  if (lit) {
    if (state === 'solved') {
      R(c, sx, sy, sw, sh, '#0F4A36'); icon(c, 'check', x, sy + 16, PAL.green, 3); tinyC(c, 'FLUJO ACTIVO', x, sy + 30, '#BFFFE6');
    } else {
      // diagrama de flujo animado
      const k = Math.floor(t * 2) % 4;
      [[x - 10, sy + 5], [x - 10, sy + 15], [x - 10, sy + 25]].forEach(([bx, by], i) => R(c, bx, by, 20, 6, i === k ? PAL.orange : '#3E79B8'));
      R(c, x - 1, sy + 11, 2, 4, '#8FC3F0'); R(c, x - 1, sy + 21, 2, 4, '#8FC3F0');
      R(c, x - 26, sy + 33, 16, 5, '#3E79B8'); R(c, x + 10, sy + 33, 16, 5, '#3E79B8');
      R(c, x - 18, sy + 31, 36, 1, '#8FC3F0');
    }
  } else { R(c, sx + 4, sy + 4, 20, 2, '#2B3B4C'); }
  R(c, sx, sy, sw, 1, 'rgba(255,255,255,.25)');
  if (lit && state !== 'solved') { c.fillStyle = rgba(PAL.orange, 0.12 + 0.06 * Math.sin(t * 4)); c.fillRect(x - 60, y - 120, 120, 70); }
}

/* --------------------------------------------------------- mobiliario */
export function plant(c, x, y, t, big) {
  const s = big ? 1.25 : 1;
  shadow(c, x, y, 13 * s, 4);
  box(c, x - 9 * s, y - 14 * s, 18 * s, 14 * s, '#3A2A22', '#1A1210'); R(c, x - 8 * s, y - 13 * s, 16 * s, 2, '#5A4032');
  const sway = Math.round(Math.sin(t * 1.4 + x * 0.1));
  const leaves = [[-2, -38, 4, 26], [-10, -32, 4, 18], [6, -34, 4, 20], [-16, -24, 6, 8], [12, -24, 6, 8], [-6, -44, 3, 12], [3, -42, 3, 10], [-13, -30, 3, 8], [10, -30, 3, 8]];
  for (const [dx, dy, w, h] of leaves) R(c, x + dx * s + (dy < -33 ? sway : 0), y + (dy - 10) * s * 0.9, w, h * s, PAL.plantD);
  for (const [dx, dy, w, h] of leaves) R(c, x + dx * s + 1 + (dy < -33 ? sway : 0), y + (dy - 10) * s * 0.9, Math.max(1, w - 2), h * s - 2, PAL.plant);
  for (const [dx, dy] of [[-1, -46], [-9, -38], [7, -40], [4, -48]]) R(c, x + dx * s + sway, y + dy * s * 0.9, 2, 4, PAL.plantL);
}
export function copier(c, x, y, t, busy) {
  shadow(c, x, y, 34, 7);
  box(c, x - 30, y - 50, 60, 50, '#D7DEE3'); R(c, x - 28, y - 48, 56, 3, '#F2F5F7');
  box(c, x - 26, y - 64, 52, 16, '#C2CCD4'); R(c, x - 20, y - 60, 30, 4, '#3E5266'); R(c, x + 16, y - 60, 6, 4, busy && Math.floor(t * 4) % 2 ? PAL.green : '#7A8894');
  R(c, x - 24, y - 30, 48, 3, '#9AA8B4'); R(c, x - 24, y - 18, 48, 3, '#9AA8B4');
  if (busy) { const k = (t * 1.6) % 1; R(c, x - 12 + Math.round(k * 4), y - 46 + Math.round(k * 10), 24, 3, '#FFFFFF'); }
}
export function paperPallet(c, x, y, n) {
  shadow(c, x, y, 28, 5);
  R(c, x - 26, y - 6, 52, 6, '#8A6A44'); R(c, x - 26, y - 6, 52, 1, '#B08A5E');
  for (let i = 0; i < n; i++) { const w = 22; box(c, x - 24 + (i % 2) * 24, y - 18 - Math.floor(i / 2) * 12, w, 12, '#E9EEF2', '#7A8894'); R(c, x - 20 + (i % 2) * 24, y - 13 - Math.floor(i / 2) * 12, 14, 2, '#C2477A'); }
}
export function coffeeBar(c, x, y, t) {
  shadow(c, x, y, 76, 6);
  box(c, x - 72, y - 34, 144, 34, '#6B5040', '#2A1A12'); R(c, x - 70, y - 32, 140, 4, '#8A6A54');
  box(c, x - 50, y - 70, 34, 38, '#3A4552'); R(c, x - 46, y - 66, 26, 10, '#1B2530'); R(c, x - 44, y - 64, 6, 2, PAL.green);
  R(c, x - 40, y - 46, 14, 10, '#1B2530'); box(c, x - 37, y - 42, 8, 8, '#F4F6F8');
  if (Math.floor(t * 1.5) % 3 === 0) R(c, x - 34, y - 52 - Math.floor((t * 6) % 6), 2, 4, 'rgba(255,255,255,.6)');
  for (let i = 0; i < 4; i++) box(c, x + 6 + i * 12, y - 42, 9, 10, i % 2 ? '#F4F6F8' : PAL.orange);
  box(c, x + 56, y - 76, 18, 44, '#C9E4F2'); R(c, x + 58, y - 74, 14, 16, '#7FC0E2');
}
export function waterCooler(c, x, y) {
  shadow(c, x, y, 12, 4);
  box(c, x - 10, y - 34, 20, 34, '#E4E9EC'); box(c, x - 8, y - 56, 16, 24, '#8FD0F0'); R(c, x - 6, y - 54, 4, 18, '#C8EEFF'); R(c, x - 2, y - 26, 4, 4, '#3E79B8');
}
/** bocadillo sobre un personaje con un icono */
export function bubble(c, x, y, ic, col = '#FFFFFF', bg = '#16263C', pulse = 0) {
  const w = 18, h = 16, bx = Math.round(x - w / 2), by = Math.round(y - h - pulse);
  R(c, bx + 1, by, w - 2, h, bg); R(c, bx, by + 1, w, h - 2, bg); R(c, bx + w / 2 - 2, by + h, 4, 3, bg); R(c, bx + w / 2 - 1, by + h + 3, 2, 1, bg);
  R(c, bx + 2, by + 1, w - 4, h - 2, mix(bg, '#FFFFFF', 0.12));
  icon(c, ic, x, by + h / 2, col, 1);
}
export function badge(c, x, y, n, col = PAL.red) {
  const s = String(n), w = Math.max(9, s.length * 4 + 4);
  R(c, x - w / 2, y, w, 9, '#16263C'); R(c, x - w / 2 + 1, y + 1, w - 2, 7, col); tiny(c, s, x - (s.length * 4 - 1) / 2, y + 2, '#FFFFFF');
}
