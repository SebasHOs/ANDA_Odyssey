/* Guardia de seguridad de la entrada: se dibuja con el mismo rasterizador que
   los personajes y se convierte a canvas (4 fotogramas de reposo). */

import { Raster, BASE_PALETTE, rgb, limb, shape } from '../../characters/rig/index.js';
import { drawText, textW, F35 } from '../../graphics/pixelFont.js';

export const GW = 60, GH = 116, GG = 114;   // ancho, alto, linea de suelo
function buildGuard(frame) {
  const R = new Raster(GW, GH);
  const skin = { d: rgb('#B07848'), b: rgb('#E0AC7C'), l: rgb('#F2C9A0') };
  const shirt = { d: rgb('#B9BEC8'), b: rgb('#EDF1F6'), l: rgb('#FFFFFF') };
  const dark = { d: rgb('#13161C'), b: rgb('#22262F'), l: rgb('#363C47') };
  const pant = { d: rgb('#171B22'), b: rgb('#272C36'), l: rgb('#3A414D') };
  const silver = { d: rgb('#8A8F98'), b: rgb('#C8CED6'), l: rgb('#F0F4F8') };
  const gold = { d: rgb('#9C700F'), b: rgb('#E3B02C'), l: rgb('#FAE391') };

  const cx = GW / 2;
  const bob = [0, 0, 1, 1][frame % 4];
  const by = bob;

  // --- piernas y botas ---
  for (const s of [-1, 1]) {
    const lx = cx + s * 7;
    limb(R, lx, 78 + by, lx + s * 1.5, 100, 5.4, 4.6, pant);
    // bota
    R.poly([[lx - 5.6 + s * 1.5, 98], [lx + 5.6 + s * 1.5, 98], [lx + 6.2 + s * 2, 110], [lx - 6.2 + s * 1.2, 110]], dark.d);
    R.poly([[lx - 5.6 + s * 1.5, 97], [lx + 4.8 + s * 1.5, 97], [lx + 5.4 + s * 2, 109], [lx - 6.2 + s * 1.2, 109]], dark.b, dark.d);
    R.rect(lx - 6.4 + s * 1.2, 110, 13, 4, dark.d);
    R.rect(lx - 6.4 + s * 1.2, 110, 11, 2, dark.l, dark.d);
    R.rect(lx - 5, 99, 9, 1, dark.l, dark.b);
  }
  // --- torso: camisa ---
  const torso = [
    [cx - 13, 48 + by], [cx + 13, 48 + by], [cx + 12, 62 + by],
    [cx + 11, 78 + by], [cx - 11, 78 + by], [cx - 12, 62 + by]
  ];
  shape(R, torso, shirt);
  R.capsule(cx - 9, 52 + by, cx - 8, 76 + by, 1.0, 1.0, shirt.l, shirt.b);
  R.capsule(cx + 9.5, 54 + by, cx + 10, 76 + by, 1.2, 1.2, shirt.d, shirt.b);
  // corbata
  R.poly([[cx - 2, 50 + by], [cx + 2, 50 + by], [cx + 2.6, 70 + by], [cx, 73 + by], [cx - 2.6, 70 + by]], dark.d);
  R.poly([[cx - 1.6, 50 + by], [cx + 1.6, 50 + by], [cx + 2.0, 69 + by], [cx, 71 + by], [cx - 2.2, 69 + by]], dark.b, dark.d);
  R.rect(cx - 2, 48 + by, 4, 3, dark.d);
  // cuello de la camisa
  R.poly([[cx - 6, 46 + by], [cx - 1, 46 + by], [cx - 2.4, 53 + by], [cx - 6.4, 50 + by]], shirt.l);
  R.poly([[cx + 1, 46 + by], [cx + 6, 46 + by], [cx + 6.4, 50 + by], [cx + 2.4, 53 + by]], shirt.d);
  // bolsillos con tapa
  for (const s of [-1, 1]) {
    R.rect(cx + s * 7 - 3.6, 58 + by, 7.5, 7, shirt.d);
    R.rect(cx + s * 7 - 3.6, 57 + by, 7, 6.5, shirt.b, shirt.d);
    R.rect(cx + s * 7 - 3.6, 57 + by, 7, 2, shirt.d);
  }
  // hombreras
  for (const s of [-1, 1]) {
    R.rect(cx + s * 10 - 2.5, 48 + by, 5, 4, shirt.d);
    R.rect(cx + s * 10 - 2.5, 47 + by, 4.5, 3.5, shirt.l, shirt.d);
  }
  // placa
  R.disc(cx - 8.4, 54 + by, 2.6, gold.d);
  R.disc(cx - 8.8, 53.4 + by, 2.1, gold.b, gold.d);
  if (frame === 2) R.px(cx - 9.4, 52.6 + by, gold.l);
  // radio al hombro
  R.rect(cx + 8.6, 50 + by, 3.4, 6, dark.d);
  R.rect(cx + 8.6, 49.4 + by, 3, 5.4, dark.l, dark.d);
  R.px(cx + 10, 47 + by, dark.d); R.px(cx + 10, 46 + by, dark.d);

  // --- cinturon ---
  R.rect(cx - 12, 76 + by, 24, 6, dark.d);
  R.rect(cx - 12, 75 + by, 23, 5.5, dark.b, dark.d);
  R.rect(cx - 2.6, 76 + by, 5.4, 5, silver.d);
  R.rect(cx - 2.6, 75.4 + by, 4.8, 4.4, silver.b, silver.d);
  R.rect(cx + 6, 76.5 + by, 3, 5, dark.d);     // funda
  R.rect(cx - 9, 77 + by, 2.6, 4, dark.d);

  // --- brazos ---
  for (const s of [-1, 1]) {
    const sx = cx + s * 12.5, sy = 51 + by;
    const ex = cx + s * 15.5, ey = 66 + by;
    const hx2 = cx + s * 15.0, hy2 = 79 + by;
    limb(R, sx, sy, ex, ey, 4.4, 3.6, shirt);       // manga
    limb(R, ex, ey, hx2, hy2, 3.2, 2.8, skin);      // antebrazo
    R.disc(hx2 + s * 0.3, hy2 + 2.4, 2.9, skin.d);
    R.disc(hx2 + s * 0.3 - 0.8, hy2 + 1.8, 2.5, skin.b, skin.d);
    R.capsule(sx - s * 1, sy + 12, ex + s * 0.4, ey + 1.2, 2.2, 1.8, shirt.d, shirt.b);
  }

  // --- cabeza ---
  const hy = 32 + by;
  limb(R, cx, hy + 10, cx, hy + 14, 3.6, 4.0, { d: skin.d, b: skin.d, l: skin.b }, false);
  const face = [
    [cx - 8, hy - 6], [cx + 8, hy - 6], [cx + 8.4, hy + 2],
    [cx + 6.8, hy + 7], [cx + 3.4, hy + 9.6], [cx - 3.4, hy + 9.6],
    [cx - 6.8, hy + 7], [cx - 8.4, hy + 2]
  ];
  R.poly(face, skin.d);
  R.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), skin.b, skin.d);
  R.poly([[cx - 6.6, hy - 4], [cx - 2, hy - 4.6], [cx - 2, hy - 1.6], [cx - 6.6, hy - 1]], skin.l, skin.b);
  // orejas
  R.disc(cx - 8.4, hy + 1.6, 2.0, skin.d);
  R.disc(cx + 8.4, hy + 1.6, 2.0, skin.d);
  R.disc(cx - 8.6, hy + 1.0, 1.5, skin.b, skin.d);
  R.disc(cx + 8.2, hy + 1.0, 1.5, skin.b, skin.d);
  // lentes oscuros
  R.rect(cx - 8.2, hy - 1.6, 16.4, 5, dark.d);
  R.rect(cx - 7.6, hy - 1.0, 6.4, 3.6, dark.b, dark.d);
  R.rect(cx + 1.2, hy - 1.0, 6.4, 3.6, dark.b, dark.d);
  R.rect(cx - 7.2, hy - 0.8, 2.4, 1.2, dark.l, dark.b);
  R.rect(cx + 1.6, hy - 0.8, 2.4, 1.2, dark.l, dark.b);
  R.rect(cx - 8.6, hy - 2.0, 1.4, 2, dark.d);
  R.rect(cx + 7.4, hy - 2.0, 1.4, 2, dark.d);
  // boca y menton
  R.rect(cx - 2.4, hy + 5.4, 5, 1, rgb('#8A5247'));
  R.capsule(cx - 3, hy + 8, cx + 3, hy + 8, 1.0, 1.0, skin.d, skin.b);

  // --- gorra ---
  const capY = hy - 7;
  R.poly([[cx - 10, capY], [cx - 8, capY - 7], [cx, capY - 9.5], [cx + 8, capY - 7], [cx + 10, capY],
          [cx + 9, capY + 2.4], [cx - 9, capY + 2.4]], dark.d);
  R.poly([[cx - 9, capY - 0.6], [cx - 7.4, capY - 7], [cx, capY - 9], [cx + 7.4, capY - 7], [cx + 9, capY - 0.6],
          [cx + 8, capY + 1.6], [cx - 8, capY + 1.6]], dark.b, dark.d);
  R.poly([[cx - 8, capY - 4], [cx - 3, capY - 7.6], [cx + 1, capY - 7.8], [cx - 4, capY - 3.6]], dark.l, dark.b);
  // visera
  R.poly([[cx - 11, capY + 2], [cx + 11, capY + 2], [cx + 9.6, capY + 5.6], [cx - 9.6, capY + 5.6]], dark.d);
  R.poly([[cx - 11, capY + 1.4], [cx + 10.4, capY + 1.4], [cx + 9.2, capY + 4.8], [cx - 10.2, capY + 4.8]], dark.l, dark.d);
  // banda y texto SECURITY
  R.rect(cx - 9, capY - 2.4, 18, 4.6, dark.d);
  return { R, capY, cx, by };
}

export function guardCanvas(frame) {
  const g = buildGuard(frame);
  const R = g.R;
  R.outline(BASE_PALETTE.OUTLINE);
  const cv = document.createElement('canvas');
  cv.width = GW; cv.height = GH;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(GW, GH);
  new Uint8Array(img.data.buffer).set(new Uint8Array(R.buf.buffer));
  ctx.putImageData(img, 0, 0);
  // texto SECURITY sobre la banda de la gorra (fuente 3x5)
  const tw = textW('SECURITY', 1, F35);
  drawText(ctx, 'SECURITY', Math.round(g.cx - tw / 2), Math.round(g.capY - 2), 1, '#E8ECF2', F35);
  return cv;
}
