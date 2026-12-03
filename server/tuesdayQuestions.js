// Cuestionario original del Piso Pilot. Cada entrada conserva el texto, las opciones, la respuesta y la explicación.
export const QUESTIONS = [
  {
    q: '¿Qué es la Inteligencia Artificial?',
    options: [
      'Sistemas que realizan tareas que normalmente requieren inteligencia humana',
      'Un robot con forma humana',
      'Cualquier programa de computadora',
      'Una base de datos muy grande'
    ],
    answer: 0,
    explain: 'La IA abarca sistemas capaces de percibir, razonar, aprender o decidir en tareas que asociamos a la inteligencia humana.'
  },
  {
    q: '¿Qué es el aprendizaje automático (Machine Learning)?',
    options: [
      'Escribir a mano todas las reglas del programa',
      'Que un sistema aprenda patrones a partir de datos',
      'Copiar datos de un servidor a otro',
      'Automatizar el encendido de máquinas'
    ],
    answer: 1,
    explain: 'En Machine Learning el modelo ajusta sus parámetros con ejemplos en lugar de seguir reglas escritas una por una.'
  },
  {
    q: 'En un modelo de clasificación de defectos, ¿qué son los "datos de entrenamiento"?',
    options: [
      'Los resultados finales del modelo',
      'Ejemplos (con su etiqueta) con los que el modelo aprende',
      'El manual de la máquina AOI',
      'Los datos que nunca se le muestran al modelo'
    ],
    answer: 1,
    explain: 'Son ejemplos ya etiquetados (p. ej. "soldadura OK" / "puente de soldadura") que el modelo usa para aprender.'
  },
  {
    q: '¿Qué significa que un modelo está "sobreajustado" (overfitting)?',
    options: [
      'Funciona muy bien con datos nuevos',
      'Memorizó los datos de entrenamiento y falla con datos nuevos',
      'Usa demasiada energía',
      'Tiene muy pocos parámetros'
    ],
    answer: 1,
    explain: 'El sobreajuste ocurre cuando el modelo aprende el ruido del entrenamiento y no generaliza a casos nuevos.'
  },
  {
    q: 'Una cámara AOI detecta componentes faltantes en una PCBA. ¿Qué tipo de IA usa normalmente?',
    options: ['Visión por computadora', 'Procesamiento de voz', 'Sistemas de recomendación', 'Robótica móvil'],
    answer: 0,
    explain: 'La inspección óptica automatizada analiza imágenes: es una aplicación de visión por computadora.'
  },
  {
    q: '¿Qué es un "prompt" en un modelo de lenguaje como un chatbot?',
    options: [
      'El hardware donde corre el modelo',
      'La instrucción o texto de entrada que le das al modelo',
      'Un error del sistema',
      'La contraseña del usuario'
    ],
    answer: 1,
    explain: 'El prompt es la entrada: la pregunta, instrucción o contexto que guía la respuesta del modelo.'
  },
  {
    q: '¿Qué es una "alucinación" de un modelo de IA generativa?',
    options: [
      'Cuando el modelo se apaga',
      'Una respuesta convincente pero falsa o inventada',
      'Una imagen generada a propósito',
      'Un mensaje de error del servidor'
    ],
    answer: 1,
    explain: 'Los modelos pueden producir datos que suenan correctos pero no lo son; por eso hay que verificar sus respuestas.'
  },
  {
    q: '¿Cuál es una buena práctica al usar IA generativa en el trabajo?',
    options: [
      'Pegar información confidencial en cualquier herramienta pública',
      'Verificar las respuestas y no compartir datos sensibles',
      'Aceptar siempre la primera respuesta',
      'Usarla solo sin conexión'
    ],
    answer: 1,
    explain: 'Revisa lo que genera la IA y protege la información de la empresa y de los clientes.'
  },
  {
    q: 'En mantenimiento predictivo, ¿para qué sirve la IA?',
    options: [
      'Para pintar las máquinas',
      'Para anticipar fallas analizando datos de sensores',
      'Para reemplazar a todos los técnicos',
      'Para apagar la línea cada hora'
    ],
    answer: 1,
    explain: 'Con datos de vibración, temperatura o corriente, un modelo puede avisar antes de que el equipo falle.'
  },
  {
    q: '¿Qué diferencia hay entre aprendizaje supervisado y no supervisado?',
    options: [
      'El supervisado usa datos etiquetados; el no supervisado busca patrones sin etiquetas',
      'El supervisado lo vigila una persona todo el tiempo',
      'No hay diferencia',
      'El no supervisado solo funciona con imágenes'
    ],
    answer: 0,
    explain: 'Supervisado: aprende de ejemplos con la respuesta correcta. No supervisado: agrupa o encuentra estructura sin etiquetas.'
  },
  {
    q: 'Un modelo marca como defectuosa una placa que está bien. ¿Cómo se llama ese error?',
    options: ['Falso positivo', 'Falso negativo', 'Verdadero positivo', 'Verdadero negativo'],
    answer: 0,
    explain: 'Falso positivo: el modelo "encuentra" un defecto que no existe. Falso negativo sería dejar pasar un defecto real.'
  },
  {
    q: '¿Qué es una red neuronal?',
    options: [
      'Un cableado especial de la planta',
      'Un modelo formado por capas de unidades conectadas que aprenden de los datos',
      'Una red Wi-Fi para robots',
      'Un tipo de base de datos'
    ],
    answer: 1,
    explain: 'Las redes neuronales combinan muchas unidades simples en capas; son la base del deep learning.'
  },
  {
    q: '¿Por qué es importante la calidad de los datos en un proyecto de IA?',
    options: [
      'No es importante; el modelo corrige todo',
      'Porque un modelo aprende de los datos: datos malos producen resultados malos',
      'Solo importa la cantidad',
      'Solo importa el color de las gráficas'
    ],
    answer: 1,
    explain: '"Basura entra, basura sale": datos incompletos o sesgados producen modelos poco confiables.'
  },
  {
    q: '¿Qué es un sesgo (bias) en un modelo de IA?',
    options: [
      'Una pieza de la máquina',
      'Un error sistemático que favorece o perjudica ciertos casos',
      'La velocidad del procesador',
      'El nombre del modelo'
    ],
    answer: 1,
    explain: 'El sesgo suele venir de datos poco representativos y hace que el modelo trate peor a ciertos casos o grupos.'
  },
  {
    q: '¿Qué hace un modelo de "IA generativa"?',
    options: [
      'Solo clasifica datos en categorías',
      'Crea contenido nuevo: texto, imágenes, código o audio',
      'Genera electricidad',
      'Respalda archivos'
    ],
    answer: 1,
    explain: 'Los modelos generativos producen contenido nuevo a partir de lo que aprendieron, guiados por un prompt.'
  }
];
