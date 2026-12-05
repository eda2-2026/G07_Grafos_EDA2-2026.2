import { AVL } from '../algorithms/avl.js';
import { RedBlack } from '../algorithms/red-black.js';
import { breadthFirst } from '../algorithms/bfs.js';
import { buildNetwork, edgeKey } from './network.js';
import { RescuePlan } from './plan.js';
import { Teams } from './teams.js';

const keyOrder = (a, b) => a[0] - b[0] || a[1] - b[1];
const callKey = call => [-call.priority, call.slot];
const shelterKey = shelter => [shelter.free, shelter.slot];

export function routeToShelter(call, shelters, network) {
  let best = null;
  for (const shelter of shelters) {
    const result = breadthFirst(network.graph, call.node, shelter.node);
    if (result.path.length && (!best || result.path.length < best.path.length)) best = { shelter, ...result };
  }
  return best;
}

export class Rescue {
  constructor(stadium, operations) {
    this.stadium = stadium;
    this.plan = new RescuePlan(operations.tasks);
    this.level = stadium.initialLevel;
    this.closures = new Set();
    this.calls = new RedBlack(keyOrder);
    this.shelters = new AVL(keyOrder);
    this.teams = new Teams(operations.teams ?? []);
    this.nextSlot = operations.incidents.reduce((next, call) => Math.max(next, call.slot + 1), 0);
    this.nextNumber = operations.incidents.reduce((next, call) => Math.max(next, Number(call.id.slice(3)) + 1 || 0), 100);
    operations.incidents.forEach(call => this.calls.set(callKey(call), { ...call }));
    operations.shelters.forEach((shelter, slot) => {
      const entry = { ...shelter, slot, free: shelter.capacity };
      this.shelters.set(shelterKey(entry), entry);
    });
    this.evacuated = [];
    this.refresh();
  }

  refresh(invalidate = false) {
    this.network = buildNetwork(this.stadium, this.level, this.closures);
    if (invalidate) this.plan.invalidateRoutes();
  }

  setLevel(level) {
    if (!Number.isInteger(level) || level < 0 || level > 8 || level === this.level) return;
    this.level = level;
    this.refresh(true);
  }

  applyConditions(level, closures) {
    if (!Number.isInteger(level) || level < 0 || level > 8) return false;
    const validKeys = new Set(this.stadium.edges.map(edgeKey));
    const next = new Set([...closures].filter(key => validKeys.has(key)));
    if (level === this.level && next.size === this.closures.size && [...next].every(key => this.closures.has(key))) return false;
    this.level = level;
    this.closures = next;
    this.refresh(true);
    return true;
  }

  toggleEdge(key) {
    if (!this.stadium.edges.some(edge => edgeKey(edge) === key)) return;
    if (!this.closures.delete(key)) this.closures.add(key);
    this.refresh(true);
  }

  prioritize(call, priority) {
    if (!Number.isInteger(priority) || priority < 1 || priority > 4 || !this.calls.lookup(callKey(call)).node) return;
    this.calls.delete(callKey(call));
    this.calls.set(callKey({ ...call, priority }), { ...call, priority });
  }

  addCall({ title, node, people, priority }) {
    title = title.trim();
    if (title.length < 4 || title.length > 80 || !this.network.nodes.has(node) ||
        !Number.isInteger(people) || people < 1 || people > 100 ||
        !Number.isInteger(priority) || priority < 1 || priority > 4) return null;
    const call = { id: 'CH-' + this.nextNumber++, node, title, people, priority, slot: this.nextSlot++ };
    this.calls.set(callKey(call), call);
    return call;
  }

  vacancies(min = 0, max = Infinity) {
    return this.shelters.range([min, -Infinity], [max, Infinity]);
  }

  recommend(call) {
    return call ? routeToShelter(call, this.vacancies(call.people).items, this.network) : null;
  }

  mobilize(teamId, call) {
    if (!this.plan.done.has('move') || !call || !this.calls.lookup(callKey(call)).node || !this.recommend(call)) return null;
    return this.teams.assign(teamId, call, this.network);
  }

  collect(team, call) {
    return this.plan.done.has('move') && Boolean(this.recommend(call)) && this.teams.arrive(team, call, this.network);
  }

  dispatch(call, team = null) {
    if (!call || !this.plan.done.has('move') || !this.calls.lookup(callKey(call)).node ||
        (this.teams.assignedTo(call.id) ?? null) !== team || (team && team.phase !== 'transporting')) return null;
    const route = this.recommend(call);
    if (!route) return null;
    const shelter = { ...route.shelter, free: route.shelter.free - call.people };
    this.shelters.delete(shelterKey(route.shelter));
    this.shelters.set(shelterKey(shelter), shelter);
    this.calls.delete(callKey(call));
    if (team) this.teams.delivered(team, shelter.node);
    const entry = { ...call, destination: shelter.node, path: route.path, team: team?.name };
    this.evacuated.push(entry);
    return entry;
  }
}
