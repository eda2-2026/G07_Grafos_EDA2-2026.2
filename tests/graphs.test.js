import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breadthFirst } from '../web/algorithms/bfs.js';
import { depthFirst, findBridges } from '../web/algorithms/dfs.js';
import { floodFill } from '../web/algorithms/flood.js';
import { stronglyConnected } from '../web/algorithms/scc.js';
import { topologicalSort } from '../web/algorithms/topological.js';

test('BFS minimizes edge count while DFS follows adjacency order and backtracks', () => {
  const graph = new Map([['A', ['B', 'D']], ['B', ['E', 'C']], ['C', ['D']], ['D', []], ['E', ['A']]]);
  assert.deepEqual(breadthFirst(graph, 'A', 'D').path, ['A', 'D']);
  assert.deepEqual(depthFirst(graph, 'A', 'D').path, ['A', 'B', 'C', 'D']);
  assert.deepEqual(depthFirst(graph, 'A', 'D').order, ['A', 'B', 'E', 'C', 'D']);
  assert.deepEqual(breadthFirst(graph, 'B', 'B').path, ['B']);
  assert.deepEqual(breadthFirst(graph, 'D', 'A').path, []);
});

test('bridge search distinguishes a cycle from links whose removal disconnects vertices', () => {
  const graph = new Map([[0, [1, 2]], [1, [0, 2]], [2, [0, 1, 3]], [3, [2]], [4, [5]], [5, [4]]]);
  assert.deepEqual(findBridges(graph), [[2, 3], [4, 5]]);
});

test('Flood Fill respects barriers, elevation and orthogonal steps from multiple sources', () => {
  const terrain = [[1, null, 1, 2], [1, 2, null, 1], [1, 3, 1, 1]];
  const flood = floodFill(terrain, [[0, 0], [3, 2]], 1);
  assert.equal(flood.distance.size, 6);
  assert.equal(flood.waves, 3);
  assert.equal(flood.has(2, 0), false);
  assert.equal(floodFill(terrain, [[0, 0]], 0).distance.size, 0);
});

test('Kosaraju condenses two directed cycles and an isolated vertex', () => {
  const graph = new Map([[0, [1]], [1, [0, 2]], [2, [3]], [3, [2]], [4, []]]);
  const { groupOf, groups, dag } = stronglyConnected(graph);
  assert.equal(groups.length, 3);
  assert.equal(groupOf.get(0), groupOf.get(1));
  assert.equal(groupOf.get(2), groupOf.get(3));
  assert.notEqual(groupOf.get(0), groupOf.get(2));
  assert.deepEqual(dag.get(groupOf.get(0)), [groupOf.get(2)]);
  assert.deepEqual(topologicalSort(dag).blocked, []);
});

test('Kahn groups independent work and reports blocked tasks after a cycle', () => {
  const graph = new Map([['a', ['c']], ['b', ['c']], ['c', ['d']], ['d', []]]);
  assert.deepEqual(topologicalSort(graph).waves, [['a', 'b'], ['c'], ['d']]);
  graph.get('c').push('a');
  assert.deepEqual(topologicalSort(graph).blocked, ['a', 'c', 'd']);
});
