/* PISO PILOT · los cinco sets del martes. Cada uno lo atiende un personaje (unas Super Powers)
   con siete preguntas del curso; el set n está en el punto n de piso.json (NPC_SPOTS en
   src/assets/pilot/render.py). Los personajes son los cinco distintos del que juega, en el orden
   del registro. Los títulos los comparten el juego y el banco del servidor
   (server/tuesdayQuestions.js); `where` es la pista del mensaje de inicio. */

export const SET_SIZE = 7;

export const PILOT_SETS = [
  { title: 'Introducción a la IA', where: 'Pasillo este, al subir de la escalera' },
  { title: 'Ecosistema de IA', where: 'War Room' },
  { title: 'Cómo funciona la IA', where: 'Selectiva' },
  { title: 'Microsoft Copilot', where: 'Pasillo central, entre FA Servicios y Test' },
  { title: 'Prompts y trabajo con Copilot', where: 'Pasillo norte, frente a Paquetería' }
];

/** Super Powers (personaje) que atiende cada pregunta: siete seguidas por set. */
export const stationOf = (index) => Math.floor(index / SET_SIZE);
