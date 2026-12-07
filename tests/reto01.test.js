/* RETO 01 · "La primera conexión". Lo que se prueba aquí es lo que no se puede ver jugando:
   que las respuestas correctas no salgan del servidor, que la baraja sea estable al
   recargar, que una estación sólo pague una vez y que los puntos lleguen a la clasificación. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { STATIONS, RETO01, optionOrder } from '../server/reto01.js';

const monday = '2026-12-07';
const lunes = Date.parse('2026-12-07T10:00:00-06:00');

function fixture() {
  const env = { DB: localDatabase(':memory:'), EVENT_MONDAY: monday, EVENT_OPENINGS: '15:00,15:00,15:00' };
  const call = (path, body, cookie, now = lunes) => handleApi(new Request('https://a.test/api' + path, {
    method: 'POST', headers: { Origin: 'https://a.test', 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body ?? {})
  }), env, now);
  const get = (path, cookie, now = lunes) => handleApi(new Request('https://a.test/api' + path, {
    headers: { ...(cookie ? { Cookie: cookie } : {}) }
  }), env, now);
  return { env, call, get };
}
async function register(call, name) {
  const res = await call('/profile', { name, email: name.toLowerCase() + '@a.test' });
  return res.headers.get('Set-Cookie').split(';')[0];
}
/** Índice que hay que pulsar para acertar, dado el orden barajado que vio el jugador. */
const aciertoEn = (shown, station) => shown.options.indexOf(station.options[station.answer]);

test('el reto reparte las opciones barajadas y nunca dice cuál es la correcta', async () => {
  const { call } = fixture();
  const cookie = await register(call, 'Exploradora');
  const start = await (await call('/reto01/start', {}, cookie)).json();

  assert.equal(start.stations.length, RETO01.stations);
  assert.equal(start.points, 0);
  assert.equal(start.badge, false);
  assert.equal(start.finishedAt, null);
  const crudo = JSON.stringify(start);
  assert.ok(!crudo.includes('"answer"'), 'el arranque no debe incluir la respuesta');
  assert.ok(!crudo.includes('"why"'), 'la explicación llega sólo al responder');
  for (const s of start.stations) {
    const def = STATIONS.find((d) => d.id === s.id);
    assert.deepEqual([...s.options].sort(), [...def.options].sort());   // mismas opciones, otro orden
  }
  // Recargar devuelve exactamente la misma baraja: el jugador no ve saltar las opciones.
  const otra = await (await call('/reto01/start', {}, cookie)).json();
  assert.deepEqual(otra.stations.map((s) => s.options), start.stations.map((s) => s.options));

  // Dos participantes distintos ven barajas distintas en al menos una estación.
  const segundo = await register(call, 'Curioso');
  const suyo = await (await call('/reto01/start', {}, segundo)).json();
  const iguales = suyo.stations.every((s, i) => JSON.stringify(s.options) === JSON.stringify(start.stations[i].options));
  assert.ok(!iguales, 'dos jugadores no deberían ver siempre el mismo orden');
});

test('cada estación paga una sola vez y el total llega a la clasificación', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Constante');
  const start = await (await call('/reto01/start', {}, cookie)).json();

  // Primera estación acertada: 20 puntos y explicación educativa.
  const uno = STATIONS[0], mostrada = start.stations.find((s) => s.id === uno.id);
  const bien = await (await call('/reto01/answer', { station: uno.id, choice: aciertoEn(mostrada, uno) }, cookie)).json();
  assert.equal(bien.correct, true);
  assert.equal(bien.already, false);
  assert.equal(bien.points, RETO01.perStation);
  assert.equal(bien.why, uno.why);
  assert.equal(bien.done[uno.id], true);

  // Volver a la misma estación no vuelve a sumar, ni siquiera fallando.
  const repe = await (await call('/reto01/answer', { station: uno.id, choice: (aciertoEn(mostrada, uno) + 1) % 3 }, cookie)).json();
  assert.equal(repe.already, true);
  assert.equal(repe.points, RETO01.perStation);
  assert.equal(repe.correct, true);                      // conserva la primera respuesta

  // Una estación fallada queda registrada con 0 y tampoco se puede repetir.
  const dos = STATIONS[1], m2 = start.stations.find((s) => s.id === dos.id);
  const mal = await (await call('/reto01/answer', { station: dos.id, choice: (aciertoEn(m2, dos) + 1) % 3 }, cookie)).json();
  assert.equal(mal.correct, false);
  assert.equal(mal.points, RETO01.perStation);
  assert.equal(mal.done[dos.id], false);
  assert.equal(mal.finishedAt, null);

  // Las tres restantes, acertadas: 80 de 100 y el reto se da por terminado.
  let last;
  for (const def of STATIONS.slice(2)) {
    const m = start.stations.find((s) => s.id === def.id);
    last = await (await call('/reto01/answer', { station: def.id, choice: aciertoEn(m, def) }, cookie)).json();
  }
  assert.equal(last.points, 80);
  assert.equal(last.hits, 4);
  assert.ok(last.finishedAt, 'al responder las cinco debe quedar marcada la hora de cierre');

  // Y ese total es el que ve la clasificación.
  assert.equal((await (await get('/standing', cookie)).json()).points, 80);
});

test('el logro secreto se guarda una vez y no toca la puntuación', async () => {
  const { call, get } = fixture();
  const cookie = await register(call, 'Secreta');
  await call('/reto01/start', {}, cookie);
  const primera = await (await call('/reto01/badge', {}, cookie)).json();
  assert.deepEqual(primera, { badge: true, first: true });
  const segunda = await (await call('/reto01/badge', {}, cookie)).json();
  assert.equal(segunda.first, false, 'la segunda vez ya no es un descubrimiento');
  const estado = await (await call('/reto01/start', {}, cookie)).json();
  assert.equal(estado.badge, true);
  assert.equal(estado.points, 0, 'el logro no suma puntos');
  assert.equal((await (await get('/standing', cookie)).json()).points, 0);
});

test('rechaza estaciones y opciones inventadas, y exige registro', async () => {
  const { call } = fixture();
  const cookie = await register(call, 'Tramposa');
  await call('/reto01/start', {}, cookie);
  assert.equal((await call('/reto01/answer', { station: 'no-existe', choice: 0 }, cookie)).status, 400);
  assert.equal((await call('/reto01/answer', { station: STATIONS[0].id, choice: 7 }, cookie)).status, 400);
  assert.equal((await call('/reto01/answer', { station: STATIONS[0].id, choice: -1 }, cookie)).status, 400);
  assert.equal((await call('/reto01/start', {})).status, 401);          // sin registro
  assert.equal((await call('/reto01/loquesea', {}, cookie)).status, 404);
});

test('la baraja es una permutación completa y estable', () => {
  for (const station of STATIONS) {
    const orden = optionOrder('token-de-prueba', station.id, station.options.length);
    assert.deepEqual([...orden].sort(), [...station.options.keys()]);
    assert.deepEqual(orden, optionOrder('token-de-prueba', station.id, station.options.length));
  }
  // Cada estación vale 20 y las cinco suman el máximo anunciado.
  assert.equal(RETO01.stations * RETO01.perStation, RETO01.maxTotal);
});
