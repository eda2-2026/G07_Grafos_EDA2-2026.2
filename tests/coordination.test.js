import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rescue } from '../web/model/rescue.js';
import { projectScenario } from '../web/model/scenarios.js';

const json = name => JSON.parse(readFileSync(new URL('../web/data/' + name + '.json', import.meta.url), 'utf8'));
const setup = () => new Rescue(json('stadium'), json('operations'));
function prepare(rescue) {
  while (!rescue.plan.done.has('move')) assert.ok(rescue.plan.advance());
}

test('team missions require a safe approach, exclusive assignment and approved delivery', () => {
  const rescue = setup();
  const first = rescue.calls.values()[0];
  const [nearby] = rescue.teams.candidates(first, rescue.network);
  assert.ok(nearby.team.capacity >= first.people);
  assert.equal(rescue.mobilize(nearby.team.id, first), null);
  prepare(rescue);
  const team = rescue.mobilize(nearby.team.id, first);
  assert.equal(team.phase, 'approaching');
  assert.equal(rescue.mobilize('DELTA', first), null);
  assert.equal(rescue.dispatch(first), null);
  assert.equal(rescue.dispatch(first, team), null);
  rescue.applyConditions(8, []);
  assert.equal(rescue.collect(team, first), false);
  rescue.applyConditions(2, []);
  prepare(rescue);
  assert.equal(rescue.collect(team, first), true);
  assert.equal(team.phase, 'transporting');
  assert.equal(rescue.teams.cancel(team), false);
  const delivery = rescue.dispatch(first, team);
  assert.equal(delivery.team, team.name);
  assert.equal(team.node, delivery.destination);
  assert.equal(team.phase, 'returning');
  assert.equal(rescue.teams.release(team, rescue.network, false), true);
  assert.equal(team.phase, 'available');
  assert.equal(team.node, delivery.destination);
});

test('intake validates calls and resolves priority ties by arrival', () => {
  const rescue = setup();
  assert.equal(rescue.addCall({ title: 'Grupo adicional', node: '?', people: 5, priority: 4 }), null);
  const created = rescue.addCall({ title: 'Grupo adicional', node: 'K', people: 5, priority: 4 });
  assert.equal(created.id, 'CH-108');
  assert.deepEqual(rescue.calls.values().slice(0, 2).map(call => call.id), ['CH-104', created.id]);
});

test('scenario projection allocates finite shelter capacity by priority without changing live state', () => {
  const rescue = setup();
  for (let index = 0; index < 6; index++) rescue.addCall({ title: 'Chamado adicional', node: 'K', people: 15, priority: 4 });
  const baseline = rescue.vacancies().items;
  const projection = projectScenario(rescue, 2, []);
  const allocations = new Map();
  for (const { call, route } of projection.routes) {
    if (!route) continue;
    const id = route.shelter.node;
    allocations.set(id, (allocations.get(id) ?? 0) + call.people);
  }
  assert.ok(projection.routes.some(({ route }) => !route));
  for (const { node, free } of baseline) assert.ok((allocations.get(node) ?? 0) <= free);
  assert.deepEqual(rescue.vacancies().items, baseline);
  assert.equal(rescue.level, 2);
  assert.ok(projectScenario(rescue, 8, []).people < projection.people);
});
