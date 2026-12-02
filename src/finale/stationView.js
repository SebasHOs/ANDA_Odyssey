// Metros de la célula. El eje Y es vertical; la cámara está delante del banco.
export const TRAY=[-1.05,.90,1.05], HEAD=[1.03,1.60,1.55];
export const facing={tray:-.57,socket:.46,aisle:1.04};
function sprite(file){const img=new Image();img.src='/assets/final/'+file;return img;}

export class StationView {
  constructor(canvas){
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});
    this.worker=sprite('androide.png');this.empty=sprite('androide-abierto.png');
    this.brain=sprite('neural-core.svg');this.glove=sprite('mano-operario.svg');this.grab=sprite('mano-supervisor.svg');
  }
  resize(){
    const {clientWidth:w,clientHeight:h}=this.canvas,scale=Math.min(1,670/w,350/h);
    this.w=this.canvas.width=Math.max(1,Math.round(w*scale));this.h=this.canvas.height=Math.max(1,Math.round(h*scale));
    this.c.imageSmoothingEnabled=false;
  }
  camera(x,y,z){
    const dx=x-this.eyeX,dz=z+.73;
    return [dx*this.cos-dz*this.sin,y-this.eyeY,dx*this.sin+dz*this.cos];
  }
  screen(v){return [this.w*.5+this.f*v[0]/v[2],this.horizon-this.f*v[1]/v[2]];}
  project(x,y,z){const v=this.camera(x,y,z);return v[2]>.12?this.screen(v):null;}
  polygon(color,world){
    const cam=world.map(p=>this.camera(...p)),vis=[];
    // Recorte en el plano cercano para que un muro a espaldas del operador no se invierta.
    for(let i=0;i<cam.length;i++){
      const a=cam[i],b=cam[(i+1)%cam.length];
      if(a[2]>=.12)vis.push(a);
      if((a[2]>=.12)!==(b[2]>=.12)){
        const f=(.12-a[2])/(b[2]-a[2]);vis.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),.12]);
      }
    }
    if(vis.length<3)return;
    const c=this.c;c.beginPath();
    vis.forEach((p,i)=>{const [x,y]=this.screen(p);if(i)c.lineTo(x,y);else c.moveTo(x,y);});
    c.closePath();c.fillStyle=color;c.fill();
  }
  slab(x,z,w,d,y,color){this.polygon(color,[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]]);}
  box(x,y,z,w,h,d,front,top,side){
    const yy=y+h;
    this.polygon(front,[[x,y,z],[x+w,y,z],[x+w,yy,z],[x,yy,z]]);
    const xx=this.eyeX<x?x:x+w;
    this.polygon(side,[[xx,y,z],[xx,yy,z],[xx,yy,z+d],[xx,y,z+d]]);
    this.slab(x,z,w,d,yy,top);
  }
  bar(a,b,color,width=.032){
    const va=this.camera(...a),vb=this.camera(...b);if(Math.min(va[2],vb[2])<=.15)return;
    const pa=this.screen(va),pb=this.screen(vb),c=this.c;
    c.strokeStyle=color;c.lineWidth=Math.max(1,width*this.f/((va[2]+vb[2])*.5));
    c.beginPath();c.moveTo(...pa);c.lineTo(...pb);c.stroke();
  }
  decal(img,x,y,z,height,width){
    if(!img.complete || !img.naturalWidth)return;
    const base=this.camera(x,y,z);if(base[2]<=.2)return;
    const [sx,sy]=this.screen(base),h=height*this.f/base[2],w=width?width*this.f/base[2]:h*img.naturalWidth/img.naturalHeight;
    this.c.drawImage(img,Math.round(sx-w/2),Math.round(sy-h),Math.round(w),Math.round(h));
  }
  android(x,z,height,open=false,y=0){
    this.slab(x-.21,z-.09,.42,.28,y+.002,'#090f14');
    this.decal(open?this.empty:this.worker,x,y,z,height);
  }
  hall(count,seconds){
    const c=this.c;c.fillStyle='#101a22';c.fillRect(0,0,this.w,this.h);
    this.slab(-10,-1,20,15,0,'#253238');
    for(let i=-8;i<=8;i+=1.5)this.slab(i,-.3,.018,12,.001,'#161f26');
    for(let z=.5;z<11;z++)this.slab(-9,z,19,.018,.002,'#1a252c');
    this.polygon('#17252d',[[-9,0,9],[9,0,9],[9,4,9],[-9,4,9]]);
    this.polygon('#18272d',[[7,0,9],[7,0,-1],[7,4,-1],[7,4,9]]);
    this.slab(-9,-1,18,11,3.85,'#111a22');
    for(let x=-7;x<7;x+=2.4){
      this.box(x,0,8.70,.11,3.7,.15,'#283941','#32454c','#101a20');
      this.box(x+.26,2.71,8.94,1.75,.07,.08,'#738e90','#34494e','#192a30');
      this.box(x+.14,.1,7.8,1.45,.93,.8,'#22333d','#344a52','#182630');
      this.box(x+.28,.45,7.77,.74,.34,.03,'#101b23','#2d414a','#1b2831');
      this.bar([x+.45,1.05,8.1],[x+.6,1.77,8.06],'#4e5c5b',.14);
      const end=x+.98+.075*Math.sin(seconds*.7+x);
      this.bar([x+.6,1.77,8.06],[end,1.48,7.94],'#70807b',.12);
      this.bar([end,1.48,7.94],[end,1.24,7.9],'#354953',.055);
    }
    for(let z=6;z>.5;z-=1.6){
      this.box(6.80,0,z,.17,3.55,.13,'#2b3f47','#3a5059','#1b2931');
      this.bar([6.78,2.66,z],[6.78,2.66,z+1.05],'#8ba09c',.045);
    }
    // La fila está al otro lado de la barrera; cada par de pies coincide con el suelo.
    for(let i=Math.min(24,count)-1;i>=0;i--){
      const row=Math.floor(i/5),col=i%5;
      const x=2.98+col*.33+row*.64,z=2.78-col*.48+row*.62;
      this.android(x,z,1.67+(i%3)*.045);
    }
    this.bar([2.14,.67,2.88],[4.12,.67,0],'#5e6556',.04);
    this.bar([2.14,.33,2.88],[4.12,.33,0],'#394844',.028);
    for(let i=0;i<4;i++)this.bar([2.14+i*.66,0,2.88-i*.96],[2.14+i*.66,.76,2.88-i*.96],'#596457',.055);
  }
  station(v){
    // Carril y elevador de la carcasa. Las patas y el lateral se proyectan con la misma cámara.
    this.box(.63,0,1.1,.79,.12,6.15,'#39474c','#4a5757','#233139');
    for(const x of [.69,1.28])this.box(x,.12,1.12,.055,.05,6.04,'#687878','#839491','#39484d');
    const z=HEAD[2]+v.feed;
    this.box(.72,.15,z-.2,.64,.12,.48,'#455659','#738079','#2a393f');
    this.android(HEAD[0],z,1.36,!v.filled,.27);
    if(v.filled)this.decal(this.brain,HEAD[0],1.59,z,.09,.14);
    this.box(1.58,0,1.58,.20,.99,.45,'#34454b','#61716b','#172830');
    this.box(1.60,1.0,1.66,.16,.25,.17,'#1a292d','#697a70','#384a4a');
    this.bar([1.63,1.13,1.653],[1.72,1.13,1.653],v.filled?'#96c8a0':'#d0b17d',.026);
    for(const x of [-1.72,-.39])this.box(x,0,.75,.10,.76,.11,'#324148','#53615c','#1c292e');
    this.box(-1.83,.72,.62,1.68,.095,1.03,'#425054','#697470','#34434a');
    this.box(-1.43,.815,.80,.78,.055,.49,'#555c55','#303c3b','#222c30');
    this.box(-1.42,.87,1.25,.77,.045,.045,'#827d66','#b5a988','#47514d');
    if(!v.carrying)this.decal(this.brain,...TRAY,.18,.24);
    // Lámpara articulada atornillada al banco; el cono ilumina únicamente la zona manual.
    this.box(-1.72,.815,1.40,.20,.075,.18,'#51605b','#80908a','#293737');
    this.bar([-1.62,.89,1.47],[-1.62,1.72,1.47],'#566969',.055);
    this.bar([-1.62,1.72,1.47],[-1.19,1.96,1.41],'#6b7771',.048);
    this.box(-1.32,1.89,1.29,.46,.072,.21,'#465653','#77857b','#2f4040');
    this.bar([-1.30,1.89,1.29],[-.87,1.89,1.29],'#f4d89e',.028);
  }
  hand(img,x,y,width,mirror=false){
    if(!img.complete || !img.naturalWidth)return;
    const c=this.c;c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
    c.drawImage(img,0,0,width,width*.59);c.restore();
  }
  render(v){
    const c=this.c,w=this.w,h=this.h;
    this.sin=Math.sin(v.yaw);this.cos=Math.cos(v.yaw);this.eyeX=.16*this.sin;
    this.eyeY=1.79+v.bob;this.horizon=h*(.32+v.tilt);
    this.f=Math.min(h*1.08,w*.88)*v.zoom;
    this.hall(v.watchers,v.time);
    this.station(v);
    // Oscuridad periférica sobre la sala, con los instrumentos bajo la luz de tarea.
    const shade=c.createRadialGradient(w*.50,h*.48,h*.18,w*.5,h*.47,Math.max(w*.66,h*.82));
    shade.addColorStop(0,'rgba(4,10,16,.03)');shade.addColorStop(.62,'rgba(3,9,16,.26)');shade.addColorStop(1,'rgba(2,6,12,.81)');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    if(v.threat>0){
      const z=.60-v.threat*.61;
      this.android(.95,z,1.84);
      const shoulder=this.project(.95,1.47,z);
      if(shoulder){
        const span=Math.min(w*.5,h*.66)*v.threat;
        const sx=shoulder[0]+span*.34,sy=shoulder[1];
        const elbowX=sx+span*.24,elbowY=sy+span*.31;
        const wristX=sx+span*.13,wristY=sy+span*.56;
        c.lineJoin='round';c.lineCap='round';
        for(const [color,width] of [['#27333d',.13],['#929c9f',.085]]){
          c.strokeStyle=color;c.lineWidth=Math.max(1,span*width);c.beginPath();
          c.moveTo(sx,sy);c.lineTo(elbowX,elbowY);c.lineTo(wristX,wristY);c.stroke();
        }
        c.lineCap='butt';
        this.hand(this.grab,wristX-span*.47,wristY-span*.02,span*.49);
      }
    }else{
      const handW=Math.min(w*.37,h*.60),px=v.handX*w,py=v.handY*h;
      this.hand(this.glove,-handW*.32,h-handW*.32,handW);
      if(v.carrying){
        c.save();const reachW=Math.max(handW,(w-px)*.9);
        c.translate(px,py);c.rotate(-.25);this.hand(this.glove,reachW*.86,-reachW*.08,reachW,true);c.restore();
        if(this.brain.complete && this.brain.naturalWidth)c.drawImage(this.brain,px-h*.035,py-h*.035,h*.071,h*.061);
      }else this.hand(this.glove,w+handW*.31,h-handW*.32,handW,true);
    }
    return {tray:this.project(...TRAY),head:this.project(HEAD[0],HEAD[1],HEAD[2]+v.feed)};
  }
}

