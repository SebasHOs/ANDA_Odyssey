/* ============================================================================
   PERSONAJE · IRIS — Guardiana Esmeralda
   Personaje de referencia: reconstruccion procedural pixel a pixel del avatar
   original. Dibuja todas sus piezas a mano (no usa el kit humanoide).
   ========================================================================== */

import { CX, GROUND, BASE_PALETTE as P, limb, shape, hilite, clamp, effects } from '../rig/index.js';

/* ========================================================== DIBUJO BASE  */

/* ---- bota (x = centro del pie, y = suelo) ---- */
function boot(r, x, y, dir, lift, far) {
  const sole = far ? P.beltFar : P.belt;
  const BT = far ? P.bootFar : P.boot;
  const d = dir; // 0 = frontal, 1 = perfil (punta a la derecha)
  // caña verde
  limb(r, x, y - 23, x - 0.2 + d * 0.6, y - 9, 3.5, 3.9, BT);
  // puño marron bajo la rodilla
  r.poly([[x - 4.2, y - 28], [x + 4.2, y - 28], [x + 4.0, y - 22], [x - 4.0, y - 22]], sole.d);
  r.poly([[x - 4.2, y - 29], [x + 3.6, y - 29], [x + 3.4, y - 23], [x - 4.2, y - 23]], sole.b, sole.d);
  r.poly([[x - 3.8, y - 28.6], [x + 0.5, y - 28.6], [x + 0.5, y - 27.4], [x - 3.8, y - 27.4]], sole.l, sole.b);
  // correa de la caña
  r.rect(x - 4, y - 17, 8, 2, BT.d);
  r.rect(x - 4, y - 18, 7, 2, BT.l, BT.b);
  // empeine
  r.poly([[x - 3.8, y - 10], [x + 3.6 + d * 2, y - 10], [x + 4.2 + d * 3.4, y - 5], [x - 4.2, y - 5]], BT.d);
  r.poly([[x - 3.8, y - 11], [x + 3.0 + d * 2, y - 11], [x + 3.4 + d * 3.4, y - 6], [x - 4.2, y - 6]], BT.b, BT.d);
  // suela / plataforma
  r.poly([[x - 4.4, y - 4], [x + 4.4 + d * 3.4, y - 4], [x + 4.4 + d * 3.4, y], [x - 4.4, y]], sole.d);
  r.poly([[x - 4.4, y - 4], [x + 3.8 + d * 3.4, y - 4], [x + 3.8 + d * 3.4, y - 2.4], [x - 4.4, y - 2.4]], sole.b, sole.d);
  // tacon grueso
  if (d) r.rect(x - 4.6, y - 4, 3.4, 4, sole.d);
  r.rect(x - 4.6, y - 4, d ? 2.6 : 0, 3, sole.b, sole.d);
}

/* ---- mano con guantelete ---- */
function gauntlet(r, ex, ey, hx, hy, GL, SK) {
  GL = GL || P.glove; SK = SK || P.skin;
  limb(r, ex, ey, hx, hy, 2.8, 2.3, GL);
  // remate del guantelete
  const dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  r.disc(hx + dx / L * 1.4, hy + dy / L * 1.4, 2.2, SK.d);
  r.disc(hx + dx / L * 1.2 - 0.7, hy + dy / L * 1.2 - 0.8, 2.0, SK.b, SK.d);
  r.disc(ex - dx / L * 0.4, ey - dy / L * 0.4, 3.1, GL.d);
  r.disc(ex - dx / L * 0.4 - 0.8, ey - dy / L * 0.4 - 0.9, 3.0, GL.b, GL.d);
}

/* ---- medallon solar ---- */
function sunMedal(r, x, y, R) {
  r.disc(x, y, R, P.gold.d);
  r.disc(x - 0.6, y - 0.7, R - 0.4, P.gold.b, P.gold.d);
  r.disc(x - 1.2, y - 1.4, R * 0.45, P.gold.l, P.gold.b);
  // radios
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.3;
    r.px(x + Math.cos(a) * (R - 1.2), y + Math.sin(a) * (R - 1.2), P.gold.d);
    if (R > 4) r.px(x + Math.cos(a) * (R - 2.4), y + Math.sin(a) * (R - 2.4), P.gold.d);
  }
  r.disc(x, y, R * 0.22, P.gold.d);
}

/* ---- capa (detras) ---- */
function capeBack(r, p, view, turn) {
  const sw = Math.sin(p.capePh) * p.capeAmp;
  const lift = p.capeLift;
  const topY = 38 + p.bob + p.crouch * 0.5;
  const cx = CX + p.lean * 0.6 + turn * 1.2;
  if (view === 'side') {
    const bY = 108 - lift * 0.5;
    const sp = [
      [cx + 3, topY - 1], [cx + 6.5, topY + 3], [cx + 3, topY + 22],
      [cx + 1 + sw * 0.6, 80], [cx - 1 + sw * 1.6, bY - 8], [cx - 6 + sw * 2.2, bY + 4],
      [cx - 13 + sw * 2.6, bY - 1], [cx - 18 + sw * 3.0, bY - 14],
      [cx - 15 + sw * 2.0, 74], [cx - 9, topY + 16], [cx - 6, topY + 1]
    ];
    r.poly(sp, P.cape.d);
    r.poly(sp.map(q => [q[0] - 1, q[1] - 1]), P.cape.b, P.cape.d);
    for (let i = 0; i < 3; i++) {
      const x0 = cx - 1 - i * 2.5, x1 = cx - 4 - i * 4 + sw * (1 + i * 0.6);
      r.capsule(x0, topY + 14, x1, bY - 6, 0.9, 1.5, P.cape.d, P.cape.b);
      r.capsule(x0 - 1.4, topY + 16, x1 - 2.0, bY - 9, 0.7, 1.0, P.cape.l, P.cape.b);
    }
    return;
  }
  const wideTop = view === 'back' ? 11.5 : 12.0;
  const wideBot = view === 'back' ? 17.5 : 21;
  const botY = (view === 'back' ? 103 : 110) - lift * 0.55;
  const pts = [
    [cx - wideTop, topY], [cx + wideTop, topY],
    [cx + wideTop + 4, topY + 22],
    [cx + wideBot - 3 + sw * 1.4, 82 - lift * 0.4],
    [cx + wideBot + sw * 2.4, botY - 2 - lift * 0.2],
    [cx + wideBot - 3 + sw * 2.8, botY + 6],
    [cx + 11 + sw * 2.0, botY - 4],
    [cx + 4 + sw * 1.2, botY + 4],
    [cx - 3 + sw * 1.0, botY - 5],
    [cx - 10 + sw * 1.4, botY + 3],
    [cx - wideBot + 3 + sw * 2.2, botY + 6],
    [cx - wideBot + sw * 1.8, botY - 3 - lift * 0.2],
    [cx - wideBot + 3 + sw * 1.0, 82 - lift * 0.4],
    [cx - wideTop - 4, topY + 22]
  ];
  r.poly(pts, P.cape.d);
  r.poly(pts.map(q => [q[0] - 1, q[1] - 1]), P.cape.b, P.cape.d);
  // pliegues
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const x0 = cx + i * 6.5, x1 = cx + i * 8.4 + sw * (i * 0.8);
    r.capsule(x0, topY + 12, x1, botY - 2, 0.9, 1.6, P.cape.d, P.cape.b);
    r.capsule(x0 - 1.4, topY + 14, x1 - 2.2, botY - 5, 0.7, 1.1, P.cape.l, P.cape.b);
  }
  if (view === 'back') {
    // forro visible en la parte superior
    r.poly([[cx - wideTop + 2, topY], [cx + wideTop - 2, topY], [cx + wideTop - 3, topY + 4], [cx - wideTop + 3, topY + 4]], P.capeIn.b);
  }
}

/* ---- cuello de la capa + broche ---- */
function capeCollar(r, cx, shY, turn, view) {
  if (view === 'side') {
    const sp = [[cx - 8, shY - 4], [cx + 4, shY - 5], [cx + 6, shY + 1], [cx + 2, shY + 4], [cx - 5, shY + 5], [cx - 9, shY + 2]];
    r.poly(sp, P.cape.d);
    r.poly(sp.map(q => [q[0] - 1, q[1] - 1]), P.cape.b, P.cape.d);
    r.rect(cx - 1.5, shY - 5.6, 5, 4, P.gold.d);
    r.rect(cx - 1.5, shY - 6.4, 4.2, 4, P.gold.b, P.gold.d);
    return;
  }
  const pts = [
    [cx - 13, shY - 3], [cx - 5, shY - 5], [cx + 5, shY - 5], [cx + 13, shY - 3],
    [cx + 12, shY + 5], [cx + 4, shY + 1], [cx - 4, shY + 1], [cx - 12, shY + 5]
  ].map(q => [q[0] + turn * 1.2, q[1]]);
  r.poly(pts, P.cape.d);
  r.poly(pts.map(q => [q[0] - 1, q[1] - 1]), P.cape.b, P.cape.d);
  hilite(r, [[cx - 11 + turn, shY - 4], [cx - 4 + turn, shY - 6], [cx - 3 + turn, shY - 4], [cx - 10 + turn, shY - 2]], P.cape);
  // broche dorado
  const bx = cx + turn * 1.2;
  r.rect(bx - 3, shY - 5.6, 6, 4, P.gold.d);
  r.rect(bx - 3, shY - 6.4, 5, 4, P.gold.b, P.gold.d);
  r.rect(bx - 2.4, shY - 6.2, 2, 1, P.gold.l, P.gold.b);
  r.px(bx - 0.6, shY - 4.6, P.gold.d); r.px(bx + 1.4, shY - 4.6, P.gold.d);
}

/* ---- cabeza frontal / tres cuartos ---- */
function headFront(r, p, turn, back) {
  const hx = CX + p.headX + p.lean * 0.75 + turn * 2.2;
  const hy = 25 + p.headY + p.bob + p.crouch * 0.55;
  const t = p.tilt * 0.35;
  const ox = turn * 1.1;
  const ey = hy + 0.2;              // eje de los ojos

  // cuello
  limb(r, hx - t, hy + 7, hx - t, hy + 12, 3.2, 3.6, P.skinSh, false);

  /* =================================================== VISTA TRASERA === */
  if (back) {
    r.disc(hx, hy + 1.5, 5.6, P.skinSh.d);
    r.disc(hx - 0.8, hy + 0.8, 5.0, P.skinSh.b, P.skinSh.d);
    const mass = [
      [hx - 10.6, hy - 4.0], [hx - 9.8, hy - 9.8], [hx - 5.6, hy - 12.8],
      [hx + 1.5, hy - 13.6], [hx + 7.2, hy - 11.4], [hx + 10.0, hy - 7.0],
      [hx + 10.6, hy - 0.5], [hx + 10.0, hy + 5.6], [hx + 7.6, hy + 3.4],
      [hx + 5.6, hy + 6.2], [hx - 5.6, hy + 6.2], [hx - 7.8, hy + 3.4],
      [hx - 10.2, hy + 5.4]
    ];
    shape(r, mass, P.hair);
    // raya y mechones que siguen la curva del craneo
    r.capsule(hx + 2.4, hy - 12.6, hx + 1.2, hy + 4.4, 0.8, 0.8, P.hairDk.b, P.hair.b);
    for (const [x0, y0, x1, y1] of [
      [hx - 5.5, -11.5, hx - 8.2, 2.5], [hx - 1.5, -12.6, hx - 3.6, 3.5],
      [hx + 5.6, -11.6, hx + 7.4, 1.5], [hx + 8.4, -8.0, hx + 9.0, 2.0]
    ]) r.capsule(x0, hy + y0, x1, hy + y1, 0.8, 0.8, P.hairDk.b, P.hair.b);
    hilite(r, [[hx - 4.6, hy - 11.4], [hx + 1.0, hy - 12.6], [hx + 2.6, hy - 11.0], [hx - 3.0, hy - 9.4]], P.hair);
    hilite(r, [[hx - 8.4, hy - 7.0], [hx - 9.6, hy - 1.0], [hx - 8.0, hy - 0.6], [hx - 7.0, hy - 6.4]], P.hair);
    // puntas que se abren en la nuca
    r.capsule(hx - 9.8, hy + 1.0, hx - 11.4, hy + 5.8, 2.1, 0.9, P.hair.d);
    r.capsule(hx - 10.2, hy + 0.4, hx - 11.8, hy + 5.0, 1.8, 0.8, P.hair.b, P.hair.d);
    r.capsule(hx + 9.6, hy + 1.0, hx + 11.4, hy + 6.2, 2.1, 0.9, P.hair.d);
    r.capsule(hx + 9.0, hy + 0.4, hx + 10.8, hy + 5.4, 1.8, 0.8, P.hair.b, P.hair.d);
    // mechon caracteristico y onda superior
    r.capsule(hx - 7.6, hy - 10.8, hx - 12.8, hy - 13.4, 2.5, 0.9, P.hair.d);
    r.capsule(hx - 8.0, hy - 11.6, hx - 13.2, hy - 14.0, 2.1, 0.8, P.hair.b, P.hair.d);
    r.capsule(hx + 2.0, hy - 13.4, hx + 7.6, hy - 13.0, 1.9, 0.9, P.hair.d);
    r.capsule(hx + 2.0, hy - 14.2, hx + 7.2, hy - 13.8, 1.6, 0.8, P.hair.b, P.hair.d);
    // patillas de las gafas
    r.rect(hx - 10.4, hy - 1.8, 3, 1, P.frame.b);
    r.rect(hx + 7.6, hy - 1.8, 3, 1, P.frame.b);
    return;
  }

  /* ============================================ 1. MASA DEL CABELLO === */
  const mass = [
    [hx - 10.6, hy - 4.0], [hx - 9.8, hy - 9.8], [hx - 5.0, hy - 13.2],
    [hx + 1.5, hy - 13.8], [hx + 7.0, hy - 11.8], [hx + 10.0, hy - 7.0],
    [hx + 10.6, hy - 0.5], [hx + 10.0, hy + 5.4], [hx + 7.6, hy + 3.2],
    [hx + 6.0, hy + 5.0], [hx - 6.0, hy + 5.0], [hx - 7.8, hy + 3.2],
    [hx - 10.2, hy + 5.2]
  ];
  shape(r, mass, P.hair);

  /* ====================================================== 2. ROSTRO === */
  const face = [
    [hx - 7.4, hy - 6.5], [hx + 7.4, hy - 6.5], [hx + 7.6, hy + 0.5],
    [hx + 6.4, hy + 5.0], [hx + 3.4, hy + 7.6], [hx, hy + 8.8],
    [hx - 3.4, hy + 7.6], [hx - 6.4, hy + 5.0], [hx - 7.6, hy + 0.5]
  ];
  r.poly(face, P.skin.d);
  r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), P.skin.b, P.skin.d);
  hilite(r, [[hx - 6.4, hy - 3.0], [hx - 3.0, hy - 3.4], [hx - 3.4, hy + 1.6], [hx - 6.6, hy + 1.0]], P.skin);
  r.capsule(hx - 5.6, hy - 6.0, hx + 1.0, hy - 6.6, 0.9, 0.9, P.skinSh.b, P.skin.b);
  // mandibula y menton
  r.capsule(hx - 3.2, hy + 7.4, hx + 3.2, hy + 7.4, 1.0, 1.0, P.skinSh.b, P.skin.b);
  r.px(hx + ox - 0.5, hy + 7.6, P.skinSh.d);
  // orejas bajo el cabello + pendiente
  r.disc(hx - 7.6 + ox * 0.6, hy + 1.2, 1.8, P.skin.d);
  r.disc(hx - 7.9 + ox * 0.6, hy + 0.7, 1.4, P.skinSh.b, P.skin.d);
  r.disc(hx + 7.6 + ox * 0.6, hy + 1.2, 1.8, P.skin.d);
  r.disc(hx + 7.3 + ox * 0.6, hy + 0.7, 1.4, P.skinSh.b, P.skin.d);
  r.px(hx + 7.8 + ox * 0.6, hy + 3.2, P.gold.b);
  r.px(hx + 7.8 + ox * 0.6, hy + 4.2, P.gold.d);

  /* ================================================ 3. OJOS Y GAFAS === */
  // cejas finas, visibles sobre la montura
  r.rect(hx + ox - 7.2, ey - 4.3, 4.2, 1, P.hairDk.d);
  r.px(hx + ox - 7.6, ey - 3.7, P.hairDk.d); r.px(hx + ox - 2.8, ey - 4.0, P.hairDk.d);
  r.rect(hx + ox + 3.0, ey - 4.3, 4.2, 1, P.hairDk.d);
  r.px(hx + ox + 7.4, ey - 3.7, P.hairDk.d); r.px(hx + ox + 2.6, ey - 4.0, P.hairDk.d);

  for (const sd of [-1, 1]) {
    const lx = hx + ox + sd * 4.7;
    // cristal
    r.rect(lx - 2.8, ey - 2.0, 5.6, 3.6, P.lens.b);
    r.rect(lx - 2.8, ey - 2.0, 5.6, 1, P.lens.l);
    if (p.blink) {
      r.rect(lx - 2.0, ey + 0.2, 4, 1, P.hairDk.d);
    } else {
      r.rect(lx - 2.1, ey - 1.4, 4.2, 3, P.white.b);
      r.rect(lx - 2.1, ey - 1.4, 4.2, 1, P.white.d);
      const ix = lx + sd * 0.25 + turn * 1.0;
      r.rect(ix - 1.0, ey - 1.3, 2, 3, P.iris.b);
      r.rect(ix - 1.0, ey + 0.4, 2, 1, P.iris.d);
      r.rect(ix - 0.5, ey - 0.8, 1, 2, P.frame.d);
      r.px(ix - 1.4, ey - 1.4, P.white.l);
    }
    // montura
    r.rect(lx - 3.2, ey - 2.8, 6.4, 1, P.frame.b);
    r.rect(lx - 3.2, ey - 2.0, 1, 3.8, P.frame.b);
    r.rect(lx + 2.4, ey - 2.0, 1, 3.8, P.frame.b);
    r.rect(lx - 2.2, ey + 1.6, 4.8, 1, P.frame.l);
    // punta cat-eye hacia afuera
    if (sd > 0) { r.px(lx + 3.4, ey - 2.8, P.frame.b); r.px(lx + 4.0, ey - 3.5, P.frame.b); r.px(lx + 3.4, ey - 3.5, P.frame.b); }
    else { r.px(lx - 3.4, ey - 2.8, P.frame.b); r.px(lx - 4.0, ey - 3.5, P.frame.b); r.px(lx - 3.4, ey - 3.5, P.frame.b); }
    // patilla hacia la oreja
    r.px(hx + ox + sd * 8.0, ey - 1.6, P.frame.b);
    r.px(hx + ox + sd * 8.0, ey - 2.4, P.frame.b);
  }
  // puente estrecho entre los cristales
  r.rect(hx + ox - 1.4, ey - 2.4, 2.8, 1, P.frame.b);
  r.px(hx + ox - 1.6, ey - 1.6, P.frame.d); r.px(hx + ox + 1.6, ey - 1.6, P.frame.d);

  // nariz y boca
  r.px(hx + ox + 0.8, hy + 3.2, P.skinSh.d);
  r.px(hx + ox - 0.4, hy + 2.6, P.skinSh.b);
  if (p.mouth) {
    r.rect(hx + ox - 1.4, hy + 5.2, 3, 2, P.mouth.d);
    r.rect(hx + ox - 1.0, hy + 5.2, 2, 1, P.white.b);
  } else {
    r.rect(hx + ox - 1.2, hy + 5.4, 2.4, 1, P.mouth.b);
    r.px(hx + ox + 1.4, hy + 4.8, P.mouth.d);
  }
  r.px(hx + ox - 5.6, hy + 2.8, P.skinSh.b); r.px(hx + ox + 5.6, hy + 2.8, P.skinSh.b);

  /* =================================== 4. FLEQUILLO Y MECHONES (top) === */
  // banda principal barrida de derecha a izquierda
  const fringe = [
    [hx + 8.8, hy - 11.0], [hx + 4.2, hy - 8.4], [hx - 1.4, hy - 7.0],
    [hx - 6.6, hy - 6.6], [hx - 9.8, hy - 7.4], [hx - 10.4, hy - 9.6],
    [hx - 6.0, hy - 8.4], [hx - 1.0, hy - 9.0], [hx + 3.4, hy - 10.4],
    [hx + 6.8, hy - 12.4]
  ];
  shape(r, fringe, P.hair);
  // punta del flequillo que cae sobre la ceja derecha
  r.capsule(hx + 5.6, hy - 10.0, hx + 8.8, hy - 6.2, 2.0, 1.0, P.hair.d);
  r.capsule(hx + 5.2, hy - 10.6, hx + 8.2, hy - 7.0, 1.7, 0.9, P.hair.b, P.hair.d);
  // mechon caracteristico hacia arriba-izquierda (base dentro de la masa)
  r.capsule(hx - 6.6, hy - 10.0, hx - 12.4, hy - 12.4, 3.0, 1.0, P.hair.d);
  r.capsule(hx - 7.0, hy - 10.8, hx - 12.8, hy - 13.0, 2.6, 0.9, P.hair.b, P.hair.d);
  // segunda onda sobre la coronilla
  r.capsule(hx - 3.2, hy - 12.6, hx - 8.0, hy - 14.0, 2.3, 1.1, P.hair.d);
  r.capsule(hx - 3.2, hy - 13.4, hx - 8.2, hy - 14.6, 2.0, 1.0, P.hair.b, P.hair.d);
  r.capsule(hx + 1.8, hy - 13.6, hx + 7.4, hy - 13.2, 1.9, 0.9, P.hair.d);
  r.capsule(hx + 1.8, hy - 14.4, hx + 7.0, hy - 14.0, 1.6, 0.8, P.hair.b, P.hair.d);
  // puntas laterales que se abren a la altura de la mandibula
  r.capsule(hx - 9.4, hy + 0.6, hx - 11.0, hy + 5.4, 2.2, 0.9, P.hair.d);
  r.capsule(hx - 9.8, hy, hx - 11.4, hy + 4.6, 1.9, 0.8, P.hair.b, P.hair.d);
  r.capsule(hx + 9.4, hy + 0.6, hx + 11.2, hy + 5.8, 2.2, 0.9, P.hair.d);
  r.capsule(hx + 8.8, hy, hx + 10.6, hy + 5.0, 1.9, 0.8, P.hair.b, P.hair.d);

  /* ================================================ 5. HEBRAS Y LUZ === */
  for (const [x0, y0, x1, y1] of [
    [6.2, -11.2, -1.8, -7.6], [3.0, -12.8, -4.6, -9.2], [-8.6, -6.4, -9.8, 1.2],
    [8.8, -6.0, 9.8, 1.6], [-2.0, -12.2, -7.0, -10.0]
  ]) r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, 0.8, 0.8, P.hairDk.b, P.hair.b);
  hilite(r, [[hx - 6.4, hy - 11.4], [hx - 1.0, hy - 12.8], [hx + 1.6, hy - 11.6], [hx - 4.0, hy - 9.8]], P.hair);
  hilite(r, [[hx - 9.0, hy - 11.6], [hx - 12.0, hy - 13.0], [hx - 9.4, hy - 10.6]], P.hair);
  hilite(r, [[hx + 7.4, hy - 9.4], [hx + 9.4, hy - 7.0], [hx + 8.8, hy - 3.6], [hx + 7.6, hy - 6.0]], P.hair);
  // sombra del flequillo sobre la frente
  r.capsule(hx - 6.0, hy - 6.4, hx + 3.0, hy - 7.8, 0.9, 0.9, P.hairDk.b, P.hair.b);
}

/* ---- cabeza de perfil (mira a la derecha) ---- */
function headSide(r, p) {
  const hx = CX + 1.5 + p.headX + p.lean * 0.75;
  const hy = 25 + p.headY + p.bob + p.crouch * 0.55;
  const ey = hy + 0.2;
  const H = P.hair, HD = P.hairDk;

  // cuello
  limb(r, hx - 1.4, hy + 7, hx - 2.0, hy + 12, 3.2, 3.6, P.skinSh, false);

  /* =============================== 1. MASA TRASERA (detras del craneo) */
  // una sola silueta limpia con tres puntas marcadas
  const back = [
    [hx + 6.0, hy - 9.6], [hx + 1.5, hy - 13.8], [hx - 4.0, hy - 13.2],
    [hx - 9.0, hy - 11.0], [hx - 11.2, hy - 6.4], [hx - 11.4, hy - 1.0],
    [hx - 10.0, hy + 3.4], [hx - 7.2, hy + 6.4], [hx - 4.6, hy + 4.6],
    [hx - 4.4, hy + 1.0], [hx - 5.6, hy - 3.6], [hx - 3.0, hy - 7.6],
    [hx + 2.0, hy - 9.2]
  ];
  shape(r, back, H);

  /* --- mechones en capas: cada uno con punta propia --- */
  const lock = (x0, y0, x1, y1, r0, hi) => {
    r.capsule(hx + x0, hy + y0, hx + x1, hy + y1, r0, 1.3, H.d);
    r.capsule(hx + x0 - 0.9, hy + y0 - 0.9, hx + x1 - 0.9, hy + y1 - 0.9, r0, 1.2, H.b, H.d);
    if (hi) r.capsule(hx + x0 - 1.6, hy + y0 - 2.0, hx + x1 - 1.4, hy + y1 - 1.9, r0 * 0.36, 0.7, H.l, H.b);
  };
  lock(-4.5, -11.4, -13.2, -12.4, 3.8, true);   // punta alta hacia atras
  lock(-5.5, -7.4, -13.8, -6.0, 4.0, true);     // mechon medio
  lock(-5.5, -2.6, -12.6, 0.8, 3.8, true);      // mechon bajo
  lock(-5.0, 2.0, -10.0, 6.8, 3.6, false);      // nuca

  /* ================================= 2. PERFIL DEL ROSTRO (encima) === */
  const face = [
    [hx - 5.6, hy - 6.6], [hx - 1.0, hy - 9.0], [hx + 3.0, hy - 9.4],
    [hx + 6.0, hy - 6.6], [hx + 6.6, hy - 3.4], [hx + 5.9, hy - 0.6],
    [hx + 7.4, hy + 1.6], [hx + 8.8, hy + 3.0], [hx + 5.6, hy + 3.6],
    [hx + 6.2, hy + 4.8], [hx + 4.6, hy + 6.0], [hx + 5.0, hy + 7.6],
    [hx + 1.8, hy + 9.2], [hx - 2.4, hy + 8.0], [hx - 5.4, hy + 4.4],
    [hx - 6.2, hy + 0.4]
  ];
  r.poly(face, P.skin.d);
  r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), P.skin.b, P.skin.d);
  hilite(r, [[hx + 0.4, hy - 5.6], [hx + 4.0, hy - 6.0], [hx + 4.2, hy - 4.2], [hx + 0.4, hy - 3.6]], P.skin);
  r.capsule(hx - 2.0, hy + 7.2, hx + 2.6, hy + 7.8, 1.0, 1.0, P.skinSh.b, P.skin.b);
  r.capsule(hx - 1.2, hy + 2.0, hx + 2.4, hy + 3.4, 1.1, 1.1, P.skinSh.b, P.skin.b);
  r.capsule(hx + 0.6, hy - 2.2, hx - 1.6, hy - 0.4, 0.9, 0.9, P.skinSh.b, P.skin.b);

  /* ========================================= 3. CEJA, OJO Y GAFAS === */
  r.rect(hx + 2.2, ey - 4.7, 3.8, 1, HD.d);
  r.px(hx + 5.8, ey - 4.2, HD.d);
  // patilla (se pierde dentro del cabello)
  r.rect(hx - 1.6, ey - 2.3, 3.2, 1, P.frame.b);
  r.rect(hx + 1.4, ey - 2.4, 4.0, 3.2, P.lens.b);
  r.rect(hx + 1.4, ey - 2.4, 4.0, 1, P.lens.l);
  if (p.blink) r.rect(hx + 2.0, ey - 0.4, 3.2, 1, HD.d);
  else {
    r.rect(hx + 2.0, ey - 1.8, 3.2, 3, P.white.b);
    r.rect(hx + 2.0, ey - 1.8, 3.2, 1, P.white.d);
    r.rect(hx + 3.2, ey - 1.7, 2, 3, P.iris.b);
    r.rect(hx + 3.6, ey - 1.2, 1, 2, P.frame.d);
    r.px(hx + 2.0, ey - 1.8, P.white.l);
  }
  r.rect(hx + 1.0, ey - 3.2, 5.0, 1, P.frame.b);
  r.rect(hx + 1.4, ey + 1.0, 4.2, 1, P.frame.l);
  r.rect(hx + 5.2, ey - 2.4, 1, 3.4, P.frame.b);
  r.px(hx + 5.8, ey - 3.2, P.frame.b); r.px(hx + 5.6, ey - 3.9, P.frame.b);
  r.px(hx + 0.6, ey - 2.4, P.frame.b);

  // nariz y boca
  r.px(hx + 6.6, hy + 2.8, P.skinSh.d);
  r.px(hx + 5.6, hy + 3.4, P.skinSh.d);
  r.px(hx + 6.4, hy + 1.8, P.skin.l);
  if (p.mouth) { r.rect(hx + 3.6, hy + 5.2, 2.6, 2, P.mouth.d); r.rect(hx + 3.6, hy + 5.2, 2, 1, P.white.b); }
  else { r.rect(hx + 3.4, hy + 5.4, 2.6, 1, P.mouth.b); r.px(hx + 5.4, hy + 4.8, P.mouth.d); }
  r.px(hx + 4.2, hy + 6.8, P.skinSh.d);

  /* ====================== 4. MECHON LATERAL delante de la oreja ====== */
  r.capsule(hx - 2.8, hy - 6.8, hx - 4.6, hy + 4.4, 2.8, 1.5, H.d);
  r.capsule(hx - 3.2, hy - 7.6, hx - 5.0, hy + 3.4, 2.4, 1.3, H.b, H.d);
  // pendiente asomando en el borde del cabello
  r.px(hx - 2.6, hy + 4.0, P.gold.b); r.px(hx - 2.6, hy + 5.0, P.gold.d);

  /* ============== 5. FLEQUILLO barrido, cae sobre las gafas ========= */
  const fringe = [
    [hx + 9.2, hy - 5.4], [hx + 6.6, hy - 8.8], [hx + 2.2, hy - 10.4],
    [hx - 2.8, hy - 11.4], [hx - 6.0, hy - 13.0], [hx - 1.0, hy - 14.6],
    [hx + 4.4, hy - 14.0], [hx + 8.0, hy - 11.2], [hx + 9.6, hy - 8.2]
  ];
  shape(r, fringe, H);
  // punta larga que cae sobre la montura
  r.capsule(hx + 5.6, hy - 10.4, hx + 9.0, hy - 4.6, 2.4, 1.0, H.d);
  r.capsule(hx + 5.2, hy - 11.0, hx + 8.4, hy - 5.6, 2.0, 0.9, H.b, H.d);
  // separaciones del flequillo
  r.capsule(hx + 6.2, hy - 9.6, hx + 8.2, hy - 5.8, 0.9, 0.9, HD.b, H.b);
  r.capsule(hx + 2.0, hy - 11.4, hx - 4.0, hy - 12.2, 0.9, 0.9, HD.b, H.b);

  /* ================================ 6. BRILLOS (luz arriba-izquierda) */
  hilite(r, [[hx - 4.4, hy - 13.0], [hx + 1.2, hy - 13.8], [hx + 3.0, hy - 12.4], [hx - 2.6, hy - 11.4]], H);
  hilite(r, [[hx + 6.2, hy - 11.0], [hx + 8.6, hy - 8.6], [hx + 7.8, hy - 6.8], [hx + 6.2, hy - 8.8]], H);
  r.px(hx - 0.6, hy - 13.2, P.hairHi); r.px(hx + 1.0, hy - 13.0, P.hairHi);
}

/* ---- brazo generico ---- */
/**
 * side : -1 izquierda del sprite, +1 derecha
 * fore : 1 en perfil (el giro del hombro se ve en X), ~0.25 de frente (escorzo)
 * El angulo a: 0 = brazo abajo, + = hacia delante/arriba. Cuando el brazo
 * sube, en vistas frontales la rotacion se reinterpreta hacia los lados.
 */
function arm(r, sx, sy, cfg, side, hipX, hipY, fore, far) {
  const UA = 12.0, FA = 11.5;
  const SK = far ? P.skinFar : P.skin, GL = far ? P.gloveFar : P.glove;
  if (cfg.mode === 'hips') {
    const ex = fore > 0.8 ? sx - 4.6 : sx + side * 5.4;
    const ey = sy + 12.5;
    limb(r, sx, sy, ex, ey, 3.1, 2.6, SK);
    gauntlet(r, ex, ey, hipX, hipY, GL, SK);
    return;
  }
  const lat = 1 - fore;
  const a1 = cfg.a;
  const k1 = clamp((Math.abs(a1) - 0.7) / 0.8, 0, 1);
  const ex = sx + Math.sin(a1) * UA * fore + side * Math.sin(a1) * UA * k1 * lat + side * Math.abs(Math.sin(a1)) * 1.6 * lat;
  const ey = sy + Math.cos(a1) * UA;
  const a2 = a1 + cfg.b;
  const k2 = clamp((Math.abs(a2) - 0.7) / 0.8, 0, 1);
  const hx = ex + Math.sin(a2) * FA * fore + side * Math.sin(a2) * FA * k2 * lat + side * Math.abs(Math.sin(a2)) * 1.4 * lat;
  const hy = ey + Math.cos(a2) * FA;
  limb(r, sx, sy, ex, ey, 3.1, 2.6, SK);
  gauntlet(r, ex, ey, hx, hy, GL, SK);
}

/* ---- pierna ---- */
function leg(r, hipX, hipY, cfg, view, side, p, far) {
  const LG = far ? P.legsFar : P.legs;
  const SWX = view === 'side' ? 12 : 2.2;
  const spread = view === 'side' ? 0 : side * 2.7;
  const footX = hipX + spread + cfg.sw * SWX;
  const footY = GROUND - cfg.lift * (view === 'side' ? 11 : 10);
  const kneeX = hipX + spread * 0.55 + cfg.sw * SWX * 0.52 + (view === 'side' ? cfg.bend * 3.0 : 0);
  const kneeY = hipY + (footY - hipY) * 0.5 - cfg.bend * 2.4;
  limb(r, hipX, hipY, kneeX, kneeY, 4.0, 3.1, LG);
  limb(r, kneeX, kneeY, footX, footY - 10, 3.1, 2.7, LG);
  boot(r, footX, footY, view === 'side' ? 1 : 0, cfg.lift, far);
}

/* ---- torso frontal/trasero ---- */
function torsoFront(r, p, turn, back) {
  const lean = p.lean, cr = p.crouch, bob = p.bob;
  const cx = CX + lean * 0.5 + turn * 1.0;
  const shY = 41 + bob + cr * 0.6;
  const waistY = 61 + bob * 0.35 + cr * 0.8;
  const narrow = turn !== 0 ? 1.3 : 0;

  // torso del vestido (entallado)
  const torso = [
    [cx - 10.2 + narrow, shY], [cx + 10.2 - narrow, shY],
    [cx + 9.4 - narrow, shY + 8], [cx + 6.4 - narrow * 0.6, waistY],
    [cx - 6.4 + narrow * 0.6, waistY], [cx - 9.4 + narrow, shY + 8]
  ];
  shape(r, torso, P.dress);
  hilite(r, [[cx - 8.2 + narrow, shY + 2], [cx - 4.6, shY + 1], [cx - 3.4, waistY - 5], [cx - 6.4, waistY - 4]], P.dress);
  // costuras
  r.capsule(cx - 4.2, shY + 6, cx - 3.2, waistY - 1, 0.6, 0.6, P.dressDk.d, P.dress.b);
  r.capsule(cx + 4.2, shY + 6, cx + 3.2, waistY - 1, 0.6, 0.6, P.dressDk.d, P.dress.b);
  if (!back) {
    // escote
    r.poly([[cx - 4.4, shY - 1], [cx + 4.4, shY - 1], [cx + 3.2, shY + 2.6], [cx - 3.2, shY + 2.6]], P.dressDk.d);
    r.poly([[cx - 4.0, shY - 1], [cx + 4.0, shY - 1], [cx + 2.8, shY + 1.6], [cx - 2.8, shY + 1.6]], P.skinSh.b, P.dressDk.d);
    // busto
    r.capsule(cx - 3.8, shY + 7, cx - 3.2, shY + 9, 2.8, 2.4, P.dress.l, P.dress.b);
    r.capsule(cx + 3.2, shY + 7, cx + 3.8, shY + 9, 2.8, 2.4, P.dress.l, P.dress.b);
    r.capsule(cx - 0.8, shY + 9.5, cx + 0.8, shY + 9.5, 0.6, 0.6, P.dressDk.d, P.dress.b);
  }
  // falda acampanada corta
  const hemY = 80 + cr * 0.6;
  const skirt = [
    [cx - 7.0, waistY + 3], [cx + 7.0, waistY + 3],
    [cx + 11.4, hemY - 2.6], [cx + 10.8, hemY],
    [cx + 3.4, hemY + 1.2], [cx - 3.4, hemY + 1.2],
    [cx - 10.8, hemY], [cx - 11.4, hemY - 2.6]
  ];
  shape(r, skirt, P.dress);
  // ribete oscuro del bajo
  r.poly([[cx - 11.2, hemY - 2.4], [cx + 11.2, hemY - 2.4], [cx + 10.6, hemY + 0.8], [cx - 10.6, hemY + 0.8]], P.dressDk.d);
  r.poly([[cx - 11.0, hemY - 3.0], [cx + 10.4, hemY - 3.0], [cx + 10.0, hemY - 0.4], [cx - 10.6, hemY - 0.4]], P.dressDk.b, P.dressDk.d);
  // pliegues
  for (const s of [-1, 1]) {
    r.capsule(cx + s * 3.6, waistY + 6, cx + s * 6.4, hemY - 4, 0.7, 0.9, P.dressDk.d, P.dress.b);
  }
  if (!back) {
    // bolsillos
    for (const s of [-1, 1]) {
      r.rect(cx + s * 7.2 - 2.8, hemY - 10, 6, 4.4, P.dress.l, P.dress.b);
      r.rect(cx + s * 7.2 - 2.6, hemY - 10, 5.6, 1, P.dressDk.b, P.dress.l);
    }
  }
  // cinturon
  const beltY = waistY - 2.8;
  r.poly([[cx - 8.0, beltY], [cx + 8.0, beltY], [cx + 7.6, beltY + 6], [cx - 7.6, beltY + 6]], P.belt.d);
  r.poly([[cx - 7.8, beltY - 0.6], [cx + 7.4, beltY - 0.6], [cx + 7.2, beltY + 5], [cx - 7.6, beltY + 5]], P.belt.b, P.belt.d);
  r.poly([[cx - 7.2, beltY - 0.4], [cx + 1.6, beltY - 0.4], [cx + 1.6, beltY + 0.6], [cx - 7.2, beltY + 0.6]], P.belt.l, P.belt.b);
  if (!back) {
    // hebilla cuadrada dorada
    r.rect(cx - 4.6, beltY + 0.4, 5, 5, P.gold.d);
    r.rect(cx - 4.6, beltY - 0.2, 4.4, 4.6, P.gold.b, P.gold.d);
    r.rect(cx - 3.4, beltY + 1.4, 2, 2, P.belt.d);
    r.rect(cx - 4.4, beltY, 3.2, 1, P.gold.l, P.gold.b);
    // disco solar del cinturon
    sunMedal(r, cx + 3.8, beltY + 2.4, 3.6);
  }
  // medallon del pecho
  if (!back) sunMedal(r, cx - 0.4 + turn * 0.8, 48 + bob + cr * 0.6, 4.4);
}

/* ---- torso de perfil ---- */
function torsoSide(r, p) {
  const lean = p.lean, cr = p.crouch, bob = p.bob;
  const cx = CX + lean * 0.5;
  const shY = 41 + bob + cr * 0.6;
  const waistY = 61 + bob * 0.35 + cr * 0.8;
  const torso = [
    [cx - 7.0, shY], [cx + 6.6, shY + 0.5], [cx + 7.4, shY + 8],
    [cx + 5.2, waistY], [cx - 5.4, waistY], [cx - 6.8, shY + 8]
  ];
  shape(r, torso, P.dress);
  r.capsule(cx + 4.4, shY + 7, cx + 5.4, shY + 10, 2.6, 2.1, P.dress.l, P.dress.b);
  hilite(r, [[cx - 4, shY + 2], [cx - 1, shY + 1.5], [cx - 1, waistY - 6], [cx - 4, waistY - 5]], P.dress);
  const hemY = 80 + cr * 0.6;
  const skirt = [
    [cx - 6.8, waistY + 3], [cx + 6.4, waistY + 3],
    [cx + 10.0, hemY - 2.6], [cx + 9.4, hemY + 0.8],
    [cx - 9.4, hemY + 0.8], [cx - 10.2, hemY - 2.6]
  ];
  shape(r, skirt, P.dress);
  r.poly([[cx - 9.2, hemY - 2.4], [cx + 9.0, hemY - 2.4], [cx + 8.6, hemY + 0.8], [cx - 8.8, hemY + 0.8]], P.dressDk.d);
  r.poly([[cx - 9.0, hemY - 3.0], [cx + 8.4, hemY - 3.0], [cx + 8.0, hemY - 0.4], [cx - 8.8, hemY - 0.4]], P.dressDk.b, P.dressDk.d);
  r.rect(cx + 2.2, hemY - 9.5, 5.2, 4, P.dress.l, P.dress.b);
  const beltY = waistY - 2.8;
  r.poly([[cx - 6.6, beltY], [cx + 6.6, beltY], [cx + 6.2, beltY + 6], [cx - 6.2, beltY + 6]], P.belt.d);
  r.poly([[cx - 6.4, beltY - 0.6], [cx + 6.0, beltY - 0.6], [cx + 5.8, beltY + 5], [cx - 6.2, beltY + 5]], P.belt.b, P.belt.d);
  sunMedal(r, cx + 3.4, beltY + 2.6, 3.8);
  sunMedal(r, cx + 4.8, 48 + bob + cr * 0.6, 4.2);
}

/* =================================================== DIBUJO DEL PERSONAJE */
/**
 * view : 'front' | 'side' | 'back'
 * turn : -1 | 0 | 1  (giro de tres cuartos, solo front/back)
 */
function drawCharacter(r, view, turn, p) {
  r.clear();
  const back = view === 'back';
  const cr = p.crouch, bob = p.bob;
  const cx = CX + p.lean * 0.5 + (view === 'side' ? 0 : turn * 1.0);
  const shY = 41 + bob + cr * 0.6;
  const hipY = 67 + cr;

  // 1. capa detras de todo (en vista trasera se dibuja despues del torso)
  if (!back) capeBack(r, p, view, view === 'side' ? -1.6 : turn);

  if (view === 'side') {
    // pierna trasera
    leg(r, cx - 3.0, hipY, p.legR, 'side', -1, p, true);
    // brazo trasero
    arm(r, cx - 1.5, shY + 3, p.armR, 1, cx - 3, hipY - 7, 1, true);
    torsoSide(r, p);
    leg(r, cx + 2.0, hipY, p.legL, 'side', 1, p, false);
    headSide(r, p);
    capeCollar(r, cx + 0.5, shY + 1, 0, 'side');
    arm(r, cx + 2, shY + 3, p.armL, 1, cx + 3, hipY - 7, 1);
  } else {
    // pierna mas lejana primero
    const hipL = cx - 5.0 - turn * 0.8, hipR = cx + 5.0 - turn * 0.8;
    if (turn >= 0) { leg(r, hipL, hipY, p.legL, view, -1, p); leg(r, hipR, hipY, p.legR, view, 1, p); }
    else { leg(r, hipR, hipY, p.legR, view, 1, p); leg(r, hipL, hipY, p.legL, view, -1, p); }
    // brazo del lado alejado (detras del torso)
    const farSide = turn > 0 ? -1 : 1;
    const farArm = farSide === -1 ? p.armL : p.armR;
    if (turn !== 0) arm(r, cx + farSide * 9.6, shY + 2, farArm, farSide, cx + farSide * 9.0, hipY - 7, 0.25);
    torsoFront(r, p, turn, back);
    if (back) capeBack(r, p, view, turn);
    headFront(r, p, turn, back);
    if (!back) capeCollar(r, cx, shY + 1, turn, view);
    // brazos delanteros
    if (turn === 0) {
      arm(r, cx - 9.4, shY + 2, p.armL, -1, cx - 9.2, hipY - 7, 0.25);
      arm(r, cx + 9.4, shY + 2, p.armR, 1, cx + 9.2, hipY - 7, 0.25);
    } else {
      const nearSide = -farSide;
      const nearArm = nearSide === -1 ? p.armL : p.armR;
      arm(r, cx + nearSide * 8.8, shY + 2, nearArm, nearSide, cx + nearSide * 8.8, hipY - 7, 0.25);
    }
  }

  effects(r, p, view);
  r.outline(P.OUTLINE);
}

export default {
  id: 'iris',
  name: 'PURPOSE PROTECTOR',
  title: 'Purpose drives action',
  blurb: 'Estratega de capa verde. Serena, precisa y siempre un paso por delante.',
  traits: ['Capa de sigilo', 'Vision tactica', 'Medallon solar'],
  accent: '#8DA23C',
  draw: (r, view, turn, pose) => drawCharacter(r, view, turn, pose)
};
