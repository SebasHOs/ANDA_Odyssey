import { ANIMS } from './rig/animations.js';

// Las columnas son las ocho direcciones de DIRMAP. Solo se almacena una pose
// nueva cuando cambia la fila de la animación a la mitad de la resolución del personaje.
export const peerFrames = {};
let row = 0;
for (const name of ['idle','walk','run','jump','wave','celebrate','interact','seated']) {
  const step = name === 'idle' ? 4 : name === 'seated' ? 1 : 2;
  const count = Math.ceil(ANIMS[name].frames / step);
  peerFrames[name] = { row, step, count };
  row += count;
}
export const peerRows = row;
