import { FINAL_WAIT } from '../src/finale/questions.js';
import { courses } from './courses.js';
import { isOpen } from './calendar.js';

export async function finalRun(db, token, now, realNow) {
  const lookup=()=>db.prepare('SELECT slot,clock_minutes,completed_at FROM final_runs WHERE token=?').bind(token).first();
  let run=await lookup();
  if (!run) {
    await db.prepare('INSERT OR IGNORE INTO final_runs(token,slot,clock_minutes) VALUES(?,?,?)')
      .bind(token, crypto.randomUUID(), Math.floor(Math.random() * 144) * 5).run();
    run=await lookup();
  }
  if (run.completed_at === null) {
    // Los últimos intentos también pueden vencer mientras la pestaña está cerrada.
    const last = await db.prepare(`SELECT deadline,choice,points FROM attempts
      WHERE token=? AND event='modelos' AND question=?`).bind(token,courses.modelos.questions.length-1).first();
    if (last && (last.points !== null || last.deadline <= now)) {
      const finished = last.choice === -1 || last.points === null ? Math.min(realNow, realNow + last.deadline-now) : realNow;
      await db.prepare('UPDATE final_runs SET completed_at=? WHERE token=? AND completed_at IS NULL').bind(finished,token).run();
      run.completed_at = (await db.prepare('SELECT completed_at FROM final_runs WHERE token=?').bind(token).first()).completed_at;
    }
  }
  return run;
}

export function accessStatus(run, event, now, realNow) {
  const readyAt = run.completed_at === null ? null : run.completed_at + FINAL_WAIT;
  return { slot:run.slot, completedAt:run.completed_at, readyAt, realNow,
    eligible:isOpen(event,now) && (readyAt === null ? now >= event.scoringCloses : realNow >= readyAt) };
}

