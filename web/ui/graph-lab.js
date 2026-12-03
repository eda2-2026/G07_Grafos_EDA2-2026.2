import { breadthFirst } from '../algorithms/bfs.js';
import { depthFirst } from '../algorithms/dfs.js';
import { topologicalSort } from '../algorithms/topological.js';
import { element as el, selectOf } from './dom.js';
import { comparison } from './diagrams.js';
import { renderMap, groupColor } from './map.js';

function traceControl(max, label, draw) {
  const output = el('output', { 'aria-live': 'polite' });
  const slider = el('input', { type: 'range', min: 0, max, value: max, 'aria-label': label });
  function step() {
    const value = Number(slider.value);
    output.textContent = value + ' / ' + max;
    draw(value);
  }
  slider.addEventListener('input', step);
  step();
  const previous = el('button', { type: 'button', className: 'secondary', click: () => { slider.stepDown(); step(); } }, 'Anterior');
  const next = el('button', { type: 'button', className: 'secondary', click: () => { slider.stepUp(); step(); } }, 'Próximo');
  return el('div', { className: 'trace' }, el('h3', {}, label), output, slider, el('div', { className: 'row' }, previous, next));
}

const chips = items => el('div', { className: 'chips' }, items.map(([text, active]) =>
  el('span', { className: 'pill' + (active ? ' active' : '') }, text)));

export function traversalLab(rescue, algorithm, settings, rerender) {
  const { network, stadium } = rescue;
  const { start, goal } = settings;
  const options = stadium.nodes.map(node => [node.id, node.id + ' · ' + node.name +
    (network.flooded.has(node.id) ? ' (alagado)' : '')]);
  const controls = el('div', { className: 'lab-inputs' },
    el('label', {}, 'Origem', selectOf(options, start, event => { settings.start = event.target.value; rerender('Origem'); }, 'Origem')),
    el('label', {}, 'Destino', selectOf(options, goal, event => { settings.goal = event.target.value; rerender('Destino'); }, 'Destino')));
  const bfs = breadthFirst(network.graph, start, goal);
  const dfs = depthFirst(network.graph, start, goal);
  const result = algorithm === 'bfs' ? bfs : dfs;
  const map = el('div', { className: 'map', 'aria-hidden': 'true' });
  const trace = el('div', { className: 'trace' });
  const steps = result.order.length;
  const control = traceControl(steps, 'Ordem de visita', step => {
    const visited = result.order.slice(0, step);
    renderMap(map, stadium, network, { visited, path: step === steps ? result.path : [], layer: algorithm === 'dfs' ? 'bridges' : 'routes' });
    trace.replaceChildren(el('h3', {}, algorithm === 'bfs' ? 'Dequeue da BFS' : 'Descobertas da DFS'),
      visited.length ? chips(visited.map((id, index) => [id + ' · ' + network.nodes.get(id).name, index === visited.length - 1]))
        : el('p', {}, 'Nenhum vértice visitado.'),
      el('p', {}, step === steps && result.path.length
        ? 'Rota: ' + result.path.map(id => network.nodes.get(id).name).join(' → ')
        : 'O caminho aparece ao fim das visitas.'));
  });
  const metrics = comparison(['Algoritmo', 'Trechos', 'Vértices visitados', 'Arcos examinados'],
    [['BFS', bfs.path.length ? String(bfs.path.length - 1) : 'Sem rota', String(bfs.order.length), String(bfs.inspected)],
     ['DFS', dfs.path.length ? String(dfs.path.length - 1) : 'Sem rota', String(dfs.order.length), String(dfs.inspected)]]);
  const bridges = algorithm === 'dfs' ? [el('p', { className: 'muted' },
    'Pontes na rede de mão dupla: ' + (network.bridges.map(pair => pair.map(id => network.nodes.get(id).name).join(' / ')).join('; ') || 'nenhuma') + '.')] : [];
  return [controls, metrics, el('div', { className: 'lab-visual' }, map, el('div', {}, control, trace)), ...bridges];
}

export function floodLab(rescue) {
  const { network, stadium, level } = rescue;
  const map = el('div', { className: 'map', 'aria-hidden': 'true' });
  const count = el('p', { className: 'muted', 'aria-live': 'polite' });
  const trace = traceControl(network.water.waves, 'Onda de propagação', step => {
    renderMap(map, stadium, network, { wave: step - 1 });
    const reached = [...network.water.distance.values()].filter(distance => distance < step).length;
    count.textContent = reached + ' de ' + network.water.distance.size + ' células alcançadas no nível ' + level + '.';
  });
  const eligible = stadium.terrain.flat().filter(height => height !== null && height <= level).length;
  return [comparison(['Métrica', 'Células'],
    [['Com altura até o nível escolhido', String(eligible)], ['Alcançadas a partir das infiltrações', String(network.water.distance.size)]]),
  el('div', { className: 'lab-visual' }, map, el('div', { className: 'trace' }, trace, count,
    el('p', {}, 'As linhas do mapa mostram a rede no estado final do nível de água selecionado.')))];
}

export function connectivityLab(rescue) {
  const { network, stadium } = rescue;
  const map = el('div', { className: 'map', 'aria-hidden': 'true' });
  renderMap(map, stadium, network, { layer: 'groups' });
  const order = topologicalSort(network.dag);
  const groups = el('ol', { className: 'lab-list' }, network.groups.map((group, index) => {
    const next = network.dag.get(index);
    const name = el('strong', {}, 'Componente ' + (index + 1));
    name.style.color = groupColor(index);
    return el('li', {}, name, el('p', {}, group.map(id => network.nodes.get(id).name).join(', ')),
      el('p', {}, next.length ? 'Saída para ' + next.map(id => 'C' + (id + 1)).join(', ') : 'Sem saída para outra componente'));
  }));
  return [el('div', { className: 'lab-visual' }, map, el('div', { className: 'trace' }, groups)),
    el('p', { className: 'muted' }, 'Ordem topológica do grafo condensado: ' + (order.order.map(id => 'C' + (id + 1)).join(' → ') || 'grafo vazio') + '.')];
}

export function topologicalLab(rescue, settings, rerender) {
  const { plan } = rescue;
  const dependencies = new Map([...plan.tasks.keys()].map(id => [id, []]));
  for (const task of plan.tasks.values()) for (const need of task.needs) dependencies.get(need).push(task.id);
  if (settings.cycle) dependencies.get('count').push('radio');
  const result = topologicalSort(dependencies);
  const name = id => plan.tasks.get(id).name;
  const toggle = el('input', { type: 'checkbox', checked: settings.cycle, 'aria-label': 'Simular dependência circular',
    change: event => { settings.cycle = event.target.checked; rerender('Simular dependência circular'); } });
  const rows = [...plan.tasks.values()].map(task => [task.name,
    [...task.needs, ...(settings.cycle && task.id === 'radio' ? ['count'] : [])].map(name).join(', ') || 'Nenhum',
    plan.done.has(task.id) ? 'Concluída' : 'Pendente']);
  return [el('div', { className: 'lab-inputs' }, el('label', {}, toggle, 'Simular dependência circular')),
    comparison(['Tarefa', 'Pré-requisitos', 'Estado na operação'], rows),
    el('div', { className: 'trace' }, el('h3', {}, 'Etapas geradas por Kahn'),
      ...result.waves.map((wave, index) => el('div', {}, el('strong', {}, 'Etapa ' + (index + 1)), chips(wave.map(id => [name(id), true])))),
      el('p', {}, result.blocked.length ? 'Ciclo detectado. Tarefas no ciclo ou dependentes dele: ' + result.blocked.map(name).join(', ') + '.' : 'Todos os pré-requisitos podem ser satisfeitos.'))];
}
