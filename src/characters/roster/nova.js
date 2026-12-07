/* ============================================================================
   PERSONAJE · NOVA — Vanguardia Solar
   El traje es asimetrico: brazo derecho con manga azul y codera dorada,
   brazo izquierdo con brazal blanco y hombrera grande. No se resuelve con
   un simple espejo: cada vista decide que lado queda a la vista.
   ========================================================================== */

import { CX, GROUND, BASE_PALETTE, rgb, ramp, dim, limb, shape, hilite, clamp, effects } from '../rig/index.js';

/* --------------------------------------------------------------- paleta */
const Q = {
  skin:   ramp('#8A4A22', '#BF6F34', '#DC8F4E'),
  skinSh: ramp('#6E3818', '#A05A28', '#BF6F34'),
  hair:   ramp('#0D0B15', '#1E1B2C', '#3B3760'),
  hairRim: rgb('#8D90E6'), hairRim2: rgb('#5C5AA6'),
  suit:   ramp('#B7A25C', '#E9DA94', '#F9F1C8'),
  teal:   ramp('#0F4A48', '#1C7A72', '#31A493'),
  navy:   ramp('#101A2E', '#1F2F4E', '#34496F'),
  armor:  ramp('#A2948E', '#E6DED6', '#FFFFFF'),
  grey:   ramp('#55504C', '#8A827A', '#B6AEA4'),
  tights: ramp('#26221F', '#453E37', '#5E564C'),
  gold:   ramp('#9A6A0C', '#E0A224', '#F8D262'),
  white:  ramp('#C9C9BE', '#F4F4EC', '#FFFFFF'),
  iris:   ramp('#34481E', '#5E7C3A', '#86A65A'),
  lipD: rgb('#5E2A26'), lipB: rgb('#8A4638'),
  ink: rgb('#17121C'),
  OUTLINE: BASE_PALETTE.OUTLINE
};
const FAR = {
  skin: dim(Q.skin, 0.74), navy: dim(Q.navy, 0.78), armor: dim(Q.armor, 0.76),
  gold: dim(Q.gold, 0.76), tights: dim(Q.tights, 0.78), grey: dim(Q.grey, 0.76)
};

/* ------------------------------------------------------------- emblema */
function emblem(r, x, y, R) {
  r.disc(x, y, R, Q.gold.d);
  r.disc(x - 0.4, y - 0.5, R - 0.5, Q.gold.b, Q.gold.d);
  r.disc(x, y, R - 1.9, Q.gold.d);
  r.disc(x, y, R - 2.8, Q.gold.l);
  r.px(x - R * 0.62, y - R * 0.62, Q.gold.l);
}

/* ---------------------------------------------------------------- bota */
function boot(r, x, y, d, far) {
  const G = far ? FAR.gold : Q.gold, W = far ? FAR.armor : Q.armor;
  // caña dorada
  limb(r, x, y - 20, x - 0.2 + d * 0.6, y - 10, 3.7, 4.0, G);
  // ribete blanco en pico
  r.poly([[x - 4.6, y - 27], [x, y - 23.0], [x + 4.6, y - 27], [x + 4.6, y - 20.6], [x - 4.6, y - 20.6]], G.d);
  r.poly([[x - 4.6, y - 26], [x, y - 22.0], [x + 4.0, y - 26], [x + 4.0, y - 21.4], [x - 4.6, y - 21.4]], G.b, G.d);
  // ribete blanco en V
  r.capsule(x - 4.4, y - 27.6, x, y - 23.6, 1.0, 1.0, W.b);
  r.capsule(x + 4.4, y - 27.6, x, y - 23.6, 1.0, 1.0, W.b);
  r.px(x - 4.6, y - 28.4, W.l); r.px(x + 4.4, y - 28.4, W.l);
  // vuelta del tobillo
  r.poly([[x - 4.8, y - 13.4], [x + 4.8 + d, y - 13.4], [x + 5.2 + d, y - 9.4], [x - 5.2, y - 9.4]], G.d);
  r.poly([[x - 4.8, y - 14.2], [x + 4.2 + d, y - 14.2], [x + 4.6 + d, y - 10.4], [x - 5.2, y - 10.4]], G.l, G.d);
  // empeine
  r.poly([[x - 4.0, y - 10], [x + 3.8 + d * 2, y - 10], [x + 4.6 + d * 3.6, y - 4], [x - 4.4, y - 4]], G.d);
  r.poly([[x - 4.0, y - 11], [x + 3.2 + d * 2, y - 11], [x + 3.8 + d * 3.6, y - 5], [x - 4.4, y - 5]], G.b, G.d);
  // suela y tacon alto
  r.poly([[x - 4.6, y - 4], [x + 4.6 + d * 3.6, y - 4], [x + 4.6 + d * 3.6, y], [x - 4.6, y]], G.d);
  r.poly([[x - 4.6 + (d ? 3.6 : 0), y - 4], [x + 4.0 + d * 3.6, y - 4], [x + 4.0 + d * 3.6, y - 2.2], [x - 4.6 + (d ? 3.6 : 0), y - 2.2]], G.b, G.d);
  if (d) { r.rect(x - 4.8, y - 5, 3.0, 5, Q.grey.d); r.rect(x - 1.6, y - 1.4, 2.4, 1.6, 0); }
}

/* -------------------------------------------------------------- pierna */
function leg(r, hipX, hipY, cfg, view, side, far) {
  const T = far ? FAR.tights : Q.tights, K = far ? FAR.grey : Q.grey;
  const SWX = view === 'side' ? 12 : 2.2;
  const spread = view === 'side' ? 0 : side * 4.6;
  const footX = hipX + spread + cfg.sw * SWX;
  const footY = GROUND - cfg.lift * (view === 'side' ? 11 : 10);
  const kneeX = hipX + spread * 0.55 + cfg.sw * SWX * 0.52 + (view === 'side' ? cfg.bend * 3.0 : 0);
  const kneeY = hipY + (footY - hipY) * 0.5 - cfg.bend * 2.4;
  limb(r, hipX, hipY, kneeX, kneeY, 4.8, 3.3, T);
  limb(r, kneeX, kneeY, footX, footY - 10, 3.3, 2.8, T);
  // rodillera hexagonal
  if (view !== 'back') {
    const kx = kneeX + (view === 'side' ? 1.4 : 0), ky = kneeY - 3.0;
    r.poly([[kx - 2.0, ky - 2.4], [kx + 2.0, ky - 2.4], [kx + 3.0, ky + 0.2], [kx + 1.6, ky + 3.0], [kx - 1.6, ky + 3.0], [kx - 3.0, ky + 0.2]], K.d);
    r.poly([[kx - 2.2, ky - 3.0], [kx + 1.4, ky - 3.0], [kx + 2.2, ky - 0.4], [kx + 1.0, ky + 2.0], [kx - 1.8, ky + 2.0], [kx - 3.0, ky - 0.4]], K.b, K.d);
    r.px(kx - 1.4, ky - 2.2, K.l);
  }
  boot(r, footX, footY, view === 'side' ? 1 : 0, far);
}

/* --------------------------------------------------------------- brazo */
/* style: 'sleeve' (manga azul + codera dorada) | 'bracer' (piel + brazal) */
function arm(r, sx, sy, cfg, side, fore, style, far) {
  const UA = 12.0, FA = 11.5;
  let ex, ey, hx, hy;
  if (cfg.mode === 'hips') {
    // postura base de NOVA: brazos caidos, punos cerrados
    if (fore > 0.8) { ex = sx - 0.8; ey = sy + 12.2; hx = sx + 1.6; hy = sy + 23.4; }
    else { ex = sx + side * 3.4; ey = sy + 11.8; hx = sx + side * 4.6; hy = sy + 23.0; }
  } else {
    const lat = 1 - fore, a1 = cfg.a;
    const k1 = clamp((Math.abs(a1) - 0.7) / 0.8, 0, 1);
    ex = sx + Math.sin(a1) * UA * fore + side * Math.sin(a1) * UA * k1 * lat + side * Math.abs(Math.sin(a1)) * 1.6 * lat;
    ey = sy + Math.cos(a1) * UA;
    const a2 = a1 + cfg.b;
    const k2 = clamp((Math.abs(a2) - 0.7) / 0.8, 0, 1);
    hx = ex + Math.sin(a2) * FA * fore + side * Math.sin(a2) * FA * k2 * lat + side * Math.abs(Math.sin(a2)) * 1.4 * lat;
    hy = ey + Math.cos(a2) * FA;
  }
  const SK = far ? FAR.skin : Q.skin, G = far ? FAR.gold : Q.gold;
  const dx = hx - ex, dy = hy - ey, Ln = Math.hypot(dx, dy) || 1;
  if (style === 'sleeve') {
    const N = far ? FAR.navy : Q.navy;
    limb(r, sx, sy, ex, ey, 3.3, 2.8, N);
    limb(r, ex, ey, hx, hy, 2.9, 2.4, N);
    // puno de la manga
    r.disc(hx - dx / Ln * 0.6, hy - dy / Ln * 0.6, 2.7, N.d);
    r.disc(hx - dx / Ln * 0.6 - 0.7, hy - dy / Ln * 0.6 - 0.8, 2.4, N.l, N.d);
    // codera dorada con punta hacia fuera
    r.poly([[ex - 2.6, ey - 2.0], [ex + 2.6, ey - 2.0], [ex + 2.0, ey + 2.2], [ex - 2.0, ey + 2.2]], G.d);
    r.poly([[ex - 2.6, ey - 2.8], [ex + 2.0, ey - 2.8], [ex + 1.4, ey + 1.2], [ex - 2.2, ey + 1.2]], G.b, G.d);
    r.capsule(ex + side * 1.4, ey - 0.8, ex + side * 3.6, ey - 3.0, 1.2, 0.6, G.d);
    r.capsule(ex + side * 1.2, ey - 1.4, ex + side * 3.2, ey - 3.4, 0.8, 0.5, G.l, G.d);
  } else {
    const W = far ? FAR.armor : Q.armor;
    limb(r, sx, sy, ex, ey, 3.3, 2.8, SK);
    // brazal blanco
    limb(r, ex + dx / Ln * 1.5, ey + dy / Ln * 1.5, hx - dx / Ln * 1.0, hy - dy / Ln * 1.0, 3.2, 2.7, W);
    r.disc(hx - dx / Ln * 1.2, hy - dy / Ln * 1.2, 2.9, W.d);
    r.disc(hx - dx / Ln * 1.2 - 0.7, hy - dy / Ln * 1.2 - 0.8, 2.6, W.b, W.d);
    // pieza dorada del codo
    r.poly([[ex - 2.8, ey - 1.8], [ex + 2.8, ey - 1.8], [ex + 1.8, ey + 2.8], [ex - 1.8, ey + 2.8]], G.d);
    r.poly([[ex - 2.8, ey - 2.6], [ex + 2.2, ey - 2.6], [ex + 1.2, ey + 1.8], [ex - 2.0, ey + 1.8]], G.b, G.d);
    r.capsule(ex + side * 1.4, ey - 0.6, ex + side * 3.6, ey - 3.2, 1.2, 0.6, G.d);
    r.capsule(ex + side * 1.2, ey - 1.2, ex + side * 3.2, ey - 3.6, 0.8, 0.5, G.l, G.d);
  }
  // puno cerrado
  const fx = hx + dx / Ln * 1.8, fy = hy + dy / Ln * 1.8;
  r.disc(fx, fy, 2.8, SK.d);
  r.disc(fx - 0.7, fy - 0.8, 2.5, SK.b, SK.d);
  r.px(fx - 1.2, fy - 1.4, SK.l);
  r.px(fx + 0.6, fy + 1.0, SK.d);
}

/* ------------------------------------------------------------ hombrera */
function pauldron(r, x, y, side, big, far) {
  const W = far ? FAR.armor : Q.armor;
  if (big) {
    const a = [[x - side * 3.4, y - 4.2], [x + side * 5.0, y - 3.4], [x + side * 6.6, y + 2.6], [x - side * 2.2, y + 3.6]];
    const b = [[x - side * 0.6, y + 2.6], [x + side * 6.4, y + 3.0], [x + side * 5.6, y + 9.4], [x + side * 1.4, y + 7.6]];
    shape(r, b, W);
    shape(r, a, W);
    r.poly([[x - side * 2.4, y - 3.6], [x + side * 2.6, y - 3.2], [x + side * 2.0, y - 1.4], [x - side * 2.0, y - 1.6]], W.l, W.b);
  } else {
    const a = [[x - side * 2.6, y - 3.0], [x + side * 3.0, y - 2.4], [x + side * 3.6, y + 1.6], [x - side * 1.6, y + 2.2]];
    shape(r, a, far ? FAR.grey : Q.armor);
    r.poly([[x - side * 2.0, y - 2.8], [x + side * 1.8, y - 2.6], [x + side * 1.4, y - 1.2], [x - side * 1.6, y - 1.2]], W.l, W.b);
  }
}

/* ---------------------------------------------------- faldon turquesa */
function tail(r, p, view, cx, hipY) {
  const sw = Math.sin(p.capePh) * p.capeAmp * 0.8;
  const lf = p.capeLift * 0.45;
  let pts;
  if (view === 'side') {
    pts = [[cx - 5.6, hipY - 2], [cx - 2.4, hipY - 1], [cx - 3.6 + sw * 0.6, hipY + 12 - lf * 0.4],
           [cx - 8.0 + sw * 1.8 - lf * 0.5, hipY + 25 - lf], [cx - 9.4 + sw * 1.2 - lf * 0.4, hipY + 12 - lf * 0.5]];
  } else if (view === 'back') {
    pts = [[cx - 6.0, hipY - 3], [cx + 6.0, hipY - 3], [cx + 5.0 + sw * 0.5, hipY + 12],
           [cx + 1.0 + sw * 1.4, hipY + 26 - lf], [cx - 4.4 + sw * 0.8, hipY + 14]];
  } else {
    pts = [[cx - 4.6, hipY + 3], [cx + 4.6, hipY + 3], [cx + 4.0 + sw * 0.5, hipY + 15],
           [cx + 1.8 + sw * 1.4, hipY + 25 - lf], [cx - 2.6 + sw * 0.8, hipY + 17]];
  }
  shape(r, pts, Q.teal);
  if (view === 'back') {
    r.capsule(cx - 1, hipY, cx + 0.4 + sw, hipY + 20 - lf, 0.7, 0.7, Q.teal.d, Q.teal.b);
    hilite(r, [[cx - 4.6, hipY - 2], [cx - 2.0, hipY - 2], [cx - 2.6, hipY + 9], [cx - 4.0, hipY + 9]], Q.teal);
  }
}

/* ----------------------------------------------------------- cinturon */
function belt(r, cx, y, hw) {
  r.poly([[cx - hw, y], [cx + hw, y], [cx + hw - 0.4, y + 5.6], [cx - hw + 0.4, y + 5.6]], Q.grey.d);
  r.poly([[cx - hw, y - 0.6], [cx + hw - 0.6, y - 0.6], [cx + hw - 1, y + 4.6], [cx - hw + 0.4, y + 4.6]], Q.grey.l, Q.grey.d);
  // segmentos / bolsillos
  for (const o of [-0.62, 0.62]) {
    r.rect(cx + o * hw - 1.6, y, 3.4, 4.4, Q.armor.d);
    r.rect(cx + o * hw - 1.6, y - 0.4, 2.8, 3.8, Q.armor.b, Q.armor.d);
  }
  r.rect(cx - 2.2, y + 0.2, 4.6, 4, Q.grey.d);
  r.rect(cx - 2.2, y - 0.2, 4, 3.4, Q.grey.b, Q.grey.d);
}

/* ====================================================== TORSO FRONTAL */
function torsoFront(r, p, turn, back, cx) {
  const cr = p.crouch, bob = p.bob;
  const shY = 41 + bob + cr * 0.6;
  const waistY = 61 + bob * 0.35 + cr * 0.8;
  const hipY = 67 + cr;
  const nar = turn !== 0 ? 1.2 : 0;
  const body = [
    [cx - 10.2 + nar, shY], [cx + 10.2 - nar, shY], [cx + 9.2 - nar, shY + 8],
    [cx + 5.8 - nar * 0.5, waistY], [cx + 9.6, hipY + 0.6], [cx, hipY + 10.4],
    [cx - 9.6, hipY + 0.6], [cx - 5.8 + nar * 0.5, waistY], [cx - 9.2 + nar, shY + 8]
  ];
  shape(r, body, Q.suit);
  hilite(r, [[cx - 8.0 + nar, shY + 2], [cx - 4.6, shY + 1.4], [cx - 3.6, waistY - 5], [cx - 6.2, waistY - 4]], Q.suit);
  // paneles laterales turquesa
  for (const s of [-1, 1]) {
    const pan = [[cx + s * (9.8 - nar), shY + 3.4], [cx + s * 7.0, shY + 8.6], [cx + s * 5.0, waistY - 1.6],
                 [cx + s * 6.4, waistY - 0.4], [cx + s * (9.4 - nar), shY + 9.2]];
    r.poly(pan, Q.teal.d);
    r.poly(pan.map(q => [q[0] - 0.8, q[1] - 0.8]), Q.teal.b, Q.teal.d);
  }
  if (back) {
    // espalda: franja turquesa central
    r.poly([[cx - 2.6, shY + 0.4], [cx + 2.6, shY + 0.4], [cx + 1.8, waistY - 1], [cx - 1.8, waistY - 1]], Q.teal.d);
    r.poly([[cx - 2.6, shY - 0.4], [cx + 1.8, shY - 0.4], [cx + 1.2, waistY - 2], [cx - 2.0, waistY - 2]], Q.teal.b, Q.teal.d);
  } else {
    // costura central y busto
    r.capsule(cx, shY + 12.0, cx, waistY - 1.4, 0.6, 0.6, Q.suit.d, Q.suit.b);
    r.capsule(cx - 3.8, shY + 7, cx - 3.2, shY + 9, 2.8, 2.4, Q.suit.l, Q.suit.b);
    r.capsule(cx + 3.2, shY + 7, cx + 3.8, shY + 9, 2.8, 2.4, Q.suit.l, Q.suit.b);
    // costura del muslo
    r.capsule(cx, hipY - 1, cx, hipY + 8, 0.6, 0.6, Q.suit.d, Q.suit.b);
  }
  // cuello alto turquesa
  const col = [[cx - 4.6, shY - 5.4], [cx + 4.6, shY - 5.4], [cx + 6.2, shY + 0.6],
               [cx + (back ? 4 : 0), shY + (back ? 1.6 : 3.4)], [cx - (back ? 4 : 0), shY + (back ? 1.6 : 3.4)], [cx - 6.2, shY + 0.6]];
  r.poly(col, Q.teal.d);
  r.poly(col.map(q => [q[0] - 0.8, q[1] - 0.9]), Q.teal.b, Q.teal.d);
  r.rect(cx - 4.2, shY - 5.8, 4, 1, Q.teal.l, Q.teal.b);
  belt(r, cx, waistY - 2.6, 7.8);
  if (!back) emblem(r, cx + turn * 0.8, shY + 6.6, 4.2);
  return { shY, waistY, hipY };
}

/* ====================================================== TORSO DE PERFIL */
function torsoSide(r, p, cx) {
  const cr = p.crouch, bob = p.bob;
  const shY = 41 + bob + cr * 0.6;
  const waistY = 61 + bob * 0.35 + cr * 0.8;
  const hipY = 67 + cr;
  const body = [
    [cx - 7.4, shY], [cx + 6.6, shY + 0.5], [cx + 7.8, shY + 8], [cx + 5.2, waistY],
    [cx + 6.6, hipY + 2], [cx + 1.0, hipY + 9.4], [cx - 7.0, hipY + 3], [cx - 5.6, waistY], [cx - 7.2, shY + 8]
  ];
  shape(r, body, Q.suit);
  r.capsule(cx + 4.4, shY + 7, cx + 5.4, shY + 10, 2.6, 2.1, Q.suit.l, Q.suit.b);
  // panel lateral turquesa (domina en el perfil)
  const pan = [[cx - 2.8, shY + 2.6], [cx + 1.6, shY + 2.6], [cx + 1.0, waistY - 1], [cx - 2.0, waistY - 1]];
  r.poly(pan, Q.teal.d);
  r.poly(pan.map(q => [q[0] - 0.8, q[1] - 0.8]), Q.teal.b, Q.teal.d);
  // cuello alto
  const col = [[cx - 4.4, shY - 5.2], [cx + 3.6, shY - 5.4], [cx + 5.4, shY + 0.8], [cx - 5.2, shY + 1.0]];
  r.poly(col, Q.teal.d);
  r.poly(col.map(q => [q[0] - 0.8, q[1] - 0.9]), Q.teal.b, Q.teal.d);
  belt(r, cx, waistY - 2.6, 6.8);
  emblem(r, cx + 5.4, shY + 6.4, 2.5);
  return { shY, waistY, hipY };
}

/* ============================================================= CABEZA  */
function earPoint(r, x, y, s, tipLen) {
  r.poly([[x - s * 0.8, y - 2.2], [x + s * tipLen, y - 5.4], [x + s * 1.6, y + 2.6], [x - s * 0.6, y + 2.8]], Q.skin.d);
  r.poly([[x - s * 0.8 - 0.6, y - 2.8], [x + s * tipLen - 0.7, y - 6.0], [x + s * 1.6 - 0.7, y + 1.8], [x - s * 0.6 - 0.6, y + 2.0]], Q.skin.b, Q.skin.d);
  r.px(x + s * 0.6, y - 0.4, Q.skinSh.b);
}

function headFront(r, p, turn, back) {
  const hx = CX + p.headX + p.lean * 0.75 + turn * 2.2;
  const hy = 25 + p.headY + p.bob + p.crouch * 0.55;
  const ox = turn * 1.1, ey = hy + 0.2, H = Q.hair;
  const m = back ? -1 : 1;                       // en la espalda el peinado se ve reflejado
  limb(r, hx, hy + 7, hx, hy + 12, 3.1, 3.5, Q.skinSh, false);

  if (back) {
    // orejas puntiagudas
    earPoint(r, hx - 7.4, hy + 0.6, -1, 4.2);
    earPoint(r, hx + 7.4, hy + 0.6, 1, 4.2);
    r.px(hx - 8.6, hy + 3.0, Q.white.b);
    const mass = [
      [hx - 8.4, hy + 2.4], [hx - 9.2, hy - 6], [hx - 7.4, hy - 11.6], [hx - 2, hy - 14.6],
      [hx + 4, hy - 14.0], [hx + 8.0, hy - 10.6], [hx + 9.0, hy - 5], [hx + 8.2, hy + 2.4],
      [hx + 5.4, hy + 5.6], [hx, hy + 6.6], [hx - 5.4, hy + 5.6]
    ];
    shape(r, mass, H);
    for (const [x0, y0, x1, y1] of [[-4.6, -12, -6.4, 3], [0.4, -13, 0, 5], [4.8, -12, 6.2, 3]])
      r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, 0.7, 0.7, H.d, H.b);
    hilite(r, [[hx - 5.0, hy - 12.0], [hx + 0.6, hy - 13.4], [hx + 2.2, hy - 12.0], [hx - 3.4, hy - 10.4]], H);
  } else {
    /* ---- rostro ---- */
    const face = [
      [hx - 7.2, hy - 6.6], [hx + 7.2, hy - 6.6], [hx + 7.4, hy + 0.6], [hx + 6.0, hy + 5.2],
      [hx + 3.0, hy + 8.0], [hx, hy + 9.0], [hx - 3.0, hy + 8.0], [hx - 6.0, hy + 5.2], [hx - 7.4, hy + 0.6]
    ];
    // orejas (detras del rostro)
    earPoint(r, hx - 7.2 + ox * 0.5, hy + 0.8, -1, turn > 0 ? 2.6 : 4.2);
    earPoint(r, hx + 7.2 + ox * 0.5, hy + 0.8, 1, turn < 0 ? 2.6 : 4.4);
    r.poly(face, Q.skin.d);
    r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), Q.skin.b, Q.skin.d);
    hilite(r, [[hx - 6.2, hy - 3.0], [hx - 3.0, hy - 3.4], [hx - 3.4, hy + 1.8], [hx - 6.4, hy + 1.2]], Q.skin);
    r.capsule(hx - 3.0, hy + 7.4, hx + 3.0, hy + 7.4, 1.0, 1.0, Q.skinSh.b, Q.skin.b);
    r.capsule(hx + 4.6, hy + 2.0, hx + 5.6, hy + 4.6, 1.0, 1.0, Q.skinSh.b, Q.skin.b);
    // pendientes plateados
    r.px(hx + 8.6 + ox * 0.5, hy + 3.2, Q.white.b); r.px(hx + 9.6 + ox * 0.5, hy - 1.0, Q.white.b);

    /* ---- ojos y cejas severas ---- */
    for (const sd of [-1, 1]) {
      const ex = hx + ox + sd * 3.7;
      if (p.blink) r.rect(ex - 1.8, ey + 0.2, 3.8, 1, Q.ink);
      else {
        r.rect(ex - 1.8, ey - 0.6, 3.8, 2.2, Q.white.b);
        const ix = ex + sd * 0.2 + turn * 0.8;
        r.rect(ix - 1.0, ey - 0.6, 2, 2.2, Q.iris.b);
        r.rect(ix - 0.5, ey - 0.2, 1, 1.4, Q.ink);
        r.rect(ex - 2.0, ey - 1.5, 4.2, 1, Q.ink);          // parpado
        r.px(ex + sd * 2.0, ey - 0.6, Q.ink);
      }
      // ceja gruesa, baja hacia el centro
      r.rect(ex - 2.2, ey - 3.9, 4.6, 1.3, Q.hair.d);
      r.px(ex - sd * 1.9, ey - 2.9, Q.hair.d);
      r.px(ex + sd * 2.4, ey - 4.3, Q.hair.d);
    }
    r.px(hx + ox + 0.6, hy + 3.2, Q.skinSh.d);
    r.px(hx + ox - 0.4, hy + 2.6, Q.skinSh.b);
    if (p.mouth) {
      r.rect(hx + ox - 1.5, hy + 5.0, 3.2, 2.2, Q.lipD);
      r.rect(hx + ox - 1.0, hy + 5.0, 2.2, 1, Q.white.b);
    } else {
      r.rect(hx + ox - 1.6, hy + 5.0, 3.4, 1, Q.lipD);
      r.rect(hx + ox - 1.1, hy + 6.0, 2.4, 1, Q.lipB);
    }

    /* ---- cabello corto: laterales rapados + copete ---- */
    const mass = [
      [hx - 8.0, hy - 1.6], [hx - 9.0, hy - 7.0], [hx - 7.2, hy - 12.0], [hx - 2, hy - 14.8],
      [hx + 4, hy - 14.2], [hx + 8.0, hy - 11.0], [hx + 9.0, hy - 6.0], [hx + 8.0, hy - 1.6],
      [hx + 7.0, hy - 5.4], [hx + 3.6, hy - 7.4], [hx - 1.0, hy - 6.4], [hx - 5.0, hy - 6.8],
      [hx - 7.0, hy - 4.6]
    ];
    shape(r, mass, H);
    // broche dorado en el nacimiento del pelo
    r.rect(hx + ox + 2.4, hy - 8.0, 3.6, 1.8, Q.gold.d);
    r.rect(hx + ox + 2.4, hy - 8.4, 3.0, 1.4, Q.gold.b, Q.gold.d);
    r.px(hx + ox + 2.8, hy - 8.4, Q.gold.l);
  }

  /* ---- copete barrido con rizo (comun a frente y espalda) ---- */
  // volumen principal: sube sobre la frente y barre hacia un lado
  const quiff = [
    [hx + m * 7.8, hy - 9.6], [hx + m * 7.0, hy - 13.6], [hx + m * 3.0, hy - 16.4],
    [hx - m * 3.0, hy - 18.6], [hx - m * 8.6, hy - 18.6], [hx - m * 11.8, hy - 15.6],
    [hx - m * 10.6, hy - 11.6], [hx - m * 5.0, hy - 9.6], [hx + m * 2.0, hy - 9.8]
  ];
  shape(r, quiff, H);
  // rizo que remata hacia arriba y se curva
  r.capsule(hx - m * 10.2, hy - 15.6, hx - m * 12.6, hy - 19.6, 1.9, 1.0, H.d);
  r.capsule(hx - m * 10.2 - 0.6, hy - 16.2, hx - m * 12.6 - 0.6, hy - 20.2, 1.5, 0.8, H.b, H.d);
  r.capsule(hx - m * 12.4, hy - 20.2, hx - m * 10.0, hy - 21.4, 1.0, 0.6, H.d);
  // mechon suelto lateral
  r.capsule(hx - m * 8.2, hy - 8.8, hx - m * 12.4, hy - 6.4, 1.9, 0.7, H.d);
  r.capsule(hx - m * 8.2 - 0.6, hy - 9.4, hx - m * 12.4 - 0.6, hy - 7.0, 1.5, 0.6, H.b, H.d);
  // capas internas del copete
  r.capsule(hx + m * 5.0, hy - 12.6, hx - m * 8.0, hy - 14.4, 0.8, 0.8, H.d, H.b);
  hilite(r, [[hx + m * 4.6, hy - 14.6], [hx - m * 0.6, hy - 16.6], [hx - m * 1.4, hy - 15.4], [hx + m * 3.8, hy - 13.4]], H);
  // filo de luz lavanda sobre la cresta (una sola fila)
  for (let i = 0; i <= 7; i++) {
    const fx = hx - m * (2.4 + i), fy = hy - 18.6 - Math.min(i, 3) * 0.12;
    r.px(fx, fy, i > 1 && i < 6 ? Q.hairRim : Q.hairRim2, H.b);
  }
  r.px(hx - m * 12.8, hy - 18.6, Q.hairRim); r.px(hx - m * 12.4, hy - 17.4, Q.hairRim2);
  r.px(hx - m * 12.6, hy - 7.4, Q.hairRim2);
}

/* near: 'R' = se ve su lado derecho, 'L' = lado izquierdo (se espeja luego) */
function headSide(r, p, near) {
  const hx = CX + 1.5 + p.headX + p.lean * 0.75;
  const hy = 25 + p.headY + p.bob + p.crouch * 0.55;
  const ey = hy + 0.2, H = Q.hair;
  limb(r, hx - 1.4, hy + 7, hx - 2.0, hy + 12, 3.1, 3.5, Q.skinSh, false);

  // nuca y parte trasera corta
  const backHair = [
    [hx + 5.6, hy - 9.4], [hx + 1.6, hy - 14.6], [hx - 4.0, hy - 14.2], [hx - 8.2, hy - 11.2],
    [hx - 9.6, hy - 5.6], [hx - 9.0, hy + 0.4], [hx - 6.6, hy + 4.6], [hx - 4.4, hy + 3.8],
    [hx - 5.2, hy - 1.0], [hx - 5.6, hy - 5.0], [hx - 2.6, hy - 8.0], [hx + 2.0, hy - 9.2]
  ];
  shape(r, backHair, H);

  const face = [
    [hx - 5.6, hy - 6.6], [hx - 1.0, hy - 9.0], [hx + 3.0, hy - 9.4], [hx + 6.0, hy - 6.6],
    [hx + 6.6, hy - 3.2], [hx + 5.9, hy - 0.8], [hx + 7.4, hy + 1.4], [hx + 8.6, hy + 2.8],
    [hx + 5.8, hy + 3.6], [hx + 6.6, hy + 5.0], [hx + 4.8, hy + 6.4], [hx + 5.0, hy + 7.6],
    [hx + 1.8, hy + 9.0], [hx - 2.4, hy + 7.8], [hx - 5.4, hy + 4.2], [hx - 6.2, hy + 0.4]
  ];
  r.poly(face, Q.skin.d);
  r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), Q.skin.b, Q.skin.d);
  hilite(r, [[hx + 0.2, hy - 5.4], [hx + 3.8, hy - 5.8], [hx + 4.0, hy - 4.0], [hx + 0.2, hy - 3.4]], Q.skin);
  r.capsule(hx - 2.0, hy + 7.0, hx + 2.6, hy + 7.6, 1.0, 1.0, Q.skinSh.b, Q.skin.b);
  r.px(hx + 7.2, hy + 2.2, Q.skin.l);

  // oreja puntiaguda hacia atras-arriba (por delante del cabello)
  const ear = [[hx - 1.8, hy - 1.6], [hx - 2.2, hy + 3.2], [hx - 4.6, hy + 2.6], [hx - 9.6, hy - 5.0], [hx - 5.0, hy - 2.6]];
  r.poly(ear, Q.skin.d);
  r.poly(ear.map(q => [q[0] - 0.7, q[1] - 0.8]), Q.skin.b, Q.skin.d);
  r.px(hx - 3.4, hy + 0.6, Q.skinSh.b); r.px(hx - 4.4, hy - 0.4, Q.skinSh.b);
  if (near === 'L') { r.px(hx - 3.2, hy + 3.4, Q.white.b); r.px(hx - 6.6, hy - 2.4, Q.white.b); }

  // ojo, ceja, nariz, labios
  if (p.blink) r.rect(hx + 2.2, ey + 0.2, 3.4, 1, Q.ink);
  else {
    r.rect(hx + 2.4, ey - 0.6, 3.2, 2.2, Q.white.b);
    r.rect(hx + 3.8, ey - 0.6, 1.8, 2.2, Q.iris.b);
    r.rect(hx + 4.4, ey - 0.2, 1, 1.4, Q.ink);
    r.rect(hx + 2.0, ey - 1.5, 3.8, 1, Q.ink);
  }
  r.rect(hx + 1.8, ey - 3.9, 4.2, 1.3, Q.hair.d);
  r.px(hx + 5.6, ey - 2.9, Q.hair.d);
  r.px(hx + 6.4, hy + 2.6, Q.skinSh.d);
  if (p.mouth) { r.rect(hx + 3.8, hy + 4.8, 2.6, 2.2, Q.lipD); r.rect(hx + 3.8, hy + 4.8, 2, 1, Q.white.b); }
  else { r.rect(hx + 3.8, hy + 4.8, 2.6, 1, Q.lipD); r.rect(hx + 4.0, hy + 5.8, 2.2, 1, Q.lipB); }

  // capa superior: nace en la frente y barre hacia atras
  const top = [
    [hx + 6.8, hy - 6.4], [hx + 5.0, hy - 8.4], [hx + 0.6, hy - 9.0], [hx - 3.6, hy - 8.4],
    [hx - 5.6, hy - 11.0], [hx - 1.4, hy - 14.6], [hx + 3.6, hy - 14.6], [hx + 6.8, hy - 11.6]
  ];
  shape(r, top, H);
  if (near === 'L') {
    r.rect(hx + 3.6, hy - 8.6, 3.2, 1.8, Q.gold.d);
    r.rect(hx + 3.6, hy - 9.0, 2.6, 1.4, Q.gold.b, Q.gold.d);
  }
  // copete: volumen alto que barre hacia atras, con rizo
  const quiff = [
    [hx + 7.4, hy - 8.6], [hx + 7.2, hy - 13.0], [hx + 3.4, hy - 17.0], [hx - 3.0, hy - 18.6],
    [hx - 8.4, hy - 17.4], [hx - 10.0, hy - 13.4], [hx - 6.0, hy - 10.8], [hx + 1.0, hy - 9.6]
  ];
  shape(r, quiff, H);
  r.capsule(hx - 8.6, hy - 16.6, hx - 10.8, hy - 20.2, 1.9, 1.0, H.d);
  r.capsule(hx - 9.2, hy - 17.2, hx - 11.4, hy - 20.8, 1.5, 0.8, H.b, H.d);
  r.capsule(hx - 10.8, hy - 20.6, hx - 8.6, hy - 21.6, 1.0, 0.6, H.d);
  r.capsule(hx - 8.6, hy - 6.6, hx - 11.8, hy - 4.0, 1.7, 0.7, H.d);
  r.capsule(hx - 9.2, hy - 7.2, hx - 12.4, hy - 4.6, 1.3, 0.6, H.b, H.d);
  r.capsule(hx + 5.0, hy - 12.4, hx - 7.0, hy - 14.0, 0.8, 0.8, H.d, H.b);
  hilite(r, [[hx + 4.6, hy - 14.6], [hx - 0.6, hy - 16.6], [hx - 1.4, hy - 15.4], [hx + 3.8, hy - 13.4]], H);
  for (let i = 0; i <= 7; i++) r.px(hx + 1.6 - i, hy - 18.4 - (i > 1 && i < 6 ? 0.2 : 0), i > 1 && i < 6 ? Q.hairRim : Q.hairRim2, H.b);
  r.px(hx - 11.4, hy - 19.6, Q.hairRim); r.px(hx - 11.0, hy - 18.4, Q.hairRim2);
  hilite(r, [[hx - 8.0, hy - 8.4], [hx - 8.8, hy - 3.6], [hx - 7.4, hy - 3.0], [hx - 6.8, hy - 8.0]], H);
}

/* =================================================== DIBUJO COMPLETO  */
function draw(r, view, turn, p, flip) {
  r.clear();
  const back = view === 'back';
  const cr = p.crouch, bob = p.bob;
  const cx = CX + p.lean * 0.5 + (view === 'side' ? 0 : turn * 1.0);
  const shY = 41 + bob + cr * 0.6;
  const hipY = 67 + cr;

  if (view === 'side') {
    // flip=true -> la vista se espejara: mostramos su lado IZQUIERDO
    const near = flip ? 'L' : 'R';
    const nearStyle = near === 'R' ? 'sleeve' : 'bracer';
    const farStyle = near === 'R' ? 'bracer' : 'sleeve';
    tail(r, p, 'side', cx, hipY);
    leg(r, cx - 3.4, hipY, p.legR, 'side', -1, true);
    arm(r, cx - 1.5, shY + 3, p.armR, 1, 1, farStyle, true);
    torsoSide(r, p, cx);
    leg(r, cx + 2.4, hipY, p.legL, 'side', 1, false);
    headSide(r, p, near);
    arm(r, cx + 1.6, shY + 3, p.armL, 1, 1, nearStyle, false);
    pauldron(r, cx + 0.6, shY + 1.6, 1, near === 'L', false);
  } else {
    // de frente su brazo derecho (manga) queda a la izquierda de la pantalla
    const leftStyle = back ? 'bracer' : 'sleeve';
    const rightStyle = back ? 'sleeve' : 'bracer';
    const hipL = cx - 5.6 - turn * 0.8, hipR = cx + 5.6 - turn * 0.8;
    if (!back) tail(r, p, 'front', cx, hipY);
    if (turn >= 0) { leg(r, hipL, hipY, p.legL, view, -1, false); leg(r, hipR, hipY, p.legR, view, 1, false); }
    else { leg(r, hipR, hipY, p.legR, view, 1, false); leg(r, hipL, hipY, p.legL, view, -1, false); }
    const farSide = turn > 0 ? -1 : 1;
    if (turn !== 0) {
      arm(r, cx + farSide * 9.6, shY + 2, farSide === -1 ? p.armL : p.armR, farSide, 0.25,
          farSide === -1 ? leftStyle : rightStyle, true);
    }
    torsoFront(r, p, turn, back, cx);
    if (back) tail(r, p, 'back', cx, hipY);
    headFront(r, p, turn, back);
    const bigSide = back ? -1 : 1;            // la hombrera grande va en su hombro izquierdo
    if (turn === 0) {
      arm(r, cx - 9.6, shY + 2, p.armL, -1, 0.25, leftStyle, false);
      arm(r, cx + 9.6, shY + 2, p.armR, 1, 0.25, rightStyle, false);
      pauldron(r, cx - 10.4, shY + 0.6, -1, bigSide === -1, false);
      pauldron(r, cx + 10.4, shY + 0.6, 1, bigSide === 1, false);
    } else {
      const nearSide = -farSide;
      pauldron(r, cx + farSide * 9.4, shY + 0.4, farSide, bigSide === farSide, true);
      arm(r, cx + nearSide * 9.0, shY + 2, nearSide === -1 ? p.armL : p.armR, nearSide, 0.25,
          nearSide === -1 ? leftStyle : rightStyle, false);
      pauldron(r, cx + nearSide * 9.8, shY + 0.6, nearSide, bigSide === nearSide, false);
    }
  }
  effects(r, p, view);
  r.outline(Q.OUTLINE);
}

export default {
  id: 'nova',
  name: 'COLLABORATION CRUSADER',
  title: 'Move as one with the impact of thousands',
  blurb: 'Combatiente de primera linea. Armadura ligera, punos firmes y mirada que no cede.',
  traits: ['Hombrera de placas', 'Botas doradas', 'Emblema solar'],
  accent: '#E0A224',
  draw
};
