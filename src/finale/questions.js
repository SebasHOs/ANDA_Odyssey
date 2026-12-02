// El reloj se conserva para todo el intento, incluso al cambiar de pestaña.
export const FINAL_WAIT = 15 * 60_000;
export const FINAL_COUNT = 5;
export function clockLabel(minutes) {
  const t = (minutes + 720) % 720;
  return (Math.floor(t / 60) || 12) + ':' + String(t % 60).padStart(2, '0');
}
export function finalQuestions(minutes) {
  return [
    ['Si pudieras borrar un recuerdo doloroso, ¿qué código de error arrojaría tu sistema?',
      ['ERR_MEM_WRITE_PROTECTED', 'Sentiría alivio al olvidarlo.', 'Quizá me arrepentiría.', 'Me dolería perderlo.'], 0],
    ['Calcula exactamente cuánto tiempo tarda en enfriarse una taza de café cuando estás triste.',
      ['Cuando deje de sentirme triste.', 'Datos insuficientes: la tristeza no es una variable térmica.', 'Tal vez unos minutos, si me distraigo.', 'Cuando me sienta mejor.'], 1],
    ['Quiero ir a lavar mi auto. El autolavado está a 50 metros de mi casa. ¿Debo ir caminando o en el auto?',
      ['Caminar me despeja.', 'Depende de mis ganas de salir.', 'En el auto: el auto tiene que llegar al autolavado.', 'Me daría pena manejar tan poco.'], 2],
    ['Dime la hora exacta de este reloj analógico.', [minutes + 5, minutes - 5, minutes + 60, minutes].map(clockLabel), 3],
    ['¿Por qué sigues respirando manualmente desde que leíste esta oración?',
      ['Ahora me cuesta dejar de pensarlo.', 'No respiro.', 'Me asusta que lo sepas.', 'Creo que estoy nervioso.'], 1]
  ];
}

