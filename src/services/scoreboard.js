/* Puntuación y clasificación reales del evento. Todo sale de la base de datos del piloto
   (tabla `attempts`): aquí no se guarda ni se calcula ningún punto, sólo se consulta.
   Sin servidor o sin registro, cada consulta falla y el menú muestra el motivo. */

import { eventApi } from './eventApi.js';

export const scoreboard = {
  /** Posición, puntos de cursos y puntos de desempate del jugador conectado. */
  standing() { return eventApi('standing'); },

  /** Mejores participantes de la edición más la fila del jugador, aunque quede fuera del corte. */
  leaderboard(top = 20) { return eventApi('leaderboard?top=' + Math.round(top)); },

  /** Replica en el servidor el personaje elegido, para que el tablero pueda dibujarlo. */
  saveCharacter(character) { return eventApi('character', 'POST', { character }); }
};
