// Planta AME. Una unidad del plano equivale a tres píxeles de mundo.
import { addAmeWing } from './ameWing.js';
import { POSTS, SECRET, actionOf } from '../../challenges/reto01/layout.js';
import { EGGS, PLACED, actionOf as eggAction } from '../../challenges/eggs/catalog.js';
import { addProduction } from './productionMap.js';
import { floorGeometry, obstaclesFor, SCALE, TILE } from './floorGeometry.js';

export { SCALE, TILE, contains, barrierBounds } from './floorGeometry.js';
export const AISLE = 3 * TILE;
export const SOUTH = 1194;
export const NORTH = SOUTH - (1460 - 132) * 0.8;
export const SIZE = { w: 1125 * SCALE, h: (SOUTH + 28) * SCALE };
export const ENTRY = [797, 1115];

// Manufactura se dibuja al otro lado del muro y no forma parte del suelo caminable.
export const MANUFACTURING = [
  { name: 'Incoming', bounds: [53, NORTH, 304, 168] },
  { name: 'DCC', bounds: [53, 168, 304, 219] },
  { name: 'Paquetería', bounds: [304, NORTH, 652, 219] }
];
export const LAB_EXTENSION = [1015, 758, 1093, 758 + AISLE];
export const FOOTPRINT = [
  [53, 219, 652, 1140],
  [652, 758, 1015, 794],
  [652, 794, 938, 946],
  [652, 946, 1100, 1140],
  [840, 646, 991, 758],
  [247, 1140, 781, SOUTH]
];
const geometry = floorGeometry();
const { H, V, zone, place } = geometry;
export const { areas: AREAS, walls: WALLS, gates: GATES, seats: SEATS, fixtures: FIXTURES } = geometry;

// Rectángulos de circulación entre áreas. Su dimensión transversal usa el mismo módulo que el mosaico.
export const AISLES = [];
function aisle(x, y, length, vertical = false, surface = 'hall') {
  AISLES.push({ bounds: [x, y, x + (vertical ? AISLE : length), y + (vertical ? length : AISLE)], surface });
}
aisle(53, 1046, 764);
aisle(781, 794, 346, true);
aisle(652, 758, 363, false, 'lab');
aisle(820, 853, 115, false, 'steel');
aisle(268, 219, 827, true, 'warehouse');
aisle(616, 219, 453, true, 'production');
aisle(569, 636, 310, true, 'production');
aisle(605, 758, 47);
aisle(569, 840, 83, false, 'production');
aisle(616, 794, 252, true);
aisle(440, 219, 524, true, 'production');
for (const y of [309, 443, 551]) aisle(304, y, 348, false, 'production');
aisle(304, 707, 301, false, 'production');
aisle(392, 743, 303, true, 'production');
aisle(392, 1010, 171, false, 'production');
aisle(474, 743, 267, true, 'production');
aisle(476, 636, 176, false, 'production');
aisle(823, 1024, 212, false, 'cafe');
for (const x of [107, 179]) aisle(x, 466, 520, true, 'warehouse');

H(NORTH, 53, 652);
V(53, NORTH, 1140);
V(652, NORTH, 794, [[758, 794, 'produccion-lab']]);
H(168, 53, 304);
V(304, NORTH, 1046, [[309, 345, 'warehouse-produccion', 'esd']]);
H(219, 53, 652);
V(304, 1046, 1082, [[1046, 1082, 'entrada-warehouse', 'esd']]);
H(1046, 53, 304, [[268, 304]]);
H(1046, 304, 563);
// El vestíbulo reúne las llegadas de Laboratorio y mezzanine antes del control de producción.
H(758, 605, 652, [], 'blueGlass');
V(605, 758, 946, [[840, 876, 'esd-produccion', 'esd']], 'blueGlass');
zone('Estación ESD de producción', [605, 758, 652, 946], 'hall');
zone('Entrada', [781, 1046, 817, 1140], 'hall');
addProduction({ H, V, place, zone });
addAmeWing({ H, V, place, zone, seats: SEATS });
/* EASTER EGGS · los objetos escondidos por la planta, con profundidad 0: decoran, se
   pueden recoger y nunca cierran el paso. Los tres del comedor no añaden mobiliario:
   se descubren con el visitante del rincón, la máquina de café y la barra. */
for (const egg of PLACED) place('egg-' + egg.id, egg.at[0], egg.at[1], egg.at[2], egg.at[3], 0);

export const ACTIONS = [
  { id: 'mini-oxxo', bounds: [818,913,859,932], prompt: 'Jugar El Millón de la IA' },
  { id: 'pilot-door', bounds: [594,718,605,731], prompt: 'Entrar al reto del martes' },
  { id:'payroll-reader', bounds:[793,762,809,775], prompt:'Leer correo en el registrador de Nóminas' },
  { id: 'exit', bounds: [783, 1119, 815, 1140], prompt: 'Salir a la fachada' },
  { id: 'd01', bounds: [573, 398, 611, 419], prompt: 'Abrir Desafío 01' },
  /* RETO 01 · las cinco estaciones del comedor y el rincón discreto. Cada estación
     lleva su marcador de misión; el rincón no, para que haya que encontrarlo. */
  ...POSTS.map((p) => ({ id: actionOf(p.id), bounds: p.bounds, prompt: 'Estación 0' + p.n + ' · ' + p.prompt })),
  { id: 'r1-secret', bounds: SECRET.bounds, prompt: 'Saludar' },
  /* Los secretos no llevan marcador: el aviso sólo aparece al tenerlos delante. */
  ...EGGS.filter((e) => e.bounds && !e.floor).map((e) => ({ id: eggAction(e.id), bounds: e.bounds, prompt: e.prompt })),
  { id: 'stairs', bounds: [614, 1015, 628, 1042], prompt: 'Subir al mezzanine' }
];
export const OBSTACLES = obstaclesFor(geometry);
export const GROUND_FLOOR = {
  ...geometry, size: SIZE, footprint: FOOTPRINT, entry: ENTRY, actions: ACTIONS, obstacles: OBSTACLES,
  landing: [622, 1028], hall: 'Pasillo de la planta', title: 'AME PILOT FACTORY'
};
