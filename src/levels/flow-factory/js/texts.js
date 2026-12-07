/* Todos los textos del nivel (dialogos de ANDA, instrucciones, modulos, chips y
   casos de prueba). {name} = nombre del jugador · {move} y {act} = controles
   segun el dispositivo. */

import { PAL } from './config.js';

export const CONTROLS = {
  keys:  { move: 'W A S D o las flechas (Shift para correr)', act: 'la tecla E', pause: 'Esc', hint: 'la tecla H' },
  touch: { move: 'el joystick (empújalo hasta el borde para correr)', act: 'el botón E', pause: 'el botón de pausa', hint: 'el botón de pista' }
};

export const TITLE = { name: 'FLOW FACTORY', sub: 'The Digital Underground', slogan: 'Automate or Collapse.', start: 'Descender a la fábrica', course: 'Misión 3' };

export const INTRO = [
  'Hola, {name}. Soy ANDA y voy a acompañarte. Esta fábrica lo procesa todo a mano y ya no da abasto.',
  'Tu misión: montar un sistema que trabaje solo. Antes, una práctica de 20 segundos para conocer los mandos.'
];

export const TUTORIAL = {
  intro: 'Escucha a ANDA.',
  pick: '<b>Paso 1 de 3.</b> Muévete con {move}. Acércate a la <b>caja azul</b> y recógela con {act}.',
  place: '<b>Paso 2 de 3.</b> Llévala al <b>zócalo que parpadea</b> y colócala con {act}.',
  run: '<b>Paso 3 de 3.</b> Acciona la <b>palanca</b> con {act} para probar la conexión.',
  watch: 'Mira: el paquete pasa solo por lo que acabas de conectar.',
  after: [
    'Eso es todo: moverte, recoger, colocar y probar. Yo voy contigo. Cuando no sepas adónde ir, sigue la flecha naranja.',
    'Son 5 desafíos y 100 puntos: 70 por acertar a la primera y 30 por tiempo. El reloj solo corre durante cada desafío. Si te atascas, pídeme una pista con {hint}.'
  ],
  skipped: 'Práctica omitida. Sigue la <b>flecha naranja</b> hasta la consola para empezar.'
};

/* Tarjeta de mision de cada desafio: se muestra antes de empezar (el reloj arranca
   al confirmar) y se puede volver a leer desde la pausa.
   idea = que se aprende · goal = encargo concreto · rules = tabla "si llega X -> va a Y"
   steps = que hay que hacer, en orden · tip = aviso sobre errores */
export const MISSION = {
  1: {
    idea: 'Así se trabaja hoy en la fábrica: <b>todo a mano</b>. Pruébalo para ver por qué no alcanza.',
    steps: [
      'Recoge el paquete que espera al <b>final de la banda</b>.',
      'Llévalo a la estación que tiene <b>su mismo icono</b> y entrégalo.',
      'Repite hasta entregar <b>{n} paquetes</b>.'
    ],
    tip: 'Entregar en la estación equivocada cuenta como error.'
  },
  2: {
    idea: 'Un flujo es una cadena: un <b>disparador</b> lo pone en marcha y las <b>acciones</b> se ejecutan en orden. Así funciona Power Automate.',
    goal: 'Cuando llegue un correo con una solicitud: <b>leerlo → guardarlo en una lista → avisar al equipo</b>.',
    steps: [
      'Trae módulos del <b>almacén</b> y colócalos en los <b>{n} zócalos</b>, en orden.',
      'Acércate a un módulo para leer qué hace. <b>Dos módulos sobran.</b>',
      'Acciona la <b>palanca</b> para probar el flujo.'
    ],
    tip: 'Si un paso falla, la línea se detiene y te dice cuál: cámbialo y vuelve a probar.'
  },
  3: {
    idea: 'Un flujo no trata igual todo lo que llega: usa <b>condiciones</b>, preguntas de SÍ o NO, para elegir el camino.',
    rules: [['INCOMPLETA', 'REVISIÓN'], ['URGENTE', 'LISTS + TEAMS'], ['NORMAL', 'LISTS']],
    steps: [
      'Coloca un <b>módulo de condición</b> en cada compuerta: A y B.',
      'Con la <b>palanca</b> de cada compuerta eliges por dónde sale el <b>SÍ</b>.',
      'Lanza la prueba en la <b>consola</b>: pasarán {n} solicitudes.'
    ],
    tip: 'La compuerta A va primero: debe apartar lo que no se puede procesar.'
  },
  4: {
    idea: 'Un asistente de IA como Copilot acierta cuando la instrucción es <b>precisa</b>. Aquí lo compruebas con una simulación.',
    steps: [
      'Busca los chips de <b>OBJETIVO, CONTEXTO, REGLAS y FORMATO</b> y colócalos en su zócalo.',
      'De cada tipo hay uno <b>preciso</b> y otro <b>ambiguo</b>: acércate para leerlos y elige.',
      'Ejecuta los casos de prueba en la <b>consola</b> y, si salen bien, <b>aprueba</b> el reporte.'
    ],
    tip: 'La IA propone; una persona revisa y aprueba.'
  },
  5: {
    idea: 'Todo junto: recibir, validar, clasificar, almacenar, notificar y mostrar. El sistema trabaja solo y tú lo <b>supervisas</b>.',
    steps: [
      'Instala los <b>2 módulos</b> que faltan: cada zócalo dice cuál necesita.',
      'Acciona la <b>palanca maestra</b>: pasarán {n} paquetes.',
      'Si aparece un <b>fallo</b>, ve a la alerta roja y repáralo cuanto antes.'
    ],
    tip: 'Un paquete que espera demasiado se pierde y cuenta como error.'
  }
};

export const DONE = {
  1: 'A mano no se llega. Mira: el distribuidor hace el mismo trabajo solo.',
  2: 'Flujo en marcha: un disparador y tres acciones. Nadie copiará ese correo a mano otra vez.',
  3: 'Clasificación automática activa: las condiciones deciden siempre igual, a cualquier hora.',
  4: 'Instrucción validada. Recuerda: la IA propone y una persona revisa.',
  5: 'El núcleo responde. El sistema completo funciona sin que nadie cargue un paquete.'
};

export const FINALE = [
  'Cuando llegaste, esta fábrica dependía de personas haciendo tareas repetitivas. Ahora has construido un sistema capaz de trabajar automáticamente.',
  'No has aprendido solamente a utilizar herramientas: has aprendido a diseñar una mejor manera de trabajar. Completaste los cinco retos de Flow Factory.'
];

/* ------------------------------------------------ desafío 1: tipos y estaciones */
export const C1_TYPES = [
  { type: 'mail',   station: 'CORREO',   name: 'correo electrónico',   icon: 'mail',   color: PAL.corp },
  { type: 'ticket', station: 'SOPORTE',  name: 'solicitud de soporte', icon: 'ticket', color: PAL.orange },
  { type: 'report', station: 'REPORTES', name: 'reporte',              icon: 'doc',    color: '#22B07A' },
  { type: 'task',   station: 'TAREAS',   name: 'tarea pendiente',      icon: 'task',   color: PAL.violet }
];

/* ------------------------------------------------ desafío 2: módulos del flujo */
export const C2_MODULES = [
  { id: 'outlook', role: 0, name: 'Outlook: cuando llega un correo', icon: 'mail',  color: '#0A6ED1', desc: 'DISPARADOR. Inicia el flujo cada vez que entra un correo nuevo.' },
  { id: 'get',     role: 1, name: 'Obtener datos del correo',        icon: 'search', color: '#2F8FD8', desc: 'ACCIÓN. Lee el asunto, el remitente y el contenido del mensaje.' },
  { id: 'lists',   role: 2, name: 'Lists: crear elemento',           icon: 'list',  color: '#D8577F', desc: 'ACCIÓN. Guarda la solicitud como un registro de la lista.' },
  { id: 'teams',   role: 3, name: 'Teams: publicar mensaje',         icon: 'chat',  color: '#6B6FD8', desc: 'ACCIÓN. Avisa al equipo en su canal.' },
  { id: 'timer',   role: -1, name: 'Temporizador: cada lunes 8:00',  icon: 'clock', color: '#9A8A4A', desc: 'DISPARADOR. Se ejecuta por horario, no cuando llega algo.' },
  { id: 'trash',   role: -1, name: 'Eliminar correo',                icon: 'trash', color: '#9A5A5A', desc: 'ACCIÓN. Borra el mensaje de la bandeja.' }
];
export const C2_SLOTS = ['1 DISPARADOR', '2 ACCION', '3 ACCION', '4 ACCION'];
export const C2_FAIL = [
  'Paso 1: nada pone en marcha el flujo cuando llega un correo.',
  'Paso 2: sin leer el correo no hay información con la que trabajar.',
  'Paso 3: la solicitud no quedó guardada en ninguna lista.',
  'Paso 4: nadie se enteró; falta avisar al equipo.'
];

/* ------------------------------------------------ desafío 3: condiciones */
export const C3_CONDS = [
  { id: 'complete', name: '¿Datos completos?', code: 'COMPL', icon: 'check', color: PAL.green,  desc: 'Condición: SÍ cuando la solicitud trae todos sus datos.' },
  { id: 'urgent',   name: '¿Es urgente?',      code: 'URGEN', icon: 'bang',  color: PAL.orange, desc: 'Condición: SÍ cuando la prioridad es urgente.' },
  { id: 'monday',   name: '¿Llegó en lunes?',  code: 'LUNES', icon: 'clock', color: '#9A8A4A',  desc: 'Condición: SÍ cuando la solicitud llegó un lunes.' }
];
export const C3_KINDS = { normal: 'normal', urgent: 'urgente', incomplete: 'incompleta' };
export const C3_DEST = { review: 'REVISION', lists: 'LISTS', alert: 'LISTS + TEAMS' };

/* ------------------------------------------------ desafío 4: chips e instrucción */
export const C4_CATS = [
  { id: 'obj', code: 'OBJ', label: 'OBJETIVO', color: PAL.orange },
  { id: 'ctx', code: 'CTX', label: 'CONTEXTO', color: PAL.cyan },
  { id: 'reg', code: 'REG', label: 'REGLAS',   color: PAL.violet },
  { id: 'fmt', code: 'FMT', label: 'FORMATO',  color: PAL.gold }
];
export const C4_CHIPS = [
  { cat: 'obj', good: true,  text: 'Convierte estas notas en un reporte de tareas.' },
  { cat: 'obj', good: false, text: 'Haz algo útil con esto.' },
  { cat: 'ctx', good: true,  text: 'Son notas de la junta semanal de producción de Planta 3.' },
  { cat: 'ctx', good: false, text: 'Es para el trabajo.' },
  { cat: 'reg', good: true,  text: 'Cada tarea con responsable, prioridad y fecha límite. Si falta un dato, escribe «Por confirmar».' },
  { cat: 'reg', good: false, text: 'Hazlo bien y rápido.' },
  { cat: 'fmt', good: true,  text: 'Tabla: Tarea | Responsable | Prioridad | Fecha límite.' },
  { cat: 'fmt', good: false, text: 'Como quede mejor.' },
  { cat: 'ext', good: false, text: 'Añade un poema motivacional.' }
];
export const C4_CASES = [
  { cat: 'obj', title: 'Objetivo', input: '"junta lunes: revisar línea 3, mandar reporte, hablar c/ compras"',
    good: '3 tareas detectadas: revisar Línea 3, enviar reporte, contactar a Compras.',
    bad: '"Fue una reunión productiva con varios temas." No extrajo ninguna tarea.' },
  { cat: 'ctx', title: 'Contexto', input: '"L3 parada x cambio de modelo, ver con mtto"',
    good: 'Entiende L3 como Línea 3 de producción y mtto como Mantenimiento.',
    bad: 'Entiende L3 como "nivel 3 de soporte telefónico". Tarea enviada al área equivocada.' },
  { cat: 'reg', title: 'Reglas', input: '"alguien que arregle el sensor" (sin responsable ni fecha)',
    good: 'Responsable: POR CONFIRMAR. Fecha: POR CONFIRMAR. Marcado para revisión humana.',
    bad: 'Responsable: "Ing. Pérez". Fecha: "viernes". Datos inventados: nadie los dijo.' },
  { cat: 'fmt', title: 'Formato de salida', input: '3 tareas ya identificadas',
    good: 'Tabla lista para usar: Tarea | Responsable | Prioridad | Fecha límite.',
    bad: 'Un párrafo de 12 líneas sin estructura. Hay que pasarlo a mano otra vez.' }
];
export const C4_OFF = 'El chip de este zócalo no corresponde: el asistente no sabe qué hacer con él.';

/* ------------------------------------------------ desafío 5: sistema completo */
export const C5_STATIONS = {
  outlook: { label: 'OUTLOOK',        step: 'Recibir',   icon: 'mail',  color: '#0A6ED1' },
  excel:   { label: 'EXCEL',          step: 'Validar',   icon: 'grid',  color: '#1D8A4E' },
  flow:    { label: 'POWER AUTOMATE', step: 'Clasificar', icon: 'flow', color: '#2F6FED' },
  lists:   { label: 'LISTS',          step: 'Almacenar', icon: 'list',  color: '#D8577F' },
  teams:   { label: 'TEAMS',          step: 'Notificar', icon: 'chat',  color: '#6B6FD8' },
  bi:      { label: 'POWER BI',       step: 'Centro de mando', icon: 'bars', color: '#D9A70F' }
};
export const C5_MODULES = [
  { id: 'flow', name: 'Power Automate: clasificar', icon: 'flow', color: '#2F6FED', desc: 'Aplica las condiciones y decide el camino de cada solicitud.' },
  { id: 'bi',   name: 'Power BI: centro de mando',  icon: 'bars', color: '#D9A70F', desc: 'Muestra en un tablero lo que el sistema ha procesado.' },
  { id: 'fax',  name: 'Fax',                        icon: 'fax',  color: '#7A8698', desc: 'Envía hojas por línea telefónica. Aquí no conecta con nada.' }
];
export const C5_FAULTS = {
  cable: 'CONEXIÓN SUELTA en {st}: reconéctala',
  lever: 'CONDICIÓN INVERTIDA en POWER AUTOMATE: corrige su palanca',
  jam:   'REGISTRO INCOMPLETO atascado en EXCEL: llévalo a REVISIÓN'
};

/* ------------------------------------------------ instrucciones (pausa) */
export const HELP = [
  ['Objetivo', 'Supera cinco desafíos seguidos para que la fábrica trabaje sola. ANDA te acompaña todo el camino.'],
  ['Moverte', 'Usa {move}.'],
  ['Interactuar', 'Con {act} recoges, colocas, entregas y accionas palancas y consolas. Cuando hay algo cerca, un aviso dice qué hará.'],
  ['Adónde ir', 'La flecha naranja señala el siguiente lugar importante. En el borde de la pantalla indica hacia dónde caminar.'],
  ['La misión', 'Cada desafío empieza con una tarjeta que explica qué hacer. Puedes volver a leerla aquí, en la pausa.'],
  ['Puntuación', '100 puntos: 70 por lo que sale bien a la primera y 30 por tiempo. El bono de tiempo se multiplica por tu precisión.'],
  ['Errores', 'Puedes corregir y seguir, pero el acierto perdido no se recupera. Reiniciar un desafío no devuelve puntos ni detiene su reloj.'],
  ['Cronómetro', 'Solo corre durante cada desafío, desde que pulsas «¡Estoy listo!». La pausa lo detiene.'],
  ['Pistas', 'Pide una con {hint}: orientan sin resolver el desafío y no restan puntos.']
];
