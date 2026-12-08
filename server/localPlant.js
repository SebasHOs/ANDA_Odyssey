import { WebSocketServer } from 'ws';
import { plantAccess } from './plantAccess.js';
import { PlantHub } from './plantHub.js';

export function attachLocalPlant(server,env,now) {
  if(!server) return;
  const ws=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false});
  const hub=new PlantHub(flush=>setTimeout(flush,80));
  const upgrade=async(req,socket,head)=>{
    if(req.url?.split('?')[0]!=='/api/planta') return;
    try {
      const origin=(req.socket.encrypted?'https://':'http://')+req.headers.host;
      const access=await plantAccess(new Request(origin+'/api/planta',{headers:req.headers}),env,now());
      if(access instanceof Response) {
        socket.end('HTTP/1.1 '+access.status+' Rejected\r\nConnection: close\r\n\r\n');return;
      }
      if(socket.destroyed) return;
      ws.handleUpgrade(req,socket,head,client=>{
        client.on('message',(data,binary)=>hub.message(client,access.id,binary?null:data.toString()));
        client.on('close',()=>hub.leave(client,access.id));
        client.on('error',()=>client.terminate());
        hub.join(client,access);
      });
    }catch{socket.destroy();}
  };
  server.on('upgrade',upgrade);
  server.once('close',()=>{
    server.off('upgrade',upgrade);
    for(const client of ws.clients) client.terminate();
    ws.close();
  });
}
