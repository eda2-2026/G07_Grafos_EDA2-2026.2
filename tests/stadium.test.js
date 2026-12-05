import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { breadthFirst } from '../web/algorithms/bfs.js';
import { depthFirst } from '../web/algorithms/dfs.js';
import { topologicalSort } from '../web/algorithms/topological.js';
import { buildNetwork, edgeKey } from '../web/model/network.js';
import { Rescue } from '../web/model/rescue.js';

const fixture = name => JSON.parse(readFileSync(new URL('../web/data/' + name + '.json', import.meta.url), 'utf8'));
const stadium = fixture('stadium');
const operations = fixture('operations');

function distances(graph, vertices) {
  const matrix = vertices.map(from => vertices.map(to => from === to ? 0 : graph.get(from).includes(to) ? 1 : Infinity));
  for (const mid of vertices.keys()) {
    for (const from of vertices.keys()) {
      for (const to of vertices.keys()) matrix[from][to] = Math.min(matrix[from][to], matrix[from][mid] + matrix[mid][to]);
    }
  }
  return matrix;
}

test('stadium fixture references unique, valid places and task prerequisites', () => {
  const ids = new Set(stadium.nodes.map(node => node.id));
  assert.equal(ids.size, stadium.nodes.length);
  const height = stadium.terrain.length;
  const width = stadium.terrain[0].length;
  assert.ok(stadium.terrain.every(row => row.length === width));
  for (const node of stadium.nodes) {
    assert.ok(node.x >= 0 && node.x < width && node.y >= 0 && node.y < height);
    assert.notEqual(stadium.terrain[node.y][node.x], null);
  }
  assert.equal(new Set(stadium.edges.map(edgeKey)).size, stadium.edges.length);
  assert.ok(stadium.edges.every(({ from, to }) => ids.has(from) && ids.has(to) && from !== to));
  assert.ok(operations.incidents.every(call => ids.has(call.node)));
  assert.ok(operations.shelters.every(shelter => ids.has(shelter.node) && shelter.capacity > 0));
  assert.ok(operations.teams.every(team => ids.has(team.base) && team.capacity > 0));
  const { plan } = new Rescue(stadium, operations);
  assert.deepEqual(plan.sorted.blocked, []);
  for (const task of operations.tasks) for (const need of task.needs) {
    assert.ok(plan.sorted.order.indexOf(need) < plan.sorted.order.indexOf(task.id));
  }
});

test('all water levels agree with independent shortest distances and mutual reachability', () => {
  let prior = new Set();
  for (let level = 0; level <= 8; level++) {
    const network = buildNetwork(stadium, level, new Set());
    const wet = new Set(network.water.distance.keys());
    assert.ok([...prior].every(cell => wet.has(cell)));
    prior = wet;
    const { graph, groupOf, dag } = network;
    const vertices = [...graph.keys()];
    const matrix = distances(graph, vertices);
    assert.deepEqual(topologicalSort(dag).blocked, []);
    for (const [i, start] of vertices.entries()) for (const [j, goal] of vertices.entries()) {
      const bfs = breadthFirst(graph, start, goal).path;
      const dfs = depthFirst(graph, start, goal).path;
      const reachable = Number.isFinite(matrix[i][j]);
      assert.equal(bfs.length, reachable ? matrix[i][j] + 1 : 0);
      assert.equal(dfs.length > 0, reachable);
      assert.ok(dfs.slice(1).every((vertex, index) => graph.get(dfs[index]).includes(vertex)));
      assert.equal(groupOf.get(start) === groupOf.get(goal), reachable && Number.isFinite(matrix[j][i]));
    }
  }
});

test('clearing water cannot reopen a manually closed edge', () => {
  const rescue = new Rescue(stadium, operations);
  const passage = stadium.edges[0];
  const key = edgeKey(passage);
  assert.ok(rescue.applyConditions(8, new Set([key])));
  rescue.setLevel(0);
  assert.equal(rescue.network.water.distance.size, 0);
  assert.ok(rescue.network.edges.find(edge => edgeKey(edge) === key).closed);
  assert.ok(!rescue.network.graph.get(passage.from).includes(passage.to));
  rescue.toggleEdge(key);
  assert.ok(rescue.network.graph.get(passage.from).includes(passage.to));
});
