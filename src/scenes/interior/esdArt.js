// Lector montado en la jamba. El rayo, la barra y la palomita distinguen los tres estados.
export function drawEsdReader(ctx, gate, progress) {
  const x = gate.fixed - 6, y = gate.start - 26;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#23384c';
  ctx.fillRect(4, 10, 5, 15);
  ctx.fillRect(2, 24, 9, 2);
  ctx.fillRect(0, 0, 13, 12);
  ctx.fillStyle = '#9fb8c3';
  ctx.fillRect(5, 12, 2, 12);
  ctx.fillRect(3, 14, 7, 4);
  ctx.fillStyle = '#517283';
  ctx.fillRect(4, 15, 5, 2);
  ctx.fillStyle = '#9fb8c3';
  ctx.fillRect(1, 1, 11, 10);
  ctx.fillStyle = '#193344';
  ctx.fillRect(2, 2, 9, 8);
  if (progress === 1) {
    ctx.fillStyle = '#47e599';
    ctx.fillRect(3, 3, 7, 6);
    ctx.fillStyle = '#124b3b';
    ctx.fillRect(4, 5, 1, 1);
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(7, 5, 1, 1);
    ctx.fillRect(8, 4, 1, 1);
  } else if (progress !== null) {
    ctx.fillStyle = '#68e5ef';
    ctx.fillRect(3, 4, 7, 1);
    ctx.fillRect(3, 6, Math.ceil(7 * progress), 2);
  } else {
    ctx.fillStyle = '#f8c563';
    ctx.fillRect(6, 3, 3, 2);
    ctx.fillRect(5, 5, 3, 2);
    ctx.fillRect(5, 7, 1, 1);
  }
  ctx.restore();
}

// Efecto localizado sobre el personaje, en las mismas unidades del plano que el lector.
export function drawEsdScan(ctx, x, y, progress, reducedMotion) {
  const beamY = Math.round(y - 34 + (reducedMotion ? 0.55 : progress) * 31);
  x = Math.round(x);
  ctx.fillStyle = '#337f9a';
  ctx.fillRect(x - 11, beamY - 1, 22, 3);
  ctx.fillStyle = '#b1ffff';
  ctx.fillRect(x - 11, beamY, 22, 1);
  if (reducedMotion) return;
  const phase = Math.floor(progress * 6);
  for (const side of [-1, 1]) {
    const sparkX = x + side * (12 + phase % 3);
    const sparkY = beamY - 3 + ((phase + side + 1) % 3);
    ctx.fillStyle = '#ffdc7d';
    ctx.fillRect(sparkX, sparkY, 2, 2);
    ctx.fillRect(sparkX + side * 2, sparkY - 1, 2, 1);
    ctx.fillStyle = '#fff3c0';
    ctx.fillRect(sparkX + side * 3, sparkY - 3, 1, 2);
  }
}
