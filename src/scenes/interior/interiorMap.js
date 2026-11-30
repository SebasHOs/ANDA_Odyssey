// Planta AME. Una unidad del plano equivale a tres píxeles de mundo.
import { addAmeWing } from './ameWing.js';
import { addProduction } from './productionMap.js';

export const SCALE = 3;
export const TILE = 12;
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
export const AREAS = [],
  WALLS = [],
  GATES = [],
  SEATS = [],
  FIXTURES = [];
function zone(name, bounds, surface, tape = false) {
  AREAS.push({ name, bounds, surface, tape });
}
function wall(axis, fixed, start, end, gaps = [], material = 'metal') {
  let cursor = start;
  for (const [a, b, id, access] of gaps) {
    if (cursor < a) WALLS.push({ axis, fixed, start: cursor, end: a, material });
    if (id) GATES.push({ axis, fixed, start: a, end: b, id, material, access });
    cursor = b;
  }
  if (cursor < end) WALLS.push({ axis, fixed, start: cursor, end, material });
}
const H = (y, x0, x1, gaps, material) => wall('h', y, x0, x1, gaps, material);
const V = (x, y0, y1, gaps, material) => wall('v', x, y0, y1, gaps, material);
function place(kind, x, y, w, h, depth) {
  FIXTURES.push({ kind, x, y, w, h, depth });
}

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

export const ACTIONS = [
  { id: 'exit', bounds: [783, 1119, 815, 1140], prompt: 'Salir a la fachada' },
  { id: 'd01', bounds: [573, 398, 611, 419], prompt: 'Abrir Desafío 01' },
  { id: 'stairs', bounds: [617, 1015, 625, 1042], prompt: 'Consultar acceso al mezzanine' }
];
export function contains([left, top, right, bottom], x, y) {
  return x >= left && x <= right && y >= top && y <= bottom;
}
export function barrierBounds({ axis, fixed, start, end }, halfWidth = 1.6) {
  return axis === 'h'
    ? [start, fixed - halfWidth, end, fixed + halfWidth]
    : [fixed - halfWidth, start, fixed + halfWidth, end];
}
export const OBSTACLES = [
  ...WALLS.map((w) => barrierBounds(w)),
  ...FIXTURES.filter((f) => f.depth > 0).map((f) => [f.x - f.w / 2, f.y - f.depth, f.x + f.w / 2, f.y])
];
