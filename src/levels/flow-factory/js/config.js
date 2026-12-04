/* ============================================================================
   FLOW FACTORY · CONFIGURACION
   Todos los numeros ajustables del nivel viven aqui: puntuacion, tiempos,
   ritmo de cada desafio y geometria del mapa. Tras las pruebas de dificultad
   basta con tocar este archivo.
   ========================================================================== */

export const LEVEL_ID = 'flow-factory';

/* ------------------------------------------------------------- puntuacion */
export const SCORING = {
  maxTotal: 100,
  /* evaluations: comprobaciones objetivas del desafio (aciertos al primer intento).
     Cada desafio toma de aqui su numero de entregas, pasos, solicitudes o paquetes.
     precisionMax / timeMax: puntos maximos por precision y por tiempo
     optimalS: hasta aqui se recibe todo el bono · limitS: desde aqui el bono es 0 */
  challenges: [
    { id: 1, key: 'manual-overload',  name: 'Manual Overload',  zone: 'Data Reception',         evaluations: 5,  precisionMax: 10, timeMax: 5, optimalS: 25, limitS: 60 },
    { id: 2, key: 'build-the-flow',   name: 'Build the Flow',   zone: 'Automation Workshop',    evaluations: 4,  precisionMax: 14, timeMax: 6, optimalS: 45, limitS: 100 },
    { id: 3, key: 'smart-sorting',    name: 'Smart Sorting',    zone: 'Data Processing Center', evaluations: 6,  precisionMax: 14, timeMax: 6, optimalS: 45, limitS: 100 },
    { id: 4, key: 'copilot-protocol', name: 'Copilot Protocol', zone: 'Copilot Laboratory',     evaluations: 4,  precisionMax: 14, timeMax: 6, optimalS: 50, limitS: 110 },
    { id: 5, key: 'system-overload',  name: 'System Overload',  zone: 'The Workflow Core',      evaluations: 10, precisionMax: 18, timeMax: 7, optimalS: 75, limitS: 150 }
  ],
  ranks: [
    { min: 95, id: 'S', title: 'Workflow Architect' },
    { min: 85, id: 'A', title: 'Automation Master' },
    { min: 70, id: 'B', title: 'Intelligent Builder' },
    { min: 50, id: 'C', title: 'Workflow Operator' },
    { min: 0,  id: 'D', title: 'Automation Rookie' }
  ]
};

/* ---------------------------------------------------- ritmo de cada desafio */
export const TUNING = {
  beltSpeed: 64,                 // px/s de las bandas
  introTime: 2.6,                // s del descenso en ascensor
  typeSpeed: 95,                 // letras por segundo en los dialogos de ANDA
  c1: {
    startOnTray: 2,              // paquetes que ya esperan al empezar
    firstInterval: 2.6,          // s entre llegadas al inicio...
    lastInterval: 1.6,           // ...y al final (la llegada se acelera)
    trayCapacity: 4              // con la bandeja llena la banda se atasca
  },
  c2: { stageTime: 0.6 },        // s que tarda cada modulo en procesar el paquete de prueba
  c3: { spawnInterval: 1.1, speed: 110 },
  c4: { caseTime: 2.4 },         // s que se muestra cada caso de prueba
  c5: {
    spawnInterval: 1.5,
    speed: 140,
    processTime: 0.25,           // s que cada estacion retiene un paquete
    maxWait: 12,                 // s que un paquete aguanta atascado antes de perderse
    gap: 24,                     // separacion minima entre paquetes en la banda
    /* fallos programados: segundo de la prueba, tipo y estacion afectada */
    faults: [
      { at: 4,  type: 'cable', station: 'lists' },
      { at: 10, type: 'jam',   station: 'excel' },
      { at: 17, type: 'lever', station: 'flow' }
    ]
  }
};

/* ----------------------------------------------------------------- paleta */
export const PAL = {
  night: '#061B35', deep: '#003B71', corp: '#0077C8', cyan: '#00AEEF',
  orange: '#FF8A24', green: '#35DD99', red: '#FF4040',
  ink: '#0A1626', steel: '#3A5884', steelL: '#6A8DC0', steelD: '#22344F',
  white: '#E8F4FF', dim: '#7F94B8', gold: '#F2C14E', violet: '#8C7BFF'
};

/* ------------------------------------------------------------------ mapa
   Torre de cinco salas apiladas: el jugador llega por el ascensor a la sala 1
   (abajo) y avanza hacia el norte hasta el nucleo (arriba). Entre salas hay un
   muro de 128 px con una puerta; local -> mundo: x + ROOM.x0, y + zone.y0.     */
export const TILE = 32;
export const ROOM = { x0: 32, x1: 992, w: 960 };
export const WALL = { face: 96, cap: 32, block: 128 };
export const DOOR_W = 96;
export const WORLD = { w: 1024, h: 3040 };
export const ZONES = [
  { id: 1, key: 'reception', name: 'DATA RECEPTION',         y0: 2560, h: 448, doorX: 800 },
  { id: 2, key: 'workshop',  name: 'AUTOMATION WORKSHOP',    y0: 1984, h: 448, doorX: 224 },
  { id: 3, key: 'processing', name: 'DATA PROCESSING CENTER', y0: 1408, h: 448, doorX: 800 },
  { id: 4, key: 'lab',       name: 'COPILOT LABORATORY',     y0: 832,  h: 448, doorX: 512 },
  { id: 5, key: 'core',      name: 'THE WORKFLOW CORE',      y0: 128,  h: 576, doorX: 0 }
];
export const zoneById = id => ZONES[id - 1];

/* vista minima deseada (px de mundo): decide el zoom entero segun la pantalla */
export const VIEW = { minW: 600, minH: 330, touchPadLandscape: 56, touchPadPortrait: 200 };
