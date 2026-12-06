/* Lógica del menú principal que no depende del navegador: el día de la AI Week y la
   clasificación real que sirve el servidor. La interfaz se prueba a mano; aquí van las
   reglas que podrían romperse sin que nadie lo note. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { eventDay, dayCaption, sedeDate, WEEK_START, WEEK_DAYS } from '../src/services/eventWeek.js';
import { localDatabase } from '../server/local.js';
import { handleApi } from '../server/worker.js';
import { coursePoints } from '../src/services/courseRules.js';

const mx = (iso) => Date.parse(iso);   // las cadenas llevan el desfase de la sede

test('el día de la AI Week se decide por la fecha de la sede, no por la del navegador', () => {
  // 7 al 11 de diciembre de 2026, hora de Ciudad de México.
  assert.equal(eventDay(mx('2026-12-07T00:00:00-06:00')).label, '01');
  assert.equal(eventDay(mx('2026-12-07T23:59:59-06:00')).label, '01');
  assert.equal(eventDay(mx('2026-12-08T00:00:00-06:00')).label, '02');
  assert.equal(eventDay(mx('2026-12-11T12:00:00-06:00')).label, '05');
  for (const [iso, index] of [['2026-12-07', 1], ['2026-12-08', 2], ['2026-12-09', 3], ['2026-12-10', 4], ['2026-12-11', 5]])
    assert.equal(eventDay(mx(iso + 'T09:00:00-06:00')).index, index);

  // Medianoche en la sede es todavía el día anterior en Europa: manda la sede.
  const medianoche = mx('2026-12-08T00:30:00-06:00');
  assert.equal(sedeDate(medianoche), '2026-12-08');
  assert.equal(eventDay(medianoche).index, 2);

  // Antes y después de la semana.
  const antes = eventDay(mx('2026-12-05T10:00:00-06:00'));
  assert.equal(antes.state, 'antes');
  assert.equal(antes.missing, 2);
  assert.equal(antes.label, '--');
  assert.equal(dayCaption(eventDay(mx('2026-12-06T10:00:00-06:00'))), 'Empieza mañana');
  const despues = eventDay(mx('2026-12-14T10:00:00-06:00'));
  assert.equal(despues.state, 'despues');
  assert.equal(despues.index, WEEK_DAYS);

  // El lunes puede venir del calendario del servidor; una edición inválida cae en la de 2026.
  assert.equal(eventDay(mx('2030-01-09T10:00:00-06:00'), '2030-01-07').index, 3);
  assert.equal(eventDay(mx('2026-12-09T10:00:00-06:00'), 'practica').index, 3);
  assert.equal(WEEK_START, '2026-12-07');
});

test('el tablero de posiciones ordena por puntos reales y marca al jugador', async () => {
  const env = { DB: localDatabase(':memory:'), EVENT_MONDAY: '2026-12-07', EVENT_OPENINGS: '15:00,15:00,15:00' };
  const now = mx('2026-12-08T16:00:00-06:00');
  const call = (path, method = 'GET', body, cookie) => handleApi(new Request('https://a.test/api' + path, {
    method, headers: { Origin: 'https://a.test', 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined
  }), env, now);

  // Tres participantes con puntuaciones distintas, escritas por la propia API.
  const sessions = [];
  for (const [name, correct] of [['Ana Uno', 2], ['Beto Dos', 1], ['Cris Tres', 0]]) {
    const res = await call('/profile', 'POST', { name, email: name.split(' ')[0].toLowerCase() + '@a.test' });
    const cookie = res.headers.get('Set-Cookie').split(';')[0];
    sessions.push({ name, cookie, correct });
    // El martes abre el evento "vision", que usa las preguntas de courses.pilot.
    const { questions } = (await import('../server/courses.js')).courses.pilot;
    for (let i = 0; i < correct; i++) {
      await call('/events/vision/start', 'POST', { edition: '2026-12-07', index: i }, cookie);
      await call('/events/vision/answer', 'POST', { edition: '2026-12-07', index: i, choice: questions[i][2] }, cookie);
    }
  }

  const board = await (await call('/leaderboard', 'GET', null, sessions[1].cookie)).json();
  assert.equal(board.top.length, 3);
  assert.deepEqual(board.top.map((r) => r.name), ['Ana Uno', 'Beto Dos', 'Cris Tres']);
  // El valor de cada acierto lo decide coursePoints: aquí se responde al instante, así que
  // cada uno vale el máximo. Se compara contra la fórmula para no fijar un número a mano.
  const acierto = coursePoints(true, 0);
  assert.deepEqual(board.top.map((r) => r.points), [acierto * 2, acierto, 0]);
  assert.deepEqual(board.top.map((r) => r.position), [1, 2, 3]);
  // Sólo la fila del jugador que consulta viene marcada.
  assert.equal(board.top.filter((r) => r.self).length, 1);
  assert.equal(board.top.find((r) => r.self).name, 'Beto Dos');
  assert.equal(board.mine.position, 2);

  // El personaje se guarda y aparece en el tablero; uno inventado se rechaza.
  assert.equal((await call('/character', 'POST', { character: 'nova' }, sessions[1].cookie)).status, 200);
  assert.equal((await call('/character', 'POST', { character: '../hack' }, sessions[1].cookie)).status, 400);
  const again = await (await call('/leaderboard', 'GET', null, sessions[1].cookie)).json();
  assert.equal(again.top.find((r) => r.self).character, 'nova');
  assert.equal(again.top.find((r) => r.name === 'Ana Uno').character, null);
  // El perfil lo devuelve para restaurarlo en otro dispositivo.
  const profile = await (await call('/profile', 'GET', null, sessions[1].cookie)).json();
  assert.equal(profile.player.character, 'nova');

  // /standing sigue dando lo mismo que la fila del tablero: una sola fuente de verdad.
  const standing = await (await call('/standing', 'GET', null, sessions[1].cookie)).json();
  assert.equal(standing.points, board.mine.points);
  assert.equal(standing.position, board.mine.position);

  // Sin registro no hay tablero: nunca se inventan jugadores.
  assert.equal((await call('/leaderboard')).status, 401);
  env.DB.close();
});
