/* Construye y cachea cada fotograma del avatar como canvas pixel-perfect. */

import { Raster, ANIMS, getPose, registry, byId } from '../characters/index.js';
import { CFG, DIRMAP } from '../config/gameConfig.js';

export class CharacterRenderer {
  constructor() {
    this.raster = new Raster(CFG.SPR_W, CFG.SPR_H);
    this.cache = new Map();
    this.built = 0;
    this.charId = registry[0].id;
  }
  setCharacter(id) { this.charId = byId(id).id; }
  key(id, dir, anim, frame) { return id + '|' + dir + '|' + anim + '|' + frame; }
  build(id, dir, anim, frame) {
    const m = DIRMAP[dir];
    const pose = getPose(anim, frame);
    // cada personaje aporta su propia funcion draw(); el motor no la conoce
    byId(id).draw(this.raster, m.view, m.turn, pose, m.flip);
    const cv = document.createElement('canvas');
    cv.width = CFG.SPR_W; cv.height = CFG.SPR_H;
    const cx = cv.getContext('2d');
    const img = cx.createImageData(CFG.SPR_W, CFG.SPR_H);
    new Uint8Array(img.data.buffer).set(new Uint8Array(this.raster.buf.buffer));
    cx.putImageData(img, 0, 0);
    let out = cv;
    if (m.flip) {
      const f = document.createElement('canvas');
      f.width = CFG.SPR_W; f.height = CFG.SPR_H;
      const fx = f.getContext('2d');
      fx.imageSmoothingEnabled = false;
      fx.translate(CFG.SPR_W, 0); fx.scale(-1, 1);
      fx.drawImage(cv, 0, 0);
      out = f;
    }
    this.built++;
    return out;
  }
  getFor(id, dir, anim, frame) {
    const k = this.key(id, dir, anim, frame);
    let s = this.cache.get(k);
    if (!s) { s = this.build(id, dir, anim, frame); this.cache.set(k, s); }
    return s;
  }
  get(dir, anim, frame) { return this.getFor(this.charId, dir, anim, frame); }
  /* libera los fotogramas de los personajes no activos (conserva su idle frontal) */
  purge(keepId) {
    for (const k of Array.from(this.cache.keys())) {
      if (k.startsWith(keepId + '|')) continue;
      if (k.indexOf('|0|idle|') > 0) continue;
      this.cache.delete(k);
    }
  }
  /* generador incremental para la pantalla de carga */
  *prewarm(list) {
    const id = this.charId;
    for (const anim of list) {
      const n = ANIMS[anim].frames;
      for (let d = 0; d < 8; d++) for (let f = 0; f < n; f++) { this.getFor(id, d, anim, f); yield; }
    }
  }
}
