import { topologicalSort } from '../algorithms/topological.js';

export class RescuePlan {
  constructor(tasks) {
    this.tasks = new Map(tasks.map(task => [task.id, task]));
    const graph = new Map(tasks.map(task => [task.id, []]));
    for (const task of tasks) for (const need of task.needs) graph.get(need).push(task.id);
    this.sorted = topologicalSort(graph);
    this.done = new Set();
  }

  available(id) {
    const task = this.tasks.get(id);
    return Boolean(task && !this.done.has(id) && task.needs.every(need => this.done.has(need)));
  }

  complete(id) {
    if (!this.available(id)) return false;
    this.done.add(id);
    return true;
  }

  advance() {
    const next = this.sorted.order.find(id => this.available(id));
    if (next) this.complete(next);
    return next;
  }

  invalidateRoutes() {
    for (const id of ['map', 'route', 'setup', 'move', 'count']) this.done.delete(id);
  }
}
