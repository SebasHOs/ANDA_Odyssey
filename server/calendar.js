import { FINAL_COUNT } from '../src/finale/questions.js';
import { courses } from './courses.js';
import { ladder } from '../src/services/millionRules.js';

export const timeZone = 'America/Mexico_City';
const missions = ['Misión 1', 'Misión 2', 'Misión 3'];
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
    events: [{ id: 'vision', title: missions[0], opens: 0, closes: null, count: courses.pilot.questions.length, practice: true }]
  };
  const date = new Date(monday + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday) || date.getUTCDay() !== 1 || !date.toISOString().startsWith(monday))
    throw new Error('EVENT_MONDAY debe ser un lunes válido en formato AAAA-MM-DD.');
  const hours = (env.EVENT_OPENINGS || '15:00,11:00,17:00').split(',').map(h => h.trim());
  if ((hours.length !== 3 && hours.length !== 4) || hours.some(h => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h)))
    throw new Error('Configura las aperturas de martes, miércoles y jueves en formato HH:MM.');
  const program = [
    { title:'Inauguración', starts:instant(monday,0,15), ends:instant(monday,0,16) },
    ...[13,9,14].map((start,i) => {
      const [hour,minute] = hours[i].split(':').map(Number);
      const starts = instant(monday,i+1,start), ends = instant(monday,i+1,hour,minute);
      if (ends <= starts || ends >= instant(monday,i+1,22))
        throw new Error('La dinámica debe abrir después del inicio del curso y antes de las 22:00.');
      return { title:missions[i], starts, ends };
    }),
    { title:'Ceremonia de cierre', starts:instant(monday,4,14), ends:instant(monday,4,15), tentative:true }
  ];
  const events = ['vision', 'datos', 'modelos', 'final'].map((id, i) => {
    const course = courses[id === 'vision' ? 'pilot' : id];
    const offset = Math.min(i + 1, 3);
    return { id, title: id==='final' ? course.title : missions[i], count: id==='datos' ? ladder.length : id === 'final' ? FINAL_COUNT : course.questions.length, opens: program[offset].ends,
      closes: id === 'final' ? instant(monday, 5, 0) : instant(monday, offset, 22),
      ...(id === 'final' ? { scoringCloses: instant(monday, 4, 0) } : {}) };
  });
  if (env.REHEARSAL === true) events.unshift({
    id: 'apertura', title: courses.apertura.title, count: courses.apertura.questions.length,
    opens: program[0].starts, closes: instant(monday, 0, 22)
  });
  const reto01 = { opens:program[0].starts, closes:instant(monday,0,22) };
  return { edition: monday, demo: false, weekStart:instant(monday,0,0), expiresAt: instant(monday, 10, 0), program, events, reto01 };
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
