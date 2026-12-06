import { accessStatus, finalRun } from './finalAccess.js';
import { FINAL_SECONDS, finalQuestions } from '../src/finale/questions.js';
import { calendar, isOpen, timeZone } from './calendar.js';
import { courses } from './courses.js';
import { dispatchOpenings, pushReady, validSubscription } from './push.js';

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', ...headers }
});
function sessionToken(request, name) {
  const cookies = (request.headers.get('Cookie') || '').split(';').map(s => s.trim());
  const token = cookies.find(s => s.startsWith(name+'='))?.slice(name.length+1) || '';
  return /^[\da-f-]{36}$/.test(token) ? token : '';
}
/* Puntos y posición de cada participante de la edición. Los cursos suman puntos y el final
   sólo desempata, igual que en la clasificación de la agenda. Espera (edition, now) y deja
   disponibles las columnas token, name, points, tiebreak y position. */
const STANDINGS = `WITH scores AS (
  SELECT p.token, p.name,
    COALESCE(SUM(CASE WHEN a.event NOT IN ('final','final-agi','apertura') THEN a.points END),0) AS points,
    MAX(COALESCE(SUM(CASE WHEN a.event='final' THEN a.points END),0),
      COALESCE(SUM(CASE WHEN a.event='final-agi' THEN a.points END),0)) AS tiebreak
  FROM participants p LEFT JOIN attempts a ON a.token=p.token
  WHERE p.edition=? AND p.expires>? GROUP BY p.token
), ranked AS (
  SELECT *, RANK() OVER (ORDER BY points DESC,tiebreak DESC) AS position FROM scores
)`;

async function progress(db, token, event, now, questions = courses[event.id].questions) {
  await db.prepare('UPDATE attempts SET points=0,choice=-1 WHERE token=? AND event=? AND points IS NULL AND deadline<=?')
    .bind(token, event.id, now).run();
  const { results } = await db.prepare('SELECT question,choice,deadline,points FROM attempts WHERE token=? AND event=? ORDER BY question')
    .bind(token, event.id).all();
  const done = results.filter(r => r.points !== null);
  const hits = done.filter(r => questions[r.question][2] === r.choice).length;
  const summary = { done: done.length, hits, score: done.reduce((n,r) => n + r.points, 0), perfect: hits === questions.length };
  const active = results.find(r => r.points === null);
  if (active) {
    const [title, options] = questions[active.question];
    summary.question = { index: active.question, title, options, deadline: active.deadline };
  }
  if (done.length) {
    const last = done[done.length - 1];
    const [, options, answer] = questions[last.question];
    summary.last = { index:last.question, correct:answer === last.choice, points:last.points,
      answer:options[answer], expired:last.choice === -1 };
  }
  return summary;
}

export async function handleApi(request, env, now, realNow = now ?? Date.now()) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.slice(4);
    const method = request.method;
    let data = {};
    if (method !== 'GET') {
      if (request.headers.get('Origin') !== url.origin) throw new ApiError(403, 'Origen no permitido.');
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new ApiError(415, 'Se requiere JSON.');
      const raw = await request.text();
      if (raw.length > 6000) throw new ApiError(413, 'Solicitud demasiado grande.');
      try { data = JSON.parse(raw); } catch { throw new ApiError(400, 'JSON inválido.'); }
      if (!data || typeof data !== 'object') throw new ApiError(400, 'Solicitud inválida.');
    }
    now ??= Date.now();
    const schedule = calendar(env);
    if (method === 'GET' && path === '/events') return json({ ...schedule, timeZone, now, rehearsal:env.REHEARSAL === true,
      ...(env.REHEARSAL === true ? { clockRevision: env.clockRevision ?? 0 } : {}),
      pushKey: !schedule.demo && now < schedule.expiresAt && pushReady(env) ? env.VAPID_PUBLIC_KEY : null });
    const db = env.DB;
    const cookieName = env.REHEARSAL === true ? 'anda_sim_session' : 'anda_session';
    const token = sessionToken(request,cookieName);
    const player = token && await db.prepare(`SELECT p.name,p.email,v.character FROM participants p
      LEFT JOIN avatars v ON v.token=p.token WHERE p.token=? AND p.edition=? AND p.expires>?`)
      .bind(token,schedule.edition,now).first();
    if (path === '/profile' && method === 'GET') return json({ player: player || null });
    if (path === '/profile' && method === 'POST') {
      if (schedule.expiresAt && now < schedule.expiresAt - 864_000_000) throw new ApiError(409, 'El registro abre el lunes de la inauguración.');
      if (schedule.expiresAt && schedule.expiresAt <= now) throw new ApiError(410, 'El registro de esta edición terminó.');
      const name = String(data.name || '').trim(), email = String(data.email || '').trim();
      if (!name || name.length > 40 || /[<>&]/.test(name) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new ApiError(400, 'Revisa el nombre, el apellido y el correo.');
      const id = player ? token : crypto.randomUUID();
      const expires = schedule.expiresAt || now + 864_000_000;
      await db.prepare(`INSERT INTO participants(token,edition,name,email,expires) VALUES(?,?,?,?,?)
        ON CONFLICT(token) DO UPDATE SET name=excluded.name,email=excluded.email`).bind(id,schedule.edition,name,email,expires).run();
      const secure = url.protocol === 'https:' ? '; Secure' : '';
      return json({ player: { name,email } }, 200, { 'Set-Cookie': cookieName + '=' + id +
        '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + Math.floor((expires-now)/1000) + secure });
    }
    if (!player) throw new ApiError(401, 'Completa el registro para participar.');
    if (path === '/final-access' && method === 'GET') {
      const event = schedule.events.find(e => e.id === 'final');
      if (!event) throw new ApiError(404, 'Esta edición no tiene final.');
      return json(accessStatus(await finalRun(db,token,now,realNow),event,now,realNow));
    }
    if (path === '/character' && method === 'POST') {
      const character = String(data.character || '').trim();
      if (!/^[a-z][a-z0-9-]{0,23}$/.test(character)) throw new ApiError(400, 'Personaje no válido.');
      await db.prepare(`INSERT INTO avatars(token,character) VALUES(?,?)
        ON CONFLICT(token) DO UPDATE SET character=excluded.character`).bind(token,character).run();
      return json({ character });
    }
    if (path === '/leaderboard' && method === 'GET') {
      const top = Math.min(50, Math.max(3, Number(url.searchParams.get('top')) || 20));
      const { results } = await db.prepare(`${STANDINGS}
        SELECT r.position,r.name,r.points,r.tiebreak,v.character,(r.token=?) AS self
        FROM ranked r LEFT JOIN avatars v ON v.token=r.token
        ORDER BY r.position,r.name LIMIT ?`).bind(schedule.edition,now,token,top).all();
      // Si el jugador queda fuera del corte, su fila se envía aparte para poder resaltarla.
      const mine = results.find(r => r.self)
        || await db.prepare(`${STANDINGS}
          SELECT r.position,r.name,r.points,r.tiebreak,v.character,1 AS self
          FROM ranked r LEFT JOIN avatars v ON v.token=r.token WHERE r.token=?`).bind(schedule.edition,now,token).first();
      return json({ edition:schedule.edition, now, top:results, mine: mine || null });
    }
    if (path === '/standing' && method === 'GET') {
      const standing = await db.prepare(`${STANDINGS} SELECT position,points,tiebreak FROM ranked WHERE token=?`)
        .bind(schedule.edition,now,token).first();
      return json(standing);
    }
    if (path === '/subscription/status' && method === 'POST') {
      const current = await db.prepare('SELECT 1 AS active FROM subscriptions WHERE token=? AND endpoint=?')
        .bind(token,String(data.endpoint)).first();
      return json({ enabled:Boolean(current) });
    }
    if (path === '/subscription' && method === 'POST') {
      if (!pushReady(env) || schedule.demo) throw new ApiError(409, 'Los avisos externos requieren un calendario y claves Web Push.');
      if (!validSubscription(data)) throw new ApiError(400, 'Suscripción de navegador inválida.');
      const result = await db.prepare(`INSERT INTO subscriptions(endpoint,token,details,since) VALUES(?,?,?,?)
        ON CONFLICT(endpoint) DO UPDATE SET details=excluded.details WHERE subscriptions.token=excluded.token`)
        .bind(data.endpoint,token,JSON.stringify({endpoint:data.endpoint,keys:data.keys}),now).run();
      if (!result.meta.changes) throw new ApiError(409, 'Renueva la suscripción en este dispositivo.');
      return json({ enabled:true });
    }
    if (path === '/subscription' && method === 'DELETE') {
      await db.prepare('DELETE FROM subscriptions WHERE endpoint=? AND token=?').bind(String(data.endpoint),token).run();
      return json({ enabled:false });
    }
    const match = /^\/events\/([a-z]+)(?:\/(start|answer))?$/.exec(path);
    const event = match && schedule.events.find(e => e.id === match[1]);
    if (!event) throw new ApiError(404, 'Actividad no disponible en esta edición.');
    const isFinal = event.id === 'final';
    const run = isFinal && await finalRun(db,token,now,realNow);
    if (isFinal && !accessStatus(run,event,now,realNow).eligible) throw new ApiError(409, 'El final todavía no está disponible o ya cerró.');
    const attemptEvent = isFinal ? {...event,id:'final-agi'} : event;
    const questions = isFinal ? finalQuestions(run.clock_minutes) : courses[event.id].questions;
    const result = async () => {
      const state = await progress(db,token,attemptEvent,now,questions);
      if (isFinal && state.question?.index === 3) state.question.clockMinutes = run.clock_minutes;
      if (event.id === 'modelos' && state.done === questions.length) {
        const finale = schedule.events.find(e => e.id === 'final');
        if (finale) state.finale = accessStatus(await finalRun(db,token,now,realNow),finale,now,realNow);
      }
      return json({now,progress:state});
    };
    if (method === 'GET' && !match[2]) return await result();
    if (method !== 'POST' || !match[2] || data.edition !== schedule.edition) throw new ApiError(409, 'Actualiza la agenda.');
    const index = data.index;
    if (!Number.isInteger(index) || !questions[index]) throw new ApiError(400, 'Pregunta inválida.');
    if (match[2] === 'start') {
      if (!isOpen(event,now)) throw new ApiError(409, 'Esta actividad está cerrada.');
      const state = await progress(db,token,attemptEvent,now,questions);
      if (index === state.done) {
        await db.prepare('INSERT OR IGNORE INTO attempts(token,event,question,deadline) VALUES(?,?,?,?)')
          .bind(token,attemptEvent.id,index,Math.min(now+(isFinal ? FINAL_SECONDS[index] : 60)*1000,event.closes ?? Infinity)).run();
      }
    } else {
      if (!Number.isInteger(data.choice) || !questions[index][1][data.choice]) throw new ApiError(400, 'Respuesta inválida.');
      let points = 0;
      if (data.choice === questions[index][2] && event.id !== 'apertura') {
        points = event.id === 'final' ? Number(now < event.scoringCloses) : 10;
      }
      if (isOpen(event,now)) await db.prepare(`UPDATE attempts SET choice=?,points=?
        WHERE token=? AND event=? AND question=? AND points IS NULL AND deadline>?`).bind(data.choice,points,token,attemptEvent.id,index,now).run();
    }
    return await result();
  } catch (err) {
    if (!err.status) console.error('Error de API del evento', err.name);
    return json({ error:err.status ? err.message : 'Servicio temporalmente no disponible.' }, err.status || 503);
  }
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname.startsWith('/api/')) return handleApi(request,env);
    return env.ASSETS.fetch(request);
  },
  scheduled(_event,env,ctx) { ctx.waitUntil(dispatchOpenings(env)); }
};
