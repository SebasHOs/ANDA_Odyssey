import { SCALE, contains } from '../scenes/interior/floorGeometry.js';
import { ENTRANCE_LAYOUT } from '../scenes/entrance/layout.js';

// Campo de distancias por piso. La flecha sigue pasillos y puertas operables, incluidos los lectores ESD.
const step = 4;
const fields = new WeakMap();

export function routeField(map) {
  if (fields.has(map)) return fields.get(map);
  const columns = Math.ceil(map.size.w / SCALE / step);
  const size = columns * Math.ceil(map.size.h / SCALE / step);
  const next = new Int32Array(size).fill(-1);
  const dest = new Uint8Array(size);
  const free = new Uint8Array(size);
  const inside = (x,y) => map.footprint.some(r=>contains(r,x,y));
  for(let i=0;i<size;i++) {
    const x=i%columns*step,y=Math.floor(i/columns)*step;
    free[i]=inside(x-8/SCALE,y-4/SCALE) && inside(x+8/SCALE,y-4/SCALE) &&
      inside(x-8/SCALE,y+2/SCALE) && inside(x+8/SCALE,y+2/SCALE);
  }
  for(const [l,t,r,b] of map.obstacles){
    const left=Math.max(0,Math.floor((l-8/SCALE)/step)+1), right=Math.ceil((r+8/SCALE)/step);
    for(let row=Math.max(0,Math.floor((t-2/SCALE)/step)+1);row<Math.ceil((b+4/SCALE)/step);row++)
      free.fill(0,row*columns+left,row*columns+right);
  }
  const goals = map.seats.filter(s=>s.computer).map(s=>({at:s.approach,label:s.table==='nominas'?'Computadora de Nóminas':'Computadora del mezzanine'}));
  for(const a of map.actions.filter(a=>a.id==='payroll-reader' || (a.id==='stairs' && map.actions.some(v=>v.id==='payroll-reader')))){
    const [l,t,r,b]=a.bounds;
    goals.push({at:[(l+r)/2,(t+b)/2],label:a.id==='stairs'?'Escaleras al mezzanine':'Registrador de Nóminas'});
  }
  const queue=new Int32Array(size);
  let length=0;
  for(const [index,g] of goals.entries()){
    const id=Math.round(g.at[0]/step)+columns*Math.round(g.at[1]/step);
    if(free[id] && next[id]<0){next[id]=id;dest[id]=index;queue[length++]=id;}
  }
  for(let head=0;head<length;head++){
    const id=queue[head];
    for(const n of [id-1,id+1,id-columns,id+columns]){
      if(!free[n] || next[n]>=0)continue;
      next[n]=id;dest[n]=dest[id];queue[length++]=n;
    }
  }
  const point=(worldX,worldY)=>{
    const col=Math.round(worldX/SCALE/step), row=Math.round(worldY/SCALE/step);
    let id=row*columns+col;
    if(next[id]<0){
      let best=Infinity;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        const n=(row+j)*columns+col+i,d=i*i+j*j;
        if(next[n]>=0 && d<best){id=n;best=d;}
      }
    }
    if(!(next[id]>=0))return null;
    const goal=goals[dest[id]], dir=next[id]-id;
    for(let i=0;i<5 && next[id]-id===dir && next[id]!==id;i++)id=next[id];
    const [x,y]=next[id]===id?goal.at:[id%columns*step,Math.floor(id/columns)*step];
    return {x:x*SCALE,y:y*SCALE,goalX:goal.at[0]*SCALE,goalY:goal.at[1]*SCALE,label:goal.label};
  };
  fields.set(map,point);
  return point;
}

export function mailWaypoint(game) {
  if(game.mode==='interior')return routeField(game.interior.map)(game.player.x,game.player.y);
  const l=ENTRANCE_LAYOUT,p=game.player;
  const x=(l.doorX0+l.doorX1)/2;
  return {x,y:p.y>l.walkTop-4 && (p.x<l.stairX0 || p.x>l.stairX1)?l.walkTop+4:l.plazaBack+4,label:'Entrada a la planta'};
}
