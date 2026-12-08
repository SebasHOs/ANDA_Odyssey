import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMS, registry, SPR_W, SPR_H } from '../src/characters/index.js';
import { peerFrames, peerRows } from '../src/characters/peerFrames.js';
import { PlantHub } from '../server/plantHub.js';
import { calendar } from '../server/calendar.js';
import { plantAccess } from '../server/plantAccess.js';
import { localDatabase } from '../server/local.js';

const pose={x:2391,y:3345,z:0,dir:4,avatar:'atlas',anim:'walk'};
function setup() {
  const callbacks=[];
  const hub=new PlantHub(fn=>callbacks.push(fn));
  function join(i) {
    const socket={messages:[],send(text){this.messages.push(JSON.parse(text));},close(code){this.code=code;}};
    hub.join(socket,{id:String(i),name:'Jugador '+i,expires:Date.now()+60000});
    return socket;
  }
  return {hub,join,callbacks,flush(){while(callbacks.length) callbacks.shift()();}};
}

test('70 avatares comparten una planta y reciben un lote por cambio colectivo',()=>{
  const {hub,join,callbacks,flush}=setup();
  const sockets=Array.from({length:70},(_,i)=>join(i));
  sockets.forEach((s,i)=>hub.message(s,String(i),JSON.stringify({...pose,x:pose.x+i})));
  assert.equal(callbacks.length,1);flush();
  for(const s of sockets) {
    assert.equal(s.messages.length,2);assert.equal(s.messages[1].peers.length,70);
    assert.deepEqual(Object.keys(s.messages[1].peers[0]).sort(),['anim','avatar','dir','id','name','x','y','z']);
  }
  const a=sockets[0],b=sockets[1];
  hub.message(a,'0',JSON.stringify({...pose,anim:'wave',name:'Otro',points:999,email:'privado'}));flush();
  assert.deepEqual(b.messages.at(-1).peers,[{id:'0',name:'Jugador 0',...pose,anim:'wave'}]);
  hub.leave(a,'0');flush();assert.deepEqual(b.messages.at(-1).left,['0']);
});

test('reconectar el mismo registro reemplaza la pestaña anterior y conserva a los demás',()=>{
  const {hub,join,flush}=setup(),a=join(1),b=join(2);
  hub.message(b,'2',JSON.stringify(pose));flush();
  const replacement=join(1);assert.equal(a.code,4001);
  assert.deepEqual(replacement.messages[0].peers.map(p=>p.id),['2']);
  hub.leave(a,'1');hub.message(a,'1',JSON.stringify(pose));
  hub.message(replacement,'1',JSON.stringify({...pose,anim:'celebrate'}));flush();
  assert.equal(hub.members.size,2);assert.equal(b.messages.at(-1).peers[0].anim,'celebrate');
  hub.message(replacement,'1',JSON.stringify({...pose,x:-40}));
  assert.equal(replacement.code,1008);flush();assert.deepEqual(b.messages.at(-1).left,['1']);
});

test('la entrada al multijugador usa el registro vigente y el origen de la aplicación',async t=>{
  const env={DB:localDatabase(':memory:'),EVENT_MONDAY:'2026-11-23'};
  t.after(()=>env.DB.close());
  const token=crypto.randomUUID(),time=Date.parse('2026-11-25T16:00:00Z');
  env.DB.prepare('INSERT INTO participants(token,edition,name,email,expires) VALUES(?,?,?,?,?)').bind(token,env.EVENT_MONDAY,'Luz','luz@example.test',time+60000).run();
  const join=(origin,session,now)=>plantAccess(new Request('https://anda.example/api/planta',{headers:{Origin:origin,Upgrade:'websocket',Cookie:'anda_session='+session}}),env,now);
  assert.equal((await join('https://otro.example',token,time)).status,403);
  assert.equal((await join('https://anda.example','',time)).status,401);
  assert.equal((await join('https://anda.example',token,time+60001)).status,401);
  const valid=await join('https://anda.example',token,time);
  assert.equal(valid.name,'Luz');assert.notEqual(valid.id,token);assert.equal(valid.email,undefined);
  assert.equal((await join('https://anda.example',token,time)).id,valid.id);
});

test('programa, misiones jugables y práctica usan los tres nombres públicos',()=>{
  const week=calendar({EVENT_MONDAY:'2026-11-23'});
  const names=['Misión 1','Misión 2','Misión 3'];
  assert.deepEqual(week.events.slice(0,3).map(e=>e.title),names);
  assert.deepEqual(week.program.slice(1,4).map(e=>e.title),names);
  assert.equal(week.program[0].title,'Inauguración');assert.equal(week.events[3].title,'El despertar');
  assert.equal(calendar({}).events[0].title,names[0]);
});

test('las hojas móviles cubren todos los gestos y conservan la posición del avatar',()=>{
  const base=new URL('../src/assets/peers/',import.meta.url);
  const boxes=JSON.parse(readFileSync(new URL('crop.json',base),'utf8'));
  for(const {id} of registry){
    const {w,h,left,top}=boxes[id];
    assert.ok(left>=0 && top>=0 && (left+w)*2<=SPR_W && (top+h)*2<=SPR_H);
    const png=readFileSync(new URL(id+'.png',base));
    assert.equal(png.toString('ascii',12,16),'IHDR');
    assert.equal(png.readUInt32BE(16),w*8);
    assert.equal(png.readUInt32BE(20),h*peerRows);
    assert.equal(png[25],3,'La hoja usa la paleta del personaje');
  }
  let next=0;
  for(const [name,{row,step,count}] of Object.entries(peerFrames)){
    assert.equal(row,next);
    assert.equal(Math.floor((ANIMS[name].frames-1)/step),count-1);
    next+=count;
  }
  assert.equal(next,peerRows);
});
