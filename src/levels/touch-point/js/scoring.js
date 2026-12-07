/* ============================================================================
   PUNTUACION (logica pura, sin DOM): se puede probar con Node.
   Trivia 25 + Flujo 50 + Velocidad 25 = 100, con dos decimales. La rapidez cuenta
   en la trivia y en el flujo, y cada error resta, asi que los empates son muy
   poco probables.
   ========================================================================== */

export const clamp01 = v => Math.max(0, Math.min(1, v));
/** redondea a d decimales (un solo redondeo, al final) */
export const roundTo = (v, d) => { const k = Math.pow(10, d); return Math.round(v * k + 1e-9) / k; };

export function rankFor(score, ranks) { return ranks.find(r => score >= r.min) || ranks[ranks.length - 1]; }

/* reparte un total entero entre partes con decimales (resto mayor), para que el
   desglose mostrado sume exactamente la puntuacion final */
export function apportion(values, total) {
  const floors = values.map(v => Math.floor(v));
  let left = total - floors.reduce((a, b) => a + b, 0);
  const order = values.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < order.length && left > 0; k++, left--) floors[order[k][1]]++;
  for (let k = order.length - 1; left < 0 && k >= 0; k--) { const i = order[k][1]; if (floors[i] > 0) { floors[i]--; left++; } }
  return floors;
}

/** 1 si se tarda fastS o menos, 0 si se tarda slowS o mas, lineal entre ambos */
export function speedFactor(seconds, fastS, slowS) { return clamp01((slowS - seconds) / (slowS - fastS)); }

export class ScoreBook {
  /** @param {object} cfg SCORING de config.js · @param {string[]} slots huecos del flujo */
  constructor(cfg, slots) {
    this.cfg = cfg; this.slotIds = slots.slice();
    this.answers = new Array(cfg.trivia.questions).fill(null);     // primera respuesta de cada pregunta
    this.placed = new Set(); this.slotErrors = {}; this.errors = 0; this.hints = 0;
    for (const s of slots) this.slotErrors[s] = 0;
    this.flowMs = 0; this.flowStarted = false; this.flowDone = false; this.runs = 0;
  }

  /* ---------------------------------------------------------------- trivia */
  /** registra la respuesta (solo la primera). seconds = lo que tardo desde que vio las opciones */
  answer(index, choice, correct, seconds = Infinity) {
    if (index < 0 || index >= this.answers.length || this.answers[index]) return false;
    const t = this.cfg.trivia, s = Math.max(0, seconds);
    const points = correct ? t.correct + t.speed * speedFactor(s, t.fastS, t.slowS) : 0;
    this.answers[index] = { choice, correct: !!correct, seconds: Math.round(s * 100) / 100, points };
    return true;
  }
  triviaCorrect() { return this.answers.filter(a => a && a.correct).length; }
  triviaPoints() { return this.answers.reduce((s, a) => s + (a ? a.points : 0), 0); }

  /* ----------------------------------------------------------------- flujo */
  startFlow() { this.flowStarted = true; }
  addFlowTime(ms) { if (this.flowStarted && !this.flowDone) this.flowMs += ms; }
  /** un intento de colocar un bloque: ok = encajo. Repetir un hueco ya lleno no cuenta */
  place(slot, ok) {
    if (this.flowDone || this.placed.has(slot) || !(slot in this.slotErrors)) return false;
    if (ok) { this.placed.add(slot); if (this.placed.size === this.slotIds.length) this.flowDone = true; }
    else { this.errors++; this.slotErrors[slot]++; }
    return true;
  }
  hint() { if (!this.flowDone) this.hints++; }
  flowPoints() {
    const f = this.cfg.flow;
    return Math.max(0, f.max * this.placed.size / f.steps - f.errorPenalty * this.errors - f.hintPenalty * this.hints);
  }
  /** % de intentos que encajaron (7 de 7 sin errores = 100) */
  flowPrecision() { const n = this.placed.size + this.errors; return n ? Math.round(100 * this.placed.size / n) : 0; }

  /* -------------------------------------------------------------- velocidad */
  speedPoints() {
    const v = this.cfg.speed;
    return this.flowDone ? v.max * speedFactor(this.flowMs / 1000, v.fastS, v.slowS) : 0;
  }

  /* -------------------------------------------------------------- resumen */
  raw() { return { trivia: this.triviaPoints(), flow: this.flowPoints(), speed: this.speedPoints() }; }
  total() { const r = this.raw(); return roundTo(r.trivia + r.flow + r.speed, this.cfg.decimals); }
  summary() {
    const r = this.raw(), score = this.total(), rk = rankFor(score, this.cfg.ranks);
    const k = Math.pow(10, this.cfg.decimals), parts = apportion([r.trivia * k, r.flow * k, r.speed * k], Math.round(score * k));
    const firstTry = this.slotIds.filter(s => this.placed.has(s) && !this.slotErrors[s]).length;
    return {
      score, maxScore: this.cfg.maxTotal, rank: rk.rank, rankTitle: rk.title, completed: this.flowDone,
      accuracy: Math.round(100 * (this.triviaCorrect() + firstTry) / (this.cfg.trivia.questions + this.slotIds.length)),
      parts: { trivia: parts[0] / k, flow: parts[1] / k, speed: parts[2] / k },
      raw: r,
      trivia: { correct: this.triviaCorrect(), questions: this.cfg.trivia.questions, max: this.cfg.trivia.max, answers: this.answers.map(a => a && { ...a }) },
      flow: {
        max: this.cfg.flow.max, precision: this.flowPrecision(), errors: this.errors, hints: this.hints, placed: this.placed.size, firstTry,
        steps: this.slotIds.length, timeMs: Math.round(this.flowMs), completed: this.flowDone, runs: this.runs,
        slots: this.slotIds.map(s => ({ slot: s, placed: this.placed.has(s), errors: this.slotErrors[s] }))
      },
      speed: { max: this.cfg.speed.max }
    };
  }
}
