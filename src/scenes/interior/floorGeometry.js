// Los dos planos comparten escala, grosor de muros y huellas de mobiliario.
export const SCALE = 3;
export const TILE = 12;

export function contains([left, top, right, bottom], x, y) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

export function barrierBounds({ axis, fixed, start, end }, halfWidth = 1.6) {
  return axis === 'h'
    ? [start, fixed - halfWidth, end, fixed + halfWidth]
    : [fixed - halfWidth, start, fixed + halfWidth, end];
}

export function obstaclesFor({ walls, fixtures }) {
  return [
    ...walls.map((w) => barrierBounds(w)),
    ...fixtures.filter((f) => f.depth > 0).map((f) => [f.x - f.w / 2, f.y - f.depth, f.x + f.w / 2, f.y])
  ];
}

export function floorGeometry() {
  const areas = [], walls = [], gates = [], fixtures = [], seats = [];
  function zone(name, bounds, surface, tape = false) {
    areas.push({ name, bounds, surface, tape });
  }
  function wall(axis, fixed, start, end, gaps = [], material = 'metal') {
    let cursor = start;
    for (const [a, b, id, access] of gaps) {
      if (cursor < a) walls.push({ axis, fixed, start: cursor, end: a, material });
      if (id) gates.push({ axis, fixed, start: a, end: b, id, access, material });
      cursor = b;
    }
    if (cursor < end) walls.push({ axis, fixed, start: cursor, end, material });
  }
  const H = (y, x0, x1, gaps, material) => wall('h', y, x0, x1, gaps, material);
  const V = (x, y0, y1, gaps, material) => wall('v', x, y0, y1, gaps, material);
  function place(kind, x, y, w, h, depth) {
    fixtures.push({ kind, x, y, w, h, depth });
  }
  return { areas, walls, gates, fixtures, seats, zone, H, V, place };
}
