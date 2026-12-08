// La guía calcula una ruta sobre el mismo suelo y con los mismos pies que el jugador.
// Cada enlace representa un paso completo entre dos nodos, incluidas las esquinas de los muebles.
const STEP = 16;
// Los cinco personajes de pilotFloor.js ya están en orden de set: desde la puerta del War Room hacia el norte.
export const visitOrder = [0,1,2,3,4];

function blocksSegment([l,t,r,b], a, z) {
  const dx=z.x-a.x, dy=z.y-a.y;
  if (Math.max(a.x,z.x)<=l || Math.min(a.x,z.x)>=r ||
      Math.max(a.y,z.y)<=t || Math.min(a.y,z.y)>=b) return false;
  const tx1=dx ? (l-a.x)/dx : -Infinity, tx2=dx ? (r-a.x)/dx : Infinity;
  const ty1=dy ? (t-a.y)/dy : -Infinity, ty2=dy ? (b-a.y)/dy : Infinity;
  return Math.max(0,Math.min(tx1,tx2),Math.min(ty1,ty2)) < Math.min(1,Math.max(tx1,tx2),Math.max(ty1,ty2));
}

export class PilotRoute {
  constructor(map,npcs) {
    const [l,t,r,b]=map.bounds;
    this.bounds=[l+8,t+4,r-8,b-2];
    this.solids=map.solids;
    const actors=npcs.map(n=>[n.x-10,n.y-5,n.x+10,n.y+3]);
    this.barriers=[...map.solids,...actors].map(([l,t,r,b])=>[l-8,t-2,r+8,b+4]);
    this.cols=Math.ceil(map.W/STEP);
    this.rows=Math.ceil(map.H/STEP);
  }
  free(x,y) {
    const [l,t,r,b]=this.bounds;
    return x>=l && x<=r && y>=t && y<=b && !this.barriers.some(rect=>
      x>rect[0] && x<rect[2] && y>rect[1] && y<rect[3]);
  }
  clear(a,b) { return !this.barriers.some(rect=>blocksSegment(rect,a,b)); }
  closeTo(p,goal,radius=52) {
    return Math.hypot(p.x-goal.x,(p.y-goal.y)*1.35)<radius &&
      !this.solids.some(rect=>blocksSegment(rect,p,goal));
  }
  point(id) { return {x:id%this.cols*STEP,y:Math.floor(id/this.cols)*STEP}; }

  buildGrid() {
    const cells=this.cols*this.rows;
    this.east=new Uint8Array(cells);
    this.south=new Uint8Array(cells);
    const open=new Uint8Array(cells);
    const [left,top,right,bottom]=this.bounds;
    for (let y=Math.ceil(top/STEP);y<=Math.floor(bottom/STEP);y++) {
      for (let x=Math.ceil(left/STEP);x<=Math.floor(right/STEP);x++) {
        const id=y*this.cols+x;
        open[id]=1;
        this.east[id]=Number((x+1)*STEP<=right);
        this.south[id]=Number((y+1)*STEP<=bottom);
      }
    }
    const block=(array,l,t,r,b)=>{
      const x0=Math.max(0,Math.floor(l/STEP)+1), x1=Math.min(this.cols,Math.ceil(r/STEP));
      for (let y=Math.max(0,Math.floor(t/STEP)+1);y<Math.min(this.rows,Math.ceil(b/STEP));y++) {
        array.fill(0,y*this.cols+x0,y*this.cols+x1);
      }
    };
    for (const [l,t,r,b] of this.barriers) {
      block(open,l,t,r,b);
      block(this.east,l-STEP,t,r,b);
      block(this.south,l,t-STEP,r,b);
    }
    this.open=open;
  }

  find(start,goal,arrived) {
    if (arrived(start)) return [];
    if (!this.open) this.buildGrid();
    // Se puede iniciar entre dos nodos o a un lado de una máquina muy estrecha.
    let seed=-1, nearest=Infinity;
    const cx=Math.round(start.x/STEP), cy=Math.round(start.y/STEP);
    for (let y=Math.max(0,cy-2);y<=Math.min(this.rows-1,cy+2);y++) {
      for (let x=Math.max(0,cx-2);x<=Math.min(this.cols-1,cx+2);x++) {
        const id=y*this.cols+x, p=this.point(id), d=Math.hypot(start.x-p.x,start.y-p.y);
        if (this.open[id] && d<nearest && this.clear(start,p)) { seed=id; nearest=d; }
      }
    }
    if (seed===-1) return null;
    const queue=new Int32Array(this.open.length);
    const parent=new Int32Array(this.open.length).fill(-1);
    parent[seed]=seed; queue[0]=seed;
    let end=1, found=-1;
    const visit=(id,from)=>{ if (parent[id]===-1) {parent[id]=from;queue[end++]=id;} };
    for (let i=0;i<end;i++) {
      const id=queue[i], p=this.point(id);
      if (Math.abs(goal.x-p.x)<64 && Math.abs(goal.y-p.y)<64 && arrived(p)) { found=id; break; }
      if (this.east[id]) visit(id+1,id);
      if (id>0 && this.east[id-1]) visit(id-1,id);
      if (this.south[id]) visit(id+this.cols,id);
      if (id>=this.cols && this.south[id-this.cols]) visit(id-this.cols,id);
    }
    if (found===-1) return null;
    const back=[];
    for (let id=found;id!==seed;id=parent[id]) back.push(this.point(id));
    back.push(this.point(seed));
    const path=[];
    let anchor=start;
    for (let i=back.length-1;i>=0;) {
      let j=i;
      while (j>0 && this.clear(anchor,back[j-1])) j--;
      anchor=back[j]; path.push(anchor); i=j-1;
    }
    return path;
  }
}
