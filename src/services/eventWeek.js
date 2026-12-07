/* Día de la AI WEEK. La semana va de lunes a viernes y el día se decide por la fecha civil
   de la sede (Ciudad de México), no por la del navegador: un jugador conectado desde otra
   zona horaria ve el mismo día que la planta.

   El lunes sale del calendario del servidor (`edition`, que ya es un lunes) y, si todavía no
   ha respondido o la edición es de práctica, se usa la fecha de la AI WEEK 2026. */

export const WEEK_START = '2026-12-07';      // día 01 de la AI WEEK 2026
export const WEEK_DAYS = 5;                  // de lunes a viernes
export const TIME_ZONE = 'America/Mexico_City';

const civil = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
});

/** Fecha civil de la sede en formato AAAA-MM-DD. */
export function sedeDate(now) {
  return civil.format(new Date(now));
}

const MONDAY = /^\d{4}-\d{2}-\d{2}$/;
const midnight = (iso) => Date.parse(iso + 'T00:00:00Z');

/**
 * Día del evento en el instante dado.
 * @param {number} now  milisegundos (idealmente el reloj del servidor)
 * @param {string} [start]  lunes de la edición; si no es una fecha válida se usa la AI WEEK 2026
 * @returns {{ state:'antes'|'durante'|'despues', index:number, label:string, missing:number }}
 *   index 0 antes de empezar · 1..5 durante · 5 después. `missing` son los días que faltan.
 */
export function eventDay(now, start = WEEK_START) {
  const first = MONDAY.test(String(start)) ? start : WEEK_START;
  const diff = Math.round((midnight(sedeDate(now)) - midnight(first)) / 86_400_000);
  if (diff < 0) return { state: 'antes', index: 0, label: '--', missing: -diff };
  if (diff >= WEEK_DAYS) return { state: 'despues', index: WEEK_DAYS, label: String(WEEK_DAYS).padStart(2, '0'), missing: 0 };
  return { state: 'durante', index: diff + 1, label: String(diff + 1).padStart(2, '0'), missing: 0 };
}

/** Texto corto para el marcador del menú. */
export function dayCaption(day) {
  if (day.state === 'antes') return day.missing === 1 ? 'Empieza mañana' : 'Faltan ' + day.missing + ' días';
  if (day.state === 'despues') return 'AI Week finalizada';
  return 'Día de la AI Week';
}
