/* Configuracion de Firebase. Los valores salen de variables de entorno
   (archivo .env.local, ver .env.example) para poder tener un proyecto de
   pruebas y otro de produccion sin tocar el codigo.

   Nota: estas claves de la app web NO son secretas (viajan al navegador).
   La seguridad real esta en firestore.rules. */

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

/* sin configuracion el juego arranca en modo local (solo navegador) */
export const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

/* VITE_USE_FIREBASE_EMULATORS=true conecta con los emuladores locales (npm run emulators) */
export const useEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true';
export const EMULATOR = { host: '127.0.0.1', authPort: 9099, firestorePort: 8080 };

/* nombres de las colecciones de Firestore (deben coincidir con firestore.rules) */
export const COLLECTIONS = { players: 'players', scores: 'scores' };
