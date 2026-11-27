/* Coleccion `scores`: mejor resultado de cada jugador en cada desafio.

     scores/{challengeId}_{uid} = { challengeId, uid, playerName, characterId,
                                    score, durationMs, updatedAt }

   Preparado para los minijuegos (el "Desafio 01" aun no esta integrado):
   al terminar uno, llamar a submitResult(); para la tabla, getLeaderboard().
   El indice que necesita la consulta esta en firestore.indexes.json. */

import { COLLECTIONS } from '../../config/firebaseConfig.js';
import { getFirebase } from './firebaseClient.js';

export const challengeRepository = {
  /**
   * Guarda el resultado solo si mejora el anterior del mismo jugador.
   * @param {string} challengeId  p. ej. 'challenge-01'
   * @param {{ score: number, durationMs: number, playerName: string, characterId: string }} result
   * @returns {Promise<boolean>} true si se guardo (false: sin Firebase o no supera su marca)
   */
  async submitResult(challengeId, { score, durationMs, playerName, characterId }) {
    const fb = await getFirebase();
    if (!fb) return false;
    const { db, fs, uid } = fb;
    const ref = fs.doc(db, COLLECTIONS.scores, challengeId + '_' + uid);
    const prev = await fs.getDoc(ref);
    if (prev.exists() && prev.data().score >= score) return false;
    await fs.setDoc(ref, {
      challengeId, uid, playerName, characterId, score, durationMs,
      updatedAt: fs.serverTimestamp()
    });
    return true;
  },

  /**
   * Mejores resultados de un desafio, de mayor a menor puntuacion.
   * @returns {Promise<Array<{ playerName: string, characterId: string, score: number, durationMs: number }>>}
   */
  async getLeaderboard(challengeId, max = 10) {
    const fb = await getFirebase();
    if (!fb) return [];
    const { db, fs } = fb;
    const q = fs.query(
      fs.collection(db, COLLECTIONS.scores),
      fs.where('challengeId', '==', challengeId),
      fs.orderBy('score', 'desc'),
      fs.limit(max)
    );
    const snap = await fs.getDocs(q);
    return snap.docs.map(d => {
      const { playerName, characterId, score, durationMs } = d.data();
      return { playerName, characterId, score, durationMs };
    });
  }
};
