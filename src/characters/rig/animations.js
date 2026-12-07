/* Animaciones del rig compartido. Una pose es un objeto plano con angulos y
   desplazamientos; getPose(anim, fotograma) es una funcion pura. */

import { clamp, lerp } from '../../utils/math.js';

export const ANIMS = {
  idle:      { frames: 8,  fps: 7,  loop: true },
  walk:      { frames: 8,  fps: 10, loop: true },
  run:       { frames: 8,  fps: 15, loop: true },
  jump:      { frames: 6,  fps: 11, loop: false },
  wave:      { frames: 10, fps: 10, loop: false },
  celebrate: { frames: 12, fps: 11, loop: false },
  attack:    { frames: 8,  fps: 15, loop: false },
  special:   { frames: 16, fps: 12, loop: false },
  interact:  { frames: 6,  fps: 12, loop: false },
  seated:    { frames: 2,  fps: 1,  loop: true },
  // poses de la cinematica (rig compartido: valen para todos los personajes)
  desk:      { frames: 4,  fps: 9,  loop: true },
  alert:     { frames: 2,  fps: 3,  loop: true },
  brace:     { frames: 4,  fps: 10, loop: true },
  tumble:    { frames: 8,  fps: 10, loop: true }
};

function basePose() {
  return {
    bob: 0, lean: 0, crouch: 0,
    // brazos: a = angulo de hombro (0 = abajo, + = hacia delante/arriba), b = flexion de codo
    armL: { a: 0.16, b: 0.22, mode: 'free' },
    armR: { a: -0.16, b: 0.22, mode: 'free' },
    // piernas: sw = zancada (-1 atras, +1 delante), lift = elevacion, bend = flexion
    legL: { sw: 0, lift: 0, bend: 0.06 },
    legR: { sw: 0, lift: 0, bend: 0.06 },
    headX: 0, headY: 0, tilt: 0, blink: 0, mouth: 0,
    capePh: 0, capeAmp: 1, capeLift: 0,
    fx: null, fxT: 0
  };
}

// ciclo de caminata autoral (8 fotogramas) -> [zancada, elevacion, flexion]
const WALK = [
  [0.95, 0.00, 0.04], [0.52, 0.00, 0.26], [0.04, 0.04, 0.16], [-0.42, 0.04, 0.10],
  [-0.88, 0.14, 0.34], [-0.46, 0.62, 0.80], [0.12, 0.52, 0.52], [0.62, 0.18, 0.20]
];
const WALK_BOB = [0.6, 1.0, 0.0, -0.4, 0.6, 1.0, 0.0, -0.4];
const RUN_BOB = [1.4, 0.2, -1.6, -0.6, 1.4, 0.2, -1.6, -0.6];

export function getPose(anim, f) {
  const p = basePose();
  const def = ANIMS[anim] || ANIMS.idle;
  f = ((f % def.frames) + def.frames) % def.frames;
  const T = f / def.frames;

  switch (anim) {
    /* ----------------------------------------------------------- IDLE --- */
    case 'idle': {
      const s = Math.sin(T * Math.PI * 2);
      p.bob = -Math.abs(s) * 0.9;                 // respiracion
      p.headY = -Math.abs(s) * 0.5;
      p.tilt = s * 0.5;
      p.armL.mode = p.armR.mode = 'hips';
      p.legL.sw = 0.12; p.legR.sw = -0.22;
      p.legL.bend = 0.05; p.legR.bend = 0.12;
      p.capePh = T * Math.PI * 2;
      p.capeAmp = 1;
      p.blink = (f === 5) ? 1 : 0;
      break;
    }
    /* ----------------------------------------------------------- WALK --- */
    case 'walk': {
      const L = WALK[f], R = WALK[(f + 4) % 8];
      p.legL = { sw: L[0], lift: L[1], bend: L[2] };
      p.legR = { sw: R[0], lift: R[1], bend: R[2] };
      p.bob = WALK_BOB[f];
      p.armL = { a: -R[0] * 0.42, b: 0.26 + Math.abs(R[0]) * 0.18, mode: 'free' };
      p.armR = { a: -L[0] * 0.42, b: 0.26 + Math.abs(L[0]) * 0.18, mode: 'free' };
      p.lean = 0.4;
      p.tilt = Math.sin(T * Math.PI * 2) * 0.6;
      p.capePh = T * Math.PI * 2; p.capeAmp = 1.9;
      break;
    }
    /* ------------------------------------------------------------ RUN --- */
    case 'run': {
      const L = WALK[f], R = WALK[(f + 4) % 8];
      p.legL = { sw: L[0] * 1.55, lift: clamp(L[1] * 1.5 + 0.18, 0, 1.3), bend: L[2] * 1.3 + 0.18 };
      p.legR = { sw: R[0] * 1.55, lift: clamp(R[1] * 1.5 + 0.18, 0, 1.3), bend: R[2] * 1.3 + 0.18 };
      p.bob = RUN_BOB[f];
      p.armL = { a: -R[0] * 0.72, b: 1.35, mode: 'free' };
      p.armR = { a: -L[0] * 0.72, b: 1.35, mode: 'free' };
      p.lean = 2.4; p.crouch = 1.2;
      p.headX = 0.8; p.headY = 0.4;
      p.capePh = T * Math.PI * 2; p.capeAmp = 3.4; p.capeLift = 7;
      p.mouth = 1;
      break;
    }
    /* ----------------------------------------------------------- JUMP --- */
    case 'jump': {
      const K = [
        { c: 5.0, st: 0, aL: -0.5, aR: -0.5, sw: 0.0, bend: 0.9, lift: 0.0, bob: 2 },
        { c: -1.0, st: 1, aL: 1.5, aR: 1.5, sw: 0.1, bend: 0.1, lift: 0.0, bob: -2 },
        { c: -2.0, st: 1, aL: 2.1, aR: 2.0, sw: 0.25, bend: 0.5, lift: 0.5, bob: -3 },
        { c: -1.5, st: 0, aL: 1.9, aR: 1.5, sw: 0.5, bend: 0.75, lift: 0.7, bob: -2 },
        { c: 0.0, st: 0, aL: 1.1, aR: 0.9, sw: -0.3, bend: 0.3, lift: 0.3, bob: 0 },
        { c: 4.5, st: 0, aL: 0.2, aR: 0.2, sw: 0.1, bend: 1.0, lift: 0.0, bob: 2 }
      ][f];
      p.crouch = K.c; p.bob = K.bob;
      p.armL = { a: K.aL, b: 0.35, mode: 'free' };
      p.armR = { a: K.aR, b: 0.35, mode: 'free' };
      p.legL = { sw: K.sw, lift: K.lift, bend: K.bend };
      p.legR = { sw: -K.sw * 0.7, lift: K.lift * 0.6, bend: K.bend * 0.8 };
      p.capeAmp = 2.6; p.capeLift = f >= 1 && f <= 3 ? 10 : 2;
      p.mouth = f >= 1 && f <= 3 ? 1 : 0;
      break;
    }
    /* ----------------------------------------------------------- WAVE --- */
    case 'wave': {
      const up = clamp((f - 0) / 2, 0, 1) * (f < 8 ? 1 : clamp((9 - f) / 1.2, 0, 1));
      const w = f >= 2 && f < 8 ? Math.sin((f - 2) * 1.5) : 0;
      p.armL.mode = 'hips';
      p.armR = { a: lerp(-0.16, 2.45, up) + w * 0.18, b: lerp(0.22, 0.45, up) - w * 0.3, mode: 'free' };
      p.bob = -Math.abs(Math.sin(T * Math.PI * 2)) * 0.6;
      p.tilt = 0.7; p.headX = 0.4;
      p.mouth = f >= 2 ? 1 : 0;
      p.capePh = T * Math.PI * 2; p.capeAmp = 1.3;
      p.legL.sw = 0.06; p.legR.sw = -0.06;
      break;
    }
    /* ------------------------------------------------------ CELEBRATE --- */
    case 'celebrate': {
      const hop = [0, 2, -1, -4, -6, -5, -2, 0, -3, -5, -2, 0][f];
      p.bob = hop;
      const open = clamp((f - 1) / 2, 0, 1);
      p.armL = { a: lerp(0.16, 2.55, open), b: 0.35, mode: 'free' };
      p.armR = { a: lerp(-0.16, 2.55, open), b: 0.35, mode: 'free' };
      p.legL = { sw: 0.12, lift: hop < -2 ? 0.35 : 0, bend: 0.2 };
      p.legR = { sw: -0.12, lift: hop < -2 ? 0.35 : 0, bend: 0.2 };
      p.mouth = 1; p.tilt = Math.sin(f * 0.9) * 1.2;
      p.capeAmp = 3.0; p.capeLift = 9; p.capePh = f * 0.8;
      p.fx = f >= 3 && f <= 9 ? 'spark' : null; p.fxT = (f - 3) / 6;
      break;
    }
    /* --------------------------------------------------------- ATTACK --- */
    case 'attack': {
      const K = [
        { aR: 0.6, lean: -2, cr: 2, sw: -0.25 },
        { aR: 2.2, lean: -3, cr: 1, sw: -0.35 },
        { aR: 2.6, lean: -3, cr: 0, sw: -0.35 },
        { aR: 0.9, lean: 3, cr: 1, sw: 0.45 },
        { aR: -0.9, lean: 4, cr: 2, sw: 0.60 },
        { aR: -1.1, lean: 3, cr: 2, sw: 0.55 },
        { aR: -0.5, lean: 1, cr: 1, sw: 0.25 },
        { aR: -0.16, lean: 0, cr: 0, sw: 0.05 }
      ][f];
      p.armR = { a: K.aR, b: 0.30, mode: 'free' };
      p.armL = { a: -0.5, b: 1.1, mode: 'free' };
      p.lean = K.lean; p.crouch = K.cr;
      p.legL = { sw: K.sw, lift: 0, bend: 0.25 };
      p.legR = { sw: -K.sw * 0.6, lift: 0, bend: 0.3 };
      p.headX = K.lean * 0.3; p.mouth = f >= 2 && f <= 5 ? 1 : 0;
      p.capeAmp = 2.8; p.capeLift = 5;
      p.fx = (f >= 3 && f <= 5) ? 'slash' : null; p.fxT = (f - 3) / 2;
      break;
    }
    /* ------------------------------------------------------- INTERACT --- */
    case 'interact': {
      // extiende el brazo hacia delante y vuelve a la postura neutra
      const k = [0.35, 0.8, 1, 1, 0.6, 0.15][f];
      p.armL = { a: lerp(0.1, 1.25, k), b: lerp(0.25, 0.5, k), mode: 'free' };
      p.armR = { a: lerp(-0.1, -0.25, k), b: 0.3, mode: 'free' };
      p.lean = k * 1.6; p.headX = k * 0.6; p.bob = k * 0.5;
      p.legL = { sw: 0.10 + k * 0.12, lift: 0, bend: 0.1 };
      p.legR = { sw: -0.14, lift: 0, bend: 0.12 };
      p.capeAmp = 1.2;
      break;
    }
    case 'seated': {
      p.crouch = 22; p.lean = 1; p.bob = f * 0.4;
      p.legL = { sw: 0.78, lift: 0.3, bend: 2.6 };
      p.legR = { sw: 0.62, lift: 0.25, bend: 2.4 };
      p.armL = { a: 0.65, b: 1.0, mode: 'free' };
      p.armR = { a: 0.55, b: 1.05, mode: 'free' };
      p.capeAmp = 0.25;
      break;
    }
    /* ------------------------------------------------ CINEMATICA --- */
    case 'desk': {            // tecleando sentado (se usa de perfil, recortado a la cintura)
      const k = [0, 1, 0, -1][f];
      p.armL = { a: 0.95 + k * 0.07, b: 0.72 - k * 0.14, mode: 'free' };
      p.armR = { a: 0.90 - k * 0.07, b: 0.72 + k * 0.14, mode: 'free' };
      p.lean = 1.4; p.headX = 0.6; p.headY = 0.8 + (f === 2 ? 0.4 : 0);
      p.capeAmp = 0.3; p.blink = f === 3 ? 1 : 0;
      break;
    }
    case 'alert': {           // deja de escribir y se echa hacia atras
      p.armL = { a: 0.55, b: 1.30, mode: 'free' };
      p.armR = { a: 0.50, b: 1.25, mode: 'free' };
      p.lean = -1.2; p.headX = -0.6; p.headY = -0.6; p.mouth = f ? 1 : 0;
      p.capeAmp = 0.6;
      break;
    }
    case 'brace': {           // de pie, agarrado al escritorio contra la succion
      const k = [0, 1, 0, -1][f];
      p.lean = -3.4 + k * 0.6; p.crouch = 8;
      p.armL = { a: 0.58 + k * 0.04, b: 0.15, mode: 'free' };
      p.armR = { a: 0.50 - k * 0.04, b: 0.20, mode: 'free' };
      p.legL = { sw: 0.75, lift: 0, bend: 0.25 };
      p.legR = { sw: -0.55, lift: 0, bend: 0.5 };
      p.headX = -1.0; p.mouth = 1;
      p.capeAmp = 3.6; p.capeLift = 8; p.capePh = f * 1.6;
      break;
    }
    case 'tumble': {          // caida libre agitando brazos y piernas
      const w = T * Math.PI * 2;
      p.armL = { a: 2.2 + Math.sin(w) * 0.4, b: 0.4, mode: 'free' };
      p.armR = { a: 2.3 + Math.cos(w) * 0.4, b: 0.4, mode: 'free' };
      p.legL = { sw: 0.5 + Math.sin(w) * 0.3, lift: 0.55 + Math.cos(w) * 0.3, bend: 0.7 };
      p.legR = { sw: -0.4 - Math.sin(w) * 0.3, lift: 0.40 - Math.cos(w) * 0.25, bend: 0.6 };
      p.mouth = 1; p.bob = -1;
      p.capeAmp = 3; p.capeLift = 12; p.capePh = w;
      break;
    }
    /* -------------------------------------------------------- SPECIAL --- */
    case 'special': {
      // pose heroica: carga -> alzar la mano -> estallido del medallon solar
      const ph = f / 15;
      if (f < 4) {
        const k = f / 4;
        p.crouch = lerp(0, 4, k); p.bob = lerp(0, 1.5, k);
        p.armL = { a: lerp(0.16, -0.75, k), b: lerp(0.22, 1.5, k), mode: 'free' };
        p.armR = { a: lerp(-0.16, -0.75, k), b: lerp(0.22, 1.5, k), mode: 'free' };
        p.capeAmp = 1 + k * 1.5;
      } else if (f < 8) {
        const k = (f - 4) / 4;
        p.crouch = lerp(4, -2, k); p.bob = lerp(1.5, -2, k);
        p.armL = { a: lerp(-0.75, 2.0, k), b: lerp(1.5, 0.3, k), mode: 'free' };
        p.armR = { a: lerp(-0.75, 2.75, k), b: lerp(1.5, 0.2, k), mode: 'free' };
        p.capeAmp = 3.2; p.capeLift = lerp(2, 13, k);
        p.mouth = 1;
      } else {
        const k = (f - 8) / 8;
        p.crouch = lerp(-2, 0, k); p.bob = lerp(-2, 0, k);
        p.armL = { a: lerp(2.0, 0.16, k * k), b: 0.3, mode: 'free' };
        p.armR = { a: lerp(2.75, -0.16, k * k), b: 0.25, mode: 'free' };
        p.capeAmp = lerp(3.2, 1, k); p.capeLift = lerp(13, 0, k);
        p.mouth = k < 0.5 ? 1 : 0;
      }
      p.legL = { sw: 0.1, lift: 0, bend: 0.12 + p.crouch * 0.05 };
      p.legR = { sw: -0.1, lift: 0, bend: 0.12 + p.crouch * 0.05 };
      p.capePh = ph * Math.PI * 2;
      if (f >= 6) { p.fx = 'burst'; p.fxT = (f - 6) / 9; }
      break;
    }
  }
  return p;
}
