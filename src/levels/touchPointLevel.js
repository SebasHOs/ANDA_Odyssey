/* Carga diferida de TOUCH POINT: la hoja de estilos (todo cuelga de .tp-root, no choca con
   el juego) y la interfaz de integración. TouchPointGate lo importa sólo al abrir la pantalla. */
import './touch-point/css/touch-point.css';
export { createTouchPoint, TOUCH_POINT } from './touch-point/js/integration.js';
