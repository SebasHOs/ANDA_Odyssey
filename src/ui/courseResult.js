import { prize, prizeWon } from '../services/millionRules.js';

export function courseResult(host,state,repeat,exit) {
  const el=(tag,text)=>{ const n=document.createElement(tag); n.textContent=text;host.append(n);return n; };
  host.replaceChildren();
  el('h3',state.practice ? 'Resultado de práctica' : 'Resultado de la primera partida');
  el('p',state.hits+' de '+state.total+' preguntas correctas · '+state.score+' puntos');
  if(state.last && !state.last.correct && !state.retired) {
    el('p',(state.last.expired?'Tiempo terminado. ':'')+'Respuesta correcta: '+state.last.answer);
    if(state.last.explanation) el('small',state.last.explanation);
  }
  if(state.million) el('p','Premio de la escalera · '+prize(prizeWon(state.hits,state.retired,state.total)));
  if(state.perfect && !state.practice) el('p','Insignia · Misión perfecta');
  el('small','La clasificación conserva la primera partida.');
  const retry=el('button','Repetir como práctica');
  retry.onclick=async()=>{retry.disabled=true;try{await repeat();}catch(err){el('p',err.message);retry.disabled=false;}};
  el('button','Salir a Planta').onclick=exit;
}
