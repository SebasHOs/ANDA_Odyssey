/* ============================================================================
   PERSONAJE · DANTE — Explorador de Campo
   Heroe de chaqueta crema, vaqueros azules y botas con polaina negra.
   ========================================================================== */

import { ramp, rgb, shape, hilite } from '../rig/index.js';
import * as K from '../kit/humanoidKit.js';

const C = {
  skin:   ramp('#B07A4E', '#E4AA7A', '#F6CC9E'),
  skinSh: ramp('#8E5E3A', '#C88E60', '#E4AA7A'),
  hair:   ramp('#0C0B12', '#1B1A26', '#3A3A56'),
  jacket: ramp('#A6845A', '#DCBC8C', '#F1DDB6'),
  navy:   ramp('#14203A', '#26406C', '#3E6096'),
  jeans:  ramp('#2C4A6E', '#4C78A4', '#6C9AC4'),
  belt:   ramp('#3A2414', '#6A4226', '#8E5E38'),
  boot:   ramp('#3A2416', '#6B4428', '#8E6238'),
  black:  ramp('#0C0C10', '#1D1D25', '#353540'),
  metal:  ramp('#7E7466', '#BEB4A0', '#E8E0D0'),
  iris:   ramp('#2A3C56', '#4A6488', '#7A94B4'),
  ink: rgb('#14101A'), lip: rgb('#8E4E3E')
};
const FACE = { skin: C.skin, skinSh: C.skinSh, male: true, iris: C.iris, ink: C.ink, brow: C.hair.d, browH: 1.5,
               lipD: C.lip, lipB: C.lip, smirk: true };

const bootSpec = {
  pal: C.boot, sole: C.black, top: 28, r: [3.9, 4.3], heel: 'flat',
  deco(r, x, y, d, isFar) {
    const B = K.far(C.black, isFar);
    // polaina negra con pico hacia abajo
    const sp = [[x - 5.2, y - 31], [x + 5.2, y - 31], [x + 5.0, y - 22], [x, y - 14.6], [x - 5.0, y - 22]];
    r.poly(sp, B.d);
    r.poly(sp.map(q => [q[0] - 0.8, q[1] - 0.9]), B.b, B.d);
    r.capsule(x - 3.6, y - 29.6, x - 3.2, y - 23.4, 0.8, 0.7, B.l, B.b);
    r.capsule(x - 4.4, y - 8.6, x + 3.6 + d * 2, y - 8.6, 0.7, 0.7, K.far(C.boot, isFar).d, K.far(C.boot, isFar).b);
  }
};
const legSpec = { pal: C.jeans, rT: [5.0, 3.7], rS: [3.6, 3.1], spread: 3.8, boot: (r, x, y, d, f) => K.boot(r, x, y, d, f, bootSpec) };
const armSpec = { upper: C.jacket, fore: C.jacket, hand: C.skin, rU: [4.6, 3.9], rF: [3.7, 3.1], handR: 3.0, cuff: { pal: C.navy, r: 3.5 } };

function beltBand(r, cx, y, hw) {
  r.poly([[cx - hw, y], [cx + hw, y], [cx + hw - 0.3, y + 5.4], [cx - hw + 0.3, y + 5.4]], C.belt.d);
  r.poly([[cx - hw, y - 0.6], [cx + hw - 0.6, y - 0.6], [cx + hw - 0.9, y + 4.4], [cx - hw + 0.3, y + 4.4]], C.belt.b, C.belt.d);
  r.rect(cx - hw + 1, y - 0.2, hw, 1, C.belt.l, C.belt.b);
}

function torso(a) {
  const { r, cx, shY, waistY, hipY, view, back } = a;
  if (view === 'side') {
    shape(r, [[cx - 6.4, waistY + 2], [cx + 6.6, waistY + 2], [cx + 6.6, hipY + 3.4], [cx - 6.6, hipY + 3.4]], C.jeans);
    const body = [[cx - 7.8, shY], [cx + 7.2, shY + 0.5], [cx + 8.8, shY + 8], [cx + 6.4, waistY + 1.4], [cx - 6.2, waistY + 1.4], [cx - 8.0, shY + 8]];
    shape(r, body, C.jacket);
    hilite(r, [[cx - 4.6, shY + 2], [cx - 1.6, shY + 1.6], [cx - 1.6, waistY - 5], [cx - 4.4, waistY - 4]], C.jacket);
    r.capsule(cx + 4.0, shY + 9.4, cx + 7.6, shY + 10.4, 0.6, 0.6, C.jacket.d, C.jacket.b);
    // cuello alzado
    shape(r, [[cx - 5.0, shY - 5.0], [cx + 3.6, shY - 5.6], [cx + 6.0, shY + 1.0], [cx - 5.6, shY + 1.2]], C.jacket);
    r.rect(cx + 3.4, shY - 3.6, 2, 4, C.navy.b);
    beltBand(r, cx, waistY - 0.6, 6.8);
    if (a.near === 'R') {       // funda en su cadera derecha
      shape(r, [[cx - 2.6, waistY + 0.4], [cx + 2.2, waistY + 0.4], [cx + 1.6, waistY + 10], [cx - 2.0, waistY + 9]], C.belt);
    } else {
      r.rect(cx - 1.6, waistY + 3.6, 4, 4.4, C.jacket.d); r.rect(cx - 1.6, waistY + 3.0, 3.4, 4, C.jacket.b, C.jacket.d);
    }
    return;
  }
  const n = a.turn !== 0 ? 1.2 : 0;
  shape(r, [[cx - 8.0, waistY + 2], [cx + 8.0, waistY + 2], [cx + 8.8, hipY + 3], [cx, hipY + 7.4], [cx - 8.8, hipY + 3]], C.jeans);
  r.capsule(cx, hipY - 2, cx, hipY + 6, 0.6, 0.6, C.jeans.d, C.jeans.b);
  const body = [[cx - 12.6 + n, shY], [cx + 12.6 - n, shY], [cx + 11.8 - n, shY + 9], [cx + 8.2, waistY + 1.6], [cx - 8.2, waistY + 1.6], [cx - 11.8 + n, shY + 9]];
  shape(r, body, C.jacket);
  hilite(r, [[cx - 10.4 + n, shY + 1.6], [cx - 5.6, shY + 1.4], [cx - 4.6, waistY - 6], [cx - 8.0, waistY - 5]], C.jacket);
  if (back) {
    r.capsule(cx - 10, shY + 6.4, cx + 10, shY + 6.4, 0.6, 0.6, C.jacket.d, C.jacket.b);     // canesu
    r.capsule(cx, shY + 7, cx, waistY, 0.6, 0.6, C.jacket.d, C.jacket.b);
    shape(r, [[cx - 6.4, shY - 5.2], [cx + 6.4, shY - 5.2], [cx + 7.4, shY + 1.0], [cx - 7.4, shY + 1.0]], C.jacket);
  } else {
    // pectorales y abdomen marcados bajo la tela
    r.capsule(cx - 9.0, shY + 10.2, cx - 1.6, shY + 11.4, 0.6, 0.6, C.jacket.d, C.jacket.b);
    r.capsule(cx + 2.4, shY + 11.4, cx + 9.4, shY + 10.2, 0.6, 0.6, C.jacket.d, C.jacket.b);
    r.capsule(cx + 0.6, shY + 3, cx + 0.6, waistY + 0.6, 0.6, 0.6, C.jacket.d, C.jacket.b);  // tapeta
    r.capsule(cx - 4.4, shY + 14.4, cx - 2.0, shY + 14.8, 0.5, 0.5, C.jacket.d, C.jacket.b);
    r.capsule(cx + 3.0, shY + 14.8, cx + 5.4, shY + 14.4, 0.5, 0.5, C.jacket.d, C.jacket.b);
    // cuello alzado y abierto, forro azul marino
    shape(r, [[cx - 0.2, shY - 4.6], [cx + 3.4, shY - 5.4], [cx + 3.6, shY + 2.4], [cx + 0.8, shY + 3.6]], C.navy);
    shape(r, [[cx - 6.6, shY - 5.4], [cx - 1.6, shY - 4.2], [cx - 0.4, shY + 3.4], [cx - 4.0, shY + 2.4], [cx - 7.6, shY + 0.8]], C.jacket);
    shape(r, [[cx + 2.8, shY - 5.8], [cx + 6.8, shY - 5.2], [cx + 7.6, shY + 0.8], [cx + 3.8, shY + 2.6]], C.jacket);
    K.badge(r, cx - 5.4 + a.turn * 0.6, shY + 6.4, 3.4, C.metal.b, C.navy.b, C.metal.l);
  }
  beltBand(r, cx, waistY - 0.4, 8.6);
  if (back) {
    r.rect(cx + 3.0, waistY + 0.2, 4.4, 4.6, C.belt.d); r.rect(cx + 3.0, waistY - 0.2, 3.8, 4, C.belt.l, C.belt.d);
  } else {
    // hebilla
    r.rect(cx + 0.6, waistY - 0.2, 5, 4.6, C.metal.d); r.rect(cx + 0.6, waistY - 0.6, 4.4, 4, C.metal.b, C.metal.d);
    r.rect(cx + 2.0, waistY + 0.6, 1.8, 1.6, C.belt.d);
    // funda y bolsillo en su cadera derecha
    shape(r, [[cx - 11.4 + n, waistY + 0.6], [cx - 7.4, waistY + 0.6], [cx - 7.8, waistY + 10.4], [cx - 10.8 + n, waistY + 9.2]], C.belt);
    r.rect(cx - 7.2, waistY + 3.8, 4.2, 4.6, C.jacket.d); r.rect(cx - 7.2, waistY + 3.2, 3.6, 4.2, C.jacket.b, C.jacket.d);
  }
}

function head(a) {
  const { r, hx, hy, view, back } = a, H = C.hair;
  if (view === 'side') {
    shape(r, [[hx + 6.4, hy - 7.0], [hx + 4.6, hy - 12.4], [hx - 1.0, hy - 13.6], [hx - 6.6, hy - 11.2], [hx - 8.8, hy - 5.0],
              [hx - 8.0, hy + 2.6], [hx - 5.0, hy + 4.0], [hx - 4.8, hy - 1.0], [hx - 5.4, hy - 5.0], [hx - 1.6, hy - 8.0], [hx + 3.0, hy - 8.6]], H);
    K.faceSide(r, a, FACE, a.p);
    shape(r, [[hx + 7.0, hy - 6.6], [hx + 5.6, hy - 12.2], [hx + 0.6, hy - 14.2], [hx - 5.6, hy - 12.4], [hx - 7.8, hy - 7.4],
              [hx - 5.2, hy - 4.4], [hx - 2.4, hy - 1.6], [hx - 2.0, hy - 6.4], [hx + 2.4, hy - 8.4]], H);
    // rizo sobre la frente
    r.capsule(hx + 5.6, hy - 10.4, hx + 8.6, hy - 8.2, 1.4, 0.8, H.d);
    r.capsule(hx + 8.6, hy - 8.2, hx + 7.4, hy - 6.2, 0.9, 0.6, H.d);
    hilite(r, [[hx - 3.6, hy - 12.2], [hx + 1.6, hy - 13.2], [hx + 3.0, hy - 11.8], [hx - 2.2, hy - 10.6]], H);
    return;
  }
  if (back) {
    K.headBack(r, a, FACE);
    shape(r, [[hx - 8.2, hy + 2.0], [hx - 8.8, hy - 6.0], [hx - 6.2, hy - 11.6], [hx - 0.6, hy - 13.6], [hx + 5.0, hy - 12.4],
              [hx + 8.4, hy - 7.6], [hx + 8.6, hy + 2.0], [hx + 5.6, hy + 5.4], [hx, hy + 6.2], [hx - 5.6, hy + 5.4]], H);
    for (const [x0, y0, x1, y1] of [[-3.6, -11, -5.0, 3], [1.4, -12, 1.0, 4.6], [5.0, -10, 5.6, 2.6]])
      r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, 0.7, 0.7, H.d, H.b);
    hilite(r, [[hx - 4.6, hy - 11.2], [hx + 0.8, hy - 12.4], [hx + 2.4, hy - 11.0], [hx - 3.0, hy - 9.6]], H);
    return;
  }
  K.faceFront(r, a, FACE, a.p, a.turn);
  // peinado hacia atras con volumen y patillas
  shape(r, [[hx - 7.8, hy - 1.0], [hx - 8.8, hy - 6.6], [hx - 6.4, hy - 11.8], [hx - 1.0, hy - 14.0], [hx + 4.6, hy - 13.2],
            [hx + 8.2, hy - 9.4], [hx + 8.6, hy - 4.6], [hx + 7.8, hy - 1.0], [hx + 6.8, hy - 5.6], [hx + 3.6, hy - 7.6],
            [hx - 1.6, hy - 6.6], [hx - 5.4, hy - 7.2], [hx - 6.8, hy - 4.6]], H);
  r.capsule(hx + 4.4, hy - 11.6, hx - 4.6, hy - 9.4, 0.7, 0.7, H.d, H.b);
  hilite(r, [[hx - 4.6, hy - 11.4], [hx + 0.8, hy - 12.8], [hx + 2.4, hy - 11.4], [hx - 3.0, hy - 9.8]], H);
  // rizo caracteristico que cae sobre la frente
  r.capsule(hx + 2.0, hy - 8.6, hx + 5.4, hy - 5.4, 1.6, 1.0, H.d);
  r.capsule(hx + 5.4, hy - 5.4, hx + 3.6, hy - 3.8, 1.0, 0.7, H.d);
  r.px(hx + 4.4, hy - 6.4, H.l);
  r.px(hx + 3.0, hy - 9.4, H.l);
  r.capsule(hx + 6.0, hy - 13.0, hx + 8.8, hy - 14.4, 1.2, 0.6, H.d);
}

export default {
  id: 'dante', name: 'THE TRUSTMEISTER', title: 'Trust & transparency, always',
  blurb: 'Sonrisa confiada y botas gastadas. Llega primero, pregunta despues y siempre encuentra el camino.',
  traits: ['Chaqueta de cuello alto', 'Funda al cinto', 'Rizo rebelde'],
  accent: '#D9B27A',
  draw: (r, view, turn, p, flip) => K.compose(r, view, turn, p, flip, {
    sh: 12.0, hip: 5.4,
    leg: (a, hipX, cfg, side, f) => K.leg(a.r, hipX, a.hipY, cfg, a.view, side, f, legSpec),
    arm: (a, sx, sy, cfg, side, fore, bs, f) => K.arm(a.r, sx, sy, cfg, side, fore, armSpec, f),
    torso, head
  })
};
