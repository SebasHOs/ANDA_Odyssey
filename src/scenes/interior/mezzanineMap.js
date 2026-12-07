import { floorGeometry, obstaclesFor, SCALE } from './floorGeometry.js';
import { EGGS, actionOf as eggAction } from '../../challenges/eggs/catalog.js';

// Recorte del croquis numerado, con el norte arriba. La franja central tiene tres mosaicos.
const geometry = floorGeometry();
const { H, V, zone, place, seats } = geometry;
const stairBay = [4, 180, 36, 224];
const footprint = [[36, 48, 480, 228], [36, 228, 148, 300], stairBay];

H(48, 36, 480);
V(36, 48, 300, [[184, 220]]);
V(480, 48, 228);
H(228, 78, 480, [[87, 103, 'janitor-mezzanine']]);
V(132, 178, 228);
V(148, 228, 300);
H(300, 36, 148);

// 6 y 7. Los dos bloques de oficinas abren hacia el pasillo que mira a Pilot Room.
zone('Oficinas AME · cuatro columnas', [36, 48, 230, 142], 'office');
zone('Oficinas AME · tres columnas', [230, 48, 356, 142], 'office');
zone('Oficinas AME · puestos de pared', [356, 48, 480, 88], 'office');
V(230, 48, 142);
function chair(table, x, y, dir, approach, width = 9, computer = false) {
  seats.push({ id: table + '-' + seats.length, table, x, y, dir, approach, computer });
  place('chair' + dir, x, y + 2, width, 12, 4);
}
// Seis filas pegadas por columna. Al juntarlas desaparecen los pasillos horizontales, así que
// las columnas se reparten dejando un carril libre entre cada dos y la silla se estrecha a 6:
// con la anterior de 7 el bloque oriental ya no dejaba hueco por donde pasar.
const DESK_COLUMNS = [62, 109, 157, 205, 254, 293, 330];
const DESK_ROWS = [60, 74, 88, 102, 116, 130];
for (const x of DESK_COLUMNS) {
  for (const y of DESK_ROWS) {
    place('pairedDesks', x, y + 7, 20, 20, 16);
    chair('oficinas', x - 12, y, 2, [x - 14, y + 8], 6, true);
    chair('oficinas', x + 12, y, 6, [x + 14, y + 8], 6, true);
  }
}
// Cuatro compañeros frente a frente a través del pasillo entre la tercera y la cuarta columna:
// NOHEMI y SEBAS en los asientos orientales de la tercera, LEO y JOSE en los occidentales de la
// cuarta. Cada uno lleva el cuerpo sobre la silla y las manos sobre el teclado, que se pintan
// después del tablero. Ninguno tiene huella: la silla ya ocupa el sitio y otra cerraría el paso.
for (const [kind, column, side, row] of [
  ['npcNohemi', 2, 1, 0], ['npcLeo', 3, -1, 0],
  ['npcSebas', 2, 1, 1], ['npcJose', 3, -1, 1]
]) {
  const x = DESK_COLUMNS[column], y = DESK_ROWS[row];
  place(kind, x + side * 12, y + 3, 12, 16, 0);
  place(kind + 'Hands', x + side * 6.5, y + 7.2, 8, 13, 0);
}
for (const x of [375, 402, 429, 456]) {
  place('wallDesk', x, 59, 23, 14, 9);
  chair('pared', x, 65, 4, [x, 75], 9, true);
}

// Las tres oficinas superiores dan al sur. Las cuatro inferiores dan al norte.
function privateOffice(left, right, top, bottom, entrance, northDoor, assistant = false) {
  const name = assistant ? 'Asistente ejecutivo' : 'Oficina de manager';
  zone(name, [left, top, right, bottom], 'office');
  V(left, top, bottom);
  H(northDoor ? top : bottom, left, right, [[entrance, entrance + 14, 'oficina-' + left + '-' + top]], 'glass');
  const x = (left + right) / 2;
  const deskY = northDoor ? bottom - 16 : top + 16;
  place('wallDesk', x, deskY, 22, 14, 8);
  chair(name, x, deskY + 4, 4, [x - 12, deskY + 6], 8, true);
  if (assistant) place('printer', left + 7, bottom - 9, 8, 13, 5);
  else place('cabinet', right - 6, northDoor ? bottom - 4 : top + 11, 8, 12, 5);
}
H(88, 356, 480);
privateOffice(356, 396, 88, 142, 377, false, true);
privateOffice(396, 438, 88, 142, 417, false);
privateOffice(438, 480, 88, 142, 460, false);
for (const [l, r] of [[304, 350], [350, 394], [394, 438], [438, 480]])
  privateOffice(l, r, 178, 228, l + 4, true);

// 3 y 5. El quiebre del muro del Janitor forma el nicho de servicio de cafetería.
zone('Cafetería AME', [36, 142, 148, 178], 'cafe');
zone('Cafetería AME', [36, 178, 78, 228], 'cafe');
zone('Cafetería AME', [78, 178, 116, 192], 'cafe');
zone('Janitor', [78, 192, 132, 228], 'steel');
zone('Janitor', [116, 178, 132, 192], 'steel');
V(78, 178, 228);
H(192, 78, 116);
V(116, 178, 192);
H(178, 116, 132);
place('cabinet', 85, 190, 12, 16, 7);
place('kitchen', 100, 190, 18, 15, 8);
place('water', 112, 190, 8, 16, 5);
place('plant', 59, 165, 15, 23, 8);
place('supplies', 124, 185, 10, 12, 6);
place('cleaning', 124, 218, 11, 19, 7);
place('kitchen', 84, 207, 9, 14, 7);

// 4, 8 y 9. Las pantallas de indicadores se montan por fuera, al norte de Pilot Room.
zone('Pilot Room AME', [132, 178, 230, 228], 'office');
H(178, 132, 230, [[208, 227, 'pilot-mezzanine']]);
place('dashboardBars', 164, 176, 24, 15, 0);
place('dashboardTrend', 191, 176, 24, 15, 0);
place('meetingTable', 181, 212, 61, 19, 14);
for (const x of [151, 163, 175, 187, 199, 211]) {
  chair('pilot-ame', x, 193, 0, [x, 184]);
  chair('pilot-ame', x, 216, 4, [x, 224]);
}
chair('pilot-ame', 147, 204, 2, [139, 204], 7);
chair('pilot-ame', 215, 204, 6, [223, 204], 7);
place('screenWest', 136, 214, 7, 22, 0);
for (const [name, left, right] of [['Sala AME Room 2', 230, 268], ['Sala AME Room 1', 268, 304]]) {
  zone(name, [left, 178, right, 228], 'office');
  V(left, 178, 228);
  H(178, left, right, [[left + 5, left + 20, 'sala-' + left]]);
  for (const y of [199, 215]) chair(name, left + 9, y, 2, [left + 18, y]);
  place('screenEast', right - 4, 216, 7, 28, 0);
}

// 1 y 2. Un vestíbulo común distribuye hacia ambos lados del tabique central.
zone('Pasillo de los baños', [36, 228, 148, 250], 'hall');
zone('Vestíbulo de los baños', [76, 250, 108, 274], 'hall');
zone('Baños de mujeres', [36, 250, 76, 274], 'white');
zone('Baños de mujeres', [36, 274, 95, 300], 'white');
zone('Baños de hombres', [108, 250, 148, 274], 'white');
zone('Baños de hombres', [95, 274, 148, 300], 'white');
H(250, 36, 148, [[84, 102]]);
H(274, 82, 107);
V(95, 274, 300);
for (const x of [49, 70, 118, 138]) {
  place('toilet', x, 296, 12, 15, 7);
  V(x - 8, 282, 300, [], 'partition');
}
place('basin', 50, 261, 18, 11, 6);
place('basin', 136, 261, 15, 11, 6);
place('urinal', 142, 278, 8, 11, 5);
// El tramo y el descanso sobresalen por el oeste. El paso al interior queda al sur de la planta.
zone('Descanso de las escaleras', stairBay, 'hall');
H(180, 4, 36);
H(224, 4, 36);
V(4, 180, 224);
place('stairwell', 15, 220, 17, 36, 33);
const landing = [29, 202];
export const MEZZANINE = {
  ...geometry, footprint, obstacles: obstaclesFor(geometry), size: { w: 516 * SCALE, h: 332 * SCALE },
  entry: landing, landing, title: 'MEZZANINE', hall: 'Pasillo del mezzanine',
  actions: [
    { id: 'touch-point', bounds: [134,210,143,222], prompt: 'Jugar Touch Point', beacon: true },
    { id: 'stairs', bounds: [23, 188, 32, 217], prompt: 'Bajar a la planta baja' },
    // Secretos escondidos en esta planta. Sin marcador: hay que dar con ellos.
    ...EGGS.filter((e) => e.floor === 'mezzanine' && e.bounds)
      .map((e) => ({ id: eggAction(e.id), bounds: e.bounds, prompt: e.prompt }))
  ]
};
