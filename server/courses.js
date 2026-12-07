import { QUESTIONS } from './tuesdayQuestions.js';

const pilotQuestions = QUESTIONS.map(({q,options,answer,explain}) => [q,options,answer,explain]);

export const courses = {
  // Martes · Piso Pilot: 35 preguntas, siete por cada uno de los cinco personajes. La práctica usa las mismas.
  'pilot-practice': { title: 'Práctica del Piso Pilot', questions: pilotQuestions },
  pilot: { title: 'Introducción a la IA y Copilot', questions: pilotQuestions },
  // Las partidas ya empezadas conservan el orden de su banco.
  copilot: { title: 'Introducción a la IA y Copilot', questions: [
    ['¿Qué caracteriza a un sistema de IA?', ['El uso de una pantalla táctil', 'Aprender patrones o inferir a partir de datos', 'El tamaño de su base de datos', 'Su conexión a internet'], 1, 'La IA usa los datos para reconocer patrones o hacer inferencias.'],
    ['¿Qué es un prompt?', ['Una clave de acceso', 'Una lista de modelos', 'Una instrucción con contexto para el asistente', 'Un archivo de respaldo'], 2, 'Un prompt explica el objetivo, el contexto y el resultado esperado.'],
    ['Una cámara detecta componentes faltantes. ¿Qué técnica usa?', ['Visión por computadora', 'Síntesis de voz', 'Traducción automática', 'Recomendación de productos'], 0, 'La visión por computadora permite identificar componentes en imágenes.'],
    ['¿Qué es una alucinación de la IA?', ['Un reinicio del modelo', 'Una instrucción incompleta', 'Una demora del servicio', 'Una respuesta convincente que contiene información inventada'], 3, 'Verifica las afirmaciones con los datos originales.'],
    ['Tienes tres lotes ficticios. ¿Qué petición le da mejor contexto a Copilot?', ['Analízalo todo', 'Compara estos tres lotes por tasa de defectos y cita los datos', 'Dime algo importante', 'Redacta un correo sin leer la tabla'], 1, 'El objetivo, la métrica y la fuente delimitan el análisis.'],
    ['Falta la cantidad inspeccionada de un lote. ¿Qué debe hacer Copilot?', ['Suponer que fueron cien', 'Copiar la cantidad del lote anterior', 'Señalar el dato faltante antes de calcular la tasa', 'Asignar una tasa de cero'], 2, 'Una tasa necesita numerador y denominador.'],
    ['Copilot afirma que una máquina causó una incidencia. ¿Qué verificas primero?', ['Que el informe sea breve', 'Que el correo tenga asunto', 'Que la tabla tenga colores', 'Que la evidencia respalde esa causa'], 3, 'Una coincidencia en los datos no basta para establecer causalidad.'],
    ['¿Qué formato ayuda a dar seguimiento a la incidencia?', ['Tabla de acción, responsable y fecha', 'Un párrafo sin fechas', 'Solo el nombre del lote', 'Una imagen decorativa'], 0, 'Cada acción necesita un responsable y una fecha verificable.'],
    ['¿Qué información usarías en el ejercicio del curso?', ['Credenciales reales', 'Nombres privados de clientes', 'Los datos ficticios autorizados del caso', 'El directorio personal del equipo'], 2, 'La práctica se realiza con datos ficticios autorizados.'],
    ['Antes de enviar el resumen de Copilot, ¿qué haces?', ['Enviar el primer borrador', 'Contrastar cifras, acciones y destinatarios con el caso', 'Añadir cifras para llenar espacios', 'Ocultar las incertidumbres'], 1, 'La revisión humana comprueba las cifras y el mensaje antes de enviarlo.']
  ] },
  apertura: { title: 'Práctica de apertura', questions: [
    ['¿Dónde puedes consultar los retos disponibles?', ['En la Agenda de la planta', 'En el selector de personaje', 'En los ajustes de zoom'], 0]
  ] },
  vision: { title: 'Inspección visual', questions: [
    ['¿Qué dato usa una cámara para inspeccionar una pieza?', ['Temperatura', 'Imagen', 'Peso'], 1],
    ['¿Qué conviene conservar al fotografiar piezas para comparar defectos?', ['Iluminación estable', 'Etiquetas ocultas en la foto', 'Distancia aleatoria'], 0],
    ['¿Cómo se llama marcar defectos en imágenes de entrenamiento?', ['Compresión', 'Cifrado', 'Etiquetado'], 2],
    ['¿Qué conjunto sirve para evaluar un modelo después de entrenarlo?', ['Las mismas fotos repetidas', 'Imágenes de prueba independientes', 'Solo imágenes perfectas'], 1],
    ['Una pieza buena se marca como defectuosa. ¿Qué ocurrió?', ['Un falso positivo', 'Un reinicio', 'Una calibración'], 0],
    ['¿Qué harías con una predicción de baja confianza?', ['Eliminar su registro', 'Dar la pieza por buena', 'Solicitar revisión'], 2],
    ['¿Qué ayuda a reconocer defectos poco frecuentes?', ['Fotos representativas de esos defectos', 'Más copias de una sola foto', 'Eliminar las imágenes difíciles'], 0],
    ['Si cambia la cámara de la línea, ¿qué revisarías?', ['El color del menú', 'El desempeño con las nuevas imágenes', 'El nombre del modelo'], 1],
    ['¿Qué métrica mide la fracción de defectos reales detectados?', ['Resolución', 'Tamaño del archivo', 'Sensibilidad'], 2],
    ['¿Qué harías antes de usar el modelo en otra línea?', ['Validarlo con piezas de esa línea', 'Copiar solo su nombre', 'Omitir la inspección'], 0]
  ] },
  datos: { title: 'Datos de la planta', questions: [
    ['¿Qué permite relacionar cada medida con su pieza?', ['El color del tablero', 'Un identificador de pieza', 'El orden de las ventanas'], 1],
    ['¿Qué revisarías al mezclar valores de dos sensores?', ['Sus unidades', 'El nombre del operador', 'La fuente del informe'], 0],
    ['Falta una medición. ¿Cómo se documenta?', ['Como un cero siempre', 'Como el promedio siempre', 'Como dato faltante'], 2],
    ['¿Qué revela un histograma?', ['La distribución de los valores', 'La contraseña', 'El próximo valor exacto'], 0],
    ['¿Qué se necesita para ordenar eventos de una línea?', ['El tamaño de sus archivos', 'Marcas de tiempo consistentes', 'Un campo de texto libre'], 1],
    ['¿Qué es un valor atípico?', ['Una copia guardada', 'Una etiqueta de lote', 'Un valor inusual respecto al conjunto'], 2],
    ['¿Cómo se evita contar una pieza dos veces?', ['Verificando duplicados por identificador', 'Borrando todos los ceros', 'Cambiando la escala'], 0],
    ['¿Qué documenta un diccionario de datos?', ['Eventos futuros', 'El significado de cada campo', 'Las preferencias visuales'], 1],
    ['Dos variables cambian juntas. ¿Qué sabemos?', ['Una causa siempre la otra', 'Son idénticas', 'Existe una asociación observada'], 2],
    ['¿Cómo probarías un pronóstico para futuros turnos?', ['Con turnos posteriores reservados', 'Con los mismos turnos del ajuste', 'Solo con datos incompletos'], 0]
  ] },
  modelos: { title: 'AI WEEK Curso Intelligent Workflow', questions: [
    ['¿Qué conviene definir antes de elegir un modelo?', ['El problema y el criterio de éxito', 'La animación del botón', 'El tamaño del logo'], 0],
    ['¿Qué ofrece una línea base?', ['Un permiso de acceso', 'Una referencia de comparación', 'Un conjunto de contraseñas'], 1],
    ['¿Qué es una predicción?', ['Una garantía', 'Un dato certificado', 'Una estimación del modelo'], 2],
    ['¿Cuándo conviene incluir revisión humana?', ['Cuando el error tiene consecuencias importantes', 'Solo al elegir colores', 'Nunca'], 0],
    ['¿Qué indica el sobreajuste?', ['Predicciones siempre correctas', 'Buen resultado en entrenamiento y peor en datos nuevos', 'Que faltan archivos'], 1],
    ['¿Qué cambio podría reducir la precisión en producción?', ['Cambiar el título del informe', 'Actualizar un icono', 'Un nuevo tipo de pieza'], 2],
    ['¿Cómo compararías dos modelos?', ['Con el mismo conjunto de evaluación', 'Solo por el nombre', 'Por el tamaño del manual'], 0],
    ['¿Qué registrarías para reproducir una evaluación?', ['La hora del almuerzo', 'Versión de datos, modelo y criterio', 'El estilo del tablero'], 1],
    ['¿Cómo manejarías datos personales innecesarios?', ['Publicarlos', 'Duplicarlos', 'Excluirlos del conjunto'], 2],
    ['¿Qué harías después de desplegar un modelo?', ['Monitorear el desempeño real', 'Descartar las métricas', 'Suponer precisión constante'], 0]
  ] },
  final: { title: 'El despertar' }
};
