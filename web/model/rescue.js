import { AVL } from '../algorithms/avl.js';
import { RedBlack } from '../algorithms/red-black.js';
import { breadthFirst } from '../algorithms/bfs.js';
import { buildNetwork, edgeKey } from './network.js';
import { RescuePlan } from './plan.js';

const keyOrder = (a, b) => a[0] - b[0] || a[1] - b[1];
const callKey = call => [-call.priority, call.slot];
const shelterKey = shelter => [shelter.free, shelter.slot];

export class Rescue {
  constructor(stadium, operations) {
    this.stadium = stadium;
    this.plan = new RescuePlan(operations.tasks);
    this.level = stadium.initialLevel;
    this.closures = new Set();
    this.calls = new RedBlack(keyOrder);
    this.shelters = new AVL(keyOrder);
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

  vacancies(min = 0, max = Infinity) {
    return this.shelters.range([min, -Infinity], [max, Infinity]);
  }

  recommend(call) {
    if (!call) return null;
    const candidates = this.vacancies(call.people).items.map(shelter => ({
      shelter, ...breadthFirst(this.network.graph, call.node, shelter.node)
    })).filter(candidate => candidate.path.length);
    return candidates.reduce((best, candidate) =>
      !best || candidate.path.length < best.path.length ? candidate : best, null);
  }

  dispatch(call) {
    if (!call || !this.plan.done.has('move') || !this.calls.lookup(callKey(call)).node) return null;
    const route = this.recommend(call);
    if (!route) return null;
    const shelter = { ...route.shelter, free: route.shelter.free - call.people };
    this.shelters.delete(shelterKey(route.shelter));
    this.shelters.set(shelterKey(shelter), shelter);
    this.calls.delete(callKey(call));
    const entry = { ...call, destination: shelter.node, path: route.path };
    this.evacuated.push(entry);
    return entry;
  }
}
