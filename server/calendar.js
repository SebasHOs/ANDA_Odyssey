import { FINAL_COUNT } from '../src/finale/questions.js';
import { courses } from './courses.js';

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
    events: [{ id: 'vision', title: courses.vision.title, opens: 0, closes: null, count: courses.vision.questions.length, practice: true }],
    levels: [{ id: 'flow-factory', title: 'Flow Factory', opens: 0, closes: null }]
  };
  const date = new Date(monday + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday) || date.getUTCDay() !== 1 || !date.toISOString().startsWith(monday))
    throw new Error('EVENT_MONDAY debe ser un lunes válido en formato AAAA-MM-DD.');
  const hours = (env.EVENT_OPENINGS || '15:00,15:00,15:00').split(',');
  if ((hours.length !== 3 && hours.length !== 4) || hours.some(h => !/^(15:[0-5]\d|16:00)$/.test(h)))
    throw new Error('Configura las tres aperturas de curso entre las 15:00 y las 16:00.');
  const events = ['vision', 'datos', 'modelos', 'final'].map((id, i) => {
    const course = courses[id];
    const offset = Math.min(i + 1, 3);
    const [hour, minute] = hours[offset-1].split(':').map(Number);
    return { id, title: course.title, count: id === 'final' ? FINAL_COUNT : course.questions.length, opens: instant(monday, offset, hour, minute),
      closes: id === 'final' ? instant(monday, 5, 0) : instant(monday, offset, 22),
      ...(id === 'final' ? { scoringCloses: instant(monday, 4, 0) } : {}) };
  });
  if (env.REHEARSAL === true) events.unshift({
    id: 'apertura', title: courses.apertura.title, count: courses.apertura.questions.length,
    opens: instant(monday, 0, 0), closes: instant(monday, 0, 22)
  });
  const expiresAt = instant(monday, 10, 0);
  // Niveles jugables del mapa. FLOW FACTORY abre el jueves (día 4) a medianoche de la sede y dura hasta el fin de la edición.
  const levels = [{ id: 'flow-factory', title: 'Flow Factory', opens: instant(monday, 3, 0), closes: expiresAt }];
  return { edition: monday, demo: false, expiresAt, events, levels };
}

export function isOpen(event, now) {
  return now >= event.opens && (event.closes === null || now < event.closes);
}
