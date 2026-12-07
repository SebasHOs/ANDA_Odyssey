// Mobiliario del ala de servicios. Cada pieza se rasteriza una vez y conserva su propia huella.
import { makeCanvas } from '../../graphics/canvas.js';
import { drawText } from '../../graphics/pixelFont.js';

const INK = '#172b40',
  STEEL = '#849aab',
  LIGHT = '#d6e4e7',
  DARK = '#405669',
  WOOD = '#bd8a59';
function brushes(ctx) {
  const box = (c, x, y, w, h) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const oval = (c, x, y, rx, ry) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const poly = (c, points) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fill();
  };
  function panel(x, y, w, h, body = STEEL, edge = LIGHT) {
    box(INK, x, y, w, h);
    box(body, x + 1, y + 1, w - 2, h - 3);
    box(edge, x + 2, y + 1, w - 4, 2);
    box(DARK, x + 2, y + h - 4, w - 4, 2);
  }
  function counter(body = STEEL, top = LIGHT) {
    box(INK, 5, 32, 4, 14);
    box(INK, 55, 32, 4, 14);
    panel(2, 17, 60, 26, body);
    panel(1, 12, 62, 12, top, '#f0efe4');
    box(DARK, 31, 25, 1, 13);
    box('#cad5d8', 24, 27, 5, 2);
    box('#cad5d8', 34, 27, 5, 2);
  }
  function bottle(x, y, color) {
    box(INK, x + 2, y, 4, 3);
    box(color, x + 1, y + 3, 6, 9);
    box('#e8ebdd', x + 1, y + 7, 6, 3);
    box('#fff', x + 2, y + 4, 1, 3);
  }
  return { box, oval, poly, panel, counter, bottle };
}

/* Personas de pie del Reto 01. Cada una lleva algo que la identifica a primera vista:
   la anfitriona su tablilla, el asistente su café, el de seguridad su chaleco y su visor,
   y el visitante del rincón su gorra. Mismo trazo que cook/nurse. */
const WALKERS = {
  r1Host:   { top:'#2f6fae', shade:'#1f4e7d', hair:'#3a2a20', skin:'#c98f63', lit:'#e8b488', badge:'#F7C13B', long:true, clip:true },
  r1Guest:  { top:'#c8762f', shade:'#9c5820', hair:'#241a18', skin:'#c08354', lit:'#e3a977', badge:'#7fd3c9', cup:'#e8e4d8' },
  r1Guard:  { top:'#27384f', shade:'#1a2537', hair:'#1f1a1d', skin:'#b57a4e', lit:'#dca87a', badge:'#5FD2FF', vest:true, visor:true },
  r1Secret: { top:'#4a4654', shade:'#332f3c', hair:'#1f1a1d', skin:'#b57a4e', lit:'#dca87a', badge:'#7fd3c9', cap:true }
};
function walker(kind) {
  const p = WALKERS[kind];
  const { c, x } = makeCanvas(48, 96);
  const { box, oval, poly } = brushes(x);
  oval('rgba(14,28,40,.25)', 24, 91, 16, 4);
  for (const a of [15, 26]) {                       // piernas y zapatos
    box(INK, a, 62, 8, 24);
    box(p.shade, a + 1, 64, 5, 21);
    box(INK, a - 2, 85, 11, 6);
    box('#2a2f39', a - 1, 86, 8, 2);
  }
  poly(INK, [[11, 34], [19, 31], [30, 31], [38, 35], [41, 52], [34, 56], [33, 66], [13, 66], [10, 55], [6, 52]]);
  poly(p.top, [[12, 36], [20, 32], [29, 32], [35, 36], [37, 49], [32, 50], [31, 62], [14, 62], [14, 50], [8, 49]]);
  box(p.shade, 29, 42, 5, 19);
  for (const [a, b] of [[9, 50], [34, 49]]) { box(INK, a - 1, b - 1, 7, 11); box(p.skin, a, b, 5, 9); box(p.lit, a, b, 3, 6); }
  box(p.badge, 17, 44, 8, 6);                        // gafete
  box('#f2f4f7', 18, 45, 6, 2);
  oval(INK, 24, 23, 12, 13);                         // cabeza
  oval(p.skin, 24, 24, 10, 12);
  oval(p.lit, 23, 23, 8, 10);
  for (const a of [19, 27]) { box('#2c2a31', a, 22, 3, 2); box('#ffffff', a, 22, 1, 1); }
  box('#a8614c', 22, 29, 5, 1);
  oval(p.hair, 24, 14, 12, 8);
  poly(p.hair, [[12, 15], [36, 15], [35, 9], [13, 9]]);
  if (p.vest) {                                      // chaleco de seguridad sobre la camisa
    poly(p.shade, [[14, 36], [20, 33], [29, 33], [34, 37], [33, 61], [14, 61]]);
    box('#5FD2FF', 14, 46, 20, 2);
    poly('#CFE9FF', [[24, 38], [29, 41], [29, 46], [24, 50], [19, 46], [19, 41]]);
    poly(p.shade, [[24, 41], [27, 43], [24, 47], [21, 43]]);
  }
  if (p.visor) {                                     // visor de seguridad
    box('#101c2b', 15, 20, 18, 5);
    box('#5FD2FF', 16, 21, 16, 2);
    box('#bdeeff', 17, 21, 5, 1);
  }
  if (p.cap) { box('#2a2f39', 12, 17, 24, 3); box('#4a4654', 13, 18, 22, 1); }
  if (p.long) {                                      // media melena: se repinta la cabeza encima
    oval(p.hair, 24, 20, 13, 13);
    poly(p.hair, [[11, 18], [12, 40], [17, 41], [18, 22]]);
    poly(p.hair, [[37, 18], [36, 40], [31, 41], [30, 22]]);
    oval(INK, 24, 23, 12, 13);
    oval(p.skin, 24, 24, 10, 12);
    oval(p.lit, 23, 23, 8, 10);
    for (const a of [19, 27]) { box('#2c2a31', a, 22, 3, 2); box('#ffffff', a, 22, 1, 1); }
    box('#a8614c', 22, 29, 5, 1);
    oval(p.hair, 24, 14, 12, 8);
    poly(p.hair, [[12, 15], [36, 15], [35, 9], [13, 9]]);
    box('#F7C13B', 13, 25, 1, 2);                    // pendiente
  }
  if (p.clip) {                                      // tablilla de recepción
    box(INK, 30, 44, 13, 17);
    box('#e9eef2', 31, 45, 11, 15);
    box('#2f6fae', 32, 46, 9, 3);
    for (const y of [51, 54, 57]) box('#97a9b8', 32, y, 8, 1);
  }
  if (p.cup) {                                       // vaso de café
    box(INK, 31, 46, 9, 12);
    box(p.cup, 32, 47, 7, 10);
    box('#5b3a22', 32, 47, 7, 3);
    box('#ffffff', 33, 51, 2, 4);
  }
  return c;
}

/* ---------------------------------------------------------------------------------
   Asistentes sentados a las mesas del comedor. Dan vida al escenario: conversan,
   gesticulan y de vez en cuando beben. No tienen interacción ni huella. */
const DINERS = {
  dinerA: { face: 1, skin: '#c98f63', lit: '#e8b488', hair: '#2b1d21', top: '#2f6fae', shade: '#1f4e7d', long: true, cup: '#e8e4d8' },
  dinerB: { face: -1, skin: '#b9794a', lit: '#dda572', hair: '#3b2a1c', top: '#3f7f6d', shade: '#2c5f52', beard: '#46301f' },
  dinerC: { face: 1, skin: '#c08354', lit: '#e3a977', hair: '#241a18', top: '#c8762f', shade: '#9c5820' },
  dinerD: { face: -1, skin: '#b57a4e', lit: '#dca87a', hair: '#1f1a1d', top: '#4a4654', shade: '#332f3c', glasses: true, cup: '#d9e7f2' },
  dinerE: { face: -1, skin: '#d3a079', lit: '#eec29a', hair: '#4a3526', top: '#8a5fa8', shade: '#64407c', long: true },
  dinerF: { face: 1, skin: '#9c6239', lit: '#c08a5c', hair: '#17120f', top: '#2f6fae', shade: '#1f4e7d', cup: '#e8e4d8' },
  dinerG: { face: -1, skin: '#c98f63', lit: '#e8b488', hair: '#6b4a2a', top: '#3f7f6d', shade: '#2c5f52' }
};
/** 'dinerA' si es un asistente sentado; null para el resto del mobiliario. */
export function dinerKind(kind) {
  return DINERS[kind] ? { base: kind, face: DINERS[kind].face } : null;
}

/* Lienzo de 48x72 que se coloca en 14x21: tres cuartos hacia la mesa, con la silla detrás. */
function diner(p, pose) {
  const { c, x } = makeCanvas(48, 72);
  const { box } = brushes(x);
  const { rect, dot, shape } = mirrored(x, p.face, 24);
  const lean = pose.talk ? 1 : 0;        // al hablar se echa un poco adelante
  box('rgba(14,28,40,.22)', 10, 66, 28, 5);
  // Respaldo de la silla, detrás del cuerpo.
  rect('#3c5061', -14, 34, 7, 26);
  rect('#6d8696', -13, 35, 4, 24);
  // Cadera y piernas bajo la mesa.
  shape(INK, [[-12, 52], [12, 52], [13, 68], [-13, 68]]);
  shape(p.shade, [[-11, 53], [11, 53], [12, 67], [-12, 67]]);
  rect('#2b3a49', -4, 56, 8, 11);
  // Melena por detrás del torso.
  if (p.long) {
    dot(p.hair, -1, 24, 14, 15);
    shape(p.hair, [[-13, 18], [-9, 44], [8, 44], [12, 18]]);
  }
  // Torso.
  shape(INK, [[-12, 30 + lean], [12, 30 + lean], [13, 56], [-13, 56]]);
  shape(p.top, [[-11, 31 + lean], [11, 31 + lean], [12, 55], [-12, 55]]);
  shape(p.shade, [[4, 31 + lean], [11, 31 + lean], [12, 55], [5, 55]]);
  rect(p.top === '#2f6fae' ? '#9ec8e8' : '#f1f4f7', -5, 31 + lean, 10, 7);   // cuello de la camisa
  rect('#F7C13B', -4, 40, 7, 5);                                             // gafete
  rect('#f2f4f7', -3, 41, 5, 2);
  // Brazos: apoyados en la mesa, o uno alzado al hablar.
  const high = pose.talk === 2;
  for (const [dx, y, up] of [[-6, 44, high ? 9 : 0], [7, 45, 0]]) {
    rect(INK, dx - 1, y - 1 - up, 10, 9);
    rect(p.top, dx, y - up, 8, 7);
    dot(INK, dx + 9, y + 3 - up, 4, 4);
    dot(p.skin, dx + 9, y + 3 - up, 3, 3);
  }
  // Vaso en la mano, o pegado a la boca cuando bebe.
  if (p.cup) {
    const [cx, cy] = pose.sip ? [9, 24] : [15, 44];
    dot(INK, cx, cy + 4, 5, 6);
    dot(p.cup, cx, cy + 4, 4, 5);
    rect('#5b3a22', cx - 3, cy + 1, 7, 2);
  }
  // Cabeza y rasgos.
  const hy = 18 + lean + (pose.sip ? 1 : 0);
  dot(INK, 1, hy, 12, 13);
  dot(p.skin, 1, hy + 1, 10, 12);
  dot(p.lit, 3, hy, 8, 10);
  dot(p.skin, -9, hy + 1, 2, 3);
  for (const dx of [-1, 4]) {
    if (pose.blink) rect(EYE, dx, hy, 3, 1);
    else { rect(EYE, dx, hy - 2, 3, 2); rect('#ffffff', dx, hy - 2, 1, 1); }
  }
  if (p.glasses) for (const dx of [-2, 3]) {
    rect(EYE, dx, hy - 3, 6, 1); rect(EYE, dx, hy + 2, 6, 1);
    rect(EYE, dx, hy - 3, 1, 6); rect(EYE, dx + 5, hy - 3, 1, 6);
  }
  if (p.beard) shape(p.beard, [[-4, hy + 3], [9, hy + 3], [9, hy + 9], [3, hy + 12], [-3, hy + 10]]);
  if (pose.talk) { rect('#5e2f2c', 2, hy + 5, 4, 3); rect('#c07b70', 3, hy + 6, 2, 1); }
  else rect(p.beard ? '#7a4f32' : '#a8614c', 2, hy + 6, 4, 1);
  dot(p.hair, 0, hy - 9, 12, 8);
  shape(p.hair, [[-11, hy - 8], [-10, hy + 5], [-6, hy + 6], [-5, hy - 7]]);
  if (p.long) shape(p.hair, [[-11, hy - 7], [-3, hy - 10], [10, hy - 5], [7, hy - 11], [-4, hy - 13]]);
  return c;
}

const DINER_FRAMES = {};
/** Cuadros de un asistente, memorizados: idle, blink, talk[2] y sip. */
export function dinerFrames(base) {
  const p = DINERS[base];
  return (DINER_FRAMES[base] ??= {
    idle: diner(p, {}),
    blink: diner(p, { blink: true }),
    talk: [diner(p, { talk: 1 }), diner(p, { talk: 2 })],
    sip: diner(p, { sip: true })
  });
}

/* ---------------------------------------------------------------------------------
   Mobiliario propio de la sede de la AI Week. */

/** Pantalla principal del comedor. Dibujada 1:1 con el plano para que el título se lea. */
function aiScreen(on) {
  const { c, x } = makeCanvas(68, 26);
  const { box } = brushes(x);
  box('#0b1626', 0, 0, 68, 26);
  box(on ? '#2a7f6a' : '#2b4765', 0, 0, 68, 2);
  box('#07101d', 2, 2, 64, 22);
  box(on ? 'rgba(95,255,200,.14)' : 'rgba(95,210,255,.09)', 3, 3, 62, 20);
  for (let y = 4; y < 23; y += 4) box(on ? 'rgba(120,255,214,.1)' : 'rgba(95,210,255,.07)', 3, y, 62, 1);
  drawText(x, 'AI WEEK', 13, 4, 1, on ? '#ffffff' : '#CFE9FF');
  drawText(x, '2026', 22, 13, 1, on ? '#9CFFDC' : '#F7C13B');
  for (let i = 0; i < 6; i++) {                      // ecualizador: apagado salvo dos barras
    const lit = on || i < 2;
    box(lit ? (on ? '#7CFFD2' : '#5FD2FF') : '#27405a', 46 + i * 3, 20 - (i % 3), 2, 2 + (i % 3));
  }
  box('#1b2d44', 2, 24, 64, 2);                      // sombra inferior del marco
  return c;
}

/** Estación 03: computadora de práctica de prompts sobre su mesa. */
function labStation() {
  const { c, x } = makeCanvas(52, 60);
  const { box, panel, oval } = brushes(x);
  oval('rgba(14,28,40,.25)', 26, 57, 22, 4);
  box(INK, 6, 44, 5, 13);                            // patas
  box(INK, 41, 44, 5, 13);
  panel(1, 32, 50, 14, '#5d7183', '#cfdde6');        // tablero
  // Monitor: brazo, marco y pantalla con un prompt escribiéndose.
  box(INK, 24, 26, 4, 8);
  box('#6d8696', 25, 27, 2, 7);
  panel(10, 2, 32, 26, '#2d4a6b', '#9fd3f0');
  box('#09182b', 13, 5, 26, 19);
  box('#5FD2FF', 15, 7, 13, 2);
  for (const [i, y] of [11, 14, 17].entries()) box('#3f7ba6', 15, y, 22 - i * 4, 2);
  box('#F7C13B', 15, 20, 9, 2);
  box('#eaf6ff', 25, 20, 1, 2);                      // cursor
  box('#101d2e', 14, 36, 24, 7);                     // teclado
  for (let i = 15; i < 37; i += 3) box('#aebfcb', i, 37, 2, 2);
  box('#101d2e', 41, 37, 6, 5);                      // ratón
  box('#aebfcb', 42, 38, 4, 2);
  box('#F7C13B', 3, 35, 7, 3);                       // calcomanía AI WEEK
  box('#09182b', 4, 36, 5, 1);
  return c;
}

/** Estación 05: terminal central, el único mueble alto del comedor. */
function coreTerminal(on) {
  const { c, x } = makeCanvas(44, 80);
  const { box, panel, oval, poly } = brushes(x);
  const light = on ? '#7CFFD2' : '#5FD2FF';
  oval('rgba(14,28,40,.3)', 22, 77, 19, 5);
  box(INK, 18, 2, 8, 9);                             // antena
  oval(light, 22, 3, 5, 4);
  panel(4, 70, 36, 8, '#2b3a49', '#7a8e9d');         // zócalo
  panel(6, 10, 32, 62, on ? '#235c4c' : '#223a56', light);
  box(on ? '#0c2b22' : '#0a1b2e', 10, 14, 24, 40);   // pantalla
  if (on) {
    poly(light, [[14, 32], [19, 39], [30, 22], [33, 26], [19, 46], [11, 35]]);
  } else {
    box(light, 13, 17, 12, 3);
    for (const y of [24, 29, 34, 39]) box('#3f7ba6', 13, y, 18, 2);
    box('#F7C13B', 13, 44, 8, 2);
    box('#eaf6ff', 22, 44, 1, 2);
  }
  box(on ? 'rgba(124,255,210,.18)' : 'rgba(95,210,255,.12)', 10, 14, 24, 10);
  for (const y of [58, 63]) {                        // rejilla inferior
    box('#16263c', 10, y, 24, 3);
    for (let i = 11; i < 33; i += 4) box('#4e657a', i, y, 2, 3);
  }
  box(light, 8, 56, 28, 1);
  return c;
}

/** Tótem con el logotipo de la semana. Decora los rincones sin robar protagonismo. */
function aiTotem() {
  const { c, x } = makeCanvas(20, 56);
  const { box, oval, poly } = brushes(x);
  oval('rgba(14,28,40,.28)', 10, 53, 9, 3);
  box(INK, 3, 46, 14, 8);
  box('#2b3a49', 4, 47, 12, 6);
  box(INK, 6, 8, 8, 39);
  box('#16304a', 7, 9, 6, 37);
  box('rgba(95,210,255,.5)', 8, 10, 2, 35);
  poly('#5FD2FF', [[10, 0], [17, 7], [10, 14], [3, 7]]);
  poly('#CFE9FF', [[10, 3], [14, 7], [10, 11], [6, 7]]);
  box('#F7C13B', 9, 6, 2, 2);
  return c;
}

function staff(kind) {
  const { c, x } = makeCanvas(48, 96),
    { box, oval, poly } = brushes(x);
  const chef = kind === 'cook',
    uniform = chef ? '#e8e8db' : '#429ba0',
    shade = chef ? '#a6b5ba' : '#2e727e';
  oval('rgba(14,28,40,.25)', 24, 91, 17, 4);
  for (const a of [15, 26]) {
    box(INK, a, 62, 8, 24);
    box(chef ? '#475367' : '#496f85', a + 1, 64, 5, 21);
    box(INK, a - 2, 85, 11, 6);
    box(chef ? '#394455' : '#b2cfce', a - 1, 86, 8, 2);
  }
  poly(INK, [
    [11, 35],
    [19, 32],
    [30, 32],
    [38, 36],
    [41, 52],
    [35, 56],
    [33, 66],
    [13, 66],
    [10, 55],
    [6, 53]
  ]);
  poly(uniform, [
    [12, 37],
    [20, 33],
    [29, 33],
    [35, 37],
    [37, 49],
    [32, 50],
    [31, 62],
    [14, 62],
    [14, 50],
    [8, 50]
  ]);
  box(shade, 14, 48, 4, 14);
  box(shade, 29, 43, 4, 18);
  box('#bf805f', 9, 51, 6, 8);
  box('#e1aa80', 10, 51, 4, 7);
  box('#bf805f', 34, 50, 5, 9);
  box('#e0aa82', 34, 51, 3, 6);
  oval(INK, 24, 24, 12, 13);
  oval('#b97b55', 24, 25, 10, 12);
  oval('#dba079', 23, 25, 9, 10);
  box('#302f36', 18, 24, 3, 2);
  box('#302f36', 28, 24, 3, 2);
  box('#a8614c', 23, 31, 5, 1);
  if (chef) {
    for (const [a, b, r] of [
      [16, 12, 6],
      [23, 9, 8],
      [31, 12, 6]
    ]) {
      oval('#64788b', a, b, r + 1, r);
      oval('#f6f4e7', a, b - 1, r, r - 1);
    }
    box('#c7d5da', 14, 14, 21, 6);
    box('#f7f4e8', 15, 15, 18, 3);
    poly('#b64b43', [
      [18, 35],
      [28, 35],
      [24, 40],
      [28, 45],
      [23, 45]
    ]);
    box('#faf4df', 18, 46, 11, 15);
    for (const y of [42, 47, 52]) box(DARK, 29, y, 2, 2);
  } else {
    oval('#382d36', 32, 16, 6, 6);
    poly('#49333a', [
      [13, 22],
      [14, 16],
      [20, 12],
      [28, 13],
      [34, 17],
      [35, 22],
      [28, 19],
      [22, 18],
      [17, 22]
    ]);
    poly('#c9e3dd', [
      [17, 35],
      [22, 40],
      [27, 35],
      [24, 43],
      [21, 43]
    ]);
    box('#2d4259', 16, 40, 2, 7);
    box('#2d4259', 18, 46, 7, 2);
    box('#2d4259', 25, 40, 2, 7);
    oval('#b7c7cf', 27, 49, 2, 2);
    box('#f1efdf', 28, 41, 5, 6);
    box('#d76067', 29, 43, 3, 1);
  }
  return c;
}

/* Compañeros sentados en los puestos del mezzanine. Cada uno se rasteriza en dos piezas: el
   cuerpo, sobre la silla y pintado antes que el escritorio, y las manos, pintadas después del
   tablero para que asomen sobre el teclado. Ninguna aporta huella: el bloqueo ya lo pone la
   silla. De cada pieza salen varios cuadros: tecleo, parpadeo y saludo. */
const DESK_NPCS = {
  // face: +1 mira al este (asiento occidental del par), -1 mira al oeste (asiento oriental).
  npcLeo: {
    name: 'LEO', face: 1, outfit: 'polo', beard: '#46301f',
    skin: '#b9794a', lit: '#dda572', hair: '#3b2a1c', top: '#3f7f6d', shade: '#2c5f52', trim: '#8fd0bb'
  },
  npcNohemi: {
    name: 'NOHEMI', face: -1, outfit: 'blazer', long: true,
    skin: '#c98f63', lit: '#e8b488', hair: '#2b1d21', top: '#2f3f63', shade: '#223049', trim: '#eef2f8'
  },
  npcSebas: {
    name: 'SEBAS', face: -1, outfit: 'hoodie',
    skin: '#c08354', lit: '#e3a977', hair: '#241a18', top: '#c8762f', shade: '#9c5820', trim: '#f2b26a'
  },
  npcJose: {
    name: 'JOSE', face: 1, outfit: 'suit', glasses: true,
    skin: '#b57a4e', lit: '#dca87a', hair: '#1f1a1d', top: '#22304a', shade: '#172234', trim: '#f2f4f7'
  }
};
const EYE = '#2c2a31', GOLD = '#e3b02c', TIE = '#8d2f3a';

/** 'npcLeo' es el cuerpo y 'npcLeoHands' las manos. Devuelve null para el resto del mobiliario. */
export function npcKind(kind) {
  const hands = kind.endsWith('Hands');
  const base = hands ? kind.slice(0, -5) : kind;
  return DESK_NPCS[base] ? { base, hands, name: DESK_NPCS[base].name } : null;
}

/* Pinceles espejados: las figuras se describen mirando al este y face = -1 las voltea. */
function mirrored(ctx, face, center) {
  const { box, oval, poly } = brushes(ctx);
  const mx = (dx) => center + face * dx;
  return {
    rect: (c, dx, y, w, h) => box(c, Math.min(mx(dx), mx(dx + w)), y, w, h),
    dot: (c, dx, y, rx, ry) => oval(c, mx(dx), y, rx, ry),
    shape: (c, pts) => poly(c, pts.map(([dx, y]) => [mx(dx), y]))
  };
}

function npcBody(p, pose) {
  const { c, x } = makeCanvas(48, 64);
  const { rect, dot, shape } = mirrored(x, p.face, 24);
  const by = pose.keys === 1 ? 1 : 0;   // la cabeza acompaña el tecleo
  // Melena y capucha van detrás del torso.
  if (p.long) {
    dot(p.hair, -1, 20, 14, 17);
    shape(p.hair, [[-13, 14], [-8, 38], [8, 38], [12, 14]]);
  }
  if (p.outfit === 'hoodie') dot(p.shade, 0, 29, 13, 6);
  // Torso.
  shape(INK, [[-11, 27], [11, 27], [12, 52], [-12, 52]]);
  shape(p.top, [[-10, 28], [10, 28], [11, 51], [-11, 51]]);
  shape(p.shade, [[3, 28], [10, 28], [11, 51], [4, 51]]);
  if (p.outfit === 'polo') {
    shape(p.trim, [[-5, 28], [5, 28], [0, 36]]);
    for (const y of [37, 41]) rect(p.trim, -1, y, 2, 2);
    for (const dx of [-4, 3]) rect('#d8484f', dx, 28, 1, 14);   // cordón de la credencial
    rect(INK, -4, 42, 8, 7);
    rect('#f2f4f7', -3, 43, 6, 5);
    rect('#4a9ad6', -2, 44, 4, 1);
  } else if (p.outfit === 'hoodie') {
    rect(p.shade, -8, 44, 16, 6);   // bolsillo canguro
    rect(p.trim, -8, 44, 16, 1);
    for (const dx of [-3, 2]) {
      rect(p.trim, dx, 29, 1, 9);
      rect(INK, dx, 38, 1, 1);
    }
    shape(EYE, [[-11, 27], [11, 27], [11, 30], [-11, 30]]);   // auriculares al cuello
    for (const dx of [-11, 11]) {
      dot(EYE, dx, 31, 3, 4);
      dot('#4a4854', dx, 31, 1, 2);
    }
  } else {
    // Blazer y traje: camisa en pico, solapas y botón.
    shape(p.trim, [[-6, 28], [6, 28], [0, 44]]);
    shape(p.shade, [[-10, 28], [-3, 28], [-7, 44]]);
    shape(p.shade, [[10, 28], [3, 28], [7, 44]]);
    rect(p.top, -7, 44, 14, 1);
    if (p.outfit === 'suit') {
      shape(TIE, [[-2, 29], [2, 29], [3, 44], [0, 47], [-3, 44]]);
      rect('#b04452', -2, 29, 4, 2);
      rect(p.trim, 5, 36, 3, 2);   // pañuelo
    } else for (const [dx, y] of [[-3, 33], [0, 36], [3, 33]]) rect(GOLD, dx, y, 1, 1);   // collar
  }
  // Saludo: el brazo del lado del pasillo sube junto a la cabeza.
  if (pose.wave) {
    const [tx, ty] = pose.wave === 1 ? [-17, 7] : [-13, 5];
    shape(INK, [[-11, 30], [-6, 32], [tx + 3, ty + 4], [tx - 3, ty + 2]]);
    shape(p.top, [[-10, 31], [-7, 32], [tx + 2, ty + 4], [tx - 2, ty + 3]]);
    dot(INK, tx, ty, 4, 4);
    dot(p.skin, tx, ty, 3, 3);
    rect(p.lit, tx - 2, ty - 5, 5, 3);
    for (const k of [-1, 1]) rect(p.skin, tx + k, ty - 4, 1, 2);
  }
  // Cabeza y rasgos. Mira de tres cuartos hacia el escritorio.
  dot(INK, 1, 14 + by, 11, 12);
  dot(p.skin, 1, 15 + by, 9, 11);
  dot(p.lit, 3, 14 + by, 7, 9);
  dot(p.skin, -9, 15 + by, 2, 3);   // oreja del lado del pasillo
  if (p.long) rect(GOLD, -10, 17 + by, 1, 2);   // pendiente
  for (const dx of [0, 5]) {
    if (pose.blink) rect(EYE, dx, 15 + by, 3, 1);
    else {
      rect(EYE, dx, 13 + by, 3, 2);
      rect('#ffffff', dx, 13 + by, 1, 1);
    }
  }
  rect(p.beard ?? '#9c6248', 3, 20 + by, 4, 1);
  if (p.beard) {
    shape(p.beard, [[-4, 18 + by], [9, 18 + by], [9, 24 + by], [3, 27 + by], [-3, 25 + by]]);
    rect(p.beard, 1, 17 + by, 2, 1);
  }
  if (p.glasses) {
    for (const dx of [-1, 4]) {
      rect(EYE, dx, 12 + by, 5, 1);
      rect(EYE, dx, 16 + by, 5, 1);
      rect(EYE, dx, 12 + by, 1, 5);
      rect(EYE, dx + 4, 12 + by, 1, 5);
    }
  }
  // Pelo.
  dot(p.hair, 0, 7 + by, 11, 7);
  shape(p.hair, [[-10, 8 + by], [-9, 20 + by], [-6, 21 + by], [-5, 9 + by]]);   // nuca
  if (p.outfit === 'hoodie') for (const [dx, y] of [[-6, 1], [-1, 0], [4, 1], [8, 3]]) rect(p.hair, dx, y + by, 2, 4);
  if (p.outfit === 'suit') rect('#4a4048', -6, 4 + by, 10, 1);   // engominado
  if (p.long) shape(p.hair, [[-10, 9 + by], [-3, 7 + by], [9, 11 + by], [6, 6 + by], [-4, 4 + by]]);   // raya al lado
  return c;
}

/* Antebrazos y manos sobre el teclado. El lienzo arranca medio punto antes del borde del
   tablero para tapar la costura con el torso; con face = +1 ese borde queda a la izquierda. */
function npcHands(p, pose) {
  const { c, x } = makeCanvas(32, 52);
  const { rect, dot } = mirrored(x, p.face, 16);
  const lift = [0, 2, 1][pose.keys];
  const arms = pose.wave ? [[2, 0]] : [[2, lift], [11, 2 - lift]];   // [fila, cuánto sube la mano]
  for (const [row, up] of arms) {
    rect(INK, -16, row - 1, 19, 7);
    rect(p.top, -16, row, 17, 5);
    rect(p.shade, -16, row + 4, 17, 1);
    dot(INK, 1, row + 2 - up, 4, 4);
    dot(p.skin, 1, row + 2 - up, 3, 3);
    rect(p.lit, -2, row - up + 2, 5, 3);
    for (const k of [-1, 1]) rect(p.skin, k, row - up + 3, 1, 2);
  }
  return c;
}

const NPC_FRAMES = {};
/** Cuadros de un compañero, memorizados: body.type[3], body.blink, body.wave[2]; hands.type[3], hands.wave. */
export function npcFrames(base) {
  const p = DESK_NPCS[base];
  return (NPC_FRAMES[base] ??= {
    body: {
      type: [0, 1, 2].map((keys) => npcBody(p, { keys })),
      blink: npcBody(p, { keys: 0, blink: true }),
      wave: [1, 2].map((wave) => npcBody(p, { keys: 0, wave }))
    },
    hands: { type: [0, 1, 2].map((keys) => npcHands(p, { keys })), wave: npcHands(p, { keys: 0, wave: 1 }) }
  });
}

export function ameSprite(kind) {
  if (kind === 'cook' || kind === 'nurse') return staff(kind);
  if (WALKERS[kind]) return walker(kind);
  if (DINERS[kind]) return dinerFrames(kind).idle;
  if (kind === 'aiScreen' || kind === 'aiScreenOn') return aiScreen(kind.endsWith('On'));
  if (kind === 'r1Core' || kind === 'r1CoreOn') return coreTerminal(kind.endsWith('On'));
  if (kind === 'r1Lab') return labStation();
  if (kind === 'aiTotem') return aiTotem();
  const npc = npcKind(kind);
  if (npc) return npcFrames(npc.base)[npc.hands ? 'hands' : 'body'].type[0];
  const { c, x } = makeCanvas(64, 48);
  const { box, oval, panel, poly, counter, bottle } = brushes(x);
  switch (kind) {
    case 'pairedDesks': {
      for (const [left, monitorX, keysX] of [[1, 22, 9], [32, 35, 51]]) {
        panel(left, 6, 31, 40, '#e4e9e7', '#ffffff');
        panel(monitorX, 12, 7, 21, '#426879', '#a1d7de');
        box('#788c99', keysX, 17, 5, 14);
        box('#afc3c8', keysX + 1, 18, 2, 11);
        box('#638698', keysX, 34, 4, 3);
      }
      // Mampara norte–sur entre los puestos que miran al este y al oeste.
      box('rgba(115,191,205,.65)', 29, 2, 6, 39);
      box('#d7f5f1', 29, 2, 1, 38);
      box('#6b929c', 34, 2, 1, 39);
      for (const y of [3, 39]) box('#627786', 29, y, 6, 2);
      break;
    }
    case 'wallDesk':
      panel(2, 13, 60, 32, '#e5ebe8', '#ffffff');
      panel(15, 2, 30, 20, '#294b60', '#90a5ac');
      box('#88c9d2', 18, 6, 23, 10);
      box('#caede9', 18, 6, 17, 2);
      box('#536b78', 27, 21, 5, 4);
      box('#7e929c', 21, 24, 17, 2);
      box('#84939c', 17, 29, 24, 6);
      box('#cbd8d8', 18, 30, 20, 2);
      oval('#738793', 46, 31, 3, 2);
      break;
    case 'dashboardBars':
    case 'dashboardTrend':
      panel(1, 2, 62, 43, '#1a344b', '#7996a5');
      box('#203f55', 5, 8, 54, 30);
      box('#a6e0db', 8, 10, 18, 2);
      for (const y of [18, 25, 32]) box('#315668', 8, y, 47, 1);
      if (kind === 'dashboardBars') {
        for (const [i, h] of [6, 12, 9, 17, 14, 19].entries())
          box(i === 5 ? '#e7ba66' : '#68c5bc', 9 + i * 8, 34 - h, 5, h);
      } else {
        const series = [30, 27, 28, 23, 25, 21, 23, 18, 20, 15];
        series.forEach((y, i) => {
          const prev = series[i - 1] ?? y;
          box('#74d3bf', 8 + i * 5, Math.min(y, prev), 1, Math.abs(prev - y) + 1);
          box('#8be3cf', 8 + i * 5, y, 5, 2);
        });
      }
      box('#8ef4bb', 55, 40, 3, 1);
      break;
    case 'joinedTable':
      box(INK, 0, 3, 64, 45);
      box('#377b7c', 2, 4, 60, 42);
      box('#92bcab', 3, 4, 58, 38);
      box('#c0d7c1', 4, 5, 56, 2);
      oval('#648f80', 32, 23, 5, 3);
      box('#d4d1b8', 30, 19, 5, 5);
      break;
    case 'saladWest':
    case 'hotBarWest':
    case 'trayWest': {
      // La cara de atención mira al oeste. La cubierta continúa hasta el siguiente módulo.
      box(INK, 0, 0, 64, 48);
      box('#65818b', 2, 0, 12, 48);
      box('#c6d4d3', 12, 0, 3, 48);
      box(kind === 'saladWest' ? '#7f9784' : '#9daeb1', 15, 0, 47, 48);
      box('#47586b', 58, 0, 3, 48);
      if (kind === 'trayWest') {
        for (let i = 0; i < 4; i++) panel(22, 3 + i * 2, 30, 8, '#829fa9');
        for (const y of [22, 29]) for (const a of [23, 36]) oval('#eae5d5', a, y, 5, 3);
        panel(21, 37, 32, 8);
        for (const a of [25, 32, 40, 47]) box(DARK, a, 36, 2, 6);
      } else {
        const food =
          kind === 'saladWest'
            ? ['#86ac55', '#c56649', '#a7b766', '#59935c']
            : ['#c79851', '#ae6549', '#e2bd76', '#8da15f'];
        food.forEach((color, i) => {
          const y = 2 + i * 11;
          panel(21, y, 33, 10, DARK);
          if (kind === 'saladWest') {
            for (const [a, b] of [
              [28, 5],
              [34, 4],
              [40, 6],
              [45, 4]
            ])
              oval(color, a, y + b, 5, 2);
            box('#d6c962', 28, y + 4, 3, 1);
            box('#ae513f', 38, y + 5, 3, 1);
          } else {
            box('#a58e68', 24, y + 3, 26, 4);
            for (const a of [26, 34, 42]) {
              box(color, a, y + 3, 6, 3);
              box('#e3bc81', a + 1, y + 3, 3, 1);
            }
            box(LIGHT, 48, y + 6, 6, 1);
          }
        });
      }
      break;
    }
    case 'lockerBank': // Una tira sin huecos de armarios individuales: se dibuja a su proporción final.
    {
      const bank = makeCanvas(240, 30);
      const { box: tile } = brushes(bank.x);
      tile(INK, 0, 0, 240, 30);
      for (let a = 0; a < 240; a += 16) {
        tile('#566f89', a + 1, 1, 15, 28);
        tile('#869bb0', a + 2, 2, 12, 23);
        tile('#354d65', a + 4, 5, 8, 1);
        tile('#354d65', a + 4, 7, 8, 1);
        tile('#d1d8d9', a + 11, 14, 2, 4);
      }
      return bank.c;
    }
    case 'timeClock':
      panel(7, 1, 50, 46, '#344c62');
      panel(13, 5, 36, 17, '#7ed4c6');
      box('#266477', 19, 10, 19, 3);
      for (const y of [27, 32, 37]) for (const a of [17, 24, 31]) box('#c8cfd0', a, y, 4, 3);
      box('#e7b462', 42, 28, 6, 10);
      break;
    case 'deskEast':
      panel(6, 1, 52, 46, WOOD, '#d9b382');
      box('#855e48', 48, 2, 8, 44);
      panel(16, 8, 13, 22, '#32475b');
      box('#7dc0ce', 23, 10, 4, 16);
      panel(32, 12, 9, 18, '#697f8b');
      box('#ebe6cd', 20, 35, 18, 6);
      break;
    case 'conveyor':
      box(INK, 1, 0, 62, 48);
      box('#697e88', 4, 0, 56, 48);
      for (let y = 1; y < 48; y += 5) {
        box('#b4c2c2', 8, y, 47, 2);
        box('#435b66', 8, y + 2, 47, 2);
      }
      box('#c59a50', 4, 0, 3, 48);
      box('#d4aa5d', 56, 0, 3, 48);
      // Las guías de alimentación señalan el sentido sur–norte.
      poly('#eac065', [
        [22, 26],
        [32, 19],
        [42, 26],
        [39, 27],
        [32, 23],
        [25, 27]
      ]);
      break;
    case 'chair0':
    case 'chair2':
    case 'chair4':
    case 'chair6': {
      const side = kind === 'chair2' || kind === 'chair6';
      for (const a of [12, 46]) {
        box(INK, a, 30, 4, 15);
        box(STEEL, a, 32, 2, 10);
      }
      panel(9, 21, 46, 14, '#2b6571', '#66a6ad');
      const back = kind === 'chair2' ? 7 : kind === 'chair6' ? 46 : 12;
      const y = kind === 'chair4' ? 23 : 4;
      panel(back, y, side ? 11 : 40, side ? 29 : 17, '#315c72', '#79a2b6');
      break;
    }
    case 'meetingTable': {
      for (const a of [9, 49]) {
        box(INK, a, 29, 5, 16);
        box(STEEL, a, 31, 2, 11);
      }
      poly(INK, [
        [6, 5],
        [57, 5],
        [63, 11],
        [62, 34],
        [57, 39],
        [6, 39],
        [1, 34],
        [1, 11]
      ]);
      poly('#986742', [
        [7, 7],
        [56, 7],
        [60, 11],
        [60, 32],
        [55, 36],
        [7, 36],
        [3, 32],
        [3, 12]
      ]);
      poly('#d8ad7b', [
        [7, 7],
        [55, 7],
        [60, 11],
        [59, 28],
        [55, 32],
        [7, 32],
        [4, 28],
        [4, 12]
      ]);
      box('#e9cba0', 9, 9, 46, 1);

      panel(26, 17, 12, 7, '#486475');
      box('#91bec4', 29, 19, 6, 2);
      box('#efe8d2', 42, 22, 8, 5);
      break;
    }
    case 'screenWest':
    case 'screenEast':
      if (kind === 'screenEast') {
        x.translate(c.width, 0);
        x.scale(-1, 1);
      }
      panel(8, 2, 48, 41, '#202d44', '#93a8bc');
      panel(13, 5, 38, 32, '#294b65', '#568aa1');
      poly('#4b7490', [
        [15, 8],
        [43, 8],
        [19, 33],
        [15, 33]
      ]);
      box('#88cdd2', 19, 11, 24, 2);
      for (const [a, h] of [
        [20, 4],
        [27, 7],
        [34, 11]
      ])
        box('#64aeaf', a, 30 - h, 4, h);
      box('#65d4ca', 41, 39, 5, 1);
      break;
    case 'water':
    case 'juice': {
      if (kind === 'juice') {
        counter('#538a85');
      }
      for (const cx of kind === 'juice' ? [18, 45] : [32]) {
        if (kind === 'water') panel(15, 21, 34, 25, '#c7d3d5');
        const fluid = kind === 'juice' ? (cx === 18 ? '#dc8148' : '#c99c4a') : '#77b8d1';
        panel(cx - 10, 6, 21, 19, fluid, '#dee8e9');
        box(fluid, cx - 8, 3, 17, 5);
        box('#dbe8e3', cx - 6, 8, 2, 11);
        box(DARK, cx - 4, 24, 8, 6);
        box('#dde3d8', cx + 1, 27, 4, 2);
      }
      break;
    }
    case 'coffee':
      counter('#876b55');
      panel(9, 4, 28, 21, '#394950');
      box('#b3c1bf', 13, 9, 19, 4);
      oval('#835941', 23, 20, 6, 4);
      box('#cba379', 18, 17, 10, 5);
      box('#e4ded0', 44, 12, 7, 7);
      break;
    case 'recycling':
      for (const [i, color] of ['#4f9b73', '#508cbd', '#c39d53'].entries()) {
        const a = 2 + i * 21;
        panel(a, 12, 18, 31, color);
        panel(a - 1, 7, 20, 8, color);
        box(INK, a + 4, 9, 10, 2);
        box('#edf2df', a + 7, 20, 4, 2);
        box('#edf2df', a + 4, 23, 2, 4);
        box('#edf2df', a + 8, 28, 5, 2);
      }
      break;
    case 'register':
    case 'reception': {
      counter(kind === 'register' ? '#a55742' : WOOD);
      panel(9, 4, 23, 13, INK);
      box('#6bb5c5', 12, 7, 16, 6);
      box(DARK, 18, 17, 4, 3);
      panel(35, 14, 17, 6, '#617888');
      box('#e5dfc9', 52, 11, 6, 8);
      break;
    }
    case 'aisleEnd':
      panel(5, 1, 54, 46, '#576378');
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++)
          bottle(9 + col * 15, 4 + row * 20, ['#daa849', '#bc6565', '#75a58a'][col]);
        box('#e9a54a', 6, 18 + row * 20, 51, 3);
      }
      break;
    case 'atm':
      panel(7, 2, 50, 44, '#99a8b3');
      box('#f6eee0', 10, 5, 44, 10);
      poly('#c43c46', [
        [12, 10],
        [16, 6],
        [20, 10],
        [16, 14]
      ]);
      drawText(x, 'HSBC', 24, 7, 1, INK);
      panel(15, 18, 33, 12, '#23475b');
      box('#7dd2ce', 18, 21, 16, 2);
      panel(19, 32, 25, 6, '#777b83');
      box(INK, 23, 41, 18, 2);
      break;
    case 'closedDoor':
      panel(6, 1, 52, 46, '#738498');
      panel(16, 5, 30, 33, '#596e82');
      box('#cfb77a', 41, 25, 7, 2);
      break;
    case 'printer':
      panel(9, 18, 46, 23, '#adb9c0');
      panel(8, 14, 48, 10, '#646f80');
      box('#edf0dd', 16, 4, 28, 12);
      box('#536775', 17, 7, 17, 1);
      box(INK, 17, 29, 29, 6);
      box('#edeedc', 21, 32, 24, 7);
      box('#66c8af', 46, 19, 4, 2);
      break;
    case 'cabinet':
    case 'medicalCabinet':
    case 'parts':
    case 'supplies': {
      panel(5, 2, 54, 44, kind === 'medicalCabinet' ? '#d3ddd9' : '#687f94');
      if (kind === 'medicalCabinet') {
        panel(10, 8, 44, 19, '#9abdc1');
        box('#bc5960', 29, 11, 5, 13);
        box('#bc5960', 24, 15, 15, 5);
      } else if (kind === 'supplies') {
        for (let i = 0; i < 4; i++) bottle(8 + 12 * i, 6, i % 2 ? '#84b7a4' : '#cfaa75');
        box(LIGHT, 6, 20, 51, 3);
      } else for (const a of [8, 33]) panel(a, 6, 22, 20, '#4d677d');
      for (const a of [9, 33]) {
        panel(a, 29, 21, 12, '#78919e');
        box(INK, a + 6, 32, 9, 2);
      }
      break;
    }
    case 'curtain':
      box(DARK, 2, 3, 59, 2);
      for (let a = 4; a < 59; a += 7) {
        box('#92b1ae', a, 6, 7, 30);
        box('#cadeca', a, 7, 3, 26);
      }
      box(INK, 3, 6, 2, 39);
      box(INK, 59, 6, 2, 39);
      break;
    case 'medCart':
      panel(6, 17, 52, 22, '#abc6c6');
      box('#f4eee3', 9, 10, 42, 8);
      bottle(14, 4, '#bb7263');
      for (const a of [12, 49]) oval(INK, a, 41, 4, 4);
      box('#b45554', 28, 22, 5, 11);
      box('#b45554', 25, 25, 11, 4);
      break;
    case 'bench':
      panel(3, 5, 58, 15, '#618694');
      panel(3, 24, 58, 10, '#89a9ac');
      for (const a of [8, 53]) box(DARK, a, 33, 3, 11);
      break;
    case 'toilet':
    case 'wcAccess': {
      panel(15, 2, 34, 13, '#cfdbdd');
      box('#8195a5', 36, 5, 6, 2);
      oval(DARK, 32, 28, 17, 17);
      oval('#e5eae3', 32, 26, 16, 15);
      oval('#8ea8b3', 32, 25, 10, 9);
      oval('#c3d7d7', 32, 26, 7, 5);
      if (kind === 'wcAccess') {
        box(DARK, 4, 9, 4, 27);
        box(LIGHT, 5, 9, 2, 25);
        box(DARK, 4, 35, 12, 3);
      }
      break;
    }
    case 'urinal':
      panel(26, 2, 11, 6, '#bac7ca');
      box(STEEL, 30, 7, 4, 5);
      panel(15, 11, 34, 23, '#dbe5df');
      panel(21, 13, 22, 18, '#b3c7c9', '#eff0e5');
      oval(DARK, 32, 31, 21, 10);
      oval('#e5e9df', 32, 29, 19, 9);
      oval('#a7bdc0', 32, 28, 13, 4);
      box(DARK, 29, 28, 6, 2);
      break;
    case 'stairwell': {
      panel(1, 1, 62, 46, '#455668');
      panel(4, 3, 56, 8, '#b0bec3');
      for (let i = 0; i < 9; i++)
        for (const a of [5, 35]) {
          const y = 12 + i * 3;
          box(i % 2 ? '#8397aa' : '#97aabd', a, y, 23, 3);
          box('#c5d2d7', a, y, 23, 1);
        }
      for (const a of [3, 30, 59]) {
        box(INK, a, 8, 3, 36);
        box('#dea44b', a, 6, 2, 33);
      }
      box('#ecc367', 5, 38, 22, 2);
      box('#ecc367', 35, 11, 22, 2);
      break;
    }
    case 'cleaning':
      for (const [a, color] of [
        [17, '#ac8155'],
        [36, '#8a9ba7']
      ]) {
        poly(DARK, [
          [a + 4, 2],
          [a + 7, 2],
          [a - 1, 33],
          [a - 4, 33]
        ]);
        box(color, a + 3, 3, 2, 12);
      }
      oval(INK, 19, 34, 12, 7);
      panel(7, 28, 25, 12, '#d6a74b');
      panel(37, 32, 18, 6, '#9db2af');
      bottle(45, 18, '#67ad97');
      break;
    case 'pegboard':
    case 'workbench': {
      if (kind === 'workbench') counter('#6f807c');
      else panel(1, 2, 62, 43, '#aa8b64');
      for (const [i, a] of [8, 19, 31, 43, 53].entries()) {
        const y = kind === 'pegboard' ? 9 : 4;
        box(DARK, a, y, 3, 13);
        box(i % 2 ? '#cf984d' : '#8baeb6', a - 2, y + 11, 6, 5);
        box(LIGHT, a - 2, y, 7, 3);
      }
      break;
    }
    case 'radio':
      panel(13, 14, 38, 30, '#455563');
      box(INK, 41, 2, 3, 14);
      box('#85b9a4', 18, 20, 24, 7);
      for (const y of [31, 35]) box(INK, 20, y, 20, 2);
      break;
    default:
      throw new Error('Mobiliario sin gráfico: ' + kind);
  }
  return c;
}
