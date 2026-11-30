# ANDA AI Odyssey | Propuesta para la Semana de la IA

**Acuerdo de organización · 29 de noviembre de 2026.** Conservar el motor 2D y los personajes para desarrollar el juego sobre un mapa nuevo. El plano actual sirve para medir el motor y construir un piloto de una sala. La prueba inicial reúne a dos personas en redes distintas. Cada una entra al reto de un ponente, contesta, recoge un objeto y ve su posición. Diseño puede trabajar al mismo tiempo en el nuevo recorrido.

**Semana del evento.** Hay tres cursos, cada uno con al menos diez preguntas puntuables. Los cursos son de 13:00 a 16:00. Las preguntas se abren entre las 15:00 y las 16:00 para cualquier participante y los retos diarios cierran a las **22:00 del mismo día**, hora de la sede. El jueves coinciden el reto del ponente y el juego final. Esta propuesta conserva la ventana especial ya acordada para el final, **hasta las 23:59 del jueves**. El viernes queda para resultados y premiación.

## Piloto disponible · 30 de noviembre de 2026

Ya se puede probar una estación completa con el mapa de muestra. El registro aparece antes de cargar el interior. El participante escribe nombre y correo, elige personaje y entra por **Agenda** o por la puerta **Desafío 01**. La cookie de regreso guarda un identificador de sesión. El servidor conserva el correo privado, la respuesta y los puntos. Al recargar durante una pregunta, la cuenta regresiva continúa con el vencimiento original.

| Para ensayar | Qué observar |
|---|---|
| Estación de práctica con `npm run dev` | Abrir la ficha sin activar el reloj. Iniciar una pregunta, contestar y ver los 10 puntos en caso de acierto. Probar una respuesta incorrecta y una expirada. Completar las diez correctamente al primer intento para obtener la insignia. |
| Jueves con `npm run ensayo` | La primera petición inicia el reloj 30 segundos antes del curso. Con ambas aperturas a las 15:00 aparece un solo aviso. La agenda ofrece dos entradas. El curso cierra a las 22:00 y el final permanece abierto hasta el último segundo de las 23:59, hora de Ciudad de México. |
| Avisos en el dispositivo | La agenda ofrece activación y baja voluntarias cuando se configura Web Push. El servidor envía en lotes de diez por minuto y agrupa actividades con la misma apertura. La recepción con la app cerrada requiere una prueba en HTTPS con claves del organizador. |
| Progreso del evento | Hay tres bancos de diez preguntas de ejemplo, 10 puntos por acierto en los cursos y una insignia por curso perfecto. El diagnóstico final de tres decisiones permite ensayar la apertura paralela. Su mecánica y su valor definitivo siguen en manos de la organización. |

**Pruebas ejecutadas.** En Chrome de escritorio y con controles táctiles emulados se completó el registro, se contestó una pregunta y se recuperaron los 10 puntos tras recargar. En el ensayo del jueves se comprobó el aviso conjunto y el acceso directo al final. Una prueba local por HTTP completó 350 solicitudes de 70 sesiones concurrentes, con dos envíos de la misma respuesta por sesión y un único abono por participante. También se probaron los instantes exactos de cierre, la insignia, la baja de avisos, los reintentos de envío y la purga mediante pruebas automatizadas. El transporte de las notificaciones externas fue simulado en esas pruebas.

**Siguiente prueba de campo.** Publicar un ensayo HTTPS con fecha y banco ficticios. Probar con un Galaxy A37 y un iPhone 11 en redes distintas, cerrar la aplicación, esperar el aviso, tocarlo, contestar y recargar. Medir el tiempo hasta poder escribir, el tiempo hasta poder mover al personaje y la recepción de avisos en ambas redes. Repetir la carga de 70 contra el alojamiento. Conservar evidencia de la puntuación y de las horas reales de apertura y entrega.

**Preparación y alojamiento.** Tras el registro, un aviso blanco sobre negro permite continuar en la orientación que prefiera el jugador. La selección prepara primero la animación de reposo y el juego precarga el interior después de elegir personaje. En el entorno local de Cloudflare se aplicó la migración a D1 y se verificaron el registro, la cookie y el abono de una respuesta correcta. La publicación pública sigue pendiente.

**Trabajo pendiente para la semana.** Incorporar el mapa definitivo y sus zonas por día, la actividad inaugural, las mecánicas de los ponentes, los objetos de 5 puntos, el marcador global con top 5 y puesto propio, la presencia multijugador y la exportación de premiación. La lista de abajo conserva la evaluación de la entrega original y el plan completo. Las instrucciones reproducibles del piloto están en la [guía del proyecto](./README.md).

El piloto identifica al participante por su cookie. Para premiar por persona, queda pendiente resolver la recuperación al cambiar de navegador y cómo tratar dos registros con el mismo correo. El ensayo local del Worker pasó con D1. La comprobación de empaquetado con Wrangler en este equipo quedó pendiente porque Windows denegó a su compilador la lectura de un directorio superior.

## 1. Qué recibimos

Revisión del 27 de noviembre de 2026 sobre la copia entregada en la subcarpeta `anda-ai-odyssey/`. La copia incluye código y lockfile, sin historial Git. La consulta al remoto no permitió corroborar la revisión de GitHub. Las conclusiones corresponden a esta entrega local.

| Área | Evidencia en la entrega | Decisión para el evento |
|---|---|---|
| Motor y escenarios | Canvas 2D, cámara, movimiento, colisiones, seis personajes. Hay fachada, guardia, puertas, interior transitable y un jardín de entrenamiento. [Motor](./src/engine/Game.js) · [Plano del interior](./src/scenes/interior/interiorMap.js) | Reutilizar motor, controles y personajes. Diseñar el nuevo mapa por zona y piso. Usar el escenario existente como referencia de escala y movimiento durante las primeras pruebas. |
| Registro y regreso | El formulario pide un nombre de hasta 18 caracteres y admite «Visitante». Guarda nombre, personaje e intro en `localStorage`. Con configuración Firebase replica el perfil bajo un UID anónimo. [Interfaz](./src/ui/UIManager.js) · [Perfil](./src/services/playerProfile.js) | Incorporar alias público, correo privado, cookie de regreso y confirmación de guardado. Quien ya tiene nombre debe poder completar el correo y conservar el personaje. |
| Primer minuto | Hoy se construyen el jardín y fotogramas del avatar y se carga el interior antes del registro. La primera selección da paso a una cinemática de 60 s que se puede saltar. [Arranque](./src/engine/Game.js) · [Cinemática](./src/scenes/cinematic/timeline.js) | Mostrar registro inmediatamente. Cargar la primera zona después del aviso horizontal. Ofrecer la intro como opción, especialmente para quien abre el juego durante una ponencia. |
| Controles y menús | El joystick ya admite ocho direcciones, zona muerta y carrera. Existen botones de acción, salto y gestos. El menú permite cambiar libremente de escenario. La pausa actual pertenece al visor de personajes y el sonido de la intro tiene un interruptor. [Controles táctiles](./src/ui/touch/TouchControls.js) · [Menú](./src/ui/touch/MobileMenu.js) | Reutilizar el joystick. Sustituir el HUD técnico por puesto y puntos, añadir pausa de exploración y volumen. Sacar los saltos de escenario, FPS, visor y ataques del recorrido público. Dejarlos en herramientas de desarrollo. |
| Actividades | La puerta «Desafío 01» abre una tarjeta provisional. El cofre del jardín cambia de estado en memoria. Las puertas del interior responden a posición e interacción. [Accesos](./src/scenes/interior/InteriorScene.js) · [Cofre](./src/scenes/world/InteractionManager.js) | Hay dónde colocar los retos. Faltan calendario, preguntas, intentos cronometrados, registro persistente de hallazgos y mecánica del final. |
| Marcador y red | Hay funciones para guardar una mejor marca y consultar líderes **por desafío**. El juego aún no las invoca. Las reglas admiten un puntaje positivo escrito por su dueño. El cliente usa Firestore Lite. [Resultados](./src/services/firebase/challengeRepository.js) · [Reglas](./firestore.rules) · [Cliente](./src/services/firebase/firebaseClient.js) | Calcular el resultado en servidor, acumularlo por edición y añadir el puesto propio. Implementar presencia y movimiento de otros jugadores. Compartir clasificación y ver otro avatar son dos pruebas distintas. |
| Publicación | Vite genera archivos estáticos. Existen Hosting, reglas, un índice y emuladores. El proyecto por defecto sigue siendo `TU-PROJECT-ID`. [Hosting](./firebase.json) · [Configuración](./.firebaserc) | La compilación estática es reutilizable. Para el evento se propone un servicio externo gratuito que también ejecute el cálculo de puntos y las salas multijugador. La sección 5 detalla el cambio de backend. |

**Comprobación técnica.** En una copia temporal se instalaron las dependencias del lockfile, se revisó la sintaxis de los 66 módulos JavaScript de `src` y pasaron `npm run build` y `npm run lint` con Node 26.13.1. El HTML compilado respondió por HTTP. El JS principal pesa 200,11 kB antes de compresión y 72,02 kB con gzip. Solo la imagen del interior ocupa 1.557.532 bytes. Son medidas del artefacto local. El rendimiento en el teléfono de la empresa y el funcionamiento con la nube del evento necesitan pruebas propias.

**Prueba de juego realizada.** En Chrome 157 para Windows se registró un alias, se eligió uno de los seis personajes y se saltó la introducción. Se entró a pie por la fachada y se llegó desde el pasillo hasta la puerta del primer desafío. Al interactuar apareció «Núcleo 01 · en preparación». En una segunda prueba con pantalla horizontal emulada de 840 × 393 se entró al interior desde el menú y se movió al personaje con un gesto de joystick. En ambos casos, al recargar se conservó el nombre y reapareció la selección. Quedan pendientes las mediciones en el Galaxy corporativo, en Safari real y con el servicio remoto activo.

## 2. Recorrido del jugador

```text
Semana de la IA
├── Entrar desde el QR o la URL
│   ├── Primera visita → nombre visible + correo privado → guardar registro
│   └── Regreso → recuperar perfil, personaje, progreso e intento en curso
├── Prepararse
│   ├── Aviso blanco sobre negro → continuar
│   └── Carga con progreso → personaje + vista del mapa actualizado → jugar
├── Explorar la planta
│   ├── Exterior → recepción y actividad de apertura
│   ├── Interior → estaciones de los cursos y objetos escondidos
│   ├── Segundo piso → laboratorio y reto del jueves
│   └── Acceso independiente del jueves → mapa final → juego con mecánica propia
├── Consultar el menú desde el mapa
│   ├── Contraído → mi puesto y mis puntos
│   └── Desplegado → actividades abiertas, top 5, mi fila, insignias, pausa y ajustes
└── Viernes → clasificación cerrada → verificación del ganador → contacto privado
```

1. **Inicio y registro.** Mostrar de inmediato qué nombre verán los demás y para qué se pide el correo. Validar ambos campos, admitir acentos, permitir corregir el correo y ofrecer reintento si falla el guardado. Confirmar el registro antes de participar por puntos. El correo se usa exclusivamente para contactar al ganador.
2. **Aviso y preparación.** Presentar en letras blancas sobre fondo negro el mensaje «Este juego se disfruta en horizontal. Si usas un teléfono, gíralo para ver la planta completa». Incluir «Continuar» y permitir jugar en vertical. Cargar el escenario inicial con progreso real y acción de reintento. Mostrar el mapa con zonas abiertas, cerradas y nuevas. Al elegir personaje, señalar dónde empieza la siguiente actividad. Al regresar, restaurar una posición válida o llevar a recepción si la zona ya cerró.
3. **Mapa y controles.** Tomar de Pokémon de Game Boy las puertas reconocibles, los trayectos cortos y la señal clara de cuándo se puede interactuar. En móvil, joystick izquierdo, acción contextual a la derecha y un botón de animaciones para saludar o celebrar. En PC, flechas o WASD, E para interactuar y un equivalente de teclado para el gesto. Conservar arte propio. Cada puerta cerrada debe decir qué se abre y cuándo.
4. **Menú contraíble.** Un toque muestra la misión disponible y cómo llegar. El jueves hay dos tarjetas elegibles durante el solape. En la ficha de cada curso se ve el avance, por ejemplo «4 de 10 resueltas · 3 aciertos · 30 puntos», y la insignia cuando se obtiene. Mostrar top 5 y, si el usuario queda fuera, su fila con puesto real. Si ya está entre los cinco, resaltar esa fila una sola vez. Pausa detiene al avatar local y el audio. Volumen y personaje se conservan al volver. Mientras hay una pregunta, el reloj sigue corriendo aunque se abra el menú, se apague la pantalla o se cambie de pestaña. Advertirlo antes de empezar.

## 3. Calendario que se puede ensayar

Para el ensayo se distribuyen los tres cursos de martes a jueves. Cada ponente prepara diez o más preguntas y elige la hora de apertura entre las 15:00 y las 16:00. Un curso que abra a las 15:00 dará siete horas para jugar, incluidas seis después de la charla. Si abre a las 16:00, dará seis. Mostrar «Abre a las …» y «Cierra a las 22:00» en la puerta y en el menú, también para quien se conecte desde otro huso horario. Todos los participantes registrados tienen la misma ventana y las mismas reglas.

| Día | Experiencia que ve el participante | Trabajo de contenido y comprobación |
|---|---|---|
| Lunes | A la inauguración abre la zona de llegada. Una señal guía a la primera estación. Ahí se aprende a interactuar y buscar un objeto. Se puede ensayar una pregunta de práctica, identificada como tal y ajena al marcador de los tres cursos. | Probar el cambio de puerta cerrada a abierta desde una sesión que ya estaba en el mapa. |
| Martes | Se abre el interior de manufactura con el juego del ponente, sus preguntas y un hallazgo nuevo. | Probar entrada, retorno y persistencia del hallazgo del lunes. Publicar la hora de cierre de cada actividad. |
| Miércoles | Se habilita el segundo piso con su estación, preguntas y objetos propios. | Probar ambas direcciones de la escalera y la reaparición de jugadores al cambiar de piso. |
| Jueves | Durante la ventana del curso coinciden su actividad y el juego final. Se puede entrar a cualquiera primero. El final tiene su propio mapa y una mecánica distinta de las de los ponentes. | Crear dos actividades con aperturas y cierres independientes. Ensayar el final con una misión de diagnóstico de una línea simulada. Diseño definirá sus acciones y condiciones de victoria. El cierre del final llega a las 23:59 del jueves. |
| Viernes | La planta queda abierta para consultar el resultado definitivo y celebrar la premiación. | Cerrar el marcador tras el último instante válido del final, conciliar los puntos y aplicar el criterio de desempate antes de anunciar al ganador. |

**Hora oficial.** Para el ensayo usar `America/Mexico_City` y confirmar la sede al fijar fechas. Guardar los límites en UTC y mostrar la hora local de la sede. El servidor acepta una respuesta del reto diario recibida a las 21:59:59.999 y declara cerrado el reto al llegar las 22:00:00. Al iniciar una pregunta a las 21:59:40 quedan como máximo 20 segundos. Advertirlo antes del intento y mostrar el vencimiento más próximo entre sus 60 segundos y el cierre. La excepción del final incluye el último minuto de las 23:59 del jueves y vence exactamente a las 00:00 del viernes. Al abrir o reanudar el juego, actualizar ambas ventanas con la hora del servidor.

**Qué puede aportar cada juego.** En visión artificial el jugador podría identificar un defecto en una pieza. En un curso de datos podría ordenar las etapas de inspección de un lote. El juego final puede pedir que se diagnostique una avería simulada con varias pistas y que se restablezca una línea. Son ejemplos para discutir con los ponentes. Antes de programar cada mecánica, acordar cómo se empieza, qué acción cuenta como respuesta definitiva y cómo se reconoce la victoria. Así, mover una pieza o explorar una pista no consume por accidente el primer intento.

**Entrega del mapa nuevo.** Diseño prepara un croquis con exterior, interior, segundo piso, acceso final, estaciones, objetos y rutas de regreso. Frontend construye una versión caminable con formas simples y prueba puertas, colisiones, cámara, joystick y punto de reaparición. Tras validar las rutas, se incorpora el pixel art. El interior recibido dibuja zonas transitables, obstáculos y puertas con coordenadas de la imagen. Mover una puerta obliga a revisar los tres. Dar a cada curso y objeto un ID estable y asociarlo a su ubicación en cada versión del mapa. Así, al mover un cofre se conservan los hallazgos y el puntaje. Si una coordenada guardada deja de ser transitable, reubicar al jugador en la entrada de esa zona. [Geometría actual del interior](./src/scenes/interior/interiorMap.js)

### Avisos de apertura

**Con el juego abierto.** Al abrir una actividad, presentar un aviso discreto con el nombre, la hora de cierre y la acción «Ver reto». Por ejemplo, «Ya abrió Inspección visual. Hoy puedes jugar hasta las 22:00». El botón lleva a la ficha de la estación y deja al participante decidir cuándo iniciar su intento. Si está contestando otra pregunta, guardar el aviso en el menú y mostrarlo al terminar. Si llega más tarde, la sección «Disponibles hoy» le muestra lo que todavía puede jugar. Estos avisos funcionan sin pedir permisos del navegador.

**Con el juego cerrado.** Ofrecer «Avisarme cuando abra un reto» en los ajustes y después de que el participante haya conocido la primera estación. Al tocarlo, explicar qué recibirá y solicitar permiso de notificaciones. Entregar un aviso Web Push por apertura a cada dispositivo suscrito. En iPhone 11 hay que probar con iOS 16.4 o posterior, añadir la web a la pantalla de inicio y activar los avisos desde esa aplicación. Quien use una pestaña normal de Safari o decline el permiso puede seguir consultando todas las aperturas dentro del juego. Incluir «Desactivar avisos» en el mismo lugar y mantener el correo reservado para premiación. [Web Push en iOS y iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)

**El jueves.** Si los dos retos abren al mismo tiempo, mostrar un solo aviso con ambos horarios y acceso a las dos fichas. Si abren en momentos distintos, avisar al abrir cada uno. A partir de las 22:00, la ficha del curso muestra «Cerrado» y la del final sigue disponible. Si alguien toca una notificación antigua, actualizar la ficha con el estado real antes de ofrecer «Jugar».

**Cómo implementarlo.** La API devuelve la hora del servidor, la versión del calendario y los instantes de apertura y cierre. En primer plano basta programar la próxima transición y volver a consultar al recuperar conexión o foco. Para Web Push, un *service worker* recibe el aviso y abre la ficha al tocarlo. Una tarea del servidor lee el calendario publicado, comprueba la ventana y envía por lotes a las suscripciones activas. Identificar cada envío por edición, actividad, apertura y suscripción para evitar duplicados al reintentar. Limitar la vigencia del mensaje al tiempo que queda del evento, retirar suscripciones caducadas y purgar suscripciones e historial al vencer los diez días. Si una entrega se retrasa, la ficha «Disponibles hoy» sigue siendo la referencia. [Tareas programadas de Workers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Vigencia de mensajes Web Push](https://datatracker.ietf.org/doc/html/rfc8030#section-5.2)

## 4. Puntos, intentos y ganador

**Los tres cursos ofrecen 300 puntos por preguntas si cada ponente prepara el mínimo de diez.** Cada acierto vale 10 puntos, así que un curso de diez ofrece 100. Si un ponente incluye más preguntas puntuables, cada una añade 10 al máximo disponible. Los hallazgos y cualquier puntuación que se acuerde para el juego final se contabilizan aparte de esos 300.

El mismo acierto a los 4 o a los 54 segundos vale 10. En el ensayo se mantiene el límite de 60 segundos por pregunta. Una respuesta incorrecta, vencida o recibida fuera de la ventana vale 0. La asistencia, la velocidad y las insignias aportan 0 puntos adicionales.

| Ejemplo con un curso de diez preguntas | Puntos del curso | Insignia del curso |
|---|---:|---|
| Diez correctas al primer intento | 100 | Sí |
| Nueve correctas a la primera y una corregida en el repaso | 90 | No |
| Siete correctas y tres vencidas | 70 | No |
| Nueve correctas a la primera y una pregunta pendiente | 90 | Se obtiene si la última también se acierta a la primera |

- **Intento puntuable.** Al empezar una pregunta, el servidor entrega su ID, hora de inicio y vencimiento. Para el piloto proponemos puntuar la primera respuesta confirmada. La persona puede repasar después. Al reconectar, el juego recupera el intento o el comprobante que ya tenía. El doble toque y la segunda pestaña producen un único resultado.
- **Insignia de curso perfecto.** Otorgarla una sola vez por participante, curso y edición al completar todas las preguntas puntuables a la primera. El servidor compara los intentos contra la lista completa de la versión publicada. En un curso de doce preguntas, por ejemplo, la insignia se obtiene con doce aciertos. Un envío repetido por pérdida de red conserva el primer resultado. Mostrar la insignia en el perfil y registrar por separado cualquier acreditación de asistencia.
- **Cada easter egg vale 5 puntos**, una sola vez por objeto distinto y participante en la edición. Total semanal = 10 × aciertos puntuables + 5 × hallazgos únicos. Con cuatro aciertos y dos objetos, el total es **50 puntos**. Cambiar de personaje, sala o mapa conserva ese total.
- **Mecánicas y pesos.** Publicar el número de preguntas y puntos que ofrece cada curso. Con diez, doce y diez preguntas, por ejemplo, habría 320 puntos disponibles entre los tres. El juego final conserva su propia mecánica. Si incluye decisiones puntuables, anunciarlas antes de la apertura. Si consiste en una misión de habilidad, proponemos registrar su finalización como logro.
- **Empate.** Como criterio para las bases, ante igualdad de puntos, priorizar más aciertos. Si persiste el empate en primer lugar, sorteo documentado entre los empatados. En la tabla pueden compartir puesto. Un orden estable permite mostrar las cinco primeras filas y el puesto propio.

### Cómo se siente el avance durante un curso

**Propuesta para el piloto.** Organizar las diez preguntas en tres tramos de **3 + 3 + 4** dentro de la mecánica de cada ponente. En inspección visual, por ejemplo, el jugador revisa tres piezas en recepción, tres en la línea y cuatro en la inspección de salida. Empezar con un caso breve y representativo. Al tercer caso se enciende en el mapa el indicador de la primera estación. El jugador puede continuar ahí mismo o volver más tarde mientras siga abierta la actividad.

| Momento | Qué ve y qué puede hacer el jugador |
|---|---|
| Primer acierto | En cuanto llega la confirmación aparece «+10 · 10 puntos en este curso». La explicación ocupa una línea y el botón de la siguiente pregunta ya está disponible. |
| Primer tramo terminado con dos aciertos y un error | La estación se ilumina y muestra «3 de 10 resueltas · 2 aciertos · 20 puntos». El avance cuenta las preguntas resueltas. El marcador cuenta los aciertos. |
| Respuesta incorrecta | El jugador conserva lo ganado, ve una explicación breve y puede seguir de inmediato. Las preguntas restantes siguen ofreciendo sus 10 puntos cada una. |
| Curso terminado | Con siete aciertos se muestra «Curso completado · 7 de 10 aciertos · 70 puntos». Si además encontró un objeto, el resumen desglosa «70 del curso + 5 del hallazgo = 75». Con diez aciertos a la primera también aparece la insignia. |

Guardar el avance tras cada resultado confirmado. Hacer breves las animaciones y permitir continuar mientras se reproducen. El puesto y el puntaje semanal siguen en el menú contraído. Durante las preguntas, dar prioridad al objetivo más cercano y al puntaje personal. Así, incluso quien acaba de incorporarse puede terminar una estación y reconocer lo que consiguió.

## 5. Alojamiento externo, datos y multijugador

**Alojamiento propuesto para el piloto.** Usar Cloudflare Workers Free con Static Assets para servir la compilación Vite en un subdominio HTTPS gratuito. El mismo origen atiende la API. D1 almacena registros y resultados, y un Durable Object con WebSocket por sala transmite los avatares. Funciona desde Internet y permite probar desde datos móviles. El equipo reutiliza el juego en Canvas y adapta los servicios de perfil y resultados existentes. Esta opción supone desarrollar esa API. La ruta Firebase de la entrega sigue siendo útil para la evaluación local. Desplegar Cloud Functions for Firebase requiere activar Blaze. [Recursos estáticos de Workers](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Cloud Functions for Firebase](https://firebase.google.com/docs/functions/get-started)

```text
Dominio público del evento · HTTPS
├── Archivos estáticos → juego, mapa y personajes
├── API del evento → registro, calendario, intentos, resultados y exportación
│   └── Base D1 · registros vinculados por edición y participante
│       ├── cursos y actividades       mecánica, ventana y versión del contenido
│       ├── preguntas y soluciones    orden, opciones y clave privada
│       ├── participantes y sesiones  alias, personaje y referencia de regreso
│       ├── contactos privados        correo del participante para premiación
│       ├── intentos y hallazgos      primera respuesta o primer objeto recogido
│       ├── suscripciones y avisos     dispositivo, apertura y estado de entrega
│       ├── insignias por curso       participante, curso y fecha de obtención
│       ├── asistencia por curso      acreditación independiente si se captura
│       └── clasificación y cierre   aciertos, objetos, total y resultado definitivo
└── Salas WebSocket → posición, dirección y gesto mientras el avatar está conectado
```

**Cuotas que determinan la viabilidad.** Los archivos estáticos servidos directamente son gratuitos. El plan Free admite 100 000 solicitudes diarias al Worker. D1 incluye 5 millones de filas leídas y 100 000 escritas al día. Durable Objects Free requiere almacenamiento SQLite y tiene su propia cuota de 100 000 solicitudes equivalentes y 13 000 GB-s de duración al día. Son límites de cuenta. Operación debe comprobar el consumo de otras aplicaciones y medir un día del evento, especialmente el jueves. [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Cuotas de D1](https://developers.cloudflare.com/d1/platform/pricing/) · [Cuotas de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)

**Qué implican 70 conexiones.** Probar seis salas de hasta 12 jugadores e iniciar con dos mensajes de movimiento por segundo por avatar en marcha. Si los 70 caminan durante una hora, se reciben 504 000 mensajes. Con la relación publicada de 20 mensajes entrantes por solicitud equivalente, son unas 25 200 solicitudes de Durable Objects, más las aperturas y reconexiones. Cuatro horas seguidas a esa intensidad superarían la cuota diaria. Enviar al moverse o saludar, interpolar en pantalla y usar hibernación al quedar inactiva la sala. Mantener las posiciones fuera de D1. Medir también las consultas de clasificación, los intentos y la duración de las salas. Si la proyección excede la cuota, bajar la frecuencia de movimiento y repetir el ensayo. Priorizar respuestas y puntos confirmados si hubiera que desactivar temporalmente la presencia. [Cómputo de WebSockets](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Hibernación de conexiones](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)

**Registro y acceso.** Nombre visible y correo privado. Para recordar literalmente ambos datos en la cookie, el servidor puede emitir una cookie cifrada y autenticada, ligada al participante, con vencimiento máximo en la fecha de purga, `Secure`, `HttpOnly` y `SameSite=Lax`. Proponemos como alternativa almacenar solo una referencia aleatoria al perfil en esa cookie y recuperar los campos en la API. Mantener controles de origen y permisos de propietario. El correo queda disponible exclusivamente para el contacto privado del ganador. Si se exige una sola inscripción por persona, se puede entregar un código individual de participante a distancia o en la sede. Exigir un código exclusivo de quienes entraron a una charla impediría la participación abierta en ese curso.

**Puntaje e insignias verificables.** La API valida sesión, actividad, ventana y versión de la pregunta. Una operación atómica conserva el primer resultado para la clave edición + participante + pregunta. La misma protección aplica al hallazgo y a la insignia por curso. Calcular el total desde esos registros o actualizarlo dentro de la misma operación. El ranking devuelve el top 5 y el puesto propio en el mismo corte. Solo el responsable de premiación accede al correo del ganador. Excluir correos, sesiones y soluciones de la clasificación, la presencia y los registros técnicos.

**Descarga para asistencia y premiación.** Preparar un CSV privado de participación con edición, curso, identificador del participante, nombre registrado, estado de la dinámica, aciertos, total de preguntas e insignia. Una persona que juega desde casa debe figurar correctamente como participante. Si organización necesita constancia de **asistencia al curso**, añadir una marca independiente verificada por el ponente o por el registro de entrada de la sesión. En el CSV de asistencia indicar «confirmada» solo con esa evidencia, y «sin constancia» en los demás casos. Incluir también a quien sí asistió y no jugó si existe lista de asistencia. Ninguno de esos estados desbloquea puntos ni cambia el acceso. Mantener el correo fuera de ambos CSV. Exportar por separado la clasificación definitiva con alias, puesto y total para la premiación.

**Conservación por diez días.** El plazo acordado es de **diez días naturales en total**. La inauguración es el día 1 y el borrado se ejecuta al iniciar el día 11 en la hora de la sede. Publicar fecha y hora de expiración. Tras el cierre, conciliar, premiar y permitir al responsable descargar los CSV antes del vencimiento. Una tarea programada revoca las sesiones, elimina contactos, intentos, hallazgos, insignias, asistencia, clasificaciones, suscripciones de notificaciones, historial de envíos y exportaciones temporales. Verificar cero registros de esa edición y acceso revocado a descargas y cookies. Acordar el custodio y destino de los archivos ya entregados.

D1 Free ofrece recuperación histórica de hasta siete días. Borrar filas al día 10 resuelve la retención de la base activa. Si el plazo exige impedir también la recuperación de datos personales desde copias históricas, antes de cargar datos reales se debe demostrar en ensayo la eliminación o inutilización de esas copias al vencimiento. Una opción a verificar es cifrar los datos identificables con una clave por edición guardada fuera de D1 y destruir todas sus copias en el corte. Registrar la purga sin información personal y aplicar el mismo plazo acordado a las descargas que conserve el equipo. [Recuperación histórica de D1](https://developers.cloudflare.com/d1/platform/limits/)

**Mapa en una URL pública.** La fachada y el interior recibidos identifican una planta concreta. Al preparar el reemplazo, acordar con la sede qué referencias y gráficos del nuevo diseño podrán verse desde Internet.

## 6. Plan de trabajo y primera prueba

### Orden de implementación y optimización

| Entrega | Qué cambiar primero | Cómo decidir el siguiente paso |
|---|---|---|
| 1. Una estación jugable | Conectar la puerta de prueba a la API del calendario y a una pregunta real. Usar esa misma apertura para el aviso en pantalla. | Dos jugadores externos entran desde el aviso, responden y recuperan sus puntos al recargar. El servidor cierra la puerta y las respuestas a las 22:00. |
| 2. Primer minuto en los dos teléfonos | Mostrar el registro antes de construir el jardín. Cargar el interior cuando el recorrido lo necesite y generar los fotogramas del avatar elegido por tandas. Comparar la selección y el primer acceso al interior antes y después para detectar si la espera se trasladó a la puerta. | Medir por separado QR a registro, selección a movimiento y cruce de puerta. Usar las condiciones y metas de la sección 7. Si la entrada al interior se traba, anticipar su carga al acercarse el jugador. |
| 3. Una sala y 70 participantes | Actualizar el HUD cuando cambien sus valores. Medir el tiempo real entre fotogramas y enviar posición únicamente al moverse. Ensayar en A37 e iPhone 11 antes de ampliar el mapa. | En las pruebas de sala llena, comprobar el objetivo de fluidez y que el tiempo de respuesta de la API se mantenga durante la apertura simultánea de los retos. |
| 4. Avisos con el juego cerrado | Añadir alta y baja voluntarias, envío Web Push programado y apertura de la ficha. Usar dos suscripciones reales en ensayo y simular las otras 68 antes de convocar a participantes. | Verificar recepción con los teléfonos bloqueados, apertura del reto correcto y ausencia de envíos tras la baja. Registrar por separado avisos aceptados por el servicio, aperturas desde el aviso e inicios del reto. |

El mayor riesgo de calendario es producir tres mecánicas y un mapa final antes de haber probado una estación completa. Diseño puede avanzar con el croquis y los ponentes con sus preguntas mientras frontend y backend verifican esa primera estación. El piloto de una sala permite estimar por separado el arte, la presencia multijugador y los avisos externos.

**Qué se puede probar hoy.** Desde la carpeta donde está este documento, el siguiente recorrido levanta la propuesta recibida en una PC con Node y npm. Registrar un nombre ficticio, seleccionar personaje, saltar la intro, caminar, hablar con el guardia y recorrer el interior. Con `?touch=1` puede inspeccionarse la distribución táctil. Para el primer ensayo físico usar el build en una URL HTTPS de pruebas y abrirla desde ambos teléfonos.

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

**Secuencia sugerida.** Con una persona de frontend, una de backend, QA y un ponente disponibles, la primera estimación es de 3–5 días hábiles para un piloto de una sala con contenido de muestra, sujeta a tener acceso al alojamiento y los teléfonos. El mapa nuevo, las mecánicas distintas de los cursos, el juego final y la validación de 70 conexiones necesitan estimación propia al recibir croquis y fichas de los ponentes. Conviene validar una ronda completa antes de calendarizar toda la producción.

| Orden | Responsable y dependencia | Actividades concretas | Resultado que permite avanzar |
|---|---|---|---|
| 01 · Hoy | Organización + líder técnico | Nombrar responsables de contenido, mapa, operación, asistencia y premiación. Reservar A37 e iPhone 11. Fijar ciudad, fechas, apertura y cierre por actividad, número estimado de inscripciones y plazo de descarga. | Ficha de edición con pico de 70 conexiones, ventanas de los dos juegos del jueves y fecha de purga identificada. |
| 02 · Hoy, en paralelo | Frontend + QA | Reproducir el arranque con el lockfile. Etiquetar la versión de partida en el repositorio que usará el equipo. Anotar fallos, pesos, tiempo hasta poder escribir y tiempo hasta poder moverse. | Recorrido base reproducible y mediciones en frío para comparar. |
| 03 · Primer contenido y plano | Ponente + diseño | Entregar la ficha de una mecánica con preguntas reales y el croquis del mapa nuevo. Marcar entradas, estaciones, escalera, accesos del jueves y objetos con ID. Preparar en paralelo una sala simple para el piloto. | Se puede ensayar la lógica de preguntas mientras se dibuja la planta. El ponente identifica qué acción confirma cada respuesta. |
| 04 · Entorno gratuito | Backend + operación, tras 01 | Crear entorno de ensayo con datos ficticios en el plan gratuito. Servir el build por HTTPS, configurar la API, D1, salas WebSocket y purga programada. Restringir descarga y datos personales. | Una URL externa permite registrar y recuperar el perfil desde datos móviles. Las cuotas y la purga tienen un responsable. |
| 05 · Primera pantalla | Frontend + backend, tras 02 y 04 | Mostrar formulario, explicar uso del correo, guardar perfil y cookie. Diseñar estados de carga, error y regreso. Añadir aviso horizontal, selección con la zona actual y reanudación. | Registro completo desde PC y móvil. El otro participante solo ve el alias. |
| 06 · Núcleo competitivo | Backend, tras 03 y 04 | Publicar calendario con hora de servidor. Aplicar el cierre diario de las 22:00 y la excepción del final. Implementar intentos con comprobante, 10 puntos por acierto, 5 por hallazgo e insignia por curso perfecto. | Dos jugadores ven la misma ventana, pueden obtener el mismo resultado y reciben un único comprobante por respuesta. |
| 07 · Una zona de punta a punta | Frontend, tras 03 y con API de 06 | Conectar la estación y el objeto por ID. Mostrar el aviso de apertura, su hora de cierre y la ficha del reto. Integrar avance, HUD, pausa, volumen y personaje. | Una persona ve la apertura y llega a sus primeros puntos. El aviso respeta una pregunta en curso. Cambiar de zona conserva el progreso. |
| 08 · Presencia | Frontend + backend, en paralelo con 07 | Sincronizar dos avatares, dirección y gesto en la misma sala. Probar cambio de zona, desconexión y vuelta. Limitar actualizaciones y comprobar que una sala ajena queda aislada. | Un A37 y un segundo equipo en redes distintas se ven, se saludan y conservan su marcador al reconectar. |
| 09 · Piloto observado | QA + organización, tras 05–08 | Invitar a asistentes y a personas que no tomaron el curso. Medir el tiempo desde que entran al reto hasta el primer acierto y cuántos llegan a las preguntas 3, 6 y 10. Preguntar en qué momento sintieron que avanzaban o que el juego se hacía pesado. Comparar la exportación con los registros del ponente. | Ambos grupos pueden explicar qué ganaron tras la primera estación. Si se detienen al cambiar de tramo, revisar esa transición y repetir la prueba. Contrastar la asistencia confirmada con el registro del ponente. |
| 10 · Semana completa | Diseño + frontend + ponentes, tras validar el piloto | Incorporar el mapa nuevo por zonas, colisiones, accesos y reaparición. Implementar cada mecánica y sus preguntas. Dar al final su propio objetivo, controles o acciones y condición de victoria. Ensayar los dos órdenes posibles el jueves. | Cada ponente aprueba su estación y el responsable del final aprueba el juego de cierre. Los dos accesos del jueves funcionan simultáneamente. |
| 11 · Ensayo y liberación | QA + operación, tras 10 | Simular aperturas, solape del jueves, cierre diario, cierre del final y purga. Ensayar 70 conexiones mientras salen los avisos. Revisar latencia, consumo de cuotas, exportaciones y versión recuperable. | Se puede puntuar con normalidad durante el envío. El calendario del juego funciona aunque un dispositivo no reciba el aviso externo. |
| 12 · Evento y premiación | Guardia + organización | Vigilar aperturas, errores y cuotas. Acompañar los dos juegos del jueves y el cierre. Conciliar, contactar en privado al ganador y entregar los CSV antes de la purga. | El custodio confirma recepción de los archivos y operación verifica purga, caducidad de sesiones y cierre de descargas. |

**Entrega de los ponentes.** Por curso pedir responsable, día, hora de apertura dentro de 15:00–16:00, cierre diario a las 22:00, mecánica, condición de finalización y al menos diez preguntas puntuables. Verificar ese mínimo antes de publicar y comunicar cuántos puntos ofrece cada estación según sus preguntas. Por pregunta, pedir ID, enunciado, opciones o acción esperada, respuesta correcta y explicación. Por objeto, ID, pista y ubicación. Comprobar que la versión aprobada tiene todas las preguntas necesarias para la insignia y que cada una es accesible en el mapa. Publicar el máximo de puntos antes de la apertura. Si se corrige una pregunta en vivo, acordar un criterio único para recalcular tanto puntajes como insignias, conservando el comprobante original hasta el vencimiento de los datos.

## 7. Compatibilidad y criterios de salida

**Equipo mínimo.** Samsung México publica para el Galaxy A37 5G de referencia (SM-A376BDGCLTM) 6 GB de RAM, 128 GB de almacenamiento y pantalla de 6,7 pulgadas, 1080 × 2340 y hasta 120 Hz. Registrar el SKU, memoria, Android, versión del navegador, ahorro de energía y políticas del equipo entregado por la empresa. La compatibilidad se decide con esa unidad en mano. [Ficha de Samsung México](https://www.samsung.com/mx/smartphones/galaxy-a/galaxy-a37-5g-awesome-graygreen-128gb-sm-a376bdgcltm/)

| Plataforma de aceptación | Ejercicio específico además del recorrido común |
|---|---|
| Galaxy A37 corporativo, Chrome Android | QR desde cámara, Wi‑Fi de sede y datos móviles, teclado de correo, joystick mientras se pulsa acción, giro a mitad del recorrido, pantalla bloqueada y regreso. Si la empresa distribuye Samsung Internet o Edge, repetir con esa versión. |
| iPhone 11 físico, Safari iOS | Mínimo propuesto para iOS. Anotar versión del sistema y de Safari. Probar teclado de correo, giro, márgenes seguros, barras del navegador, audio tras tocar y retorno desde segundo plano durante una pregunta. Reabrir Safari, restablecer la sesión y verificar el mismo puntaje e insignia. |
| PC Windows, Chrome y Edge | Recorrer todo con teclado y ratón, incluida selección y preguntas. Probar ventana pequeña, zoom de texto, cambio de pestaña y foco al cerrar menús. |
| Mac, Safari | Ejecutar registro, audio, entrada al interior, marcador y reanudación. Emparejar después este equipo con un Android para ver ambos avatares. Si habrá Chrome en iOS, añadir un pase por esa aplicación. |

**Optimización futura pendiente · Samsung Galaxy A15 5G y iPhone 8.** Después del primer ensayo físico con el A37 y el iPhone 11, repetir el mismo recorrido en un A15 5G con Chrome y un iPhone 8 con Safari. Anotar la versión instalada del sistema y del navegador, el tiempo hasta poder escribir y moverse con caché fría, las pausas al cruzar la puerta y la respuesta del joystick mientras se pulsa acción. Bloquear y reabrir el teléfono durante una pregunta para verificar que conserva el progreso y el vencimiento. Priorizar los ajustes según el tramo que falle y repetir la medición en el mismo equipo.

**Costo de renderizado que medir.** La entrega inicial precalculaba 240 fotogramas del personaje, unos 11,25 MiB de píxeles a 96 × 128 × 4 bytes, además de los demás lienzos y fondos. El piloto prepara 64 fotogramas al inicio, genera el resto por tandas y limita la actualización del HUD a cinco veces por segundo. Medir el intervalo real entre fotogramas al moverse y al entrar al interior para detectar si la espera se desplazó a la puerta. [Chrome DevTools](https://developer.chrome.com/docs/devtools/remote-debugging/) · [WebKit Web Inspector](https://webkit.org/web-inspector/enabling-web-inspector/)

| Prueba | Procedimiento y evidencia esperada |
|---|---|
| Arranque, fluidez y lectura | En el A37 proponemos llegar al formulario en ≤ 3 s desde abrir el QR y controlar la primera zona en ≤ 5 s desde confirmar personaje, con caché fría, 10 Mbit/s y 100 ms de ida y vuelta. Registrar por separado carga entre aviso y selección. Hacer al menos diez entradas. En un recorrido de dos minutos con sala llena, buscar percentil 95 del tiempo por fotograma ≤ 33,3 ms. Repetir veinte minutos para detectar calentamiento, crecimiento de memoria y recargas. |
| Controles y accesibilidad | Caminar, girar y soltar el joystick mientras se pulsa acción con el otro pulgar. Cambiar de orientación con teclado y menú abiertos. Los controles deben caber sin solaparse. Proponer áreas táctiles de al menos 44 × 44 píxeles CSS, texto ampliable, respuesta sin depender del color, foco visible y opción de reducir destellos. |
| Ventanas y puertas | Con reloj de ensayo, abrir a las 15:00 y repetir con una apertura a las 16:00. Recibir una respuesta a las 21:59:59.999 y otra a las 22:00:00. Esperar aceptación y cierre, respectivamente. El jueves, a las 22:01 solo el final sigue abierto. A las 00:00 del viernes también cierra. Repetir con pestaña antigua y otro huso. |
| Notificaciones | En el A37 y el iPhone 11 físico, probar primer plano, juego cerrado, permiso concedido o rechazado, baja voluntaria y regreso tras perder señal. Abrir el mismo evento en dos pestañas, reintentar un lote y tocar un aviso después del cierre. Verificar un solo aviso por apertura y dispositivo, enlace correcto y cero interrupciones de intentos. En el iPhone repetir desde Safari normal y desde la web añadida a inicio. |
| Puntaje, intentos e insignias | Dos aciertos iguales a los 4 s y 54 s dan 10 cada uno. A los 60 s el intento vence. Comprobar que publicar un curso con nueve preguntas requiere completar la décima. Tres cursos perfectos de diez deben dar 300 puntos y tres insignias. Con diez, doce y diez preguntas deben dar 320. Reanudar entre estaciones y probar corrección tras un error, pregunta pendiente, doble envío y repetición de hallazgo. Comparar comprobantes, insignias y top 5, incluida la fila propia fuera del top. |
| Identidad, informes y retención | Incluir un asistente que jugó, una persona que jugó a distancia y un asistente que no jugó. Contrastar CSV de participación y CSV de asistencia. Confirmar que solo premiación consulta el correo del ganador. Adelantar el reloj al corte de diez días y verificar purga y acceso revocado a las descargas. |
| Pico de 70 conexiones | Conectar un A37 y un iPhone 11 físicos más 68 clientes de prueba al mismo tiempo. Ensayar 70 registros, movimientos, respuestas simultáneas y reconexiones, con ambos juegos del jueves activos. Medir errores, latencia de la API (meta p95 ≤ 750 ms ida y vuelta), duplicados, mensajes y cuotas diarias proyectadas. Repetir con 85 conexiones como margen de ensayo si queda cuota. |
| Caída y cierre | Cortar la red durante una respuesta. Al reconectar, consultar el comprobante si el servidor la recibió; en otro caso rige el vencimiento original. Sin API mostrar estado pendiente y permitir exploración local. Con presencia caída, probar el circuito individual. Ensayar retirada de una actividad, reversión de versión compatible y reconstrucción del ranking, incluyendo empate en primer lugar. |

**Salida a producción.** Abrir cuando pase el recorrido en Galaxy A37 y Safari de iPhone 11, se sostengan 70 conexiones en el plan gratuito, las dos actividades del jueves sean accesibles y los reportes de ensayo concilien puntajes, insignias y asistencia. Durante la semana, operación comprueba desde el QR el calendario, las salas, las confirmaciones y las cuotas. Guardar una versión recuperable del juego y un control para pausar intentos nuevos por actividad. Antes de la apertura acordar qué ocurre con los intentos activos si se interrumpe un curso.

## 8. Decisiones que siguen abiertas

| Responsable | Decisión | Supuesto para el ensayo |
|---|---|---|
| Organización + ponente | Fijar el minuto de apertura de cada reto, la hora de apertura del final y la zona de la sede. | Ensayar en hora de Ciudad de México con cierre diario a las 22:00 y con el final del jueves activo hasta las 23:59. |
| Diseño + ponentes | Entregar croquis del nuevo mapa, mecánica y cantidad de preguntas de cada curso, y regla de victoria y participación en el marcador del juego final. | Una sala de prueba, un curso completo y un prototipo de la mecánica final. |
| Responsable del concurso | Aprobar el manejo de repaso, vencimiento de 60 s y desempate. | La primera respuesta confirmada puntúa. Un curso perfecto otorga una insignia de reconocimiento. |
| Organización + datos | Designar al custodio de la descarga y acordar qué evidencia acredita la asistencia por curso. | Contar desde la inauguración, exportar participación y asistencia acreditada por separado y purgar al iniciar el día 11. |
| Operación + QA | Confirmar cuotas suficientes durante el jueves, versión de iOS disponible y disponibilidad de los equipos físicos. | Galaxy A37, iPhone 11 y prueba concurrente de 70 participantes en el servicio gratuito. |

**Primer hito demostrable.** Una persona que asistió al curso y otra que juega desde fuera entran al mismo reto, aciertan todas las preguntas y reciben la misma insignia y los mismos puntos. El informe del curso permite identificar a quien tenga asistencia confirmada. Cambiar la sala provisional por una zona del nuevo mapa conserva ambos resultados.
