import crop from '../assets/peers/crop.json';
import { peerFrames } from '../characters/peerFrames.js';

const sources = import.meta.glob('../assets/peers/*.png',{eager:true,import:'default'});
const sheets = new Map();

export function releasePeerSheets() {
  sheets.clear();
}

export function drawPeerSheet(ctx,peer,frame,left,top) {
  const box = crop[peer.avatar], animation = peerFrames[peer.anim];
  if (!box || !animation) return false;
  let image = sheets.get(peer.avatar);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = sources['../assets/peers/'+peer.avatar+'.png'];
    sheets.set(peer.avatar,image);
  }
  if (!image.complete || !image.naturalWidth) return false;
  const row = animation.row + Math.floor(frame/animation.step);
  ctx.drawImage(image,peer.dir*box.w,row*box.h,box.w,box.h,
    left+box.left*2,top+box.top*2,box.w*2,box.h*2);
  return true;
}
