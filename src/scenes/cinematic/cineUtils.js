/* Utilidades de la cinematica: curvas de tiempo, ruido determinista y dibujo. */

import { drawText } from '../../graphics/pixelFont.js';
import { clamp } from '../../utils/math.js';

export const sat = v => clamp(v, 0, 1);
export const prog = (t, a, b) => sat((t - a) / (b - a));
export const ease = t => t * t * (3 - 2 * t);
export const easeIn = t => t * t * t;
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const TAU = Math.PI * 2;
export const px = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
export const bez = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

export const midi = m => 440 * Math.pow(2, (m - 69) / 12);
export const text = (ctx, s, x, y, sc, col) => drawText(ctx, s, x | 0, y | 0, sc, col);
