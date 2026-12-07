# TOUCH POINT · Operation: Intelligent Workflow

Nivel nuevo e independiente de **ANDA AI ODYSSEY** (AI WEEK 2026 de HARMAN by ANDA). El jugador llega a la junta diaria de Touch Point en la sala de Pilot, responde cinco preguntas, recibe una alerta de productividad, investiga en el área de cubículos qué trabajo se hace a mano y lo automatiza con un flujo inspirado en Power Automate.

No modifica el juego base, Flow Factory ni ningún otro nivel.

## Cómo ejecutarlo

**Abre `index.html` con doble clic.** No hace falta servidor, instalación ni conexión: la página carga `touch-point.bundle.js`, que contiene todo el nivel en un solo archivo. También funciona servida por HTTP (por ejemplo, en Firebase Hosting).

Deben estar juntos `index.html`, `touch-point.bundle.js`, `css/` y `assets/` (las imágenes de Diego y Valeria).

### Si cambias el código

`touch-point.bundle.js` se genera a partir de `js/`; no se edita a mano. Tras modificar algo en `js/` hay dos caminos:

- **Regenerar el archivo** (necesita Node; descarga esbuild la primera vez) y volver a abrir `index.html`:

  ```bash
  cd touch-point
  npx esbuild js/main.js --bundle --format=iife --target=es2020 --charset=utf8 --outfile=touch-point.bundle.js
  ```

- **Usar `dev.html`**, que carga los módulos de `js/` directamente. Necesita un servidor: `npx serve .` (o `python3 -m http.server 8080`) y abrir `dev.html`.

Si editas `js/` y no regeneras el archivo, `index.html` seguirá mostrando la versión anterior.

### Parámetros de la URL

| Parámetro | Efecto |
| --- | --- |
| `?name=Ana&char=nova` | Nombre y personaje del jugador (`iris`, `nova`, `atlas`, `dante`, `lyra`, `magnus`). Sin ellos usa lo que guardó el juego principal en el navegador (mismo origen) o «Operador» e `iris` |
| `?touch=1` / `?touch=0` | Fuerza o desactiva los controles táctiles (por defecto se detectan) |
| `?debug` | Expone `window.__tp` (la instancia del nivel) en la consola |

Pruebas de puntuación y de la lógica del flujo: `node tests/scoring.test.mjs`.

## Controles

Los del juego base.

| Acción | Teclado | Teléfono |
| --- | --- | --- |
| Moverse | W A S D o flechas | Joystick |
| Correr | Shift | Joystick hasta el borde |
| Hablar, usar la computadora | E (o Enter) | Botón **E** |
| Avanzar diálogos | E, Enter o Espacio | Botón **E** o «Continuar» |
| Responder la trivia | Ratón, teclas 1–4, o flechas + E (rápido = más puntos) | Tocar la respuesta |
| Pista | H (gratis en el mapa; dentro del simulador cuesta 3 puntos) | Botón **?** |
| Pausa (instrucciones, volumen, salir) | Esc o P | Botón **II** |
| Silenciar | M | En la pausa |
| Simulador de flujos | Arrastrar cada bloque a su hueco; Esc lo cierra | Tocar un bloque y luego su hueco |

## El nivel

Un solo mapa continuo: la sala de Pilot (caja de vidrio con mesa de juntas, pantallas y reloj) arriba y el área de cubículos debajo, recreados en pixel art a partir de las imágenes de referencia. ANDA acompaña al jugador todo el tiempo. Duración estimada: 6 a 8 minutos (unos 4 minutos de lectura de diálogos, más caminar y construir el flujo).

1. **Junta en la sala de Pilot.** Cinemática de entrada (rótulo de lugar y hora, paneo de cámara, puerta de vidrio), asistentes sentados a la mesa con animaciones (respiración, parpadeo, boca al hablar, gestos), diálogos con escritura progresiva y sonido. Diego dirige la junta.
2. **Touch Point Challenge.** Cinco preguntas en forma de conversación: Valeria, Diego y un asistente introducen cada una, las cuatro respuestas aparecen dentro del diálogo en orden aleatorio y una barra de **bono de rapidez** se va vaciando mientras el jugador piensa. Hay retroalimentación inmediata (colores, sonido, reacciones de los asistentes) y una explicación breve. La pantalla de la sala muestra la pregunta en curso.
3. **Alerta de productividad.** Valeria se levanta e interrumpe; Diego explica el problema. Pitidos de sistema (no una sirena), iluminación ámbar, pantallas con el contador de pendientes, música más tensa y el cartel **NUEVA MISIÓN DESBLOQUEADA · OPERATION: INTELLIGENT WORKFLOW**. La puerta se abre y una flecha naranja guía al jugador.
4. **Área de cubículos.** Trabajadores tecleando sin parar, iconos repetitivos sobre sus cabezas, papeles apilándose y un tablero con solicitudes pendientes y tiempo manual que siguen subiendo. Tres personas marcadas con **?** explican qué hacen a mano; esas explicaciones son las pistas del flujo y quedan como notas en el simulador. Una cuarta (en la copiadora) da una pista opcional. La estación de automatización se activa al reunir las tres pistas.
5. **Simulador de flujos.** Un rompecabezas de 7 huecos con 9 bloques (6 correctos y 3 que sobran). Las ramas **SÍ · urgentes** y **NO · normales** ya están conectadas. Al soltar un bloque, si es el correcto **encaja** con un destello y suma racha; si no, **rebota** al catálogo con una explicación corta y cuenta como error. Una barra muestra el avance, hay contador de errores y de racha, y la pista señala el siguiente hueco y su bloque (cuesta 3 puntos). Con el flujo completo se pulsa **Ejecutar simulación**: cuatro solicitudes de prueba (dos urgentes y dos normales) lo recorren, se registran en Lists y las urgentes avisan por Teams.
6. **Final.** Al funcionar el flujo, los pendientes bajan a cero, los papeles vuelan a la estación, los trabajadores dejan de teclear y celebran, Valeria se acerca al jugador y aparece **MISSION COMPLETE · WORK SMARTER. NOT HARDER.** Después, la pantalla de resultados.

### La solución del flujo

| Paso | Bloque |
| --- | --- |
| 1 · Desencadenador | Cuando llega un correo nuevo (Outlook) |
| 2 · Acción | Obtener datos de la solicitud |
| 3 · Condición | ¿La prioridad es urgente? |
| Rama SÍ (urgentes) | Registrar en Microsoft Lists → Avisar al responsable (Teams) |
| Rama NO (normales) | Registrar en Microsoft Lists |
| Fin | Finalizar flujo |

Bloques que sobran: «Cada lunes a las 9:00», «¿El asunto dice "hola"?» e «Imprimir la solicitud». Todos los conectores de la solución son estándar, en línea con la pregunta 4.

## Puntuación

Máximo: **100 puntos, con dos decimales** (por ejemplo, 87.43). La rapidez cuenta en la trivia y en el flujo y cada error resta, así que es muy difícil que dos jugadores empaten.

| Parte | Puntos | Cómo se gana |
| --- | ---: | --- |
| Trivia | 25 | Cada pregunta vale 5: **3.5 por acertar + hasta 1.5 por rapidez** (completo si respondes en 3 s o menos desde que aparecen las opciones, 0 a los 20 s, lineal entre ambos). Fallar vale 0. Solo cuenta la primera respuesta |
| Construcción del flujo | 50 | Cada bloque bien colocado suma 50/7. **Cada bloque que rebota resta 4** y **cada pista resta 3** (una vez por hueco). Nunca baja de 0 |
| Velocidad | 25 | Solo si el flujo se completa. Completo si se termina en 25 s o menos, 0 a los 180 s, lineal entre ambos |

```
total = redondear(trivia + flujo + velocidad, 2 decimales)      ← un solo redondeo
```

- El cronómetro del simulador corre desde «Empezar» hasta colocar el último bloque; se detiene al cerrar el simulador y en pausa. La simulación final no cuenta.
- La rapidez de la trivia se mide con el reloj del juego, así que la pausa también la detiene.
- Soltar un bloque sobre un hueco ya lleno no hace nada (ni suma ni resta), y pedir otra vez la pista del mismo hueco no cobra de nuevo.
- Si el jugador sale antes de terminar, recibe lo ganado hasta ese momento (los bloques ya colocados suman; la velocidad no).
- La **precisión del flujo** es el porcentaje de intentos que encajaron (7 de 7 sin errores = 100 %).
- En una prueba con 100 partidas parecidas (todo bien y tiempos al azar), con enteros empataban 88 de cada 100 jugadores y con este sistema empatan unos 5. Para desempatar del todo, la tabla puede ordenar también por `elapsedTimeMs` (menor primero); hoy `getLeaderboard()` del juego base ordena solo por puntuación.

| Puntuación | Rango |
| --- | --- |
| 95–100 | S — Workflow Architect |
| 85–94.99 | A — Automation Master |
| 70–84.99 | B — Intelligent Builder |
| 50–69.99 | C — Workflow Operator |
| 0–49.99 | D — Automation Rookie |

Todos los valores están en `js/config.js`; las preguntas, explicaciones, pistas y bloques, en `js/texts.js`.

La pantalla de resultados muestra el rango, cada respuesta (la del jugador, la correcta, los puntos y los segundos), la precisión del flujo, el tiempo, errores y pistas, el desglose de las tres partes y cada bloque («a la primera» o cuántos errores tuvo).

## Arquitectura

```
touch-point/
├── index.html                 Página para probar el nivel; funciona con doble clic
├── touch-point.bundle.js      Todo js/ en un solo archivo (generado; es lo que carga index.html)
├── dev.html                   La misma página cargando los módulos de js/ (necesita servidor)
├── css/touch-point.css        Interfaz; todo cuelga de .tp-root para no chocar con el juego principal
├── assets/
│   ├── characters/            valeria.png y diego.png: los personajes nuevos, recortados y a escala del juego
│   └── reference/             Imágenes originales entregadas (personajes y escenarios)
├── tests/scoring.test.mjs     Pruebas de puntuación y de la lógica del flujo (Node)
└── js/
    ├── main.js                Arranque independiente (lee ?name, ?char, ?touch, ?debug)
    ├── integration.js         createTouchPoint(): la interfaz para el juego principal
    ├── config.js              Puntuación, ritmo, geometría del mapa y paleta
    ├── texts.js               Diálogos, preguntas, pistas, bloques del flujo e instrucciones
    ├── scoring.js             Lógica de puntuación (pura, sin DOM)
    ├── game.js                Motor: director de escenas, mundo, cámara, interacción, minijuego, resultados
    ├── level.js               Mapa, colisiones, puerta, indicadores de pendientes, iluminación y partículas
    ├── npc.js                 Personajes no jugables (PNG nuevos y personajes del juego base) y retratos
    ├── ui.js                  HUD, diálogos con respuestas, carteles, pausa, misión cumplida y resultados
    ├── input.js · audio.js    Teclado/táctil y sonido sintetizado (Web Audio API)
    ├── flow/model.js          Lógica del flujo: qué bloque va en cada hueco, por qué rebota un bloque y recorrido de cada solicitud
    ├── flow/board.js          Simulador: arrastrar y soltar, encajar o rebotar, racha, pistas y simulación animada
    ├── art/office.js          Pixel art de la oficina (sala de Pilot, cubículos, estación, plantas…)
    ├── art/pix.js · anda.js   Utilidades de pixel art e iconos; el robot ANDA (compartidos con Flow Factory)
    ├── base.js                Adaptador: único punto por el que se usa código del juego base
    └── base/                  Copia sin cambios de módulos de anda-ai-odyssey/src/
```

Las escenas son generadores (`*introScene`, `*triviaScene`, `*alertScene`, `*finaleScene` en `game.js`): cada `yield` espera algo (un diálogo, un tiempo, un desplazamiento) y todo usa el tiempo del juego, así que la pausa también detiene las cinemáticas.

### Recursos

- **Personajes nuevos:** Valeria (femenino, mejora continua) y Diego (masculino, líder del Touch Point) salen de las imágenes PNG entregadas: se quitó el fondo negro y se redujeron a la altura de los personajes del juego base (118 px). Solo hay vista de frente, por eso se animan por partes (respiración, parpadeo, boca, pasos con piernas alternas, levantarse). Los nombres y cargos se cambian en `texts.js` (`CAST`).
- **Asistentes y trabajadores:** los personajes del juego base distintos del que eligió el jugador, con sus animaciones (`idle`, `desk`, `interact`, `celebrate`).
- **Escenarios:** dibujados por código siguiendo las referencias (losetas, muro azul marino, mesa de madera, sillas turquesa, pantallas con gráficas, islas de dos escritorios con divisor de vidrio, plantas). No se usan las imágenes de referencia como fondo: así el mapa tiene colisiones, profundidad y animaciones.
- **Sonido:** efectos y música sintetizados con Web Audio API (junta tranquila, alerta, trabajo, logro). Sin archivos de audio.
- **Del juego base se reutilizan sin cambios:** jugador y física, sprites de los seis personajes, `Renderer`, `CollisionSystem`, tipografía pixel, indicador «E», joystick virtual y detección de dispositivo (lista exacta en `js/base.js`).

## Integración en ANDA AI ODYSSEY

```js
import { createTouchPoint } from './touch-point/js/integration.js';

const level = createTouchPoint(contenedor, {
  player: { name: perfil.name, characterId: perfil.characterId },
  assetBase: '/touch-point/assets/',
  onComplete: result => challengeRepository.submitResult('touch-point', {
    score: result.score, durationMs: result.elapsedTimeMs, playerName: result.player.name, characterId: result.player.characterId
  }),
  onExit: () => level.destroy()
});
```

Métodos: `start`, `pause`, `resume`, `getProgress`, `getResult`, `finish(aborted)`, `setVolume`, `setMuted`, `destroy`. También emite los eventos `touchpoint:progress`, `touchpoint:complete` y `touchpoint:exit` en el contenedor, y `postMessage` si el nivel va dentro de un iframe.

Resultado:

```js
{ levelId: 'touch-point', completed, score, maxScore: 100, accuracy, elapsedTimeMs, rank, rankTitle, player,
  breakdown: { trivia, flow, speed },
  trivia: { correct, questions, answers: [{ question, choice, correct, answer, seconds, points }] },
  flow: { precision, errors, hints, timeMs, completed, slots: [{ slot, placed, errors }] } }
```

Pasos para integrarlo:

1. Copiar la carpeta en el proyecto (por ejemplo `public/touch-point/` para las imágenes y `src/levels/touch-point/` para el código).
2. Apuntar `js/base.js` a los módulos originales de `src/` y borrar `js/base/`.
3. Importar `css/touch-point.css`.
4. Montar el nivel en `UIManager.openChallenge()` y desactivar ahí el atajo Esc/Enter que cierra el panel del desafío (el nivel usa esas teclas).
5. Guardar el resultado con `challengeRepository.submitResult('touch-point', …)`; el ranking existente lo leerá con `getLeaderboard('touch-point')`.

**Vidas:** el juego base no tiene un sistema de vidas en su código, así que el nivel no resta ni gestiona vidas. Si se añade uno, el punto natural de conexión es `onProgress` (cada bloque que rebota llega en `flowErrors`) o el resultado final (`flow.errors`).

## Dependencias y limitaciones

- Sin dependencias en ejecución: ni CDN, ni API, ni servicios externos. Ninguna IA real: el simulador evalúa el flujo con reglas fijas en `js/flow/model.js` y no se conecta con Power Automate ni Copilot.
- `touch-point.bundle.js` es una copia generada de `js/`; hay que regenerarla tras cada cambio en el código.
- Las imágenes de `assets/characters/` se cargan desde un archivo, así que la carpeta `assets/` debe acompañar a la página.
- El nivel no guarda nada ni gestiona el ranking: solo entrega su resultado.

## Qué se probó

- **17 pruebas en Node** (`tests/scoring.test.mjs`): máximo 100, mínimo 0, bono de rapidez lineal, fallar rápido vale 0, primera respuesta, −4 por error y −3 por pista, bloques que suman sin terminar, huecos llenos que no cuentan, velocidad solo con el flujo completo, reloj, dos decimales con un solo redondeo, rangos, empates (≈5 de cada 100 frente a 88 con enteros), que cada hueco acepta solo su bloque y que los bloques que sobran nunca encajan.
- **Partidas completas automáticas en Chrome abriendo `index.html` desde el disco**, sin errores de consola:
  - todo bien y rápido: 100.00, rango S;
  - trivia toda mal y lenta, 6 errores y 2 pistas, 185 s: 20.00, rango D;
  - 4/5 en 8 s por pregunta, 2 errores, 1 pista, 100 s (con pausa y cierre del simulador con el reloj detenido): 70.13, rango B;
  - salir a mitad de la trivia: entrega 9.65 y `completed: false`.
- **Partida en tiempo real con teclado y ratón** (70 s saltando diálogos): respuestas con 1–4 y con flechas + Enter, pausa, caminar hasta los cubículos, hablar con E, un bloque que rebota, una pista, colocar tocando y arrastrando, racha, simulación, final, resultados, `onComplete` y `destroy()`.
- **Pantallas:** escritorio 1280×720 y teléfono emulado en horizontal (844×390) y vertical (390×844).

No se probó en teléfonos físicos ni con jugadores reales, ni en Firefox o Safari. La duración de 6 a 8 minutos es una estimación por la cantidad de texto, y los tiempos de la rapidez (3–20 s por pregunta, 25–180 s en el simulador) conviene revisarlos tras las primeras partidas.
