/* ============================================================================
   PUNTUACION (logica pura, sin DOM: se prueba con `node tests/scoring.test.mjs`)

   precision = maxPrecision x aciertos / evaluaciones
   bono      = maxBono x clamp((limite - tiempo) / (limite - optimo), 0, 1) x (aciertos / evaluaciones)
   total     = round(suma de todos los desafios)   <- se redondea UNA sola vez

   Integridad: cada evaluacion se registra una unica vez (primer intento). Un
   error corregido despues no recupera puntos, repetir una accion no suma y
   reiniciar un desafio no borra lo ya registrado ni detiene el reloj.
   ========================================================================== */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Puntos de precision (sin redondear). */
export function precisionPoints(def, hits) {
  return def.precisionMax * clamp(hits, 0, def.evaluations) / def.evaluations;
}

/** Bono de tiempo (sin redondear), ya multiplicado por la precision. */
export function timeBonus(def, elapsedS, hits) {
  const speed = clamp((def.limitS - elapsedS) / (def.limitS - def.optimalS), 0, 1);
  return def.timeMax * speed * clamp(hits, 0, def.evaluations) / def.evaluations;
}

export function rankFor(score, ranks) {
  return ranks.find(r => score >= r.min) || ranks[ranks.length - 1];
}

/* Reparte enteros que suman exactamente `total` (metodo del resto mayor): asi la
   tabla por desafio cuadra con la puntuacion final sin redondear dos veces. */
export function apportion(raws, total) {
  const base = raws.map(Math.floor);
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raws.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0 && k < order.length; k++, left--) base[order[k][1]]++;
  return base;
}

export class ScoreBook {
  constructor(scoring) {
    this.scoring = scoring;
    this.entries = scoring.challenges.map(def => ({
      def,
      results: new Map(),      // clave de evaluacion -> true/false (solo el primer intento)
      errors: 0,               // fallos cometidos (incluye los repetidos; informativo)
      timeMs: 0,
      started: false,
      done: false
    }));
  }
  entry(id) {
    const e = this.entries.find(x => x.def.id === id);
    if (!e) throw new Error('Desafio desconocido: ' + id);
    return e;
  }
  start(id) { this.entry(id).started = true; }

  /**
   * Registra el resultado de una evaluacion. Solo cuenta la primera vez que se
   * ve cada clave; devuelve true si se registro (false si ya existia o no cabe).
   */
  record(id, key, ok) {
    const e = this.entry(id);
    if (e.done || !e.started) return false;
    if (!ok) e.errors++;
    if (e.results.has(key) || e.results.size >= e.def.evaluations) return false;
    e.results.set(key, !!ok);
    return true;
  }
  /** Tiempo de juego activo (el motor solo lo llama con el desafio en curso y sin pausa). */
  addTime(id, ms) {
    const e = this.entry(id);
    if (e.started && !e.done && ms > 0) e.timeMs += ms;
  }
  finish(id) { const e = this.entry(id); if (e.started) e.done = true; }

  hits(id) { let n = 0; for (const v of this.entry(id).results.values()) if (v) n++; return n; }

  /** Puntos sin redondear de un desafio. El bono solo existe al terminarlo. */
  raw(id) {
    const e = this.entry(id), hits = this.hits(id);
    const precision = precisionPoints(e.def, hits);
    const time = e.done ? timeBonus(e.def, e.timeMs / 1000, hits) : 0;
    return { precision, time, total: precision + time };
  }
  rawTotal() { return this.entries.reduce((s, e) => s + this.raw(e.def.id).total, 0); }
  /** Puntuacion acumulada, entera y siempre entre 0 y el maximo. */
  total() { return clamp(Math.round(this.rawTotal()), 0, this.scoring.maxTotal); }

  get completed() { return this.entries.every(e => e.done); }

  /** Resumen para la pantalla de resultados y para el juego principal. */
  summary() {
    const total = this.total();
    const raws = this.entries.map(e => this.raw(e.def.id).total);
    const ints = apportion(raws, clamp(Math.round(raws.reduce((a, b) => a + b, 0)), 0, this.scoring.maxTotal));
    let hits = 0, evals = 0, timeMs = 0;
    const challenges = this.entries.map((e, i) => {
      const h = this.hits(e.def.id);
      hits += h; evals += e.def.evaluations; timeMs += e.timeMs;
      return {
        id: e.def.id, key: e.def.key, name: e.def.name,
        score: ints[i], maxScore: e.def.precisionMax + e.def.timeMax,
        hits: h, evaluations: e.def.evaluations, errors: e.errors,
        accuracy: Math.round(100 * h / e.def.evaluations),
        timeMs: Math.round(e.timeMs), completed: e.done
      };
    });
    const rank = rankFor(total, this.scoring.ranks);
    return {
      score: total, maxScore: this.scoring.maxTotal,
      accuracy: Math.round(100 * hits / evals),
      elapsedTimeMs: Math.round(timeMs),
      rank: rank.id, rankTitle: rank.title,
      completed: this.completed, challenges
    };
  }
}
