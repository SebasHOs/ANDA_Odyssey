/* ============================================================================
   OBJETOS DEL ESCENARIO (dibujo inmediato)
   Cada funcion pinta un objeto con su base centrada en (x, y) en coordenadas
   de mundo. No guardan estado: reciben lo que necesitan para animarse.
   ========================================================================== */

import { PAL } from '../config.js';
import { R, bevel, mix, rgba, tiny, tinyC, tinyW, icon } from './pix.js';

export function shadow(c, x, y, w, a = 0.32) {
  c.fillStyle = 'rgba(3,6,12,' + a + ')';
  c.beginPath(); c.ellipse(Math.round(x), Math.round(y), w, w * 0.36, 0, 0, 7); c.fill();
}
/* disco y elipse punteada con pixeles enteros (sin suavizado) */
export function disc(c, cx, cy, r, col) {
  c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); c.fillRect(cx - w, cy + dy, w * 2, 1); }
}
export function dashRing(c, cx, cy, rx, ry, col, phase, n, size = 2, len = 0.5) {
  c.fillStyle = col;
  const steps = Math.max(24, Math.round((rx + ry) * 1.6));
  for (let i = 0; i < steps; i++) {
    const a = i / steps * Math.PI * 2;
    if ((((a + phase) * n / (Math.PI * 2)) % 1 + 1) % 1 > len) continue;
    c.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), size, size);
  }
}

/* los rotulos se dibujan al doble cuando la vista no esta ampliada (telefonos), para que se lean */
let LABEL = 1;
export const setLabelScale = s => { LABEL = s; };
export const getLabelScale = () => LABEL;
/* etiqueta flotante sobre un objeto (crece hacia arriba desde y) */
export function tag(c, txt, x, y, col = '#DDF0FF', bg = 'rgba(4,10,20,.82)') {
  const sc = LABEL, w = tinyW(txt, sc) + 6 * sc, h = 5 * sc + 3, top = y + 7 - h;
  R(c, x - w / 2, top, w, h, bg);
  tinyC(c, txt, x, top + 2, col, sc);
}

/* ---------------------------------------------------------------- maquinas */
/** o: { w, h, color, icon, label, on, lamp:'off'|'idle'|'ok'|'bad'|'work', t, shake } */
export function machine(c, x, y, o) {
  const w = o.w || 56, h = o.h || 48, t = o.t || 0;
  const x0 = Math.round(x - w / 2) + (o.shake ? Math.round(Math.sin(t * 70) * 1.2) : 0), y0 = Math.round(y - h);
  shadow(c, x, y + 1, w * 0.56, 0.38);
  bevel(c, x0, y0 + 12, w, h - 12, '#3A5886', '#7FA2D6', '#22365A');           // frente
  R(c, x0 + 3, y - 9, w - 6, 6, '#22365A');
  for (let i = x0 + 6; i < x0 + w - 8; i += 5) R(c, i, y - 8, 2, 4, '#16263F');
  bevel(c, x0 + 2, y0, w - 4, 15, '#4F72A8', '#9BBBE6', '#2C446E');            // tapa (vista superior)
  R(c, x0 + 6, y0 + 3, w - 22, 2, '#3A5886'); R(c, x0 + 6, y0 + 7, w - 22, 2, '#3A5886');
  const col = o.on ? o.color : mix(o.color, '#4A5C80', 0.7);
  bevel(c, x0 + 6, y0 + 17, w - 12, 19, mix(col, '#04101F', 0.5), mix(col, '#FFFFFF', 0.3), mix(col, '#000000', 0.55));
  if (o.on) R(c, x0 + 7, y0 + 18 + Math.floor((t * 14) % 17), w - 14, 1, rgba('#FFFFFF', 0.12));
  icon(c, o.icon, x0 + w / 2, y0 + 26, o.on ? '#FFFFFF' : '#C3D2EA', 1);
  // piloto de estado
  const blink = Math.floor(t * 6) % 2 === 0;
  const lamp = o.lamp === 'ok' ? PAL.green : o.lamp === 'bad' ? (blink ? PAL.red : '#5A1418')
    : o.lamp === 'work' ? (blink ? PAL.cyan : '#1E7FA6') : o.lamp === 'idle' ? '#3AA6D4' : '#56658A';
  R(c, x0 + w - 11, y0 + 3, 6, 6, '#070C14'); R(c, x0 + w - 10, y0 + 4, 4, 4, lamp); R(c, x0 + w - 10, y0 + 4, 1, 1, '#FFFFFF');
  if (o.label) tag(c, o.label, x, y0 - 10, o.on ? '#E6F5FF' : '#C3D2EA');
}

/* compuerta de clasificacion: brazo desviador sobre la banda */
export function gate(c, x, y, o) {
  const on = o.on;
  shadow(c, x, y + 14, 26, 0.3);
  bevel(c, x - 22, y - 30, 44, 20, '#3F5E8C', '#86A8DA', '#243A5E');
  bevel(c, x - 20, y - 46, 40, 18, '#4F72A8', '#9BBBE6', '#2C446E');
  const col = on ? PAL.cyan : '#56709A';
  R(c, x - 14, y - 42, 28, 10, '#14243C');
  icon(c, o.icon || 'quest', x, y - 37, o.icon ? '#FFFFFF' : '#56708F', 1);
  R(c, x - 22, y - 12, 4, 26, '#33497A'); R(c, x + 18, y - 12, 4, 26, '#33497A');   // patas a ambos lados de la banda
  // brazo que apunta a la salida activa del "SI"
  const a = o.arm === 1 ? -Math.PI / 2 : 0;
  c.fillStyle = col;
  for (let i = 4; i < 20; i += 2) c.fillRect(Math.round(x + Math.cos(a) * i) - 1, Math.round(y + Math.sin(a) * i) - 1, 3, 3);
  R(c, x - 2, y - 2, 5, 5, '#DDF0FF');
  if (o.label) tag(c, o.label, x, y - 58, '#E6F5FF');
}

export function bin(c, x, y, o) {
  shadow(c, x, y + 1, 24, 0.35);
  bevel(c, x - 20, y - 34, 40, 34, mix(o.color, '#283E62', 0.55), mix(o.color, '#FFFFFF', 0.2), '#1C2E4C');
  R(c, x - 16, y - 40, 32, 8, '#1C2E4C'); R(c, x - 14, y - 39, 28, 5, '#02050A');
  hazardBand(c, x - 20, y - 8, 40, 4);
  icon(c, o.icon, x, y - 21, '#FFFFFF', 1);
  if (o.label) tag(c, o.label, x, y - 52, '#E6F5FF');
}
function hazardBand(c, x, y, w, h) {
  for (let i = 0; i < w; i += 6) R(c, x + i, y, 3, h, (i / 6) % 2 ? '#2B3A52' : '#E8B62C');
}

/* --------------------------------------------- objetos que se cargan */
/** modulo de automatizacion (caja con icono) */
export function crate(c, x, y, o) {
  const col = o.color || PAL.corp;
  shadow(c, x, y + 1, 17, 0.35);
  bevel(c, x - 16, y - 22, 32, 22, '#45618E', '#93B3DE', '#283E62');
  bevel(c, x - 15, y - 31, 30, 12, mix(col, '#0A1422', 0.3), mix(col, '#FFFFFF', 0.4), mix(col, '#000000', 0.5));
  R(c, x - 16, y - 12, 32, 2, mix(col, '#000000', 0.2));
  R(c, x - 13, y - 8, 4, 4, '#22365A'); R(c, x + 9, y - 8, 4, 4, '#22365A');
  icon(c, o.icon, x, y - 25, '#FFFFFF', 1);
  if (o.glow) { c.strokeStyle = rgba('#FFFFFF', 0.5 + 0.4 * Math.sin((o.t || 0) * 8)); c.lineWidth = 1; c.strokeRect(Math.round(x) - 17.5, Math.round(y) - 32.5, 35, 34); }
}
/** chip de instruccion */
export function chip(c, x, y, o) {
  const col = o.color || PAL.violet;
  shadow(c, x, y + 1, 12, 0.3);
  for (let i = -9; i <= 9; i += 4) { R(c, x + i, y - 2, 2, 3, '#C9B26A'); R(c, x + i, y - 16, 2, 3, '#C9B26A'); }
  bevel(c, x - 12, y - 14, 24, 12, '#101826', '#3C4D69', '#05080E');
  R(c, x - 12, y - 14, 5, 12, col); R(c, x - 12, y - 14, 5, 1, mix(col, '#FFFFFF', 0.5));
  tiny(c, o.code || '', x - 5, y - 11, '#E6F5FF');
  if (o.glow) { c.strokeStyle = rgba('#FFFFFF', 0.5 + 0.4 * Math.sin((o.t || 0) * 8)); c.lineWidth = 1; c.strokeRect(Math.round(x) - 13.5, Math.round(y) - 17.5, 27, 19); }
}
const PACKET = {
  mail: [PAL.corp, 'mail'], ticket: [PAL.orange, 'ticket'], report: ['#22B07A', 'doc'], task: [PAL.violet, 'task'],
  normal: [PAL.corp, 'doc'], urgent: [PAL.orange, 'bang'], incomplete: ['#7A8798', 'quest'], dup: ['#E0489A', 'cross'],
  demo: [PAL.cyan, 'star']
};
/** paquete de informacion. heat (0..1) = cuanto lleva atascado */
export function packet(c, x, y, kind, t = 0, heat = 0) {
  const p = PACKET[kind] || PACKET.normal;
  let col = heat > 0 ? mix(p[0], PAL.red, Math.min(1, heat)) : p[0];
  if (kind === 'dup' && Math.floor(t * 10) % 2) col = '#FF8AC4';
  const jx = heat > 0.5 ? Math.round(Math.sin(t * 50) * 1) : 0;
  x = Math.round(x) + jx; y = Math.round(y);
  c.fillStyle = 'rgba(3,6,12,.35)'; c.fillRect(x - 8, y - 1, 17, 3);
  bevel(c, x - 9, y - 14, 18, 13, col, mix(col, '#FFFFFF', 0.45), mix(col, '#000000', 0.5));
  R(c, x - 9, y - 16, 8, 3, mix(col, '#FFFFFF', 0.25));                         // pestana de carpeta
  icon(c, p[1], x, y - 7, '#FFFFFF', 1);
}

/* ------------------------------------------------- zocalos y mandos */
/** zocalo en el suelo donde encaja un modulo o chip */
export function socket(c, x, y, o) {
  const w = o.w || 40, h = o.h || 24, col = o.color || PAL.cyan, t = o.t || 0;
  const x0 = Math.round(x - w / 2), y0 = Math.round(y - h + 4);
  R(c, x0, y0, w, h, '#1C2E4C'); R(c, x0 + 2, y0 + 2, w - 4, h - 4, o.filled ? mix(col, '#1C2E4C', 0.75) : '#253A5E');
  const a = o.filled ? 0.9 : o.active ? 0.45 + 0.4 * Math.sin(t * 5) : 0.18;
  c.fillStyle = rgba(col, a);
  for (let i = 0; i < w; i += 6) { c.fillRect(x0 + i, y0, 3, 1); c.fillRect(x0 + i, y0 + h - 1, 3, 1); }
  for (let i = 0; i < h; i += 6) { c.fillRect(x0, y0 + i, 1, 3); c.fillRect(x0 + w - 1, y0 + i, 1, 3); }
  if (o.label) tinyC(c, o.label, x, y0 + h + 3, rgba(col, o.active || o.filled ? 0.95 : 0.5), LABEL);
  if (o.bad) { c.fillStyle = rgba(PAL.red, 0.35 + 0.3 * Math.sin(t * 12)); c.fillRect(x0, y0, w, h); }
}
export function lever(c, x, y, o) {
  const col = o.color || PAL.orange;
  shadow(c, x, y + 1, 12, 0.3);
  bevel(c, x - 11, y - 12, 22, 12, '#3F5E8C', '#86A8DA', '#243A5E');
  R(c, x - 7, y - 9, 14, 3, '#14243C');
  const dx = o.on ? 6 : -6;
  for (let i = 0; i < 14; i++) R(c, x + Math.round(dx * i / 14) - 1, y - 9 - i, 2, 1, '#B9C6D8');
  disc(c, x + dx, y - 25, 3, col); R(c, x + dx - 1, y - 27, 1, 1, '#FFFFFF');
  R(c, x - 9, y - 3, 3, 2, o.on ? PAL.green : '#56658A'); R(c, x + 6, y - 3, 3, 2, o.on ? '#2E7A5A' : PAL.red);
}
/** consola de control (inicio de desafio / ejecutar prueba) */
export function consoleDesk(c, x, y, o) {
  const t = o.t || 0, col = o.color || PAL.cyan;
  shadow(c, x, y + 1, 18, 0.35);
  bevel(c, x - 15, y - 20, 30, 20, '#3A5886', '#7FA2D6', '#22365A');
  bevel(c, x - 17, y - 34, 34, 17, '#253A5E', '#7FA2D6', '#16263F');
  R(c, x - 15, y - 32, 30, 13, o.on ? mix(col, '#03101E', 0.55) : '#14243C');
  if (o.on) {
    for (let i = 0; i < 3; i++) R(c, x - 12, y - 30 + i * 4, 8 + ((Math.floor(t * 3) + i * 5) % 14), 1, rgba('#FFFFFF', 0.7));
    R(c, x + 8, y - 22, 4, 2, Math.floor(t * 2) % 2 ? '#FFFFFF' : col);
  }
  R(c, x - 10, y - 14, 4, 3, PAL.orange); R(c, x - 4, y - 14, 4, 3, o.on ? PAL.green : '#234'); R(c, x + 2, y - 14, 4, 3, '#31507C');
  if (o.label) tag(c, o.label, x, y - 46, '#E6F5FF');
}

/* --------------------------------------------------------- robot ANDA */
export { anda, andaPortrait, andaMascot } from './anda.js';

/* ------------------------------------------------- nucleo energetico */
export function core(c, x, y, t, power, charge) {
  x = Math.round(x); y = Math.round(y);
  const on = power > 0.02, cy = y - 46;
  shadow(c, x, y + 4, 78, 0.45);
  // plataforma
  c.fillStyle = '#22365A'; c.beginPath(); c.ellipse(x, y - 4, 70, 26, 0, 0, 7); c.fill();
  c.fillStyle = '#3A5886'; c.beginPath(); c.ellipse(x, y - 8, 64, 22, 0, 0, 7); c.fill();
  dashRing(c, x, y - 8, 60, 20, on ? rgba(PAL.cyan, 0.9) : '#56658A', t * (0.4 + power * 1.6), 16, 2, 0.5);
  // carga: segmentos que se encienden con cada paquete procesado
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a = -Math.PI / 2 + i / segs * Math.PI * 2;
    R(c, x + Math.cos(a) * 50 - 1, y - 8 + Math.sin(a) * 16 - 1, 3, 3, i < charge * segs ? PAL.green : '#3A5384');
  }
  // columnas
  for (const dx of [-34, 34]) { bevel(c, x + dx - 5, cy - 34, 10, 70, '#3A5886', '#7FA2D6', '#22365A'); R(c, x + dx - 2, cy - 30, 4, 62, on ? rgba(PAL.cyan, 0.5 + 0.3 * Math.sin(t * 6 + dx)) : '#3A5384'); }
  bevel(c, x - 40, cy - 44, 80, 12, '#4F72A8', '#9BBBE6', '#2C446E'); bevel(c, x - 40, cy + 32, 80, 10, '#3A5886', '#7FA2D6', '#22365A');
  // esfera
  const pul = on ? 0.5 + 0.5 * Math.sin(t * (2 + power * 5)) : 0.3 + 0.3 * Math.sin(t * 9) * Math.sin(t * 2.3);
  if (on) { const g = c.createRadialGradient(x, cy, 4, x, cy, 60 + pul * 14); g.addColorStop(0, rgba(PAL.cyan, 0.45 * power)); g.addColorStop(1, rgba(PAL.cyan, 0)); c.fillStyle = g; c.fillRect(x - 80, cy - 80, 160, 160); }
  disc(c, x, cy, 24, on ? mix('#1E7FA6', PAL.cyan, 0.4 + 0.4 * pul) : '#33497A');
  disc(c, x, cy, 17, on ? mix(PAL.cyan, '#FFFFFF', 0.25 + 0.4 * pul) : mix('#56658A', PAL.orange, Math.max(0, pul)));
  disc(c, x - 5, cy - 6, 5, on ? '#FFFFFF' : '#A9C0E6');
  const sp = t * (0.3 + power * 2.4);
  dashRing(c, x, cy, 32, 12, on ? '#DFF8FF' : '#6F88B8', sp, 6, 2, 0.6);
  dashRing(c, x, cy, 14, 34, on ? PAL.orange : '#6F88B8', -sp * 1.3, 5, 2, 0.5);
  dashRing(c, x, cy, 38, 30, on ? rgba(PAL.cyan, 0.8) : '#4A6898', sp * 0.6, 10, 2, 0.4);
}

/* ------------------------------------------------- puertas y ascensor */
/** puerta industrial en el muro norte: cx = centro del hueco, y = base del muro. open 0..1 */
export function door(c, cx, y, open, unlocked, t) {
  const w = 96, x0 = cx - w / 2, top = y - 96;
  const pw = Math.round(40 * (1 - open));
  for (const side of [0, 1]) {
    if (pw <= 0) break;
    const px = side ? x0 + w - 8 - pw : x0 + 8;
    bevel(c, px, top + 14, pw, 82, '#4A6898', '#8DAEDE', '#2A4068');
    c.save(); c.beginPath(); c.rect(px, top + 14, pw, 82); c.clip();
    for (let i = 0; i < 6; i++) { R(c, x0 + 8 + (side ? 40 : 0) + 4, top + 22 + i * 13, 32, 2, '#33497A'); }
    hazardBand(c, x0 + 8 + (side ? 40 : 0), y - 12, 40, 6);
    R(c, side ? x0 + 48 : x0 + 46, top + 14, 2, 82, '#1C2E4C');
    R(c, x0 + (side ? 54 : 34), top + 50, 8, 10, unlocked ? PAL.green : '#FFB030');
    c.restore();
  }
  // marco y dintel con testigo
  bevel(c, x0, top, 8, 96, '#33497A', '#7FA2D6', '#1C2E4C'); bevel(c, x0 + w - 8, top, 8, 96, '#33497A', '#7FA2D6', '#1C2E4C');
  bevel(c, x0 - 4, top - 4, w + 8, 18, '#3A5886', '#86A8DA', '#22365A');
  const col = unlocked ? PAL.green : (Math.floor(t * 2) % 2 ? '#FFB030' : '#9A6A1E');
  for (let i = 0; i < 7; i++) R(c, x0 + 10 + i * 12, top + 2, 6, 5, i === Math.floor(t * 8) % 7 && unlocked ? '#FFFFFF' : col);
}
export function elevator(c, x, y, t, lit) {
  bevel(c, x - 56, y - 66, 112, 70, '#33497A', '#6F92C4', '#1C2E4C');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) R(c, x - 50 + j * 12, y - 60 + i * 13, 8, 9, (i + j) & 1 ? '#3A5886' : '#3A5384');
  hazardBand(c, x - 56, y - 2, 112, 5); hazardBand(c, x - 56, y - 66, 112, 4);
  for (const dx of [-56, 52]) { R(c, x + dx, y - 150, 4, 150, '#5A76A2'); R(c, x + dx, y - 150, 1, 150, '#9BBBE6'); }
  bevel(c, x - 60, y - 158, 120, 12, '#3A5886', '#86A8DA', '#22365A');
  for (let i = 0; i < 5; i++) R(c, x - 48 + i * 22, y - 155, 12, 5, lit && (Math.floor(t * 4) % 5 === i) ? PAL.cyan : '#2C5072');
}

/* ----------------------------------------------------------- decorado */
export function server(c, x, y, t, on) {
  shadow(c, x, y + 1, 20, 0.35);
  bevel(c, x - 18, y - 62, 36, 62, '#2C446E', '#6E90C4', '#1C2E4C');
  for (let i = 0; i < 7; i++) {
    R(c, x - 15, y - 58 + i * 8, 30, 6, '#1A2A46');
    for (let j = 0; j < 4; j++) {
      const lit = on && ((Math.floor(t * (3 + j)) + i * 3 + j * 7) % 5 < 2);
      R(c, x - 13 + j * 4, y - 56 + i * 8, 2, 2, lit ? (j === 3 ? PAL.orange : PAL.green) : on ? '#2E7A5A' : (i === 0 && j === 0 && Math.floor(t * 2) % 2 ? PAL.red : '#3A4F74'));
    }
    R(c, x + 5, y - 56 + i * 8, 8, 2, '#3A5886');
  }
}
export function barrel(c, x, y, col = PAL.corp) {
  shadow(c, x, y + 1, 12, 0.35);
  bevel(c, x - 10, y - 26, 20, 26, mix(col, '#283E62', 0.5), mix(col, '#FFFFFF', 0.2), '#1C2E4C');
  R(c, x - 10, y - 20, 20, 2, '#1C2E4C'); R(c, x - 10, y - 9, 20, 2, '#1C2E4C');
  c.fillStyle = mix(col, '#FFFFFF', 0.1); c.beginPath(); c.ellipse(x, y - 26, 10, 4, 0, 0, 7); c.fill();
  R(c, x - 3, y - 27, 4, 2, '#1C2E4C');
}
export function pallet(c, x, y, n = 2) {
  shadow(c, x, y + 1, 24, 0.3);
  R(c, x - 22, y - 6, 44, 6, '#4A3A2A'); R(c, x - 22, y - 6, 44, 1, '#6A5640');
  for (let i = 0; i < n; i++) { const bx = x - 20 + i * 21, h = 18 + (i * 7) % 9; bevel(c, bx, y - 6 - h, 19, h, '#6C5B45', '#93806A', '#3A2E22'); R(c, bx + 3, y - h, 13, 2, '#E8B62C'); }
}
export function desk(c, x, y, t, on) {
  shadow(c, x, y + 1, 32, 0.3);
  bevel(c, x - 34, y - 22, 68, 22, '#45618E', '#86A8DA', '#253A5E'); bevel(c, x - 36, y - 28, 72, 8, '#5B79AE', '#A4C2EA', '#33497A');
  bevel(c, x - 22, y - 50, 26, 20, '#1A2A46', '#7FA2D6', '#16263F');
  R(c, x - 20, y - 48, 22, 16, on ? '#0B3550' : '#14243C');
  if (on) for (let i = 0; i < 4; i++) R(c, x - 18, y - 46 + i * 4, 6 + ((Math.floor(t * 2) + i * 5) % 12), 1, PAL.cyan);
  R(c, x - 11, y - 30, 4, 3, '#7FA2D6'); R(c, x + 10, y - 36, 14, 7, '#253A5E'); R(c, x + 12, y - 34, 3, 3, on ? PAL.green : '#234');
}
export function shelf(c, x, y) {
  shadow(c, x, y + 1, 26, 0.3);
  bevel(c, x - 26, y - 56, 52, 56, '#33497A', '#6F92C4', '#1C2E4C');
  for (let i = 0; i < 3; i++) {
    R(c, x - 23, y - 52 + i * 18, 46, 14, '#1A2A46');
    for (let j = 0; j < 4; j++) R(c, x - 21 + j * 11, y - 47 + i * 18 + ((i + j) % 2) * 2, 9, 9 - ((i + j) % 2) * 2, [PAL.corp, '#6C5B45', PAL.orange, '#6F92C4'][(i * 2 + j) % 4]);
  }
}
/** terminal de IA del laboratorio (gran maquina contra el muro) */
export function aiTerminal(c, x, y, t, state) {
  const on = state !== 'off';
  shadow(c, x, y + 1, 84, 0.4);
  bevel(c, x - 80, y - 40, 160, 40, '#3D5290', '#8C9EDC', '#232F5C');
  bevel(c, x - 84, y - 52, 168, 14, '#566AAE', '#A6B6EE', '#2C3A6C');
  bevel(c, x - 70, y - 112, 140, 62, '#1A2248', '#8C9EDC', '#141A38');
  R(c, x - 66, y - 108, 132, 54, on ? '#1C2466' : '#161C3A');
  if (on) {
    const col = state === 'ok' ? PAL.green : state === 'bad' ? PAL.red : PAL.violet;
    for (let i = 0; i < 9; i++) { const h = 6 + Math.abs(Math.sin(t * (state === 'work' ? 9 : 2) + i * 1.3)) * (state === 'work' ? 30 : 12); R(c, x - 58 + i * 13, y - 62 - h, 9, h, rgba(col, 0.85)); }
    tinyC(c, 'COPILOT SIM', x, y - 104, rgba('#FFFFFF', 0.8));
    disc(c, x, y - 84, 9, rgba(col, 0.35)); disc(c, x, y - 84, 5 + Math.round(Math.sin(t * 5)), col);
  }
  for (let i = 0; i < 10; i++) R(c, x - 72 + i * 15, y - 33, 9, 4, on && Math.floor(t * 4 + i) % 3 ? PAL.cyan : '#34427A');
  R(c, x - 76, y - 22, 152, 3, '#1C2650'); for (let i = 0; i < 24; i++) R(c, x - 72 + i * 6, y - 14, 3, 8, '#1C2650');
}
/* planta en maceta: da vida a las salas */
export function plant(c, x, y, t) {
  shadow(c, x, y + 1, 11, 0.28);
  bevel(c, x - 8, y - 12, 16, 12, '#E9EEF6', '#FFFFFF', '#AEB9CC'); R(c, x - 9, y - 14, 18, 3, '#F6F9FD'); R(c, x - 6, y - 13, 12, 1, '#6B4A2E');
  const sway = Math.round(Math.sin(t * 1.3 + x) * 1);
  const leaf = (dx, dy, w, h, col) => { R(c, x + dx + (dy < -30 ? sway : 0), y + dy, w, h, col); };
  for (const [dx, dy, w, h] of [[-2, -34, 4, 22], [-8, -28, 5, 14], [4, -30, 5, 16], [-12, -22, 5, 8], [8, -22, 5, 8], [-4, -40, 3, 8], [2, -38, 3, 6]]) leaf(dx, dy, w, h, '#2FA36B');
  for (const [dx, dy, w, h] of [[-1, -34, 2, 20], [-7, -27, 2, 10], [5, -29, 2, 12], [-11, -21, 2, 5], [9, -21, 2, 5]]) leaf(dx, dy, w, h, '#5FD39A');
}
/* farol del muro (ambar mientras la zona espera, cian al restaurarla) y su halo */
export function beacon(c, x, y, t, power) {
  R(c, x - 5, y, 10, 4, '#1C2E4C');
  const col = power > 0.5 ? PAL.cyan : '#FFB030';
  const on = power > 0.5 ? true : Math.sin(t * 2.2 + x) > -0.6;
  bevel(c, x - 4, y - 8, 8, 8, on ? col : mix(col, '#101010', 0.7), '#FFFFFF', mix(col, '#000000', 0.5));
}
