import { edgePosition, EventIndicator } from '../src/ui/eventIndicator.js';
import { eventWaypoint } from '../src/ui/eventWaypoints.js';
import { routeField } from '../src/finale/mailRoute.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { InteriorScene } from '../src/scenes/interior/InteriorScene.js';
import { InteriorCollision } from '../src/scenes/interior/InteriorCollision.js';
import { MEZZANINE } from '../src/scenes/interior/mezzanineMap.js';
import {
  AREAS,
  GROUND_FLOOR,
  FIXTURES,
  SEATS,
  SCALE,
  AISLES,
  TILE,
  FOOTPRINT,
  MANUFACTURING,
  GATES,
  WALLS,
  SOUTH,
  NORTH,
  LAB_EXTENSION,
  contains
} from '../src/scenes/interior/interiorMap.js';
import { CFG } from '../src/config/gameConfig.js';
import { PilotRoute, visitOrder } from '../src/modes/pilotRoute.js';
import { PILOT_FLOOR, PILOT_MAP } from '../src/scenes/pilot/pilotFloor.js';

test('la guía del martes encuentra a los cinco personajes y la salida con la huella real del personaje', () => {
  const pilotFloor=PILOT_MAP;
  // El piso se dibuja con las piezas de la planta baja, recortado a producción.
  assert.deepEqual([pilotFloor.W,pilotFloor.H],[PILOT_FLOOR.size.w,PILOT_FLOOR.size.h]);
  assert.ok(PILOT_FLOOR.areas.some(a=>a.name==='SMT 1') && PILOT_FLOOR.areas.some(a=>a.name==='War Room'));
  const powers=visitOrder.map(id=>({x:pilotFloor.npcs[id][0],y:pilotFloor.npcs[id][1]}));
  assert.equal(new Set(visitOrder).size,5);
  assert.equal(pilotFloor.npcs.length,5);
  const route=new PilotRoute(pilotFloor,powers);
  const exit={x:pilotFloor.spawn[0],y:pilotFloor.spawn[1]};
  let pos=exit, length=0;
  for (const target of [...powers,exit]) {
    const arrived=p=>target===exit ? Math.hypot(p.x-exit.x,p.y-exit.y)<18 : route.closeTo(p,target);
    const path=route.find(pos,target,arrived);
    assert.ok(path);
    for (const waypoint of path) {
      assert.ok(route.free(waypoint.x,waypoint.y));
      assert.ok(route.clear(pos,waypoint));
      length+=Math.hypot(waypoint.x-pos.x,waypoint.y-pos.y);
      pos=waypoint;
    }
    assert.ok(arrived(pos));
  }
  assert.ok(length<8500,'evitar el recorrido anterior de más de 10 000 unidades');
});

test('una pared delgada impide activar la pregunta y obliga a rodearla', () => {
  const route=new PilotRoute({W:120,H:120,bounds:[0,0,120,120],solids:[[50,0,51,76]]},[]);
  const start={x:40,y:32}, target={x:65,y:32};
  assert.equal(route.closeTo(start,target),false);
  const path=route.find(start,target,p=>route.closeTo(p,target));
  assert.ok(path.some(p=>p.y>=76));
  let pos=start;
  for (const point of path) { assert.ok(route.clear(pos,point)); pos=point; }
  assert.ok(route.closeTo(pos,target));
});

function checkRoutes(map) {
  const scene = new InteriorScene(map);
  // Aquí se verifica la conectividad una vez abiertas las corredizas y autorizados los accesos ESD.
  for (const door of scene.doors) door.open = 1;
  const step = 4,
    cols = Math.ceil(map.size.w / SCALE / step),
    rows = Math.ceil(map.size.h / SCALE / step);
  const visited = new Uint8Array(cols * rows);
  const initial = Math.round(map.entry[1] / step) * cols + Math.round(map.entry[0] / step);
  const queue = [initial],
    reached = new Set(),
    actions = new Set();
  visited[initial] = 1;
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head],
      x = (id % cols) * step,
      y = Math.floor(id / cols) * step;
    for (const area of map.areas) {
      if (
        !reached.has(area) &&
        contains(area.bounds, x, y) &&
        area.name === scene.zoneAt(x * SCALE, y * SCALE)
      )
        reached.add(area);
    }
    for (const action of map.actions) if (contains(action.bounds, x, y)) actions.add(action.id);
    for (const next of [id - 1, id + 1, id - cols, id + cols]) {
      if (next < 0 || next >= visited.length || visited[next]) continue;
      visited[next] = 1;
      if (scene.free((next % cols) * step * SCALE, Math.floor(next / cols) * step * SCALE)) queue.push(next);
    }
  }
  assert.deepEqual(
    map.areas.filter((a) => !reached.has(a)).map((a) => [a.name, a.bounds]),
    []
  );
  const reachable = new Set(queue);
  for (const seat of map.seats) {
    const [x, y] = seat.approach;
    assert.ok(scene.free(x * SCALE, y * SCALE), seat.id + ' sin espacio para levantarse');
    const gx = Math.round(x / step),
      gy = Math.round(y / step);
    const offsets = [-1, 0, 1];
    assert.ok(
      offsets.some((dx) =>
        offsets.some((dy) => {
          const col = gx + dx,
            row = gy + dy;
          return reachable.has(row * cols + col) && scene.nearbySeat(col * step, row * step)?.id === seat.id;
        })
      ),
      seat.id + ' sin pasillo'
    );
  }
  assert.equal(actions.size, map.actions.length);
}
test('se llega desde la entrada sur a todas las áreas, las escaleras y la estación', () => {
  checkRoutes(GROUND_FLOOR);
  assert.equal(new InteriorScene().zoneAt(...GROUND_FLOOR.entry.map((i) => i * SCALE)), 'Entrada');
});
test('desde el descanso del mezzanine se llega a cada oficina, sala, servicio y asiento', () => {
  checkRoutes(MEZZANINE);
  assert.equal(MEZZANINE.areas.filter((a) => a.name === 'Oficina de manager').length, 6);
  const dashboards = MEZZANINE.fixtures.filter((f) => f.kind.startsWith('dashboard'));
  assert.equal(dashboards.length, 2);
  const pilot = MEZZANINE.areas.find((a) => a.name === 'Pilot Room AME').bounds;
  for (const screen of dashboards) {
    assert.ok(screen.x > pilot[0] && screen.x < pilot[2] && screen.y < pilot[1]);
  }
  // La entrada a Touch Point está dentro de Pilot Room, junto a su consola.
  const touch = MEZZANINE.actions.find((a) => a.id === 'touch-point');
  assert.ok(touch && contains(pilot, touch.bounds[0], touch.bounds[1]) && contains(pilot, touch.bounds[2], touch.bounds[3]));
  const screen = MEZZANINE.fixtures.find((f) => f.kind === 'screenWest' && contains(pilot, f.x, f.y));
  assert.ok(screen && screen.depth === 0, 'falta la consola de Pilot Room');
  assert.ok(screen.x >= touch.bounds[0] - 4 && screen.x <= touch.bounds[2] + 4);
  // Flow Factory ya no existe: no debe quedar ninguna entrada suya.
  assert.equal(MEZZANINE.actions.filter((a) => a.id === 'flow-factory').length, 0);
});
test('el descanso abre al oeste de la tarja y las salas del mezzanine conservan su distribución', () => {
  const scene = new InteriorScene(MEZZANINE);
  const inArea = (name) => MEZZANINE.fixtures.filter((f) => scene.zoneAt(f.x * SCALE, f.y * SCALE) === name);
  const pantry = inArea('Cafetería AME');
  assert.deepEqual(pantry.map((f) => f.kind).sort(), ['cabinet', 'kitchen', 'plant', 'water']);
  const [west] = MEZZANINE.areas.find((a) => a.name === 'Cafetería AME').bounds;
  const stair = inArea('Descanso de las escaleras').find((f) => f.kind === 'stairwell');
  assert.ok(stair.x + stair.w / 2 < west);
  const plant = pantry.find((f) => f.kind === 'plant');
  const [x, y] = MEZZANINE.landing;
  assert.ok(x < west && y > plant.y);
  for (let step = x; step <= plant.x; step++) assert.ok(scene.free(step * SCALE, y * SCALE));
  for (const name of ['Sala AME Room 1', 'Sala AME Room 2']) {
    const room = MEZZANINE.areas.find((a) => a.name === name);
    const fixtures = inArea(name);
    assert.ok(fixtures.every((f) => f.kind.startsWith('chair') || f.kind === 'screenEast'));
    assert.equal(fixtures.filter((f) => f.kind === 'screenEast' && room.bounds[2] - f.x < 6).length, 1);
  }
  assert.equal(MEZZANINE.seats.filter((s) => s.table === 'pilot-ame').length, 14);
});
test('cada par de escritorios del mezzanine tiene una silla que mira al este y otra al oeste', () => {
  const desks = MEZZANINE.fixtures.filter((f) => f.kind === 'pairedDesks');
  assert.equal(new Set(desks.map((d) => d.x)).size, 7);
  for (const desk of desks) {
    const seats = MEZZANINE.seats.filter((s) => s.table === 'oficinas' &&
      Math.abs(s.x - desk.x) < 18 && s.y >= desk.y - desk.depth && s.y <= desk.y);
    assert.equal(seats.length, 2);
    assert.ok(seats.some((s) => s.x < desk.x && s.dir === 2));
    assert.ok(seats.some((s) => s.x > desk.x && s.dir === 6));
  }
  assert.ok(MEZZANINE.seats.filter((s) => s.table === 'pared').every((s) => s.dir === 4));
});
test('la escalera requiere acción en cada piso, recoloca la cámara y permite el regreso', () => {
  const scene = new InteriorScene();
  const player = {};
  const titles = [];
  let centered = 0;
  const game = { player, centerCamera() { centered++; }, ui: { hint() {}, sceneTitle(_, title) { titles.push(title); } } };
  scene.arrive(player, GROUND_FLOOR.landing);
  for (const destination of [MEZZANINE, GROUND_FLOOR]) {
    scene.update(1, game);
    assert.equal(scene.active.id, 'stairs');
    player.z = 1;
    scene.interact(game);
    assert.notEqual(scene.map, destination);
    player.z = 0;
    scene.interact(game);
    assert.equal(scene.map, destination);
    assert.deepEqual([player.x, player.y], destination.landing.map((v) => v * SCALE));
    assert.ok(scene.free(player.x, player.y));
    assert.equal(scene.active, null);
    scene.interact(game);
    scene.update(1, game);
    assert.equal(scene.map, destination);
  }
  assert.equal(centered, 2);
  assert.deepEqual(titles, [MEZZANINE.title, GROUND_FLOOR.title]);
});
test('un muro y los racks impiden el paso; la corrediza del comedor abre y vuelve a cerrar', () => {
  const scene = new InteriorScene(),
    col = new InteriorCollision(scene);
  assert.equal(scene.free(89 * SCALE, 610 * SCALE), false);
  assert.equal(scene.free(880 * SCALE, 110 * SCALE), false);
  assert.equal(scene.free(810 * SCALE, 700 * SCALE), false);
  assert.equal(scene.nearbySeat(875, 943), null, 'la pared de la tienda impide usar una silla del comedor');
  const p = { x: 313 * SCALE, y: 620 * SCALE };
  assert.equal(col.moveX(p, -9 * SCALE), true);
  assert.equal(p.x, 313 * SCALE);
  const gate = scene.doors.find((g) => g.id === 'comedor'),
    y = ((gate.start + gate.end) * SCALE) / 2;
  const game = { player: { x: (gate.fixed - 12) * SCALE, y }, ui: { hint() {} } };
  assert.equal(scene.free(gate.fixed * SCALE, y), false);
  for (let i = 0; i < 20; i++) scene.update(1 / 60, game);
  assert.equal(scene.free(gate.fixed * SCALE, y), true);
  game.player.x += 90 * SCALE;
  for (let i = 0; i < 20; i++) scene.update(1 / 60, game);
  assert.equal(scene.free(gate.fixed * SCALE, y), false);
});
test('la caminata y la carrera ganan diez por ciento', () => {
  assert.ok(Math.abs(CFG.WALK / 68 - 1.1) < 1e-12);
  assert.ok(Math.abs(CFG.RUN / 132 - 1.1) < 1e-12);
});

test('seis grupos de siete asientos en el comedor y ocho por sala, cada uno permite sentarse y levantarse', () => {
  const scene = new InteriorScene();
  const player = {
    anim: {
      play(name) {
        this.name = name;
      }
    },
    z: 0
  };
  const game = { player, ui: { hint() {} } };
  const counts = {};
  for (const seat of SEATS) {
    counts[seat.table] = (counts[seat.table] || 0) + 1;
    [player.x, player.y] = seat.approach.map((v) => v * SCALE);
    scene.update(1 / 60, game);
    assert.equal(scene.active?.seat?.id, seat.id);
    scene.interact(game);
    assert.equal(player.anim.name, 'seated');
    assert.equal(scene.seated.id, seat.id);
    scene.update(1 / 60, game);
    scene.interact(game);
    assert.equal(player.anim.name, 'idle');
    assert.equal(scene.seated, null);
    assert.deepEqual(
      [player.x, player.y],
      seat.approach.map((v) => v * SCALE)
    );
  }
  assert.deepEqual(counts, {
    nominas: 1,
    'comedor-norte-1': 7,
    'comedor-norte-2': 7,
    'comedor-norte-3': 7,
    'comedor-sur-1': 7,
    'comedor-sur-2': 7,
    'comedor-sur-3': 7,
    'sala-lab': 8,
    'sala-ame-1': 8,
    'sala-ame-2': 8
  });
});

test('las salas abren al corredor por la pared acordada y las escaleras comunican producción con el corredor sur', () => {
  const sc = new InteriorScene();
  const free = (x, y) => sc.free(x * SCALE, y * SCALE);
  for (const [id, axis, fixed, start, end] of [
    ['sala-lab', 'h', 758, 953, 981],
    ['ame-1', 'h', 1082, 319, 342],
    ['ame-2', 'h', 1082, 369, 395],
    ['ehss', 'h', 1082, 731, 755],
    ['produccion-lab', 'v', 652, 758, 794],
    ['mezzanine-produccion', 'h', 946, 616, 652],
    ['mezzanine', 'h', 1046, 616, 652],
    ['electronics', 'v', 392, 765, 791],
    ['mantenimiento', 'v', 392, 902, 930]
  ]) {
    const gate = sc.doors.find((d) => d.id === id);
    assert.deepEqual([gate.axis, gate.fixed, gate.start, gate.end], [axis, fixed, start, end], id);
    const mid = (start + end) / 2;
    const [x, y] = axis === 'h' ? [mid, fixed] : [fixed, mid];
    assert.equal(free(x, y), false, id + ' cerrada');
    const game = { player: { x: x * SCALE, y: y * SCALE }, ui: { hint() {} } };
    for (let i = 0; i < 20; i++) sc.update(1 / 60, game);
    assert.ok(free(x, y), id + ' abre por proximidad');
  }
  assert.equal(sc.zoneAt(307 * SCALE, 1150 * SCALE), 'Pilot Room');
  assert.equal(sc.zoneAt(457 * SCALE, 1130 * SCALE), 'Sala AME Room 3');
  for (const [x, y] of [
    [992, 700],
    [991, 726],
    [781, 1110],
    [275, 1082],
    [457, 1082],
    [652, 749],
    [652, 800],
    [780, 900],
    [740, 1046],
    [913, 847],
    [555, 1046]
  ])
    assert.equal(free(x, y), false, 'muro o zona cerrada ' + [x, y]);
  for (const [x, y] of [
    [817, 917],
    [912, 794],
    [817, 872],
    [634, 958],
    [634, 1000],
    [634, 1029],
    [620, 1030]
  ])
    assert.ok(free(x, y), 'paso libre ' + [x, y]);
  for (const id of ['wc-mujeres', 'wc-hombres', 'panel'])
    assert.equal(GATES.filter((g) => g.id === id).length, 1);
});
test('Warehouse mantiene dos pasos controlados y el resto del muro impide el cruce', () => {
  const sc = new InteriorScene(),
    free = (x, y) => sc.free(x * SCALE, y * SCALE);
  const doors = sc.doors.filter((d) => d.axis === 'v' && d.fixed === 304);
  assert.deepEqual(
    doors.map((d) => [d.id, d.start, d.end]),
    [
      ['warehouse-produccion', 309, 345],
      ['entrada-warehouse', 1046, 1082]
    ]
  );
  for (let y = 219; y <= 1082; y++) assert.equal(free(304, y), false);
  for (const d of doors) d.open = 1;
  for (const y of [303, 350, 466, 758, 1036]) assert.equal(free(304, y), false);
});

test('cada acceso ESD exige acción en ambos sentidos y sólo abre después de la descarga', () => {
  const sc = new InteriorScene();
  const esd = sc.doors.filter((d) => d.access === 'esd');
  assert.deepEqual(esd.map((d) => d.id).sort(), ['entrada-warehouse', 'esd-produccion', 'warehouse-produccion']);
  const player = { startAction() {} };
  const game = { player, ui: { hint(message) { this.message = message; } } };
  const tick = (frames) => { for (let i = 0; i < frames; i++) sc.update(1 / 60, game); };
  for (const gate of esd) {
    const y = (gate.start + gate.end) * SCALE / 2;
    for (const side of [1, -1]) {
      Object.assign(player, { x: (gate.fixed + side * 12) * SCALE, y, z: 0 });
      tick(90);
      assert.equal(gate.open, 0);
      assert.equal(sc.active.gate, gate);
      player.z = 5;
      sc.interact(game);
      assert.equal(sc.esd, null, 'saltar no autoriza el cruce');
      player.z = 0;
      sc.interact(game);
      tick(36);
      assert.ok(sc.locked && sc.esd.progress > 0 && sc.esd.progress < 1);
      const scan = sc.esd;
      sc.interact(game);
      assert.equal(sc.esd, scan);
      assert.equal(sc.free(gate.fixed * SCALE, y), false);
      tick(60);
      assert.equal(sc.esd.progress, 1);
      assert.match(game.ui.message, /Acceso autorizado/);
      assert.equal(sc.locked, false);
      assert.ok(esd.every((d) => d === gate || d.open === 0));
      for (let offset = 12; offset >= -12; offset--) {
        player.x = (gate.fixed + side * offset) * SCALE;
        tick(1);
        assert.ok(sc.free(player.x, y), gate.id);
      }
      player.x = (gate.fixed - side * 32) * SCALE;
      tick(20);
      assert.equal(sc.esd, null);
      assert.equal(sc.free(gate.fixed * SCALE, y), false);
    }
  }
  player.x = (esd[0].fixed + 10) * SCALE;
  player.y = (esd[0].start + 15) * SCALE;
  tick(1);
  sc.interact(game);
  tick(10);
  sc.arrive(player);
  assert.equal(sc.esd, null);
  assert.equal(sc.locked, false);
});

test('el vestíbulo de cristal une Lab y mezzanine y sólo da a producción por el lector', () => {
  const sc = new InteriorScene();
  for (const d of sc.doors) if (d.access !== 'esd') d.open = 1;
  const free = (x, y) => sc.free(x * SCALE, y * SCALE);
  for (let x = 607; x <= 652; x++) assert.equal(free(x, 758), false);
  for (let y = 758; y <= 946; y++) assert.equal(free(605, y), false);
  for (let y = 776; y <= 953; y++) assert.ok(free(634, y));
  for (let x = 634; x <= 664; x++) assert.ok(free(x, 776));
  const gate = sc.doors.find((d) => d.id === 'esd-produccion');
  assert.equal(gate.material, 'blueGlass');
  gate.open = 1;
  for (let x = 590; x <= 634; x++) assert.ok(free(x, 858));
});

test('War Room queda al este de SMT, contra Laboratorio y antes de su acceso', () => {
  const bounds = (name) => AREAS.find((a) => a.name === name).bounds;
  const [west, north, east, south] = bounds('War Room');
  const gate = GATES.find((g) => g.id === 'produccion-lab');
  assert.equal(east, gate.fixed);
  assert.equal(south, gate.start);
  assert.equal(north, bounds('Selectiva')[3]);
  assert.ok(west > bounds('SMT 2')[2] && south > bounds('SMT 2')[1]);
});
test('las escaleras quedan al suroeste y ambas puertas tienen un mismo paso de tres cuadros', () => {
  const sc = new InteriorScene(),
    room = AREAS.find((a) => a.name === 'Escaleras al mezzanine').bounds;
  const f = FIXTURES.find((f) => f.kind === 'stairwell');
  assert.ok(f.x - f.w / 2 >= room[0] && f.x - f.w / 2 <= room[0] + 5);
  assert.ok(f.y <= room[3] && f.y >= room[3] - 5);
  assert.ok(f.x + f.w / 2 < room[2] - 3 * TILE);
  for (const d of sc.doors) d.open = 1;
  for (let y = room[1] - 3; y <= room[3] + 3; y += 2)
    for (let x = room[2] - 3 * TILE + 5; x <= room[2] - 5; x += 4) assert.ok(sc.free(x * SCALE, y * SCALE));
});
test('la cerca cubre el rack oriental, los baños comparten muro y Mantenimiento llega al corredor', () => {
  const sc = new InteriorScene(),
    free = (x, y) => sc.free(x * SCALE, y * SCALE);
  const racks = FIXTURES.filter((f) => f.kind === 'rack' && f.x === 233);
  const mesh = WALLS.find((w) => w.material === 'mesh');
  assert.equal(mesh.start, Math.min(...racks.map((f) => f.y - f.depth)));
  assert.equal(mesh.end, Math.max(...racks.map((f) => f.y)));
  assert.ok(mesh.fixed > racks[0].x + racks[0].w / 2 && mesh.fixed < 268);
  for (let y = mesh.start + 3; y < mesh.end; y += 12) {
    assert.equal(free(mesh.fixed, y), false);
    for (const x of [274, 286, 298]) assert.ok(free(x, y));
  }
  assert.ok(free(mesh.fixed, mesh.start - 5) && free(mesh.fixed, mesh.end + 5));
  for (const y of [968, 992, 1023]) {
    assert.equal(free(706, y), false);
    assert.ok(free(716, y));
    assert.equal(sc.zoneAt(710 * SCALE, y * SCALE), 'Baño de hombres');
  }
  assert.equal(sc.zoneAt(338 * SCALE, 1019 * SCALE), 'Mantenimiento');
  assert.ok(free(340, 1010));
  assert.equal(free(340, 1046), false);
  assert.ok(free(340, 1060));
});
test('la planta mide el 80% del largo anterior y cada corredor reserva tres mosaicos de paso', () => {
  assert.ok(Math.abs((SOUTH - NORTH) / (1460 - 132) - 0.8) < 1e-10);
  assert.equal(Math.max(...FOOTPRINT.map((b) => b[3])), SOUTH);
  assert.equal(Math.min(...MANUFACTURING.map((s) => s.bounds[1])), NORTH);
  const sc = new InteriorScene();
  for (const d of sc.doors) d.open = 1;
  for (const {
    bounds: [l, t, r, b]
  } of AISLES) {
    assert.equal(Math.min(r - l, b - t), 3 * TILE);
    // Tres líneas de muestreo, una por mosaico, a lo largo de cada corredor.
    for (let x = l + TILE / 2; x <= r - TILE / 2; x += TILE)
      for (let y = t + TILE / 2; y <= b - TILE / 2; y += TILE)
        assert.ok(sc.free(x * SCALE, y * SCALE), 'pasillo obstruido ' + [x, y]);
  }
});
test('la continuación oriental y las tres áreas de Manufactura permanecen fuera de la huella accesible', () => {
  const sc = new InteriorScene();
  for (const d of sc.doors) d.open = 1;
  for (const {
    bounds: [l, t, r, b]
  } of [...MANUFACTURING, { bounds: LAB_EXTENSION }])
    for (let x = l + 2; x < r; x += 6)
      for (let y = t + 2; y < b; y += 6)
        assert.equal(sc.free(x * SCALE, y * SCALE), false, 'área cerrada ' + [x, y]);
  assert.ok(sc.free(1008 * SCALE, 776 * SCALE));
  assert.equal(sc.zoneAt(957 * SCALE, 771 * SCALE), 'Laboratorio');
});
test('cristales de ingeniería, mesa única en War Room y equipos por zona', () => {
  const sc = new InteriorScene();
  // Los objetos de los Easter eggs decoran sin huella: aquí se comprueban los equipos.
  const kinds = (name) =>
    FIXTURES.filter((f) => sc.zoneAt(f.x * SCALE, (f.y - 1) * SCALE) === name)
      .map((f) => f.kind).filter((kind) => !kind.startsWith('egg-'));
  assert.deepEqual(kinds('War Room'), ['meetingTable']);
  for (const name of ['SMT Ingeniería', 'R&D']) {
    assert.ok(kinds(name).includes('inspection') && kinds(name).includes('workbench'));
    const [l, t, r, b] = AREAS.find((a) => a.name === name).bounds;
    for (const [axis, fixed] of [
      ['h', t + 1],
      ['h', b],
      ['v', l + 1.7],
      ['v', r]
    ])
      assert.ok(WALLS.some((w) => w.material === 'blueGlass' && w.axis === axis && w.fixed === fixed));
  }
  for (const [zone, items] of [
    ['Mantenimiento', ['workbench', 'locker', 'pegboard']],
    ['Almacén de electrónicos', ['verticalStorage', 'rack', 'locker', 'workbench']],
    ['Taller de Warehouse', ['workbench', 'machine']],
    ['Robotics Fulfillment Center', ['robotCell']],
    ['Selectiva', ['mrt', 'smt', 'inspection']],
    ['Final Assembly', ['assembly', 'workbench']],
    ['Test', ['terminal', 'testBench', 'workbench']],
    ['FA Servicios', ['mrt', 'assembly']],
    ['Servicios', ['rack', 'locker', 'desk']]
  ])
    for (const item of items) assert.ok(kinds(zone).includes(item), zone + ' ' + item);
  assert.ok(GATES.some((g) => g.id === 'taller-warehouse'));
  for (let x = 480; x < 610; x += 4) assert.ok(sc.free(x * SCALE, 654 * SCALE), 'paso central de Selectiva');
});
test('el comedor mantiene la fila horizontal, la barrera y las mesas unidas; tienda y SMT respetan el croquis', () => {
  const sc = new InteriorScene();
  const ofKind = (kind) => FIXTURES.filter((f) => f.kind === kind);
  assert.equal(ofKind('joinedTable').length, 18);
  for (let x = 823; x < 1031; x += 3) assert.ok(sc.free(x * SCALE, 1042 * SCALE));
  for (let y = 948; y < 1139; y += 2) assert.equal(sc.free(1047 * SCALE, y * SCALE), false);
  assert.equal(ofKind('fridge').length, 2);
  assert.equal(ofKind('shop').length + ofKind('aisleEnd').length, 2);
  assert.equal(ofKind('lockerBank').filter((f) => f.x === 877.5).length, 2);
  for (const [x, name] of [
    [454, 'SMT 1'],
    [528, 'SMT 2']
  ]) {
    assert.equal(sc.zoneAt(x * SCALE, 868 * SCALE), name);
    assert.equal(ofKind('smt').filter((f) => Math.abs(f.x - x) < 4 && f.y >= 743).length, 7);
  }
});

test('el registrador y los 95 puestos del mezzanine reciben el correo y las sillas de reunión siguen siendo normales',()=>{
  const upstairs=MEZZANINE.seats.filter(s=>s.computer);
  assert.equal(upstairs.length,95);   // 7 columnas x 6 filas x 2 + 4 de pared + 7 despachos
  const player={anim:{play(){}},startAction(){}};
  let opens=0, available=true;
  const game={player,ui:{hint(){},board:{pendingMail:()=>available,readMail:()=>opens++}}};
  const office=new InteriorScene(MEZZANINE);
  for(const seat of MEZZANINE.seats){
    office.arrive(player,seat.approach);
    office.update(0,game);
    assert.equal(office.active?.seat?.id,seat.id);
    const before=opens;
    office.interact(game);
    assert.equal(opens-before,seat.computer?1:0);
    office.leaveSeat(player);
  }
  const hall=new InteriorScene();
  hall.arrive(player,[801,768]);
  available=false;hall.update(0,game);
  assert.notEqual(hall.active?.id,'payroll-reader');
  available=true;hall.update(0,game);
  assert.equal(hall.active?.id,'payroll-reader');
  hall.interact(game);assert.equal(opens,96);
  assert.equal(GROUND_FLOOR.seats.filter(s=>s.computer).length,1);
  for(const map of [GROUND_FLOOR,MEZZANINE]){
    const route=routeField(map),scene=new InteriorScene(map);
    for(const d of scene.doors)d.open=1;
    let [x,y]=map.entry.map(n=>n*SCALE);
    let reached=false;
    for(let i=0;i<600;i++){
      const point=route(x,y);assert.ok(point);
      if(Math.hypot(x-point.x,y-point.y)<1){reached=true;break;}
      assert.ok(scene.free(point.x,point.y),'punto de paso transitable');
      x=point.x;y=point.y;
    }
    assert.ok(reached,'la guía lleva hasta una interacción');
  }
});

test('la flecha aparece a los 15 segundos, sigue la cámara y se reinicia al cambiar de objetivo',()=>{
  const indicator = Object.assign(Object.create(EventIndicator.prototype),{
    marker:{style:{}},arrow:{style:{}},area:{},label:{}
  });
  indicator.clear();
  const camera={x:0,y:0}, viewport={vw:200,vh:100};
  const target={key:'millon',label:'Mini Oxxo',x:300,y:50};
  indicator.update(target,14.99,camera,viewport);
  assert.equal(indicator.area.hidden,true);
  indicator.update(target,0.01,camera,viewport);
  assert.equal(indicator.area.hidden,false);
  assert.equal(indicator.label.textContent,'Mini Oxxo');
  assert.equal(indicator.marker.style.left,'100.00%');
  indicator.update(target,0,{x:200,y:0},viewport);
  assert.equal(indicator.area.hidden,true);
  indicator.update({...target,key:'modelos'},0,camera,viewport);
  assert.equal(indicator.area.hidden,true);
  assert.equal(edgePosition({x:100,y:-40},camera,viewport).y,0);
  assert.equal(edgePosition({x:-40,y:50},camera,viewport).x,0);
  assert.equal(edgePosition({x:100,y:130},camera,viewport).y,1);
  assert.equal(edgePosition({x:190,y:85},camera,viewport),null);
});

test('la guía pasa de entrada a estación, cambia de piso y deja los secretos fuera del recorrido',()=>{
  const game={mode:'entrance',modes:{pilot:{}},interior:{map:GROUND_FLOOR}};
  const reto01={completed:false,isDone:id=>id==='contacto',inZone:true};
  const board={ui:{game,reto01},calendar:{events:[{id:'datos'}]},openEvent:()=>true,pendingMail:()=>false,finishedEvents:new Set()};
  assert.match(eventWaypoint(board).label,/Entrar.*Mini Oxxo/);
  game.mode='interior';
  assert.match(eventWaypoint(board).key,/mini-oxxo/);
  game.interior.map=MEZZANINE;
  assert.match(eventWaypoint(board).label,/Bajar escaleras/);
  board.finishedEvents.add('datos');
  assert.equal(eventWaypoint(board),null);
  board.calendar.events=[{id:'modelos'}];
  board.finishedEvents.add('modelos');
  assert.match(eventWaypoint(board).label,/Touch Point/);
  game.interior.map=GROUND_FLOOR;
  assert.match(eventWaypoint(board).label,/Subir escaleras/);
  board.finishedEvents.add('touch');
  assert.equal(eventWaypoint(board),null);
  board.calendar.reto01={};
  assert.match(eventWaypoint(board).label,/Estación 2/);
  board.calendar.reto01=null;
  board.calendar.events=[{id:'vision'}];
  game.mode='pilot';
  game.modes.pilot={targetPower:{x:500,y:600},nextStation:2};
  assert.match(eventWaypoint(board).label,/Super Powers 3/);
  board.calendar.events=[];
  assert.equal(eventWaypoint(board),null);
});
