/* ============================================================================
   ANDA · el robot que acompaña al jugador
   Robot naranja de cabeza redonda, visor oscuro con dos ojos cian, auriculares
   y articulaciones negras. Se dibuja por codigo en cuatro vistas (frente,
   espalda y los dos perfiles) con animacion de reposo, caminar, hablar y saludar.
   (x, y) = punto entre los pies.
   ========================================================================== */

import { R, rgba } from './pix.js';

const OR = '#FF8A1F', ORL = '#FFB967', ORD = '#DD6B12', ORX = '#9A4708';      // naranja: base, luz, sombra, contorno
const DK = '#1E222B', DK2 = '#3D4553', VIS = '#0B0F17';                        // articulaciones y visor
const CY = '#3BE3F7', CYL = '#D6FCFF', SOLE = '#16AFC8';

function disc(c, cx, cy, r, col) {
  c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); c.fillRect(cx - w, cy + dy, w * 2, 1); }
}
const rr = (c, x, y, w, h, col) => { R(c, x + 1, y, w - 2, h, col); R(c, x, y + 1, w, h - 2, col); };

function boot(c, x, y) {
  rr(c, x, y - 7, 9, 6, OR); R(c, x, y - 4, 9, 2, OR); R(c, x + 1, y - 7, 4, 1, ORL); R(c, x + 6, y - 6, 3, 4, ORD);
  R(c, x, y - 2, 9, 1, SOLE); R(c, x, y - 1, 9, 1, DK);
}
function head(c, x, hy) {
  disc(c, x, hy, 16, ORX); disc(c, x, hy, 15, ORD); disc(c, x - 1, hy - 1, 14, OR);
  disc(c, x - 5, hy - 8, 4, ORL); R(c, x - 7, hy - 10, 2, 2, '#FFE2BD');
}
function ear(c, x, hy) { disc(c, x, hy, 5, DK); disc(c, x, hy, 3, DK2); R(c, x - 1, hy - 1, 2, 2, OR); }

function eyes(c, x, hy, t, o) {
  const col = o.mood === 'alert' ? '#FF6A5A' : CY, lit = o.mood === 'alert' ? '#FFD9D2' : CYL;
  const blink = (t % 3.8) > 3.66;
  for (const ex of [x - 7, x + 3]) {
    c.fillStyle = rgba(col, 0.22); c.fillRect(ex - 1, hy - 6, 6, 11);
    if (o.mood === 'happy') { R(c, ex, hy - 1, 1, 3, col); R(c, ex + 1, hy - 3, 2, 2, col); R(c, ex + 3, hy - 1, 1, 3, col); }
    else if (blink) R(c, ex, hy, 4, 1, col);
    else if (o.talk && Math.floor(t * 9) % 2) { R(c, ex, hy - 3, 4, 5, col); R(c, ex + 1, hy - 2, 2, 3, lit); }
    else { R(c, ex, hy - 4, 4, 7, col); R(c, ex + 1, hy - 5, 2, 9, col); R(c, ex + 1, hy - 3, 2, 4, lit); }
  }
}

/* vista de frente (back = true: de espaldas) */
function frontal(c, x, y, t, o, back) {
  const step = o.moving ? Math.floor((o.walk || 0) * 9) % 4 : -1;
  const bob = o.moving ? step & 1 : (Math.sin(t * 2.6) > 0.35 ? 1 : 0);
  const lL = step === 0 ? 2 : 0, lR = step === 2 ? 2 : 0, b = y - bob;
  boot(c, x - 11, y - lL); boot(c, x + 2, y - lR);
  R(c, x - 9, y - 11 - lL, 5, 4, DK); R(c, x + 4, y - 11 - lR, 5, 4, DK);                 // rodillas
  R(c, x - 10, b - 16, 7, 6, OR); R(c, x + 3, b - 16, 7, 6, OR); R(c, x - 10, b - 11, 7, 1, ORD); R(c, x + 3, b - 11, 7, 1, ORD);
  R(c, x - 8, b - 19, 16, 3, DK);                                                         // cadera
  rr(c, x - 9, b - 33, 18, 14, OR); R(c, x + 6, b - 32, 3, 12, ORD); R(c, x - 7, b - 33, 6, 1, ORL);
  if (back) { rr(c, x - 5, b - 31, 10, 8, ORD); rr(c, x - 4, b - 30, 8, 6, OR); R(c, x - 1, b - 29, 2, 4, ORX); }
  else { R(c, x - 6, b - 30, 12, 1, ORD); R(c, x - 6, b - 25, 12, 1, ORD); R(c, x - 6, b - 30, 1, 6, ORD); R(c, x + 5, b - 30, 1, 6, ORD); R(c, x - 2, b - 28, 4, 1, ORX); }
  R(c, x - 9, b - 22, 18, 2, DK); R(c, x - 3, b - 22, 6, 2, CY); R(c, x - 2, b - 22, 2, 1, CYL);   // cinturon con luz
  // brazos: el izquierdo saluda cuando wave
  const sw = step === 0 ? 1 : step === 2 ? -1 : 0;
  const arm = (s, dy) => {
    disc(c, x + s * 11, b - 30, 3, OR); R(c, x + s * 12 - 2, b - 28 + dy, 4, 3, DK);
    R(c, x + s * 12 - 2, b - 25 + dy, 4, 6, OR); R(c, x + s * 12 + (s > 0 ? 1 : -2), b - 25 + dy, 1, 6, s > 0 ? ORD : ORL);
    rr(c, x + s * 12 - 2, b - 19 + dy, 4, 4, DK);
  };
  arm(1, -sw);
  const waving = o.wave && !back;
  if (!waving) arm(-1, sw);
  const hy = b - 46;
  head(c, x, hy);
  if (back) { R(c, x - 10, hy - 1, 20, 1, ORD); R(c, x, hy - 14, 1, 13, ORD); rr(c, x + 3, hy + 4, 6, 5, ORD); rr(c, x + 4, hy + 5, 4, 3, OR); }
  ear(c, x - 14, hy); ear(c, x + 14, hy);
  if (waving) {                                                                           // brazo en alto, por delante de la cabeza
    const w = Math.round(Math.sin(t * 9) * 1.4);
    disc(c, x - 11, b - 30, 3, OR); R(c, x - 17, b - 33, 5, 3, DK);
    R(c, x - 22 + w, b - 41, 4, 9, OR); R(c, x - 22 + w, b - 41, 1, 9, ORL);
    rr(c, x - 24 + w, b - 47, 7, 6, DK); R(c, x - 24 + w, b - 49, 1, 2, DK); R(c, x - 22 + w, b - 50, 1, 3, DK); R(c, x - 20 + w, b - 50, 1, 3, DK); R(c, x - 18 + w, b - 49, 1, 2, DK);
  }
  if (back) return;
  R(c, x - 9, hy - 7, 18, 14, VIS); R(c, x - 11, hy - 5, 22, 10, VIS); R(c, x - 10, hy - 6, 20, 12, VIS);
  R(c, x - 8, hy - 6, 8, 1, '#263043');
  eyes(c, x, hy, t, o);
}

/* perfil mirando a la derecha (para la izquierda se dibuja reflejado) */
function profile(c, y, t, o) {
  const step = o.moving ? Math.floor((o.walk || 0) * 9) % 4 : -1;
  const bob = o.moving ? step & 1 : (Math.sin(t * 2.6) > 0.35 ? 1 : 0), b = y - bob;
  const f = step === 0 ? 3 : step === 2 ? -3 : 0;
  const side = (bx, lift, dark) => {
    rr(c, bx, y - 7 - lift, 10, 6, dark ? ORD : OR); R(c, bx + 8, y - 5 - lift, 3, 3, dark ? ORD : OR);
    R(c, bx, y - 2 - lift, 11, 1, SOLE); R(c, bx, y - 1 - lift, 11, 1, DK); R(c, bx + 3, y - 11 - lift, 5, 4, DK);
  };
  side(-5 - f, step === 2 ? 2 : 0, true); side(-5 + f, step === 0 ? 2 : 0, false);
  R(c, -5, b - 16, 10, 6, OR); R(c, -6, b - 19, 12, 3, DK);
  rr(c, -7, b - 33, 15, 14, OR); R(c, -7, b - 32, 3, 12, ORD); R(c, -3, b - 33, 6, 1, ORL); R(c, 5, b - 30, 2, 6, ORL);
  R(c, -7, b - 22, 15, 2, DK); R(c, 5, b - 22, 3, 2, CY);
  const a = step === 0 ? -2 : step === 2 ? 2 : 0;
  disc(c, 0, b - 30, 4, ORL); R(c, -2 + Math.round(a / 2), b - 27, 5, 3, DK); R(c, -2 + a, b - 24, 5, 6, OR); R(c, -2 + a, b - 24, 1, 6, ORL); rr(c, -2 + a, b - 18, 5, 4, DK);
  const hx = 1, hy = b - 46;
  head(c, hx, hy);
  for (let dy = -7; dy <= 6; dy++) {                                                      // visor que envuelve el frente
    const w = Math.round(Math.sqrt(14 * 14 - dy * dy)), x0 = hx + 5 + (Math.abs(dy + 0.5) > 5 ? 1 : 0);
    R(c, x0, hy + dy, hx + w - x0, 1, VIS);
  }
  const col = o.mood === 'alert' ? '#FF6A5A' : CY;
  if ((t % 3.8) > 3.66) R(c, hx + 9, hy, 3, 1, col);
  else { R(c, hx + 9, hy - 4, 3, 7, col); R(c, hx + 10, hy - 5, 1, 9, col); R(c, hx + 10, hy - 3, 1, 4, CYL); }
  disc(c, hx - 2, hy, 7, DK); disc(c, hx - 2, hy, 5, DK2); disc(c, hx - 2, hy, 3, OR); R(c, hx - 4, hy - 2, 2, 2, ORL);
}

/**
 * Dibuja a ANDA. o: { dir: 0 frente · 1 derecha · 2 espalda · 3 izquierda, moving, walk (s caminando),
 *                     talk, wave, mood: '' | 'happy' | 'alert', noShadow }
 */
export function anda(c, x, y, t, o = {}) {
  x = Math.round(x); y = Math.round(y);
  if (!o.noShadow) { c.fillStyle = 'rgba(6,14,28,.30)'; c.beginPath(); c.ellipse(x, y, 13, 5, 0, 0, 7); c.fill(); }
  const dir = o.dir || 0;
  if (dir === 1 || dir === 3) {
    c.save(); c.translate(x, 0); if (dir === 3) c.scale(-1, 1);
    profile(c, y, t, o);
    c.restore();
  } else frontal(c, x, y, t, o, dir === 2);
}

/* retrato para el cuadro de dialogo (lienzo cuadrado pequeno): la cabeza centrada */
export function andaPortrait(c, w, h, t, talk) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2B6CB0'); g.addColorStop(1, '#153E73');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 1; i < h; i += 4) R(c, 0, i, w, 1, 'rgba(255,255,255,.05)');
  anda(c, w / 2, h / 2 + 47, t, { talk, noShadow: true });
}
/* cuerpo entero saludando, para la portada, las misiones y los resultados */
export function andaMascot(c, w, h, t, mood) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(4,12,26,.28)'; c.beginPath(); c.ellipse(w / 2 + 2, h - 5, 15, 4, 0, 0, 7); c.fill();
  anda(c, w / 2 + 3, h - 5, t, { wave: true, mood, noShadow: true });
}
