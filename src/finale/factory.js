import {btn,el,panel} from './view.js';
import {facing,StationView} from './stationView.js';

const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const looks={first:3.35,third:4.25,slip:1.20,grab:3.25,feed:.83};

export function factory({stage,state,save,go,audio,current}) {
  const canvas=el('canvas','station-scene');
  canvas.setAttribute('aria-label','Estación manual. Bandeja a la izquierda, soporte para androides a la derecha.');
  const view=new StationView(canvas),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let count=Number.isInteger(state.stationTake)?limit(state.stationTake,0,5):state.intercept?5:Math.min(4,Math.floor((state.cores||0)/2));
  let beat=state.stationBeat || (count===5?'grab':null),misses=state.mistakes||0;
  let yaw=facing.tray,goal=yaw,beatTime=0,cycle=0,time=0,frame,last=0,nextSound=0,carry=false,drag=null;
  let handX=.72,handY=.75,nearMissDone=false,shouted=false,closed=false;
  const heldKeys=new Set();
  const title=el('b',''),hint=el('span',''),caption=el('p','station-caption');
  const readout=panel('station-hud',el('small','','CÉLULA 04  /  ENSAMBLAJE MANUAL'),title,hint);
  caption.setAttribute('role','status');
  const core=btn('',e=>{if(e.detail===0)take();},'station-hotspot station-core');
  const socket=btn('',e=>{if(e.detail===0)install();},'station-hotspot station-socket');
  core.setAttribute('aria-label','Tomar núcleo de la bandeja');socket.setAttribute('aria-label','Colocar núcleo en la abertura del cráneo');
  const turn=(direction)=>{if(!beat)goal=direction<0?facing.tray:facing.socket;};
  const left=btn('‹',()=>turn(-1),'station-turn'),right=btn('›',()=>turn(1),'station-turn');
  left.setAttribute('aria-label','Mirar a la bandeja');right.setAttribute('aria-label','Mirar al androide');
  const back=btn('Volver al puesto',()=>{if((beat==='first'||beat==='third') && beatTime>1.1)endBeat();},'station-return');
  stage.append(canvas,core,socket,readout,panel('station-turns',left,right),caption,back);
  function update(){
    stage.dataset.beat=beat||'work';
    title.textContent='Pieza '+(beat && beat!=='slip'?count:Math.min(count+1,5))+' de 5';
    hint.textContent=carry?'Gira a la derecha y coloca el núcleo en el cráneo.':'Toma un núcleo de la bandeja a la izquierda.';
    if(beat)hint.textContent='';
    left.disabled=right.disabled=Boolean(beat);
    back.hidden=beat!=='first' && beat!=='third';
    caption.hidden=!caption.textContent;
  }
  function setBeat(id){
    beat=id;beatTime=0;save({stationTake:count,stationBeat:id,mistakes:misses});
    const lines={first:'Sientes que alguien te observa.',third:'Ahora hay toda una fila. Ninguno aparta la mirada.',
      slip:'La mano te tiembla. Por poco se te cae.',grab:'¡No eres uno de los nuestros!',feed:''};
    caption.textContent=lines[id]||'';
    if(id==='grab' && !shouted){
      shouted=true;audio.alarm();audio.playLine('supervisor',()=>current()&&!closed,()=>{});
    }
    update();
  }
  function endBeat(){
    const ended=beat;beat=null;beatTime=0;caption.textContent='';cycle=0;
    save({stationBeat:null});update();goal=ended==='slip'?facing.socket:facing.tray;
  }
  function take(){
    if(beat || carry || Math.abs(yaw-facing.tray)>.37)return;
    carry=true;nearMissDone=false;handX=.55;handY=.65;audio.clang();caption.textContent='';update();
  }
  function install(){
    if(beat || !carry || Math.abs(yaw-facing.socket)>.44)return false;
    if(count===3 && !nearMissDone){nearMissDone=true;setBeat('slip');return true;}
    carry=false;count++;audio.clang();
    setBeat(count===1?'first':count===3?'third':count===5?'grab':'feed');
    return true;
  }
  function missed(){
    carry=false;misses++;cycle=0;goal=facing.tray;save({mistakes:misses});
    audio.tone(145,.20,.04,'triangle',0,85);caption.textContent='Otra unidad ocupa el soporte.';update();
  }
  function onDown(e){
    if(beat || drag || e.button!==0 || e.target.closest('.station-turns,.station-return,.od-sound'))return;
    const isCore=e.target.closest('.station-core'),isSocket=e.target.closest('.station-socket');
    if(isCore)take();
    e.preventDefault();stage.focus();stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,piece:Boolean(isCore && carry),socket:Boolean(isSocket),moved:false};
  }
  function onMove(e){
    if(drag?.id!==e.pointerId || beat)return;
    const dx=e.clientX-drag.x;drag.x=e.clientX;drag.y=e.clientY;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6)drag.moved=true;
    if(drag.piece){
      handX=limit(e.clientX/stage.clientWidth,.03,.97);handY=limit(e.clientY/stage.clientHeight,.03,.97);
      if(!drag.aiming)goal=limit(goal+dx/stage.clientWidth*1.45,facing.tray,facing.socket);
    }else goal=limit(goal-dx/stage.clientWidth*1.85,-.95,1.13);
  }
  function onUp(e){
    if(drag?.id!==e.pointerId)return;
    const d=drag;drag=null;if(beat || !carry)return;
    const r=socket.getBoundingClientRect();
    const onHead=!socket.hidden && e.clientX>=r.left-5 && e.clientX<=r.right+5 && e.clientY>=r.top-5 && e.clientY<=r.bottom+5;
    if(onHead || (d.socket && !d.moved))install();
    else if(d.piece && d.moved)missed();
  }
  function cancel(){drag=null;}
  function onKey(e){
    const key=e.key.toLowerCase();
    if(['arrowleft','arrowright','a','d'].includes(key)){e.preventDefault();heldKeys.add(key);}
    if((key==='e' || key===' ') && !e.repeat && e.target===stage){e.preventDefault();if(carry)install();else take();}
  }
  function offKey(e){heldKeys.delete(e.key.toLowerCase());}
  function clearInput(){heldKeys.clear();cancel();}
  stage.addEventListener('pointerdown',onDown);stage.addEventListener('pointermove',onMove);stage.addEventListener('pointerup',onUp);
  stage.addEventListener('pointercancel',cancel);stage.addEventListener('lostpointercapture',cancel);
  stage.addEventListener('keydown',onKey);stage.addEventListener('keyup',offKey);window.addEventListener('blur',clearInput);
  function position(button,p,enabled){
    button.hidden=!enabled || !p || p[0]<0 || p[0]>view.w || p[1]<0 || p[1]>view.h;
    if(!button.hidden){button.style.left=p[0]/view.w*100+'%';button.style.top=p[1]/view.h*100+'%';}
  }
  function tick(now){
    if(closed)return;
    frame=requestAnimationFrame(tick);
    if(document.hidden){last=0;return;}
    if(last && now-last<1000/32)return;
    const dt=last?Math.min(.09,(now-last)/1000):0;last=now;time+=dt;
    let zoom=1,tilt=0,bob=0,threat=0,feed=0,filled=false;
    if(beat){
      beatTime+=dt;
      if(beat==='first'||beat==='third'){
        const look=Math.min(1,beatTime/.85);goal=facing.aisle;
        zoom=1+(motion.matches?.07:beat==='first'?.57:.40)*look;tilt=.12*look;filled=true;
        back.disabled=beatTime<1.1;
      }else if(beat==='slip'){
        const dip=Math.sin(Math.PI*Math.min(1,beatTime/looks.slip));
        handY=.52+.20*dip;handX=.55+.05*dip;goal=facing.socket;
        if(!motion.matches){bob=.032*dip;tilt=-.04*dip;}
      }else if(beat==='grab'){
        goal=.94;threat=Math.min(1,beatTime/.85);zoom=1+(motion.matches?.03:.16)*threat;tilt=.12;
        if(!motion.matches && beatTime<.65)bob=.07*Math.sin(beatTime*17)*(1-beatTime/.65);
      }else if(beat==='feed'){filled=beatTime<.32;feed=filled?beatTime*1.1:(.83-beatTime)*1.3;}
      if(beatTime>=looks[beat]){
        if(beat==='grab'){go('TEST_AGI');return;}
        endBeat();
      }
    }else{
      cycle+=dt;
      if(!carry && cycle>21){missed();feed=.65;}
      if(heldKeys.has('a') || heldKeys.has('arrowleft'))goal=Math.max(-.95,goal-dt*1.35);
      if(heldKeys.has('d') || heldKeys.has('arrowright'))goal=Math.min(1.13,goal+dt*1.35);
      if(drag?.piece && handX>.73)goal=Math.min(facing.socket,goal+dt*1.10*(handX-.70)*3);
      if(drag?.piece && goal>=facing.socket-.04){drag.aiming=true;goal=facing.socket;}
      if(count===3 && carry && !nearMissDone && yaw>.05){nearMissDone=true;setBeat('slip');drag=null;}
    }
    yaw+=(goal-yaw)*Math.min(1,dt*(motion.matches?18:6.2));
    if(!motion.matches)bob+=Math.sin(time*(2.1+count*.24))*(.004+.002*count);
    if(time>=nextSound){
      if(count || misses){audio.breath(Math.min(1,(count+misses*.25)/5));audio.pulse(7+count*.5);}
      else audio.tone(126,.4,.013,'triangle');
      nextSound=time+2.45-count*.24;
    }
    const points=view.render({yaw,zoom,tilt,bob,threat,feed,filled,carrying:carry,handX,handY,time,
      watchers:(count>=3?9:count>=1?3:1)+misses});
    position(core,points.tray,!beat&&!carry&&Math.abs(yaw-facing.tray)<.37);
    position(socket,points.head,!beat&&carry&&Math.abs(yaw-facing.socket)<.44);
  }
  function resize(){view.resize();}
  resize();window.addEventListener('resize',resize);
  if(beat==='slip'){carry=true;nearMissDone=true;}
  if(beat)setBeat(beat);else {save({stationTake:count});update();}
  frame=requestAnimationFrame(tick);
  return ()=>{closed=true;cancelAnimationFrame(frame);audio.stopVoiceClip();window.removeEventListener('resize',resize);
    window.removeEventListener('blur',clearInput);stage.removeEventListener('pointerdown',onDown);stage.removeEventListener('pointermove',onMove);
    stage.removeEventListener('pointerup',onUp);stage.removeEventListener('pointercancel',cancel);stage.removeEventListener('lostpointercapture',cancel);
    stage.removeEventListener('keydown',onKey);stage.removeEventListener('keyup',offKey);};
}

