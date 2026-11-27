/* Conexion con Firebase (App + Auth anonima + Firestore).

   - Se carga bajo demanda (import dinamico): el SDK no retrasa el arranque del
     juego y, si Firebase no esta configurado, ni siquiera se descarga.
   - Cada navegador obtiene una identidad anonima estable (uid). Las reglas de
     Firestore usan ese uid para que cada jugador solo escriba sus datos. */

import { firebaseConfig, isFirebaseConfigured, useEmulators, EMULATOR } from '../../config/firebaseConfig.js';

let connection = null;

async function connect() {
  const [{ initializeApp }, authSdk, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore/lite')
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  const db = fs.getFirestore(app);
  if (useEmulators) {
    authSdk.connectAuthEmulator(auth, 'http://' + EMULATOR.host + ':' + EMULATOR.authPort, { disableWarnings: true });
    fs.connectFirestoreEmulator(db, EMULATOR.host, EMULATOR.firestorePort);
  }
  await auth.authStateReady();                    // recupera la sesion anonima guardada, si existe
  const user = auth.currentUser || (await authSdk.signInAnonymously(auth)).user;
  return { db, fs, uid: user.uid };
}

/**
 * Devuelve la conexion lista para usar, o null si Firebase no esta configurado.
 * @returns {Promise<{ db: object, fs: object, uid: string } | null>}
 *   fs es el modulo 'firebase/firestore' (doc, setDoc, query...).
 */
export function getFirebase() {
  if (!isFirebaseConfigured) return Promise.resolve(null);
  if (!connection) {
    connection = connect().catch(err => { connection = null; throw err; });   // permite reintentar
  }
  return connection;
}
