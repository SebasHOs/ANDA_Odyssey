/* EASTER EGGS · lo que no se puede ver jugando: que los puntos los ponga el servidor —5
   dentro de los dos primeros minutos del día y 3 después—, que un secreto pague una sola
   vez por mucho que se repita la petición, que el límite diario aguante, que un
   secreto de un día posterior no se pueda reclamar antes y que todo llegue a la
   clasificación. El cronómetro de la ventana rápida tampoco se reinicia recargando.

   También se comprueba el escenario: que los veintidós estén repartidos como pide el
   calendario, que ningún objeto cierre el paso y que ninguna acción pise un asiento. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { DAILY_MAX, EGGS, EGG_FAST, EGG_SLOW, FAST_MS, TOTAL_MAX, actionOf } from '../src/challenges/eggs/catalog.js';
import { GROUND_FLOOR, SCALE, contains } from '../src/scenes/interior/interiorMap.js';
import { InteriorScene } from '../src/scenes/interior/InteriorScene.js';
import { MEZZANINE } from '../src/scenes/interior/mezzanineMap.js';
import { PILOT_EGGS } from '../src/challenges/eggs/catalog.js';
import { PilotRoute } from '../src/modes/pilotRoute.js';
import { PILOT_FLOOR, PILOT_MAP, pilotRect } from '../src/scenes/pilot/pilotFloor.js';

const monday = '2026-12-07';
/** Media mañana de cada día de la semana del evento, en la hora de la sede. */
const dayAt = (n) => Date.parse('2026-12-' + String(6 + n).padStart(2, '0') + 'T10:00:00-06:00');

function fixture() {
  const env = { DB: localDatabase(':memory:'), EVENT_MONDAY: monday, EVENT_OPENINGS: '15:00,15:00,15:00' };
  const call = (path, body, cookie, now = dayAt(1)) => handleApi(new Request('https://a.test/api' + path, {
    method: 'POST', headers: { Origin: 'https://a.test', 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body ?? {})
  }), env, now);
  const get = (path, cookie, now = dayAt(1)) => handleApi(new Request('https://a.test/api' + path, {
    headers: { ...(cookie ? { Cookie: cookie } : {}) }
  }), env, now);
  return { env, call, get };
}
async function register(call, name) {
  const res = await call('/profile', { name, email: name.toLowerCase().replace(/\s+/g, '') + '@a.test' });
  return res.headers.get('Set-Cookie').split(';')[0];
}
const claim = (call, cookie, id, now) => call('/eggs/claim', { id }, cookie, now).then((r) => r.json());
const state = (get, cookie, now) => get('/eggs', cookie, now).then((r) => r.json());
/** Primer secreto ya desbloqueado que ese jugador todavía no tiene. */
const nextFor = (day, mine) => EGGS.find((e) => e.day <= day && !mine.has(e.id));

test('5 puntos en los dos primeros minutos del día y 3 después', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Madrugadora');
  const t0 = dayAt(1);

  // El primer contacto del día arranca el cronómetro de la ventana rápida.
  const inicio = await state(get, cookie, t0);
  assert.equal(inicio.fast, true);
  assert.equal(inicio.fastPoints, EGG_FAST);
  assert.equal(inicio.slowPoints, EGG_SLOW);
  assert.equal(inicio.points, 0);

  const rapido = await claim(call, cookie, 'cafe', t0 + 30_000);
  assert.equal(rapido.ok, true);
  assert.equal(rapido.awarded, EGG_FAST);
  assert.equal(rapido.fast, true);

  // Pasada la ventana paga menos, y volver a cargar la página no la reinicia.
  const tarde = t0 + FAST_MS + 60_000;
  const relectura = await state(get, cookie, tarde);
  assert.equal(relectura.fast, false);
  const lento = await claim(call, cookie, 'comida', tarde);
  assert.equal(lento.ok, true);
  assert.equal(lento.awarded, EGG_SLOW);
  assert.equal(lento.fast, false);

  // El marcador suma lo que pagó cada hallazgo, no una tarifa plana.
  const total = await state(get, cookie, tarde);
  assert.equal(total.total, 2);
  assert.equal(total.points, EGG_FAST + EGG_SLOW);
  const puesto = await (await get('/standing', cookie, tarde)).json();
  assert.equal(puesto.points, EGG_FAST + EGG_SLOW);

  // Al día siguiente el cronómetro vuelve a empezar de cero.
  const manana = await claim(call, cookie, 'cubrebocas', dayAt(2) + 10_000);
  assert.equal(manana.awarded, EGG_FAST);
});

test('un secreto paga una sola vez por muchas peticiones que lleguen', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Buscadora');

  const primero = await claim(call, cookie, 'cafe');
  assert.equal(primero.ok, true);
  assert.deepEqual(primero.found.map((f) => f.id), ['cafe']);

  // Recarga, segunda pestaña, otro dispositivo: ninguno vuelve a pagar.
  const repe = await claim(call, cookie, 'cafe');
  assert.equal(repe.ok, false);
  assert.equal(repe.reason, 'already');
  assert.equal(repe.total, 1);

  await Promise.all(Array.from({ length: 10 }, () => claim(call, cookie, 'cafe')));
  const tras = await state(get, cookie);
  assert.equal(tras.total, 1);
  assert.equal(tras.points, EGG_FAST);
});

test('el cupo diario se agota y al día siguiente vuelve a abrirse', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Exploradora');
  const mios = new Set();
  // El día 2 hay trece desbloqueados: caben los del cupo y sobran para probar el tope.
  for (let i = 0; i < DAILY_MAX; i++) {
    const egg = nextFor(2, mios);
    const res = await claim(call, cookie, egg.id, dayAt(2));
    assert.equal(res.ok, true, egg.id);
    mios.add(egg.id);
  }
  const lleno = await state(get, cookie, dayAt(2));
  assert.equal(lleno.daily, DAILY_MAX);
  assert.equal(lleno.total, DAILY_MAX);

  // El siguiente del día no se guarda: ese secreto sigue disponible para otro día.
  const siguiente = nextFor(2, mios);
  const no = await claim(call, cookie, siguiente.id, dayAt(2));
  assert.equal(no.ok, false);
  assert.equal(no.reason, 'limit');
  assert.equal(no.total, DAILY_MAX);
  assert.ok(!no.found.some((f) => f.id === siguiente.id), 'el secreto rechazado no queda reclamado');

  // Cambiar la hora del navegador no sirve: el día lo pone el reloj de la sede.
  const otroDia = await claim(call, cookie, siguiente.id, dayAt(3));
  assert.equal(otroDia.ok, true);
  assert.equal(otroDia.daily, 1);
  assert.equal(otroDia.total, DAILY_MAX + 1);
});

test('un secreto de un día posterior no se puede reclamar antes', async () => {
  const { call } = fixture();
  const cookie = await register(call, 'Impaciente');
  const dia2 = EGGS.find((e) => e.day === 2);
  const pronto = await claim(call, cookie, dia2.id, dayAt(1));
  assert.equal(pronto.ok, false);
  assert.equal(pronto.reason, 'locked');
  assert.equal(pronto.total, 0);

  const aTiempo = await claim(call, cookie, dia2.id, dayAt(2));
  assert.equal(aTiempo.ok, true);

  // Lo que no se encontró sigue disponible los días siguientes.
  const dia1 = EGGS.find((e) => e.day === 1);
  assert.equal((await claim(call, cookie, dia1.id, dayAt(5))).ok, true);

  assert.equal((await call('/eggs/claim', { id: 'no-existe' }, cookie)).status, 400);
  assert.equal((await call('/eggs/claim', { id: 'cafe' })).status, 401);   // sin registro
});

test('todos se pueden llegar a encontrar repartidos por la semana', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Coleccionista');
  const mios = new Set();
  for (let day = 1; day <= 5; day++) {
    for (let i = 0; i < DAILY_MAX; i++) {
      const egg = nextFor(day, mios);
      if (!egg) break;                       // ese día ya no quedan secretos desbloqueados
      const res = await claim(call, cookie, egg.id, dayAt(day) + 30_000);
      assert.equal(res.ok, true, egg.id);
      mios.add(egg.id);
    }
  }
  const final = await state(get, cookie, dayAt(5));
  assert.equal(final.total, EGGS.length);
  assert.equal(final.points, EGGS.length * EGG_FAST);
  const puesto = await (await get('/standing', cookie, dayAt(5))).json();
  assert.equal(puesto.points, EGGS.length * EGG_FAST);
});

test('los veintidós secretos están repartidos por las dos plantas y el Piso Pilot sin estorbar', () => {
  assert.equal(EGGS.length, 22);
  assert.equal(new Set(EGGS.map((e) => e.id)).size, 22);
  const perDay = [1, 2, 3, 4, 5].map((d) => EGGS.filter((e) => e.day === d).length);
  assert.deepEqual(perDay, [7, 9, 2, 2, 2]);
  assert.equal(DAILY_MAX, 9);   // los nueve que abre el martes, con los tres del Piso Pilot
  assert.equal(TOTAL_MAX, EGGS.length);

  const scene = new InteriorScene();
  const fixtures = GROUND_FLOOR.fixtures.filter((f) => f.kind.startsWith('egg-'));
  // Los tres del comedor y el ANDA team usan escenario que ya existe: no añaden mobiliario.
  assert.equal(fixtures.length, EGGS.filter((e) => e.at && !e.floor).length);
  assert.equal(EGGS.filter((e) => !e.at).length, 4);
  for (const f of fixtures) assert.equal(f.depth, 0, f.kind + ' no puede cerrar el paso');

  const actions = GROUND_FLOOR.actions.filter((a) => a.id.startsWith('egg-'));
  assert.equal(actions.length, 17);                     // el visitante del rincón reutiliza r1-secret
  assert.ok(!EGGS.find((e) => e.id === 'curiosidad').bounds);
  // El ANDA team vive arriba, en el mezzanine, y es el único de esa planta.
  const upstairs = MEZZANINE.actions.filter((a) => a.id.startsWith('egg-'));
  assert.deepEqual(upstairs.map((a) => a.id), ['egg-anda-team']);
  const office = new InteriorScene(MEZZANINE);
  const team = EGGS.find((e) => e.id === 'anda-team');
  const [tx, ty] = [(team.bounds[0] + team.bounds[2]) / 2, (team.bounds[1] + team.bounds[3]) / 2];
  assert.equal(office.zoneAt(tx * SCALE, ty * SCALE), team.zone);
  assert.ok(office.free(tx * SCALE, ty * SCALE), 'sin sitio entre los cuatro compañeros');
  for (const seat of MEZZANINE.seats)
    assert.ok(!contains(team.bounds, seat.approach[0], seat.approach[1]),
      'el ANDA team pisa la aproximación de ' + seat.id);
  for (const egg of EGGS.filter((e) => e.bounds && !e.floor)) {
    const action = actions.find((a) => a.id === actionOf(egg.id));
    assert.ok(action, 'falta la acción de ' + egg.id);
    const [x, y] = [(action.bounds[0] + action.bounds[2]) / 2, (action.bounds[1] + action.bounds[3]) / 2];
    assert.equal(scene.zoneAt(x * SCALE, y * SCALE), egg.zone, egg.id + ' fuera de su zona');
    assert.ok(scene.free(x * SCALE, y * SCALE), egg.id + ' sin sitio donde plantarse');
    // Ninguna acción puede robarle el sitio a una silla.
    for (const seat of GROUND_FLOOR.seats)
      assert.ok(!contains(action.bounds, seat.approach[0], seat.approach[1]),
        egg.id + ' pisa la aproximación de ' + seat.id);
  }

  /* El escenario se pinta de norte a sur: un objeto cuya base quede por encima de la del
     mueble en el que se apoya se dibuja antes que él y queda tapado. Le pasaba a cinco. */
  const rect = (f) => [f.x - f.w / 2, f.y - f.h, f.x + f.w / 2, f.y];
  const area = ([l, t, r, b]) => Math.max(0, r - l) * Math.max(0, b - t);
  const overlap = (a, b) =>
    area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
  for (const self of fixtures) {
    const mine = rect(self);
    for (const other of GROUND_FLOOR.fixtures) {
      if (other === self || other.y <= self.y) continue;      // ésos se pintan antes
      const tapado = overlap(mine, rect(other)) / area(mine);
      assert.ok(tapado < 0.1,
        self.kind + ' queda tapado por ' + other.kind + ' (' + Math.round(tapado * 100) + '%)');
    }
  }
});

test('los tres secretos del Piso Pilot se alcanzan desde la puerta, escondidos y sin cerrar el paso', () => {
  const floor = PILOT_MAP;
  assert.deepEqual(PILOT_EGGS.map((e) => e.id), ['taza', 'disquete', 'cubo']);
  // Se dibujan con el resto de los muebles del escenario y desaparecen al recogerlos, como en la planta.
  for (const egg of PILOT_EGGS) assert.ok(PILOT_FLOOR.fixtures.some((f) => f.kind === 'egg-' + egg.id && f.depth === 0));
  const route = new PilotRoute(floor, floor.npcs.map(([x, y]) => ({ x, y })));
  const spawn = { x: floor.spawn[0], y: floor.spawn[1] };
  for (const egg of PILOT_EGGS) {
    assert.equal(egg.day, 2);
    const [x, y] = pilotRect([egg.at[0], egg.at[1], 0, 0]), [l, t, r, b] = pilotRect(egg.bounds);
    assert.ok(x > l && x < r && y > t && y < b, egg.id + ': el objeto queda dentro de su zona de acción');
    assert.ok(route.free(x, y), egg.id + ' sin sitio donde plantarse');
    const path = route.find(spawn, { x, y }, (p) => p.x >= l && p.x <= r && p.y >= t && p.y <= b);
    assert.ok(path, egg.id + ' inalcanzable desde la puerta');
    // Escondidos: ni a la vista desde la entrada ni encima de un personaje.
    assert.ok(Math.hypot(x - spawn.x, y - spawn.y) > 200, egg.id + ' demasiado cerca de la puerta');
    for (const [nx, ny] of floor.npcs) assert.ok(Math.hypot(x - nx, y - ny) > 100, egg.id + ' encima de un personaje');
  }
});
