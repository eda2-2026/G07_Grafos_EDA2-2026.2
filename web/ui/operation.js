import { byId, element as el, announce, selectOf } from './dom.js';
import { renderMap } from './map.js';
import { edgeKey } from '../model/network.js';

const priorities = ['', 'Baixa', 'Moderada', 'Alta', 'Crítica'];
const tones = ['', 'var(--blue)', 'var(--mint)', 'var(--amber)', 'var(--red)'];

export class OperationView {
  constructor(getRescue, reset) {
    this.getRescue = getRescue;
    this.selected = null;
    this.mapSelection = null;
    this.route = null;
    const controls = ['level', 'closure', 'toggle-closure', 'layer', 'reset', 'advance'];
    this.controls = Object.fromEntries(controls.map(id => [id, byId(id)]));
    const { level, closure, layer, advance } = this.controls;
    level.addEventListener('input', () => {
      this.getRescue().setLevel(Number(level.value));
      this.render();
    });
    closure.addEventListener('change', () => this.renderControls());
    layer.addEventListener('change', () => this.renderMap());
    this.controls['toggle-closure'].addEventListener('click', () => {
      this.getRescue().toggleEdge(closure.value);
      this.render();
      announce('Interdição atualizada. As rotas foram recalculadas.');
    });
    this.controls.reset.addEventListener('click', () => {
      this.selected = null;
      this.mapSelection = null;
      layer.value = 'routes';
      reset();
      this.render();
      announce('Cenário restaurado.');
    });
    advance.addEventListener('click', () => {
      const rescue = this.getRescue();
      const next = rescue.plan.advance();
      this.render();
      if (next) announce(rescue.plan.tasks.get(next).name + ' concluída.');
    });
    this.populateClosures();
  }

  populateClosures() {
    const { network, stadium } = this.getRescue();
    this.controls.closure.replaceChildren(...stadium.edges.map(edge => el('option', { value: edgeKey(edge) },
      network.nodes.get(edge.from).name + ' / ' + network.nodes.get(edge.to).name)));
  }

  renderControls() {
    const { level, closures } = this.getRescue();
    this.controls.level.value = level;
    byId('level-label').textContent = level + ' / 8';
    this.controls['toggle-closure'].textContent = closures.has(this.controls.closure.value) ? 'Reabrir' : 'Interditar';
  }

  renderMap() {
    const { stadium, network } = this.getRescue();
    const layer = this.controls.layer.value;
    renderMap(byId('map'), stadium, network, { path: this.route?.path, layer: this.controls.layer.value,
      selected: this.mapSelection, onNode: node => {
        this.mapSelection = node.id;
        const call = this.getRescue().calls.values().find(item => item.node === node.id);
        if (call) this.selected = call.id;
        this.render();
        byId('map').querySelector('[data-map-node="' + node.id + '"]').focus();
      } });
    const location = network.nodes.get(this.mapSelection);
    const group = location && network.groupOf.get(location.id);
    const detail = location ? location.id + ' · ' + location.name + ' · ' +
      (network.flooded.has(location.id) ? 'Alagado' : 'Fora da área alagada') : 'Selecione um ponto para identificar o local.';
    const layerInfo = layer === 'bridges' ? network.bridges.length + ' pontes críticas em âmbar'
      : layer === 'groups' ? network.groups.length + ' componentes' + (group === undefined || !location ? '' : ' · ponto na componente ' + (group + 1))
      : '';
    byId('map-detail').textContent = layerInfo ? layerInfo + ' • ' + detail : detail;
    byId('map-text').textContent = network.edges.filter(edge => edge.closed).length + ' vias interditadas. ' +
      (this.route ? 'Rota recomendada: ' + this.route.path.map(id => network.nodes.get(id).name).join(', ') : 'Sem rota recomendada.');
  }

  render() {
    const rescue = this.getRescue();
    const { network, plan } = rescue;
    const calls = rescue.calls.values();
    const selected = calls.find(call => call.id === this.selected) ?? calls[0];
    this.selected = selected?.id;
    this.route = rescue.recommend(selected);
    this.renderControls();
    this.renderMap();

    const stats = [
      ['≋', network.water.distance.size, 'Células alagadas', 'var(--blue)'],
      ['⊘', network.edges.filter(edge => edge.closed).length, 'Vias interditadas', 'var(--red)'],
      ['!', calls.length, 'Chamados ativos', 'var(--amber)'],
      ['✓', rescue.evacuated.reduce((sum, call) => sum + call.people, 0), 'Pessoas evacuadas', 'var(--mint)']
    ];
    byId('stats').replaceChildren(...stats.map(([icon, value, label, tone]) => {
      const tile = el('div', { className: 'stat' }, el('span', { className: 'stat-icon', 'aria-hidden': 'true' }, icon),
        el('div', {}, el('strong', {}, String(value)), el('small', {}, label)));
      tile.style.setProperty('--tone', tone);
      return tile;
    }));
    byId('queue-count').textContent = String(calls.length);
    byId('queue').replaceChildren(...calls.map(call => {
      const pill = el('span', { className: 'pill' }, priorities[call.priority]);
      pill.style.setProperty('--tone', tones[call.priority]);
      return el('button', { type: 'button', className: 'call', 'data-call': call.id, 'aria-pressed': String(this.selected === call.id),
        click: () => { this.selected = call.id; this.mapSelection = call.node; this.render(); this.focusCall(); } },
      el('span', {}, call.title), pill, el('small', {}, call.id + ' · ' + call.people + ' pessoas'));
    }));
    if (!calls.length) byId('queue').append(el('p', { className: 'empty' }, 'Todos os chamados foram atendidos.'));
    this.renderDispatch(selected);
    this.renderPlan(plan);
    byId('shelters').replaceChildren(el('ul', { className: 'shelter-list' }, rescue.vacancies().items.map(shelter =>
      el('li', {}, el('strong', {}, network.nodes.get(shelter.node).name), el('span', {}, shelter.free + '/' + shelter.capacity + ' vagas')))));
    byId('history').replaceChildren(rescue.evacuated.length
      ? el('ul', { className: 'history-list' }, rescue.evacuated.map(call => el('li', {},
        el('strong', {}, call.id + ' · ' + network.nodes.get(call.destination).name + (call.team ? ' · ' + call.team : '')), el('span', {}, call.people + ' pessoas'))))
      : el('p', { className: 'empty' }, 'Nenhum grupo evacuado ainda.'));
  }

  focusCall() {
    byId('queue').querySelector('[aria-pressed="true"]')?.focus();
  }

  renderDispatch(call) {
    const target = byId('dispatch');
    if (!call) {
      target.replaceChildren(el('p', { className: 'empty' }, 'Selecione um chamado ativo para calcular a rota.'));
      return;
    }
    const rescue = this.getRescue();
    const { network } = rescue;
    const route = this.route;
    const routeText = route && route.path.map(id => network.nodes.get(id).name).join(' → ');
    const canMove = rescue.plan.done.has('move');
    const assigned = rescue.teams.assignedTo(call.id);
    const select = selectOf([4, 3, 2, 1].map(value => [value, priorities[value]]), call.priority, event => {
      rescue.prioritize(call, Number(event.target.value));
      this.render();
      target.querySelector('select')?.focus();
      announce('Prioridade do chamado atualizada.');
    }, 'Prioridade do chamado');
    const evacuate = el('button', { type: 'button', className: 'primary', disabled: !canMove || !route || Boolean(assigned), click: () => {
      const result = rescue.dispatch(call);
      if (!result) return;
      this.render();
      this.focusCall();
      announce(result.people + ' pessoas encaminhadas para ' + network.nodes.get(result.destination).name + '.');
    } }, 'Evacuar grupo');
    target.replaceChildren(el('div', { className: 'dispatch-body' },
      el('p', {}, el('strong', {}, route ? network.nodes.get(route.shelter.node).name : 'Sem rota segura para este grupo')),
      el('p', { className: 'muted' }, route ? route.path.length - 1 + ' trechos · ' + routeText : 'Verifique o nível da água, as interdições e a capacidade dos abrigos.'),
      ...(assigned ? [el('p', { className: 'muted' }, assigned.name + ' mobilizada. Acompanhe em ', el('a', { href: '#coordenacao' }, 'Coordenação'), '.')] : []),
      ...(!canMove ? [el('p', { className: 'muted' }, 'Conclua a etapa “Liberar evacuação” no ',
        el('a', { href: '#evacuation-plan', click: event => {
          event.preventDefault();
          byId('evacuation-plan').scrollIntoView({ block: 'start' });
          this.controls.advance.focus({ preventScroll: true });
        } }, 'plano'), '.')] : []),
      el('div', { className: 'dispatch-actions' }, select, evacuate)));
  }

  renderPlan(plan) {
    this.controls.advance.disabled = !plan.sorted.order.some(id => plan.available(id));
    byId('plan').replaceChildren(...plan.sorted.waves.map((wave, index) => el('div', { className: 'plan-stage' },
      el('span', {}, 'Etapa ' + (index + 1)),
      wave.map(id => {
        const done = plan.done.has(id);
        return el('button', { type: 'button', className: 'secondary' + (done ? ' done' : ''), disabled: !plan.available(id),
          click: () => { plan.complete(id); this.render(); this.controls.advance.focus(); announce(plan.tasks.get(id).name + ' concluída.'); } },
        (done ? '✓ ' : '') + plan.tasks.get(id).name);
      }))));
  }
}
