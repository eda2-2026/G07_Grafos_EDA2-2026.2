import { byId, element as el } from './dom.js';
import { traversalLab, floodLab, connectivityLab, topologicalLab } from './graph-lab.js';
import { treeLab } from './tree-lab.js';

const algorithms = [
  ['bfs', 'BFS', 'Busca em largura', 'Explora por distância em número de trechos e calcula a menor rota no grafo não ponderado.', 'O(V + E)'],
  ['dfs', 'DFS', 'Busca em profundidade', 'Avança por um ramo e retrocede ao esgotá-lo. A análise de pontes usa os tempos de descoberta e retorno.', 'O(V + E)'],
  ['flood', 'Flood Fill', 'Propagação de alagamento', 'A água alcança vizinhos ortogonais abaixo ou no nível selecionado, a partir das infiltrações e contornando barreiras.', 'O(linhas × colunas)'],
  ['scc', 'Componentes fortes', 'Componentes fortemente conexas', 'Kosaraju agrupa locais com rota de ida e volta no grafo dirigido e reúne os arcos entre grupos em um grafo acíclico.', 'O(V + E)'],
  ['topo', 'Ordenação topológica', 'Ordenação topológica', 'Kahn libera as tarefas que atingem grau de entrada zero e detecta dependências circulares.', 'O(V + E)'],
  ['avl', 'AVL', 'Árvore AVL', 'Mantém os abrigos ordenados por vagas livres. Usa rotação simples ou dupla e guarda o tamanho das subárvores.', 'O(log n + k) por faixa'],
  ['vp', 'Vermelha e preta', 'Árvore vermelha e preta', 'Uma LLRB mantém a fila de chamados balanceada durante inserções, remoções e mudanças de prioridade.', 'O(log n) por atualização']
];

export class LabView {
  constructor(getRescue) {
    this.getRescue = getRescue;
    this.algorithm = 'bfs';
    this.settings = { start: 'I', goal: 'L', cycle: false, range: [8, 40], size: 64, pattern: 'ordered', remove: false };
    const list = byId('lab-tabs');
    for (const [key, label] of algorithms) {
      list.append(el('button', { id: 'tab-' + key, type: 'button', className: 'secondary', role: 'tab',
        'aria-controls': 'lab-panel', click: () => { this.algorithm = key; this.render(); } }, label));
    }
    list.addEventListener('keydown', event => {
      const key = event.key;
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;
      event.preventDefault();
      const index = algorithms.findIndex(([id]) => this.algorithm === id);
      const last = algorithms.length - 1;
      const next = key === 'Home' ? 0 : key === 'End' ? last :
        (index + (key === 'ArrowRight' ? 1 : last)) % algorithms.length;
      this.algorithm = algorithms[next][0];
      this.render();
      byId('tab-' + this.algorithm).focus();
    });
  }

  render(focus) {
    const { algorithm, settings } = this;
    const rescue = this.getRescue();
    const panel = byId('lab-panel');
    const info = algorithms.find(([key]) => key === algorithm);
    const [key, , title, explanation, cost] = info;
    for (const [id] of algorithms) {
      const tab = byId('tab-' + id);
      tab.setAttribute('aria-selected', String(key === id));
      tab.tabIndex = key === id ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', 'tab-' + key);
    const draw = {
      bfs: traversalLab, dfs: traversalLab, flood: floodLab, scc: connectivityLab,
      topo: (_, __, state, redraw) => topologicalLab(rescue, state, redraw),
      avl: treeLab, vp: treeLab
    }[algorithm];
    panel.replaceChildren(el('div', { className: 'lab-lead' },
      el('div', {}, el('h2', {}, title), el('p', {}, explanation)), el('span', { className: 'pill' }, cost)),
    ...draw(rescue, key, settings, label => this.render(label)));
    if (focus) panel.querySelector('[aria-label="' + focus + '"]')?.focus();
  }
}
