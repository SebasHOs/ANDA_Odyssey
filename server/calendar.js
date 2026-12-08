import { FINAL_COUNT } from '../src/finale/questions.js';
import { courses } from './courses.js';
import { ladder } from '../src/services/millionRules.js';

export const timeZone = 'America/Mexico_City';
const day = 86_400_000;
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

// Convierte una fecha civil de la sede a un instante independiente de la zona del navegador.
export function instant(monday, offset, hour, minute = 0) {
  const target = Date.parse(monday + 'T00:00:00Z') + day * offset + (hour * 60 + minute) * 60_000;
  const parts = Object.fromEntries(clock.formatToParts(target).map(p => [p.type, p.value]));
  const local = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return target + (target - local);
}

export function calendar(env) {
  const monday = env.EVENT_MONDAY;
  if (!monday) return {
    edition: 'practica', demo: true, expiresAt: null,
    events: [{ id: 'vision', title: courses.pilot.title, opens: 0, closes: null, count: courses.pilot.questions.length, practice: true }]
  };
  const date = new Date(monday + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday) || date.getUTCDay() !== 1 || !date.toISOString().startsWith(monday))
    throw new Error('EVENT_MONDAY debe ser un lunes válido en formato AAAA-MM-DD.');
  const hours = (env.EVENT_OPENINGS || '15:00,15:00,15:00').split(',');
  if ((hours.length !== 3 && hours.length !== 4) || hours.some(h => !/^(15:[0-5]\d|16:00)$/.test(h)))
    throw new Error('Configura las tres aperturas de curso entre las 15:00 y las 16:00.');
  const events = ['vision', 'datos', 'modelos', 'final'].map((id, i) => {
    const course = courses[id === 'vision' ? 'pilot' : id];
    const offset = Math.min(i + 1, 3);
    const [hour, minute] = hours[offset-1].split(':').map(Number);
    return { id, title: id==='datos' ? 'El Millón de la IA · Mini Oxxo' : course.title, count: id==='datos' ? ladder.length : id === 'final' ? FINAL_COUNT : course.questions.length, opens: instant(monday, offset, hour, minute),
      closes: id === 'final' ? instant(monday, 5, 0) : instant(monday, offset, 22),
      ...(id === 'final' ? { scoringCloses: instant(monday, 4, 0) } : {}) };
  });
  if (env.REHEARSAL === true) events.unshift({
    id: 'apertura', title: courses.apertura.title, count: courses.apertura.questions.length,
    opens: instant(monday, 0, 0), closes: instant(monday, 0, 22)
  });
  const expiresAt = instant(monday, 10, 0);
  const reto01 = { opens:instant(monday,0,15), closes:instant(monday,0,22) };
  return { edition: monday, demo: false, expiresAt, events, reto01 };
}

/** Fecha civil de la sede (AAAA-MM-DD) para un instante. La decide el servidor. */
export function sedeDate(now) {
  const p = Object.fromEntries(clock.formatToParts(now).map((x) => [x.type, x.value]));
  return p.year + '-' + p.month + '-' + p.day;
}

/* Día del evento según el reloj de la sede: 1 el lunes de la inauguración … 5 el viernes.
   Devuelve 0 antes de empezar y se queda en 5 los días posteriores, para que lo que no se
   encontró siga disponible. En la edición de práctica todo está desbloqueado. */
export function eventDay(schedule, now) {
  if (schedule.demo || !schedule.edition) return 5;
  for (let day = 5; day >= 1; day--) if (now >= instant(schedule.edition, day - 1, 0)) return day;
  return 0;
}

export function isOpen(event, now) {
  return now >= event.opens && (event.closes === null || now < event.closes);
}
