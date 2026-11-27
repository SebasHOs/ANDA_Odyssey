/* Deteccion del tipo de dispositivo y utilidades del navegador movil. */

/**
 * true en telefonos y tabletas (entrada principal tactil).
 * Se puede forzar con ?touch=1 / ?touch=0 para probar desde el ordenador.
 */
export function isTouchDevice() {
  const forced = new URLSearchParams(location.search).get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  // algunos navegadores Android informan mal del puntero: se confirma por tamano de pantalla
  return navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820;
}

export const canFullscreen = () => !!document.fullscreenEnabled;
export const isFullscreen = () => !!document.fullscreenElement;

/* pantalla completa + giro a horizontal (el bloqueo de orientacion solo existe en Android) */
export async function toggleFullscreen() {
  try {
    if (isFullscreen()) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
  } catch (err) {
    console.warn('[pantalla completa] no disponible:', err);
  }
}

/* vibracion corta al pulsar un boton (Android; en iOS no hace nada) */
export function tapFeedback() {
  if (navigator.vibrate) navigator.vibrate(8);
}
