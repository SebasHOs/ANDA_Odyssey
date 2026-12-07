/* Almacenamiento local del navegador (localStorage) a prueba de fallos:
   en modo privado o sin permisos, leer devuelve null y escribir no hace nada.
   El prefijo "pxlab." es el del juego original: se conserva para no perder
   el registro de quien ya haya jugado en ese navegador. */

const PREFIX = 'pxlab.';

/* Fuera del navegador (pruebas en Node) no hay nada que leer y tampoco es un fallo. */
const available = () => typeof localStorage !== 'undefined';

export const localStore = {
  get(key) {
    if (!available()) return null;
    try { return localStorage.getItem(PREFIX + key); }
    catch (err) { console.warn('[storage] no se pudo leer "' + key + '":', err); return null; }
  },
  set(key, value) {
    if (!available()) return;
    try { localStorage.setItem(PREFIX + key, value); }
    catch (err) { /* sin almacenamiento disponible: el juego sigue, solo que no recuerda */ }
  }
};
