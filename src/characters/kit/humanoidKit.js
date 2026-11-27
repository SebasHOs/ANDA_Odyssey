/* ============================================================================
   KIT HUMANOIDE COMPARTIDO
   Piezas reutilizables para construir personajes nuevos sobre el mismo rig:
   anclas, brazos, piernas, botas, rostros (con barba opcional) y el orden de
   capas por vista. Cada personaje vive en su propio modulo y solo describe
   lo que lo hace unico (paleta, torso, cabello, accesorios).
   ========================================================================== */

import { CX, GROUND, BASE_PALETTE, limb, hilite, clamp, dim, effects } from '../rig/index.js';

/* paleta atenuada para extremidades lejanas (cacheada) */
const farMap = new Map();
export function far(pal, on) {
  if (!on) return pal;
  let f = farMap.get(pal);
  if (!f) { f = dim(pal, 0.76); farMap.set(pal, f); }
  return f;
}

/* --------------------------------------------------------------- anclas */
export function anchors(p, view, turn) {
  const side = view === 'side';
  return {
    cx: CX + p.lean * 0.5 + (side ? 0 : turn * 1.0),
    shY: 41 + p.bob + p.crouch * 0.6,
    waistY: 61 + p.bob * 0.35 + p.crouch * 0.8,
    hipY: 67 + p.crouch,
    hx: side ? CX + 1.5 + p.headX + p.lean * 0.75 : CX + p.headX + p.lean * 0.75 + turn * 2.2,
    hy: 25 + p.headY + p.bob + p.crouch * 0.55,
    ox: turn * 1.1,
    sw: Math.sin(p.capePh) * p.capeAmp,
    lift: p.capeLift
  };
}

/* ---------------------------------------------------------------- brazo */
export function armPts(sx, sy, cfg, side, fore) {
  const UA = 12.0, FA = 11.5;
  let ex, ey, hx, hy;
  if (cfg.mode === 'hips') {            // reposo: brazos caidos, punos cerrados
    if (fore > 0.8) { ex = sx - 0.8; ey = sy + 12.2; hx = sx + 1.6; hy = sy + 23.4; }
    else { ex = sx + side * 3.2; ey = sy + 11.8; hx = sx + side * 4.4; hy = sy + 23.0; }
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
  const dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  return { sx, sy, ex, ey, hx, hy, ux: dx / L, uy: dy / L };
}

/**
 * spec: { upper, fore, hand, rU:[a,b], rF:[a,b], handR,
 *         sleeve:{pal,t,r}   manga corta sobre el brazo
 *         cuff:{pal,r}       puno en la muneca
 *         deco(r, P, side, isFar)  adornos propios }
 */
export function arm(r, sx, sy, cfg, side, fore, spec, isFar) {
  const P = armPts(sx, sy, cfg, side, fore);
  const rU = spec.rU || [3.4, 2.9], rF = spec.rF || [3.0, 2.5];
  limb(r, sx, sy, P.ex, P.ey, rU[0], rU[1], far(spec.upper, isFar));
  if (spec.sleeve) {
    const t = spec.sleeve.t;
    limb(r, sx, sy, sx + (P.ex - sx) * t, sy + (P.ey - sy) * t, spec.sleeve.r, spec.sleeve.r - 0.5, far(spec.sleeve.pal, isFar));
  }
  limb(r, P.ex, P.ey, P.hx, P.hy, rF[0], rF[1], far(spec.fore, isFar));
  if (spec.cuff) {
    const c = far(spec.cuff.pal, isFar), cr = spec.cuff.r || rF[1] + 0.5;
    const wx = P.hx - P.ux * 0.4, wy = P.hy - P.uy * 0.4;
    r.disc(wx, wy, cr, c.d);
    r.disc(wx - 0.7, wy - 0.8, cr - 0.3, c.b, c.d);
  }
  if (spec.deco) spec.deco(r, P, side, isFar);
  const H = far(spec.hand, isFar), hr = spec.handR || 2.8;
  const fx = P.hx + P.ux * 1.9, fy = P.hy + P.uy * 1.9;
  r.disc(fx, fy, hr, H.d);
  r.disc(fx - 0.7, fy - 0.8, hr - 0.3, H.b, H.d);
  r.px(fx - 1.2, fy - 1.4, H.l);
  r.px(fx + 0.6, fy + 1.0, H.d);
  if (spec.handDeco) spec.handDeco(r, fx, fy, side, isFar);
  return P;
}

/* --------------------------------------------------------------- pierna */
/** spec: { pal, rT:[a,b], rS:[a,b], spread, knee(r,kx,ky,view,isFar), boot(r,x,y,d,isFar) } */
export function leg(r, hipX, hipY, cfg, view, side, isFar, spec) {
  const sideV = view === 'side';
  const SWX = sideV ? 12 : 2.2;
  const spread = sideV ? 0 : side * (spec.spread || 3.6);
  const footX = hipX + spread + cfg.sw * SWX;
  const footY = GROUND - cfg.lift * (sideV ? 11 : 10);
  const kneeX = hipX + spread * 0.55 + cfg.sw * SWX * 0.52 + (sideV ? cfg.bend * 3.0 : 0);
  const kneeY = hipY + (footY - hipY) * 0.5 - cfg.bend * 2.4;
  const T = far(spec.pal, isFar), rT = spec.rT || [4.4, 3.3], rS = spec.rS || [3.3, 2.8];
  limb(r, hipX, hipY, kneeX, kneeY, rT[0], rT[1], T);
  limb(r, kneeX, kneeY, footX, footY - 10, rS[0], rS[1], T);
  if (spec.knee) spec.knee(r, kneeX, kneeY, view, isFar);
  spec.boot(r, footX, footY, sideV ? 1 : 0, isFar);
}

/**
 * Bota generica. o: { pal, sole, top (altura de la caña), r:[a,b],
 *                     heel:'flat'|'high', deco(r,x,y,d,isFar) }
 */
export function boot(r, x, y, d, isFar, o) {
  const B = far(o.pal, isFar), S = far(o.sole, isFar);
  const rr = o.r || [3.7, 4.0];
  limb(r, x, y - o.top + 3, x - 0.2 + d * 0.6, y - 10, rr[0], rr[1], B);
  r.poly([[x - 4.2, y - 10], [x + 4.0 + d * 2, y - 10], [x + 4.8 + d * 3.8, y - 4], [x - 4.6, y - 4]], B.d);
  r.poly([[x - 4.2, y - 11], [x + 3.4 + d * 2, y - 11], [x + 4.0 + d * 3.8, y - 5], [x - 4.6, y - 5]], B.b, B.d);
  r.poly([[x - 4.8, y - 4], [x + 4.8 + d * 3.8, y - 4], [x + 4.8 + d * 3.8, y], [x - 4.8, y]], S.d);
  if (o.heel === 'high') {
    r.poly([[x - 4.8 + (d ? 3.6 : 0), y - 4], [x + 4.2 + d * 3.8, y - 4], [x + 4.2 + d * 3.8, y - 2.2], [x - 4.8 + (d ? 3.6 : 0), y - 2.2]], S.b, S.d);
    if (d) r.rect(x - 1.4, y - 1.4, 2.4, 1.6, 0);
  } else {
    r.poly([[x - 4.8, y - 4], [x + 4.2 + d * 3.8, y - 4], [x + 4.2 + d * 3.8, y - 2.4], [x - 4.8, y - 2.4]], S.b, S.d);
  }
  if (o.deco) o.deco(r, x, y, d, isFar);
}

/* --------------------------------------------------------------- rostro */
/**
 * o: { skin, skinSh, male, iris, ink, brow, browH, lipD, lipB, smirk,
 *      beard:{pal,type:'full'|'boxed'}, earring }
 */
export function faceFront(r, a, o, p, turn) {
  const { hx, hy, ox } = a, ey = hy + 0.2;
  const jw = o.male ? 6.8 : 6.0, ch = o.male ? 3.8 : 3.0, cy = o.male ? 9.4 : 9.0;
  limb(r, hx, hy + 7, hx, hy + 12, o.male ? 3.8 : 3.1, o.male ? 4.3 : 3.5, o.skinSh, false);
  // orejas
  for (const s of [-1, 1]) {
    r.disc(hx + s * 7.6 + ox * 0.5, hy + 1.2, 1.9, o.skin.d);
    r.disc(hx + s * 7.6 + ox * 0.5 - 0.4, hy + 0.7, 1.5, o.skinSh.l, o.skin.d);
  }
  const face = [
    [hx - 7.3, hy - 6.6], [hx + 7.3, hy - 6.6], [hx + 7.5, hy + 0.8], [hx + jw, hy + 5.4],
    [hx + ch, hy + 8.2], [hx, hy + cy], [hx - ch, hy + 8.2], [hx - jw, hy + 5.4], [hx - 7.5, hy + 0.8]
  ];
  r.poly(face, o.skin.d);
  r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), o.skin.b, o.skin.d);
  hilite(r, [[hx - 6.2, hy - 3.0], [hx - 3.0, hy - 3.4], [hx - 3.4, hy + 1.8], [hx - 6.4, hy + 1.2]], o.skin);
  r.capsule(hx + 4.8, hy + 2.0, hx + 5.6, hy + 4.8, 1.0, 1.0, o.skinSh.b, o.skin.b);

  /* barba */
  if (o.beard) {
    const B = o.beard.pal;
    if (o.beard.type === 'full') {
      const bp = [
        [hx - 7.4, hy + 0.6], [hx - 5.4, hy + 2.8], [hx - 3.2, hy + 3.2], [hx + ox, hy + 2.6], [hx + 3.2, hy + 3.2],
        [hx + 5.4, hy + 2.8], [hx + 7.4, hy + 0.6], [hx + jw + 0.3, hy + 5.8], [hx + ch + 0.6, hy + 9.0],
        [hx, hy + cy + 1.6], [hx - ch - 0.6, hy + 9.0], [hx - jw - 0.3, hy + 5.8]
      ];
      r.poly(bp, B.d);
      r.poly(bp.map(q => [q[0] - 0.8, q[1] - 0.9]), B.b, B.d);
      hilite(r, [[hx - 5.0, hy + 4.0], [hx - 2.4, hy + 4.4], [hx - 2.8, hy + 7.2], [hx - 4.6, hy + 6.4]], B);
    } else {      // perfilada: linea de mandibula + bigote + perilla
      r.capsule(hx - 7.0, hy + 1.6, hx - jw + 0.4, hy + 5.4, 1.0, 1.0, B.b);
      r.capsule(hx + 7.0, hy + 1.6, hx + jw - 0.4, hy + 5.4, 1.0, 1.0, B.b);
      r.capsule(hx - jw + 0.4, hy + 5.4, hx - 2.4, hy + 8.4, 1.1, 1.1, B.b);
      r.capsule(hx + jw - 0.4, hy + 5.4, hx + 2.4, hy + 8.4, 1.1, 1.1, B.b);
      r.poly([[hx + ox - 3.0, hy + 4.2], [hx + ox + 3.0, hy + 4.2], [hx + ox + 3.2, hy + 8.6], [hx, hy + cy + 0.4], [hx + ox - 3.2, hy + 8.6]], B.b);
      r.poly([[hx + ox - 1.6, hy + 5.4], [hx + ox + 1.6, hy + 5.4], [hx + ox + 1.4, hy + 6.6], [hx + ox - 1.4, hy + 6.6]], o.skin.b);
    }
  }

  /* ojos y cejas */
  const bh = o.browH || 1.3;
  for (const sd of [-1, 1]) {
    const ex = hx + ox + sd * 3.7;
    if (p.blink) r.rect(ex - 1.8, ey + 0.2, 3.8, 1, o.ink);
    else {
      r.rect(ex - 1.8, ey - 0.6, 3.8, 2.2, BASE_PALETTE.white.b);
      const ix = ex + sd * 0.2 + turn * 0.8;
      r.rect(ix - 1.0, ey - 0.6, 2, 2.2, o.iris.b);
      r.rect(ix - 0.5, ey - 0.2, 1, 1.4, o.ink);
      r.rect(ex - 2.0, ey - 1.5, 4.2, 1, o.ink);
      if (!o.male) r.px(ex + sd * 2.2, ey - 1.9, o.ink);     // pestana
    }
    r.rect(ex - 2.2, ey - 3.7 - (bh - 1.3), 4.6, bh, o.brow);
    r.px(ex - sd * 1.9, ey - 2.8, o.brow);
    if (o.male) r.px(ex + sd * 2.4, ey - 4.2, o.brow);
  }
  // nariz
  r.px(hx + ox + 0.6, hy + 3.2, o.skinSh.d);
  r.px(hx + ox - 0.4, hy + 2.6, o.skinSh.b);
  // boca
  const my = hy + (o.beard && o.beard.type === 'full' ? 5.6 : 5.2);
  if (p.mouth) {
    r.rect(hx + ox - 1.5, my, 3.2, 2.2, o.lipD);
    r.rect(hx + ox - 1.0, my, 2.2, 1, BASE_PALETTE.white.b);
  } else if (o.male) {
    r.rect(hx + ox - 1.8, my + 0.2, 3.6, 1, o.lipD);
    if (o.smirk) { r.px(hx + ox + 2.2, my - 0.6, o.lipD); r.px(hx + ox + 2.8, my - 1.2, o.skinSh.d); }
  } else {
    r.rect(hx + ox - 1.6, my, 3.4, 1, o.lipD);
    r.rect(hx + ox - 1.1, my + 1, 2.4, 1, o.lipB);
  }
  if (!o.beard) r.capsule(hx - ch + 0.6, hy + 7.6, hx + ch - 0.6, hy + 7.6, 0.9, 0.9, o.skinSh.b, o.skin.b);
  if (o.earring) { r.px(hx + 8.4 + ox * 0.5, hy + 3.2, o.earring); }
}

export function faceSide(r, a, o, p) {
  const { hx, hy } = a, ey = hy + 0.2;
  limb(r, hx - 1.4, hy + 7, hx - 2.0, hy + 12, o.male ? 3.7 : 3.1, o.male ? 4.1 : 3.5, o.skinSh, false);
  const jx = o.male ? 0.6 : 0;
  const face = [
    [hx - 5.6, hy - 6.6], [hx - 1.0, hy - 9.0], [hx + 3.0, hy - 9.4], [hx + 6.0, hy - 6.6],
    [hx + 6.6, hy - 3.2], [hx + 5.9, hy - 0.8], [hx + 7.4, hy + 1.4], [hx + 8.6, hy + 2.8],
    [hx + 5.8, hy + 3.6], [hx + 6.6, hy + 5.0], [hx + 4.8, hy + 6.4], [hx + 5.2 + jx, hy + 7.8],
    [hx + 1.8, hy + 9.2 + jx * 0.5], [hx - 2.6, hy + 7.8], [hx - 5.6, hy + 4.2], [hx - 6.2, hy + 0.4]
  ];
  r.poly(face, o.skin.d);
  r.poly(face.map(q => [q[0] - 0.9, q[1] - 1]), o.skin.b, o.skin.d);
  hilite(r, [[hx + 0.2, hy - 5.4], [hx + 3.8, hy - 5.8], [hx + 4.0, hy - 4.0], [hx + 0.2, hy - 3.4]], o.skin);
  r.px(hx + 7.2, hy + 2.2, o.skin.l);
  // oreja
  r.disc(hx - 3.6, hy + 1.4, 2.2, o.skin.d);
  r.disc(hx - 3.9, hy + 0.9, 1.7, o.skinSh.l, o.skin.d);
  r.px(hx - 3.6, hy + 1.4, o.skinSh.b);
  if (o.beard) {
    const B = o.beard.pal;
    if (o.beard.type === 'full') {
      const bp = [[hx - 4.6, hy + 0.4], [hx - 1.0, hy + 2.6], [hx + 3.4, hy + 3.2], [hx + 6.6, hy + 3.4], [hx + 7.2, hy + 5.0],
                  [hx + 5.6, hy + 6.4], [hx + 6.4 + jx, hy + 8.6], [hx + 2.4, hy + 10.6], [hx - 2.6, hy + 8.4], [hx - 5.4, hy + 4.4]];
      r.poly(bp, B.d);
      r.poly(bp.map(q => [q[0] - 0.8, q[1] - 0.9]), B.b, B.d);
      hilite(r, [[hx - 2.6, hy + 4.2], [hx + 0.6, hy + 4.8], [hx + 0.2, hy + 7.4], [hx - 2.2, hy + 6.6]], B);
    } else {
      r.capsule(hx - 3.8, hy + 2.6, hx - 2.6, hy + 7.0, 1.0, 1.0, B.b);
      r.capsule(hx - 2.6, hy + 7.0, hx + 2.6, hy + 8.8, 1.1, 1.1, B.b);
      r.poly([[hx + 2.4, hy + 4.0], [hx + 6.6, hy + 4.0], [hx + 5.6 + jx, hy + 8.4], [hx + 2.0, hy + 9.4]], B.b);
      r.rect(hx + 3.8, hy + 5.2, 2.2, 1.2, o.skin.b);
    }
  }
  if (p.blink) r.rect(hx + 2.2, ey + 0.2, 3.4, 1, o.ink);
  else {
    r.rect(hx + 2.4, ey - 0.6, 3.2, 2.2, BASE_PALETTE.white.b);
    r.rect(hx + 3.8, ey - 0.6, 1.8, 2.2, o.iris.b);
    r.rect(hx + 4.4, ey - 0.2, 1, 1.4, o.ink);
    r.rect(hx + 2.0, ey - 1.5, 3.8, 1, o.ink);
  }
  r.rect(hx + 1.8, ey - 3.9, 4.2, o.browH || 1.3, o.brow);
  r.px(hx + 5.6, ey - 2.9, o.brow);
  r.px(hx + 6.4, hy + 2.6, o.skinSh.d);
  const my = hy + (o.beard && o.beard.type === 'full' ? 5.4 : 4.8);
  if (p.mouth) { r.rect(hx + 3.8, my, 2.6, 2.2, o.lipD); r.rect(hx + 3.8, my, 2, 1, BASE_PALETTE.white.b); }
  else if (o.male) r.rect(hx + 3.8, my + 0.2, 2.8, 1, o.lipD);
  else { r.rect(hx + 3.8, my, 2.6, 1, o.lipD); r.rect(hx + 4.0, my + 1, 2.2, 1, o.lipB); }
}

/* cabeza vista por detras: cuello, orejas y nuca */
export function headBack(r, a, o) {
  const { hx, hy } = a;
  limb(r, hx, hy + 7, hx, hy + 12, o.male ? 3.8 : 3.1, o.male ? 4.3 : 3.5, o.skinSh, false);
  for (const s of [-1, 1]) {
    r.disc(hx + s * 7.6, hy + 1.2, 1.9, o.skin.d);
    r.disc(hx + s * 7.6 - 0.4, hy + 0.7, 1.5, o.skinSh.l, o.skin.d);
  }
  r.disc(hx, hy + 1.5, 6.4, o.skinSh.d);
  r.disc(hx - 0.8, hy + 0.8, 5.8, o.skinSh.b, o.skinSh.d);
}

/* ------------------------------------------------- orden de capas / vista */
/**
 * parts: { sh, hip,
 *   behind(a)            capa trasera (capas, faldones, melena)
 *   leg(a, hipX, cfg, side, isFar)
 *   arm(a, sx, sy, cfg, side, fore, bodySide, isFar)
 *   torso(a)   mid(a)   head(a)
 *   shoulder(a, x, y, side, bodySide, isFar)
 *   over(a)              ultima capa (melena por la espalda, cuello alto...) }
 * bodySide indica de que lado REAL del cuerpo es la pieza ('R' | 'L'),
 * lo que permite trajes asimetricos sin depender del espejo.
 */
export function compose(r, view, turn, p, flip, parts) {
  r.clear();
  const a = anchors(p, view, turn);
  a.r = r; a.view = view; a.turn = turn; a.p = p; a.flip = !!flip; a.back = view === 'back';
  const { cx, shY } = a;
  const shW = parts.sh || 9.6, hipW = parts.hip || 5.4;
  if (view === 'side') {
    const near = flip ? 'L' : 'R', farS = flip ? 'R' : 'L';
    a.near = near;
    if (parts.behind) parts.behind(a);
    parts.leg(a, cx - 3.4, p.legR, -1, true);
    parts.arm(a, cx - 1.5, shY + 3, p.armR, 1, 1, farS, true);
    parts.torso(a);
    parts.leg(a, cx + 2.4, p.legL, 1, false);
    if (parts.mid) parts.mid(a);
    parts.head(a);
    parts.arm(a, cx + 1.6, shY + 3, p.armL, 1, 1, near, false);
    if (parts.shoulder) parts.shoulder(a, cx + 0.6, shY + 1.6, 1, near, false);
    if (parts.over) parts.over(a);
  } else {
    const LS = a.back ? 'L' : 'R', RS = a.back ? 'R' : 'L';
    const hipL = cx - hipW - turn * 0.8, hipR = cx + hipW - turn * 0.8;
    if (parts.behind) parts.behind(a);
    if (turn >= 0) { parts.leg(a, hipL, p.legL, -1, false); parts.leg(a, hipR, p.legR, 1, false); }
    else { parts.leg(a, hipR, p.legR, 1, false); parts.leg(a, hipL, p.legL, -1, false); }
    const fs = turn > 0 ? -1 : 1;
    if (turn !== 0) parts.arm(a, cx + fs * shW, shY + 2, fs === -1 ? p.armL : p.armR, fs, 0.25, fs === -1 ? LS : RS, true);
    parts.torso(a);
    if (parts.mid) parts.mid(a);
    parts.head(a);
    if (turn === 0) {
      parts.arm(a, cx - shW, shY + 2, p.armL, -1, 0.25, LS, false);
      parts.arm(a, cx + shW, shY + 2, p.armR, 1, 0.25, RS, false);
      if (parts.shoulder) {
        parts.shoulder(a, cx - shW - 0.8, shY + 0.6, -1, LS, false);
        parts.shoulder(a, cx + shW + 0.8, shY + 0.6, 1, RS, false);
      }
    } else {
      const ns = -fs;
      if (parts.shoulder) parts.shoulder(a, cx + fs * (shW - 0.2), shY + 0.4, fs, fs === -1 ? LS : RS, true);
      parts.arm(a, cx + ns * (shW - 0.6), shY + 2, ns === -1 ? p.armL : p.armR, ns, 0.25, ns === -1 ? LS : RS, false);
      if (parts.shoulder) parts.shoulder(a, cx + ns * (shW + 0.2), shY + 0.6, ns, ns === -1 ? LS : RS, false);
    }
    if (parts.over) parts.over(a);
  }
  effects(r, p, view);
  r.outline(BASE_PALETTE.OUTLINE);
}

/* emblema circular generico */
export function badge(r, x, y, R, ring, fill, glyph) {
  r.disc(x, y, R, ring);
  r.disc(x, y, R - 0.9, fill);
  r.px(x - 1, y - 0.6, glyph); r.px(x, y - 1.2, glyph); r.px(x + 1, y - 0.2, glyph);
  r.px(x - 0.4, y + 0.8, glyph); r.px(x + 0.8, y + 1.0, glyph);
}
