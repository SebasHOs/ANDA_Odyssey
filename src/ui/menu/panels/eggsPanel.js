/* EASTER EGGS · la colección vista desde el menú principal.
   Lee el estado real del servidor (nunca del navegador) y lo dibuja con la misma vista
   que usa el contador del HUD durante la partida. De los secretos pendientes sólo se
   enseña la silueta y el día en que se desbloquean: nunca dónde están. */

import { collectionView } from '../../../challenges/eggs/eggCollection.js';
import { eventApi } from '../../../services/eventApi.js';

export const eggsPanel = {
  id: 'eggs',
  title: 'Easter Eggs',
  subtitle: 'Secretos escondidos por la planta',
  render(host) {
    host.innerHTML = '<p class="egg-loading">Leyendo tu colección…</p>';
    let alive = true;
    eventApi('eggs')
      .then((state) => { if (alive) collectionView(host, state); })
      .catch(() => {
        if (alive) host.innerHTML = '<p class="egg-loading">No se pudo leer tu colección. ' +
          'Comprueba el registro y vuelve a intentarlo.</p>';
      });
    return { dispose() { alive = false; } };
  }
};
