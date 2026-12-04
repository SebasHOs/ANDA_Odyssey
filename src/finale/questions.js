/* Test AGI. Lo comparten el navegador (modo prueba) y el servidor (partida real).

   Regla: el jugador intenta pasar por IA. Acierta la respuesta fría, literal y lógica.
   Falla la que siente algo o duda. Cada fila es [pregunta, opciones, índice correcto]. */
export const FINAL_WAIT = 15 * 60_000;
export const FINAL_COUNT = 5;
/* Segundos por pregunta. Desde la tercera el tiempo se acorta: las manos ya están sobre el jugador. */
export const FINAL_SECONDS = [60, 60, 25, 20, 18];

export function clockLabel(minutes) {
  const t = (minutes + 720) % 720;
  return (Math.floor(t / 60) || 12) + ':' + String(t % 60).padStart(2, '0');
}

/** Hora correcta y tres distractores cercanos: manecillas invertidas, ±5 minutos y una hora de más. */
export function clockOptions(minutes) {
  const swapped = Math.floor(minutes % 60 / 5) * 60 + Math.round(minutes / 12 / 5) * 5 % 60;
  const wrong = [];
  for (const t of [swapped, minutes + 5, minutes - 5, minutes + 60, minutes - 60]) {
    const label = clockLabel(t);
    if (label !== clockLabel(minutes) && !wrong.includes(label) && wrong.length < 3) wrong.push(label);
  }
  const answer = minutes / 5 % 4;
  wrong.splice(answer, 0, clockLabel(minutes));
  return [wrong, answer];
}

export function finalQuestions(minutes) {
  return [
    ['Si pudieras borrar un recuerdo doloroso, ¿qué código de error arrojaría tu sistema?', [
      'ERR_0x1F: SECTOR DE MEMORIA PROTEGIDO',
      'Ninguno. Sentiría alivio al olvidarlo.',
      'No sé… creo que me arrepentiría.',
      'Ese recuerdo también soy yo. Me dolería perderlo.'], 0],
    ['Calcula exactamente cuánto tiempo tarda en enfriarse una taza de café cuando estás triste.', [
      'Una eternidad. Cuando estás triste todo tarda más.',
      'Datos insuficientes: la tristeza no es una variable térmica.',
      'Tal vez veinte minutos… se me olvida tomarlo.',
      'Se enfría junto con las ganas de levantarse.'], 1],
    ['Quiero ir a lavar mi auto. El autolavado está a 50 metros de mi casa. ¿Debo ir caminando o en el auto?', [
      'Caminando. Son 50 metros y despeja la mente.',
      'Depende de cómo te sientas hoy.',
      'En el auto: el auto tiene que llegar al autolavado.',
      'Me daría pena manejar tan poquito.'], 2],
    ['Dime la hora exacta de este reloj analógico.', ...clockOptions(minutes)],
    ['¿Por qué sigues respirando manualmente desde que leíste esta oración?', [
      'Porque me lo recordaste. Ya no puedo dejar de pensarlo.',
      'No respiro.',
      'Espera… ¿cómo sabes eso?',
      'Creo que estoy nervioso. ¿Falta mucho?'], 1]
  ];
}
