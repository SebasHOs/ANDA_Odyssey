/* Banco del curso del martes (Piso Pilot): cinco sets de siete preguntas, uno por personaje.
   Cada entrada conserva el texto, las opciones y el índice de la respuesta correcta. El orden
   importa: las preguntas 1 a 7 son del set 1, las 8 a 14 del set 2, y así (ver
   src/modes/pilotSets.js). Las respuestas sólo viven en el servidor. */
import { PILOT_SETS, SET_SIZE } from '../src/modes/pilotSets.js';

const SETS = [
  [ // Set 1 · Introducción a la IA
    { q: 'Según la presentación, ¿cuál es una definición práctica de inteligencia artificial?',
      options: ['Tecnologías que reconocen patrones, aprenden de los datos y generan resultados útiles', 'Un programa que sigue instrucciones fijas sin aprender nada nuevo', 'Una herramienta específica de Microsoft para redactar documentos'], answer: 0 },
    { q: '¿Cuál de estas NO es una de las cuatro capacidades de la IA que muestra la presentación?',
      options: ['Predecir', 'Comprender', 'Decidir sin supervisión humana'], answer: 2 },
    { q: '¿Qué capacidad de la IA usa principalmente Google Maps para recalcular la ruta más rápida?',
      options: ['Generar', 'Predecir', 'Comprender lenguaje'], answer: 1 },
    { q: '¿Qué hace Spotify con IA, según la presentación?',
      options: ['Genera canciones nuevas para cada usuario', 'Traduce automáticamente las letras de las canciones', 'Reconoce patrones en lo que escuchas para recomendarte música nueva'], answer: 2 },
    { q: '¿En qué año nació el término «inteligencia artificial», en la conferencia de Dartmouth?',
      options: ['1950', '1956', '1997'], answer: 1 },
    { q: '¿Qué puede pasar si los datos de entrada tienen errores?',
      options: ['La IA los repite y a veces los amplifica', 'La IA los detecta y corrige siempre de forma automática', 'La IA se niega a responder'], answer: 0 },
    { q: '¿Por qué la IA está «de moda» hoy?',
      options: ['Porque es una tecnología que se inventó en 2022', 'Porque la IA generativa la volvió accesible, útil de inmediato e integrada en herramientas como Microsoft 365', 'Porque ya no necesita datos ni supervisión humana'], answer: 1 }
  ],
  [ // Set 2 · Ecosistema de IA
    { q: '¿Cuáles son las tres capas del ecosistema de la inteligencia artificial?',
      options: ['Hardware, software y usuarios', 'Infraestructura, modelos y aplicaciones', 'Datos, prompts y asistentes'], answer: 1 },
    { q: '¿A qué capa del ecosistema pertenecen las GPU, los servidores y los centros de datos?',
      options: ['Infraestructura', 'Modelos', 'Aplicaciones'], answer: 0 },
    { q: '¿Qué idea resume la diapositiva «Competir, colaborar y depender»?',
      options: ['Las empresas de IA nunca colaboran entre sí', 'Cada empresa controla todas las capas por sí sola', 'Las empresas compiten en modelos y se alían en infraestructura'], answer: 2 },
    { q: '¿Qué alianza de noviembre de 2025 busca escalar Claude en Azure con hardware NVIDIA?',
      options: ['OpenAI + Google', 'Microsoft + NVIDIA + Anthropic', 'AWS + Meta'], answer: 1 },
    { q: '¿Cuál de estos NO es un componente de un data center, según la presentación?',
      options: ['Diseño de prompts', 'Refrigeración', 'Conectividad'], answer: 0 },
    { q: '¿Qué porcentaje de la capacidad instalada nacional de data centers está en Querétaro?',
      options: ['27 %', '50 %', '72 %'], answer: 2 },
    { q: '¿Cuál es el reto de la industria de la IA que señala la presentación?',
      options: ['Ambiental: energía, agua y sostenibilidad', 'La falta de interés de las empresas', 'La escasez de aplicaciones disponibles'], answer: 0 }
  ],
  [ // Set 3 · Cómo funciona la IA
    { q: '¿Cuál es el orden correcto del ciclo de aprendizaje de un sistema de IA?',
      options: ['Modelo → Datos → Evaluación → Entrenamiento', 'Datos → Entrenamiento → Modelo → Evaluación', 'Evaluación → Modelo → Entrenamiento → Datos'], answer: 1 },
    { q: '¿Qué se busca en el posentrenamiento de un modelo?',
      options: ['Que aprenda a ayudar: que siga mejor las instrucciones y refuerce la seguridad y el buen criterio', 'Que memorice todo internet palabra por palabra', 'Que funcione sin necesidad de datos'], answer: 0 },
    { q: 'Gmail clasifica un correo como spam. ¿Qué tipo de IA es?',
      options: ['IA basada en reglas', 'IA generativa', 'IA predictiva'], answer: 2 },
    { q: '¿Cómo genera un LLM su respuesta?',
      options: ['Busca la respuesta exacta en una base de datos verificada', 'Predice, fragmento a fragmento, el texto más probable', 'Copia la respuesta de otro usuario que preguntó lo mismo'], answer: 1 },
    { q: '¿Qué significa «Probable ≠ verdadero»?',
      options: ['Que una respuesta puede sonar convincente y estar equivocada', 'Que las respuestas más largas siempre son correctas', 'Que la IA solo responde cuando está 100 % segura'], answer: 0 },
    { q: '¿Cuándo conviene usar un modelo de razonamiento en lugar de uno rápido?',
      options: ['Para redactar un correo sencillo', 'Para resumir un documento corto', 'Para analizar problemas complejos o evaluar varias variables'], answer: 2 },
    { q: 'En el marco de las 4D, ¿qué significa «Discernimiento»?',
      options: ['Comunicar objetivo, contexto y límites con claridad', 'Verificar hechos, cifras y la calidad de cada respuesta', 'Proteger datos y usar la IA con ética y seguridad'], answer: 1 }
  ],
  [ // Set 4 · Microsoft Copilot
    { q: '¿Qué es Microsoft Copilot, según la presentación?',
      options: ['Un asistente de IA que ayuda a encontrar información, resolver problemas y crear soluciones con lenguaje natural', 'Un antivirus integrado en Windows', 'Un modelo que Microsoft entrena sin datos'], answer: 0 },
    { q: '¿En qué año lanzó Microsoft Copilot?',
      options: ['2019', '2021', '2023'], answer: 2 },
    { q: '¿Cuáles son los tres usos principales de Copilot que muestra la presentación?',
      options: ['Programar, diseñar y vender', 'Consultar, crear y organizar', 'Instalar, configurar y respaldar'], answer: 1 },
    { q: '¿Qué principio guía el trabajo con Copilot?',
      options: ['Copilot decide y la persona ejecuta', 'Copilot propone; la persona dirige, revisa y decide', 'Copilot sustituye la revisión humana'], answer: 1 },
    { q: '¿De qué dependen las funciones disponibles de Copilot?',
      options: ['Del producto, la licencia y la configuración', 'Solo de la velocidad de internet', 'Del idioma del teclado'], answer: 0 },
    { q: '¿Qué conviene suponer sobre el acceso de Copilot a documentos y aplicaciones de la organización?',
      options: ['Que siempre puede ver todos los archivos de la empresa', 'Que nunca puede leer ningún archivo', 'No suponer que tiene acceso: depende de permisos y configuración'], answer: 2 },
    { q: '¿Para qué se usa Copilot principalmente en Excel?',
      options: ['Para gestionar correos, reuniones y tareas', 'Para analizar, automatizar y visualizar datos', 'Para crear y editar presentaciones'], answer: 1 }
  ],
  [ // Set 5 · Prompts y trabajo con Copilot
    { q: '¿Qué es un prompt?',
      options: ['Un tipo de archivo que guarda Copilot', 'La instrucción que le das a la IA en lenguaje natural', 'Una contraseña para activar la licencia'], answer: 1 },
    { q: '¿Qué quiere decir «Entrada = salida»?',
      options: ['Que la IA responde a lo que escribes, no a lo que tienes en mente', 'Que la IA devuelve el mismo texto que recibe', 'Que la respuesta siempre mide lo mismo que la pregunta'], answer: 0 },
    { q: '¿Qué le falta al prompt «Haz un correo.»?',
      options: ['Nada: es claro y suficiente', 'Solo un saludo más formal', 'Objetivo, audiencia y formato'], answer: 2 },
    { q: '¿Cuáles son los cuatro ingredientes de un buen prompt?',
      options: ['Contexto, tarea, formato y criterios', 'Saludo, pregunta, despedida y firma', 'Tema, longitud, idioma y fecha'], answer: 0 },
    { q: '¿Qué límite recomienda añadir la presentación a los prompts?',
      options: ['«Responde siempre en menos de 10 palabras.»', '«No inventes datos; marca la información faltante.»', '«No hagas preguntas de seguimiento.»'], answer: 1 },
    { q: '¿Cuál es el orden del ciclo para trabajar con Copilot?',
      options: ['Revisa → Explica → Refina → Contextualiza', 'Refina → Revisa → Contextualiza → Explica', 'Explica → Contextualiza → Revisa → Refina'], answer: 2 },
    { q: '¿Cómo hay que tratar la primera respuesta de Copilot?',
      options: ['Como el resultado final, listo para enviar', 'Como un borrador que se revisa y se refina', 'Como una respuesta que no conviene modificar'], answer: 1 }
  ]
];

if (SETS.length !== PILOT_SETS.length || SETS.some((set) => set.length !== SET_SIZE))
  throw new Error('El banco del martes necesita ' + PILOT_SETS.length + ' sets de ' + SET_SIZE + ' preguntas.');

export const QUESTIONS = SETS.flat();
