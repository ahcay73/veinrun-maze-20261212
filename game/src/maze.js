// Four real maze algorithms, one per organ system (the Brain Core reuses
// the backtracker at a larger size). Each returns a wall grid where
// walls[y][x] is true for a wall cell; odd coordinates are rooms.

export const ALGORITHMS = ['backtracker', 'prim', 'kruskal', 'division'];

function blankGrid(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(true));
}

function carveRooms(walls, w, h) {
  for (let y = 1; y < h; y += 2) {
    for (let x = 1; x < w; x += 2) walls[y][x] = false;
  }
}

const DIRS = [[2, 0], [-2, 0], [0, 2], [0, -2]];

function backtracker(w, h, rng) {
  const walls = blankGrid(w, h);
  const visited = new Set(['1,1']);
  walls[1][1] = false;
  const stack = [[1, 1]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && !visited.has(nx + ',' + ny));
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny] = rng.pick(options);
    walls[(y + ny) / 2][(x + nx) / 2] = false;
    walls[ny][nx] = false;
    visited.add(nx + ',' + ny);
    stack.push([nx, ny]);
  }
  return walls;
}

function prim(w, h, rng) {
  const walls = blankGrid(w, h);
  carveRooms(walls, w, h);
  const inMaze = new Set(['1,1']);
  let frontier = [[3, 1], [1, 3]].filter(([x, y]) => x < w - 1 && y < h - 1);
  while (frontier.length) {
    const idx = rng.int(0, frontier.length - 1);
    const [x, y] = frontier.splice(idx, 1)[0];
    if (inMaze.has(x + ',' + y)) continue;
    const neighbours = DIRS
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => inMaze.has(nx + ',' + ny));
    if (neighbours.length) {
      const [nx, ny] = rng.pick(neighbours);
      walls[(y + ny) / 2][(x + nx) / 2] = false;
    }
    inMaze.add(x + ',' + y);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && !inMaze.has(nx + ',' + ny)) {
        frontier.push([nx, ny]);
      }
    }
  }
  return walls;
}

function kruskal(w, h, rng) {
  const walls = blankGrid(w, h);
  carveRooms(walls, w, h);
  const parent = new Map();
  const find = (k) => {
    let root = k;
    while (parent.get(root) !== root) root = parent.get(root);
    return root;
  };
  for (let y = 1; y < h; y += 2) {
    for (let x = 1; x < w; x += 2) parent.set(x + ',' + y, x + ',' + y);
  }
  const edges = [];
  for (let y = 1; y < h; y += 2) {
    for (let x = 1; x < w; x += 2) {
      if (x + 2 < w) edges.push([x, y, x + 2, y]);
      if (y + 2 < h) edges.push([x, y, x, y + 2]);
    }
  }
  for (const [x1, y1, x2, y2] of rng.shuffle(edges)) {
    const a = find(x1 + ',' + y1), b = find(x2 + ',' + y2);
    if (a !== b) {
      parent.set(a, b);
      walls[(y1 + y2) / 2][(x1 + x2) / 2] = false;
    }
  }
  return walls;
}

function division(w, h, rng) {
  const walls = blankGrid(w, h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) walls[y][x] = false;
  }
  const divide = (x0, y0, x1, y1) => {
    const width = x1 - x0, height = y1 - y0;
    if (width < 2 || height < 2) return;
    const horizontal = width < height || (width === height && rng.chance(0.5));
    if (horizontal) {
      const wy = y0 + 1 + rng.int(0, Math.floor((height - 2) / 2)) * 2;
      const gapX = x0 + rng.int(0, Math.floor(width / 2)) * 2;
      for (let x = x0; x <= x1; x++) if (x !== gapX) walls[wy][x] = true;
      divide(x0, y0, x1, wy - 1);
      divide(x0, wy + 1, x1, y1);
    } else {
      const wx = x0 + 1 + rng.int(0, Math.floor((width - 2) / 2)) * 2;
      const gapY = y0 + rng.int(0, Math.floor(height / 2)) * 2;
      for (let y = y0; y <= y1; y++) if (y !== gapY) walls[y][wx] = true;
      divide(x0, y0, wx - 1, y1);
      divide(wx + 1, y0, x1, y1);
    }
  };
  divide(1, 1, w - 2, h - 2);
  return walls;
}

const BUILDERS = { backtracker, prim, kruskal, division };

// Braid: knock out some dead ends so chases have escape loops.
function braid(walls, w, h, rng, amount) {
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (walls[y][x]) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .filter(([dx, dy]) => !walls[y + dy][x + dx]).length;
      if (open === 1 && rng.chance(amount)) {
        const closed = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .filter(([dx, dy]) => x + dx > 0 && y + dy > 0 && x + dx < w - 1 && y + dy < h - 1 && walls[y + dy][x + dx]);
        if (closed.length) {
          const [dx, dy] = rng.pick(closed);
          walls[y + dy][x + dx] = false;
        }
      }
    }
  }
}

export function generateMaze(algorithm, cols, rows, rng) {
  const w = cols % 2 === 0 ? cols + 1 : cols;
  const h = rows % 2 === 0 ? rows + 1 : rows;
  const walls = BUILDERS[algorithm](w, h, rng);
  braid(walls, w, h, rng, 0.35);
  walls[1][1] = false;
  walls[h - 2][w - 2] = false;
  return { walls, w, h };
}

// Breadth-first distances over open cells; used for exit placement,
// enemy chase paths and the hint pulse.
export function bfsDistances(walls, w, h, sx, sy) {
  const dist = Array.from({ length: h }, () => Array(w).fill(-1));
  const queue = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (walls[ny][nx] || dist[ny][nx] !== -1) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

export function farthestCell(dist, w, h) {
  let best = [1, 1], bestD = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (dist[y][x] > bestD) { bestD = dist[y][x]; best = [x, y]; }
    }
  }
  return best;
}
