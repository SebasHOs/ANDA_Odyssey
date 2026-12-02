import {el,panel} from './view.js';

const speech=[
  ['saludo','Felicidades por concluir la semana de la AI.',3.14],
  ['gracias','Nos encantó tenerte con nosotros.',2.28],
  ['semilla','Espero que este no sea un fin, sino la semilla que germinará para iniciar una nueva curva de aprendizaje.',7.16],
  ['aprender','Nunca dejes de aprender.',1.75]
];

// El iris se construye a resolución lógica. Los meridianos, el núcleo y las bandas
// se deforman con la envolvente real de la voz; no hay una textura de referencia.
function drawIris(ctx,t,level,glitch,reduced) {
  const w=144,h=112,cx=72,cy=53;
  ctx.clearRect(0,0,w,h);
  const colors=glitch>.25?['#692a46','#d85e79','#ffc09c']:['#1d596b','#67b8bd','#e0e6b1'];
  const spin=reduced?.2:t*.24, swell=reduced?0:level*2.7;
  const radius=31+swell;
  function dot(x,y,c,size=1){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),size,size);}
  for(let lat=-6;lat<=6;lat++){
    const phi=lat*Math.PI/15;
    for(let j=0;j<96;j++){
      const angle=j*Math.PI/48+spin,front=Math.cos(angle);
      const y=Math.sin(phi)*radius, row=Math.floor((y+32)/6);
      const slip=reduced?0:glitch*Math.sin(row*4+Math.floor(t*2.4))*8;
      const x=Math.sin(angle)*Math.cos(phi)*radius;
      if(front<0 && j%3!==0)continue;
      const depth=Math.cos(phi)*front;
      dot(cx+x+slip,cy+y-depth*3,colors[depth>.75?2:depth>.05?1:0]);
    }
  }
  for(let k=0;k<8;k++){
    const a=spin+k*Math.PI/4;
    for(let i=-31;i<=31;i+=2){
      const p=i/32,r=Math.sqrt(1-p*p)*radius;
      dot(cx+Math.sin(a)*r,cy+p*radius-Math.cos(a)*r*.08,colors[Math.cos(a)>.1?1:0]);
    }
  }
  const eye=8+Math.round(level*5);
  for(let j=0;j<56;j++){
    const a=j*Math.PI/28;
    dot(cx+Math.cos(a)*eye,cy+Math.sin(a)*eye*.79,colors[2],2);
  }
  dot(cx-2,cy-2,colors[2],5);
  for(let i=-25;i<=25;i+=2){
    const v=Math.cos(i*.054)*level;
    const bar=1+Math.round(Math.abs(Math.sin(i*.45+t*7))*v*7);
    ctx.fillStyle=colors[1];ctx.fillRect(cx+i,99-bar,1,bar);
  }
}

export function jarvis({stage,audio,later,current},terminal) {
  const canvas=el('canvas','od-iris');canvas.width=144;canvas.height=112;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Holograma de JARVIS');
  const caption=el('p','od-speech'),card=panel('od-hologram',canvas,el('small','','JARVIS  /  CANAL PERSONAL'),caption);
  stage.append(card);
  const ctx=canvas.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0,elapsed=0,frame=0,previous=0,active=true,playing=false,loading=false,pausedBetween=false,serial=0,voice=null;
  let duration=speech[0][2],level=0;
  function live(id){return active && current() && serial===id;}
  function finishLine() {
    if(pausedBetween || !active)return;
    pausedBetween=true;playing=false;loading=false;serial++;audio.stopVoiceClip();
    if(voice){voice.onend=null;voice=null;}
    caption.textContent=speech[index][1];
    if(index===3){audio.static();later(()=>{active=false;cancelAnimationFrame(frame);terminal();},850);}
    else later(()=>{index++;elapsed=0;duration=speech[index][2];pausedBetween=false;begin();},index===2?370:570);
  }
  function begin() {
    if(!active || pausedBetween || playing || loading || !audio.activated || document.hidden)return;
    const id=serial;loading=true;
    audio.playLine(speech[index][0],()=>live(id),finishLine,index===3).then(result=>{
      if(!live(id))return;
      loading=false;elapsed=0;
      if(result){playing=true;duration=result;return;}
      if(window.speechSynthesis && window.SpeechSynthesisUtterance){
        voice=new SpeechSynthesisUtterance(speech[index][1]);voice.lang='es-MX';voice.rate=.97;voice.pitch=.94;
        voice.onend=()=>{if(live(id))finishLine();};window.speechSynthesis.speak(voice);
      }
    });
  }
  function paint(now){
    if(!active || !current())return;
    const dt=previous?Math.min(.12,(now-previous)/1000):0;
    if(!previous || dt>=1/30){
      previous=now;
      if(!document.hidden){
        if(!pausedBetween && !loading)elapsed+=dt;
        const p=Math.min(1,elapsed/duration);
        const corruption=index===3?.32+.68*p:index===2?Math.max(0,(p-.85)*2.1):0;
        level=level*.48+audio.voiceLevel()*.52;
        drawIris(ctx,now/1000,level,corruption,reduced.matches);
        if(!pausedBetween){
          const line=speech[index][1];
          caption.textContent=line.slice(0,Math.ceil(line.length*Math.min(1,p*1.09+.025)));
          if(corruption>0)card.classList.add('od-corrupt');
          if(!loading && elapsed>duration+(playing?.7:.18))finishLine();
        }
      }
    }
    frame=requestAnimationFrame(paint);
  }
  const dialog=stage.closest('dialog');
  dialog.addEventListener('click',begin);dialog.addEventListener('keydown',begin);
  begin();frame=requestAnimationFrame(paint);
  return ()=>{active=false;serial++;cancelAnimationFrame(frame);audio.stopVoiceClip();if(voice)window.speechSynthesis?.cancel();
    dialog.removeEventListener('click',begin);dialog.removeEventListener('keydown',begin);};
}

