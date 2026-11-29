export function floodFill(terrain, sources, level) {
  const rows = terrain.length;
  const cols = terrain[0]?.length ?? 0;
  const distance = new Map();
  const queue = [];
  const key = (x, y) => y * cols + x;
  function enqueue(x, y, step) {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    const height = terrain[y][x];
    const code = key(x, y);
    if (height === null || height > level || distance.has(code)) return;
    distance.set(code, step);
    queue.push([x, y]);
  }
  if (level > 0) for (const [x, y] of sources) enqueue(x, y, 0);
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const step = distance.get(key(x, y)) + 1;
    enqueue(x + 1, y, step);
    enqueue(x - 1, y, step);
    enqueue(x, y + 1, step);
    enqueue(x, y - 1, step);
  }
  return { distance, waves: distance.size ? distance.get(key(...queue.at(-1))) + 1 : 0,
    has: (x, y) => distance.has(key(x, y)) };
}
