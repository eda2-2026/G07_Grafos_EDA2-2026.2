export function stronglyConnected(graph) {
  const reverse = new Map([...graph.keys()].map(vertex => [vertex, []]));
  for (const [vertex, neighbors] of graph) {
    for (const next of neighbors) reverse.get(next).push(vertex);
  }

  const seen = new Set();
  const finish = [];
  for (const start of graph.keys()) {
    if (seen.has(start)) continue;
    seen.add(start);
    const stack = [{ vertex: start, next: 0 }];
    while (stack.length) {
      const frame = stack.at(-1);
      const neighbors = graph.get(frame.vertex);
      if (frame.next === neighbors.length) {
        finish.push(stack.pop().vertex);
        continue;
      }
      const next = neighbors[frame.next++];
      if (seen.has(next)) continue;
      seen.add(next);
      stack.push({ vertex: next, next: 0 });
    }
  }

  const groups = [];
  const groupOf = new Map();
  for (const start of finish.reverse()) {
    if (groupOf.has(start)) continue;
    const group = [];
    const stack = [start];
    groupOf.set(start, groups.length);
    while (stack.length) {
      const vertex = stack.pop();
      group.push(vertex);
      for (const next of reverse.get(vertex)) {
        if (groupOf.has(next)) continue;
        groupOf.set(next, groups.length);
        stack.push(next);
      }
    }
    groups.push(group);
  }
  const edges = groups.map(() => new Set());
  for (const [vertex, neighbors] of graph) {
    const from = groupOf.get(vertex);
    for (const next of neighbors) {
      const to = groupOf.get(next);
      if (from !== to) edges[from].add(to);
    }
  }
  const dag = new Map(edges.map((targets, index) => [index, [...targets]]));
  return { groups, groupOf, dag };
}
