/* RETO 01 · retratos del panel de diálogo. Pixel art dibujado por código, como el resto
   del juego: ni imágenes, ni fuentes, ni recursos externos.

   Cada retrato son tres cuadros —boca cerrada, boca abierta y parpadeo— que el panel va
   alternando mientras el texto se escribe. Las dos estaciones que no son personas (la
   computadora de prompts y la terminal central) tienen su propio retrato de pantalla. */

import { makeCanvas } from '../../graphics/canvas.js';
import { drawText } from '../../graphics/pixelFont.js';

const INK = '#0c1726';

/* Personas. `long` media melena, `beard` barba, `visor` visor de seguridad, `cap` gorra. */
const FACES = {
  ana: { skin: '#c98f63', lit: '#e8b488', hair: '#3a2a20', top: '#2f6fae', trim: '#CFE9FF', tone: '#1b4e7e', long: true },
  marco: { skin: '#c08354', lit: '#e3a977', hair: '#241a18', top: '#c8762f', trim: '#F7C13B', tone: '#8c4f16', beard: '#3a2a1c' },
  diego: { skin: '#b57a4e', lit: '#dca87a', hair: '#1f1a1d', top: '#27384f', trim: '#5FD2FF', tone: '#17222f', visor: true },
  secret: { skin: '#b57a4e', lit: '#dca87a', hair: '#1f1a1d', top: '#4a4654', trim: '#7fd3c9', tone: '#2e2b36', cap: true }
};
/* Pantallas. `label` se dibuja con la tipografía pixel del juego. */
const SCREENS = {
  lab: { light: '#5FD2FF', deep: '#0b2238', frame: '#2d4a6b', label: 'PROMPT' },
  core: { light: '#7CFFD2', deep: '#07241d', frame: '#235c4c', label: 'AI WEEK' }
};

function tools(x) {
  const box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const oval = (c, a, b, rx, ry) => {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(a, b, rx, ry, 0, 0, Math.PI * 2);
    x.fill();
  };
  const poly = (c, points) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(...points[0]);
    for (const p of points.slice(1)) x.lineTo(...p);
    x.closePath();
    x.fill();
  };
  return { box, oval, poly };
}

/** Fondo común: viñeta azulada y rejilla fina, para que todos los retratos combinen. */
function backdrop(x, tint) {
  const glow = x.createRadialGradient(32, 26, 2, 32, 32, 42);
  glow.addColorStop(0, tint);
  glow.addColorStop(1, '#040b16');
  x.fillStyle = glow;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(95,210,255,.07)';
  for (let y = 1; y < 64; y += 4) x.fillRect(0, y, 64, 1);
}

function face(p, pose) {
  const { c, x } = makeCanvas(64, 64);
  const { box, oval, poly } = tools(x);
  backdrop(x, p.tone);
  // Hombros y cuello.
  poly(INK, [[6, 64], [15, 48], [49, 48], [58, 64]]);
  poly(p.top, [[9, 64], [17, 50], [47, 50], [55, 64]]);
  poly(p.trim, [[27, 50], [37, 50], [32, 60]]);
  box(INK, 27, 40, 10, 11);
  box(p.skin, 28, 40, 8, 10);
  // Melena por detrás de la cabeza.
  if (p.long) {
    oval(p.hair, 32, 30, 20, 22);
    poly(p.hair, [[12, 24], [14, 54], [22, 55], [21, 28]]);
    poly(p.hair, [[52, 24], [50, 54], [42, 55], [43, 28]]);
  }
  // Cabeza.
  oval(INK, 32, 28, 16, 18);
  oval(p.skin, 32, 28, 15, 17);
  oval(p.lit, 29, 25, 12, 13);
  oval(p.skin, 17, 31, 3, 4);
  oval(p.skin, 47, 31, 3, 4);
  // Ojos, cejas y nariz.
  for (const a of [25, 39]) {
    if (pose.blink) {
      box('#8a5a3c', a - 4, 28, 8, 2);
    } else {
      oval('#f4f6f8', a, 28, 4, 3);
      oval('#2c2a31', a, 28, 2, 2.4);
      box('#ffffff', a - 1, 26, 1, 1);
    }
    box(p.hair, a - 5, 22, 10, 2);
  }
  box('#a8704f', 31, 31, 3, 4);
  box('#8a5a3c', 30, 34, 5, 1);
  // Boca: cerrada, o abierta cuando habla.
  if (pose.talk) {
    box(INK, 26, 37, 12, 6);
    box('#6d2f30', 27, 38, 10, 4);
    box('#f0e8e0', 28, 38, 8, 1);
  } else {
    box('#8e4b45', 27, 39, 10, 2);
    box('#c07b70', 28, 38, 8, 1);
  }
  if (p.beard) {
    poly(p.beard, [[19, 30], [45, 30], [44, 40], [38, 47], [26, 47], [20, 40]]);
    box(p.beard, 26, 35, 12, 2);
    if (pose.talk) { box(INK, 26, 37, 12, 6); box('#6d2f30', 27, 38, 10, 4); }
    else box('#8e4b45', 27, 39, 10, 2);
  }
  // Pelo.
  oval(p.hair, 32, 15, 17, 12);
  poly(p.hair, [[15, 18], [49, 18], [47, 8], [17, 8]]);
  poly(p.hair, [[16, 17], [25, 11], [40, 12], [48, 18], [46, 21], [32, 17], [18, 22]]);
  if (p.visor) {
    box(INK, 14, 22, 36, 9);
    box(p.trim, 16, 24, 32, 5);
    box('#dff6ff', 18, 25, 8, 2);
    box(INK, 12, 24, 3, 5);
  }
  if (p.cap) {
    box(INK, 13, 10, 38, 9);
    box(p.top, 15, 11, 34, 7);
    box(p.trim, 15, 17, 34, 2);
    box(INK, 11, 19, 42, 3);
  }
  // Gafete en el hombro.
  box('#F7C13B', 40, 53, 9, 7);
  box('#0c1726', 41, 54, 7, 2);
  return c;
}

function screen(p, pose) {
  const { c, x } = makeCanvas(64, 64);
  const { box, poly } = tools(x);
  backdrop(x, p.deep);
  box(INK, 4, 5, 56, 50);
  box(p.frame, 5, 6, 54, 48);
  box('#04111d', 8, 9, 48, 36);
  box(p.light + '22', 8, 9, 48, 36);
  for (let y = 10; y < 45; y += 3) { x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(8, y, 48, 1); }
  // Ojos: dos bloques de luz que se cierran al parpadear.
  for (const a of [19, 37]) {
    if (pose.blink) box(p.light, a, 24, 8, 2);
    else {
      box(p.light, a, 19, 8, 9);
      box('#ffffff', a + 1, 20, 3, 3);
    }
  }
  // Boca: onda plana en reposo, picos altos al hablar.
  x.strokeStyle = p.light;
  x.lineWidth = 2;
  x.lineCap = 'square';
  x.beginPath();
  const high = pose.talk ? 7 : 2;
  for (let i = 0; i <= 8; i++) {
    const px = 16 + i * 4, py = 37 + (i % 2 ? -high : high) * 0.5;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
  // Esquinas, rótulo y base.
  for (const [a, b, dx, dy] of [[9, 10, 1, 1], [55, 10, -1, 1], [9, 44, 1, -1], [55, 44, -1, -1]]) {
    box(p.light, a, b, 6 * dx, 2 * dy);
    box(p.light, a, b, 2 * dx, 6 * dy);
  }
  drawText(x, p.label, 32 - (p.label.length * 6 - 1) / 2, 47, 1, p.light);
  poly(INK, [[20, 55], [44, 55], [50, 64], [14, 64]]);
  box(p.frame, 24, 56, 16, 5);
  box(p.light, 29, 58, 6, 1);
  return c;
}

const CACHE = {};
/** Cuadros de un retrato: { idle, talk, blink }. Se rasterizan una vez. */
export function portraitFrames(id) {
  if (CACHE[id]) return CACHE[id];
  const make = SCREENS[id] ? (pose) => screen(SCREENS[id], pose) : (pose) => face(FACES[id] || FACES.ana, pose);
  return (CACHE[id] = { idle: make({}), talk: make({ talk: true }), blink: make({ blink: true }) });
}
