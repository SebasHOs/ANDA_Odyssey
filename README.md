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

En el ensayo local, **`npm run martes`** abre el Piso Pilot después del registro y de elegir personaje. En el evento se entra por las flechas al oeste de War Room con **E** o **Acción**. Dentro del mapa detallado puedes visitar las ocho **Super Powers** en cualquier orden. Acércate a un rombo verde y la pregunta se abrirá junto al mapa. Puedes caminar con teclado o joystick, o pulsar **Seguir ruta** para ir a una estación sugerida. La salida está junto a la escalera sur.

Las partidas nuevas usan diez preguntas del banco original de `server/tuesdayQuestions.js`. Las estaciones 4 y 8 tienen dos cada una. Cada pregunta empieza con 20 segundos al encontrar al personaje. Un acierto te devuelve al mismo lugar. Cuando te equivocas o vence el plazo, puedes leer la explicación y cerrar el diálogo. Las respuestas resueltas se guardan por estación. El enlace local `/?prueba=cuestionario` permite ensayar las quince preguntas sin sumar puntos, con la misma interacción en el mapa.

## Misiones de la semana

Cualquier persona registrada puede jugar cuando abre cada misión, haya asistido o no a la sesión presencial. La agenda muestra dónde empezar y presenta las siguientes actividades con el mismo nombre en los avisos y el simulador.

| Día | Misión | Horario de juego (Ciudad de México) | Dónde se juega |
|---|---|---|---|
| Martes | Misión 1 | 15:00–22:00 | Piso Pilot, junto a War Room. Acércate a los Super Powers. |
| Miércoles | Misión 2 | 11:00–22:00 | Autocobro del Mini Oxxo. |
| Jueves | Misión 3 | 17:00–22:00 | Cuestionario en la agenda y cinco retos de Flow Factory en Pilot Room AME. |

Los horarios se muestran en hora de Ciudad de México. La inauguración del lunes es de 15:00 a 16:00. La ceremonia de cierre del viernes está prevista de 14:00 a 15:00, con horario tentativo. El martes el curso es de 13:00 a 15:00, el miércoles de 09:00 a 11:00 y el jueves de 14:00 a 17:00.

Con `npm run dev` y el calendario vacío, **Agenda → Simulador de la semana** permite elegir un día y una hora de Ciudad de México. El lunes hay práctica de bienvenida. Cada pregunta da 20 segundos. Un acierto suma 100 puntos más un bono lineal de hasta 100 por rapidez. A los 5, 10 y 15 segundos da 175, 150 y 125 puntos. Un error o una respuesta recibida a los 20 segundos da cero. La insignia requiere acertar todas a la primera.

Si sales antes de consumir 10 segundos y aún no elegiste respuesta, se guarda el tiempo utilizado. Puedes volver a la misma pregunta durante el horario del curso. A partir de los 10 segundos el reloj sigue corriendo al salir. La clasificación conserva la primera partida por registro. El resumen muestra puntos y aciertos, permite repetir como práctica y ofrece **Salir a Planta**.

El miércoles, **El Millón de la IA** está en el Mini Oxxo. Al escanear un producto y pagar, un vórtice lleva al jugador al foro del autocobro. Las partidas nuevas sortean dos preguntas fáciles, dos medias, dos difíciles y una última al azar sin repetir. El concurso ofrece 50:50, llamada y público. El premio se asegura en los peldaños dos y cuatro. El primer fallo, el vencimiento, el retiro o el séptimo acierto cierran la partida con un ticket. Los premios de la escalera son ficticios. El jueves, **Flow Factory** abre desde la pantalla de Pilot Room AME del mezzanine o desde la ficha de Misión 3. Sus cinco retos ofrecen hasta 100 puntos en conjunto por precisión y tiempo. El cuestionario de diez preguntas ofrece hasta 2 000 puntos y activa la espera del final. Ambas actividades abren al terminar la sesión presencial del jueves.

El jueves, el correo del final llega a cada participante 15 minutos reales después de completar el cuestionario de Misión 3. Cada acierto recibido hasta las 23:59 de ese día aporta 1 punto de desempate. El viernes todos pueden empezar o continuar hasta las 23:59. La clasificación compara primero puntos de misiones y después puntos de desempate. Quienes igualen ambos valores comparten puesto.

El reloj de pruebas avanza en tiempo real y lo comparten los dispositivos conectados al mismo servidor. Cambiar de día conserva las respuestas enviadas. `npm run ensayo` empieza 30 segundos antes de que abra el curso del jueves para probar los avisos. Ambos modos usan SQLite de prueba. Con una fecha real en `EVENT_MONDAY`, el desarrollo normal usa el reloj real. Para la estación de práctica libre anterior, deja la fecha vacía y ejecuta `npm run dev -- --mode practica`.

## Probar el final

En la agenda del jueves, termina las diez preguntas del curso. Puedes cerrar la pestaña y regresar en el mismo navegador. Al cumplirse los 15 minutos, el escritorio recibe un correo y el teléfono muestra una notificación simulada dentro del juego. El aviso de correo permite seguir explorando. Después de 15 segundos de caminata efectiva, una flecha indica el recorrido. En planta baja se puede leer el correo en el registrador del pasillo de Nóminas o al sentarse en su computadora. En el mezzanine, los 39 puestos con computadora abren el mensaje al sentarse. El viernes también hay acceso para quien no hizo el curso. El examen guarda los intentos en el servidor. Las dos primeras preguntas dan 60 segundos y las siguientes 25, 20 y 18 (`FINAL_SECONDS` en `questions.js`).

Con `?debug=1` la espera del final dura 10 segundos y el examen corre en un guardado de prueba. Para abrir una escena sin registro, agrega `&fase=` con un nombre o número de la tabla. Los números inician una prueba nueva de esa escena. La dirección se actualiza con el nombre de la fase para poder recargar y continuar. Agrega `&touch=1` o `&touch=0` para forzar la versión móvil o de PC.

| Número | Fase | Qué probar |
| --- | --- | --- |
| 0 | ESPERA | Cerrar y volver pasados diez segundos |
| 1 | CORREO | PC: escritorio con bandeja de correo. Móvil: notificación que baja desde arriba |
| 2 | FABRICA | Arrastrar núcleos al cráneo abierto antes de que el cuerpo salga de la pantalla. La décima pieza nunca se coloca |
| 3 | TEST_AGI | Contestar cinco preguntas, incluida la del reloj. Desde la tercera, las manos sujetan al jugador y hay menos tiempo. Fallar una para ver el fondo borroso. Al terminar, aviso de emergencia |
| 4 | DESPERTAR | Arrastrar para mirar, bajar la vista, tocar el celular y leer el chat |
| 5 | HACKEO | Escuchar al anfitrión pasar de maestro de ceremonias a voz corrupta y esperar la terminal |
| 6 | FIN | Agradecimiento, la cabeza que gira y te descubre, y apagado de TV. Dura cerca de un minuto |

El orden de la historia es ESPERA, CORREO, HACKEO, FABRICA, TEST_AGI, DESPERTAR y FIN. La fase y el avance (núcleos, respuestas, mensajes) se guardan en `localStorage` con la clave `anda.final.v2`. Tras recargar, un toque reactiva el audio y la escena sigue donde iba. Con teclado, Espacio toma y coloca en la fábrica, y las flechas mueven la mirada al despertar.

| Archivo en `src/finale/` | Contenido |
| --- | --- |
| `play.js` · `session.js` · `gate.js` | Máquina de estados, guardado y conexión con la agenda |
| `desktop.js` · `eye.js` · `hack.js` | Correo, ojo del anfitrión, libreto y terminal |
| `factory.js` | Banda, arrastre y etapas de miedo (`CROSSING`, `thoughts`, `crew`), mano (`GLOVE`), ojos LED (`EYES`) y rostros en fila (`FILE`, `ARRIVES`) |
| `exam.js` · `horde.js` · `grasp.js` · `emergency.js` · `questions.js` | Test, robots, manos sobre el jugador, aviso de emergencia y preguntas. El servidor usa el mismo `questions.js` |
| `awakening.js` · `ending.js` | Panoramas, chat y cierre |
| `screen.js` · `audio.js` · `view.js` · `final.css` | Lienzo pixel, sonido sintetizado, DOM y estilos |

### Arte del final

Los sprites son provisionales. Para cambiar uno, sustituye el archivo con el mismo nombre en `public/assets/final/`. Conserva las proporciones y los puntos de anclaje de la tabla. Los PNG llevan fondo transparente.

| Archivo | Tamaño | Uso y anclaje |
| --- | --- | --- |
| `cuerpo-vacio.png` | 105×143 | Busto en la banda con cráneo abierto. Centrado, abertura a 132 px de la base (constante `SKULL`) |
| `cuerpo-activo.png` | 105×161 | Mismo busto cerrado y con ojos encendidos. Misma base y escala |
| `nucleo-cerebro.png` | 47×49 | Cerebro biomecánico |
| `mano-guante.png` | 800×780 | Cinco cuadros de 160×390, de abierta a cerrada. Fila superior: mano completa. Fila inferior: solo lo que pasa por delante del núcleo. Centro del núcleo en (50, 66) de cada cuadro |
| `robot-trabaja-1.png` · `robot-trabaja-2.png` | 60×166 · 53×166 | Dos cuadros de espaldas, trabajando |
| `robot-mira.png` · `robot-mira-alerta.png` | 62×168 · 69×167 | De frente, ojos azules y rojos. Pies en la base. En la fábrica, los ojos LED blancos se dibujan encima (`EYES`) |
| `robot-amenaza.png` | 137×179 | Cuerpo entero en pose de ataque |
| `robot-rostro.png` · `robot-rostro-alerta.png` | 124×177 · 124×174 | Busto para los bordes. Centro de la cara al 30 % de la altura |
| `mano-cara.png` | 600×250 | Tres cuadros de 200×250, de abierta a cerrada. Palma hacia el jugador, centrada en (100, 145) |
| `mirada.png` | 2200×216 | Once cuadros de 200×216: la cabeza gira de casi espaldas a mirar de frente. Ojos a un tercio de la altura |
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

**Voces.** `voces/guia-*.mp3` usa la voz Piper es_MX-ald-medium. En `guia-inicio` la entonación se reconstruyó como maestro de ceremonias (más aguda, con más rango y sílabas alargadas) y el efecto disminuye frase por frase hasta desaparecer al final de `guia-aprendi`. La fanfarria, el aplauso y el eco se sintetizan. `voces/coro-*.mp3` usa es_MX-claude-high. [Ficha de ald](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) · [Ficha de claude](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/claude/high/MODEL_CARD). Si grabas a un locutor, conserva los nombres y actualiza los textos de `hack.js`. El resto del sonido se sintetiza en `audio.js`.

**Fuentes.** VT323 y Jersey 15, con licencia SIL OFL incluida en `fuentes/`.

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
2. En la cuenta que alojará el evento, autentícate con `npx wrangler login` y crea la base con `npx wrangler d1 create anda-eventos`. Sustituye el identificador de ejemplo en `database_id` y aplica las migraciones, hasta `0005_flow_runs.sql`, antes de publicar el Worker. Aplica el esquema con `npx wrangler d1 migrations apply anda-eventos --remote`. [Comandos de D1 · Cloudflare](https://developers.cloudflare.com/d1/wrangler-commands/)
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
