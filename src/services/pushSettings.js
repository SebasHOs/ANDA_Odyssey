import { eventApi } from './eventApi.js';

export function supportsPush() {
  return window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function pushRegistration() {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}

export async function enablePush(registration, publicKey) {
  // Debe ser la primera operación de este gesto en Safari.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Avisos del dispositivo desactivados. Puedes ver las aperturas aquí.');
  const key = Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
  const sub = await registration.pushManager.getSubscription() ||
    await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  try { await eventApi('subscription','POST',sub.toJSON()); }
  catch (err) { await sub.unsubscribe(); throw err; }
}

export async function disablePush(registration) {
  const sub = await registration.pushManager.getSubscription();
  if (!sub) return;
  try { await eventApi('subscription','DELETE',{endpoint:sub.endpoint}); }
  finally { await sub.unsubscribe(); }
}
