import { AVL } from '../algorithms/avl.js';
import { buildNetwork } from './network.js';
import { routeToShelter } from './rescue.js';

const key = shelter => [shelter.free, shelter.slot];
const compare = (left, right) => left[0] - right[0] || left[1] - right[1];

export function projectScenario(rescue, level, closures) {
  const network = buildNetwork(rescue.stadium, level, new Set(closures));
  const vacancies = new AVL(compare);
  for (const shelter of rescue.vacancies().items) vacancies.set(key(shelter), shelter);
  const routes = [];
  let people = 0;
  for (const call of rescue.calls.values()) {
    const offers = vacancies.range([call.people, -Infinity], [Infinity, Infinity]).items;
    const route = routeToShelter(call, offers, network);
    let reason = '';
    if (route) {
      const updated = { ...route.shelter, free: route.shelter.free - call.people };
      vacancies.delete(key(route.shelter));
      vacancies.set(key(updated), updated);
      people += call.people;
    } else {
      reason = network.flooded.has(call.node) ? 'Origem alagada' : offers.length ? 'Sem rota a um abrigo com vagas' : 'Sem vagas para o grupo';
    }
    routes.push({ call, route, reason });
  }
  return {
    network, routes, people,
    flooded: network.water.distance.size,
    closed: network.edges.filter(edge => edge.closed).length,
    groups: network.groups.length,
    bridges: network.bridges.length
  };
}
