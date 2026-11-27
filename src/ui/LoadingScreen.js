/* Pantalla de carga inicial (barra de progreso + rotulo). */

export class LoadingScreen {
  constructor() {
    this.root = document.getElementById('loader');
    this.bar = document.getElementById('loadBar');
    this.text = document.getElementById('loadLabel');
  }
  label(text) { this.text.textContent = text; }
  /** @param {number} ratio avance entre 0 y 1 */
  progress(ratio) { this.bar.style.width = (ratio * 100).toFixed(1) + '%'; }
  complete() { this.bar.style.width = '100%'; }
  hide() { this.root.classList.add('gone'); }
}
