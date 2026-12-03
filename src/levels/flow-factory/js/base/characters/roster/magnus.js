/* ============================================================================
   PERSONAJE · MAGNUS — Capitan de la Flota
   Capitan con barba, casaca azul de cuello alto, fajin rojo y capa forrada.
   Asimetrico: emblema dorado en su hombro derecho, discos del fajin a su izquierda.
   ========================================================================== */

import { ramp, rgb, shape, hilite } from '../rig/index.js';
import * as K from '../kit/humanoidKit.js';

const C = {
  skin:   ramp('#B67C54', '#E8B48C', '#F8D2AC'),
  skinSh: ramp('#94603E', '#CC966C', '#E8B48C'),
  hair:   ramp('#38200F', '#684224', '#906438'),
  coat:   ramp('#182A60', '#2E4C9C', '#4A6CC2'),
  coatDk: ramp('#101C44', '#1E3474', '#2E4C9C'),
  vest:   ramp('#5264A6', '#7C8ED6', '#A2B2EE'),
  shirt:  ramp('#9CA2BA', '#DCE0EC', '#FFFFFF'),
  sash:   ramp('#5A201A', '#8E3A2E', '#B65640'),
  lining: ramp('#4A1020', '#8A2436', '#B23C4C'),
  pants:  ramp('#222A5E', '#38448A', '#5262A8'),
  boot:   ramp('#1C1230', '#3A2A5C', '#584482'),
  gold:   ramp('#9A6A0C', '#E0A62A', '#F8D468'),
  iris:   ramp('#22344C', '#3E5C80', '#6A8AB0'),
  ink: rgb('#14101A'), lip: rgb('#8A4A3C')
};
const FACE = { skin: C.skin, skinSh: C.skinSh, male: true, iris: C.iris, ink: C.ink, brow: C.hair.d, browH: 1.5,
               lipD: C.lip, lipB: C.lip, beard: { pal: C.hair, type: 'full' } };

const bootSpec = {
  pal: C.boot, sole: ramp('#0E0A1A', '#1E1630', '#2E2446'), top: 31, r: [3.9, 4.2], heel: 'flat',
  deco(r, x, y, d, isFar) {
    const B = K.far(C.boot, isFar);
    // rodillera en punta
    const kp = [[x - 5.0, y - 30], [x, y - 35.4], [x + 5.0, y - 30], [x + 4.4, y - 25.4], [x, y - 23], [x - 4.4, y - 25.4]];
    r.poly(kp, B.d);
    r.poly(kp.map(q => [q[0] - 0.8, q[1] - 0.9]), B.b, B.d);
    r.px(x - 1.6, y - 32.6, B.l); r.px(x - 2.4, y - 31.4, B.l);
    r.capsule(x - 3.0, y - 22, x - 2.8, y - 12, 0.7, 0.7, B.l, B.b);
    r.capsule(x - 4.4, y - 9.6, x + 3.6 + d * 2, y - 9.6, 0.7, 0.7, B.d, B.b);
  }
};
const legSpec = { pal: C.pants, rT: [4.9, 3.7], rS: [3.6, 3.1], spread: 3.8, boot: (r, x, y, d, f) => K.boot(r, x, y, d, f, bootSpec) };
// casaca de manga corta sobre camisa blanca con puno
const armSpec = { upper: C.shirt, fore: C.shirt, hand: C.skin, rU: [3.9, 3.4], rF: [3.5, 3.0], handR: 3.0,
                  sleeve: { pal: C.coat, t: 0.62, r: 4.7 }, cuff: { pal: C.shirt, r: 3.5 } };

/* faldones de la casaca con forro rojo */
function behind(a) {
  const { r, cx, waistY, hipY, sw, lift, view } = a;
  const s2 = sw * 0.6, lf = lift * 0.4;
  if (view === 'side') {
    shape(r, [[cx - 4, waistY + 2], [cx + 5.6, waistY + 3], [cx + 6.4 + s2 * 0.4, hipY + 26], [cx + 2.0 + s2, hipY + 30 - lf]], C.lining);
    shape(r, [[cx - 7.4, waistY - 2], [cx + 1.6, waistY + 2], [cx + 2.6 + s2 * 0.6, hipY + 28 - lf * 0.5],
              [cx - 6.0 + s2 * 1.6 - lf * 0.5, hipY + 38 - lf], [cx - 12.4 + s2 * 2 - lf * 0.6, hipY + 34 - lf], [cx - 9.6, hipY + 8]], C.coat);
    r.capsule(cx - 6.0, hipY + 2, cx - 8.4 + s2 * 1.6, hipY + 32 - lf, 0.8, 0.8, C.coat.d, C.coat.b);
    r.capsule(cx - 2.6, hipY + 4, cx - 3.0 + s2, hipY + 30 - lf, 0.7, 0.7, C.coat.l, C.coat.b);
    return;
  }
  if (a.back) return;
  shape(r, [[cx - 8, hipY - 2], [cx + 9.6, hipY - 2], [cx + 14.0 + s2, hipY + 34 - lf], [cx + 6 + s2, hipY + 30 - lf], [cx - 12.6 + s2, hipY + 32 - lf]], C.lining);
  for (const s of [-1, 1]) {
    shape(r, [[cx + s * 6.6, waistY], [cx + s * 10.4, waistY + 2], [cx + s * 15.6 + s2, hipY + 22 - lf * 0.5],
              [cx + s * 16.6 + s2 * 1.4, hipY + 37 - lf], [cx + s * (s > 0 ? 13.4 : 10.6) + s2 * 1.2, hipY + 40 - lf], [cx + s * (s > 0 ? 11.0 : 8.4), hipY + 14]], C.coat);
    r.capsule(cx + s * 11.4, hipY + 4, cx + s * 13.6 + s2 * 1.2, hipY + 36 - lf, 0.8, 0.8, s < 0 ? C.coat.l : C.coat.d, C.coat.b);
  }
}

function sash(r, cx, y, hw, discs) {
  r.poly([[cx - hw, y], [cx + hw, y], [cx + hw + 0.3, y + 7.4], [cx - hw - 0.3, y + 7.4]], C.sash.d);
  r.poly([[cx - hw, y - 0.6], [cx + hw - 0.6, y - 0.6], [cx + hw - 0.3, y + 6.4], [cx - hw - 0.3, y + 6.4]], C.sash.b, C.sash.d);
  r.capsule(cx - hw + 1, y + 1.6, cx + hw - 2, y + 2.6, 0.6, 0.6, C.sash.l, C.sash.b);
  r.capsule(cx - hw + 1, y + 4.6, cx + hw - 2, y + 4.0, 0.6, 0.6, C.sash.d, C.sash.b);
  if (discs !== null) {
    for (const [dx, dy, R] of [[discs, 1.2, 2.8], [discs + 1.0, 7.4, 2.3]]) {
      r.disc(cx + dx, y + dy, R, C.gold.d); r.disc(cx + dx - 0.5, y + dy - 0.6, R - 0.5, C.gold.b, C.gold.d);
      r.px(cx + dx - 1, y + dy - 1.2, C.gold.l);
    }
  }
}

function torso(a) {
  const { r, cx, shY, waistY, hipY, view, back, sw } = a, s2 = sw * 0.4;
  if (view === 'side') {
    shape(r, [[cx - 6.2, waistY + 2], [cx + 6.4, waistY + 2], [cx + 6.6, hipY + 3.4], [cx - 6.6, hipY + 3.4]], C.pants);
    // faldon delantero
    shape(r, [[cx + 2.6, waistY + 4], [cx + 6.8, waistY + 4], [cx + 6.6 + s2, hipY + 22], [cx + 4.0 + s2, hipY + 24]], C.vest);
    const body = [[cx - 7.8, shY], [cx + 7.0, shY + 0.5], [cx + 8.4, shY + 8], [cx + 6.2, waistY + 2], [cx - 6.4, waistY + 2], [cx - 8.0, shY + 8]];
    shape(r, body, C.coat);
    shape(r, [[cx + 3.2, shY + 2], [cx + 7.2, shY + 2.6], [cx + 8.4, shY + 8], [cx + 6.4, waistY], [cx + 3.4, waistY]], C.vest);
    r.px(cx + 5.2, shY + 6, C.gold.b); r.px(cx + 5.4, shY + 10, C.gold.b); r.px(cx + 5.0, shY + 14, C.gold.b);
    hilite(r, [[cx - 4.8, shY + 2], [cx - 2.0, shY + 1.6], [cx - 2.0, waistY - 5], [cx - 4.6, waistY - 4]], C.coat);
    sash(r, cx, waistY - 2.4, 6.6, a.near === 'L' ? 1.0 : null);
    return;
  }
  const n = a.turn !== 0 ? 1.2 : 0;
  shape(r, [[cx - 8.0, waistY + 2], [cx + 8.0, waistY + 2], [cx + 8.8, hipY + 3], [cx, hipY + 7.4], [cx - 8.8, hipY + 3]], C.pants);
  const body = [[cx - 12.4 + n, shY], [cx + 12.4 - n, shY], [cx + 11.4 - n, shY + 9], [cx + 8.2, waistY + 2], [cx - 8.2, waistY + 2], [cx - 11.4 + n, shY + 9]];
  shape(r, body, C.coat);
  if (back) {
    // espalda de la casaca: cae hasta la pantorrilla, abertura central
    const lf = a.lift * 0.4;
    const tailP = [[cx - 8.6, waistY], [cx + 8.6, waistY], [cx + 14.6 + s2, hipY + 26 - lf * 0.5], [cx + 13.0 + s2 * 1.6, hipY + 39 - lf],
                   [cx + 5.0 + s2 * 1.4, hipY + 36 - lf], [cx + 0.6 + s2, hipY + 40 - lf], [cx - 4.6 + s2 * 1.4, hipY + 36 - lf],
                   [cx - 13.0 + s2 * 1.6, hipY + 39 - lf], [cx - 14.6 + s2, hipY + 26 - lf * 0.5]];
    shape(r, tailP, C.coat);
    r.capsule(cx, waistY + 6, cx + 0.4 + s2, hipY + 36 - lf, 0.8, 0.8, C.coat.d, C.coat.b);
    r.capsule(cx - 6, waistY + 6, cx - 9.6 + s2 * 1.4, hipY + 34 - lf, 0.7, 0.7, C.coat.l, C.coat.b);
    r.capsule(cx + 6, waistY + 6, cx + 9.6 + s2 * 1.4, hipY + 34 - lf, 0.7, 0.7, C.coat.d, C.coat.b);
    r.capsule(cx, shY + 4, cx, waistY - 3, 0.6, 0.6, C.coat.d, C.coat.b);
    hilite(r, [[cx - 10.2 + n, shY + 1.6], [cx - 5.4, shY + 1.4], [cx - 4.6, waistY - 6], [cx - 8.0, waistY - 5]], C.coat);
    sash(r, cx, waistY - 2.4, 8.6, null);
    return;
  }
  // faldon frontal azul claro (cae del fajin hasta la rodilla)
  shape(r, [[cx - 3.6, waistY + 4], [cx + 4.4, waistY + 4], [cx + 4.0 + s2, hipY + 21], [cx + 0.6 + s2 * 1.4, hipY + 24.6], [cx - 3.0 + s2, hipY + 21]], C.vest);
  r.capsule(cx + 0.4, waistY + 6, cx + 0.6 + s2, hipY + 20, 0.6, 0.6, C.vest.d, C.vest.b);
  hilite(r, [[cx - 9.8 + n, shY + 2], [cx - 6.4, shY + 1.6], [cx - 5.6, waistY - 5], [cx - 8.2, waistY - 4]], C.coat);
  // chaleco con doble botonadura
  const vest = [[cx - 4.6, shY + 1], [cx + 6.4, shY + 1], [cx + 6.0, waistY - 1], [cx - 4.0, waistY - 1]];
  shape(r, vest, C.vest);
  for (let i = 0; i < 4; i++) {
    const y = shY + 6.4 + i * 3.4;
    r.px(cx - 2.4, y, C.gold.b); r.px(cx + 4.2, y, C.gold.b);
    r.capsule(cx - 1.4, y + 0.2, cx + 3.2, y + 0.2, 0.5, 0.5, C.vest.d, C.vest.b);
  }
  // solapas oscuras y ribete dorado
  shape(r, [[cx - 9.4 + n, shY + 0.4], [cx - 4.6, shY + 0.4], [cx - 3.8, waistY - 1], [cx - 6.0, waistY - 1]], C.coatDk);
  for (let i = 0; i < 3; i++) r.px(cx - 6.6, shY + 5 + i * 4, C.gold.b);
  // corbatin blanco
  shape(r, [[cx - 2.8, shY - 2.6], [cx + 4.4, shY - 2.6], [cx + 3.4, shY + 4.4], [cx + 0.8, shY + 7.2], [cx - 1.8, shY + 4.4]], C.shirt);
  r.capsule(cx + 0.8, shY - 1, cx + 0.8, shY + 5, 0.5, 0.5, C.shirt.d, C.shirt.b);
  sash(r, cx, waistY - 2.4, 8.8, 5.6);
}

/* cuello alto alzado: dos alas en punta que flanquean la mandibula */
function collar(a) {
  const { r, cx, shY, view, back } = a;
  if (view === 'side') {
    shape(r, [[cx - 6.4, shY + 1.4], [cx + 5.6, shY + 2.4], [cx + 8.6, shY - 9.4], [cx + 3.0, shY - 4.6], [cx - 6.6, shY - 7.0]], C.coat);
    r.capsule(cx + 4.4, shY + 0.6, cx + 7.6, shY - 7.6, 0.7, 0.7, C.coat.l, C.coat.b);
    return;
  }
  if (back) return;
  for (const s of [-1, 1]) {
    const w = [[cx + s * 3.6, shY + 2.6], [cx + s * 11.4, shY - 0.4], [cx + s * 13.0, shY - 11.4], [cx + s * 7.4, shY - 6.4], [cx + s * 4.4, shY - 2.4]];
    shape(r, w, s < 0 ? C.coat : C.coatDk);
    r.capsule(cx + s * 10.6, shY - 1.6, cx + s * 12.2, shY - 9.4, 0.7, 0.7, C.coat.l, s < 0 ? C.coat.b : C.coatDk.b);
  }
}
function over(a) {
  if (!a.back) return;
  const { r, cx, shY } = a;
  shape(r, [[cx - 12.6, shY + 1.0], [cx - 13.0, shY - 10.6], [cx - 6.0, shY - 6.4], [cx, shY - 7.6], [cx + 6.0, shY - 6.4],
            [cx + 13.0, shY - 10.6], [cx + 12.6, shY + 1.0], [cx, shY + 3.6]], C.coat);
  r.capsule(cx - 11.6, shY - 8.6, cx - 6.0, shY - 5.0, 0.7, 0.7, C.coat.l, C.coat.b);
  r.capsule(cx, shY - 6, cx, shY + 2, 0.6, 0.6, C.coat.d, C.coat.b);
}

function head(a) {
  const { r, hx, hy, view, back } = a, H = C.hair;
  if (view === 'side') {
    shape(r, [[hx + 5.6, hy - 8.0], [hx + 3.6, hy - 12.6], [hx - 2.0, hy - 13.8], [hx - 7.4, hy - 11.0], [hx - 9.2, hy - 4.6],
              [hx - 8.2, hy + 3.4], [hx - 5.0, hy + 4.6], [hx - 4.8, hy - 1.0], [hx - 5.4, hy - 5.0], [hx - 1.6, hy - 8.0], [hx + 3.0, hy - 8.6]], H);
    K.faceSide(r, a, FACE, a.p);
    // peinado hacia atras con volumen
    shape(r, [[hx + 6.6, hy - 6.4], [hx + 5.6, hy - 12.4], [hx + 0.6, hy - 15.0], [hx - 6.0, hy - 13.4], [hx - 8.6, hy - 8.0],
              [hx - 5.4, hy - 4.6], [hx - 2.4, hy - 1.4], [hx - 2.0, hy - 6.6], [hx + 2.4, hy - 8.6]], H);
    r.capsule(hx + 4.6, hy - 11.6, hx - 6.0, hy - 10.6, 0.7, 0.7, H.d, H.b);
    hilite(r, [[hx - 3.6, hy - 13.2], [hx + 1.8, hy - 14.2], [hx + 3.2, hy - 12.8], [hx - 2.2, hy - 11.6]], H);
    return;
  }
  if (back) {
    K.headBack(r, a, FACE);
    shape(r, [[hx - 8.2, hy + 2.0], [hx - 8.8, hy - 6.0], [hx - 6.2, hy - 12.2], [hx - 0.6, hy - 14.6], [hx + 5.0, hy - 13.2],
              [hx + 8.4, hy - 7.6], [hx + 8.6, hy + 2.0], [hx + 5.6, hy + 5.6], [hx, hy + 6.4], [hx - 5.6, hy + 5.6]], H);
    for (const [x0, y0, x1, y1] of [[-3.6, -12, -5.0, 3], [1.0, -13, 0.6, 4.6], [5.0, -11, 5.6, 2.6]])
      r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, 0.7, 0.7, H.d, H.b);
    hilite(r, [[hx - 4.6, hy - 12.2], [hx + 0.8, hy - 13.4], [hx + 2.4, hy - 12.0], [hx - 3.0, hy - 10.6]], H);
    return;
  }
  K.faceFront(r, a, FACE, a.p, a.turn);
  // bigote sobre la barba
  r.capsule(hx + a.ox - 3.2, hy + 4.6, hx + a.ox - 0.6, hy + 4.0, 0.9, 0.8, H.d);
  r.capsule(hx + a.ox + 3.2, hy + 4.6, hx + a.ox + 0.6, hy + 4.0, 0.9, 0.8, H.d);
  // cabello castano peinado hacia atras, entradas marcadas
  shape(r, [[hx - 7.8, hy - 0.6], [hx - 8.8, hy - 6.6], [hx - 6.6, hy - 12.4], [hx - 1.4, hy - 15.0], [hx + 4.4, hy - 14.2],
            [hx + 8.2, hy - 10.0], [hx + 8.6, hy - 4.6], [hx + 7.8, hy - 0.6], [hx + 6.8, hy - 5.4], [hx + 4.4, hy - 7.8],
            [hx + 0.6, hy - 6.8], [hx - 4.0, hy - 7.8], [hx - 6.8, hy - 5.0]], H);
  for (const [x0, y0, x1, y1] of [[-3.6, -8.4, -4.6, -13.2], [0.6, -7.4, 0.4, -14.2], [4.4, -8.4, 5.0, -13.0]])
    r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, 0.6, 0.6, H.d, H.b);
  hilite(r, [[hx - 5.6, hy - 11.6], [hx - 1.6, hy - 13.6], [hx - 0.6, hy - 11.6], [hx - 4.4, hy - 9.6]], H);
  hilite(r, [[hx + 1.6, hy - 13.2], [hx + 4.0, hy - 12.6], [hx + 3.6, hy - 10.4], [hx + 1.6, hy - 10.8]], H);
}

function shoulder(a, x, y, side, bodySide, isFar) {
  if (bodySide !== 'R' || a.back) return;          // emblema dorado solo en su hombro derecho
  const G = K.far(C.gold, isFar), r = a.r;
  r.disc(x + side * 0.8, y + 4.4, 3.5, G.d);
  r.disc(x + side * 0.8 - 0.5, y + 3.8, 3.0, G.b, G.d);
  r.disc(x + side * 0.8, y + 4.2, 1.3, K.far(C.shirt, isFar).l);
}

export default {
  id: 'magnus', name: 'MAGNUS', title: 'Capitan de la Flota',
  blurb: 'Veterano de mil travesias. Manda con calma, casaca impecable y una mirada que ordena sin hablar.',
  traits: ['Cuello alzado', 'Fajin con discos', 'Capa forrada en rojo'],
  accent: '#4A6CC2',
  draw: (r, view, turn, p, flip) => K.compose(r, view, turn, p, flip, {
    sh: 11.8, hip: 5.4,
    behind, mid: collar, over,
    leg: (a, hipX, cfg, side, f) => K.leg(a.r, hipX, a.hipY, cfg, a.view, side, f, legSpec),
    arm: (a, sx, sy, cfg, side, fore, bs, f) => K.arm(a.r, sx, sy, cfg, side, fore, armSpec, f),
    torso, head, shoulder
  })
};
