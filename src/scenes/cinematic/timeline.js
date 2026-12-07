/* Linea de tiempo de la intro. Imagen y sonido leen los mismos tiempos, por eso viven
   en un modulo aparte. Los segundos de aqui son los de la cinematica original de 60 s;
   la ampliacion de AI Week (extended.js) los reubica dentro de sus 180 s. */

export const DUR = 180;        // duracion total con la ampliacion (la original: 60 s)

/* tiempos compartidos entre imagen y sonido */
export const OBJ_TIMES = [[20.4, 1.2], [21.6, 1.1], [22.6, 1.0], [22.95, 1.0], [23.3, 1.0], [23.9, 0.9], [24.3, 0.9], [24.6, 0.9],
                   [24.9, 0.8], [25.3, 0.9], [25.8, 0.9], [26.5, 1.0], [27.0, 0.8], [27.4, 0.8], [27.8, 0.8], [28.2, 0.9], [28.5, 0.8]];
export const CORE_T = [39.5, 40.25, 41.0, 41.75, 42.5];
export const CORE_COL = ['#4EC9F0', '#7BE08A', '#F2C14E', '#E86FB0', '#F28B4E'];
export const HERO_PULL = 29.0, HERO_DUR = 2.2, IMPACT = 31.0, LAND = 46.0, LOGO_HIT = 55.0;

export const LINES = [
  [15.4, 3.8, 'Sistema ANDA activado. Participante identificado.'],
  [27.2, 3.2, 'Iniciando transferencia al entorno digital.'],
  [38.9, 2.0, 'Bienvenido a ANDA: AI ODYSSEY.'],
  [40.9, 1.8, 'Cinco núcleos. Cinco desafíos.'],
  [42.7, 3.2, 'Tu misión es desbloquear el potencial de la inteligencia artificial.'],
  [49.0, 2.5, 'La inteligencia artificial es la herramienta...'],
  [51.9, 2.2, '...TÚ eres quien puede cambiarlo todo.']
];
export const TYPE = 0.028;                                  // segundos por caracter del texto narrado
export const CAPS = [[4.0, 6.9, 'Cada día, nuevos desafíos...'], [7.3, 9.9, '¿Y si existiera otra manera?']];
export const SYS = [[11.4, 'ANDA SYSTEM ONLINE'], [12.9, 'AI SIMULATION DETECTED'], [14.2, 'HUMAN OPERATOR REQUIRED']];
