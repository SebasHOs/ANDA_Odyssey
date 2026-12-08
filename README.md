# ANDA AI ODYSSEY

Videojuego de la Semana de la IA. *The future is yours to build.*

Juego 2D en Canvas con seis personajes, joystick táctil y teclado. El piloto añade registro por nombre y correo, una agenda accesible desde el mapa, preguntas cronometradas y avisos de apertura.

- **Frontend:** JavaScript (módulos ES) + Vite. Sin frameworks.
- El piloto utiliza un Worker de Cloudflare para servir la web y la API en el mismo dominio. Durante el desarrollo, Vite sirve ambas partes localmente.
- El registro y los intentos se guardan en SQLite local o en Cloudflare D1 al publicar. Una cookie de sesión permite retomar la partida en el mismo navegador. El prototipo conserva su integración opcional con Firebase.

## Puesta en marcha

Usa Node.js 22.13 o posterior con soporte de `node:sqlite`. Ejecuta estos comandos en la carpeta que contiene `package.json`.

```bash
npm ci
npm run dev          # abre http://localhost:5173
```

En el ensayo local, **`npm run martes`** abre el Piso Pilot después del registro y de elegir personaje. En el evento se entra por las flechas al oeste de War Room con **E** o **Acción**, desde que abre el curso del martes; después de las 22:00 se puede seguir entrando para recorrer el piso y buscar sus secretos. El piso empieza **a oscuras** (penumbra fría, la linterna del jugador, lámparas que parpadean y luz de emergencia roja) y **la energía de la planta se restablece al completar las preguntas**, bien o mal; el mensaje de inicio lo avisa sin decir cuántas son. Durante el apagón suena música tétrica y, con la energía de vuelta, una música tranquila; las dos se sintetizan en el navegador (`src/modes/pilotMusic.js`) y siguen el volumen de música de los ajustes. Si pasa un minuto sin encontrar al siguiente personaje, aparece un **rastro de energía**: una línea luminosa difuminada en el suelo que lleva hasta él; la primera vez, una tarjeta explica qué es. Al entrar aparece un **mensaje de inicio** con los cinco personajes, el set de cada uno, dónde encontrarlos, las reglas y los secretos. Los personajes (las **Super Powers**) son los cinco distintos del que juega y se visitan en cualquier orden. Acércate a un rombo verde y la pregunta se abrirá junto al mapa. Puedes caminar con teclado o joystick, o pulsar **Seguir ruta** para ir al siguiente. La salida está junto a la escalera sur.

El curso tiene **35 preguntas en cinco sets de siete** (`server/tuesdayQuestions.js`): el set 1 lo atiende el primer personaje, el 2 el segundo, etc. Los títulos de los sets y sus ubicaciones están en `src/modes/pilotSets.js`. El piso se dibuja con las mismas piezas y el mismo motor que la planta baja: `src/scenes/pilot/pilotFloor.js` recorta la zona de producción de `productionMap.js` (SMT 1 y 2, Selectiva, Test, Final Assembly, Data IO, A&R, Servicios, Mantenimiento y War Room), la cierra como escenario aparte y fija los lugares de los personajes (`NPC_SPOTS`, en píxeles del plano de la planta baja). Dentro de un set las preguntas van en orden. Cada pregunta empieza con 20 segundos al encontrar al personaje. Un acierto te devuelve al mismo lugar y la siguiente se abre tras un momento. Cuando te equivocas o vence el plazo, ves la respuesta correcta y puedes cerrar el diálogo. El enlace local `/?prueba=cuestionario` permite ensayar las 35 preguntas sin sumar puntos, con la misma interacción en el mapa.

## Misiones de la semana

Cualquier persona registrada puede jugar cuando abre cada misión, haya asistido o no a la sesión presencial. La agenda muestra dónde empezar y presenta las siguientes actividades con el mismo nombre en los avisos y el simulador.

| Día | Misión | Horario de juego (Ciudad de México) | Dónde se juega |
|---|---|---|---|
| Martes | Misión 1 | 15:00–22:00 | Piso Pilot, junto a War Room. Acércate a los Super Powers. |
| Miércoles | Misión 2 | 11:00–22:00 | Autocobro del Mini Oxxo. |
| Jueves | Misión 3 | 17:00–22:00 | Cuestionario en la agenda y cinco retos de Flow Factory en Pilot Room AME. |

Los horarios se muestran en hora de Ciudad de México. La inauguración del lunes es de 15:00 a 16:00. La ceremonia de cierre del viernes está prevista de 14:00 a 15:00, con horario tentativo. El martes el curso es de 13:00 a 15:00, el miércoles de 09:00 a 11:00 y el jueves de 14:00 a 17:00.

Con `npm run dev` y el calendario vacío, **Agenda → Simulador de la semana** permite elegir un día y una hora de Ciudad de México. El lunes hay práctica de bienvenida. Cada pregunta da 20 segundos. En el Piso Pilot del martes, un acierto suma 100 puntos más un bono lineal de hasta 100 por rapidez. A los 5, 10 y 15 segundos da 175, 150 y 125 puntos. Un error o una respuesta recibida a los 20 segundos da cero. La insignia requiere acertar todas a la primera.

Si sales antes de consumir 10 segundos y aún no elegiste respuesta, se guarda el tiempo utilizado. Puedes volver a la misma pregunta durante el horario del curso. A partir de los 10 segundos el reloj sigue corriendo al salir. La clasificación conserva la primera partida por registro. El resumen muestra puntos y aciertos, permite repetir como práctica y ofrece **Salir a Planta**.

El miércoles, **El Millón de la IA** está en el Mini Oxxo. Al escanear un producto y pagar, un vórtice lleva al jugador al foro del autocobro. Las partidas nuevas sortean dos preguntas fáciles, dos medias, dos difíciles y una última al azar sin repetir. El concurso ofrece 50:50, llamada y público. El premio se asegura en los peldaños dos y cuatro. El primer fallo, el vencimiento, el retiro o el séptimo acierto cierran la partida con un ticket. El concurso aporta hasta 7 000 puntos a la clasificación. Los premios de la escalera son ficticios. El jueves, **Touch Point** abre desde la consola de Pilot Room AME del mezzanine o desde la ficha del curso. Reparte hasta 100 puntos entre trivia, flujo y velocidad. El cuestionario de diez preguntas ofrece hasta 6 900 puntos y activa la espera del final. Ambas actividades del jueves abren al terminar la sesión del jueves y cierran a las 22:00 de Ciudad de México.

El jueves, el correo del final llega a cada participante 15 minutos reales después de completar el cuestionario de Misión 3. Cada acierto recibido hasta las 23:59 de ese día aporta 1 punto de desempate. El viernes todos pueden empezar o continuar hasta las 23:59. La clasificación compara primero puntos de misiones y después puntos de desempate. Quienes igualen ambos valores comparten puesto.

El reloj de pruebas avanza en tiempo real y lo comparten los dispositivos conectados al mismo servidor. Cambiar de día conserva las respuestas enviadas. `npm run ensayo` empieza 30 segundos antes de que abra el curso del jueves para probar los avisos. Ambos modos usan SQLite de prueba. Con una fecha real en `EVENT_MONDAY`, el desarrollo normal usa el reloj real. Para la estación de práctica libre anterior, deja la fecha vacía y ejecuta `npm run dev -- --mode practica`.

## Menú principal

Primera pantalla tras la cinemática del logo (`src/ui/menu/`). Muestra el nombre del registro, el
personaje elegido con su animación de reposo, la puntuación real (`GET /api/standing`) y el día de
la AI Week. Sus cuatro secciones viven en `src/ui/menu/panels/`:

| Sección | Qué hace |
| --- | --- |
| **Jugar** | Entra a la planta o continúa en la última escena (`pxlab.scene`). La agenda sigue decidiendo qué retos están abiertos |
| **Elegir personaje** | Los seis del registro, con descripción y rasgos. Guarda en el perfil y replica en `POST /api/character` |
| **Tablero de posiciones** | `GET /api/leaderboard`: podio, clasificación y tu fila resaltada. Sin datos de ejemplo |
| **Ajustes** | Volumen general, música, efectos, silencio, pantalla completa y reducir animaciones (`src/services/settings.js`) |
| **Controles** | Teclado, táctil y Touch Point, tomados del código real |

El **día** sale de la fecha civil de Ciudad de México comparada con el lunes de la edición
(`src/services/eventWeek.js`); con el calendario vacío usa la AI WEEK 2026 (7–11 de diciembre).

Los ajustes de audio llegan a todos los módulos por `src/services/audioBus.js`: cada uno registra
su nodo de salida y el bus aplica volumen y silencio sin tocar sus mezclas internas. El menú se
reabre desde **⌂ Menú principal** en la barra de herramientas.
## Cinemática del logo

Tras la pantalla de carga se reproduce la cinemática del logo (`src/scenes/intro/LogoIntro.js`, unos 13 s con música chiptune sintetizada con Web Audio). **▶ Iniciar** la arranca con sonido; en **PRESS START** se cierra con Enter, Espacio, E o un toque, y **Saltar** o Esc la interrumpen antes. Con `prefers-reduced-motion` no se muestra. Está adaptada de la página independiente `Anda-AI-Odyssey-Intro.html`; el logo vive en `src/assets/images/intro-logo.webp`.

## Cinemática de introducción · 180 s

La intro larga de la AI Week vive en `src/scenes/cinematic/`. La original de 60 s no se
tocó: se reproduce dentro de una línea de tiempo global de tres minutos, y lo nuevo
—`extended.js`— se vuelca sobre la clase con `Object.assign(Cinematic.prototype, …)`.

| | Acto | |
| --- | --- | --- |
| 0:00–0:35 | Del espacio a HARMAN AME B3 | nuevo |
| 0:35–1:20 | Oficina, absorción, túnel y universo digital | la original, 0–45 s |
| 1:20–1:58 | Aparición del equipo | nuevo |
| 1:58–2:33 | Un mundo por descubrir | nuevo |
| 2:33–3:00 | Llegada a la planta y gran revelación | la original, 45–60 s |

Sigue siendo **determinista**: cada fotograma es función pura del segundo `T`, así que
saltar a cualquier instante da siempre la misma imagen. El botón **Saltar** y `Esc` la
interrumpen en cualquier momento, y al terminar devuelve el control sola.

Cada miembro del equipo habla con su propio rótulo y el color de su personaje; el resto
lo dice ANDA. **Las voces son opcionales**: si algún día se dejan archivos mp3 en
`public/assets/vo/` se reproducen solos, y mientras no existan la narración se queda como
texto en pantalla, que es como se juega hoy. Toda la música sigue sintetizada con Web
Audio.

## Probar el final

En la agenda del jueves, termina las diez preguntas del curso. Puedes cerrar la pestaña y regresar en el mismo navegador. Al cumplirse los 15 minutos, el escritorio recibe un correo y el teléfono muestra una notificación simulada dentro del juego. El aviso de correo permite seguir explorando. Tras 15 segundos de búsqueda, una flecha en el borde de la vista indica dónde leer el correo. La misma guía señala las misiones abiertas, sus estaciones pendientes y los controles de las preguntas que quedan fuera de la pantalla. Los secretos se descubren explorando. En planta baja se puede leer el correo en el registrador del pasillo de Nóminas o al sentarse en su computadora. En el mezzanine, los 95 puestos con computadora abren el mensaje al sentarse. El viernes también hay acceso para quien no hizo el curso. El examen guarda los intentos en el servidor. Las dos primeras preguntas dan 60 segundos y las siguientes 25, 20 y 18 (`FINAL_SECONDS` en `questions.js`).

Con `?debug=1` la espera del final dura 10 segundos y el examen corre en un guardado de prueba. Para abrir una escena sin registro, agrega `&fase=` con un nombre o número de la tabla. Los números inician una prueba nueva de esa escena. La dirección se actualiza con el nombre de la fase para poder recargar y continuar. Agrega `&touch=1` o `&touch=0` para forzar la versión móvil o de PC.

| Número | Fase | Qué probar |
| --- | --- | --- |
| 0 | ESPERA | Cerrar y volver pasados diez segundos |
| 1 | CORREO | PC: escritorio con bandeja de correo. Móvil: notificación que baja desde arriba |
| 2 | FABRICA | Instalar diez chips en los zócalos del pecho de los robots naranjas. Cada chip queda a la vista. La alarma se activa después del décimo montaje |
| 3 | TEST_AGI | Contestar cinco preguntas, incluida la del reloj. Desde la tercera, las manos sujetan al jugador y hay menos tiempo. Fallar una para ver el fondo borroso. Al terminar, aviso de emergencia |
| 4 | DESPERTAR | Arrastrar para mirar, bajar la vista, tocar el celular y leer el chat |
| 5 | HACKEO | Escuchar al anfitrión pasar de maestro de ceremonias a voz corrupta y esperar la terminal |
| 6 | FIN | Agradecimiento, la cabeza que gira y te descubre, y apagado de TV. Dura cerca de un minuto |

El orden de la historia es ESPERA, CORREO, HACKEO, FABRICA, TEST_AGI, DESPERTAR y FIN. La fase y el avance (chips instalados, respuestas, mensajes) se guardan en `localStorage` con la clave `anda.final.v2`. Tras recargar, un toque reactiva el audio y la escena sigue donde iba. Con teclado, Espacio toma y coloca en la fábrica, y las flechas mueven la mirada al despertar.

| Archivo en `src/finale/` | Contenido |
| --- | --- |
| `play.js` · `session.js` · `gate.js` | Máquina de estados, guardado y conexión con la agenda |
| `desktop.js` · `eye.js` · `hack.js` | Correo, ojo del anfitrión, libreto y terminal |
| `factory.js` | Banda, arrastre y etapas de miedo (`CROSSING`, `thoughts`, `crew`), mano (`GLOVE`), zócalo frontal (`SOCKET`) y rostros en fila (`FILE`, `ARRIVES`) |
| `exam.js` · `horde.js` · `grasp.js` · `emergency.js` · `questions.js` | Test, robots, manos sobre el jugador, aviso de emergencia y preguntas. El servidor usa el mismo `questions.js` |
| `awakening.js` · `ending.js` | Panoramas, chat y cierre |
| `screen.js` · `audio.js` · `view.js` · `final.css` | Lienzo pixel, sonido sintetizado, DOM y estilos |

### Arte del final

Los sprites son provisionales. Para cambiar uno, sustituye el archivo con el mismo nombre en `public/assets/final/`. Conserva las proporciones y los puntos de anclaje de la tabla. Los PNG llevan fondo transparente.

| Archivo | Tamaño | Uso y anclaje |
| --- | --- | --- |
| `chip-ia.png` | 36×26 | Circuito con pines dorados. Se ve en la bandeja, en la mano y encajado en el pecho del robot |
| `mano-guante.png` | 800×780 | Cinco cuadros de 160×390. La primera fila dibuja la mano y la segunda los dedos que sujetan el chip |
| `robot-trabaja-1.png` · `robot-trabaja-2.png` | 110×168 · 100×168 | Vistas posteriores de los trabajadores |
| `robot-mira.png` · `robot-mira-alerta.png` | 98×168 · 99×168 | Robot frontal con ojos cian o rojos. Los pies marcan la base. Sobre la banda, el zócalo queda a 84 px de la base |
| `robot-amenaza.png` | 124×168 | Robot alerta con la mano extendida |
| `robot-rostro.png` · `robot-rostro-alerta.png` | 135×140 · 125×140 | Retratos para los bordes de la pantalla |
| `mano-cara.png` | 600×250 | Tres cuadros de 200×250 para el agarre del robot |
| `mirada.png` | 1200×216 | Seis cuadros de 200×216. El casco gira de espaldas hasta mirar al jugador |
| `fabrica-fondo.webp` | 760×460 | Nave oscura. Horizonte a media altura |
| `clinica-fondo.webp` | 760×460 | Sala del test. Horizonte a media altura, cámara a 1.62 m |
| `puerta-metal.webp` | 300×420 | Hoja izquierda. La derecha se refleja |
| `panorama-oficina.jpg` | 2172×724 | Despertar, escritorio |
| `panorama-linea.webp` · `panorama-sala.webp` | 1440×480 | Despertar, línea SMT y sala de juntas. Monitor y celular se ubican en `rooms` (`awakening.js`) |
| `reflejo-mejilla.png` | 150×120 | Cara reflejada en el monitor, con la marca del teclado |
| `celular-apagado.png` · `celular-encendido.png` | 50×56 | Celular sobre la mesa |
| `robot-avatar.png` · `robot-avatar-alerta.png` | 96×96 | Retrato tomado de `robot_ai_week_2026.png`, ojos cian y rojos |
| `escritorio-fondo.webp` · `movil-fondo.webp` | 640×360 · 220×460 | Fondos de PC y móvil |
| `iconos.png` | 224×16 | Tira de 14 iconos de 16×16. El orden está en `view.js` |

El anfitrión es un ojo sin nombre que se dibuja por código en `eye.js`.

**Voces.** Miguel, la voz de ElevenLabs de la introducción del curso, interpreta la primera felicitación de JARVIS (`guia-inicio.mp3`) y las tres intervenciones del robot naranja en el epílogo (`guia-quien.mp3`, `guia-ahi.mp3` y `guia-veo.mp3`). Los cuatro cortes se sirven desde `public/assets/final/voces/`. Cada intervención del robot tiene su propio archivo para sincronizarla con su mirada y su subtítulo.

Desde «¡Estoy muy orgulloso de ti!», JARVIS usa la voz Piper es_MX-ald-medium. El coro de la fábrica usa es_MX-claude-high. La fanfarria, el aplauso y el eco se sintetizan en `audio.js`. [Ficha de ald](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) · [Ficha de claude](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/claude/high/MODEL_CARD).

**Fuentes.** VT323 y Jersey 15, con licencia SIL OFL incluida en `fuentes/`.

## Reto 01 · La primera conexión

Primera misión del día 1, en el **comedor** de la planta baja, convertido en la sede de la AI
Week: pantalla con el rótulo **AI WEEK 2026** en el muro norte, asistentes sentados que
conversan y beben, luz de las lámparas sobre el suelo y un rótulo pintado en el pasillo.

Al entrar, una breve cinemática recorre la sala, muestra el rótulo de la misión y deja al
jugador frente a la anfitriona; se puede saltar con el botón, con `Enter` o con `Escape`, y si
algo la atascara se salta sola a los siete segundos. Luego hay que recorrer el comedor y
completar **cinco estaciones**, en el orden que se quiera. Dura dos o tres minutos.

**Cinco interacciones distintas**, no cinco terminales iguales:

| Estación | Qué es | Tema |
| --- | --- | --- |
| 01 | Ana, la anfitriona, junto a la puerta | Herramienta aprobada |
| 02 | Marco, un asistente con su café | Criterio ante la IA |
| 03 | Computadora de práctica de prompts | Prompt Master |
| 04 | Diego, seguridad de la información | Seguridad digital |
| 05 | Terminal central, bajo la pantalla grande | Propósito |

**Marcadores de misión.** Sobre cada estación flota un rombo: **azul** mientras está
pendiente, **dorado** cuando el jugador la tiene al alcance de la mano y **visto verde** al
resolverla. Nunca se pinta en verde antes de responder: el estado viene del servidor.

**Diálogo de RPG.** Retrato pixel art del personaje —o de la pantalla, en las estaciones que no
son personas—, nombre, texto que se escribe letra a letra, respuestas con teclado (`↑` `↓`,
`Enter`, `1`–`3`), con ratón o con el dedo, y animación de los puntos ganados. Mientras el
panel está abierto el jugador no se mueve.

**HUD de misión:** nombre del reto, progreso de las cinco estaciones, puntuación sobre 100,
objetivo actual y botón de pausa. Las indicaciones de interacción son las del propio juego.

**Puntuación:** 20 puntos por acierto, 100 como máximo. Fallar no resta ni quita vidas, pero
cada estación **sólo cuenta la primera vez**. Las preguntas y sus respuestas viven en
`server/reto01.js`: al cliente le llegan los enunciados con las opciones ya barajadas y nunca
cuál es la correcta. El orden de las opciones es estable por participante, así que recargar no
las cambia de sitio. Todo se guarda en `reto01_runs` y lo suma `/standing` y el tablero, así
que recargar, salir del comedor o volver a entrar no duplica nada.

**Final.** Al completar las cinco, la cámara sube a la pantalla principal, que se enciende,
las estaciones sueltan chispas y aparecen los resultados: puntuación con contador ascendente,
estrellas de desempeño, aciertos, tiempo y el botón para continuar.

**Dónde está cada cosa:** `src/challenges/reto01/layout.js` tiene las coordenadas de las cinco
estaciones, del rincón secreto y de la pantalla principal; lo importan el plano, la capa de
dibujo y el propio reto. `portraits.js` dibuja los retratos y `retoAudio.js` sintetiza los
efectos.

**Logro secreto:** hay un personaje sin marcador en una esquina del comedor. Hablarle
desbloquea *La curiosidad es un superpoder*, que se guarda en el perfil y **no cambia** el
máximo de 100.

**Sonido.** No hay archivos de audio, ni voces, ni servicios externos: los efectos —inicio de
misión, diálogo, letras, selección, acierto, fallo, puntos, estación activada, logro y
fanfarria final— se sintetizan en `src/challenges/reto01/retoAudio.js` y salen por el bus de
audio del juego, así que respetan el volumen general, el de efectos y el silencio de los
ajustes. Las pruebas están en `tests/reto01.test.js`.

## Easter eggs · secretos de la planta

Veintidós secretos escondidos por los escenarios que ya existen; tres de ellos (una taza «Hello, World», un disquete y un cubo Rubik) están en el Piso Pilot. Nadie dice dónde están:
no hay marcador flotante ni pista en el mapa, sólo el aviso de interacción cuando se
tienen delante. Se descubren explorando y no estorban a ninguna misión.

**Reglas**, todas decididas en el servidor:

| | |
| --- | --- |
| Recompensa | **5 puntos** si el hallazgo llega en los **dos primeros minutos** de juego de ese día y **3** después. Una sola vez por jugador en toda la semana |
| Límite diario | **9** descubrimientos, los que abre el día 2 (el más grande) |
| Límite de la semana | ninguno: los 22 se pueden llegar a encontrar |
| Desbloqueo | 7 el día 1, 9 el día 2 (6 en la planta y 3 en el Piso Pilot) y 2 cada día restante |
| Lo no encontrado | sigue disponible los días siguientes |
| Vidas | no se descuentan |

Al llegar a 15 se desbloquea el logro honorífico **Explorador Legendario**, sin puntos
adicionales. El día del evento, la fecha con la que se cuenta el límite diario y el
cronómetro de los dos minutos salen del reloj de la sede (`eventDay` y `sedeDate` en
`server/calendar.js`): cambiar la hora del navegador no sirve de nada. La ventana rápida
arranca en el **primer contacto del jugador con los secretos ese día** y se guarda en
`egg_days`, así que recargar la página no la reinicia.

**Dónde está todo:** [`src/challenges/eggs/catalog.js`](src/challenges/eggs/catalog.js)
es la única lista. Al colocar un objeto, su base (`at`) tiene que quedar **por debajo** de
la del mueble en el que se apoya: el escenario se pinta de norte a sur y uno con la base
más alta que la mesa se dibuja antes que ella y queda tapado. `tests/eggs.test.js` lo
comprueba para los de la planta. Los tres del Piso Pilot (`floor: 'pilot'`) también usan píxeles del plano de la planta baja; `pilotFloor.js` los coloca en su recorte. La comparten el Worker —para saber el día y los puntos— y el plano
—para colocar los objetos y sus acciones—, así que mover un secreto ahí lo mueve en todas
partes. Los sprites se dibujan por código en `eggSprites.js`, a tamaño real del plano.

**Cuatro de ellos no añaden mobiliario:** el visitante del rincón del comedor (el mismo del
Reto 01, no se duplica), la máquina de café, la barra de comida y el **ANDA team** —LEO,
NOHEMI, SEBAS y JOSE, en el mezzanine—, que se descubre saludándolos. Son parte del escenario
y se quedan donde están; simplemente dejan de dar puntos. Los otros dieciocho son objetos que
**desaparecen sólo para quien los recoge**: los demás jugadores siguen viéndolos.

**Dónde se ve el progreso.** Durante la partida **no hay contador**: lo único que aparece
en pantalla es la tarjeta del hallazgo, en el momento de encontrarlo. Cuántos secretos
llevas se ve sólo en el menú principal, sección *Easter Eggs*: los veintidós huecos, los
encontrados con su objeto y su mensaje, los pendientes como silueta y el día en que se
desbloquean, nunca dónde están.

**Puntos infinitos, no.** Cada hallazgo es un renglón de `egg_finds` con clave primaria
`(token, egg)`, y el alta es **una sola sentencia** que comprueba dentro de sí misma que el
secreto no esté ya reclamado y que queden huecos del día. Por eso recargar, abrir dos
pestañas, cambiar de dispositivo, repetir la
interacción o tocar el almacenamiento local no duplica nada; `tests/eggs.test.js` lanza
diez peticiones simultáneas del mismo secreto y comprueba que sólo se paga una vez, y que
los puntos son 5 o 3 según el cronómetro del servidor. Si el
jugador ya llegó a su límite, el secreto **no** queda reclamado ni se retira del escenario:
podrá encontrarlo otro día.

**Sonido:** el mismo banco sintetizado del juego (`src/services/sfxBank.js`), sin archivos
ni voces.

## Herramientas de desarrollo

Coordenadas, FPS, zoom, estado, dirección, cámara libre y el visor de personajes (`C`) son
herramientas de trabajo y **no se ven durante la partida normal**. Se encienden abriendo el
juego con `?dev=1` o pulsando `Ctrl+Shift+D`, y la elección se recuerda en ese navegador;
`?dev=0` vuelve a ocultarlas.

## Touch Point

Minijuego del curso *Intelligent Workflow* (`src/levels/touch-point`, con su propio README). Sustituye a Flow Factory. Se entra desde la consola de la Pilot Room del mezzanine, o desde la ficha del curso en la agenda, durante la ventana del jueves: abre a las **15:00** de Ciudad de México y cierra a las 22:00, la misma que el curso `modelos`. Mientras dura, el juego queda detenido como durante el final.

**Cuenta para la clasificación.** Reparte 100 puntos entre trivia (25), flujo (50) y velocidad (25), y sólo se acredita la primera partida; las siguientes son práctica. El servidor **recalcula la nota** a partir de los datos crudos (aciertos, errores, pistas y tiempos) en `touchScore()` de `server/worker.js`, así que el cliente no decide sus puntos, y rechaza un tiempo de juego mayor que lo que lleva abierta la partida. Se guarda en la tabla `touch_runs` y lo suman `/standing` y `/leaderboard`. Endpoints: `POST /api/touch/start` y `POST /api/touch/finish`. Las pruebas están en `tests/pilot.test.js`.

Las dos imágenes que carga en ejecución viven en `public/touch-point/assets/`; el resto del nivel se dibuja por código.

## Probar el multijugador en planta baja

1. Arranca `npm run dev`. Abre la misma URL en dos navegadores o en una ventana normal y otra de incógnito. Registra un apodo distinto en cada sesión y elige un personaje.
2. Entra al interior de la planta en ambas ventanas. El panel indica **2 en planta** cuando ambas están visibles. Acércate al otro avatar para ver su apodo y sus movimientos. Pulsa **1** para saludar o **2** para celebrar. En móvil usa **Saludar** y **Celebrar**.
3. Sube al mezzanine o entra a una misión. El contador de la otra ventana baja a uno. Al volver, el mismo personaje reaparece. Si se interrumpe la red, puedes seguir explorando y la conexión se recupera automáticamente.

La planta baja tiene una sala por edición. Dos pestañas con la misma cookie comparten un participante. La conexión envía apodo, personaje, posición y animación. Los correos y los puntos se gestionan por separado en la API. En desarrollo Vite sirve el WebSocket en `/api/planta`; en producción lo atiende el Worker del mismo dominio mediante `PLANT_ROOM`. Las posiciones son temporales.

## Rendimiento en Galaxy A15 5G y iPhone 8

La planta baja reutiliza el suelo y las paredes visibles mientras se mueve la cámara. Los jugadores cercanos usan hojas de animación móviles con ocho direcciones y los gestos del juego. Se carga una imagen por personaje a medida que aparece en pantalla. El avatar propio conserva su resolución. Las seis hojas suman 305 kB y se pueden regenerar con `node scripts/generate-peer-sheets.mjs` al cambiar el arte. El cliente táctil conserva hasta 96 fotogramas procedurales. En una planta vacía, al quedarse quieto, el fondo y el personaje se dibujan hasta 20 veces por segundo. El joystick, los escaneos y los relojes del juego siguen activos.

Medición local en Chromium de escritorio con entrada táctil emulada y CPU ralentizada 4×. En cada prueba se mostraron 69 avatares simulados más el jugador, se enviaron posiciones cada 500 ms y se midieron 6,5 segundos después de calentar la escena. El coste de dibujo cubre la llamada de la planta en el hilo principal. El percentil 95 indica cuánto tardó como máximo el 95 % de los cuadros medidos.

| Escena | FPS antes → después | Tiempo de dibujo, percentil 95 |
|---|---:|---:|
| Planta, vista 667 × 375 | 41 → 60 | 19,5 → 4,3 ms |
| Planta, vista 800 × 360 | 43 → 60 | 16,9 → 4,1 ms |
| Carrera con la cámara en movimiento, vista 667 × 375 | 42 → 60 | 20,1 → 4,7 ms |

**Validación pendiente en los equipos físicos.** Abrir la misma edición desde Chrome en el Galaxy y Safari en el iPhone. Con los demás participantes en planta, recorrer la entrada y War Room, saludar, girar el teléfono y entrar y salir de una misión. Mantener la sesión durante el ensayo de una hora y comprobar respuesta del joystick, pausas al cruzar y recuperación tras bloquear el teléfono. Registrar por separado la red, la versión del navegador y caídas de fluidez tras calentarse el equipo.

## Publicar el piloto con avisos

1. Sustituye las preguntas de muestra en `server/courses.js`. En `wrangler.jsonc`, pon la fecha real del lunes inaugural en `EVENT_MONDAY` con formato `AAAA-MM-DD`. `EVENT_OPENINGS` contiene el fin de cada curso y la apertura de su dinámica, en orden de martes a jueves (`15:00,11:00,17:00`). Las configuraciones anteriores de cuatro valores conservan las tres primeras aperturas.
2. En la cuenta que alojará el evento, autentícate con `npx wrangler login` y crea la base con `npx wrangler d1 create anda-eventos`. Sustituye el identificador de ejemplo en `database_id` y aplica las migraciones, hasta `0010_egg_clock.sql`, antes de publicar el Worker. Aplica el esquema con `npx wrangler d1 migrations apply anda-eventos --remote`. [Comandos de D1 · Cloudflare](https://developers.cloudflare.com/d1/wrangler-commands/)
3. Ejecuta `npm run test:pilot`, `npm run lint` y `npm run deploy:pilot`. Este último comando publica el cliente, el Worker y la migración `plant-presence-v1` que habilita la sala de planta baja. El aviso dentro del juego funciona en cuanto hay un calendario activo. La cookie contiene un identificador opaco. El correo queda en la base privada.
4. Para habilitar avisos con la app cerrada, ejecuta `npm run push:keys`. Conserva el par de claves que se guarda en `.anda-local/vapid.json`. Configura `npx wrangler secret put VAPID_PUBLIC_KEY` y `npx wrangler secret put VAPID_PRIVATE_KEY` introduciendo cada valor cuando la herramienta lo pida. Usa `npx wrangler secret put VAPID_SUBJECT` para el contacto técnico real con prefijo `mailto:`. Para usar las claves en el ensayo local, basta con configurar ese contacto en `.env.local` y reiniciar Vite.
5. En la URL HTTPS, comprueba el registro, la recuperación al recargar y los puntos desde dos redes. En Android, activa los avisos desde la agenda. En iPhone con iOS 16.4 o posterior, añade el juego a la pantalla de inicio, ábrelo desde su icono y activa los avisos. Cierra el juego antes de la apertura programada y verifica recepción, destino del toque y baja en ambos dispositivos. [Web Push en iOS · WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
6. El envío atiende hasta diez suscripciones por ejecución de la tarea programada, una vez por minuto. Para 70 dispositivos prevé siete tandas y mide la entrega en el ensayo. Cumplidos diez días desde las 00:00 del lunes inaugural, la tarea elimina los registros vencidos, con sus intentos y suscripciones. La exportación de premiación y el tratamiento de copias del proveedor quedan a cargo de la organización antes de usar datos reales.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve `dist/` en local para probarla antes de publicar |
| `npm run lint` | Revisa el código con ESLint |
| `npm run ensayo` | Ensaya la apertura del jueves a partir de un reloj simulado |
| `npm run test:pilot` | Comprueba calendario, 70 sesiones, puntuación, insignia y avisos |
| `npm run build:worker` | Genera el módulo del Worker en `.worker/` |
| `npm run deploy:pilot` | Publica el piloto completo en Cloudflare |
| `npm run emulators` | Arranca los emuladores de Firebase (Auth, Firestore, Hosting) |
| `npm run deploy` | Compila y publica hosting + reglas de Firestore |
| `npm run deploy:hosting` | Compila y publica solo el sitio |
| `npm run deploy:rules` | Publica solo reglas e índices de Firestore |

Los comandos de Firebase necesitan la CLI: `npm install -g firebase-tools`.

Al instalar, `npm audit` avisa de una vulnerabilidad en `@grpc/grpc-js`. Es una dependencia que el SDK de Firebase solo usa en Node (servidor); no entra en el paquete que se publica para el navegador. No ejecutes `npm audit fix --force`: bajaría Firebase a una versión antigua incompatible.

## Estructura del proyecto

```
anda-ai-odyssey/
├─ index.html                 Marcado de la interfaz (sin estilos ni scripts en línea)
├─ firebase.json              Hosting, Firestore y emuladores
├─ firestore.rules            Reglas de seguridad de la base de datos
├─ firestore.indexes.json     Índices de Firestore
├─ .firebaserc                Id del proyecto de Firebase
├─ .env.example               Plantilla de configuración (copiar a .env.local)
├─ vite.config.js · eslint.config.js · package.json
├─ public/                    Archivos que se publican tal cual (favicon)
├─ docs/                      Arquitectura y guía de Firebase
└─ src/
   ├─ main.js                 Punto de entrada: conecta servicios y arranca el juego
   ├─ config/                 Parámetros del juego, recursos y configuración de Firebase
   ├─ engine/                 Motor: Game, bucle, cámara, entrada, jugador, colisiones
   ├─ modes/                  Lógica de cada modo: entrada, interior y visor de personajes
   ├─ challenges/reto01/      Reto 01: distribución, retratos, efectos y orquestación
   ├─ challenges/eggs/        Easter eggs: catálogo, sprites, colección y contador
   ├─ scenes/                 Escenarios y su arte
   │  ├─ entrance/            Fachada HARMAN AME B3, puertas y guardia
   │  ├─ interior/            Interior de la planta (mapa, puertas, desafío)
   │  └─ cinematic/           Intro de 60 s (línea de tiempo, decorado, audio)
   ├─ characters/             Personajes
   │  ├─ rig/                 Rasterizador, paleta, poses y animaciones compartidas
   │  ├─ kit/                 Piezas humanoides reutilizables
   │  ├─ roster/              Un archivo por personaje (iris, nova, atlas, dante, lyra, magnus)
   │  └─ registry.js          Registro que consultan el motor y la UI
   ├─ graphics/               Utilidades de dibujo (lienzos internos, tipografía pixel)
   ├─ ui/                     Interfaz HTML: paneles, diálogos, HUD, pantalla de carga
   │  └─ touch/               Teléfono: joystick virtual, botones de acción y menú
   ├─ services/               Persistencia
   │  ├─ playerProfile.js     Perfil del jugador (local primero, réplica en la nube)
   │  ├─ storage/             localStorage
   │  └─ firebase/            Conexión, jugadores y resultados de desafíos
   ├─ styles/                 CSS por secciones (tokens, layout, componentes, pantallas)
   │  └─ touch/               Interfaz de teléfono (solo actúa con body.touch)
   ├─ assets/images/          Imagen del interior
   └─ utils/                  Matemáticas y aleatoriedad determinista
```

La explicación de cómo encajan las piezas está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Teléfonos

En teléfonos y tabletas el juego cambia solo a la interfaz táctil: desaparecen la cabecera y el pie para dar toda la pantalla al juego, y aparecen los controles.

| Control | Qué hace |
| --- | --- |
| Joystick (pulgar izquierdo) | Mover en 8 direcciones. Aparece donde se toca, en la mitad izquierda inferior |
| Joystick hasta el borde | Correr (se pone dorado) |
| **E** | Interactuar: hablar, abrir puertas, usar. Late cuando hay algo cerca. Con un diálogo abierto, pasa a la línea siguiente |
| Saltar | Saltar |
| Saludar · Celebrar | Gestos del personaje |
| Menú (tres rayas) | Escenarios, nombre, personaje, intro, zoom, panel de información, ayuda y pantalla completa |

Funciona en vertical y en horizontal, y el zoom se ajusta solo al girar; en horizontal se ve más escenario. "Pantalla completa" además gira a horizontal en Android; en iPhone el navegador no lo permite y el botón no se muestra.

Para probar la interfaz táctil desde el ordenador, abre el juego con `?touch=1` y activa la emulación de dispositivo en las herramientas del navegador.

## Alojamiento del prototipo original en Firebase

Los comandos de Firebase publican los archivos estáticos del juego original. Usa el despliegue de Cloudflare de la sección anterior para servir también la API de la agenda y las notificaciones.

Resumen (el paso a paso está en [docs/FIREBASE.md](docs/FIREBASE.md)):

1. Crea el proyecto en la consola de Firebase, activa **Authentication → Anónimo** y crea la base de datos **Firestore**.
2. Registra una app web y copia su configuración en `.env.local` (plantilla: `.env.example`).
3. Pon el id del proyecto en `.firebaserc`.
4. `firebase login`
5. `npm run deploy`

## Tareas habituales

**Añadir un personaje.** Crea `src/characters/roster/<nombre>.js` exportando por defecto `{ id, name, title, blurb, traits, accent, draw }` (usa `atlas.js` como plantilla: se apoya en el kit humanoide) y añádelo a la lista de `src/characters/index.js`. Aparece automáticamente en la pantalla de selección, el showcase y la cinemática.

**Añadir un botón táctil.** Añade `<div class="tb sm" data-key="x">` dentro de `#pad` en `index.html` y dale posición en `src/styles/touch/controls.css`. Al tocarlo llega al modo activo como si se hubiera pulsado la tecla `x` (`onKey` en `src/modes/`), así que teclado y pantalla comparten la misma lógica.

**Ajustar la jugabilidad.** Velocidades, salto, zoom y cámara están en `src/config/gameConfig.js`.

**Cambiar el mapa del interior.** El croquis sirve como guía y cada unidad equivale a tres píxeles de juego. La planta y la estación de Test se definen en `src/scenes/interior/interiorMap.js`. Las áreas de producción y Warehouse se editan en `src/scenes/interior/productionMap.js`. La animación de los robots y el arte de los equipos están en `productionArt.js`. Los pasillos se definen en múltiplos de un mosaico de 12 unidades. Las salas del ala de servicios, sus puertas, muebles y asientos se editan en `src/scenes/interior/ameWing.js`. El dibujo de los muebles combina el atlas original con las piezas de `ameFurniture.js`. El mezzanine se edita en `src/scenes/interior/mezzanineMap.js`. Para recorrerlo, acércate a los escalones de la planta baja y pulsa **E** o **Acción**. El descanso superior permite regresar con el mismo control. Ejecuta `npm run test:pilot` para comprobar las rutas y los asientos de ambos pisos, los controles de acceso y las actividades.

**Cambiar una actividad.** La puerta del desafío y el menú llaman a `UIManager.openChallenge`. Define contenido y soluciones en `server/courses.js`, ventanas en `server/calendar.js` y puntuación en `server/worker.js`. El servidor comprueba el vencimiento y resuelve los reenvíos. El navegador solicita la pregunta y muestra el resultado. Las preguntas del final están en `src/finale/questions.js`.

**Depurar.** En desarrollo, o añadiendo `?debug` a la URL, la consola del navegador expone `window.__game` (estado del juego) y `window.__anda`.

## Origen

Este proyecto es la reorganización del prototipo de un solo archivo (`index.html`, 2,3 MB). Lo que cambió es la forma: el código está repartido en módulos, la imagen del interior salió del HTML a un archivo propio y se añadió la capa de Firebase.
