import { PlantHub } from './plantHub.js';

// Cada conexión conserva su identidad y última posición durante la hibernación.
export class PlantRoom {
  constructor(ctx) {
    this.ctx=ctx;
    this.hub=new PlantHub(flush=>ctx.waitUntil(new Promise(resolve=>setTimeout(resolve,80)).then(flush)));
    for(const socket of ctx.getWebSockets()) {
      const data=socket.deserializeAttachment();
      if(data && socket.readyState===1) this.hub.restore(socket,data);
    }
  }
  fetch(request) {
    const identity=JSON.parse(decodeURIComponent(request.headers.get('X-Plant-Player')));
    const [client,server]=Object.values(new globalThis.WebSocketPair());
    this.ctx.acceptWebSocket(server);
    this.hub.join(server,identity);
    return new Response(null,{status:101,webSocket:client});
  }
  webSocketMessage(socket,text) { this.hub.message(socket,socket.deserializeAttachment()?.id,text); }
  webSocketClose(socket,code) {
    this.hub.leave(socket,socket.deserializeAttachment()?.id);
    try { socket.close(code===1000 ? 1000 : 1001); } catch { /* Already closed. */ }
  }
  webSocketError(socket) {this.webSocketClose(socket,1001);}
}
