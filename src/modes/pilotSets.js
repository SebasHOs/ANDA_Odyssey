/* PISO PILOT · los cinco sets del martes. Cada uno lo atiende un personaje (unas Super Powers)
   con siete preguntas del curso; el set n está en el punto n de NPC_SPOTS
   (src/scenes/pilot/pilotFloor.js). Los personajes son los cinco distintos del que juega, en el orden
   del registro. Los títulos los comparten el juego y el banco del servidor
   (server/tuesdayQuestions.js); `where` es la pista del mensaje de inicio. */

export const SET_SIZE = 7;

export const PILOT_SETS = [
  { title: 'Introducción a la IA', where: 'War Room, junto a la puerta' },
  { title: 'Ecosistema de IA', where: 'Pasillo entre SMT 1 y SMT 2' },
  { title: 'Cómo funciona la IA', where: 'Selectiva' },
  { title: 'Microsoft Copilot', where: 'Test' },
  { title: 'Prompts y trabajo con Copilot', where: 'A&R, junto a Data IO' }
];

/** Super Powers (personaje) que atiende cada pregunta: siete seguidas por set. */
export const stationOf = (index) => Math.floor(index / SET_SIZE);
