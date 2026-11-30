/* Parametros de juego: fisica, camara, zoom y tabla de direcciones.
   Ajustar el "feel" del juego es cambiar numeros en este archivo. */

import { SPR_W, SPR_H, GROUND } from '../characters/rig/constants.js';

export const CFG = {
  TILE: 32,
  MAP_W: 58, MAP_H: 44,
  SPR_W: SPR_W, SPR_H: SPR_H,
  FOOT: GROUND,            // linea de suelo dentro del sprite
  WALK: 74.8, RUN: 145.2,    // px/s al caminar y correr, con teclado o joystick
  ACCEL: 620, FRICTION: 760,
  JUMP_V: 190, GRAVITY: 560,
  ZOOM_MIN: 1, ZOOM_MAX: 4, ZOOM_DEF: 2,
  CAM_LERP: 7.2,
  BODY: { w: 22, h: 12 },     // caja de colision a los pies
  INTERACT_R: 58
};
export const NO_INPUT = { down: () => false };   // el jugador no responde mientras hay una secuencia en curso
export const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
export const DIR_LABEL = { S: 'Sur', SE: 'Sureste', E: 'Este', NE: 'Noreste', N: 'Norte', NW: 'Noroeste', W: 'Oeste', SW: 'Suroeste' };
export const DIRMAP = [
  { view: 'front', turn: 0, flip: false },  // S
  { view: 'front', turn: 1, flip: false },  // SE
  { view: 'side', turn: 0, flip: false },  // E
  { view: 'back', turn: 1, flip: false },  // NE
  { view: 'back', turn: 0, flip: false },  // N
  { view: 'back', turn: -1, flip: false },  // NW
  { view: 'side', turn: 0, flip: true },   // W
  { view: 'front', turn: -1, flip: false }  // SW
];

/* puntos de aparicion por escena (px de mundo) */
export const SPAWN = {
  world: { x: 28 * CFG.TILE, y: 24 * CFG.TILE + 20 },
  entrance: { x: 600, y: 328 }
};
