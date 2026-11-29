export function breadthFirst(graph, start, goal) {
  if (!graph.has(start)) return { order: [], path: [], inspected: 0 };
  const queue = [start];
  const parent = new Map([[start, null]]);
  const order = [];
  let inspected = 0;
  for (let head = 0; head < queue.length; head++) {
    const vertex = queue[head];
    order.push(vertex);
    if (vertex === goal) break;
    for (const next of graph.get(vertex)) {
      inspected++;
      if (parent.has(next)) continue;
      parent.set(next, vertex);
      queue.push(next);
    }
  }
  const path = [];
  if (parent.has(goal)) {
    for (let vertex = goal; vertex !== null; vertex = parent.get(vertex)) path.push(vertex);
    path.reverse();
  }
  return { order, path, inspected };
}
