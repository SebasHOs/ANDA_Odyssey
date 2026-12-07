/* Emblema de cada personaje para el tablero de posiciones. Son marcas pequeñas, pensadas
   para leerse a 20 px junto al nombre; el retrato sigue saliendo de los sprites del juego.
   Cada una recoge el título del personaje en el registro: sol para la Vanguardia Solar,
   escudo para el Guardián Blindado, y así. */

const PATHS = {
  iris: 'M12 21c-4 0-7-3-7-7 0-5 4-9 11-11 1 8-1 13-4 15 2-5 5-7 5-7-1 6-3 10-5 10z',
  nova: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1-6h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4.2 2.8l2.8 2.8-1.4 1.4-2.8-2.8zm13.4 13.4 2.8 2.8-1.4 1.4-2.8-2.8zM19.8 2.8l1.4 1.4-2.8 2.8-1.4-1.4zM6.4 16.2l1.4 1.4-2.8 2.8-1.4-1.4z',
  atlas: 'M12 2 3 5.5V12c0 5.3 3.8 9.2 9 10 5.2-.8 9-4.7 9-10V5.5zm0 2.2 7 2.7V12c0 4.2-2.9 7.3-7 8-4.1-.7-7-3.8-7-8V6.9z',
  dante: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm4.2 3.8-6 2.4-2.4 6 6-2.4zM12 10.8a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  lyra: 'M9.9 14.1a3 3 0 0 1 0-4.2l2.1-2.1a3 3 0 0 1 4.2 0l1.4 1.4a3 3 0 0 1 0 4.2l-1 1-1.4-1.4 1-1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-2.1 2.1a1 1 0 0 0 0 1.4zM14.1 9.9a3 3 0 0 1 0 4.2l-2.1 2.1a3 3 0 0 1-4.2 0l-1.4-1.4a3 3 0 0 1 0-4.2l1-1 1.4 1.4-1 1a1 1 0 0 0 0 1.4l1.4 1.4a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4z',
  magnus: 'M13.5 2c4 1.6 6.5 5.4 6.5 9.6L16 15.6V20l-2.5-1.5h-3L8 20v-4.4L4 11.6C4 7.4 6.5 3.6 10.5 2zm-1.5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
};
const FALLBACK = 'M12 2 2 7v10l10 5 10-5V7zm0 2.3 7.5 3.7L12 11.7 4.5 8z';

/** SVG del emblema, con el color de acento del personaje. */
export function characterIcon(def) {
  const path = (def && PATHS[def.id]) || FALLBACK;
  return '<svg class="lb-emblem" viewBox="0 0 24 24" aria-hidden="true" style="fill:' +
    (def ? def.accent : 'var(--mm-dim)') + '"><path d="' + path + '"/></svg>';
}

/** Rama de laurel: se usa en espejo a los dos lados del podio y de las medallas. */
export const LAUREL = '<svg class="lb-laurel" viewBox="0 0 24 48" aria-hidden="true">' +
  '<path d="M18 2c-7 5-11 12-11 22 0 8 3 16 8 22-2-7-3-14-3-21 0-9 2-16 6-23z"/>' +
  '<path d="M15 8c-4 0-7 2-8 5 3 1 6 0 8-5zm-2 8c-4 0-7 2-8 5 3 1 6 0 8-5zm-1 8c-4 0-7 2-8 5 3 1 6 0 8-5zm0 8c-3 0-6 2-7 5 3 1 6 0 7-5z"/></svg>';
