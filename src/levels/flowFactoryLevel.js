/* Carga diferida de FLOW FACTORY: la hoja de estilos (todo cuelga de .ff-root, no choca con el
   juego) y la interfaz de integración. FlowFactoryGate lo importa sólo al abrir la pantalla. */
import './flow-factory/css/flow-factory.css';
export { createFlowFactory, FLOW_FACTORY } from './flow-factory/js/integration.js';
