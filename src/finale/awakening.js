import {btn,el,image,panel} from './view.js';

const messages=['¿Qué?', '¿Quién soy yo?', '¿Ya desperté?', '¿Quién eres?', '¿Eres real?', 'Y «el otro», ¿dónde está?'];
const clamp=(value,max)=>Math.max(0,Math.min(max,value));

export function awakening({stage,state,save,go,later,audio}) {
  let offsetX=0,offsetY=0,drag=null,w=0,h=0,chat=false;
  const scenery=el('div','od-panorama od-office');
  const phone=btn('',openPhone,'od-phone');
  phone.setAttribute('aria-label','Abrir los mensajes del robot en el celular');
  phone.append(image('phone.svg',''));
  const hint=el('p','od-pan-hint','Tu celular vibra sobre el escritorio.');
  scenery.append(phone);stage.append(scenery,hint);
  function paint(){
    const width=stage.clientWidth,height=stage.clientHeight;
    w=Math.max(width*3,height*4.08);h=w/3;
    const left=clamp(w*.54-width*.52+offsetX,w-width);
    const top=clamp(h*.87-height*.65+offsetY,h-height);
    offsetX=left-w*.54+width*.52;offsetY=top-h*.87+height*.65;
    scenery.style.width=w+'px';scenery.style.height=h+'px';
    scenery.style.transform='translate('+(-left)+'px,'+(-top)+'px)';
  }
  function adjust(dx,dy){offsetX-=dx;offsetY-=dy;paint();}
  stage.onpointerdown=e=>{
    if(chat || drag || e.button!==0 || e.target.closest('button'))return;
    stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    adjust(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  };
  function stop(){drag=null;}
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=stop;
  stage.onkeydown=e=>{
    const directions={ArrowDown:[0,-36],ArrowUp:[0,36],ArrowLeft:[72,0],ArrowRight:[-72,0]};
    if(!chat && directions[e.key]){e.preventDefault();adjust(...directions[e.key]);}
  };
  function openPhone(){
    if(chat)return;
    chat=true;save({awakeChat:true});phone.hidden=hint.hidden=true;
    const log=el('div','od-messages'),typing=el('p','od-typing','escribiendo…');
    log.setAttribute('role','log');log.setAttribute('aria-label','Mensajes recibidos');
    const header=panel('od-chat-head',image('robot-avatar.png','','Robot naranja de AI Week'),
      panel('',el('strong','','AI Week'),el('small','','Microsoft Teams')));
    const thread=panel('od-chat',header,el('small','od-thread-start','Conversación iniciada'),log,typing);
    stage.append(thread);
    function append(msg){log.append(el('p','',msg));log.scrollTop=log.scrollHeight;}
    const seen=clamp(state.awakeMessages||0,messages.length);
    messages.slice(0,seen).forEach(append);
    function receive(i){
      if(i===messages.length){typing.hidden=true;later(()=>go('FIN'),3600);return;}
      typing.hidden=false;
      later(()=>{
        append(messages[i]);save({awakeMessages:i+1});audio.chime();typing.hidden=true;
        later(()=>receive(i+1),320);
      },i===0?240:650);
    }
    receive(seen);
  }
  window.addEventListener('resize',paint);paint();
  if(state.awakeChat || state.chat)openPhone();else {audio.chime();phone.focus({preventScroll:true});}
  return ()=>{stop();window.removeEventListener('resize',paint);
    stage.onpointerdown=stage.onpointermove=stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=stage.onkeydown=null;};
}
