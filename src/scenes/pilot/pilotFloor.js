/* PISO PILOT · el piso de producción del martes con el mismo dibujo que la planta baja.

   Se arma con las mismas piezas que la planta (addProduction de productionMap.js) y se recorta a
   la zona de producción, cerrada como un escenario aparte: los secretos, puertas y misiones de la
   planta no aparecen aquí. Lo dibuja InteriorArt, igual que la planta y el mezzanine.

   Todo lo que se escribe a mano (personajes, entrada y secretos) usa píxeles del plano de la planta
   baja, así que se puede comparar con productionMap.js. El recorte los desplaza para que el
   escenario empiece en 0,0, y PILOT_MAP los pasa a píxeles de mundo para PilotMode y su guía. */

import { SCALE, barrierBounds, floorGeometry } from '../interior/floorGeometry.js';
import { addProduction } from '../interior/productionMap.js';
import { PILOT_EGGS } from '../../challenges/eggs/catalog.js';

/** Recorte del plano: la producción con una franja de Paquetería a la vista, al otro lado del muro. */
const REGION = [292, 150, 664, 1058];
/** Suelo caminable, entre los cuatro muros del escenario. */
const WALK = [304, 219, 652, 1046];
const PACKING = [304, 150, 652, 219];

/* Los cinco personajes en orden de set, desde la puerta del War Room hacia el norte. */
export const NPC_SPOTS = [
  [629, 752],   // 1 · War Room, al sur de la mesa
  [492, 876],   // 2 · pasillo entre SMT 1 y SMT 2
  [545, 660],   // 3 · Selectiva
  [540, 405],   // 4 · Test
  [405, 383]    // 5 · A&R
];
/** La puerta de vuelta, en el mismo lugar que la de la planta baja (oeste del War Room). */
const DOOR = [600, 724];

const [OX, OY] = REGION;
const shift = ([x, y]) => [x - OX, y - OY];
const shiftRect = ([l, t, r, b]) => [l - OX, t - OY, r - OX, b - OY];
const world = ([x, y]) => [Math.round((x - OX) * SCALE), Math.round((y - OY) * SCALE)];
const worldRect = ([l, t, r, b]) => [(l - OX) * SCALE, (t - OY) * SCALE, (r - OX) * SCALE, (b - OY) * SCALE];
const within = (x, y) => x >= REGION[0] && x <= REGION[2] && y >= REGION[1] && y <= REGION[3];

const geometry = floorGeometry();
const { H, V, zone, place } = geometry;
addProduction({ H, V, place, zone });
// El escenario se cierra: Paquetería al norte, Warehouse al oeste, Laboratorio al este y el pasillo al sur.
H(WALK[1], WALK[0], WALK[2]);
V(WALK[0], WALK[1], WALK[3]);
V(WALK[2], WALK[1], WALK[3]);
H(WALK[3], WALK[0], WALK[2]);
// Los secretos del martes, con profundidad 0: decoran y nunca cierran el paso.
for (const egg of PILOT_EGGS) place('egg-' + egg.id, egg.at[0], egg.at[1], egg.at[2], egg.at[3], 0);

/* Sólo lo que cae dentro del recorte. Las puertas interiores de producción quedan abiertas:
   en este escenario no hay lector ESD ni corredizas. */
const areas = geometry.areas.filter((a) => a.bounds[0] >= WALK[0] && a.bounds[2] <= WALK[2] && a.bounds[1] >= WALK[1]);
const walls = geometry.walls.filter((w) => within(...(w.axis === 'h' ? [w.start, w.fixed] : [w.fixed, w.start])) &&
  within(...(w.axis === 'h' ? [w.end, w.fixed] : [w.fixed, w.end])));
const fixtures = geometry.fixtures.filter((f) => within(f.x, f.y));

const moveWall = (w) => (w.axis === 'h'
  ? { ...w, fixed: w.fixed - OY, start: w.start - OX, end: w.end - OX }
  : { ...w, fixed: w.fixed - OX, start: w.start - OY, end: w.end - OY });

/** Plano para InteriorArt, ya desplazado. `production` pide la cinta amarilla de las zonas. */
export const PILOT_FLOOR = {
  areas: areas.map((a) => ({ ...a, bounds: shiftRect(a.bounds) })),
  walls: walls.map(moveWall),
  gates: [],
  seats: [],
  fixtures: fixtures.map((f) => ({ ...f, x: f.x - OX, y: f.y - OY })),
  footprint: [shiftRect(WALK)],
  restricted: [shiftRect(PACKING)],
  production: true,
  actions: [],
  size: { w: (REGION[2] - REGION[0]) * SCALE, h: (REGION[3] - REGION[1]) * SCALE },
  entry: shift(DOOR),
  title: 'PISO PILOT',
  hall: 'Piso Pilot'
};

const solids = [
  ...walls.map((w) => worldRect(barrierBounds(w))),
  ...fixtures.filter((f) => f.depth > 0).map((f) => worldRect([f.x - f.w / 2, f.y - f.depth, f.x + f.w / 2, f.y]))
];
const [dx, dy] = world(DOOR);

/** Mapa de juego en píxeles de mundo, con la misma forma que usaba el piso prerenderizado. */
export const PILOT_MAP = {
  W: PILOT_FLOOR.size.w,
  H: PILOT_FLOOR.size.h,
  bounds: worldRect(WALK),
  solids,
  spawn: [dx, dy],
  exit: { zone: [dx - 24, dy - 18, dx + 24, dy + 18] },
  npcs: NPC_SPOTS.map(world),
  zones: areas.map((a) => ({ label: a.name, rect: worldRect(a.bounds) }))
};

/** Rectángulo del plano de la planta baja en píxeles de mundo del Piso Pilot (secretos). */
export const pilotRect = worldRect;
