import { projectScenario } from '../model/scenarios.js';
import { edgeKey } from '../model/network.js';
import { byId, element as el, announce } from './dom.js';
import { comparison } from './diagrams.js';
import { renderMap } from './map.js';

export class ScenariosView {
  constructor(getRescue) {
    this.getRescue = getRescue;
    this.draft = null;
    const level = byId('scenario-level');
    const edgeSelect = byId('scenario-edge');
    const { stadium, network } = getRescue();
    edgeSelect.replaceChildren(...stadium.edges.map(edge => el('option', { value: edgeKey(edge) },
      network.nodes.get(edge.from).name + ' / ' + network.nodes.get(edge.to).name)));
    level.addEventListener('input', () => {
      this.draft.level = Number(level.value);
      this.render();
    });
    edgeSelect.addEventListener('change', () => this.renderControls());
    byId('scenario-toggle').addEventListener('click', () => {
      if (!this.draft.closures.delete(edgeSelect.value)) this.draft.closures.add(edgeSelect.value);
      this.render();
    });
    byId('scenario-copy').addEventListener('click', () => { this.reset(); this.render(); });
    byId('scenario-apply').addEventListener('click', () => {
      const { level, closures } = this.draft;
      if (getRescue().applyConditions(level, closures)) announce('Condições aplicadas. Revise o plano de evacuação na operação.');
      this.render();
      byId('scenario-copy').focus();
    });
  }

  reset() {
    this.draft = null;
  }

  renderControls() {
    byId('scenario-level').value = this.draft.level;
    byId('scenario-level-output').textContent = this.draft.level + ' / 8';
    byId('scenario-toggle').textContent = this.draft.closures.has(byId('scenario-edge').value) ? 'Remover bloqueio' : 'Testar bloqueio';
    byId('scenario-closures').textContent = this.draft.closures.size + ' interdições manuais na alternativa.';
  }

  render() {
    const rescue = this.getRescue();
    this.draft ??= { level: rescue.level, closures: new Set(rescue.closures) };
    this.renderControls();
    const baseline = projectScenario(rescue, rescue.level, rescue.closures);
    const alternative = projectScenario(rescue, this.draft.level, this.draft.closures);
    const describe = ({ route, reason }) => route ?
      rescue.network.nodes.get(route.shelter.node).name + ' · ' + (route.path.length - 1) + ' trechos' : reason;
    const metrics = [
      ['Células alagadas', 'flooded'], ['Vias interditadas', 'closed'], ['Pontes de mão dupla', 'bridges'],
      ['Componentes fortes', 'groups'], ['Pessoas com encaminhamento previsto', 'people']
    ];
    const signed = number => number > 0 ? '+' + number : String(number);
    byId('scenario-metrics').replaceChildren(comparison(['Indicador', 'Em operação', 'Alternativa', 'Diferença'],
      metrics.map(([label, key]) => [label, String(baseline[key]), String(alternative[key]), signed(alternative[key] - baseline[key])])));
    byId('scenario-routes').replaceChildren(baseline.routes.length ? comparison(['Chamado', 'Pessoas', 'Em operação', 'Alternativa'],
      baseline.routes.map((entry, index) => [entry.call.id + ' · ' + entry.call.title, String(entry.call.people),
        describe(entry), describe(alternative.routes[index])])) : el('p', { className: 'empty' }, 'Nenhum chamado ativo para projetar.'));
    renderMap(byId('scenario-live-map'), rescue.stadium, baseline.network, { layer: 'groups' });
    renderMap(byId('scenario-draft-map'), rescue.stadium, alternative.network, { layer: 'groups' });
    const changed = this.draft.level !== rescue.level || this.draft.closures.size !== rescue.closures.size ||
      [...this.draft.closures].some(key => !rescue.closures.has(key));
    byId('scenario-apply').disabled = !changed;
  }
}
