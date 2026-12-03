/* ============================================================================
   ADAPTADOR AL JUEGO BASE (ANDA AI ODYSSEY)
   Unico punto por el que el nivel usa codigo del videojuego principal.
   js/base/ es una copia SIN CAMBIOS de modulos de anda-ai-odyssey/src/ (misma
   estructura de carpetas) para que el nivel funcione de forma independiente.

   Al integrar el nivel en el juego principal se puede borrar js/base/ y hacer
   que estas lineas apunten a los modulos originales (p. ej. '../../src/...'):
   el resto del nivel no importa nada de base/ directamente.
   ========================================================================== */

export { CFG, DIRS, DIRMAP, NO_INPUT } from './base/config/gameConfig.js';
export { registry, byId, ANIMS } from './base/characters/index.js';
export { Player } from './base/engine/Player.js';
export { CharacterRenderer } from './base/engine/CharacterRenderer.js';
export { Camera } from './base/engine/Camera.js';
export { Renderer } from './base/engine/Renderer.js';
export { CollisionSystem } from './base/engine/collision/CollisionSystem.js';
export { makeCanvas } from './base/graphics/canvas.js';
export { drawText, textW } from './base/graphics/pixelFont.js';
export { drawInteractPrompt } from './base/graphics/prompt.js';
export { clamp, lerp } from './base/utils/math.js';
export { rnd } from './base/utils/random.js';
export { VirtualJoystick } from './base/ui/touch/VirtualJoystick.js';
export { isTouchDevice, tapFeedback } from './base/ui/device.js';
