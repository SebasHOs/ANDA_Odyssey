# Arquitectura

## Capas

```mermaid
flowchart TD
  main["main.js"] --> Game
  main --> services

  subgraph engine["engine · motor"]
    Game --> Renderer
    Game --> Camera
    Game --> InputManager
    Game --> Player
    Game --> CharacterRenderer
  end

  Game --> modes["modes · entrada, interior, mundo, showcase"]
  Game --> ui["ui · UIManager"]
  modes --> scenes["scenes · escenarios y arte"]
  scenes --> graphics["graphics · lienzos y tipografía"]
  CharacterRenderer --> characters["characters · rig, kit, roster"]
  ui --> services["services · perfil, localStorage, Firebase"]
```

Regla de dependencias: las flechas solo van hacia abajo. `characters`, `graphics`, `utils` y `config` no conocen el motor; `services` no conoce ni el motor ni la interfaz. Eso permite cambiar una capa sin tocar las demás (por ejemplo, sustituir Firebase por otro backend solo afecta a `src/services/firebase`).

| Carpeta | Responsabilidad | No debe |
| --- | --- | --- |
| `engine/` | Bucle, tiempo, cámara, entrada, física del jugador, caché de sprites | Tocar el DOM (salvo el lienzo y los eventos de ventana) ni saber de Firebase |
| `modes/` | Qué pasa en cada modo: teclas, actualización, dibujo, límites | Guardar arte o datos de mapa |
| `scenes/` | Datos y arte de cada escenario; reglas propias (puertas, zonas) | Leer el teclado directamente |
| `characters/` | Dibujo procedural de personajes y animaciones | Depender del motor |
| `ui/` | Todo el HTML superpuesto al lienzo | Contener lógica de juego |
| `services/` | Guardar y leer datos (navegador y nube) | Depender del motor o de la UI |
| `config/` | Constantes ajustables | Tener lógica |

## Ciclo de vida

1. `main.js` crea el perfil del jugador (`createPlayerProfile`) y el `Game`, y llama a `game.boot()`.
2. `boot()` construye el jardín, precalcula los fotogramas del personaje (barra de carga), carga la imagen del interior, crea la entrada y abre el registro o la selección de personaje.
3. `loop()` corre con `requestAnimationFrame`: calcula `dt` (limitado a 1/20 s), y delega en el modo activo: `this.modes[this.mode].update(dt)`. Durante la intro (`mode === 'cine'`) delega en `Cinematic.frame()`.
4. Al terminar `boot()`, `profile.sync()` replica en la nube el registro guardado en el dispositivo.

## Modos

`Game.mode` vale `'entrance' | 'interior' | 'world' | 'showcase' | 'cine'`. Cada modo jugable es una clase en `src/modes/` con este contrato:

```js
class AlgunModo {
  constructor(game) {}
  update(dt) {}        // obligatorio: avanza y dibuja un fotograma
  onKey(k) {}          // opcional: teclas propias del modo
  bounds() {}          // opcional: límites del jugador { x0, x1, y0, y1 }
  sceneSize() {}       // opcional: tamaño del escenario { w, h }
}
```

`Game.setMode(m)` guarda la posición del modo anterior, recoloca al jugador y la cámara y pide a la UI que muestre los paneles del nuevo modo. Para añadir un modo: crea la clase, regístrala en `Game.modes` y añade su botón en `index.html` y `UIManager`.

## Contratos entre piezas

**Entrada.** `InputManager` es la única puerta de entrada del jugador. El teclado y los controles táctiles (`ui/touch/TouchControls.js`) escriben en él y el resto del juego solo pregunta `input.down('a', 'ArrowLeft')` o recibe `onKey(tecla)`. El joystick llama a `input.setMove(dx, dy, correr)` y cada botón táctil a `input.press(tecla)`, de modo que ningún modo ni escena distingue entre dedos y teclas. `VirtualJoystick` solo convierte el gesto en un vector y no conoce el juego.

**Interfaz de teléfono.** `main.js` detecta el dispositivo (`ui/device.js`), añade la clase `touch` a `<body>` y pasa `touch: true` a `Game`. Todo el CSS de teléfono está en `styles/touch/` y cuelga de `body.touch`, así que no afecta a escritorio. `MobileMenu` muda al menú los mismos botones de la cabecera y de la barra inferior (no los duplica). En táctil, `Game` calcula el zoom según la pantalla (`fitZoom`) y deja un margen inferior de cámara (`viewPadBottom`) para que el personaje no quede bajo los pulgares.

**Colisiones.** `Player.update(dt, input, col, game)` recibe cualquier objeto con `moveX(entidad, dx)` y `moveY(entidad, dy)` que devuelvan `true` si hubo choque. Hay tres implementaciones: `CollisionSystem` (cajas, jardín), `BandCollision` (`scene.valid(x, y)`, entrada) e `InteriorCollision` (`scene.free(x, y)`, interior).

**Personajes.** Cada personaje es un objeto `{ id, name, title, blurb, traits, accent, draw(raster, view, turn, pose, flip) }`. `draw` pinta sobre un `Raster` (buffer de 96×128 px); `CharacterRenderer` lo convierte a canvas y lo cachea por `personaje|dirección|animación|fotograma`. Las poses salen de `getPose(anim, f)`, que es una función pura compartida por todos.

**Escenas.** Dibujan con `draw(ctx, camera, game, ...)` y piden al motor servicios comunes: `game.drawPlayerSprite`, `game.drawPrompt`, `game.fade`, `game.ui.toast/hint`.

**Persistencia.** La UI solo habla con `game.profile` (`getName`, `setName`, `getCharacterId`, `setCharacterId`, `isIntroSeen`, `markIntroSeen`). El perfil escribe primero en `localStorage` y después replica en Firestore en segundo plano; si no hay red o Firebase no está configurado, el juego no lo nota.

## Determinismo

El arte procedural usa un generador con semilla (`utils/random.js`), así que el mapa y los sprites salen idénticos en cada carga. La cinemática es función pura del tiempo: `cine.draw(ctx, w, h, t)` produce siempre el mismo fotograma para un `t` dado (en la consola, `__game.cine.debugT = 31` congela la intro en el segundo 31). Solo las partículas y la sacudida de cámara usan `Math.random`.

## Estilos

`src/styles/main.css` importa los archivos en un orden fijo que respeta la cascada del diseño original: no los reordenes. `tokens.css` reúne colores, tipografías y texturas como variables CSS; cambia ahí la identidad visual.

## Convenciones

- Módulos ES con importaciones relativas y extensión `.js`.
- Nombres de archivos y clases en inglés; comentarios en español.
- Una clase por archivo, con el mismo nombre que el archivo.
- `npm run lint` debe terminar sin avisos antes de publicar.
