/* Efectos de las animaciones de ataque/especial (comunes a todos los personajes). */

import { clamp } from '../../utils/math.js';
import { CX } from './constants.js';
import { BASE_PALETTE } from './palette.js';

export function effects(r, p, view) {
  if (!p.fx) return;
  const t = clamp(p.fxT, 0, 1);
  if (p.fx === 'slash') {
    const cx = CX + 16 + t * 6, cy = 52;
    for (let i = 0; i < 26; i++) {
      const a = -1.1 + (i / 25) * 2.2;
      const R = 20 + Math.sin(i / 25 * Math.PI) * 4;
      const x = cx + Math.cos(a) * R * 0.6, y = cy + Math.sin(a) * R;
      r.px(x, y, i % 3 === 0 ? BASE_PALETTE.gold.l : BASE_PALETTE.gold.b);
      r.px(x - 1, y, BASE_PALETTE.gold.d);
    }
  } else if (p.fx === 'burst') {
    const cx = CX, cy = 52;
    const R = 10 + t * 30;
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.78;
      if ((i + (t * 10 | 0)) % 2 === 0) r.px(x, y, t < 0.5 ? BASE_PALETTE.gold.l : BASE_PALETTE.gold.b);
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + t * 2;
      const rr = R * 0.55;
      r.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78, BASE_PALETTE.gold.l);
    }
  } else if (p.fx === 'spark') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + t * 3;
      const R = 16 + t * 16 + (i % 3) * 3;
      r.px(CX + Math.cos(a) * R, 42 + Math.sin(a) * R * 0.8, i % 2 ? BASE_PALETTE.gold.l : BASE_PALETTE.white.b);
    }
  }
}
