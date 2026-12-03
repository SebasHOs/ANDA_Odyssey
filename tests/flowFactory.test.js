// Pruebas de la puntuacion: node --test tests/flowFactory.test.js
import assert from 'node:assert/strict';
import { SCORING } from '../src/levels/flow-factory/js/config.js';
import { ScoreBook, timeBonus, precisionPoints, apportion, rankFor } from '../src/levels/flow-factory/js/scoring.js';

const play = (plan) => {            // plan: por desafio { hits, misses, seconds }
  const b = new ScoreBook(SCORING);
  SCORING.challenges.forEach((d, i) => {
    const p = plan[i]; b.start(d.id);
    let k = 0;
    for (let n = 0; n < p.hits; n++) b.record(d.id, 'e' + k++, true);
    for (let n = 0; n < p.misses; n++) b.record(d.id, 'e' + k++, false);
    b.addTime(d.id, p.seconds * 1000); b.finish(d.id);
  });
  return b;
};
const all = f => SCORING.challenges.map(f);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };

t('la tabla suma 70 + 30 = 100', () => {
  assert.equal(SCORING.challenges.reduce((s, d) => s + d.precisionMax, 0), 70);
  assert.equal(SCORING.challenges.reduce((s, d) => s + d.timeMax, 0), 30);
});
t('maximo: todo correcto dentro del tiempo optimo = 100', () => {
  const s = play(all(d => ({ hits: d.evaluations, misses: 0, seconds: d.optimalS }))).summary();
  assert.equal(s.score, 100); assert.equal(s.accuracy, 100); assert.equal(s.rank, 'S');
  assert.deepEqual(s.challenges.map(c => c.score), [15, 20, 20, 20, 25]);
});
t('mas rapido que el optimo no da mas de 100', () => {
  assert.equal(play(all(d => ({ hits: d.evaluations, misses: 0, seconds: 1 }))).total(), 100);
});
t('minimo: todo fallado = 0 aunque sea rapidisimo', () => {
  const s = play(all(d => ({ hits: 0, misses: d.evaluations, seconds: 1 }))).summary();
  assert.equal(s.score, 0); assert.equal(s.rank, 'D'); assert.equal(s.accuracy, 0);
});
t('todo correcto pero fuera del limite = solo precision (70)', () => {
  assert.equal(play(all(d => ({ hits: d.evaluations, misses: 0, seconds: d.limitS + 60 }))).total(), 70);
});
t('intermedio: el bono cae linealmente y se multiplica por la precision', () => {
  const d = SCORING.challenges[1], n = d.evaluations, mid = (d.optimalS + d.limitS) / 2;
  assert.ok(Math.abs(timeBonus(d, mid, n) - d.timeMax / 2) < 1e-9);                       // a mitad de camino, precision 100 %
  assert.ok(Math.abs(timeBonus(d, mid, n - 1) - d.timeMax / 2 * (n - 1) / n) < 1e-9);     // misma rapidez, un fallo
  assert.ok(Math.abs(precisionPoints(d, n - 1) - d.precisionMax * (n - 1) / n) < 1e-9);
  const s = play(all(x => ({ hits: Math.ceil(x.evaluations / 2), misses: Math.floor(x.evaluations / 2), seconds: (x.optimalS + x.limitS) / 2 }))).summary();
  assert.ok(s.score > 35 && s.score < 50, 'esperado ~43, obtenido ' + s.score);
});
t('responder mal y rapido nunca supera a responder bien y lento', () => {
  const fastWrong = play(all(d => ({ hits: Math.floor(d.evaluations * 0.5), misses: Math.ceil(d.evaluations * 0.5), seconds: 5 }))).total();
  const slowRight = play(all(d => ({ hits: d.evaluations, misses: 0, seconds: d.limitS }))).total();
  assert.ok(slowRight > fastWrong, slowRight + ' > ' + fastWrong);
});
t('acciones repetidas: una evaluacion solo cuenta la primera vez', () => {
  const b = new ScoreBook(SCORING); b.start(1);
  assert.equal(b.record(1, 'entrega-1', false), true);     // fallo al primer intento
  assert.equal(b.record(1, 'entrega-1', true), false);     // corregirlo no recupera el punto
  assert.equal(b.record(1, 'entrega-1', true), false);
  assert.equal(b.hits(1), 0);
  for (let i = 0; i < 50; i++) b.record(1, 'entrega-2', true);   // repetir no acumula
  assert.equal(b.hits(1), 1);
  assert.equal(b.entry(1).errors, 1);
});
t('no caben mas evaluaciones de las definidas ni se puntua tras terminar', () => {
  const b = new ScoreBook(SCORING); b.start(2);
  for (let i = 0; i < 40; i++) b.record(2, 'x' + i, true);
  assert.equal(b.hits(2), SCORING.challenges[1].evaluations);
  b.finish(2);
  assert.equal(b.record(2, 'nuevo', true), false);
  const before = b.raw(2).total; b.addTime(2, 999999);
  assert.equal(b.raw(2).total, before);                    // el reloj tambien queda cerrado
});
t('no se puntua un desafio que no ha empezado', () => {
  const b = new ScoreBook(SCORING);
  assert.equal(b.record(3, 'p1', true), false); b.addTime(3, 5000);
  assert.equal(b.entry(3).timeMs, 0);
});
t('reiniciar un desafio no recupera puntos (el libro no se borra)', () => {
  const b = new ScoreBook(SCORING); b.start(4);
  b.record(4, 'caso-1', false); b.addTime(4, 30000);
  // ...el jugador reinicia la sala: el motor no crea un libro nuevo ni llama a start otra vez con efecto
  b.start(4); b.record(4, 'caso-1', true); b.addTime(4, 10000);
  assert.equal(b.hits(4), 0); assert.equal(b.entry(4).timeMs, 40000);
});
t('el total se redondea una sola vez y el desglose entero cuadra', () => {
  const b = play(all((d, i) => ({ hits: d.evaluations - 1 - (i === 4 ? 1 : 0), misses: 1 + (i === 4 ? 1 : 0), seconds: d.optimalS + 7 + i * 4 })));
  const s = b.summary();
  assert.equal(s.score, Math.round(b.rawTotal()));
  assert.equal(s.challenges.reduce((a, c) => a + c.score, 0), s.score);
  s.challenges.forEach(c => assert.ok(c.score <= c.maxScore && c.score >= 0));
  assert.deepEqual(apportion([1.5, 1.5, 1.2], 4), [2, 1, 1]);
});
t('barrido: ninguna combinacion sale de 0..100', () => {
  for (let h = 0; h <= 10; h++) for (const sec of [0, 30, 75, 150, 400]) {
    const v = play(all(d => { const hits = Math.round(d.evaluations * h / 10); return { hits, misses: d.evaluations - hits, seconds: sec }; })).total();
    assert.ok(v >= 0 && v <= 100 && Number.isInteger(v));
  }
});
t('rangos', () => {
  const r = v => rankFor(v, SCORING.ranks).id;
  assert.deepEqual([100, 95, 94, 85, 84, 70, 69, 50, 49, 0].map(r), ['S', 'S', 'A', 'A', 'B', 'B', 'C', 'C', 'D', 'D']);
});
console.log(n + ' pruebas de puntuacion superadas');
