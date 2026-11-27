/* Coleccion `players`: un documento por jugador, con el uid anonimo como id.

     players/{uid} = { name, characterId, introSeen, createdAt, updatedAt }

   Guardar nunca lanza errores hacia el juego: si no hay red, el perfil queda
   pendiente y se reintenta al recuperar la conexion o en el siguiente cambio. */

import { COLLECTIONS, isFirebaseConfigured } from '../../config/firebaseConfig.js';
import { getFirebase } from './firebaseClient.js';

let pending = null;          // ultimo perfil sin confirmar en la nube
let exists = null;           // el documento ya existe? (null = aun no se sabe)
let chain = Promise.resolve(true);

async function write(profile) {
  const fb = await getFirebase();
  if (!fb) return false;
  const { db, fs, uid } = fb;
  const ref = fs.doc(db, COLLECTIONS.players, uid);
  if (exists === null) exists = (await fs.getDoc(ref)).exists();
  const data = {
    name: profile.name,
    characterId: profile.characterId,
    introSeen: profile.introSeen,
    updatedAt: fs.serverTimestamp()
  };
  if (exists) await fs.updateDoc(ref, data);
  else { await fs.setDoc(ref, { ...data, createdAt: fs.serverTimestamp() }); exists = true; }
  return true;
}

function flush() {
  chain = chain.then(async () => {
    if (!pending) return true;
    const profile = pending;
    try {
      const saved = await write(profile);
      if (pending === profile) pending = null;      // no llego otro cambio mientras tanto
      return saved;
    } catch (err) {
      console.warn('[firebase] no se pudo guardar el perfil; se reintentara:', err);
      return false;
    }
  });
  return chain;
}

if (isFirebaseConfigured) window.addEventListener('online', flush);

export const playerRepository = {
  /**
   * @param {{ name: string, characterId: string, introSeen: boolean }} profile
   * @returns {Promise<boolean>} true si quedo guardado en la nube
   */
  save(profile) {
    if (!isFirebaseConfigured) return Promise.resolve(false);
    pending = profile;
    return flush();
  }
};
