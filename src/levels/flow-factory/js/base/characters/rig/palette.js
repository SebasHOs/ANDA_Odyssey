/* Paleta base del rig. Es la de IRIS (el personaje de referencia), pero
   gold, white y OUTLINE los comparten todos: efectos, contorno y brillos. */

import { rgb, ramp, dim } from './color.js';

export const BASE_PALETTE = {
  skin:    ramp('#C78A5E', '#F2C79E', '#FCE3C4'),
  skinSh:  ramp('#A86E4A', '#D9A77E', '#F0C49C'),
  hair:    ramp('#7E3A12', '#B3591E', '#DB8A37'),
  hairDk:  ramp('#5C2A0C', '#8C4315', '#B3591E'),
  hairHi:  rgb('#EFA85E'),
  dress:   ramp('#67792A', '#93A63F', '#B9CB62'),
  dressDk: ramp('#4E5C1E', '#74862F', '#93A63F'),
  legs:    ramp('#4E6124', '#72883A', '#93A953'),
  boot:    ramp('#5F722A', '#99AF42', '#C0D468'),
  cape:    ramp('#143A26', '#2C6B45', '#448F5D'),
  capeIn:  ramp('#0E2A1B', '#1C4A31', '#2C6B45'),
  glove:   ramp('#2B2119', '#4B3A2F', '#6E5848'),
  belt:    ramp('#5B3A1B', '#8A5A2E', '#B07D44'),
  gold:    ramp('#9C700F', '#E3B02C', '#FAE391'),
  frame:   ramp('#0D0A10', '#1B1620', '#39313F'),
  lens:    ramp('#9C8E8A', '#CDB6A8', '#E6D3C2'),
  white:   ramp('#C9C9BE', '#F4F4EC', '#FFFFFF'),
  iris:    ramp('#1F5A2C', '#3E9150', '#6CC07A'),
  mouth:   ramp('#8A3A38', '#B9565A', '#D97E7C'),
  OUTLINE: rgb('#231822'),
  NONE: 0
};

BASE_PALETTE.skinFar = dim(BASE_PALETTE.skin, 0.74); BASE_PALETTE.gloveFar = dim(BASE_PALETTE.glove, 0.76);
BASE_PALETTE.legsFar = dim(BASE_PALETTE.legs, 0.76); BASE_PALETTE.bootFar = dim(BASE_PALETTE.boot, 0.74); BASE_PALETTE.beltFar = dim(BASE_PALETTE.belt, 0.76);
