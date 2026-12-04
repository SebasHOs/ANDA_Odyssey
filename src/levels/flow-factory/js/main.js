/* Arranque independiente del nivel (index.html). Al integrarlo en el juego
   principal este archivo no se usa: se llama a createFlowFactory directamente. */

import { createFlowFactory } from './integration.js';

const params = new URLSearchParams(location.search);
/* datos del jugador: por URL (?name=Ana&char=nova) o, si el nivel se sirve desde
   el mismo origen que ANDA AI ODYSSEY, los que ese juego guardo en el navegador */
function readPlayer() {
  let name = params.get('name'), characterId = params.get('char');
  try { name = name || localStorage.getItem('pxlab.player'); characterId = characterId || localStorage.getItem('pxlab.char'); } catch (err) { /* sin almacenamiento */ }
  return { name: name || 'Operador', characterId: characterId || 'iris' };
}
const touchParam = params.get('touch');
const host = document.getElementById('flow-factory');

function boot() {
  const level = createFlowFactory(host, {
    player: readPlayer(),
    touch: touchParam === '1' ? true : touchParam === '0' ? false : undefined,
    standalone: true,
    onComplete: result => console.info('[flow-factory] resultado final', result),
    onExit: () => { level.destroy(); boot(); },
    onReplay: () => { level.destroy(); boot(); }
  });
  if (params.has('debug')) window.__ff = level;
}
boot();
