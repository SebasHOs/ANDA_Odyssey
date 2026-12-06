/* ============================================================================
   PERSONAJE · LYRA — Agente de Enlace
   Heroina de melena negra larga, traje crema y morado, pantalon azul verdoso.
   ========================================================================== */

import { ramp, rgb, shape, hilite } from '../rig/index.js';
import * as K from '../kit/humanoidKit.js';

const C = {
  skin:   ramp('#B47E56', '#E8B68A', '#F8D6B0'),
  skinSh: ramp('#96623E', '#CC9668', '#E8B68A'),
  hair:   ramp('#090A14', '#171A2C', '#2C3562'),
  purple: ramp('#281E3E', '#493A6A', '#6A5A92'),
  cream:  ramp('#B69E50', '#EED98C', '#FBF0BC'),
  pants:  ramp('#22505E', '#3E7C92', '#5E9EB2'),
  navy:   ramp('#141E36', '#273C64', '#3E5C8E'),
  gold:   ramp('#9A6A0C', '#E0A62A', '#F8D468'),
  grey:   ramp('#5E5E6A', '#9A9AA6', '#D0D0DA'),
  sole:   ramp('#18122A', '#2A2040', '#3E3258'),
  iris:   ramp('#2A2218', '#4A3A26', '#6E5A3C'),
  rim: rgb('#3E7CC4'), rim2: rgb('#2A4E8C'),
  ink: rgb('#120E18'), lipD: rgb('#9A4E4A'), lipB: rgb('#C47670')
};
const FACE = { skin: C.skin, skinSh: C.skinSh, male: false, iris: C.iris, ink: C.ink, brow: C.hair.d, browH: 1.0,
               lipD: C.lipD, lipB: C.lipB };

const bootSpec = {
  pal: C.purple, sole: C.sole, top: 28, r: [3.6, 3.9], heel: 'high',
  deco(r, x, y, d, isFar) {
    const B = K.far(C.purple, isFar);
    // caña con pico delantero hacia arriba
    const top = [[x - 4.6, y - 26], [x - 4.2, y - 31], [x + 0.6 + d * 2, y - 28.6], [x + 4.6 + d, y - 33.4], [x + 4.6, y - 24], [x - 4.4, y - 23]];
    r.poly(top, B.d);
    r.poly(top.map(q => [q[0] - 0.8, q[1] - 0.9]), B.b, B.d);
    r.capsule(x - 3.2, y - 27, x - 2.8, y - 12, 0.7, 0.7, B.l, B.b);
  }
};
const legSpec = { pal: C.pants, rT: [4.8, 3.3], rS: [3.3, 2.8], spread: 4.2, boot: (r, x, y, d, f) => K.boot(r, x, y, d, f, bootSpec) };
const armBase = { upper: C.purple, fore: C.purple, hand: C.purple, rU: [3.3, 2.8], rF: [2.9, 2.4], handR: 2.7,
  handDeco(r, fx, fy, side, isFar) { const S = K.far(C.skin, isFar); r.px(fx + 0.4, fy + 1.6, S.b); r.px(fx - 0.8, fy + 1.8, S.b); r.px(fx + 1.4, fy + 0.8, S.b); } };
const armGold = Object.assign({}, armBase, { cuff: { pal: C.gold, r: 2.9 } });   // pulsera en su muneca derecha

/* melena: tres usos segun la vista */
function hairBehind(a) {
  const { r, hx, hy, sw, view } = a, H = C.hair, s2 = sw * 0.5;
  if (view === 'side') {
    const m = [[hx + 1, hy - 12], [hx - 8.4, hy - 10], [hx - 11.6, hy - 2], [hx - 12.6 - s2, hy + 14], [hx - 14.0 - s2 * 1.6, hy + 28],
               [hx - 10.4 - s2 * 2, hy + 38.6], [hx - 5.6 - s2, hy + 31], [hx - 3.4, hy + 18], [hx - 3.6, hy + 4]];
    shape(r, m, H);
    r.capsule(hx - 8.4, hy + 4, hx - 10.6 - s2, hy + 30, 0.8, 0.8, H.l, H.b);
    r.capsule(hx - 5.6, hy + 8, hx - 7.4 - s2, hy + 30, 0.7, 0.7, H.d, H.b);
    r.capsule(hx - 11.4, hy + 6, hx - 12.6 - s2, hy + 22, 0.6, 0.6, C.rim2, H.b);
    return;
  }
  if (a.back) return;
  for (const s of [-1, 1]) {
    const m = [[hx + s * 5, hy - 10], [hx + s * 11.0, hy - 5], [hx + s * 14.6, hy + 6], [hx + s * 18.6 + s2, hy + 16],
               [hx + s * 17.4 + s2 * 1.2, hy + 24], [hx + s * 19.8 + s2 * 1.6, hy + 32], [hx + s * 16.0 + s2 * 1.8, hy + 41],
               [hx + s * 11.6 + s2 * 1.6, hy + 37], [hx + s * 8.0 + s2, hy + 40], [hx + s * 6.0, hy + 20], [hx + s * 4.0, hy + 6]];
    shape(r, m, H);
    r.capsule(hx + s * 12.6, hy + 4, hx + s * 15.4 + s2, hy + 34, 0.8, 0.8, H.l, H.b);
    r.capsule(hx + s * 9.6, hy + 10, hx + s * 11.0 + s2, hy + 36, 0.7, 0.7, H.d, H.b);
    r.capsule(hx + s * 16.6, hy + 12, hx + s * 18.2 + s2, hy + 30, 0.6, 0.6, C.rim2, H.b);
    r.capsule(hx + s * 17.0, hy + 18, hx + s * 18.0 + s2, hy + 26, 0.5, 0.5, C.rim, C.rim2);
  }
  shape(r, [[hx - 6, hy + 2], [hx + 6, hy + 2], [hx + 8, hy + 16], [hx - 8, hy + 16]], H);
}
function hairOver(a) {
  if (!a.back) return;
  const { r, hx, hy, sw } = a, H = C.hair, s2 = sw * 0.5;
  const m = [[hx - 8.8, hy - 4], [hx - 7.4, hy - 11.4], [hx - 1.6, hy - 14], [hx + 4.4, hy - 13.2], [hx + 8.8, hy - 8.6],
             [hx + 11.6, hy + 4], [hx + 14.6 + s2, hy + 20], [hx + 12.6 + s2 * 1.6, hy + 36], [hx + 7.4 + s2 * 2, hy + 40.6],
             [hx + 2.4 + s2 * 1.6, hy + 36.6], [hx - 3.0 + s2 * 1.6, hy + 41], [hx - 9.0 + s2 * 1.6, hy + 36.4],
             [hx - 13.6 + s2, hy + 22], [hx - 11.6, hy + 4]];
  shape(r, m, H);
  for (const [x0, y0, x1, y1] of [[-5.6, -8, -8.6, 34], [-1.6, -11, -2.4, 37], [2.6, -11, 3.4, 35], [6.6, -8, 9.4, 34]])
    r.capsule(hx + x0, hy + y0, hx + x1 + s2 * 1.4, hy + y1, 0.7, 0.7, H.d, H.b);
  r.capsule(hx - 10.4, hy + 6, hx - 11.6 + s2, hy + 28, 0.8, 0.8, H.l, H.b);
  r.capsule(hx + 4.6, hy - 2, hx + 6.2 + s2, hy + 30, 0.8, 0.8, H.l, H.b);
  hilite(r, [[hx - 5.0, hy - 11.6], [hx + 0.6, hy - 12.8], [hx + 2.2, hy - 11.4], [hx - 3.4, hy - 9.8]], H);
  r.capsule(hx - 4.0, hy - 12.2, hx + 1.0, hy - 12.8, 0.6, 0.6, C.rim, H.l);
}

function torso(a) {
  const { r, cx, shY, waistY, hipY, view, back } = a;
  if (view === 'side') {
    shape(r, [[cx - 5.8, waistY + 1], [cx + 6.0, waistY + 1], [cx + 6.6, hipY + 3.4], [cx - 6.8, hipY + 3.4]], C.pants);
    const body = [[cx - 6.6, shY], [cx + 6.0, shY + 0.5], [cx + 7.4, shY + 8], [cx + 4.8, waistY + 1], [cx - 5.2, waistY + 1], [cx - 6.6, shY + 8]];
    shape(r, body, C.cream);
    r.capsule(cx + 4.4, shY + 7, cx + 5.4, shY + 10, 2.6, 2.1, C.cream.l, C.cream.b);
    shape(r, [[cx - 6.6, shY - 0.4], [cx + 4.6, shY], [cx + 5.4, shY + 4.6], [cx - 1.0, shY + 3.6], [cx - 3.4, waistY - 2], [cx - 6.4, waistY - 3]], C.purple);
    shape(r, [[cx - 5.8, waistY - 1.6], [cx + 5.6, waistY - 1.6], [cx + 6.0, waistY + 2.4], [cx - 6.0, waistY + 2.4]], C.navy);
    return;
  }
  const n = a.turn !== 0 ? 1.2 : 0;
  // cadera: pantalon con paneles crema y borde morado
  shape(r, [[cx - 7.4, waistY + 1], [cx + 7.4, waistY + 1], [cx + 9.4, hipY + 2], [cx, hipY + 8], [cx - 9.4, hipY + 2]], C.pants);
  r.capsule(cx, hipY - 2, cx, hipY + 6.6, 0.6, 0.6, C.pants.d, C.pants.b);
  if (!back) for (const s of [-1, 1]) {
    r.poly([[cx + s * 6.4, waistY + 2], [cx + s * 9.2, hipY + 0.4], [cx + s * 9.6, hipY + 4.6], [cx + s * 4.6, waistY + 3.6]], C.purple.b);
    r.poly([[cx + s * 6.0, waistY + 2], [cx + s * 8.0, hipY - 0.4], [cx + s * 4.2, waistY + 3.6]], C.cream.b);
  }
  // corse crema
  const body = [[cx - 10.0 + n, shY], [cx + 10.0 - n, shY], [cx + 9.0 - n, shY + 8], [cx + 5.8, waistY + 1.4], [cx - 5.8, waistY + 1.4], [cx - 9.0 + n, shY + 8]];
  shape(r, body, back ? C.purple : C.cream);
  if (back) {
    shape(r, [[cx - 5.6, shY + 8], [cx + 5.6, shY + 8], [cx + 5.0, waistY], [cx - 5.0, waistY]], C.cream);
    r.capsule(cx, shY + 9, cx, waistY - 1, 0.6, 0.6, C.cream.d, C.cream.b);
  } else {
    hilite(r, [[cx - 7.6 + n, shY + 5.6], [cx - 4.6, shY + 5.2], [cx - 3.6, waistY - 4], [cx - 5.8, waistY - 3]], C.cream);
    r.capsule(cx - 3.8, shY + 8.4, cx - 3.2, shY + 10, 2.8, 2.4, C.cream.l, C.cream.b);
    r.capsule(cx + 3.2, shY + 8.4, cx + 3.8, shY + 10, 2.8, 2.4, C.cream.l, C.cream.b);
    r.capsule(cx, shY + 14, cx, waistY - 1.6, 0.6, 0.6, C.cream.d, C.cream.b);
    r.capsule(cx - 4.4, shY + 13, cx - 3.6, waistY - 1.6, 0.5, 0.5, C.cream.d, C.cream.b);
    r.capsule(cx + 4.4, shY + 13, cx + 3.6, waistY - 1.6, 0.5, 0.5, C.cream.d, C.cream.b);
    // canesu morado con pico central y escote
    const yoke = [[cx - 10.0 + n, shY - 0.2], [cx + 10.0 - n, shY - 0.2], [cx + 9.4 - n, shY + 5.4], [cx + 4.8, shY + 3.6],
                  [cx, shY + 8.4], [cx - 4.8, shY + 3.6], [cx - 9.4 + n, shY + 5.4]];
    shape(r, yoke, C.purple);
    r.poly([[cx - 3.6, shY - 1.4], [cx + 3.6, shY - 1.4], [cx, shY + 3.6]], C.skin.d);
    r.poly([[cx - 3.6, shY - 2.2], [cx + 2.8, shY - 2.2], [cx - 0.4, shY + 2.6]], C.skin.b, C.skin.d);
    K.badge(r, cx - 5.4 + a.turn * 0.6, shY + 4.6, 2.9, C.grey.d, C.grey.b, C.grey.l);
  }
  // cinturon azul en V con hebilla de rombo
  const bl = [[cx - 6.6, waistY - 1.6], [cx + 6.6, waistY - 1.6], [cx + 7.2, waistY + 1.8], [cx, waistY + (back ? 2.6 : 5.0)], [cx - 7.2, waistY + 1.8]];
  shape(r, bl, C.navy);
  if (!back) {
    r.poly([[cx, waistY - 1.2], [cx + 2.4, waistY + 1.6], [cx, waistY + 4.4], [cx - 2.4, waistY + 1.6]], C.grey.d);
    r.poly([[cx - 0.4, waistY - 0.8], [cx + 1.4, waistY + 1.4], [cx - 0.4, waistY + 3.4], [cx - 2.0, waistY + 1.4]], C.grey.l, C.grey.d);
  }
}

function head(a) {
  const { r, hx, hy, view, back } = a, H = C.hair;
  if (view === 'side') {
    K.faceSide(r, a, FACE, a.p);
    // casco de pelo: raya alta, cae por detras de la oreja
    shape(r, [[hx + 6.8, hy - 6.0], [hx + 5.4, hy - 11.6], [hx + 0.6, hy - 14.0], [hx - 5.6, hy - 12.6], [hx - 9.4, hy - 7.0],
              [hx - 10.2, hy + 2], [hx - 5.0, hy + 6.4], [hx - 4.6, hy - 1.0], [hx - 1.6, hy - 5.0], [hx + 2.8, hy - 7.6]], H);
    // mechon que enmarca la cara
    r.capsule(hx - 1.6, hy - 5.0, hx - 2.6, hy + 5.6, 1.6, 0.8, H.d);
    r.capsule(hx - 2.2, hy - 5.6, hx - 3.2, hy + 4.6, 1.2, 0.7, H.b, H.d);
    hilite(r, [[hx - 4.6, hy - 12.0], [hx + 0.8, hy - 13.0], [hx + 2.4, hy - 11.6], [hx - 3.2, hy - 10.2]], H);
    r.capsule(hx - 3.6, hy - 12.6, hx + 1.0, hy - 13.2, 0.6, 0.6, C.rim, H.l);
    return;
  }
  if (back) { K.headBack(r, a, FACE); return; }
  K.faceFront(r, a, FACE, a.p, a.turn);
  // raya ladeada; dos cortinas que enmarcan el rostro
  shape(r, [[hx - 8.4, hy + 5.0], [hx - 9.6, hy - 5.0], [hx - 7.2, hy - 11.6], [hx - 1.6, hy - 14.2], [hx + 4.4, hy - 13.4],
            [hx + 8.6, hy - 9.0], [hx + 9.6, hy - 2.0], [hx + 8.6, hy + 5.6], [hx + 7.2, hy - 1.0], [hx + 5.6, hy - 5.6],
            [hx + 1.6, hy - 8.4], [hx - 2.2, hy - 6.4], [hx - 5.6, hy - 5.0], [hx - 7.0, hy - 0.6]], H);
  r.capsule(hx + 1.6, hy - 13.0, hx + 1.4, hy - 8.4, 0.6, 0.6, H.d, H.b);                 // raya
  r.capsule(hx + 1.0, hy - 9.0, hx - 6.4, hy - 4.6, 0.7, 0.7, H.d, H.b);
  hilite(r, [[hx - 5.2, hy - 11.8], [hx - 0.4, hy - 13.0], [hx + 0.6, hy - 11.4], [hx - 3.8, hy - 9.8]], H);
  r.capsule(hx - 4.4, hy - 12.4, hx - 0.6, hy - 13.0, 0.6, 0.6, C.rim, H.l);
  r.capsule(hx + 4.0, hy - 12.2, hx + 7.4, hy - 9.4, 0.6, 0.6, C.rim2, H.b);
}

export default {
  id: 'lyra', name: 'CAPTAIN OWNERSHIP', title: 'Act like owners',
  blurb: 'Elegante y letal. Lee una sala antes de cruzar la puerta y nunca pierde la calma.',
  traits: ['Melena larga', 'Corse crema', 'Botas de tacon'],
  accent: '#7B66B4',
  draw: (r, view, turn, p, flip) => K.compose(r, view, turn, p, flip, {
    sh: 9.6, hip: 5.6,
    behind: hairBehind, over: hairOver,
    leg: (a, hipX, cfg, side, f) => K.leg(a.r, hipX, a.hipY, cfg, a.view, side, f, legSpec),
    arm: (a, sx, sy, cfg, side, fore, bs, f) => K.arm(a.r, sx, sy, cfg, side, fore, bs === 'R' ? armGold : armBase, f),
    torso, head
  })
};
