export function topologicalSort(graph) {
  const indegree = new Map([...graph.keys()].map(vertex => [vertex, 0]));
  for (const neighbors of graph.values()) {
    for (const next of neighbors) indegree.set(next, indegree.get(next) + 1);
  }
  const order = [...indegree].filter(([, degree]) => !degree).map(([vertex]) => vertex);
  const waves = [];
  for (let head = 0; head < order.length;) {
    const end = order.length;
    waves.push(order.slice(head, end));
    for (; head < end; head++) {
      for (const next of graph.get(order[head])) {
        const remaining = indegree.get(next) - 1;
        indegree.set(next, remaining);
        if (!remaining) order.push(next);
      }
    }
  }
  const blocked = [...indegree].filter(([, degree]) => degree > 0).map(([vertex]) => vertex);
  return { order, waves, blocked };
}
