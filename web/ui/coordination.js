import { byId, element as el, announce, selectOf } from './dom.js';

const phaseNames = { available: 'Disponível', approaching: 'Em deslocamento', transporting: 'Com o grupo', returning: 'No abrigo' };
const priorities = [[4, 'Crítica'], [3, 'Alta'], [2, 'Moderada'], [1, 'Baixa']];

export class CoordinationView {
  constructor(getRescue) {
    this.getRescue = getRescue;
    this.selected = null;
    const form = byId('call-form');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const formData = new FormData(form);
      const call = getRescue().addCall({ title: String(formData.get('title')), node: String(formData.get('node')),
        people: Number(formData.get('people')), priority: Number(formData.get('priority')) });
      if (!call) {
        byId('call-feedback').textContent = 'Confira o local, a descrição e o tamanho do grupo.';
        return;
      }
      form.reset();
      byId('call-feedback').textContent = call.id + ' registrado na fila.';
      this.selected = call.id;
      this.render();
      byId('mission-call')?.focus();
    });
    byId('call-node').replaceChildren(...getRescue().stadium.nodes.map(node => el('option', { value: node.id }, node.name)));
    byId('call-priority').replaceChildren(...priorities.map(([value, label]) => el('option', { value }, label)));
    byId('call-priority').value = '2';
    byId('call-priority').querySelector('[value="2"]').defaultSelected = true;
  }

  reset() {
    this.selected = null;
    byId('call-form').reset();
    byId('call-feedback').textContent = '';
  }

  render() {
    const rescue = this.getRescue();
    const calls = rescue.calls.values();
    const available = calls.filter(call => !rescue.teams.assignedTo(call.id));
    const picked = available.find(call => call.id === this.selected) ?? available[0];
    this.selected = picked?.id;
    this.renderAssignment(rescue, available, picked);
    byId('team-cards').replaceChildren(...rescue.teams.entries.map(team => this.teamCard(rescue, team, calls.find(call => call.id === team.call))));
  }

  renderAssignment(rescue, calls, picked) {
    const container = byId('assignment');
    if (!picked) {
      container.replaceChildren(el('p', { className: 'empty' }, 'Todos os chamados ativos já têm equipe designada.'));
      return;
    }
    const options = calls.map(call => [call.id, call.id + ' · ' + call.title + ' · ' + call.people + ' pessoas']);
    const select = selectOf(options, picked.id, event => {
      this.selected = event.target.value;
      this.render();
      byId('mission-call').focus();
    }, 'Chamado a designar');
    select.id = 'mission-call';
    const route = rescue.recommend(picked);
    const allowed = rescue.plan.done.has('move');
    const candidates = rescue.teams.candidates(picked, rescue.network);
    const short = !allowed ? 'Conclua “Liberar evacuação” na aba Operação para mobilizar equipes.' :
      !route ? 'Este chamado está sem rota de evacuação ou abrigo com vagas suficientes.' : '';
    const items = candidates.map(({ team, path }) => el('li', {},
      el('div', {}, el('strong', {}, team.name), el('p', { className: 'muted' }, (path.length - 1) + ' trechos até o chamado · capacidade ' + team.capacity)),
      el('button', { type: 'button', className: 'secondary', disabled: !allowed || !route, click: () => {
        if (!rescue.mobilize(team.id, picked)) return;
        this.render();
        byId('team-' + team.id).focus();
        announce(team.name + ' mobilizada para ' + picked.id + '.');
      } }, 'Mobilizar')));
    container.replaceChildren(el('div', { className: 'extended-body' },
      el('label', { className: 'field' }, 'Chamado a designar', select),
      ...(short ? [el('p', { className: 'muted' }, short)] : []),
      items.length ? el('ul', { className: 'team-options' }, items) :
        el('p', { className: 'muted' }, 'Nenhuma equipe disponível tem capacidade e acesso a esse local.')));
  }

  teamCard(rescue, team, call) {
    const { network } = rescue;
    const name = id => network.nodes.get(id).name;
    const action = (label, perform, disabled = false, primary = false) => el('button', {
      type: 'button', className: primary ? 'primary' : 'secondary', disabled, click: () => {
        const result = perform();
        if (!result) return;
        this.render();
        byId('team-' + team.id).focus();
        announce(team.name + ' · ' + label + '.');
      }
    }, label);
    const allowed = rescue.plan.done.has('move');
    const shelter = rescue.recommend(call);
    let description = 'Pode ser mobilizada para um chamado em aberto.';
    let route = [];
    let actions = [];
    if (team.phase === 'approaching') {
      route = rescue.teams.route(team, call.node, network);
      description = route.length ? call.id + ' · ' + call.title : 'Deslocamento bloqueado para ' + call.id + '.';
      actions = [action('Confirmar chegada', () => rescue.collect(team, call), !route.length || !allowed || !shelter, true),
        action('Cancelar mobilização', () => rescue.teams.cancel(team))];
    } else if (team.phase === 'transporting') {
      route = shelter?.path ?? [];
      description = route.length ? call.id + ' · ' + call.people + ' pessoas para ' + name(shelter.shelter.node) :
        'O grupo está com a equipe e aguarda rota para um abrigo com vagas.';
      actions = [action('Confirmar entrega', () => rescue.dispatch(call, team), !allowed || !route.length, true)];
    } else if (team.phase === 'returning') {
      route = rescue.teams.route(team, team.base, network);
      const group = network.groupOf.get(team.node);
      const mutual = group !== undefined && group === network.groupOf.get(team.base);
      description = route.length ? (mutual ? 'Base e abrigo têm acesso nos dois sentidos.' : 'Há rota à base em um único sentido.') :
        'O retorno à base está bloqueado. A equipe pode ficar disponível neste local.';
      actions = [action('Retornar à base', () => rescue.teams.release(team, network, true), !route.length),
        action('Disponibilizar aqui', () => rescue.teams.release(team, network, false))];
    }
    return el('article', { className: 'panel team-card' },
      el('div', { className: 'row spread' }, el('h3', { id: 'team-' + team.id, tabindex: '-1' }, team.name),
        el('span', { className: 'pill phase-' + team.phase }, phaseNames[team.phase])),
      el('p', { className: 'muted' }, name(team.node) + ' · capacidade ' + team.capacity),
      el('p', {}, description),
      ...(!allowed && call ? [el('p', { className: 'muted' }, 'Aguarda nova liberação no plano de evacuação.')] : []),
      ...(route.length ? [el('p', { className: 'route-line' }, route.map(name).join(' → ') + ' · ' + (route.length - 1) + ' trechos')] : []),
      ...(actions.length ? [el('div', { className: 'row wrap' }, actions)] : []));
  }
}
