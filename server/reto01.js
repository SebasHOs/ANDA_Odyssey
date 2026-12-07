/* RETO 01 · "La primera conexión" — comedor de HARMAN AME Planta 3.
   Cinco estaciones de trivia repartidas por el comedor. Las respuestas correctas viven
   aquí, en el servidor: al cliente sólo se le envían los enunciados y las opciones ya
   barajadas, nunca cuál es la buena.

   El orden de las opciones es determinista por participante y estación: recargar la
   página devuelve exactamente el mismo orden, pero dos jugadores ven barajas distintas. */

export const RETO01 = { id: 'reto01', stations: 5, perStation: 20, maxTotal: 100 };

export const STATIONS = [
  {
    id: 'contacto', order: 1, name: 'Primer contacto',
    who: 'Ana · Recepción AI Week',
    intro: 'Qué bueno verte por aquí. Antes de nada: no toda la IA vale dentro de la planta.',
    question: '¿Cuál es la herramienta de inteligencia artificial aprobada para utilizar en nuestra planta?',
    options: ['ChatGPT personal.', 'Microsoft Copilot Basic Chat.', 'Cualquier IA de Internet.'],
    answer: 1,
    why: 'Copilot Basic Chat es la única aprobada: corre bajo el acuerdo de la empresa y no entrena con lo que escribes.'
  },
  {
    id: 'criterio', order: 2, name: 'Conocimiento IA',
    who: 'Marco · Mantenimiento',
    intro: 'Ayer le pedí una ficha técnica y se inventó media tabla. Fíjate bien en esto.',
    question: '¿La inteligencia artificial siempre proporciona respuestas correctas?',
    options: ['Sí, siempre.', 'Solo cuando responde rápido.', 'No, debemos verificar sus respuestas.'],
    answer: 2,
    why: 'Un modelo predice texto plausible, no verdad comprobada. La última revisión siempre es tuya.'
  },
  {
    id: 'prompt', order: 3, name: 'Prompt Master',
    who: 'Lucía · Calidad',
    intro: 'La diferencia entre perder una hora y resolverlo en dos minutos está en cómo lo pides.',
    question: '¿Cuál de estos prompts proporciona mejores instrucciones?',
    options: ['Hazme un reporte.', 'Resume estos datos en una tabla con acciones y responsables.', 'Haz algo con esto.'],
    answer: 1,
    why: 'Un buen prompt dice qué quieres, en qué formato y con qué datos. Cuanto más concreto, menos vueltas.'
  },
  {
    id: 'seguridad', order: 4, name: 'Seguridad digital',
    who: 'Diego · Sistemas',
    intro: 'Esta es la que me quita el sueño. Un dato fuera de sitio no vuelve.',
    question: '¿Qué debemos hacer antes de compartir información confidencial con una inteligencia artificial?',
    options: ['Verificar las políticas y autorizaciones de la empresa.', 'Compartirla directamente.', 'Eliminar únicamente el título.'],
    answer: 0,
    why: 'Primero la política y el permiso. Quitar el título no anonimiza nada: el contenido sigue ahí.'
  },
  {
    id: 'proposito', order: 5, name: 'Activación',
    who: 'Valeria · Mejora continua',
    intro: 'Última conexión. Y la que de verdad importa, porque marca cómo la vas a usar.',
    question: '¿Cuál es el propósito de la inteligencia artificial en nuestro trabajo?',
    options: ['Eliminar la necesidad de pensar.', 'Aceptar todas sus decisiones.', 'Potenciar nuestras capacidades y mejorar procesos.'],
    answer: 2,
    why: 'Es un copiloto: acelera el trabajo rutinario para que dediques tu criterio a lo que de verdad decide.'
  }
];

export const byStation = (id) => STATIONS.find((s) => s.id === id) || null;

/* Orden de las opciones, estable para un mismo participante y estación.
   FNV-1a sobre token|estación, y con él un Fisher-Yates. */
export function optionOrder(token, stationId, total) {
  let h = 2166136261;
  for (const ch of String(token) + '|' + stationId) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }
  const order = [...Array(total).keys()];
  for (let i = total - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = (h ^ (h >>> 13)) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Enunciado listo para el cliente: opciones barajadas y sin la respuesta. */
export function publicStation(token, station) {
  const order = optionOrder(token, station.id, station.options.length);
  return {
    id: station.id, order: station.order, name: station.name, who: station.who,
    intro: station.intro, question: station.question,
    options: order.map((i) => station.options[i])
  };
}

/** Traduce la opción que pulsó el jugador (índice barajado) al índice real. */
export function realChoice(token, station, shown) {
  const order = optionOrder(token, station.id, station.options.length);
  return order[shown] ?? -1;
}

/** Puntos de un conjunto de respuestas guardadas: {estación: índice real}. */
export function scoreOf(answers) {
  let hits = 0;
  for (const station of STATIONS) if (answers[station.id] === station.answer) hits++;
  return { hits, points: hits * RETO01.perStation };
}
