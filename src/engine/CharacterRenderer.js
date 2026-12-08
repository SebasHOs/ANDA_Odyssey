/* Construye y cachea cada fotograma del avatar como canvas pixel-perfect. */

import { Raster, ANIMS, getPose, registry, byId } from '../characters/index.js';
import { CFG, DIRMAP } from '../config/gameConfig.js';

export class CharacterRenderer {
  constructor(maxFrames = Infinity) {
    this.raster = new Raster(CFG.SPR_W, CFG.SPR_H);
    this.cache = new Map();
    this.maxFrames = maxFrames;
    this.pixels = new ImageData(new Uint8ClampedArray(this.raster.buf.buffer), CFG.SPR_W, CFG.SPR_H);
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
    let image = this.pixels;
    if (m.flip) {
      if (!this.mirror) {
        this.mirror = cx.createImageData(CFG.SPR_W, CFG.SPR_H);
        this.mirrorPixels = new Uint32Array(this.mirror.data.buffer);
      }
      const width = CFG.SPR_W, src = this.raster.buf;
      for (let row = 0; row < src.length; row += width)
        for (let x = 0; x < width; x++) this.mirrorPixels[row+x] = src[row+width-1-x];
      image = this.mirror;
    }
    cx.putImageData(image, 0, 0);
    this.built++;
    return cv;
  }
  getFor(id, dir, anim, frame) {
    const k = this.key(id, dir, anim, frame);
    let s = this.cache.get(k);
    if (!s) {
      s = this.build(id, dir, anim, frame);
      if (this.cache.size >= this.maxFrames) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(k, s);
    } else if (this.cache.size >= this.maxFrames) {
      this.cache.delete(k);
      this.cache.set(k, s);
    }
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
  *prewarm(list, directions = DIRMAP.keys()) {
    const id = this.charId;
    const views = [...directions];
    for (const anim of list) {
      const n = ANIMS[anim].frames;
      for (const d of views) for (let f = 0; f < n; f++) { this.getFor(id, d, anim, f); yield; }
    }
  }
}
