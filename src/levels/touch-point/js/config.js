/* ============================================================================
   TOUCH POINT · CONFIGURACION CENTRAL
   Puntuacion, tiempos, geometria del mapa y paleta. Cualquier ajuste de
   dificultad o de reparto de puntos se hace aqui.
   ========================================================================== */

export const LEVEL_ID = 'touch-point';

/* ------------------------------------------------------------- puntuacion
   Trivia 25 + Flujo 50 + Velocidad 25 = 100, con dos decimales (p. ej. 87.43)
   para que sea muy dificil empatar.
   - Trivia: cada pregunta vale 5 = 3.5 por acertar + hasta 1.5 por rapidez
     (lineal: completo si respondes en fastS segundos o menos, 0 a los slowS).
     Solo cuenta la primera respuesta.
   - Flujo: cada bloque bien colocado suma max / steps. Cada bloque colocado en
     un hueco equivocado (rebota) resta errorPenalty y cada pista hintPenalty.
   - Velocidad: solo si el flujo se completa; lineal entre fastS y slowS. */
export const SCORING = {
  maxTotal: 100,
  decimals: 2,
  trivia: { max: 25, questions: 5, correct: 3.5, speed: 1.5, fastS: 3, slowS: 20 },
  flow: { max: 50, steps: 7, errorPenalty: 4, hintPenalty: 3 },
  speed: { max: 25, fastS: 25, slowS: 180 },
  ranks: [
    { min: 95, rank: 'S', title: 'Workflow Architect' },
    { min: 85, rank: 'A', title: 'Automation Master' },
    { min: 70, rank: 'B', title: 'Intelligent Builder' },
    { min: 50, rank: 'C', title: 'Workflow Operator' },
    { min: 0,  rank: 'D', title: 'Automation Rookie' }
  ]
};

/* ------------------------------------------------------------------ ritmo */
export const TUNING = {
  typeSpeed: 52,                  // letras por segundo en los dialogos
  pendingStart: 128,              // solicitudes pendientes al llegar a la oficina
  pendingEvery: 2.4,              // s entre solicitudes nuevas mientras todo es manual
  manualMinutesStart: 400,        // minutos de trabajo manual acumulados hoy (6 h 40 min)
  simStep: 0.55,                  // s que tarda una solicitud en pasar de un bloque al siguiente
  simGap: 0.7                     // s entre las solicitudes de prueba
};

/* -------------------------------------------------------------------- mapa
   Un solo mapa continuo: la sala de Pilot (caja de vidrio) arriba al centro y
   el area de cubiculos debajo. Coordenadas en pixeles del mundo; los
   colisionadores usan la convencion del juego base: { x centro, y base, w, h }. */
export const TILE = 32;
export const WORLD = { w: 1152, h: 1280 };
export const WALL = { top: 112, side: 32, bottom: 1248 };            // muro norte (cara visible), laterales y sur
export const PILOT = { x0: 256, x1: 896, y0: WALL.top, y1: 452, glass: 10, doorX: 576, doorW: 72 };
export const TABLE = { x: 576, y: 268, w: 384, h: 84 };              // centro de la cubierta
export const PODS = {
  xs: [208, 448, 704, 944], ys: [716, 936],
  desk: { w: 124, h: 74, face: 14 }, chair: { w: 32, off: 80 }
};
export const STATION = { x: 576, y: 1140 };                          // estacion de automatizacion (base del escritorio)
export const VIEW = { minW: 600, minH: 330, touchPadLandscape: 56, touchPadPortrait: 200 };

/* ----------------------------------------------------------------- paleta
   Colores tomados de las imagenes de referencia de la sala de Pilot y los
   cubiculos, mas los del juego base para la interfaz. */
export const PAL = {
  floor: '#8B9BA7', floorL: '#98A9B3', floorLine: '#7C8D99', floorD: '#6C7C8A',
  wall: '#1F3950', wallD: '#16263C', wallL: '#354B67', rail: '#6E8090', railL: '#A9BCCB',
  glass: '#5493B4', glassL: '#8EC3DE', frame: '#16263C',
  wood: '#D8AD7B', woodD: '#986742', woodL: '#E9C79A',
  chair: '#3F8E96', chairL: '#66A6AD', chairD: '#2A5C66',
  desk: '#E4E9E7', deskD: '#B9C3C6', deskEdge: '#16293C', screen: '#426879', screenL: '#68C5BC', divider: '#8ED0D8',
  plant: '#2FA35B', plantL: '#5FD38A', plantD: '#1D6B3A', pot: '#E9EEF6',
  orange: '#FF8A24', amber: '#FFB347', cyan: '#35E0F5', green: '#22D38A', red: '#FF5A5A', violet: '#8C7BFF',
  corp: '#0A6ED1', teams: '#6B6FD8', lists: '#D8577F', ink: '#0A1626'
};
