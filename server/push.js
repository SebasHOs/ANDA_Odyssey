import { buildPushPayload } from '@block65/webcrypto-web-push';
import { calendar, isOpen } from './calendar.js';

export function pushReady(env) {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);
}

// Solo proveedores Web Push admitidos. El servidor jamás reenvía a una URL arbitraria.
export function validSubscription(sub) {
  try {
    const u = new URL(sub.endpoint);
    const provider = u.hostname === 'fcm.googleapis.com' || u.hostname.endsWith('.push.apple.com') ||
      u.hostname.endsWith('.notify.windows.com') || u.hostname.endsWith('.push.services.mozilla.com');
    return provider && u.protocol === 'https:' && !u.port && !u.username && !u.password &&
      sub.endpoint.length <= 2048 && /^[\w-]{87}$/.test(sub.keys.p256dh) && /^[\w-]{22}$/.test(sub.keys.auth);
  } catch { return false; }
}

export async function dispatchOpenings(env, now = Date.now(), send = fetch) {
  await env.DB.prepare('DELETE FROM participants WHERE expires <= ?').bind(now).run();
  if (!pushReady(env)) return;
  const schedule = calendar(env);
  const groups = new Map();
  for (const e of schedule.events.filter(e => !e.practice && e.id !== 'final' && isOpen(e, now))) {
    if (!groups.has(e.opens)) groups.set(e.opens, []);
    groups.get(e.opens).push(e);
  }
  let remaining = 10; // lote de envíos por minuto para repartir la carga del piloto
  for (const [opening, events] of groups) {
    if (!remaining) break;
    const { results } = await env.DB.prepare(`SELECT s.endpoint,s.details FROM subscriptions s
      JOIN participants p ON p.token=s.token LEFT JOIN deliveries d ON d.endpoint=s.endpoint AND d.opening=?
      WHERE p.edition=? AND s.since<=? AND (d.sent IS NULL OR (d.sent=0 AND d.retry_after<=?))
      ORDER BY COALESCE(d.retry_after,0),s.endpoint LIMIT ?`).bind(opening,schedule.edition,opening,now,remaining).all();
    remaining -= results.length;
    for (const row of results) {
      const lease = await env.DB.prepare(`INSERT INTO deliveries(endpoint,opening,retry_after) VALUES(?,?,?)
        ON CONFLICT(endpoint,opening) DO UPDATE SET retry_after=excluded.retry_after
        WHERE sent=0 AND retry_after<=?`).bind(row.endpoint, opening, now + 120_000, now).run();
      if (!lease.meta.changes) continue;
      try {
        const data = JSON.stringify({ edition: schedule.edition, opening,
          events: events.map(e => ({ id: e.id, title: e.title, closes: e.closes })) });
        const ttl = Math.max(0, Math.floor((Math.min(...events.map(e => e.closes)) - now) / 1000));
        const payload = await buildPushPayload({ data, options: { ttl } }, JSON.parse(row.details), {
          publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT
        });
        const res = await send(row.endpoint, { ...payload, redirect: 'error' });
        if (res.status === 404 || res.status === 410) {
          await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint=?').bind(row.endpoint).run();
        } else if (res.ok) {
          await env.DB.prepare('UPDATE deliveries SET sent=1 WHERE endpoint=? AND opening=?').bind(row.endpoint, opening).run();
        } else console.warn('Proveedor push respondió', res.status);
      } catch { console.warn('Entrega push pendiente de reintento'); }
    }
  }
}
