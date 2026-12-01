import { floodFill } from '../algorithms/flood.js';
import { findBridges } from '../algorithms/dfs.js';
import { stronglyConnected } from '../algorithms/scc.js';

export const edgeKey = edge => edge.from + '–' + edge.to;

function* segment(from, to) {
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const sx = Math.sign(to.x - x);
  const sy = Math.sign(to.y - y);
  let error = dx + dy;
  while (true) {
    yield [x, y];
    if (x === to.x && y === to.y) return;
    const doubled = 2 * error;
    if (doubled >= dy) { error += dy; x += sx; }
    if (doubled <= dx) { error += dx; y += sy; }
  }
}

export function buildNetwork(stadium, level, closures) {
  const nodes = new Map(stadium.nodes.map(node => [node.id, node]));
  const water = floodFill(stadium.terrain, stadium.sources, level);
  const flooded = new Set(stadium.nodes.filter(node => water.has(node.x, node.y)).map(node => node.id));
  const accessible = [...nodes.keys()].filter(id => !flooded.has(id));
  const graph = new Map(accessible.map(id => [id, []]));
  const twoWay = new Map(accessible.map(id => [id, []]));
  const edges = stadium.edges.map(edge => {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    const wet = [...segment(from, to)].some(([x, y]) => water.has(x, y));
    const manual = closures.has(edgeKey(edge));
    if (!(wet || manual)) {
      graph.get(edge.from).push(edge.to);
      if (edge.twoWay) {
        graph.get(edge.to).push(edge.from);
        twoWay.get(edge.from).push(edge.to);
        twoWay.get(edge.to).push(edge.from);
      }
    }
    return { ...edge, closed: wet || manual, wet, manual };
  });
  return { nodes, edges, graph, flooded, water, bridges: findBridges(twoWay), ...stronglyConnected(graph) };
}
