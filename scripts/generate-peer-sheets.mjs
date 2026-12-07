// Regenera los sprites móviles con Node 22.13+, desde el rig del juego.
import { Buffer } from 'node:buffer';
import { URL } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { Raster, registry, ANIMS, getPose, SPR_W, SPR_H } from '../src/characters/index.js';
import { DIRMAP } from '../src/config/gameConfig.js';
import { peerFrames, peerRows } from '../src/characters/peerFrames.js';

const dir = new URL('../src/assets/peers/',import.meta.url);
mkdirSync(dir,{recursive:true});
const crop = {};
const w = SPR_W / 2, h = SPR_H / 2;
const raster = new Raster(SPR_W,SPR_H);

function chunk(type,data) {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4), crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(data,crc32(name)));
  return Buffer.concat([size,name,data,crc]);
}
function png(width,height,rows,palette) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(height,4);
  header[8] = 8; header[9] = 3;
  const colors = Buffer.alloc(palette.size*3), alpha = Buffer.alloc(palette.size);
  for (const [rgba,index] of palette) {
    colors[index*3]=rgba&255; colors[index*3+1]=(rgba>>>8)&255; colors[index*3+2]=(rgba>>>16)&255;
    alpha[index]=rgba>>>24;
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('PLTE',colors),chunk('tRNS',alpha),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}

for (const avatar of registry) {
  const cells = [];
  let left=w, top=h, right=0, bottom=0;
  for (const [name,{step,count}] of Object.entries(peerFrames)) {
    for (let i=0; i<count; i++) {
      const frame = i===count-1 && !ANIMS[name].loop ? ANIMS[name].frames-1 : i*step;
      for (const {view,turn,flip} of DIRMAP) {
        avatar.draw(raster,view,turn,getPose(name,frame),flip);
        const cell = new Uint32Array(w*h);
        for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
          const sx = flip ? SPR_W-2-x*2 : x*2+1;
          const pixel = raster.buf[(y*2+1)*SPR_W+sx];
          if (!pixel) continue;
          cell[y*w+x]=pixel;
          left=Math.min(left,x); top=Math.min(top,y);
          right=Math.max(right,x); bottom=Math.max(bottom,y);
        }
        cells.push(cell);
      }
    }
  }
  const cw=right-left+1, ch=bottom-top+1;
  const width=cw*DIRMAP.length, height=ch*peerRows, stride=1+width;
  const palette=new Map([[0,0]]);
  const rows=Buffer.alloc(stride*height);
  for (let i=0; i<cells.length; i++) {
    const firstRow=Math.floor(i/DIRMAP.length)*ch, column=(i%DIRMAP.length)*cw;
    for (let y=0; y<ch; y++) for (let x=0; x<cw; x++) {
      const rgba=cells[i][(y+top)*w+x+left];
      if (!palette.has(rgba)) {
        if (palette.size===256) throw new Error('Se excedió la paleta PNG de '+avatar.id);
        palette.set(rgba,palette.size);
      }
      rows[(firstRow+y)*stride+1+column+x]=palette.get(rgba);
    }
  }
  crop[avatar.id]={left,top,w:cw,h:ch};
  writeFileSync(new URL(avatar.id+'.png',dir),png(width,height,rows,palette));
}
writeFileSync(new URL('crop.json',dir),JSON.stringify(crop,null,2)+'\n');
