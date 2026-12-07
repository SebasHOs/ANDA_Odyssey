/* ============================================================================
   ADAPTADOR AL JUEGO BASE (ANDA AI ODYSSEY)
   Único punto por el que el nivel usa código del videojuego principal. Al
   integrarlo se borró la copia de js/base/ que traía el paquete y estas líneas
   apuntan ya a los módulos reales de src/, igual que hace Flow Factory.
   ========================================================================== */

export { CFG, DIRS, DIRMAP, NO_INPUT } from '../../../config/gameConfig.js';
export { registry, byId, ANIMS } from '../../../characters/index.js';
export { Player } from '../../../engine/Player.js';
export { CharacterRenderer } from '../../../engine/CharacterRenderer.js';
export { Camera } from '../../../engine/Camera.js';
export { Renderer } from '../../../engine/Renderer.js';
export { CollisionSystem } from './collision.js';
export { makeCanvas } from '../../../graphics/canvas.js';
export { drawText, textW } from '../../../graphics/pixelFont.js';
export { drawInteractPrompt } from '../../../graphics/prompt.js';
export { clamp, lerp } from '../../../utils/math.js';
export { rnd } from '../../../utils/random.js';
export { VirtualJoystick } from '../../../ui/touch/VirtualJoystick.js';
export { isTouchDevice, tapFeedback } from '../../../ui/device.js';
