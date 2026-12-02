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

Con `npm run dev` y el calendario vacío, abre **Agenda → Simulador de la semana**, elige un día y una hora de Ciudad de México y pulsa **Probar horario**. El lunes hay una práctica de bienvenida. El martes, miércoles y jueves abre el curso correspondiente. Sus preguntas valen 10 puntos por acierto y los cursos cierran a las 22:00.

El jueves, el correo del final llega a cada participante 15 minutos reales después de terminar el curso. Cada acierto recibido hasta las 23:59 de ese día aporta 1 punto de desempate. El viernes todos pueden empezar o continuar hasta las 23:59. La clasificación compara primero puntos de cursos y después puntos de desempate. Quienes igualen ambos valores comparten puesto.

El reloj de pruebas avanza en tiempo real y lo comparten los dispositivos conectados al mismo servidor. Cambiar de día conserva las respuestas enviadas. `npm run ensayo` empieza 30 segundos antes de que abra el curso del jueves para probar los avisos. Ambos modos usan SQLite de prueba. Con una fecha real en `EVENT_MONDAY`, el desarrollo normal usa el reloj real. Para la estación de práctica libre anterior, deja la fecha vacía y ejecuta `npm run dev -- --mode practica`.

## Probar el final

En la agenda del jueves, termina las diez preguntas del curso. Puedes cerrar la pestaña y regresar en el mismo navegador. Al cumplirse los 15 minutos, el escritorio recibe un correo y el teléfono muestra una notificación simulada dentro del juego. El aviso de JARVIS permite seguir explorando. Después de 15 segundos de caminata efectiva, una flecha indica el recorrido. En planta baja se puede leer el correo en el registrador del pasillo de Nóminas o al sentarse en su computadora. En el mezzanine, los 39 puestos con computadora abren el mensaje al sentarse. El viernes también hay acceso para quien no hizo el curso. El examen guarda los intentos en el servidor y cada pregunta dispone de hasta 60 segundos.

Con `?debug=1` la espera del final dura 10 segundos y el examen corre en un guardado de prueba. Para abrir una escena sin registro, agrega `&fase=` con un nombre o número de la tabla. Los números inician una prueba nueva de esa escena. La dirección se actualiza con el nombre de la fase para poder recargar y continuar.

| Número | Fase | Qué probar |
| --- | --- | --- |
| 0 | ESPERA | Cerrar y volver pasados diez segundos |
| 1 | CORREO | Abrir el mensaje de JARVIS en escritorio o móvil |
| 2 | FABRICA | Tomar y colocar cinco núcleos. Observar al grupo tras las piezas 1 y 3 y recuperar el pulso con la cuarta |
| 3 | TEST_AGI | Contestar cinco preguntas, incluida la del reloj |
| 4 | DESPERTAR | Abrir el celular sobre la mesa y recibir los seis mensajes del robot naranja |
| 5 | HACKEO | Escuchar el glitch y esperar la terminal |
| 6 | FIN | Tocar el cursor o pulsar Intro para regresar |

En la fábrica, toma el núcleo sobre la mesa de la izquierda. Arrástralo hacia la derecha para girar y suéltalo sobre el cráneo abierto. También puedes tocar el núcleo, pulsar la flecha derecha y tocar el cráneo. Con teclado, usa A/D o las flechas para girar y Espacio para tomar o colocar cuando el puesto tiene el foco. Las dos miradas al pasillo ofrecen «Volver al puesto». Los errores atraen observadores y permiten reintentar.

La sala y sus puntos de interacción comparten una cámara en perspectiva. El iris de JARVIS se dibuja en Canvas y reacciona al volumen de la narración. La locución mexicana se reproduce desde archivos locales en `public/assets/final/voz-*.wav`. La deformación de voz queda en la frase final. Se generó el audio con Piper y la voz es_MX-claude-high. [Ficha del modelo de voz](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/claude/high/MODEL_CARD)

### Arte del final

| Recurso en `public/assets/final/` | Uso |
| --- | --- |
| `androide.png`, `androide-abierto.png`, `androide-alerta.png` | Androides de cuerpo entero, carcasa con cavidad y variante de ojos rojos. Mantener alineados coronilla, ojos y pies. |
| `neural-core.svg` | Núcleo en la bandeja y en la mano. |
| `mano-operario.svg`, `mano-supervisor.svg` | Guantes en primera persona y mano que agarra al personaje. |
| `desktop-wallpaper.svg` | Fondo del escritorio de Windows. |
| `oficina-365.jpg` | Panorama de oficina, con el celular interactivo sobre el escritorio. |
| `phone.svg`, `robot-avatar.png` | Celular y retrato del robot naranja en el chat. |

El panorama se creó con la herramienta integrada de generación de imágenes.

<details><summary>Descripción usada para el panorama</summary>

Wide cinematic panorama for the first-person awakening scene of a retro game. A believable Mexican engineering office at late afternoon from seated eye level. Central foreground desk with a keyboard, scattered papers, a dark reflective monitor and a second monitor with a Microsoft 365 spreadsheet. Leave clear desk surface beside the keyboard near the lower middle for a phone interaction. Wider view includes meeting-room glass and a window onto a clean production floor. Restrained, detailed pixel art with realistic perspective, materials, light and shadows. Landscape, as wide as possible. No captions, no HUD, no people in the room, no phone baked into the artwork.

</details>

## Publicar el piloto con avisos

1. Sustituye las preguntas de muestra en `server/courses.js`. En `wrangler.jsonc`, pon la fecha real del lunes inaugural en `EVENT_MONDAY` con formato `AAAA-MM-DD`. Configura las tres horas de los cursos en `EVENT_OPENINGS`, en el orden martes, miércoles y jueves. Las configuraciones anteriores de cuatro horas siguen siendo válidas. Cada valor admite desde `15:00` hasta `16:00`.
2. En la cuenta que alojará el evento, autentícate con `npx wrangler login` y crea la base con `npx wrangler d1 create anda-eventos`. Sustituye el identificador de ejemplo en `database_id` y aplica el esquema con `npx wrangler d1 migrations apply anda-eventos --remote`. [Comandos de D1 · Cloudflare](https://developers.cloudflare.com/d1/wrangler-commands/)
3. Ejecuta `npm run test:pilot`, `npm run lint` y `npm run deploy:pilot`. Este último comando publica el cliente y el Worker. El aviso dentro del juego funciona en cuanto hay un calendario activo. La cookie contiene un identificador opaco. El correo queda en la base privada.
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

**Cambiar una actividad.** La puerta del desafío y el menú llaman a `UIManager.openChallenge`. Define contenido y soluciones en `server/courses.js`, ventanas en `server/calendar.js` y puntuación en `server/worker.js`. El servidor comprueba el vencimiento y resuelve los reenvíos. El navegador solicita la pregunta y muestra el resultado. El final incluye tres decisiones de demostración con resultado propio.

**Depurar.** En desarrollo, o añadiendo `?debug` a la URL, la consola del navegador expone `window.__game` (estado del juego) y `window.__anda`.

## Origen

Este proyecto es la reorganización del prototipo de un solo archivo (`index.html`, 2,3 MB). Lo que cambió es la forma: el código está repartido en módulos, la imagen del interior salió del HTML a un archivo propio y se añadió la capa de Firebase.
