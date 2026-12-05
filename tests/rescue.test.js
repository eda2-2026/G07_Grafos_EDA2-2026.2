import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rescue } from '../web/model/rescue.js';
import { edgeKey } from '../web/model/network.js';

const json = name => JSON.parse(readFileSync(new URL('../web/data/' + name + '.json', import.meta.url), 'utf8'));
const fresh = () => new Rescue(json('stadium'), json('operations'));

test('evacuation requires plan approval, removes the call and updates vacancies', () => {
  const simulation = fresh();
  const call = simulation.calls.values()[0];
  const route = simulation.recommend(call);
  assert.ok(route?.path.length);
  assert.equal(simulation.dispatch(call), null);
  assert.equal(simulation.plan.complete('move'), false);
  while (simulation.plan.advance()) { /* Finish each enabled task. */ }
  assert.equal(simulation.dispatch(call).destination, route.shelter.node);
  assert.equal(simulation.dispatch(call), null);
  assert.equal(simulation.calls.values().length, 3);
  assert.equal(simulation.vacancies().items.find(shelter => shelter.node === route.shelter.node).free,
    route.shelter.free - call.people);
});

test('manual closure reroutes the team and invalidates prior route clearance', () => {
  const simulation = fresh();
  const call = simulation.calls.values()[0];
  const { path } = simulation.recommend(call);
  const edge = simulation.stadium.edges.find(edge =>
    edge.from === path[0] && edge.to === path[1] || edge.twoWay && edge.to === path[0] && edge.from === path[1]);
  while (simulation.plan.advance()) { /* Finish each enabled task. */ }
  const key = edgeKey(edge);
  simulation.toggleEdge(key);
  assert.equal(simulation.plan.done.has('move'), false);
  assert.notDeepEqual(simulation.recommend(call)?.path, path);
  assert.equal(simulation.dispatch(call), null);
  simulation.toggleEdge(key);
  assert.deepEqual(simulation.recommend(call).path, path);
});

test('flood changes the network and reprioritization reorders calls without duplicating them', () => {
  const simulation = fresh();
  const water = simulation.network.water.distance.size;
  const call = simulation.calls.values().at(-1);
  simulation.prioritize(call, 4);
  assert.equal(simulation.calls.values().length, 4);
  assert.equal(simulation.calls.values()[1].id, call.id);
  simulation.setLevel(8);
  assert.ok(simulation.network.water.distance.size > water);
  assert.ok(simulation.network.edges.some(edge => edge.wet));
  assert.equal(simulation.recommend(call), null);
});
