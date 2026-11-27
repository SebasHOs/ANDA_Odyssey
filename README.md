# ANDA AI ODYSSEY

Videojuego de la Semana de la IA. *The future is yours to build.*

Juego 2D en Canvas con sprites procedurales (todo el arte se dibuja por código, salvo la imagen del interior), 6 personajes jugables, cinemática de introducción con audio sintetizado y registro de jugadores en Firebase. Pensado para jugarse en el teléfono (joystick y botones táctiles) y también en ordenador con teclado.

- **Frontend:** JavaScript (módulos ES) + Vite. Sin frameworks.
- **Hosting:** Firebase Hosting.
- **Base de datos:** Cloud Firestore, con Firebase Auth anónima para identificar a cada jugador.

## Puesta en marcha

Requiere Node.js 20.19+ o 22.12+.

```bash
npm install
npm run dev          # abre http://localhost:5173
```

El juego funciona sin configurar Firebase: en ese caso guarda el registro solo en el navegador. Para conectarlo a la nube sigue [docs/FIREBASE.md](docs/FIREBASE.md).

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve `dist/` en local para probarla antes de publicar |
| `npm run lint` | Revisa el código con ESLint |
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
   ├─ modes/                  Lógica de cada modo: entrada, interior, mundo, showcase
   ├─ scenes/                 Escenarios y su arte
   │  ├─ entrance/            Fachada HARMAN AME B3, puertas y guardia
   │  ├─ interior/            Interior de la planta (mapa, puertas, desafío)
   │  ├─ world/               Jardín de entrenamiento (mapa, props, interacciones)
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
| Ataque · Especial | Solo en el modo Mundo |
| Menú (tres rayas) | Escenarios, nombre, personaje, intro, zoom, panel de información, ayuda y pantalla completa |

Funciona en vertical y en horizontal, y el zoom se ajusta solo al girar; en horizontal se ve más escenario. "Pantalla completa" además gira a horizontal en Android; en iPhone el navegador no lo permite y el botón no se muestra.

Para probar la interfaz táctil desde el ordenador, abre el juego con `?touch=1` y activa la emulación de dispositivo en las herramientas del navegador.

## Publicar en Firebase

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

**Cambiar el mapa del interior.** Zonas transitables, obstáculos y puertas están en `src/scenes/interior/interiorMap.js`, en coordenadas de la imagen.

**Integrar el minijuego del Desafío 01.** El acceso ya existe (`UIManager.openChallenge`). Al terminar la partida, guarda el resultado con `challengeRepository.submitResult('challenge-01', { score, durationMs, playerName, characterId })` y lee la tabla con `getLeaderboard('challenge-01')` (`src/services/firebase/challengeRepository.js`). Las reglas y el índice ya están incluidos.

**Depurar.** En desarrollo, o añadiendo `?debug` a la URL, la consola del navegador expone `window.__game` (estado del juego) y `window.__anda`.

## Origen

Este proyecto es la reorganización del prototipo de un solo archivo (`index.html`, 2,3 MB). El juego se comporta igual: mismos gráficos, controles, textos y claves de guardado local, así que quien ya jugó conserva su registro. Lo que cambió es la forma: el código está repartido en módulos, la imagen del interior salió del HTML a un archivo propio y se añadió la capa de Firebase.
