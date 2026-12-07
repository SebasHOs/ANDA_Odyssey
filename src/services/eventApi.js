export async function eventApi(path, method = 'GET', data, keepalive = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),12000);
  let response;
  try { response = await fetch('/api/'+path, {
    method, keepalive, credentials:'same-origin', cache:'no-store',
    headers: data ? { 'Content-Type':'application/json' } : {}, body:data ? JSON.stringify(data) : undefined,
    signal:controller.signal
  }); } finally { clearTimeout(timer); }
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error('La agenda necesita conexión con el servidor del evento.');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Vuelve a intentar.');
  return result;
}
