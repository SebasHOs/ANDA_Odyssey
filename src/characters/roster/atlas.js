/* ============================================================================
   PERSONAJE · ATLAS — Guardian Blindado
   Guerrero de armadura blanca, verde azulado y dorada.
   ========================================================================== */

import { ramp, rgb, limb, shape, hilite } from '../rig/index.js';
import * as K from '../kit/humanoidKit.js';

const C = {
  skin:   ramp('#5A361F', '#8A5A36', '#AC784C'),
  skinSh: ramp('#44281A', '#6E4528', '#8A5A36'),
  hair:   ramp('#0E0C12', '#1B181F', '#2E2A34'),
  armor:  ramp('#A39E96', '#ECE8E0', '#FFFFFF'),
  teal:   ramp('#1C4656', '#2F7084', '#4C98AA'),
  gold:   ramp('#9A6A0C', '#E2A62A', '#F8D468'),
  pants:  ramp('#44352A', '#6C5844', '#88735C'),
  boot:   ramp('#6A6257', '#A69A86', '#C6BCA8'),
  glove:  ramp('#3A2718', '#684828', '#86633E'),
  sole:   ramp('#2A2622', '#4A443C', '#5E564C'),
  iris:   ramp('#2A1C12', '#4A3220', '#6A4A30'),
  ink: rgb('#120E12'), lip: rgb('#4A2A22')
};
const FACE = { skin: C.skin, skinSh: C.skinSh, male: true, iris: C.iris, ink: C.ink, brow: C.hair.d, browH: 1.5,
               lipD: C.lip, lipB: C.lip, beard: { pal: C.hair, type: 'boxed' } };

/* botas grises con espinillera dorada en corona */
const bootSpec = {
  pal: C.boot, sole: C.sole, top: 27, r: [3.9, 4.2], heel: 'flat',
  deco(r, x, y, d, isFar) {
    const G = K.far(C.gold, isFar);
    const crown = [[x - 5.8, y - 32], [x - 3.0, y - 27.4], [x, y - 31.4], [x + 3.0, y - 27.4], [x + 5.8, y - 32],
                   [x + 5.2, y - 23.4], [x, y - 20.4], [x - 5.2, y - 23.4]];
    r.poly(crown, G.d);
    r.poly(crown.map(q => [q[0] - 0.8, q[1] - 0.9]), G.b, G.d);
    r.px(x - 4.6, y - 30.4, G.l); r.px(x - 3.8, y - 29.2, G.l); r.px(x - 0.6, y - 30.2, G.l);
    // correa dorada del tobillo y puntera
    r.rect(x - 4.8, y - 12.4, 9.8 + d, 2.6, G.d);
    r.rect(x - 4.8, y - 13.0, 9.0 + d, 2.2, G.b, G.d);
    r.rect(x + 1.0 + d * 3.4, y - 7.4, 3.4, 2.4, K.far(C.sole, isFar).b);
  }
};
const legSpec = { pal: C.pants, rT: [5.0, 3.7], rS: [3.6, 3.1], spread: 4.0, boot: (r, x, y, d, f) => K.boot(r, x, y, d, f, bootSpec) };

/* brazos desnudos, brazal blanco con remates dorados y guante marron */
const armSpec = {
  upper: C.skin, fore: C.armor, hand: C.glove, rU: [4.2, 3.6], rF: [3.8, 3.2], handR: 3.0,
  deco(r, P, side, isFar) {
    const G = K.far(C.gold, isFar);
    for (const t of [1.6, 9.6]) {
      const x = P.ex + P.ux * t, y = P.ey + P.uy * t;
      r.disc(x, y, 3.5, G.d); r.disc(x - 0.7, y - 0.8, 3.1, G.b, G.d);
    }
    // el brazal blanco vuelve a asomar entre los dos remates
    limb(r, P.ex + P.ux * 3.6, P.ey + P.uy * 3.6, P.ex + P.ux * 7.6, P.ey + P.uy * 7.6, 3.6, 3.3, K.far(C.armor, isFar));
  },
  handDeco(r, fx, fy, side, isFar) { r.px(fx - 1.4, fy - 1.6, K.far(C.gold, isFar).b); r.px(fx - 0.4, fy - 2.0, K.far(C.gold, isFar).b); }
};

function torso(a) {
  const { r, cx, shY, waistY, hipY, view, back } = a;
  if (view === 'side') {
    shape(r, [[cx - 6.4, waistY + 2], [cx + 6.6, waistY + 2], [cx + 6.6, hipY + 3.4], [cx - 6.6, hipY + 3.4]], C.pants);
    const body = [[cx - 7.6, shY], [cx + 7.0, shY + 0.5], [cx + 8.6, shY + 8], [cx + 6.2, waistY + 3], [cx - 6.2, waistY + 3], [cx - 7.8, shY + 8]];
    shape(r, body, C.teal);
    const plate = [[cx - 3.0, shY + 0.4], [cx + 7.0, shY + 0.8], [cx + 8.6, shY + 8], [cx + 6.6, shY + 13], [cx + 1.0, shY + 11.4], [cx - 2.4, shY + 12.4]];
    shape(r, plate, C.armor);
    shape(r, [[cx + 0.6, shY + 12.4], [cx + 6.8, shY + 13.4], [cx + 6.2, waistY - 0.6], [cx + 1.0, waistY - 0.6]], C.armor);
    r.capsule(cx - 5.6, waistY - 1.4, cx + 6.6, waistY + 1.6, 1.0, 1.0, C.gold.b);
    shape(r, [[cx - 4.4, shY - 5.4], [cx + 3.8, shY - 5.6], [cx + 5.6, shY + 0.8], [cx - 5.4, shY + 1.0]], C.teal);
    K.badge(r, cx + 6.2, shY + 6.2, 2.4, C.armor.d, C.teal.b, C.armor.l);
    return;
  }
  const n = a.turn !== 0 ? 1.2 : 0;
  // cadera del pantalon
  shape(r, [[cx - 8.0, waistY + 2], [cx + 8.0, waistY + 2], [cx + 8.8, hipY + 3], [cx, hipY + 7.4], [cx - 8.8, hipY + 3]], C.pants);
  r.capsule(cx, hipY - 1, cx, hipY + 6, 0.6, 0.6, C.pants.d, C.pants.b);
  // malla verde azulada
  const body = [[cx - 12.2 + n, shY], [cx + 12.2 - n, shY], [cx + 11.2 - n, shY + 9], [cx + 7.8, waistY + 3.4], [cx - 7.8, waistY + 3.4], [cx - 11.2 + n, shY + 9]];
  shape(r, body, C.teal);
  if (back) {
    const bp = [[cx - 10.4 + n, shY + 0.4], [cx + 10.4 - n, shY + 0.4], [cx + 9.2, shY + 10], [cx + 5.0, waistY - 2], [cx - 5.0, waistY - 2], [cx - 9.2, shY + 10]];
    shape(r, bp, C.armor);
    r.capsule(cx, shY + 2, cx, waistY - 3, 0.7, 0.7, C.armor.d, C.armor.b);
    r.capsule(cx - 7.0, shY + 8.6, cx - 1.4, shY + 10.4, 0.7, 0.7, C.armor.d, C.armor.b);
    r.capsule(cx + 1.4, shY + 10.4, cx + 7.0, shY + 8.6, 0.7, 0.7, C.armor.d, C.armor.b);
    hilite(r, [[cx - 8.6, shY + 1.6], [cx - 3.4, shY + 1.4], [cx - 3.0, shY + 6], [cx - 7.6, shY + 6.6]], C.armor);
    r.capsule(cx - 7.8, waistY + 0.6, cx + 7.8, waistY + 0.6, 1.0, 1.0, C.gold.b);
  } else {
    // placas abdominales
    const ab = [[cx - 6.4, shY + 11], [cx + 6.4, shY + 11], [cx + 6.6, waistY - 1.6], [cx, waistY + 5.2], [cx - 6.6, waistY - 1.6]];
    shape(r, ab, C.armor);
    r.capsule(cx, shY + 14, cx, waistY + 3, 0.6, 0.6, C.armor.d, C.armor.b);
    r.capsule(cx - 5.4, shY + 16.4, cx + 5.4, shY + 16.4, 0.6, 0.6, C.armor.d, C.armor.b);
    // peto con borde inferior en zigzag
    const chest = [[cx - 10.6 + n, shY + 0.4], [cx + 10.6 - n, shY + 0.4], [cx + 9.6 - n, shY + 9.4], [cx + 7.0, shY + 11.4],
                   [cx + 4.6, shY + 14.0], [cx + 2.4, shY + 11.8], [cx, shY + 14.6], [cx - 2.4, shY + 11.8],
                   [cx - 4.6, shY + 14.0], [cx - 7.0, shY + 11.4], [cx - 9.6 + n, shY + 9.4]];
    shape(r, chest, C.armor);
    hilite(r, [[cx - 9.0 + n, shY + 1.6], [cx - 4.6, shY + 1.4], [cx - 4.8, shY + 6.4], [cx - 8.4 + n, shY + 7.2]], C.armor);
    r.capsule(cx - 8.4, shY + 9.4, cx - 4.8, shY + 11.6, 0.6, 0.6, C.armor.d, C.armor.b);
    r.capsule(cx + 4.8, shY + 11.6, cx + 8.4, shY + 9.4, 0.6, 0.6, C.armor.d, C.armor.b);
    // V dorada de la cintura
    r.capsule(cx - 7.8, waistY - 2.4, cx, waistY + 5.4, 1.1, 1.1, C.gold.d);
    r.capsule(cx + 7.8, waistY - 2.4, cx, waistY + 5.4, 1.1, 1.1, C.gold.d);
    r.capsule(cx - 7.8, waistY - 3.2, cx, waistY + 4.6, 0.9, 0.9, C.gold.b);
    r.capsule(cx + 7.8, waistY - 3.2, cx, waistY + 4.6, 0.9, 0.9, C.gold.b);
    K.badge(r, cx + a.turn * 0.8, shY + 6.0, 3.8, C.teal.d, C.teal.b, C.armor.l);
  }
  // cuello alto
  const col = [[cx - 4.8, shY - 5.6], [cx + 4.8, shY - 5.6], [cx + 6.6, shY + 0.8], [cx - 6.6, shY + 0.8]];
  shape(r, col, C.teal);
}

function head(a) {
  const { r, hx, hy, view, back } = a, H = C.hair;
  if (view === 'side') {
    // rapado: casquete fino
    shape(r, [[hx + 6.2, hy - 6.4], [hx + 4.0, hy - 10.4], [hx - 1.6, hy - 11.4], [hx - 6.0, hy - 9.0],
              [hx - 7.6, hy - 3.0], [hx - 6.8, hy + 3.0], [hx - 4.6, hy + 3.4], [hx - 5.0, hy - 4.6], [hx - 1.0, hy - 7.6], [hx + 3.4, hy - 7.6]], H);
    K.faceSide(r, a, FACE, a.p);
    shape(r, [[hx + 6.4, hy - 6.2], [hx + 4.4, hy - 10.6], [hx - 1.6, hy - 11.6], [hx - 6.0, hy - 9.2],
              [hx - 7.2, hy - 4.0], [hx - 5.6, hy - 1.0], [hx - 4.8, hy - 5.4], [hx - 1.4, hy - 7.8], [hx + 3.0, hy - 8.2]], H);
    return;
  }
  if (back) {
    K.headBack(r, a, FACE);
    shape(r, [[hx - 7.6, hy + 0.6], [hx - 8.0, hy - 5.6], [hx - 5.6, hy - 9.8], [hx, hy - 11.2], [hx + 5.6, hy - 9.8],
              [hx + 8.0, hy - 5.6], [hx + 7.6, hy + 0.6], [hx + 5.0, hy + 3.4], [hx - 5.0, hy + 3.4]], H);
    hilite(r, [[hx - 4.4, hy - 8.6], [hx + 0.4, hy - 9.8], [hx + 1.6, hy - 8.4], [hx - 3.0, hy - 7.0]], H);
    return;
  }
  K.faceFront(r, a, FACE, a.p, a.turn);
  // casquete rapado con entradas rectas
  shape(r, [[hx - 7.6, hy - 3.6], [hx - 8.0, hy - 6.6], [hx - 5.6, hy - 10.0], [hx, hy - 11.4], [hx + 5.6, hy - 10.0],
            [hx + 8.0, hy - 6.6], [hx + 7.6, hy - 3.6], [hx + 6.6, hy - 6.0], [hx + 4.6, hy - 7.0], [hx - 4.6, hy - 7.0], [hx - 6.6, hy - 6.0]], H);
  hilite(r, [[hx - 4.4, hy - 9.0], [hx + 0.4, hy - 10.2], [hx + 1.6, hy - 8.8], [hx - 3.0, hy - 7.8]], H);
  // degradado en las sienes
  r.rect(hx - 7.6, hy - 4.2, 1.6, 2.6, C.skinSh.b); r.rect(hx + 6.2, hy - 4.2, 1.6, 2.6, C.skinSh.b);
}

function shoulder(a, x, y, side, bodySide, isFar) {
  const W = K.far(C.armor, isFar), r = a.r;
  r.disc(x + side * 1.4, y + 1.4, 5.4, W.d);
  r.disc(x + side * 1.4 - 0.8, y + 0.6, 5.0, W.b, W.d);
  r.disc(x + side * 0.4 - 1.2, y - 0.8, 2.2, W.l, W.b);
  r.capsule(x - side * 2.4, y + 5.0, x + side * 5.2, y + 5.4, 0.8, 0.8, W.d, W.b);
}

export default {
  id: 'atlas', name: 'COLLECTIVE CRUSADER', title: 'Embrace collective intelligence',
  blurb: 'Muro de la primera linea. Placas blancas, voluntad de acero y pasos que hacen temblar el suelo.',
  traits: ['Peto en zigzag', 'Brazales dorados', 'Espinilleras de corona'],
  accent: '#3A8CA0',
  draw: (r, view, turn, p, flip) => K.compose(r, view, turn, p, flip, {
    sh: 11.6, hip: 5.4,
    leg: (a, hipX, cfg, side, f) => K.leg(a.r, hipX, a.hipY, cfg, a.view, side, f, legSpec),
    arm: (a, sx, sy, cfg, side, fore, bs, f) => K.arm(a.r, sx, sy, cfg, side, fore, armSpec, f),
    torso, head, shoulder
  })
};
