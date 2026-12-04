// Decorado a resolución fija. El mismo producto pasa del lector a la primera fila.
export const goods = [
  {name:'Refresco', shape:'bottle', color:'#de4752', light:'#ff9c86'},
  {name:'Papas', shape:'bag', color:'#f7aa38', light:'#ffe080'},
  {name:'Café', shape:'cup', color:'#b96542', light:'#ffca89'},
  {name:'Leche', shape:'carton', color:'#5fbbe6', light:'#dcf8ff'},
  {name:'Agua', shape:'bottle', color:'#399ec4', light:'#a6f3ff'},
  {name:'Lata de té', shape:'can', color:'#52b597', light:'#c1f399'},
  {name:'Chocolate', shape:'bar', color:'#ac68b8', light:'#f1b9d9'}
];
const randGood=()=>Math.floor(Math.random()*goods.length);
const gold='#ffcd76', ice='#d7fafb', ink='#161327';
const glyphs={
  A:'010101111101101', C:'111100100100111', D:'110101101101110', E:'111100110100111',
  I:'111010010010111', L:'100100100100111', M:'1000111011101011010110001', N:'1000111001101011001110001',
  O:'111101101101111', R:'110101110101101', X:'101101010101101'
};
function sign(c,text,x,y,size,col) {
  const width=ch=>ch===' '?2:glyphs[ch].length/5;
  let left=Math.round(x-(Array.from(text).reduce((n,ch)=>n+width(ch)+1,0)-1)*size/2);
  c.fillStyle=col;
  for(const ch of text){
    const w=width(ch),bits=glyphs[ch]||'';
    for(let i=0;i<bits.length;i++) if(bits[i]==='1') c.fillRect(left+(i%w)*size,y+Math.floor(i/w)*size,size,size);
    left+=(w+1)*size;
  }
}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function poly(c,color,points){
  c.beginPath();points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
}
function product(c,id,x,y,scale=1,face=true) {
  const {shape,color,light}=goods[id];
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  const r=(x,y,w,h,col)=>box(c,x,y,w,h,col);
  if(shape==='bottle'){
    r(-2,-15,4,3,ice);r(-1,-12,3,2,light);r(-3,-10,6,2,color);
    r(-4,-8,8,9,color);r(-3,-8,1,8,light);r(-4,-6,8,4,'#fff0c7');r(-3,1,6,1,ink);
  }else if(shape==='bag'){
    r(-5,-12,10,13,color);r(-6,-13,12,2,light);r(-6,0,12,2,light);
    r(-5,-10,2,8,light);r(-2,-8,6,4,'#b54d3c');r(0,-9,3,2,'#fff3a5');
  }else if(shape==='cup'){
    r(-5,-10,10,7,color);r(-4,-3,8,5,color);r(-6,-12,12,3,ice);r(-4,-14,8,2,'#a6bdc6');r(-5,-7,10,4,light);
  }else if(shape==='carton'){
    r(-5,-10,10,12,color);r(-3,-13,8,3,ice);r(-3,-15,7,2,light);r(-5,-8,7,6,light);r(3,-10,2,12,'#39728d');
  }else{
    r(-4,-10,9,12,color);r(-4,-12,9,2,light);r(-4,0,9,2,light);r(-3,-9,1,8,light);r(0,-7,4,4,light);
    if(shape==='bar')r(-4,-14,9,3,'#65404e');
  }
  if(face){r(-2,-6,1,2,ink);r(2,-6,1,2,ink);r(0,-3,2,1,ink);r(-4,2,3,1,ink);r(2,2,3,1,ink);}
  c.restore();
}
function host(c,x,y,t) {
  c.save();c.translate(x,y);c.scale(1.65,1.65);
  const r=(x,y,w,h,col)=>box(c,x,y,w,h,col);
  r(-8,-29,15,14,'#543044');r(-6,-27,13,12,'#d0936c');r(-5,-25,12,9,'#f4bb8a');
  r(-8,-30,15,4,'#40243b');r(-9,-26,5,4,'#40243b');r(-7,-24,1,3,gold);
  r(-9,-29,16,2,'#bf4449');r(-11,-28,8,2,'#d94d48');r(-6,-28,3,1,gold);
  r(-3,-24,2,2,ink);r(4,-24,2,2,ink);r(0,-20,4,1,'#97575c');
  r(-3,-16,6,4,'#dc936b');r(-9,-13,18,14,'#bc3347');r(-11,-12,5,6,'#f45957');
  r(-8,-7,16,2,'#ffbf4a');r(-5,-13,5,3,'#ffe3aa');r(1,-13,5,3,'#f3ac48');r(2,-9,4,3,ice);
  const hand=Math.round(Math.sin(t*3));r(-12,-6,4,5,'#f0aa7c');r(-16,-8+hand,7,4,'#ffc896');
  r(-16,-12+hand,2,6,'#8d9dab');r(-18,-15+hand,5,4,ink);r(-17,-15+hand,3,1,ice);c.restore();
}
function podium(c,x,accent) {
  poly(c,'#080f26',[[x-22,115],[x+22,115],[x+16,140],[x-16,140]]);
  box(c,x-22,114,44,3,accent);box(c,x-19,119,38,2,'#456381');
  box(c,x-13,124,26,8,'#243654');box(c,x-7,126,14,2,accent);
}
export class MillionStage {
  constructor(canvas,game) {
    this.c=canvas.getContext('2d');canvas.width=384;canvas.height=144;
    this.c.imageSmoothingEnabled=false;
    this.avatar=game.chars.get(1,'idle',0);
    this.product=randGood();this.crowd=Array.from({length:24},randGood);this.crowd[15]=this.product;
    this.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.set('checkout');
    const draw=now=>{
      if(now-(this.lastFrame??-100)>=50){
        this.lastFrame=now;this.draw(this.still?0:(now-this.since)/1000);
      }
      this.frame=requestAnimationFrame(draw);
    };
    this.frame=requestAnimationFrame(draw);
  }
  stop(){cancelAnimationFrame(this.frame);}
  set(scene){if(this.scene!==scene){this.scene=scene;this.since=performance.now();}}
  player(x,y,height){
    const a=this.avatar,w=Math.round(height*a.width/a.height);
    this.c.drawImage(a,Math.round(x-w/2),Math.round(y-height),w,height);
  }
  shop(t) {
    const c=this.c;
    box(c,0,0,384,144,'#23364b');box(c,0,0,384,17,'#c34945');box(c,0,16,384,3,'#f3c066');
    sign(c,'OXXO',49,4,2,'#fff0c9');
    for(let row=0;row<2;row++){
      box(c,9,32+30*row,111,21,'#152b3b');
      for(let i=0;i<8;i++)product(c,(i+row*3)%goods.length,17+i*14,49+row*30,1,false);
      box(c,8,51+row*30,114,3,'#a7bbc7');box(c,8,54+row*30,114,2,'#657b8a');
    }
    box(c,0,101,384,43,'#486366');
    for(let i=0;i<9;i++)box(c,i*48,102,1,42,'#344d53');
    box(c,0,126,384,1,'#344d53');
    box(c,299,26,75,73,'#152738');box(c,303,30,32,64,'#527b88');box(c,340,30,30,64,'#527b88');
    box(c,307,33,2,43,'#96bbc1');box(c,345,34,2,40,'#96bbc1');
    box(c,141,113,139,24,'#293f4c');box(c,137,111,148,4,'#bad4ce');box(c,145,137,131,3,'#152536');
    box(c,210,72,12,39,'#567281');box(c,191,106,49,5,'#394e60');
    box(c,178,27,78,54,'#111e30');box(c,180,25,74,3,'#a9c6c7');box(c,183,31,68,44,'#163b45');
    sign(c,'OXXO',217,38,2,'#ffc97e');box(c,194,55,45,1,'#629698');
    for(let i=0;i<15;i++)box(c,198+i*2,60,1+i%2,7,'#b6ece1');
    box(c,159,103,33,6,'#102333');box(c,163,103,25,2,'#ff7077');
    const scanned=this.scene!=='checkout';
    product(c,this.product,scanned?265:172,109,2,false);
    if(this.scene!=='vortex')this.player(114,137,65);
    if(this.scene==='receipt'){box(c,229,78,18,Math.min(24,5+Math.floor(t*35)),'#fff0c9');}
  }
  studio(t) {
    const c=this.c, suspense=this.scene==='suspense', win=this.scene==='win', lose=this.scene==='loss';
    const accent=win?'#7af4bc':lose?'#ff9189':gold;
    c.save();
    if(suspense && !this.still){
      const zoom=1+Math.min(t/.85,1)*.24;
      c.translate(240,88);c.scale(zoom,zoom);c.translate(-240,-88);
    }
    box(c,0,0,384,144,'#121129');
    for(let i=0;i<13;i++){
      box(c,i*32,0,2,104,'#232140');box(c,i*32,8,25,2,'#454060');
      box(c,i*32+6,10,8,4,i%2?'#6a77b3':'#cba067');
    }
    for(let x=0;x<384;x+=16){
      poly(c,'#58506c',[[x,4],[x+2,4],[x+13,10],[x+11,10]]);
      box(c,x,3,16,1,'#554e64');
    }
    for(const x of [18,94,285,361]){
      const drift=suspense?0:Math.round(Math.sin(t*.8+x)*7);
      poly(c,suspense?'#282440':'#283351',[[x,13],[x+5,13],[x+19+drift,104],[x-18+drift,104]]);
      box(c,x,12,5,2,'#a5e2ec');
    }
    for(let row=0;row<2;row++){
      for(let side=0;side<2;side++){
        const start=side?265:3,base=64+row*25;
        box(c,start,base+2,116,6,'#3c3c5e');box(c,start,base+2,116,1,'#71839d');
        for(let i=0;i<6;i++){
          const n=row*12+side*6+i;
          const bounce=suspense||lose?0:Math.round(Math.sin(t*(win?8:2)+n*1.7)*(win?3:1));
          product(c,this.crowd[n],start+i*18+10,base-1+bounce);
        }
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=192+side*(56+i*5);
        poly(c,i%2?'#736182':'#4a405f',[[x,17],[x+side*3,17],[x+side*14,37],[x+side*4,58],[x,58],[x+side*10,37]]);
      }
    }
    poly(c,'#847095',[[128,22],[256,22],[266,36],[258,60],[126,60],[118,36]]);
    poly(c,'#171c37',[[130,24],[254,24],[262,37],[255,57],[129,57],[122,37]]);
    sign(c,'EL MILLON',192,29,2,accent);box(c,209,26,3,2,accent);
    sign(c,'DE LA IA',192,45,1,ice);
    box(c,0,105,384,39,'#20223e');
    for(let i=-4;i<=4;i++)poly(c,'#38435c',[[192+i*24,105],[193+i*24,105],[195+i*52,144],[193+i*52,144]]);
    box(c,0,128,384,1,'#48506b');
    poly(c,'#101629',[[118,107],[258,107],[278,131],[264,140],[120,140],[105,131]]);
    box(c,121,138,142,2,'#53557b');
    this.player(143,122,75);host(c,241,116,suspense?0:t);
    podium(c,143,'#85dce2');podium(c,241,accent);
    const total=this.total||7;
    for(let i=0;i<total;i++)box(c,192-total*3+i*6,135,4,2,i<(this.step||0)?accent:'#5d5a71');
    c.restore();
  }
  draw(t){
    const c=this.c,s=this.scene;
    if(['checkout','scanned','vortex','receipt'].includes(s))this.shop(t);else this.studio(t);
    if(s==='vortex'){
      const p=this.still ? 0.7 : Math.min(1,t/1.65);
      for(let i=0;i<145;i++){
        const a=i*.13+t*6,k=i%3,r=(i/5)*(1+4*p);
        box(c,217+Math.cos(a+k*2.09)*r,53+Math.sin(a+k*2.09)*r*.62,2+Math.floor(p*5),2+Math.floor(p*4),[gold,'#a085ff','#4bdcd4'][k]);
      }
      this.player(114+103*p,137-82*p,Math.max(4,Math.round(65*(1-p))));
    }
    if(s==='barcode'){
      const p=this.still?1:Math.min(1,t/.85);
      box(c,0,Math.round(72*(1-p)),384,Math.ceil(144*p),'#f5e7c8');
      for(let i=0;i<84;i++)box(c,25+i*4,72-38*p,1+(i*13%3),Math.ceil(76*p),ink);
    }
  }
}
