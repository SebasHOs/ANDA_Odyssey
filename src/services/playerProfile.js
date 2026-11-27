/* Perfil del jugador: nombre, personaje elegido y si ya vio la intro.

   Estrategia "local primero": el juego lee y escribe en el navegador (rapido y
   sin red) y cada cambio se replica a la nube en segundo plano. Si Firebase no
   esta configurado o no hay conexion, el juego funciona exactamente igual.

   La UI y el motor solo conocen esta interfaz; no saben nada de Firebase. */

const KEYS = { name: 'player', characterId: 'char', introSeen: 'intro' };

/**
 * @param {object} deps
 * @param {{ get(key: string): string|null, set(key: string, value: string): void }} deps.storage
 * @param {{ save(profile: object): Promise<boolean> }} [deps.remote]  replica en la nube (opcional)
 */
export function createPlayerProfile({ storage, remote = null }) {
  const snapshot = () => ({
    name: storage.get(KEYS.name) || '',
    characterId: storage.get(KEYS.characterId) || '',
    introSeen: storage.get(KEYS.introSeen) === '1'
  });

  /* sube el perfil completo; sin nombre todavia no hay nada que registrar */
  const push = () => {
    const profile = snapshot();
    if (remote && profile.name) remote.save(profile);
  };

  return {
    getName: () => snapshot().name,
    setName(name) { storage.set(KEYS.name, name); push(); },

    getCharacterId: () => snapshot().characterId,
    setCharacterId(id) { storage.set(KEYS.characterId, id); push(); },

    isIntroSeen: () => snapshot().introSeen,
    markIntroSeen() { storage.set(KEYS.introSeen, '1'); push(); },

    snapshot,
    /** Replica en la nube lo que haya guardado en este dispositivo (se llama al arrancar). */
    sync: push
  };
}
