/* Puerta de entrada a FLOW FACTORY desde la Pilot Room del mezzanine. El nivel es autónomo
   (src/levels/flow-factory, con su propio README) y aquí sólo se decide cuándo abre según la
   agenda, se monta a pantalla completa y se detiene el juego mientras dura, igual que hace el
   final con FinalGate. El nivel no guarda nada: su resultado se conserva en este navegador. */

import { settings } from '../services/settings.js';
import { level as audioLevel } from '../services/audioBus.js';

export const LEVEL_ID = 'flow-factory';

/** Estado según la agenda: 'unknown' sin calendario, 'locked' antes de abrir, 'open' o 'closed'. */
export function levelStatus(level, now) {
  if (!level) return 'unknown';
  if (now < level.opens) return 'locked';
  if (level.closes !== null && now >= level.closes) return 'closed';
  return 'open';
}

const LABELS = {
  unknown: 'Flow Factory · consultar agenda',
  locked: 'Flow Factory · abre el jueves',
  open: 'Entrar a Flow Factory',
  closed: 'Flow Factory · cerrado'
};

export class FlowFactoryGate {
  constructor(ui) {
    this.ui = ui;
    this.active = false;
    this.level = null;
    this.host = null;
  }
  schedule() { return this.ui.board.calendar?.levels?.find((l) => l.id === LEVEL_ID) ?? null; }
  status() {
    const level = this.schedule();
    return levelStatus(level, level ? this.ui.board.now() : 0);
  }
  /** Texto del aviso junto a la pantalla de la Pilot Room. */
  label() { return LABELS[this.status()]; }
  prepare() {
    this.module ??= import('./flowFactoryLevel.js').catch((err) => { this.module = null; throw err; });
    return this.module;
  }
  async open(game) {
    if (this.active) return;
    const status = this.status();
    if (status !== 'open') { this.ui.toast(LABELS[status]); return; }
    this.active = true;
    game.levelOpen = true;
    game.input.enabled = false;
    game.input.keys = Object.create(null);
    game.input.virtual = Object.create(null);
    this.ui.hint('');
    const host = document.createElement('div');
    host.className = 'ff-host';
    host.style.cssText = 'position:fixed;inset:0;z-index:900;background:#02050A';
    document.body.appendChild(host);
    this.host = host;
    try {
      const { createFlowFactory } = await this.prepare();
      const audio = settings.get();
      this.level = createFlowFactory(host, {
        player: { name: game.playerName, characterId: game.chars.charId },
        touch: game.touch,
        onComplete: (result) => this.close(game, result, true),
        onExit: (result) => this.close(game, result, false)
      });
      // El nivel trae su propio audio: se alinea con los ajustes del juego y los sigue.
      this.level.setVolume(audioLevel('master', audio));
      this.level.setMuted(audio.muted);
      this.stopAudioSync = settings.subscribe((config) => {
        this.level?.setVolume(audioLevel('master', config));
        this.level?.setMuted(config.muted);
      });
    } catch {
      this.ui.toast('No se pudo cargar Flow Factory. Vuelve a intentarlo.');
      this.close(game, null, false);
    }
  }
  close(game, result, completed) {
    if (!this.active) return;
    this.active = false;
    if (result) this.save(result, completed);
    this.stopAudioSync?.();
    this.stopAudioSync = null;
    this.level?.destroy();
    this.level = null;
    this.host?.remove();
    this.host = null;
    game.levelOpen = false;
    game.input.keys = Object.create(null);
    game.input.enabled = true;
    game.resumeFromFinal();
    if (result && completed)
      this.ui.toast('Flow Factory: <b>' + result.score + '/' + result.maxScore + '</b> · rango ' + result.rank + ' — ' + result.rankTitle);
    else if (result) this.ui.toast('Saliste de Flow Factory con ' + result.score + ' puntos. Puedes volver a entrar.');
  }
  key() { return 'anda.flowFactory.' + (this.ui.board.calendar?.edition ?? 'local'); }
  save(result, completed) {
    const record = { completed, score: result.score, maxScore: result.maxScore, rank: result.rank, rankTitle: result.rankTitle, at: Date.now() };
    try { localStorage.setItem(this.key(), JSON.stringify(record)); } catch { /* Modo privado. */ }
  }
  /** Último resultado guardado en este navegador para la edición actual, o null. */
  saved() {
    try { return JSON.parse(localStorage.getItem(this.key()) || 'null'); } catch { return null; }
  }
}
