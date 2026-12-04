import { byId } from './dom.js';
import { Rescue } from '../model/rescue.js';
import { OperationView } from './operation.js';
import { LabView } from './lab.js';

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
  const operation = new OperationView(getRescue, () => { rescue = new Rescue(stadium, operations); });
  const lab = new LabView(getRescue);
  byId('loading').hidden = true;

  function update() {
    const inLab = location.hash === '#laboratorio';
    byId('operation').hidden = inLab;
    byId('laboratory').hidden = !inLab;
    byId('nav-ops').removeAttribute('aria-current');
    byId('nav-lab').removeAttribute('aria-current');
    byId(inLab ? 'nav-lab' : 'nav-ops').setAttribute('aria-current', 'page');
    if (inLab) lab.render();
    else operation.render();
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
