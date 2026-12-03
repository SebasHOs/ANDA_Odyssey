# FLOW FACTORY — The Digital Underground

> **Integrado en ANDA AI ODYSSEY.** Esta copia vive en `src/levels/flow-factory` y la abre `src/levels/flowFactoryGate.js` desde la Pilot Room del mezzanine a partir del jueves (ver `levels` en `server/calendar.js`). No se incluyen `flow-factory.bundle.js`, `index.html` ni `dev.html`: el juego importa `js/integration.js` directamente y Vite lo empaqueta como chunk diferido. La prueba de puntuación está en `tests/flowFactory.test.js` del proyecto.

**Automate or Collapse.**

Nivel independiente de **ANDA AI ODYSSEY** (AI WEEK 2026, HARMAN by ANDA) para el curso *Intelligent Workflow*: IA, Power Automate, Copilot y automatización con Microsoft 365.

El jugador baja a una fábrica digital colapsada bajo HARMAN Planta 3 y la restaura en cinco desafíos seguidos dentro de un mismo mapa. No hay preguntas ni formularios: todo se resuelve moviéndose, cargando piezas, montando máquinas y ejecutando pruebas.

Este nivel no modifica el juego principal. Vive en esta carpeta, se prueba solo y expone una interfaz para integrarlo después.

## Cómo ejecutarlo

**Abre `index.html` con doble clic.** No hace falta servidor, instalación ni conexión: la página carga `flow-factory.bundle.js`, que contiene todo el nivel en un solo archivo. También funciona servida por HTTP (por ejemplo, en Firebase Hosting).

Para que funcione tienen que estar juntos `index.html`, `flow-factory.bundle.js` y la carpeta `css/`.

### Si cambias el código

`flow-factory.bundle.js` se genera a partir de `js/`; no se edita a mano. Los navegadores no permiten cargar módulos de JavaScript desde `file://`, y por eso existe ese archivo. Después de modificar algo en `js/` hay dos caminos:

- **Regenerar el archivo** (necesita Node; descarga esbuild la primera vez) y volver a abrir `index.html`:

  ```bash
  cd flow-factory
  npx esbuild js/main.js --bundle --format=iife --target=es2020 --charset=utf8 --outfile=flow-factory.bundle.js
  ```

- **Usar `dev.html`**, que carga los módulos de `js/` directamente, sin generar nada. Esta página sí necesita un servidor:

  ```bash
  cd flow-factory
  npx serve .                 # o: python3 -m http.server 8080
  ```

  y abrir `dev.html` en la dirección que indique el servidor.

Si editas `js/` y no regeneras el archivo, `index.html` seguirá mostrando la versión anterior.

### Parámetros

Parámetros opcionales de la URL (también valen con doble clic: `index.html?name=Ana&char=nova`):

| Parámetro | Efecto |
| --- | --- |
| `?name=Ana&char=nova` | Nombre y personaje (`iris`, `nova`, `atlas`, `dante`, `lyra`, `magnus`). Si faltan y el nivel se sirve desde el mismo origen que el juego principal, usa los que ese juego guardó en el navegador; abierto con doble clic, usa «Operador» e `iris` |
| `?touch=1` / `?touch=0` | Fuerza o desactiva los controles táctiles (por defecto se detectan) |
| `?debug` | Expone `window.__ff` (la instancia del nivel) en la consola |

Pruebas de la puntuación: `node tests/scoring.test.mjs`.

## Controles

Son los del juego base.

| Acción | Teclado | Teléfono |
| --- | --- | --- |
| Moverse (8 direcciones) | W A S D o flechas | Joystick |
| Correr | Shift | Joystick hasta el borde |
| Interactuar: recoger, colocar, entregar, accionar | E (o Enter) | Botón **E** |
| Avanzar diálogos y confirmar la misión | E, Enter o Espacio | Botón **E**, «Continuar» o «¡Estoy listo!» |
| Pista de ANDA | H | Botón **?** |
| Pausa (ver la misión, instrucciones, volumen, reiniciar desafío) | Esc o P | Botón **II** |
| Silenciar | M | En la pausa |

Un solo botón hace todo: junto a cada objeto aparece un aviso que dice qué hará («Recoger», «Colocar en…», «Entregar en…», «Accionar…»). Se carga un objeto cada vez; sobre un zócalo ocupado se intercambia y lejos de todo se suelta en el suelo.

## El nivel

El mapa es una torre de cinco salas conectadas por puertas. Se llega en ascensor a la sala inferior y se avanza hacia el norte hasta el núcleo. Las salas son luminosas y cada una tiene su color; la que aún no se ha restaurado se ve algo más apagada, con luces ámbar, y al superar su desafío pasa a plena luz y sigue trabajando sola el resto de la partida.

Una partida completa dura unos 5 minutos (unos 3 de reloj de desafíos más tutorial, misiones y final).

**ANDA, el robot.** Robot naranja de cabeza redonda, visor oscuro con ojos cian y auriculares, dibujado por código a partir del diseño de referencia (frente, espalda y los dos perfiles, con animación de caminar, hablar y saludar). Acompaña al jugador durante todo el nivel: camina por donde él ha pasado, unos pasos por detrás. También aparece en la portada, en las tarjetas de misión, en los diálogos y en los resultados.

**Cómo se explica cada cosa.**

- **Tutorial de tres pasos** (se puede saltar): recoger una caja, colocarla en un zócalo y accionar una palanca. Después ANDA resume la puntuación en dos frases.
- **Tarjeta de misión** antes de cada desafío: qué se aprende, un esquema con los mismos objetos de la sala, tres pasos numerados y el aviso sobre los errores. El cronómetro no arranca hasta pulsar «¡Estoy listo!». Se puede volver a leer desde la pausa («Ver la misión»).
- **Flecha naranja**: señala el siguiente lugar importante (la consola, la palanca, la puerta) y, si queda fuera de la pantalla, indica desde el borde hacia dónde caminar. Nunca señala la solución de un puzle.
- **Objetivo por pasos** en la barra superior («Paso 1 de 2…») y avisos junto a cada objeto que dicen qué hará el botón de acción.
- En el jefe final, cada fallo tiene una **alerta roja** encima y otra en el borde de la pantalla.

| # | Desafío | Zona | Qué hace el jugador | Qué se evalúa |
| --- | --- | --- | --- | --- |
| 1 | Manual Overload | Data Reception | Lleva a mano cada paquete de la banda (correo, soporte, reporte, tarea) a la estación de su mismo icono. Al terminar instala el módulo que reparte solo | 5 entregas |
| 2 | Build the Flow | Automation Workshop | Monta un flujo de Power Automate en cuatro zócalos: disparador de Outlook, obtener datos, crear registro en Lists y avisar por Teams. Dos módulos sobran. Con la palanca, un paquete recorre el flujo; si un paso falla, la línea se detiene y se corrige | 4 pasos |
| 3 | Smart Sorting | Data Processing Center | Instala un módulo de condición en cada una de las dos compuertas y elige con su palanca por dónde sale el «SÍ». Luego pasan 6 solicitudes: urgente → Lists + Teams, normal → Lists, incompleta → Revisión | 6 solicitudes |
| 4 | Copilot Protocol | Copilot Laboratory | Busca chips de instrucción por el laboratorio (precisos, ambiguos y uno innecesario) y arma la instrucción: objetivo, contexto, reglas y formato. Cuatro casos de prueba muestran qué produce el asistente. Al final, una persona aprueba el reporte | 4 casos |
| 5 | System Overload | The Workflow Core | Instala los dos módulos que faltan (Power Automate y Power BI) y arranca el sistema completo. Pasan 10 paquetes mientras aparecen tres fallos: una conexión suelta, un registro incompleto atascado y una condición invertida. Un paquete que espera demasiado se pierde | 10 paquetes |

Al terminar, el núcleo arranca, la cámara recorre las zonas ya automatizadas, ANDA despide al jugador y aparece la pantalla de resultados con el rango.

El «asistente» del desafío 4 es una simulación determinista programada en `js/challenges/c4.js`: cada caso depende del chip instalado en su zócalo. No hay ninguna IA ni conexión con Microsoft Copilot.

## Puntuación

Máximo absoluto: **100 puntos** (70 de precisión + 30 de tiempo).

| Desafío | Evaluaciones | Precisión | Tiempo | Máximo | Óptimo | Límite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Manual Overload | 5 | 10 | 5 | 15 | 25 s | 60 s |
| Build the Flow | 4 | 14 | 6 | 20 | 45 s | 100 s |
| Smart Sorting | 6 | 14 | 6 | 20 | 45 s | 100 s |
| Copilot Protocol | 4 | 14 | 6 | 20 | 50 s | 110 s |
| System Overload | 10 | 18 | 7 | 25 | 75 s | 150 s |

```
precisión = máxPrecisión × aciertos / evaluaciones
bono      = máxBono × clamp((límite − tiempo) / (límite − óptimo), 0, 1) × (aciertos / evaluaciones)
total     = round(suma de los cinco desafíos)        ← un único redondeo, siempre entre 0 y 100
```

- Un **acierto** es una evaluación que sale bien la primera vez que ocurre. Si falla, queda registrada como error aunque después se corrija.
- Repetir una acción no suma: cada evaluación tiene una clave (`entrega-3`, `etapa-2`, `paquete-7`, `caso-4`) y solo se registra una vez.
- El cronómetro arranca al pulsar «¡Estoy listo!» en la tarjeta de misión y se detiene al resolver el desafío. No corre en el tutorial, en los diálogos, con la tarjeta abierta, entre zonas, en las cinemáticas ni en pausa.
- **Reiniciar desafío** (en la pausa) recoloca las piezas, pero conserva aciertos, errores y reloj. No está disponible mientras una prueba está en marcha, para que no sirva de escape.
- El desglose entero por desafío que se muestra y se entrega suma exactamente la puntuación final (reparto por resto mayor), sin redondear dos veces.
- La **precisión** global es aciertos totales entre las 29 evaluaciones.
- Los tiempos óptimos están puestos un 20–35 % por encima de lo que tarda una partida automática que camina sin dudar; conviene revisarlos con jugadores reales.

| Puntuación | Rango |
| --- | --- |
| 95–100 | S — Workflow Architect |
| 85–94 | A — Automation Master |
| 70–84 | B — Intelligent Builder |
| 50–69 | C — Workflow Operator |
| 0–49 | D — Automation Rookie |

Todos estos números, el ritmo de cada desafío y el calendario de fallos del jefe final están en `js/config.js`. El número de entregas, pasos, solicitudes, casos y paquetes de cada desafío es su valor de `evaluations`; los desafíos 2, 3 y 4 además dependen de las listas de módulos, solicitudes y chips de `js/texts.js` y de sus archivos en `js/challenges/`.

## Arquitectura

```
flow-factory/
├── index.html               Página para probar el nivel; funciona con doble clic
├── flow-factory.bundle.js   Todo js/ en un solo archivo (generado; es lo que carga index.html)
├── dev.html                 La misma página cargando los módulos de js/ (necesita servidor)
├── README.md
├── css/flow-factory.css     Interfaz; todo cuelga de .ff-root para no chocar con el juego principal
├── tests/scoring.test.mjs   Pruebas de la puntuación (Node, sin dependencias)
└── js/
    ├── main.js              Arranque independiente (lee ?name, ?char, ?touch, ?debug)
    ├── integration.js       createFlowFactory(): la interfaz para el juego principal
    ├── config.js            Puntuación, tiempos, ritmo, paleta y geometría del mapa
    ├── texts.js             Diálogos de ANDA, tarjetas de misión, instrucciones, módulos, chips y casos de prueba
    ├── scoring.js           Lógica de puntuación (pura, sin DOM)
    ├── game.js              Motor del nivel: bucle, cámara, interacción, flecha guía, ANDA, flujo, pausa, resultados
    ├── level.js             Mapa, colisiones, puertas, energía por zona, luces y partículas
    ├── entities.js          Banda, objeto que se carga y zócalo
    ├── input.js             Teclado y controles táctiles (misma interfaz que el juego base)
    ├── audio.js             Efectos y música sintetizados (Web Audio API)
    ├── ui.js                HUD, diálogos, tarjeta de misión, pausa, instrucciones y resultados (HTML)
    ├── cinematics.js        Descenso en ascensor y secuencia final
    ├── challenges.js        Registro de los cinco desafíos
    ├── challenges/          base.js, tutorial.js y c1.js … c5.js (un archivo por desafío)
    ├── art/                 Pixel art por código: pix.js (utilidades e iconos), tiles.js (mapa), props.js (objetos),
    │                        anda.js (el robot ANDA) y diagrams.js (esquemas de las tarjetas de misión)
    ├── base.js              Adaptador: único punto por el que se usa código del juego base
    └── base/                Copia sin cambios de módulos de anda-ai-odyssey/src/
```

Cada desafío hereda de `Challenge` (`js/challenges/base.js`): tiene su zona, su reloj y sus evaluaciones, y ofrece al motor tres listas (`pickables()`, `openSlots()`, `usables()`) con las que se resuelve toda la interacción, además de `objective()` (el paso actual) y `guide()` (adónde apunta la flecha naranja). Para ajustar o añadir un desafío no hay que tocar el motor.

### Recursos

- **Gráficos:** todo se dibuja por código, igual que en el juego base. No hay imágenes; por eso no existe la carpeta `assets/`.
- **Personaje jugable:** los seis personajes originales, con sus animaciones, a través de `js/base/characters/`.
- **Sonido:** efectos y música generados con Web Audio API. La música es un secuenciador que pasa de un pulso industrial en menor a un tema en mayor según se restauran zonas, y se intensifica en el jefe final.
- **Del juego base se reutilizan sin cambios:** personajes y animaciones, `Player`, `SpriteAnimator`, `CharacterRenderer`, `Camera`, `Renderer`, `CollisionSystem`, tipografía pixel, indicador «E», joystick virtual, detección de dispositivo y utilidades. La lista exacta está en `js/base.js`.
- **ANDA** se dibuja por código en `js/art/anda.js` siguiendo la imagen de referencia del robot naranja. Es una versión en pixel art, no la imagen original: si se quiere el modelo exacto habría que exportarlo como hoja de sprites y cargarlo ahí.

## Integración en ANDA AI ODYSSEY

El juego principal solo necesita `js/integration.js` y la hoja de estilos (no `flow-factory.bundle.js`, que es solo para la página independiente):

```js
import { createFlowFactory } from './flow-factory/js/integration.js';
import './flow-factory/css/flow-factory.css';            // o un <link> en la página

const level = createFlowFactory(contenedor, {            // contenedor con tamaño y position ≠ static
  player: { name: game.playerName, characterId: game.chars.charId },
  touch: game.touch,
  onComplete: result => { /* guardar puntuación, liberar y volver al juego */ },
  onExit: result => { /* el jugador salió desde la pausa: resultado parcial */ },
  onProgress: p => { /* cambio de fase o de desafío */ }
});
```

| Método | Para qué |
| --- | --- |
| `start()` | Empieza la partida (igual que el botón de la portada). Llamarlo desde un gesto del usuario para que haya sonido |
| `pause()` / `resume()` | Detiene y reanuda reloj, mecánicas y audio |
| `getProgress()` | Fase, desafío en curso, desafíos completados y puntuación acumulada |
| `getResult()` | Resultado en ese momento (parcial si no ha terminado) |
| `finish(aborted)` | Da el nivel por terminado y devuelve el resultado |
| `setVolume(v)` / `setMuted(m)` | Sonido desde el juego principal |
| `destroy()` | Libera eventos, temporizadores, audio, animaciones y el DOM creado |

Además de las funciones `onComplete`, `onExit` y `onProgress`, el contenedor emite los eventos `flowfactory:complete`, `flowfactory:exit` y `flowfactory:progress`, y si el nivel corre dentro de un `<iframe>` envía lo mismo con `postMessage`.

Resultado que recibe el juego principal:

```js
{
  levelId: 'flow-factory', completed: true,
  score: 87, maxScore: 100, accuracy: 92, elapsedTimeMs: 382000,
  rank: 'A', rankTitle: 'Automation Master',
  player: { name: 'Ana', characterId: 'nova' },
  challenges: [
    { id: 1, key: 'manual-overload', score: 13, maxScore: 15, hits: 9, evaluations: 10, errors: 1, timeMs: 52000, completed: true },
    // …uno por desafío
  ]
}
```

Pasos sugeridos para integrarlo en el proyecto actual (Vite + Firebase):

1. Copiar esta carpeta dentro de `src/` del juego.
2. En `UIManager.openChallenge()`, montar el nivel en el panel `#challenge` en lugar de la tarjeta «en preparación», y en `onComplete` / `onExit` llamar a `level.destroy()` y a `closeChallenge()`.
3. Guardar el resultado con `challengeRepository.submitResult('flow-factory', { score, durationMs: elapsedTimeMs, playerName, characterId })`, que ya existe en el juego base.
4. Hacer que `js/base.js` apunte a los módulos originales de `src/` y borrar `js/base/`, para no tener el código duplicado.
5. Mientras el nivel esté abierto, desactivar el atajo del juego base que cierra el panel del desafío con Esc o Enter, porque el nivel usa esas teclas.

El nivel no guarda nada, no lleva ranking ni vidas: solo comunica su resultado.

## Dependencias y limitaciones reales

- **`flow-factory.bundle.js` es una copia generada de `js/`.** Hay que regenerarla tras cada cambio en el código (un comando, ver «Cómo ejecutarlo»); si no, `index.html` queda desactualizado. No requiere Node para jugar; solo para regenerar ese archivo y ejecutar las pruebas de puntuación.
- **`js/base/` es una copia** de módulos del juego principal (unos 290 KB). Si esos módulos cambian allí, esta copia no se actualiza sola hasta hacer el paso 4 de la integración.
- **El juego base no tiene sistema de puntuación ni de vidas**, así que no había contrato que adaptar: el nivel trae su propia puntuación y entrega el resultado con la forma indicada arriba.
- **La puntuación se calcula en el navegador.** Un jugador con conocimientos técnicos podría alterarla; si hay premios, conviene validarla en el servidor.
- **No hay guardado a mitad de nivel.** Recargar la página empieza de nuevo.
- **Salto:** el juego base permite saltar con Espacio; en este nivel no se usa.
- **Sonido en iPhone:** con el interruptor de silencio activado, el navegador no reproduce Web Audio.
- **Nombres de productos** (Outlook, Excel, Lists, Teams, Power Automate, Power BI, Copilot) aparecen como rótulos de las estaciones, con iconos genéricos; no se usan logotipos.
- **Pantallas:** el zoom es entero para mantener el pixel art nítido. En teléfono la vista es 1:1 y los rótulos del escenario se dibujan al doble. En tabletas los controles táctiles se ven pequeños.
- **Tiempos de referencia:** un recorrido automático que camina y corre sin dudar termina los desafíos 1 a 4 dentro del tiempo óptimo y el 5 en unos 110 s. Una persona tardará más; tras las primeras partidas reales conviene revisar `optimalS`, `limitS` y el calendario de fallos en `js/config.js`.

## Qué se probó

- **Puntuación** (`tests/scoring.test.mjs`, 14 pruebas): máximo 100, mínimo 0, intermedio, tope al superar el límite, acciones repetidas, reinicio sin recuperación, redondeo único y rangos.
- **Partidas completas automáticas en Chrome, abriendo `index.html` directamente desde el disco (`file://`)**, del ascensor a los resultados, sin errores de consola:
  - sin fallos y rápida: 100 puntos, rango S;
  - caminando con las colisiones reales del juego (rutas calculadas, sin teletransporte): 100 puntos, rango S, con 3 min 11 s de reloj de desafíos;
  - todo fallado a la primera, incluidos errores repetidos: 0 puntos, rango D;
  - intermedia con errores, pausa y reinicio de desafío: 76 puntos, rango B.
- **Tarjeta de misión:** no arranca el desafío ni el reloj hasta confirmarla; Esc la cierra sin empezar; desde la pausa se abre en modo de solo lectura con el reloj detenido.
- **Tiempo real con teclado:** portada, diálogos, caminar y correr, el tutorial completo, ANDA siguiendo al jugador, la flecha guía, pausa (el reloj y el audio se detienen), instrucciones, volumen, silencio, pista y liberar el nivel con `destroy()`.
- **Pantallas:** escritorio 1280×720 y teléfono emulado en horizontal (844×390) y vertical (390×844).

No se probó en teléfonos físicos ni con jugadores reales: la duración de 5 minutos y los tiempos óptimos salen de partidas automáticas. La apertura con doble clic se probó en Chrome; no en Firefox ni Safari.
