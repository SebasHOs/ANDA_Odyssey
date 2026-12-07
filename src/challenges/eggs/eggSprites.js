/* EASTER EGGS · los objetos, dibujados por código como el resto del mobiliario.

   Cada sprite se rasteriza a su tamaño real en píxeles del plano (1:1), así que en el
   escenario no se reescala y los píxeles quedan limpios; en la colección se amplía con
   image-rendering: pixelated y se ve como un objeto de inventario.

   Están dibujados para que se vean de un vistazo mientras caminas: tamaño parecido al de
   una silla, contorno oscuro continuo, una zona clara y otra en sombra para que recorten
   contra el suelo, y un detalle que identifica el objeto. Nada de emojis ni de iconos
   genéricos. La capa de dibujo les añade un destello breve cada pocos segundos. */

import { makeCanvas } from '../../graphics/canvas.js';

const INK = '#16233a';
const DROP = 'rgba(12,22,38,.34)';

function sprite(w, h, draw) {
  const { c, x } = makeCanvas(w, h);
  const box = (color, a, b, bw, bh) => { x.fillStyle = color; x.fillRect(a, b, bw, bh); };
  draw(box, x);
  return c;
}

const DRAW = {
  /* ---------------------------------- mezzanine y comedor (sólo la colección) */
  'anda-team': () => sprite(15, 15, (box) => {
    box(DROP, 2, 14, 11, 1);
    for (const [a, b, hair, skin, shirt] of [
      [1, 1, '#2b1d21', '#c98f63', '#2f3f63'],   // NOHEMI
      [8, 1, '#3b2a1c', '#b9794a', '#3f7f6d'],   // LEO
      [1, 8, '#241a18', '#c08354', '#c8762f'],   // SEBAS
      [8, 8, '#1f1a1d', '#b57a4e', '#22304a']    // JOSE
    ]) {
      box(INK, a, b, 6, 6);
      box(shirt, a + 1, b + 4, 4, 1);
      box(skin, a + 1, b + 2, 4, 2);
      box(hair, a + 1, b + 1, 4, 1);
      box('#1a1a22', a + 1, b + 2, 1, 1);
      box('#1a1a22', a + 4, b + 2, 1, 1);
    }
  }),

  /* --------------------------------------------- comedor (sólo la colección) */
  curiosidad: () => sprite(14, 17, (box) => {
    box(DROP, 3, 16, 8, 1);
    for (const a of [4, 8]) { box(INK, a, 12, 3, 5); box('#2a2f39', a, 13, 2, 3); }
    box(INK, 3, 6, 8, 8);                        // torso
    box('#4a4654', 4, 7, 6, 6);
    box('#39353f', 8, 7, 2, 6);
    box('#7fd3c9', 4, 9, 6, 1);                  // cordón del gafete
    box('#e3d9b8', 5, 10, 3, 2);
    box(INK, 3, 2, 8, 5);                        // cabeza
    box('#b57a4e', 4, 3, 6, 3);
    box('#d2976a', 4, 3, 3, 2);
    for (const a of [5, 8]) box('#1a1a22', a, 4, 1, 1);
    box(INK, 2, 0, 10, 3);                       // gorra
    box('#4a4654', 3, 1, 8, 1);
    box(INK, 1, 2, 12, 1);
  }),
  cafe: () => sprite(11, 14, (box) => {
    box(DROP, 2, 13, 7, 1);
    box('#f3d9a8', 3, 0, 1, 1);                  // vapor
    box('#f3d9a8', 6, 0, 1, 2);
    box(INK, 0, 1, 11, 3);                       // tapa
    box('#b9532f', 1, 2, 9, 1);
    box(INK, 1, 4, 9, 10);                       // vaso
    box('#e8e4d8', 2, 5, 7, 8);
    box('#c6bfae', 7, 5, 2, 8);
    box('#ffffff', 3, 6, 1, 4);
    box('#a9743f', 2, 8, 7, 3);                  // funda de cartón
    box('#8a5f2c', 2, 10, 7, 1);
  }),
  comida: () => sprite(17, 11, (box) => {
    box(DROP, 2, 10, 13, 1);
    box(INK, 0, 3, 17, 8);                       // charola
    box('#6d8696', 1, 4, 15, 6);
    box('#aebfcb', 1, 4, 15, 1);
    box('#4e6473', 1, 9, 15, 1);
    box(INK, 1, 0, 9, 7);                        // plato
    box('#e9eef2', 2, 1, 7, 5);
    box('#c8762f', 3, 2, 5, 2);
    box('#7fae5a', 4, 4, 3, 1);
    box(INK, 11, 0, 5, 7);                       // vaso
    box('#5fd2ff', 12, 1, 3, 5);
    box('#bfe6ff', 12, 1, 1, 3);
    box('#aebfcb', 10, 8, 6, 1);                 // cubiertos
  }),

  /* ------------------------------------------------------------ día 1 y 5 */
  cubrebocas: () => sprite(15, 9, (box) => {
    box(DROP, 3, 8, 9, 1);
    box('#9ab3c2', 0, 2, 2, 1);                  // ligas
    box('#9ab3c2', 0, 5, 2, 1);
    box('#9ab3c2', 13, 2, 2, 1);
    box('#9ab3c2', 13, 5, 2, 1);
    box(INK, 2, 0, 11, 8);
    box('#eaf2f6', 3, 1, 9, 6);
    box('#ffffff', 3, 1, 9, 1);
    box('#c3d4dd', 3, 4, 9, 1);                  // pliegues
    box('#c3d4dd', 3, 6, 9, 1);
    box('#8fa3b2', 4, 1, 7, 1);                  // clip nasal
  }),
  billete: () => sprite(15, 9, (box) => {
    box(DROP, 2, 8, 11, 1);
    box(INK, 0, 1, 15, 7);
    box('#3f8f63', 1, 2, 13, 5);
    box('#78c79a', 1, 2, 13, 1);
    box('#2b6446', 1, 6, 13, 1);
    box('#e9f3ea', 6, 3, 4, 3);                  // retrato central
    box('#2b6446', 7, 4, 2, 2);
    box('#cfe9d8', 2, 3, 2, 1);                  // cifras de las esquinas
    box('#cfe9d8', 2, 5, 2, 1);
    box('#cfe9d8', 11, 3, 2, 1);
    box('#cfe9d8', 11, 5, 2, 1);
  }),
  libreta: () => sprite(15, 12, (box) => {
    box(DROP, 2, 11, 11, 1);
    box(INK, 0, 0, 15, 11);
    box('#c0563f', 1, 1, 13, 9);                 // tapa
    box('#d1705a', 1, 1, 13, 1);
    box('#e5e9e2', 5, 1, 9, 9);                  // hojas
    box('#ffffff', 5, 1, 9, 1);
    for (const y of [3, 5, 7]) box('#8fa3b2', 7, y, 5, 1);
    box('#6d2f22', 3, 0, 2, 11);                 // lomo
    for (const y of [2, 5, 8]) box('#d9c389', 3, y, 2, 1);
    box('#f3d9a8', 12, 1, 1, 9);                 // elástico
  }),
  frituras: () => sprite(14, 17, (box) => {
    box(DROP, 2, 16, 10, 1);
    box(INK, 0, 0, 14, 17);
    box('#e0a32c', 1, 1, 12, 15);
    box('#f6cf6a', 1, 2, 12, 4);                 // brillo del plástico
    box('#c38a1d', 1, 1, 12, 1);                 // cierre dentado
    box('#c38a1d', 1, 15, 12, 1);
    for (let a = 2; a < 13; a += 3) { box('#a97513', a, 1, 1, 1); box('#a97513', a, 15, 1, 1); }
    box('#b9532f', 2, 6, 10, 5);                 // etiqueta
    box('#f7e8c4', 3, 8, 8, 1);
    box('#f3d9a8', 4, 12, 2, 2);                 // frituras asomando
    box('#f3d9a8', 8, 12, 2, 2);
  }),
  llaves: () => sprite(15, 11, (box) => {
    box(DROP, 2, 10, 11, 1);
    box(INK, 0, 1, 7, 8);                        // argolla
    box('#8ea4b4', 1, 2, 5, 6);
    box('#cfdde6', 1, 2, 2, 2);
    box('#0d1526', 2, 4, 3, 2);
    box(INK, 5, 1, 10, 4);                       // llave dorada
    box('#d7c06a', 6, 2, 8, 2);
    box('#f0e3a8', 6, 2, 5, 1);
    box('#a98f3c', 12, 4, 1, 1);
    box('#a98f3c', 14, 4, 1, 1);
    box(INK, 5, 6, 9, 4);                        // llave de acero
    box('#aebfcb', 6, 7, 7, 2);
    box('#e4ecf1', 6, 7, 4, 1);
    box('#7d8e9b', 11, 9, 1, 1);
    box('#7d8e9b', 13, 9, 1, 1);
  }),

  /* ------------------------------------------------------------------ día 2 */
  pcb: () => sprite(17, 13, (box) => {
    box(DROP, 2, 12, 13, 1);
    box(INK, 0, 1, 17, 11);
    box('#2f7a4f', 1, 2, 15, 9);
    box('#4fa872', 1, 2, 15, 1);
    box('#235c3c', 1, 10, 15, 1);
    box('#0f1b2c', 3, 4, 5, 4);                  // chip grande
    box('#3a4b5e', 4, 5, 2, 1);
    for (const a of [3, 5, 7]) { box('#d7c06a', a, 3, 1, 1); box('#d7c06a', a, 8, 1, 1); }
    box('#0f1b2c', 11, 4, 3, 3);                 // chip pequeño
    box('#3a4b5e', 12, 5, 1, 1);
    box('#d7c06a', 2, 9, 12, 1);                 // pistas
    box('#8d8f55', 9, 4, 1, 5);
    box('#aebfcb', 14, 5, 2, 4);                 // conector
    box('#153a28', 2, 3, 1, 1);
    box('#153a28', 14, 10, 1, 1);
  }),
  mrt: () => sprite(18, 14, (box) => {
    box(DROP, 2, 13, 14, 1);
    box(INK, 5, 0, 8, 3);                        // asa
    box('#55708a', 6, 1, 6, 1);
    box(INK, 0, 2, 18, 12);
    box('#55708a', 1, 3, 16, 10);
    box('#8fa9bd', 1, 3, 16, 1);
    box('#3b5166', 1, 12, 16, 1);
    box('#0b1b2c', 3, 5, 9, 6);                  // pantalla
    box('#5fd2ff', 4, 6, 7, 1);
    box('#3f7ba6', 4, 8, 5, 1);
    box('#3f7ba6', 4, 10, 6, 1);
    box('#d7c06a', 14, 5, 2, 2);                 // pilotos
    box('#7CFFD2', 14, 8, 2, 2);
    box('#2b3a49', 3, 12, 11, 1);
  }),
  rollo: () => sprite(17, 17, (box, x) => {
    box(DROP, 3, 16, 11, 1);
    const disc = (color, r) => {
      x.fillStyle = color;
      x.beginPath();
      x.arc(8.5, 8, r, 0, Math.PI * 2);
      x.fill();
    };
    disc(INK, 8);
    disc('#5b6d7d', 7.1);                        // brida
    disc('#8fa3b2', 5.4);
    disc('#2b3a49', 4.3);                        // cinta enrollada
    disc('#3d4f60', 3.2);
    disc(INK, 2);
    disc('#e5e9e2', 1.4);                        // cubo
    for (const [a, b] of [[8, 2], [3, 9], [13, 9]]) box('#45596b', a, b, 2, 2);
    box('#d7c06a', 13, 6, 4, 3);                 // tramo de cinta suelto
    box('#a98f3c', 13, 8, 4, 1);
    box(INK, 16, 6, 1, 3);
  }),
  tuerca: () => sprite(9, 9, (box) => {
    box(DROP, 2, 8, 5, 1);
    box(INK, 2, 0, 5, 9);
    box(INK, 1, 1, 7, 7);
    box(INK, 0, 2, 9, 5);
    box('#9fb3c2', 2, 1, 5, 7);
    box('#9fb3c2', 1, 2, 7, 5);
    box('#cfdde6', 2, 1, 5, 1);
    box('#cfdde6', 1, 2, 1, 3);
    box('#6a7f8e', 2, 7, 5, 1);
    box(INK, 3, 3, 3, 3);                        // rosca
    box('#45596b', 4, 4, 1, 1);
  }),
  esd: () => sprite(16, 13, (box) => {
    box(DROP, 3, 12, 10, 1);
    box(INK, 0, 0, 16, 12);
    box('#8c7fa8', 1, 1, 14, 10);
    box('#b3a7cb', 1, 2, 14, 3);                 // brillo del plástico
    box('#f3f0fa', 2, 2, 3, 1);
    box('#5b5470', 1, 1, 14, 1);                 // cierre
    box('#1d2b40', 5, 4, 7, 6);                  // etiqueta
    box('#ffd34d', 8, 5, 1, 4);                  // símbolo ESD
    box('#ffd34d', 6, 6, 5, 1);
    box('#ffd34d', 7, 8, 3, 1);
    box('#6f6490', 2, 9, 2, 1);
  }),
  'huevo-oro': () => egg('#f0c13b', '#ffe9a8', '#8a5a05'),
  'huevo-azul': () => egg('#4f9cc6', '#bfe6ff', '#1d4a6b'),

  /* ------------------------------------------------------------------ día 3 */
  escoba: () => sprite(11, 33, (box) => {
    box(DROP, 1, 32, 9, 1);
    box(INK, 4, 0, 3, 23);                       // palo
    box('#a9743f', 5, 1, 1, 21);
    box('#8a5f2c', 6, 1, 1, 21);
    box('#6d8696', 4, 2, 3, 2);                  // empuñadura
    box(INK, 1, 22, 9, 4);                       // abrazadera
    box('#6d8696', 2, 23, 7, 2);
    box('#aebfcb', 2, 23, 7, 1);
    box(INK, 0, 25, 11, 8);                      // cerdas
    box('#d2a24f', 1, 26, 9, 6);
    box('#e0b96f', 1, 26, 9, 1);
    for (const a of [3, 5, 7]) box('#a9743f', a, 26, 1, 6);
    box('#8a5f2c', 1, 31, 9, 1);
  }),

  /* ------------------------------------------------------------------ día 4 */
  control: () => sprite(9, 17, (box) => {
    box(DROP, 2, 16, 5, 1);
    box('#5fd2ff', 3, 0, 3, 1);                  // emisor
    box(INK, 0, 1, 9, 16);
    box('#30394a', 1, 2, 7, 14);
    box('#47536a', 1, 2, 7, 2);
    box('#c0563f', 3, 3, 3, 2);                  // encendido
    box('#8fa3b2', 3, 7, 3, 1);                  // cruceta
    box('#8fa3b2', 4, 6, 1, 3);
    for (const y of [10, 12, 14]) {
      box('#8fa3b2', 2, y, 2, 1);
      box('#8fa3b2', 5, y, 2, 1);
    }
  }),
  linterna: () => sprite(10, 15, (box) => {
    box(DROP, 2, 14, 6, 1);
    box(INK, 0, 0, 10, 15);
    box('#d7c06a', 1, 1, 8, 4);                  // cabezal
    box('#fff3c4', 2, 2, 6, 2);
    box('#ffffff', 2, 2, 2, 1);
    box('#a98f3c', 1, 4, 8, 1);
    box('#2b3a49', 2, 5, 6, 9);                  // mango
    box('#55708a', 2, 5, 1, 9);
    box('#1b2634', 2, 8, 6, 1);
    box('#1b2634', 2, 11, 6, 1);
    box('#c0563f', 5, 6, 2, 2);                  // interruptor
  }),

  /* ------------------------------------- día 2 · Piso Pilot (se dibujan al triple) */
  patito: () => sprite(14, 12, (box) => {
    box(DROP, 2, 11, 11, 1);
    box(INK, 1, 5, 11, 6);                       // cuerpo
    box(INK, 0, 3, 3, 4);                        // cola
    box(INK, 6, 0, 6, 6);                        // cabeza
    box('#f6c531', 1, 4, 2, 2);
    box('#f6c531', 2, 6, 9, 4);
    box('#c9931c', 2, 9, 9, 1);                  // sombra del vientre
    box('#ffe27a', 3, 6, 5, 1);
    box('#c9931c', 4, 7, 4, 1);                  // ala
    box('#f6c531', 7, 1, 4, 5);
    box('#ffe27a', 7, 1, 3, 1);
    box('#1b1a24', 9, 2, 1, 1);                  // ojo
    box(INK, 11, 3, 3, 3);                       // pico
    box('#f07a22', 11, 3, 2, 2);
    box('#c25510', 11, 5, 2, 1);
  }),
  robot: () => sprite(12, 16, (box) => {
    box(DROP, 1, 15, 10, 1);
    box(INK, 5, 0, 2, 3);                        // antena
    box('#ff5c5c', 5, 0, 2, 1);
    box(INK, 1, 3, 10, 6);                       // cabeza
    box('#f08a2e', 2, 4, 8, 4);
    box('#ffb36b', 2, 4, 8, 1);
    box('#3a4456', 3, 5, 6, 2);                  // visor
    box('#7fe7ff', 4, 5, 1, 1);
    box('#7fe7ff', 7, 5, 1, 1);
    box(INK, 1, 9, 10, 5);                       // cuerpo
    box('#d8701e', 2, 10, 8, 3);
    box('#3a4456', 4, 10, 4, 2);                 // panel
    box('#5cf2a0', 5, 11, 1, 1);
    box(INK, 1, 14, 10, 1);                      // orugas
    box('#5b6680', 2, 14, 2, 1);
    box('#5b6680', 8, 14, 2, 1);
  }),
  placa: () => sprite(16, 12, (box) => {
    box(DROP, 2, 11, 12, 1);
    box(INK, 6, 9, 4, 2);                        // soporte
    box('#2a3142', 7, 9, 2, 1);
    box(INK, 0, 0, 16, 10);
    box('#9c7417', 1, 1, 14, 8);
    box('#e3b341', 1, 1, 13, 7);
    box('#ffe08a', 1, 1, 13, 1);
    box('#b8892a', 2, 4, 4, 1);                  // pistas
    box('#b8892a', 5, 4, 1, 3);
    box('#b8892a', 10, 6, 3, 1);
    box('#b8892a', 10, 3, 1, 3);
    box('#1e2230', 7, 3, 3, 3);                  // chip
    box('#5a6378', 8, 4, 1, 1);
    box('#ffffff', 12, 2, 1, 2);                 // brillo
  })
};

/* Los dos huevos comparten trazo y cambian de color: uno dorado y otro azul. */
function egg(body, light, shade) {
  return sprite(12, 15, (box) => {
    box(DROP, 2, 14, 8, 1);
    box(INK, 4, 0, 4, 1);
    box(INK, 3, 1, 6, 1);
    box(INK, 2, 2, 8, 11);
    box(INK, 3, 13, 6, 1);
    box(INK, 4, 14, 4, 1);
    box(body, 4, 1, 4, 13);
    box(body, 3, 2, 6, 12);
    box(light, 4, 3, 2, 5);                      // reflejo
    box(shade, 7, 8, 2, 5);
    box(light, 3, 6, 6, 2);                      // franja en zigzag
    box(shade, 4, 7, 1, 1);
    box(shade, 6, 6, 1, 1);
    box(shade, 8, 7, 1, 1);
    box(light, 4, 10, 1, 1);                     // lunares
    box(light, 7, 4, 1, 1);
    box(light, 6, 12, 1, 1);
  });
}

const CACHE = {};
/** Objeto de un secreto, rasterizado una vez. */
export function eggSprite(id) {
  if (!DRAW[id]) return null;
  return (CACHE[id] ??= DRAW[id]());
}
