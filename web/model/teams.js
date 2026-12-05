import { breadthFirst } from '../algorithms/bfs.js';

export class Teams {
  constructor(entries) {
    this.entries = entries.map(team => ({ ...team, node: team.base, call: null, phase: 'available' }));
  }

  assignedTo(callId) {
    return this.entries.find(team => team.call === callId);
  }

  candidates(call, network) {
    if (!call) return [];
    return this.entries.filter(team => team.phase === 'available' && team.capacity >= call.people)
      .map(team => ({ team, path: breadthFirst(network.graph, team.node, call.node).path }))
      .filter(candidate => candidate.path.length)
      .sort((left, right) => left.path.length - right.path.length || left.team.capacity - right.team.capacity);
  }

  assign(teamId, call, network) {
    if (!call || this.assignedTo(call.id)) return null;
    const candidate = this.candidates(call, network).find(({ team }) => team.id === teamId);
    if (!candidate) return null;
    candidate.team.phase = 'approaching';
    candidate.team.call = call.id;
    return candidate.team;
  }

  route(team, destination, network) {
    return breadthFirst(network.graph, team.node, destination).path;
  }

  cancel(team) {
    if (team.phase !== 'approaching') return false;
    team.call = null;
    team.phase = 'available';
    return true;
  }

  arrive(team, call, network) {
    if (team.phase !== 'approaching' || team.call !== call?.id || !this.route(team, call.node, network).length) return false;
    team.node = call.node;
    team.phase = 'transporting';
    return true;
  }

  delivered(team, destination) {
    team.node = destination;
    team.call = null;
    team.phase = 'returning';
  }

  release(team, network, returnToBase) {
    if (team.phase !== 'returning') return false;
    if (returnToBase && !this.route(team, team.base, network).length) return false;
    if (returnToBase) team.node = team.base;
    team.phase = 'available';
    return true;
  }
}
