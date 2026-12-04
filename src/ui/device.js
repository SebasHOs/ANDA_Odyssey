/* Deteccion del tipo de dispositivo y utilidades del navegador movil. */

/**
 * true en telefonos y tabletas (entrada principal tactil).
 * Se puede forzar con ?touch=1 / ?touch=0 para probar desde el ordenador.
 */
export function isTouchDevice() {
  const forced = new URLSearchParams(location.search).get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  if (!window.matchMedia) return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  // algunos navegadores Android informan mal del puntero: se confirma por tamano de pantalla
  return navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) < 820;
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

/**
 * Formato de la secuencia final: 'movil' o 'pc'. Combina el puntero principal con el ancho de
 * pantalla, así un monitor táctil grande se trata como PC. userAgent solo se consulta si el
 * navegador no informa del puntero. Admite ?touch=1 / ?touch=0.
 */
export function finalDevice() {
  const forced = new URLSearchParams(location.search).get('touch');
  if (forced === '1' || forced === '0') return forced === '1' ? 'movil' : 'pc';
  const is = query => window.matchMedia?.(query).matches;
  const short = Math.min(window.screen.width, window.screen.height);
  if (is('(pointer: coarse)')) return short < 1100 ? 'movil' : 'pc';
  if (is('(pointer: fine)')) return 'pc';
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'movil' : 'pc';
}

export function mailPlatform() {
  const hint=(navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
  const touch=isTouchDevice();
  if(/iphone|ipad|ipod/.test(hint) || (hint.includes('mac') && navigator.maxTouchPoints>1))return 'ios';
  if(hint.includes('mac'))return 'mac';
  if(hint.includes('win'))return 'windows';
  if(hint.includes('android') || (touch && /android/i.test(navigator.userAgent)))return 'android';
  return touch ? (/ipad|iphone|ipod/i.test(navigator.userAgent)?'ios':'android') : 'windows';
}
