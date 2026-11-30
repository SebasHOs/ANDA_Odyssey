// Contenido de ensayo. Los índices de respuesta se quedan en el servidor.
export const courses = {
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
  modelos: { title: 'Decisiones con IA', questions: [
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
  final: { title: 'Diagnóstico final', questions: [
    ['El sistema de inspección empieza a rechazar piezas buenas al cambiar de turno. ¿Cuál es tu primera comprobación?', ['Revisar iluminación y muestras recientes', 'Retirar todas las etiquetas', 'Ignorar los rechazos'], 0],
    ['La cámara cambió de posición. ¿Cómo compruebas el ajuste?', ['Contando solo piezas buenas', 'Probando muestras buenas y defectuosas conocidas', 'Quitando la revisión'], 1],
    ['La prueba vuelve a ser fiable. ¿Qué haces antes de cerrar el incidente?', ['Borrar el historial', 'Desconectar los sensores', 'Registrar el ajuste y acordar seguimiento'], 2]
  ] }
};
