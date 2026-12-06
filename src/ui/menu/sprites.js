/* Dibujo de personajes para el menú. Reutiliza los sprites que ya genera el motor
   (CharacterRenderer), así que no hay arte nuevo: el personaje del menú es exactamente
   el que se ve en la planta. */

import { CFG } from '../../config/gameConfig.js';
import { ANIMS } from '../../characters/index.js';

/** Fotograma de reposo que toca en el instante dado. */
export function idleFrame(time) {
  const a = ANIMS.idle;
  return Math.floor(time * a.fps) % a.frames;
}

/**
 * Pinta un personaje a cuerpo entero, ajustado al lienzo y sin suavizar.
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} sprite  fotograma de `chars.getFor(...)`
 */
export function drawFull(ctx, sprite) {
  const { canvas } = ctx;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / CFG.SPR_W, canvas.height / CFG.SPR_H);
  const w = Math.round(CFG.SPR_W * scale), h = Math.round(CFG.SPR_H * scale);
  ctx.drawImage(sprite, Math.round((canvas.width - w) / 2), canvas.height - h, w, h);
}

/**
 * Pinta sólo la cabeza y los hombros, para el retrato junto al nombre.
 * El recorte es relativo al sprite, así que sirve para los seis personajes.
 */
export function drawPortrait(ctx, sprite) {
  const { canvas } = ctx;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sw = CFG.SPR_W * 0.62, sh = CFG.SPR_H * 0.46;
  const sx = (CFG.SPR_W - sw) / 2, sy = CFG.SPR_H * 0.02;
  const scale = Math.min(canvas.width / sw, canvas.height / sh);
  const w = Math.round(sw * scale), h = Math.round(sh * scale);
  ctx.drawImage(sprite, sx, sy, sw, sh, Math.round((canvas.width - w) / 2), Math.round((canvas.height - h) / 2), w, h);
}
