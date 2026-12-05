import { byId } from './dom.js';
import { Rescue } from '../model/rescue.js';
import { OperationView } from './operation.js';
import { LabView } from './lab.js';
import { CoordinationView } from './coordination.js';
import { ScenariosView } from './scenarios.js';

async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Falha ao carregar ' + path);
  return response.json();
}

async function run() {
  const [stadium, operations] = await Promise.all([
    readJSON('/data/stadium.json'), readJSON('/data/operations.json')
  ]);
  let rescue = new Rescue(stadium, operations);
  const getRescue = () => rescue;
  const coordination = new CoordinationView(getRescue);
  const scenarios = new ScenariosView(getRescue);
  const operation = new OperationView(getRescue, () => {
    rescue = new Rescue(stadium, operations);
    coordination.reset();
    scenarios.reset();
  });
  const lab = new LabView(getRescue);
  const views = new Map([
    ['#operacao', [operation, 'operation', 'nav-ops']],
    ['#coordenacao', [coordination, 'coordination', 'nav-coordination']],
    ['#cenarios', [scenarios, 'scenarios', 'nav-scenarios']],
    ['#laboratorio', [lab, 'laboratory', 'nav-lab']]
  ]);
  byId('loading').hidden = true;

  function update() {
    const active = views.get(location.hash) ?? views.get('#operacao');
    for (const view of views.values()) {
      const [, section, nav] = view;
      byId(section).hidden = view !== active;
      if (view === active) byId(nav).setAttribute('aria-current', 'page');
      else byId(nav).removeAttribute('aria-current');
    }
    active[0].render();
  }
  window.addEventListener('hashchange', () => {
    update();
    window.scrollTo(0, 0);
  });
  update();
}

run().catch(error => {
  byId('loading').textContent = 'Não foi possível carregar a Arena Horizonte. Confira se o servidor está ativo e recarregue a página.';
  byId('loading').hidden = false;
  console.error(error);
});
