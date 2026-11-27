/* Medidas de la escena de entrada (px de mundo). Las comparten el arte,
   las colisiones, el modo de juego y la cinematica. */

export const ENTRANCE_SIZE = { W: 1180, H: 370 };
export const ENTRANCE_LAYOUT = {
  topBand: 14,
  signX0: 484, signX1: 696, signY0: 4, signY1: 72,
  doorX0: 513, doorX1: 664, doorY0: 76, doorY1: 206,
  winX0: 753, winX1: 930, winY0: 74, winY1: 148,
  wallBase: 206,
  plazaBack: 209,     // y minima de los pies
  plazaFront: 240,    // borde superior de la escalera
  stairTop: 243,
  stairBot: 311,
  walkTop: 314,
  walkBot: 332,
  curb: 336,
  road: 342,
  stairX0: 427, stairX1: 741,
  guardX: 478, guardY: 215,
  STEPS: 5
};
