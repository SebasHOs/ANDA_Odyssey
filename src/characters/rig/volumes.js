/* Volumenes sombreados: cada pieza se pinta en tres pasadas (sombra, base, luz). */

export function limb(r, x0, y0, x1, y1, r0, r1, pal, hi) {
  r.capsule(x0, y0, x1, y1, r0, r1, pal.d);
  r.capsule(x0 - 0.85, y0 - 0.9, x1 - 0.85, y1 - 0.9, r0, r1, pal.b, pal.d);
  if (hi !== false && r0 > 2.3) {
    r.capsule(x0 - 1.7, y0 - 1.8, x1 - 1.7, y1 - 1.8, r0 * 0.42, r1 * 0.42, pal.l, pal.b);
  }
}
export function shape(r, pts, pal, dx, dy) {
  dx = dx === undefined ? -1 : dx; dy = dy === undefined ? -1 : dy;
  r.poly(pts, pal.d);
  r.poly(pts.map(p => [p[0] + dx, p[1] + dy]), pal.b, pal.d);
}
export function hilite(r, pts, pal) { r.poly(pts, pal.l, pal.b); }
