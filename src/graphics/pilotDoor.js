// Señal compartida por los dos lados del umbral. Coordenadas del lienzo.
export function drawPilotDoor(ctx, x, y, direction) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(direction, 1);
  ctx.fillStyle = '#152937';
  ctx.fillRect(-26, -12, 52, 24);
  ctx.fillStyle = '#e7b35c';
  ctx.fillRect(-24, -10, 48, 20);
  ctx.fillStyle = '#243c48';
  ctx.fillRect(-22, -8, 44, 16);
  ctx.fillStyle = '#ffdf88';
  for (const start of [-13, 1]) {
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(start + i * 2, -7 + i * 2, 4, 4);
      ctx.fillRect(start + i * 2, 4 - i * 2, 4, 4);
    }
  }
  ctx.restore();
}

// El motor conserva su fotograma mientras esta capa cubre la escena y descubre el destino.
export async function spiralCrossing(game, change) {
  if (game.crossing) return;
  const layer = document.createElement('canvas');
  const host = game.canvas.parentElement;
  const cols = 20, rows = Math.max(3, Math.round(cols * host.clientHeight / Math.max(1,host.clientWidth)));
  layer.width = cols; layer.height = rows;
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:20;pointer-events:auto;image-rendering:pixelated';
  const ctx = layer.getContext('2d'), cells = [];
  let left = 0, right = cols-1, top = 0, bottom = rows-1;
  while (left <= right && top <= bottom) {
    for (let x=left; x<=right; x++) cells.push([x,top]);
    top++;
    for (let y=top; y<=bottom; y++) cells.push([right,y]);
    right--;
    if (top<=bottom) {
      for (let x=right; x>=left; x--) cells.push([x,bottom]);
      bottom--;
    }
    if (left<=right) {
      for (let y=bottom; y>=top; y--) cells.push([left,y]);
      left++;
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function wipe(closing) {
    return new Promise(resolve => {
      const start = performance.now(), duration = reduced ? 100 : closing ? 780 : 480;
      function draw(now) {
        const t = Math.max(0,Math.min(1,(now-start)/duration));
        const cover = closing ? t : 1-t;
        ctx.clearRect(0,0,cols,rows);
        ctx.fillStyle = '#101722';
        if (reduced) {
          layer.style.opacity = String(cover);
          ctx.fillRect(0,0,cols,rows);
        } else {
          for (let i=0; i<Math.ceil(cover*cells.length); i++) ctx.fillRect(...cells[i],1,1);
        }
        if (t>=1) resolve(); else requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    });
  }
  game.crossing = true;
  game.input.enabled = false;
  game.input.keys = Object.create(null);
  game.input.virtual = Object.create(null);
  game.player.vx = game.player.vy = 0;
  game.touchControls?.update();
  game.ui.hint('');
  host.append(layer);
  try {
    await wipe(true);
    await change();
    game.modes[game.mode].update(0);
  } finally {
    try { await wipe(false); } finally {
      layer.remove();
      game.crossing = false;
      game.input.enabled = true;
      game.last = performance.now();
    }
  }
}
