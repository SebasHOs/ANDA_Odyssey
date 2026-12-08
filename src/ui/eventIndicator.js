// La posición se expresa como fracción de la vista, independiente del zoom del juego.
export function edgePosition(target, camera, { vw, vh }) {
  const dx = (target.x - camera.x) / vw - 0.5;
  const dy = (target.y - camera.y) / vh - 0.5;
  const extent = Math.max(Math.abs(dx), Math.abs(dy));
  if (extent <= 0.5) return null;
  return { x: 0.5 + dx / (2 * extent), y: 0.5 + dy / (2 * extent), angle: Math.atan2(dy * vh, dx * vw) };
}

export class EventIndicator {
  constructor(host) {
    this.area = document.createElement('div');
    this.area.className = 'eventGuideArea';
    this.marker = document.createElement('div');
    this.marker.className = 'eventDirection';
    this.arrow = document.createElement('b');
    this.arrow.setAttribute('aria-hidden','true');
    this.arrow.textContent = '➜';
    this.label = document.createElement('span');
    this.marker.append(this.arrow,this.label);
    this.area.append(this.marker);
    host.append(this.area);
    this.clear();
  }
  clear() {
    this.key = null;
    this.elapsed = 0;
    this.area.hidden = true;
  }
  followControl(dialog, control, seconds) {
    if (!control) { this.clear(); return; }
    if (this.area.parentElement !== dialog) {
      this.clear();
      dialog.append(this.area);
    }
    const view = dialog.getBoundingClientRect(), rect = control.getBoundingClientRect();
    const top = Math.max(view.top,0), bottom = Math.min(view.bottom,window.innerHeight);
    const hiddenAbove = rect.bottom <= top, hiddenBelow = rect.top >= bottom;
    this.area.style.position = 'fixed';
    this.area.style.inset = (top+8)+'px '+(window.innerWidth-view.right+8)+'px '+
      (window.innerHeight-bottom+8)+'px '+(view.left+8)+'px';
    const label = control.dataset.guideAction || 'Opciones de respuesta';
    const target = { key:dialog.id+'-'+label+'-'+(control.dataset.guideChoices || ''), label,
      x:0.5, y:hiddenAbove ? -1 : hiddenBelow ? 2 : 0.5 };
    this.update(target,seconds,{x:0,y:0},{vw:1,vh:1});
  }
  update(target, seconds, camera, viewport) {
    if (!target) { this.clear(); return; }
    if (target.key !== this.key) {
      this.clear();
      this.key = target.key;
    }
    this.elapsed += seconds;
    const edge = this.elapsed >= 15 && edgePosition(target,camera,viewport);
    this.area.hidden = !edge;
    if (!edge) return;
    if (this.label.textContent !== target.label) this.label.textContent = target.label;
    const x = (edge.x * 100).toFixed(2) + '%', y = (edge.y * 100).toFixed(2) + '%';
    this.marker.style.left = x;
    this.marker.style.top = y;
    this.marker.style.transform = 'translate(-'+x+',-'+y+')';
    this.arrow.style.transform = 'rotate('+edge.angle.toFixed(3)+'rad)';
  }
}
