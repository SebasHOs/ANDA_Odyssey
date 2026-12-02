import {btn,el,panel} from './view.js';
import {mailPlatform} from '../ui/device.js';

export function mailbox({stage,later,go},opened=false) {
  const os=mailPlatform(), phone=os==='ios'||os==='android';
  const time=new Date(),hour=time.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false});
  const date=time.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
  const env=el('div','mail-system '+os);stage.append(env);
  const icon=el('span','mail-icon','✉');
  const read=btn('',()=>go('HACKEO'),phone?'mail-banner':'mail-reading');
  read.append(panel('mail-sender',icon,el('b','','AI Week'),el('small','','ahora')),el('strong','','Nuevo Mensaje'),el('span','mail-open','Abrir transmisión  ›'));
  if(phone){
    env.append(panel('system-status',el('b','',hour),el('span','','▮▮▮  ◒  ▰')),
      panel('lock-clock',el('span','',date),el('strong','',hour)),read,el('i','home-indicator'));
  }else{
    const mac=os==='mac';
    if(mac)env.append(el('div','mac-menu','●　 Mail　　 Archivo　　 Edición　　 Ver'));
    const title=panel('mail-titlebar',el('span','',mac?'● ● ●':'▣　Outlook'),el('b','',mac?'Mail':'Correo'),el('span','',mac?'': '─　□　×'));
    const folders=panel('mail-folders',el('small','','Favoritos'),el('b','','▣　Entrada'),el('span','','☆　Destacados'),el('span','','➤　Enviados'));
    const list=panel('mail-list',el('h2','','Bandeja de entrada'),el('b','','AI Week'),el('strong','','Nuevo Mensaje'),el('small','','Ahora'));
    env.append(panel('mail-window',title,panel('mail-panes',folders,list,read)),
      panel(mac?'mac-dock':'win-taskbar',el('span','',mac?'◉':'⊞'),el('span','','▣'),el('span','mail-app','✉'),el('small','',hour)));
  }
  read.focus();
  if(opened){read.classList.add('mail-opened');later(()=>go('HACKEO'),1050);}
}

