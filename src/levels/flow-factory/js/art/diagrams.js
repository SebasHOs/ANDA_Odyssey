/* ============================================================================
   ESQUEMAS DE LAS MISIONES
   Dibujo pequeno que acompana a la tarjeta de cada desafio. Usa los mismos
   objetos que el jugador vera en la sala, para que los reconozca despues.
   Ninguno muestra la solucion: solo la mecanica.
   ========================================================================== */

import { PAL } from '../config.js';
import { R, tinyC, icon } from './pix.js';
import * as P from './props.js';

export const DIAGRAM = { w: 248, h: 76 };

function arrow(c, x, y, col = '#FFFFFF') {
  R(c, x - 7, y - 1, 10, 3, col);
  for (let i = 0; i < 5; i++) R(c, x + 3 + i, y - 4 + i, 1, 9 - i * 2, col);
}
function mark(c, x, y, ok) {
  R(c, x - 7, y - 7, 15, 15, ok ? '#0E5A3C' : '#6A1A1E');
  icon(c, ok ? 'check' : 'cross', x, y, ok ? PAL.green : '#FF9A9A', 1);
}
const text = (c, t, x, y, col = '#DCEBFF') => tinyC(c, t, x, y, col, 1);

const DRAW = {
  /* 1 · el paquete va a la estacion de su mismo icono */
  1(c, t) {
    P.packet(c, 22, 44, 'mail', t); arrow(c, 46, 36); P.machine(c, 86, 62, { icon: 'mail', color: PAL.corp, on: true, lamp: 'ok', t }); mark(c, 46, 16, true);
    P.packet(c, 150, 44, 'ticket', t); arrow(c, 174, 36); P.machine(c, 214, 62, { icon: 'mail', color: PAL.corp, on: true, lamp: 'bad', t }); mark(c, 174, 16, false);
    text(c, 'MISMO ICONO', 46, 66, '#9FF0CF'); text(c, 'OTRO ICONO', 172, 66, '#FFB9B9');
  },
  /* 2 · disparador + acciones en fila y palanca de prueba */
  2(c, t) {
    const xs = [30, 82, 134, 186];
    xs.forEach((x, i) => {
      P.socket(c, x, 48, { w: 40, color: i ? PAL.cyan : PAL.orange, filled: true, t });
      P.crate(c, x, 46, { icon: i ? 'gear' : 'bolt', color: i ? '#2F8FD8' : PAL.orange });
      if (i) arrow(c, x - 26, 30, '#BFEFFF');
      text(c, i ? 'ACCION' : 'DISPARADOR', x + (i ? 0 : 4), 60, i ? '#BFEFFF' : '#FFD2A6');
    });
    P.lever(c, 228, 50, { on: Math.floor(t * 1.2) % 2 === 0 }); text(c, 'PROBAR', 226, 60, '#FFD2A6');
  },
  /* 3 · una compuerta pregunta y manda el SI por un lado y el NO por otro */
  3(c, t) {
    P.packet(c, 22, 52, 'urgent', t); arrow(c, 46, 44);
    R(c, 60, 40, 150, 10, '#1F2E46'); R(c, 84, 8, 10, 40, '#1F2E46');
    P.gate(c, 90, 46, { on: true, icon: 'quest', arm: Math.floor(t * 0.8) % 2 });
    const flip = Math.floor(t * 0.8) % 2;
    P.tag(c, flip ? 'SI' : 'NO', 118, 12, flip ? PAL.green : '#FFB0B0'); P.tag(c, flip ? 'NO' : 'SI', 150, 38, flip ? '#FFB0B0' : PAL.green);
    arrow(c, 170, 44, '#BFEFFF');
    P.lever(c, 216, 56, { on: !flip, color: PAL.cyan }); text(c, 'LA PALANCA', 206, 60, '#BFEFFF'); text(c, 'CAMBIA EL SI', 204, 67, '#BFEFFF');
  },
  /* 4 · chip preciso frente a chip ambiguo */
  4(c, t) {
    P.chip(c, 40, 34, { color: PAL.orange, code: 'OBJ' }); mark(c, 40, 46, true); text(c, 'PRECISO', 40, 60, '#9FF0CF');
    P.chip(c, 104, 34, { color: PAL.orange, code: 'OBJ' }); mark(c, 104, 46, false); text(c, 'AMBIGUO', 104, 60, '#FFB9B9');
    arrow(c, 150, 30);
    P.socket(c, 204, 40, { w: 46, color: PAL.orange, active: true, t }); text(c, 'OBJETIVO', 204, 50, '#FFD2A6'); text(c, 'SU ZOCALO', 204, 60, '#DCEBFF');
  },
  /* 5 · una estacion falla, se repara y vuelve a funcionar */
  5(c, t) {
    P.machine(c, 44, 64, { icon: 'list', color: '#D8577F', on: true, lamp: 'bad', t, shake: true });
    P.tag(c, '!', 44, 0, '#FFFFFF', Math.floor(t * 5) % 2 ? PAL.red : '#7A1A1E');
    arrow(c, 100, 38); R(c, 114, 28, 22, 20, PAL.orange); R(c, 116, 30, 18, 16, '#1A0E02'); tinyC(c, 'E', 125, 33, PAL.orange, 2); arrow(c, 156, 38);
    P.machine(c, 206, 64, { icon: 'list', color: '#D8577F', on: true, lamp: 'ok', t });
    text(c, 'FALLO', 44, 68, '#FFB9B9'); text(c, 'REPARAR', 126, 54, '#FFD2A6'); text(c, 'EN MARCHA', 206, 68, '#9FF0CF');
  }
};

/** dibuja el esquema de la mision `id` en un lienzo de DIAGRAM.w x DIAGRAM.h */
export function drawMission(c, id, t) {
  c.clearRect(0, 0, DIAGRAM.w, DIAGRAM.h);
  const scale = P.getLabelScale(); P.setLabelScale(1);            // los rotulos del esquema van siempre a tamano normal
  const fn = DRAW[id]; if (fn) fn(c, t);
  P.setLabelScale(scale);
}
