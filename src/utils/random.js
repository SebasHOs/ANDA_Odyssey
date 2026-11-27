/* Generador pseudoaleatorio determinista (LCG).
   Con la misma semilla produce siempre la misma secuencia: asi el mapa y el
   arte procedural salen identicos en cada carga y en cada dispositivo. */

export function rnd(seed) {
  let s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
