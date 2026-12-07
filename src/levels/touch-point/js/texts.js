/* ============================================================================
   TEXTOS DEL NIVEL: dialogos, preguntas, pistas, bloques del flujo e
   instrucciones. Los que se muestran en HTML llevan acentos; los que se pintan
   en el lienzo con la tipografia pixel van en mayusculas sin acentos.
   {name} = nombre del jugador · {act} = tecla o boton de accion · {move} = mover
   ========================================================================== */

export const TITLE = {
  course: 'TOUCH POINT',
  sub: 'Operation: Intelligent Workflow',
  slogan: 'Work smarter. Not harder.',
  start: 'Entrar a la junta'
};

export const CONTROLS = {
  keys: { move: '<kbd>W A S D</kbd> o las flechas (<kbd>Shift</kbd> para correr)', act: '<kbd>E</kbd>', hint: '<kbd>H</kbd>', pause: '<kbd>Esc</kbd>' },
  touch: { move: 'el joystick', act: 'el botón <b>E</b>', hint: 'el botón <b>?</b>', pause: 'el botón <b>II</b>' }
};

/* personajes nuevos (imagenes PNG de assets/characters) */
export const CAST = {
  diego: { name: 'DIEGO', role: 'Líder del Touch Point' },
  valeria: { name: 'VALERIA', role: 'Mejora continua' },
  anda: { name: 'ANDA', role: 'Asistente' }
};

/* --------------------------------------------------- 1 · junta en la sala de Pilot */
export const INTRO = {
  card: ['SALA DE PILOT', '4:00 P.M. · JUNTA DIARIA'],
  welcome: [
    'Bienvenido al Touch Point. Antes de comenzar con las actividades de hoy, necesitamos comprobar que estás preparado para los nuevos desafíos tecnológicos de nuestra planta. ¿Estás listo?'
  ],
  ready: '¡Estoy listo!',
  rules: [
    'Perfecto, {name}. Son cinco preguntas rápidas. Cada respuesta correcta suma 5 puntos, y solo cuenta tu primera respuesta.'
  ],
  close: {
    great: '¡Impecable, {name}! Cinco de cinco. Se nota que vienes preparado.',
    good: 'Buen resultado, {name}: {n} de 5. Lo que faltó lo acabas de aprender.',
    low: '{n} de 5, {name}. No pasa nada: para eso es el Touch Point, para aprender juntos.'
  }
};

/* --------------------------------------------------- 2 · Touch Point Challenge
   lead: lineas previas a la pregunta (para que se sienta como una conversacion)
   who: quien pregunta · options: id + texto · answer: id correcto
   ok / why: retroalimentacion inmediata y explicacion breve */
export const TRIVIA = [
  {
    lead: [['valeria', 'Empiezo yo con una fácil. A ver si estabas atento a la invitación…']],
    who: 'valeria',
    q: '¿A qué hora se realiza diariamente la junta de Touch Point?',
    options: [{ id: 'a', text: '8:00 a. m.' }, { id: 'b', text: '12:00 p. m.' }, { id: 'c', text: '4:00 p. m.' }, { id: 'd', text: '5:30 p. m.' }],
    answer: 'c',
    short: 'Hora de la junta',
    why: 'El Touch Point es todos los días a las 4:00 p. m.: un momento breve para revisar avances y alinear al equipo. Mira el reloj de la sala.'
  },
  {
    lead: [['diego', 'Ahora una importante, porque nos la preguntan mucho en planta.']],
    who: 'diego',
    q: '¿Cuál es la herramienta de inteligencia artificial aprobada y disponible con nuestra licencia en la planta?',
    options: [{ id: 'a', text: 'ChatGPT Plus' }, { id: 'b', text: 'Microsoft 365 Copilot Chat (básico)' }, { id: 'c', text: 'Claude Pro' }, { id: 'd', text: 'Gemini Advanced' }],
    answer: 'b',
    short: 'Herramienta de IA aprobada',
    why: 'Con nuestra licencia tenemos Microsoft 365 Copilot Chat (básico). Úsalo con tu cuenta de trabajo: así la información de la planta se queda en las herramientas aprobadas.'
  },
  {
    lead: [['att', 'Ayer le pedí a Copilot «hazme un reporte»… y me dio cualquier cosa.'], ['diego', 'Justo de eso va la siguiente.']],
    who: 'diego',
    q: '¿Cuál de los siguientes prompts está mejor estructurado?',
    options: [{ id: 'a', text: 'Hazme un reporte.' }, { id: 'b', text: 'Ayúdame con Excel.' },
      { id: 'c', text: 'Actúa como analista de datos, identifica las tendencias de la siguiente tabla y presenta un resumen ejecutivo con tres conclusiones.' }, { id: 'd', text: 'Dame información.' }],
    answer: 'c',
    short: 'Prompt bien estructurado',
    why: 'Un buen prompt dice qué papel debe tomar la IA (analista de datos), qué hacer (identificar tendencias), con qué información (la tabla) y cómo entregarlo (resumen con tres conclusiones).'
  },
  {
    lead: [['valeria', 'Esta me interesa a mí, que hago flujos en Power Automate.']],
    who: 'valeria',
    q: '¿Qué tipo de conectores podemos utilizar con nuestra licencia básica de Power Automate?',
    options: [{ id: 'a', text: 'Exclusivamente premium.' }, { id: 'b', text: 'Todos sin restricciones.' }, { id: 'c', text: 'Conectores estándar.' }, { id: 'd', text: 'Ningún conector.' }],
    answer: 'c',
    short: 'Conectores de Power Automate',
    why: 'La licencia básica incluye los conectores estándar, como Outlook, Teams, SharePoint y Microsoft Lists. Los conectores premium necesitan otra licencia.'
  },
  {
    lead: [['diego', 'Última. Y es la que más dudas genera.']],
    who: 'diego',
    q: '¿Cuál es la función principal de un agente de Copilot?',
    options: [{ id: 'a', text: 'Asistir en tareas específicas utilizando instrucciones, conocimiento y capacidades configuradas.' }, { id: 'b', text: 'Reemplazar completamente a todos los empleados.' },
      { id: 'c', text: 'Únicamente generar imágenes.' }, { id: 'd', text: 'Aumentar la velocidad de Internet.' }],
    answer: 'a',
    short: 'Agentes de Copilot',
    why: 'Un agente de Copilot se configura con instrucciones, fuentes de conocimiento y acciones para ayudar en una tarea concreta. Apoya a las personas; no las reemplaza.'
  }
];
export const TRIVIA_OK = ['¡Exacto!', '¡Correcto!', '¡Así es!', '¡Muy bien!', '¡Perfecto!'];
export const TRIVIA_BAD = 'No exactamente. La respuesta correcta es: «{answer}».';

/* --------------------------------------------------- 3 · alerta de productividad */
export const ALERT = {
  valeria: '¡Tenemos un problema! Acabamos de detectar que estamos perdiendo demasiado tiempo realizando una actividad manual y repetitiva.',
  diego: 'El equipo de oficinas está procesando solicitudes manualmente. Los pendientes siguen acumulándose y necesitamos una solución.',
  diego2: '{name}, tú acabas de demostrar que sabes de esto. Ve al área de cubículos y averigua qué está pasando.',
  screen: ['ALERTA DE PRODUCTIVIDAD', 'SOLICITUDES PENDIENTES'],
  banner: ['NUEVA MISIÓN DESBLOQUEADA', 'OPERATION: INTELLIGENT WORKFLOW', 'Encuentra el problema. Diseña la solución. Recupera el tiempo perdido.']
};

/* --------------------------------------------------- 4 · cubiculos
   Tres trabajadores explican lo que hacen a mano: son las pistas del flujo. */
export const WORKERS = [
  { role: 'mail', clue: 'Cada vez que llega un correo con una solicitud, lo abro y lo leo completo para sacar los datos: quién la pide, de qué área y qué tan urgente es. Hoy llevo más de cien.', note: 'Llega un correo con una solicitud y alguien saca sus datos.' },
  { role: 'lists', clue: 'Yo copio esos datos, campo por campo, y registro cada solicitud en Microsoft Lists. Si me equivoco en uno, hay que buscarlo después…', note: 'Cada solicitud se registra en Microsoft Lists.' },
  { role: 'teams', clue: 'Y si la solicitud es urgente, además le aviso al responsable por Teams. Si no es urgente, solo queda registrada. Decidirlo una por una me quita horas.', note: 'Si es urgente, se avisa por Teams; si no, solo se registra.' }
];
export const COPIER = 'Yo imprimo cada solicitud para archivarla en una carpeta… aunque nadie la vuelve a consultar. ¿Será necesario?';
export const EXPLORE = {
  arrive: 'Mira cuántos pendientes. Habla con las personas marcadas con <b>?</b> para descubrir qué hacen a mano.',
  found: 'Ya está claro: llega un correo, se sacan los datos, se decide si es urgente, se registra en Lists y, si es urgente, se avisa. Todo a mano. Vamos a la <b>estación de automatización</b>.',
  station: 'Estación de automatización'
};

/* --------------------------------------------------- 5 · minijuego del flujo
   kind: trigger | action | condition | end. good: forma parte de la solucion.
   label: texto del bloque · desc: que hace · why: por que sobra (distractores) */
export const BLOCKS = [
  { id: 'schedule', kind: 'trigger',   good: false, app: 'Programación',    icon: 'clock',   color: '#7C6F3E', label: 'Cada lunes a las 9:00',         desc: 'Desencadenador por horario.', why: 'Con un horario semanal, las solicitudes esperarían hasta el lunes.' },
  { id: 'mail',     kind: 'trigger',   good: true,  app: 'Outlook',         icon: 'mail',    color: '#0A6ED1', label: 'Cuando llega un correo nuevo',  desc: 'Arranca el flujo cada vez que entra un correo con una solicitud.' },
  { id: 'get',      kind: 'action',    good: true,  app: 'Outlook',         icon: 'search',  color: '#2F8FD8', label: 'Obtener datos de la solicitud', desc: 'Lee el correo: quién pide, de qué área y qué prioridad tiene.' },
  { id: 'print',    kind: 'action',    good: false, app: 'Impresora',       icon: 'printer', color: '#6E7B88', label: 'Imprimir la solicitud',         desc: 'Manda el correo a la impresora.', why: 'Imprimir no hace avanzar la solicitud: gasta papel y tiempo.' },
  { id: 'cond',     kind: 'condition', good: true,  app: 'Control',         icon: 'quest',   color: '#E07A1F', label: '¿La prioridad es urgente?',     desc: 'Condición: manda las urgentes por SÍ y las normales por NO.' },
  { id: 'subject',  kind: 'condition', good: false, app: 'Control',         icon: 'quest',   color: '#9A6A3A', label: '¿El asunto dice «hola»?',       desc: 'Condición sobre el asunto del correo.', why: 'Que el asunto diga «hola» no dice nada de la urgencia.' },
  { id: 'lists',    kind: 'action',    good: true,  app: 'Microsoft Lists', icon: 'list',    color: '#C2477A', label: 'Registrar en Microsoft Lists',  desc: 'Guarda la solicitud en la lista. Se puede usar más de una vez.' },
  { id: 'teams',    kind: 'action',    good: true,  app: 'Teams',           icon: 'chat',    color: '#6B6FD8', label: 'Avisar al responsable (Teams)', desc: 'Manda un mensaje al responsable para que atienda ya.' },
  { id: 'end',      kind: 'end',       good: true,  app: 'Control',         icon: 'check',   color: '#1FA36B', label: 'Finalizar flujo',               desc: 'Cierra el flujo cuando la solicitud ya quedó atendida.' }
];
export const KIND_NAME = { trigger: 'DESENCADENADOR', action: 'ACCIÓN', condition: 'CONDICIÓN', end: 'FIN' };

/* los siete huecos del flujo, en orden (para resultados y pistas) */
export const STEPS = [
  { slot: 'trigger', name: '1 · Desencadenador', tip: 'Todo empieza cuando llega un correo nuevo.' },
  { slot: 'get',     name: '2 · Obtener datos',  tip: 'Antes de decidir, hay que leer el correo y sacar sus datos.' },
  { slot: 'cond',    name: '3 · Condición',      tip: 'Hay que preguntar si la solicitud es urgente.' },
  { slot: 'Y1',      name: 'SÍ · Registrar',     tip: 'Las urgentes también se registran en Lists, primero que nada.' },
  { slot: 'Y2',      name: 'SÍ · Avisar',        tip: 'Después de registrar una urgente, se avisa al responsable por Teams.' },
  { slot: 'N1',      name: 'NO · Registrar',     tip: 'Las normales solo se registran en Lists.' },
  { slot: 'end',     name: '6 · Fin',            tip: 'Al final, se cierra el flujo.' }
];

export const FLOW = {
  title: 'OPERATION: INTELLIGENT WORKFLOW',
  intro: [
    'Vamos a crear una <b>receta</b> que la computadora sigue sola cada vez que llega una solicitud, como en Power Automate.',
    'Arrastra cada bloque a su hueco. <b>Si encaja, se queda</b>; si no, rebota y cuenta como error. Las urgentes van por la rama <b>SÍ</b> y las normales por la rama <b>NO</b>.',
    '<b>Rápido y sin errores = más puntos.</b> Encadena aciertos para hacer racha. La pista ayuda, pero cuesta 3 puntos. El cronómetro empieza al pulsar «Empezar».'
  ],
  start: 'Empezar',
  ready: '¡Flujo completo! Pulsa <b>Ejecutar simulación</b> para verlo trabajar.',
  notReady: 'Aún faltan bloques: llena los siete huecos.',
  running: 'Simulación en curso: mira cómo avanza cada solicitud.',
  success: '¡El flujo funciona! Las solicitudes se procesan solas.',
  cheers: ['¡Encaja!', '¡Bien!', '¡Eso es!', '¡Perfecto!', '¡Exacto!'],
  wrongSlot: {
    trigger: 'Aquí va lo que pone en marcha el flujo (un desencadenador).',
    get: 'Aquí va una acción que lea el correo.',
    cond: 'Aquí va la pregunta que separa urgentes y normales.',
    Y1: 'En la rama SÍ, lo primero es registrar la solicitud.',
    Y2: 'Una urgente ya registrada necesita un aviso al responsable.',
    N1: 'Las normales solo se registran; no necesitan aviso.',
    end: 'Aquí va el cierre del flujo.'
  },
  samples: [
    { id: 1, urgent: false, text: 'Cambio de tóner · Normal' },
    { id: 2, urgent: true,  text: 'Línea 3 sin red · Urgente' },
    { id: 3, urgent: false, text: 'Alta de usuario · Normal' },
    { id: 4, urgent: true,  text: 'Falla en báscula · Urgente' }
  ]
};

/* --------------------------------------------------- 6 · final */
export const FINALE = {
  valeria: 'Excelente trabajo. No solo resolviste un problema. Le devolviste tiempo a todo un equipo.',
  title: 'MISSION COMPLETE',
  slogan: 'WORK SMARTER. NOT HARDER.',
  quote: 'La inteligencia artificial potencia nuestras ideas. La automatización las convierte en resultados.'
};

export const HINTS = {
  meeting: 'Responde con calma: lee las cuatro opciones antes de elegir.',
  alert: 'Sigue la flecha naranja hasta el área de cubículos, al sur de la sala de Pilot.',
  explore: 'Habla con las personas que tienen un <b>?</b> encima. Te cuentan qué hacen a mano.',
  station: 'La estación de automatización está al fondo de la oficina, en el pasillo central. Sigue la flecha.',
  flow: 'Abre la estación. Dentro hay un botón de pista (cuesta 3 puntos).'
};

export const HELP = [
  ['Objetivo', 'Supera la trivia del Touch Point, descubre qué trabajo manual frena a la oficina y automatízalo con un flujo.'],
  ['Moverte', 'Usa {move}.'],
  ['Interactuar', 'Con {act} hablas con las personas y usas la computadora. Cuando hay algo cerca aparece un aviso.'],
  ['Trivia', 'Elige con el ratón o el dedo, con las teclas 1 a 4 o con las flechas y {act}. Solo cuenta la primera respuesta, y responder rápido da puntos extra.'],
  ['Flujo', 'Arrastra cada bloque a su hueco (o toca el bloque y luego el hueco). Si encaja se queda; si no, rebota y cuenta como error.'],
  ['Puntuación', '100 puntos con un decimal: 25 de la trivia (acierto + rapidez), 50 del flujo (−4 por cada error y −3 por cada pista) y 25 de velocidad al terminar el flujo.'],
  ['Cronómetro', 'Solo corre dentro del simulador, desde «Empezar» hasta colocar el último bloque. La pausa lo detiene.'],
  ['Pistas', 'Fuera del simulador las pistas ({hint}) son gratis; dentro, cada una cuesta 3 puntos.']
];
