export const COURSE_MS = 20_000;
export const GRACE_MS = 10_000;
export const RAW_MAX = 200;
export const COURSE_MAX = { datos: 7000, millon: 7000, modelos: 6900 };

// La primera partida conserva sus puntos originales. Se redondea una vez por curso.
export function courseScore(event, raw, count) {
  return COURSE_MAX[event] ? Math.round(raw * COURSE_MAX[event] / (count * RAW_MAX)) : raw;
}

export function coursePoints(correct, elapsed) {
  if (!correct || elapsed >= COURSE_MS) return 0;
  return 100 + Math.round(100 * (1 - Math.max(0, elapsed) / COURSE_MS));
}

export function playerName(value) {
  const name = typeof value === 'string' ? value.normalize('NFC').trim().replace(/ +/g, ' ') : '';
  return name.length <= 40 && /^[\p{L}\p{N}]+(?: [\p{L}\p{N}]+)*$/u.test(name) ? name : '';
}
