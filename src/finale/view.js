export const art = name => '/assets/final/'+name;
export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
export function image(file,cls,alt = '') {
  const node = el('img',cls);
  node.src = art(file); node.alt = alt; node.draggable = false;
  return node;
}
export function btn(label,action,cls) {
  const node = el('button',cls,label);
  node.type = 'button'; node.onclick = action;
  return node;
}
export function panel(cls,...items) {
  const node = el('div',cls);
  node.append(...items);
  return node;
}
export function dial(minutes) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 100 100'); svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Reloj analógico de doce horas');
  const draw = (tag,attrs) => {
    const n = document.createElementNS(ns,tag);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
    svg.append(n); return n;
  };
  draw('circle',{cx:50,cy:50,r:47,fill:'#f8faf6',stroke:'#273b40','stroke-width':3});
  for (let i=0;i<12;i++) draw('line',{x1:50,y1:7,x2:50,y2:13,stroke:'#37464c','stroke-width':2,transform:'rotate('+i*30+' 50 50)'});
  for(const [deg,len,width] of [[minutes*0.5,24,5],[(minutes%60)*6,36,2.5]]) {
    draw('line',{x1:50,y1:50,x2:50,y2:50-len,stroke:'#162931','stroke-width':width,transform:'rotate('+deg+' 50 50)'});
  }
  draw('circle',{cx:50,cy:50,r:3,fill:'#a34f44'});
  return svg;
}
