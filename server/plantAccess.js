import { calendar } from './calendar.js';

export function sessionToken(request, name) {
  const cookies = (request.headers.get('Cookie') || '').split(';').map(s => s.trim());
  const token = cookies.find(s => s.startsWith(name+'='))?.slice(name.length+1) || '';
  return /^[\da-f-]{36}$/.test(token) ? token : '';
}

// La sala solo recibe el alias y un identificador público distinto de la cookie.
export async function plantAccess(request,env,now=Date.now()) {
  if(request.method!=='GET' || request.headers.get('Upgrade')?.toLowerCase()!=='websocket')
    return new Response('Se requiere WebSocket.',{status:426});
  if(request.headers.get('Origin')!==new URL(request.url).origin)
    return new Response('Origen no permitido.',{status:403});
  const token=sessionToken(request,env.REHEARSAL===true?'anda_sim_session':'anda_session');
  const {edition}=calendar(env);
  const player=token && await env.DB.prepare('SELECT name,expires FROM participants WHERE token=? AND edition=? AND expires>?')
    .bind(token,edition,now).first();
  if(!player) return new Response('Completa el registro para entrar.',{status:401});
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('planta/'+edition+'/'+token));
  const id=Array.from(new Uint8Array(hash,0,12),b=>b.toString(16).padStart(2,'0')).join('');
  return {edition,id,name:player.name,expires:Date.now()+player.expires-now};
}
