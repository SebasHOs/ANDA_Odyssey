import { plantAccess, sessionToken } from './plantAccess.js';
export { PlantRoom } from './plantRoom.js';
import { accessStatus, finalRun } from './finalAccess.js';
import { FINAL_SECONDS, finalQuestions } from '../src/finale/questions.js';
import { calendar, eventDay, isOpen, sedeDate, timeZone } from './calendar.js';
import { courses } from './courses.js';
import { dispatchOpenings, pushReady, validSubscription } from './push.js';

import { RETO01, STATIONS, byStation, publicStation, realChoice, scoreOf } from './reto01.js';
import { DAILY_MAX, EGG_FAST, EGG_SLOW, FAST_MS, TOTAL_MAX, eggById } from '../src/challenges/eggs/catalog.js';
import { SCORING as TOUCH } from '../src/levels/touch-point/js/config.js';
import { speedFactor } from '../src/levels/touch-point/js/scoring.js';
import { millionRound, practiceDeck } from './millionGame.js';
import { aidFor } from '../src/services/millionRules.js';
import { COURSE_MS, GRACE_MS, RAW_MAX, COURSE_MAX, coursePoints, courseScore, playerName } from '../src/services/courseRules.js';

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', ...headers }
});
/* Puntos y posición de cada participante de la edición. Los cursos y Flow Factory suman
   puntos y el final sólo desempata, igual que en la clasificación de la agenda. Espera
   (edition, now) y deja disponibles token, name, points, tiebreak y position. */
const STANDINGS = `WITH entrants AS (
  SELECT token,name FROM participants WHERE edition=? AND expires>?
), course_totals AS (
  SELECT a.token,a.event,SUM(a.points) AS raw
  FROM entrants p JOIN attempts a ON a.token=p.token GROUP BY a.token,a.event
), credited AS (
  SELECT t.token,t.event,CASE t.event
    WHEN 'modelos' THEN ROUND(t.raw * ${COURSE_MAX.modelos}.0 / ${RAW_MAX * courses.modelos.questions.length})
    WHEN 'datos' THEN ROUND(t.raw * ${COURSE_MAX.datos}.0 / ${RAW_MAX * courses.datos.questions.length})
    WHEN 'millon' THEN ROUND(t.raw * ${COURSE_MAX.millon}.0 / (${RAW_MAX} * json_array_length(r.deck)))
    ELSE t.raw END AS points
  FROM course_totals t LEFT JOIN course_rounds r ON t.event='millon' AND r.token=t.token AND r.event=t.event
), scores AS (
  SELECT p.token, p.name,
    COALESCE(SUM(CASE WHEN a.event NOT IN ('final','final-agi','apertura','pilot-practice') THEN a.points END),0)
      + COALESCE((SELECT points FROM touch_runs WHERE token=p.token),0)
      + COALESCE((SELECT points FROM reto01_runs WHERE token=p.token),0)
      + COALESCE((SELECT SUM(points) FROM egg_finds WHERE token=p.token),0) AS points,
    MAX(COALESCE(SUM(CASE WHEN a.event='final' THEN a.points END),0),
      COALESCE(SUM(CASE WHEN a.event='final-agi' THEN a.points END),0)) AS tiebreak
  FROM entrants p LEFT JOIN credited a ON a.token=p.token GROUP BY p.token
), ranked AS (
  SELECT *, RANK() OVER (ORDER BY points DESC,tiebreak DESC) AS position FROM scores
)`;

/* Rehace la puntuación de Touch Point a partir de los datos crudos de la partida, con las
   mismas fórmulas que el nivel (trivia 25 + flujo 50 + velocidad 25). El cliente nunca
   decide su nota: aquí sólo se aceptan aciertos, errores, pistas y tiempos, y se recalcula.
   Devuelve el entero que se guarda, igual escala que tenía Flow Factory. */
function touchScore(data) {
  const t=TOUCH.trivia, f=TOUCH.flow, v=TOUCH.speed;
  const answers=data?.trivia?.answers, flow=data?.flow;
  if(!Array.isArray(answers) || answers.length!==t.questions) throw new ApiError(400,'Faltan respuestas de la trivia.');
  let trivia=0, correct=0;
  for(const a of answers) {
    if(a===null || a===undefined) continue;                       // pregunta sin responder
    if(typeof a.correct!=='boolean' || !Number.isFinite(a.seconds) || a.seconds<0) throw new ApiError(400,'Respuesta inválida.');
    if(a.correct) { correct++; trivia+=t.correct+t.speed*speedFactor(a.seconds,t.fastS,t.slowS); }
  }
  if(!flow || !Array.isArray(flow.slots) || flow.slots.length!==f.steps) throw new ApiError(400,'Faltan los peldaños del flujo.');
  const placed=flow.slots.filter(s=>s && s.placed===true).length;
  if(!Number.isInteger(flow.errors) || flow.errors<0 || !Number.isInteger(flow.hints) || flow.hints<0 ||
    !Number.isSafeInteger(flow.timeMs) || flow.timeMs<0) throw new ApiError(400,'Resultado del flujo inválido.');
  const done=placed===f.steps && flow.completed===true;
  const points=Math.max(0,f.max*placed/f.steps-f.errorPenalty*flow.errors-f.hintPenalty*flow.hints);
  const speed=done ? v.max*speedFactor(flow.timeMs/1000,v.fastS,v.slowS) : 0;
  return { points: Math.round(trivia+points+speed), hits: correct+placed, elapsed: flow.timeMs };
}

async function progress(db, token, event, now, questions = courses[event.id].questions, requestedIndex) {
  await db.prepare('UPDATE attempts SET points=0,choice=-1 WHERE token=? AND event=? AND points IS NULL AND deadline<=? AND NOT EXISTS (SELECT 1 FROM course_rounds r WHERE r.token=attempts.token AND r.event=attempts.event AND r.retired=1)')
    .bind(token, event.id, now).run();
  const { results } = await db.prepare('SELECT question,choice,deadline,points,started_at,paused,elapsed_ms FROM attempts WHERE token=? AND event=? ORDER BY COALESCE(started_at,deadline),question')
    .bind(token, event.id).all();
  const done = results.filter(r => r.points !== null);
  const hits = done.filter(r => questions[r.question][2] === r.choice).length;
  const score = raw => courseScore(event.id, raw, questions.length);
  const summary = { done: done.length, hits, score: score(done.reduce((n,r) => n + r.points, 0)), perfect: hits === questions.length };
  if (['pilot','copilot','vision','pilot-practice'].includes(event.id)) summary.completed = done.map(r=>r.question);
  const active = results.find(r => r.points === null);
  if (active) {
    const [title, options] = questions[active.question];
    summary.question = { index: active.question, title, options, deadline: active.deadline, paused:Boolean(active.paused), startedAt:active.started_at, selected:active.choice };
  }
  if (done.length) {
    const last = done.find(r=>r.question===requestedIndex) || done[done.length - 1];
    const [, options, answer] = questions[last.question];
    const before = done.reduce((sum,r) => sum + (r.question < last.question ? r.points : 0), 0);
    summary.last = { index:last.question, correct:answer === last.choice, points:score(before + last.points) - score(before),
      answer:options[answer], expired:last.choice === -1 };
    if (questions[last.question][3]) summary.last.explanation = questions[last.question][3];
  }
  summary.total=questions.length;
  summary.finished=done.length===questions.length;
  if (event.id==='millon') {
    const row=await db.prepare("SELECT aids,retired FROM course_rounds WHERE token=? AND event='millon'").bind(token).first();
    summary.million=true;
    summary.aids=JSON.parse(row.aids);
    summary.retired=Boolean(row.retired);
    summary.finished=summary.finished || summary.retired || hits<done.length;
    if (summary.finished) delete summary.question;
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
      const name = playerName(data.name), email = String(data.email || '').trim();
      if (!name || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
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
    if (path === '/navigation' && method === 'GET') {
      // Consultar el objetivo nunca inicia un reloj ni sortea un mazo.
      const { results } = await db.prepare(`SELECT a.event,COUNT(CASE WHEN a.points IS NOT NULL OR a.deadline<=?2 THEN 1 END) AS done,
          MIN(COALESCE(a.points,CASE WHEN a.deadline<=?2 THEN 0 END)) AS lowest,
          json_array_length(r.deck) AS total,r.retired FROM attempts a
          LEFT JOIN course_rounds r ON r.token=a.token AND r.event=a.event
          WHERE a.token=?1 GROUP BY a.event
        UNION ALL SELECT 'reto01',1,NULL,1,0 FROM reto01_runs WHERE token=?1 AND finished_at IS NOT NULL
        UNION ALL SELECT 'touch',1,NULL,1,0 FROM touch_runs WHERE token=?1 AND points IS NOT NULL`).bind(token,now).all();
      const finished = [];
      for (const row of results) {
        if (row.event === 'millon') {
          if (row.retired || row.lowest === 0 || row.done === row.total) finished.push('datos');
        } else if (['touch','reto01'].includes(row.event)) finished.push(row.event);
        else if (['vision','copilot','pilot','datos','modelos'].includes(row.event) &&
                 row.done === courses[row.event].questions.length) {
          finished.push(['datos','modelos'].includes(row.event) ? row.event : 'vision');
        }
      }
      return json({finished});
    }
    /* ---------------------------------------------------- Easter eggs ----------
       Los puntos de cada secreto los decide el servidor, igual que el día del evento, la
       fecha con la que se cuenta el límite diario y el cronómetro de la ventana rápida:
       el navegador no participa en ninguna de las cuatro cosas. El alta es una sola
       sentencia con todas las condiciones dentro, así que repetirla —por recarga, por dos
       pestañas o por dos dispositivos— no inserta un segundo renglón ni vuelve a pagar. */
    if (path === '/eggs' || path === '/eggs/claim') {
      const today = sedeDate(now);
      const day = eventDay(schedule, now);
      /* Primer contacto del jugador con los secretos ese día: arranca la ventana de dos
         minutos. Sólo cuenta la primera vez; recargar no la reinicia. */
      await db.prepare('INSERT OR IGNORE INTO egg_days(token,day,started_at) VALUES(?,?,?)').bind(token, today, now).run();
      const opened = (await db.prepare('SELECT started_at FROM egg_days WHERE token=? AND day=?').bind(token, today).first())?.started_at ?? now;
      const fast = now - opened <= FAST_MS;
      const state = async (extra = {}) => {
        const { results } = await db.prepare('SELECT egg,day,found_at,points FROM egg_finds WHERE token=? ORDER BY found_at').bind(token).all();
        const daily = results.filter((r) => r.day === today).length;
        return json({
          day, today, dailyMax: DAILY_MAX, totalMax: TOTAL_MAX,
          fast, fastPoints: EGG_FAST, slowPoints: EGG_SLOW, fastLeft: Math.max(0, opened + FAST_MS - now),
          daily, total: results.length, points: results.reduce((n, r) => n + r.points, 0),
          found: results.map((r) => ({ id: r.egg, day: r.day, at: r.found_at, points: r.points })),
          ...extra
        });
      };
      if (path === '/eggs') {
        if (method !== 'GET') throw new ApiError(405, 'Método no permitido.');
        return state();
      }
      if (method !== 'POST') throw new ApiError(405, 'Método no permitido.');
      const egg = eggById(String(data.id || ''));
      if (!egg) throw new ApiError(400, 'Ese secreto no existe.');
      if (egg.day > day) return state({ ok: false, reason: 'locked', id: egg.id });
      const inserted = await db.prepare(`INSERT INTO egg_finds(token,egg,day,found_at,points)
        SELECT ?1,?2,?3,?4,?5
        WHERE NOT EXISTS (SELECT 1 FROM egg_finds WHERE token=?1 AND egg=?2)
          AND (SELECT COUNT(*) FROM egg_finds WHERE token=?1 AND day=?3) < ?6
          AND (SELECT COUNT(*) FROM egg_finds WHERE token=?1) < ?7`)
        .bind(token, egg.id, today, now, fast ? EGG_FAST : EGG_SLOW, DAILY_MAX, TOTAL_MAX).run();
      const added = Number(inserted.meta?.changes ?? inserted.changes ?? 0) > 0;
      // `awarded` es lo que pagó este hallazgo; `points` sigue siendo el total del jugador.
      if (added) return state({ ok: true, id: egg.id, awarded: fast ? EGG_FAST : EGG_SLOW, fast });
      const mine = await db.prepare('SELECT 1 FROM egg_finds WHERE token=? AND egg=?').bind(token, egg.id).first();
      return state({ ok: false, id: egg.id, reason: mine ? 'already' : 'limit' });
    }
    if (path.startsWith('/reto01/')) {
      if (method!=='POST') throw new ApiError(405,'Método no permitido.');
      const run=async()=>{
        await db.prepare('INSERT OR IGNORE INTO reto01_runs(token,started_at) VALUES(?,?)').bind(token,now).run();
        return db.prepare('SELECT started_at,answers,points,badge,finished_at FROM reto01_runs WHERE token=?').bind(token).first();
      };
      const state=(row)=>{
        const answers=JSON.parse(row.answers);
        const {hits}=scoreOf(answers);
        return { startedAt:row.started_at, points:row.points, hits, badge:Boolean(row.badge),
          finishedAt:row.finished_at, total:RETO01.maxTotal, perStation:RETO01.perStation,
          // Sólo se devuelve si acertó, nunca cuál era la correcta de las no respondidas.
          done:Object.fromEntries(STATIONS.filter(s=>s.id in answers).map(s=>[s.id,answers[s.id]===s.answer])),
          stations:STATIONS.map(s=>publicStation(token,s)) };
      };
      if (path==='/reto01/start') return json(state(await run()));
      if (path==='/reto01/badge') {
        const row=await run();
        if(!row.badge) await db.prepare('UPDATE reto01_runs SET badge=1 WHERE token=?').bind(token).run();
        return json({ badge:true, first:!row.badge });
      }
      if (path==='/reto01/answer') {
        const station=byStation(String(data.station||''));
        if(!station || !Number.isInteger(data.choice) || data.choice<0 || data.choice>=station.options.length)
          throw new ApiError(400,'Respuesta inválida.');
        const row=await run();
        const answers=JSON.parse(row.answers);
        // Sólo cuenta la primera respuesta: repetir la estación no vuelve a sumar.
        const already=station.id in answers;
        if(!already) {
          answers[station.id]=realChoice(token,station,data.choice);
          const {points}=scoreOf(answers);
          const complete=STATIONS.every(s=>s.id in answers);
          await db.prepare('UPDATE reto01_runs SET answers=?,points=?,finished_at=COALESCE(finished_at,?) WHERE token=?')
            .bind(JSON.stringify(answers),points,complete?now:null,token).run();
        }
        const fresh=await db.prepare('SELECT started_at,answers,points,badge,finished_at FROM reto01_runs WHERE token=?').bind(token).first();
        return json({ ...state(fresh), already, correct:JSON.parse(fresh.answers)[station.id]===station.answer,
          why:station.why, answer:station.options[station.answer] });
      }
      throw new ApiError(404,'Acción desconocida del reto.');
    }
    if (path==='/touch/start' || path==='/touch/finish') {
      const thursday=schedule.events.find(e=>e.id==='modelos');
      if(method!=='POST' || data.edition!==schedule.edition || !thursday || !isOpen(thursday,now)) throw new ApiError(409,'Touch Point está cerrado.');
      const get=()=>db.prepare('SELECT started_at,points,hits FROM touch_runs WHERE token=?').bind(token).first();
      if(path==='/touch/start') {
        await db.prepare('INSERT OR IGNORE INTO touch_runs(token,started_at) VALUES(?,?)').bind(token,now).run();
        return json({official:(await get()).points});
      }
      const saved=await get();
      if(!saved) throw new ApiError(409,'Entra a Touch Point desde la planta.');
      if(saved.points!==null) return json({official:saved.points,hits:saved.hits});
      const {points,hits,elapsed}=touchScore(data);
      if(elapsed>now-saved.started_at+2000) throw new ApiError(400,'Tiempo de partida inválido.');
      await db.prepare('UPDATE touch_runs SET points=?,hits=? WHERE token=? AND points IS NULL').bind(points,hits,token).run();
      const first=await get();
      return json({official:first.points,hits:first.hits});
    }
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
    const match = /^\/events\/([a-z]+)(?:\/(start|answer|pause|review|help|retire|pick))?$/.exec(path);
    const event = match && schedule.events.find(e => e.id === match[1]);
    if (!event) throw new ApiError(404, 'Actividad no disponible en esta edición.');
    const isFinal = event.id === 'final';
    const run = isFinal && await finalRun(db,token,now,realNow);
    if (isFinal && !accessStatus(run,event,now,realNow).eligible) throw new ApiError(409, 'El final todavía no está disponible o ya cerró.');
    let attemptEvent = event;
    const practice=event.id==='vision' && url.searchParams.get('practica')==='1';
    if (practice) {
      if (env.REHEARSAL!==true) throw new ApiError(404,'Actividad no disponible.');
      attemptEvent={...event,id:'pilot-practice'};
    } else if (event.id === 'vision') {
      const previous = await db.prepare("SELECT event FROM attempts WHERE token=? AND event IN ('vision','copilot') ORDER BY event DESC LIMIT 1").bind(token).first();
      attemptEvent = {...event,id:previous?.event || 'pilot'};
    } else if (event.id==='datos') {
      const legacy=await db.prepare("SELECT 1 AS active FROM attempts WHERE token=? AND event='datos' LIMIT 1").bind(token).first();
      if (!legacy) attemptEvent={...event,id:'millon'};
    } else if (isFinal) attemptEvent = {...event,id:'final-agi'};
    const questions = isFinal ? finalQuestions(run.clock_minutes) : attemptEvent.id==='millon' ? await millionRound(db,token) : courses[attemptEvent.id].questions;
    const result = async () => {
      const requested=method==='POST' ? data.index : Number(url.searchParams.get('index') ?? -1);
      const state = await progress(db,token,attemptEvent,now,questions,requested);
      if (isFinal && state.question?.index === 3) state.question.clockMinutes = run.clock_minutes;
      if (event.id === 'modelos' && state.done === questions.length) {
        const finale = schedule.events.find(e => e.id === 'final');
        if (finale) state.finale = accessStatus(await finalRun(db,token,now,realNow),finale,now,realNow);
      }
      return json({now,progress:state});
    };
    if (match[2] === 'review' && !isFinal && method === 'GET') {
      const state=await progress(db,token,attemptEvent,now,questions);
      if (state.done !== questions.length && !state.finished) throw new ApiError(409,'Termina tu primera partida.');
      if (!isOpen(event,now)) throw new ApiError(409,'La actividad ya cerró.');
      return json({questions:state.million ? practiceDeck() : questions,million:Boolean(state.million),now,closes:event.closes});
    }
    if (isFinal && match[2] && !['start','answer'].includes(match[2])) throw new ApiError(404,'Acción no disponible.');
    if (method === 'GET' && !match[2]) return await result();
    if (method !== 'POST' || !match[2] || data.edition !== schedule.edition) throw new ApiError(409, 'Actualiza la agenda.');
    const index = data.index;
    if (!Number.isInteger(index) || !questions[index]) throw new ApiError(400, 'Pregunta inválida.');
    if (match[2] === 'start') {
      if (!isOpen(event,now)) throw new ApiError(409, 'Esta actividad está cerrada.');
      const state = await progress(db,token,attemptEvent,now,questions);
      if (!state.finished && (event.id==='vision' || index === state.done)) {
        const duration = isFinal ? FINAL_SECONDS[index]*1000 : COURSE_MS;
        if (!isFinal) await db.prepare(`UPDATE attempts SET paused=0,started_at=?,deadline=MIN(?-elapsed_ms,?)
          WHERE token=? AND event=? AND question=? AND paused=1 AND points IS NULL`)
          .bind(now,now+duration,event.closes ?? Number.MAX_SAFE_INTEGER,token,attemptEvent.id,index).run();
        await db.prepare(`INSERT OR IGNORE INTO attempts(token,event,question,deadline,started_at)
          SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM attempts WHERE token=? AND event=? AND points IS NULL)`)
          .bind(token,attemptEvent.id,index,Math.min(now+duration,event.closes ?? Infinity),now,token,attemptEvent.id).run();
      }
    } else if(match[2]==='pick') {
      if(attemptEvent.id!=='millon' || !Number.isInteger(data.choice) || !questions[index][1][data.choice]) throw new ApiError(400,'Selección inválida.');
      if(isOpen(event,now)) await db.prepare('UPDATE attempts SET choice=? WHERE token=? AND event=? AND question=? AND points IS NULL AND paused=0 AND deadline>?')
        .bind(data.choice,token,attemptEvent.id,index,now).run();
    } else if (['help','retire'].includes(match[2])) {
      if (attemptEvent.id!=='millon' || !isOpen(event,now)) throw new ApiError(409,'Actividad no disponible.');
      const state=await progress(db,token,attemptEvent,now,questions);
      if (state.finished || state.question?.index!==index || state.question.paused) return await result();
      if (match[2]==='retire') {
        if (!state.hits) throw new ApiError(409,'Resuelve el primer peldaño para retirarte.');
        await db.prepare(`UPDATE course_rounds SET retired=1 WHERE token=? AND event='millon'
          AND EXISTS(SELECT 1 FROM attempts WHERE token=? AND event='millon' AND question=? AND points IS NULL AND deadline>?)`)
          .bind(token,token,index,now).run();
      } else {
        const kind=data.kind;
        if (!['fifty','call','aud'].includes(kind)) throw new ApiError(400,'Comodín inválido.');
        const aid=aidFor(kind,questions[index],state.aids,index);
        await db.prepare(`UPDATE course_rounds SET aids=json_set(aids,?,json(?)) WHERE token=? AND event='millon'
          AND retired=0 AND json_extract(aids,?) IS NULL`).bind('$.'+kind,JSON.stringify(aid),token,'$.'+kind).run();
      }
    } else if (match[2] === 'pause') {
      if (Number.isSafeInteger(data.startedAt)) await db.prepare(`UPDATE attempts SET paused=1,
        elapsed_ms=elapsed_ms+MAX(0,?-started_at),deadline=? WHERE token=? AND event=? AND question=?
        AND started_at=? AND paused=0 AND choice IS NULL AND points IS NULL AND deadline>? AND elapsed_ms+MAX(0,?-started_at)<?`)
        .bind(now,event.closes ?? Number.MAX_SAFE_INTEGER,token,attemptEvent.id,index,data.startedAt,now,now,GRACE_MS).run();
    } else if (match[2] === 'answer') {
      if (!Number.isInteger(data.choice) || !questions[index][1][data.choice]) throw new ApiError(400, 'Respuesta inválida.');
      const attempt=await db.prepare('SELECT started_at,elapsed_ms FROM attempts WHERE token=? AND event=? AND question=? AND paused=0 AND points IS NULL').bind(token,attemptEvent.id,index).first();
      if (attempt && isOpen(event,now)) {
        const correct=data.choice === questions[index][2];
        const elapsed=attempt.started_at===null ? COURSE_MS-1 : attempt.elapsed_ms+now-attempt.started_at;
        const points=isFinal ? Number(correct && now < event.scoringCloses) : coursePoints(correct,elapsed);
        await db.prepare(`UPDATE attempts SET choice=?,points=? WHERE token=? AND event=? AND question=?
          AND points IS NULL AND paused=0 AND started_at IS ? AND deadline>?
          AND NOT EXISTS (SELECT 1 FROM course_rounds r WHERE r.token=attempts.token AND r.event=attempts.event AND r.retired=1)`)
          .bind(data.choice,points,token,attemptEvent.id,index,attempt.started_at,now).run();
      }
    }
    return await result();
  } catch (err) {
    if (!err.status) console.error('Error de API del evento', err.name);
    return json({ error:err.status ? err.message : 'Servicio temporalmente no disponible.' }, err.status || 503);
  }
}

export default {
  async fetch(request, env) {
    if(new URL(request.url).pathname==='/api/planta') {
      const access=await plantAccess(request,env);
      if(access instanceof Response) return access;
      const room=env.PLANT_ROOM.get(env.PLANT_ROOM.idFromName(access.edition));
      return room.fetch('https://plant.internal/',{headers:{Upgrade:'websocket',
        'X-Plant-Player':encodeURIComponent(JSON.stringify(access))}});
    }
    if (new URL(request.url).pathname.startsWith('/api/')) return handleApi(request,env);
    return env.ASSETS.fetch(request);
  },
  scheduled(_event,env,ctx) { ctx.waitUntil(dispatchOpenings(env)); }
};
