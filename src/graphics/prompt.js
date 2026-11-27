/* Indicador "E" que flota sobre lo que se puede usar (dibujado en pixeles). */

export function drawInteractPrompt(ctx, x, y) {
  ctx.fillStyle = 'rgba(16,14,22,0.82)';
  ctx.fillRect(x - 8, y - 11, 16, 14);
  ctx.fillStyle = '#F7E08A';
  ctx.fillRect(x - 8, y - 11, 16, 1);
  ctx.fillRect(x - 8, y + 2, 16, 1);
  ctx.fillRect(x - 8, y - 11, 1, 14);
  ctx.fillRect(x + 7, y - 11, 1, 14);
  // letra E dibujada en pixeles
  ctx.fillStyle = '#FFF4C2';
  ctx.fillRect(x - 3, y - 8, 6, 1);
  ctx.fillRect(x - 3, y - 8, 1, 8);
  ctx.fillRect(x - 3, y - 5, 4, 1);
  ctx.fillRect(x - 3, y - 1, 6, 1);
}
