import { benchmarkTrees, treeHeight } from '../model/benchmark.js';
import { element as el, selectOf } from './dom.js';
import { comparison, treeDiagram } from './diagrams.js';

const number = value => String(value);

export function treeLab(rescue, algorithm, settings, rerender) {
  const range = settings.range;
  const isAVL = algorithm === 'avl';
  const liveTree = isAVL ? rescue.shelters : rescue.calls;
  const results = rescue.vacancies(range[0], range[1]);
  const allShelters = rescue.vacancies().items;
  const median = rescue.shelters.select(Math.floor((allShelters.length - 1) / 2));
  const describeShelter = shelter => rescue.network.nodes.get(shelter.node).name + ' (' + shelter.free + ' vagas)';
  const label = isAVL ? key => key[0] + 'v/#' + (key[1] + 1) : key => 'P' + (-key[0]) + '/#' + (key[1] + 1);
  const options = [0, 4, 8, 12, 16, 24, 40].map(value => [value, String(value)]);
  const describeRange = el('div', { className: 'trace' }, el('h3', {}, 'Consulta AVL na operação'),
    el('div', { className: 'lab-inputs' },
      el('label', {}, 'Vagas mínimas', selectOf(options, range[0], event => {
        range[0] = Number(event.target.value);
        range[1] = Math.max(...range);
        rerender('Vagas mínimas');
      }, 'Vagas mínimas')),
      el('label', {}, 'Vagas máximas', selectOf(options, range[1], event => {
        range[1] = Number(event.target.value);
        range[0] = Math.min(...range);
        rerender('Vagas máximas');
      }, 'Vagas máximas'))),
    el('p', {}, results.items.map(describeShelter).join(' · ') || 'Nenhum abrigo nesta faixa.'),
    el('p', {}, results.visited.length + ' nós visitados pela AVL · ' + allShelters.length +
      ' registros examinados em uma varredura linear.'),
    el('p', {}, 'Mediana inferior por vagas: ' + (median ? describeShelter(median) : 'sem abrigos') + '.'));
  const describeQueue = el('div', { className: 'trace' }, el('h3', {}, 'Fila de prioridade na operação'),
    el('p', {}, rescue.calls.values().map(call => call.id + ' (P' + call.priority + ')').join(' · ') || 'Fila vazia.'),
    el('p', {}, 'Altura ' + treeHeight(liveTree.root) + ' · ' + liveTree.rotations + ' rotações · ' + liveTree.flips + ' inversões de cor.'),
    el('p', {}, 'A posição na fila considera gravidade e ordem de chegada. Repriorizar remove e reinsere o chamado na árvore.'));

  const cases = [['ordered', 'Crescente'], ['reverse', 'Decrescente'], ['shuffle', 'Embaralhada']];
  const controls = el('div', { className: 'lab-inputs' },
    el('label', {}, 'Quantidade de chaves', selectOf([16, 64, 256, 1024, 4096].map(value => [value, number(value)]), settings.size,
      event => { settings.size = Number(event.target.value); rerender('Quantidade de chaves'); }, 'Quantidade de chaves')),
    el('label', {}, 'Ordem de inserção', selectOf(cases, settings.pattern,
      event => { settings.pattern = event.target.value; rerender('Ordem de inserção'); }, 'Ordem de inserção')),
    el('label', {}, el('input', { type: 'checkbox', checked: settings.remove, 'aria-label': 'Remover múltiplos de 3',
      change: event => { settings.remove = event.target.checked; rerender('Remover múltiplos de 3'); } }), 'Remover múltiplos de 3'));
  const benchmarks = benchmarkTrees(settings.size, settings.pattern, settings.remove);
  const sample = benchmarkTrees(16, settings.pattern, settings.remove);
  const metricNames = ['Estrutura', 'Altura', 'Rotações ao inserir', 'Rotações ao remover', 'Inversões de cor', 'Visitas na busca'];
  const rows = benchmarks.map((entry, index) => [index === 0 ? 'AVL' : 'Vermelha e preta', number(entry.height),
    number(entry.insertedRotations), number(entry.removedRotations), number(entry.tree.flips ?? 0), number(entry.visited.length)]);
  return [
    el('div', { className: 'lab-visual' }, treeDiagram(isAVL ? 'Índice de abrigos' : 'Índice de chamados', liveTree.root, label,
      isAVL ? results.visited : []), isAVL ? describeRange : describeQueue),
    el('h3', {}, 'Comparação AVL × vermelha e preta'),
    controls, comparison(metricNames, rows),
    el('p', { className: 'muted' }, 'A tabela usa a mesma sequência para as duas árvores e consulta a chave ' +
      benchmarks[0].target + '. Os diagramas abaixo usam uma amostra de 16 chaves.'),
    el('div', { className: 'trees' }, sample.map((item, index) =>
      treeDiagram(index ? 'Vermelha e preta' : 'AVL', item.tree.root, number, item.visited)))
  ];
}
