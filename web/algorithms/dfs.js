export function depthFirst(graph, start, goal) {
  if (!graph.has(start)) return { order: [], path: [], inspected: 0 };
  const order = [start];
  const seen = new Set(order);
  const stack = [{ vertex: start, next: 0 }];
  let inspected = 0;
  while (stack.length) {
    const frame = stack.at(-1);
    if (frame.vertex === goal) return { order, path: stack.map(entry => entry.vertex), inspected };
    const neighbors = graph.get(frame.vertex);
    if (frame.next === neighbors.length) {
      stack.pop();
      continue;
    }
    const neighbor = neighbors[frame.next++];
    inspected++;
    if (seen.has(neighbor)) continue;
    seen.add(neighbor);
    order.push(neighbor);
    stack.push({ vertex: neighbor, next: 0 });
  }
  return { order, path: [], inspected };
}

export function findBridges(graph) {
  const discovery = new Map();
  const low = new Map();
  const bridges = [];
  function visit(vertex, parent) {
    discovery.set(vertex, discovery.size);
    low.set(vertex, discovery.get(vertex));
    for (const next of graph.get(vertex)) {
      if (next === parent) continue;
      if (discovery.has(next)) {
        low.set(vertex, Math.min(low.get(vertex), discovery.get(next)));
        continue;
      }
      visit(next, vertex);
      low.set(vertex, Math.min(low.get(vertex), low.get(next)));
      if (low.get(next) > discovery.get(vertex)) bridges.push([vertex, next]);
    }
  }
  for (const vertex of graph.keys()) if (!discovery.has(vertex)) visit(vertex, null);
  return bridges;
}
