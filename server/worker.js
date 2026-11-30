import { calendar, isOpen, timeZone } from './calendar.js';
import { courses } from './courses.js';
import { dispatchOpenings, pushReady, validSubscription } from './push.js';

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', ...headers }
});
function sessionToken(request) {
  return /(?:^|;\s*)anda_session=([\da-f-]{36})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1] || '';
}
async function progress(db, token, event, now) {
  await db.prepare('UPDATE attempts SET points=0,choice=-1 WHERE token=? AND event=? AND points IS NULL AND deadline<=?')
    .bind(token, event.id, now).run();
  const { results } = await db.prepare('SELECT question,choice,deadline,points FROM attempts WHERE token=? AND event=? ORDER BY question')
    .bind(token, event.id).all();
  const questions = courses[event.id].questions;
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

export async function handleApi(request, env, now = Date.now()) {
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
    const schedule = calendar(env);
    if (method === 'GET' && path === '/events') return json({ ...schedule, timeZone, now, rehearsal:env.REHEARSAL === true,
      pushKey: !schedule.demo && now < schedule.expiresAt && pushReady(env) ? env.VAPID_PUBLIC_KEY : null });
    const db = env.DB;
    const token = sessionToken(request);
    const player = token && await db.prepare('SELECT name,email FROM participants WHERE token=? AND edition=? AND expires>?')
      .bind(token,schedule.edition,now).first();
    if (path === '/profile' && method === 'GET') return json({ player: player || null });
    if (path === '/profile' && method === 'POST') {
      if (schedule.expiresAt && now < schedule.expiresAt - 864_000_000) throw new ApiError(409, 'El registro abre el lunes de la inauguración.');
      if (schedule.expiresAt && schedule.expiresAt <= now) throw new ApiError(410, 'El registro de esta edición terminó.');
      const name = String(data.name || '').trim(), email = String(data.email || '').trim();
      if (!name || name.length > 18 || /[<>&]/.test(name) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new ApiError(400, 'Revisa el nombre y el correo.');
      const id = player ? token : crypto.randomUUID();
      const expires = schedule.expiresAt || now + 864_000_000;
      await db.prepare(`INSERT INTO participants(token,edition,name,email,expires) VALUES(?,?,?,?,?)
        ON CONFLICT(token) DO UPDATE SET name=excluded.name,email=excluded.email`).bind(id,schedule.edition,name,email,expires).run();
      const secure = url.protocol === 'https:' ? '; Secure' : '';
      return json({ player: { name,email } }, 200, { 'Set-Cookie': 'anda_session=' + id +
        '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + Math.floor((expires-now)/1000) + secure });
    }
    if (!player) throw new ApiError(401, 'Completa el registro para participar.');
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
    if (method === 'GET' && !match[2]) return json({ now, progress:await progress(db,token,event,now) });
    if (method !== 'POST' || !match[2] || data.edition !== schedule.edition) throw new ApiError(409, 'Actualiza la agenda.');
    const index = data.index, questions = courses[event.id].questions;
    if (!Number.isInteger(index) || !questions[index]) throw new ApiError(400, 'Pregunta inválida.');
    if (match[2] === 'start') {
      if (!isOpen(event,now)) throw new ApiError(409, 'Esta actividad está cerrada.');
      const state = await progress(db,token,event,now);
      if (index === state.done) {
        await db.prepare('INSERT OR IGNORE INTO attempts(token,event,question,deadline) VALUES(?,?,?,?)')
          .bind(token,event.id,index,Math.min(now+60_000,event.closes ?? Infinity)).run();
      }
    } else {
      if (!Number.isInteger(data.choice) || !questions[index][1][data.choice]) throw new ApiError(400, 'Respuesta inválida.');
      const points = event.id !== 'final' && data.choice === questions[index][2] ? 10 : 0;
      if (isOpen(event,now)) await db.prepare(`UPDATE attempts SET choice=?,points=?
        WHERE token=? AND event=? AND question=? AND points IS NULL AND deadline>?`).bind(data.choice,points,token,event.id,index,now).run();
    }
    return json({ now, progress:await progress(db,token,event,now) });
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
