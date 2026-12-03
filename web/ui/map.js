import { element } from './dom.js';

const groupColors = ['#8fa7ff', '#66e5c4', '#ffd080', '#f1a7fa', '#80d7fb', '#efa78b', '#c0d981'];
export const groupColor = index => groupColors[index % groupColors.length];

function field(ctx) {
  ctx.fillStyle = '#0b151e';
  ctx.fillRect(0, 0, 32, 21);
  ctx.lineWidth = .025;
  ctx.strokeStyle = '#223445';
  ctx.beginPath();
  for (let x = 1; x < 32; x++) { ctx.moveTo(x, 0); ctx.lineTo(x, 21); }
  for (let y = 1; y < 21; y++) { ctx.moveTo(0, y); ctx.lineTo(32, y); }
  ctx.stroke();
  for (let inset = 0; inset < 4; inset++) {
    const offset = inset * .43;
    ctx.beginPath();
    ctx.roundRect(3.1 + offset, 3.25 + offset, 25.8 - offset * 2, 14.5 - offset * 2, 4 - offset);
    ctx.strokeStyle = inset ? '#293c4c' : '#3b4d5d';
    ctx.lineWidth = inset ? .05 : .1;
    ctx.stroke();
  }
  ctx.fillStyle = '#15312e';
  ctx.fillRect(9.3, 6.45, 13.4, 6.45);
  ctx.fillStyle = '#193934';
  for (let i = 0; i < 5; i++) ctx.fillRect(9.3 + i * 2.68, 6.45, 1.34, 6.45);
  ctx.strokeStyle = '#3e645c';
  ctx.lineWidth = .05;
  ctx.strokeRect(9.5, 6.65, 13, 6.05);
  ctx.strokeRect(9.5, 8.25, 1.8, 2.85);
  ctx.strokeRect(20.7, 8.25, 1.8, 2.85);
  ctx.beginPath();
  ctx.moveTo(16, 6.65);
  ctx.lineTo(16, 12.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, 9.67, 1.05, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWater(ctx, stadium, water, wave) {
  stadium.terrain.forEach((row, y) => row.forEach((height, x) => {
    if (height === null) {
      ctx.fillStyle = '#43556a';
      ctx.fillRect(x + .1, y + .1, .8, .8);
    }
    const distance = water.distance.get(y * row.length + x);
    if (distance === undefined || distance > wave) return;
    ctx.fillStyle = distance === wave ? '#287eafaa' : '#23649899';
    ctx.fillRect(x + .05, y + .05, .9, .9);
    ctx.fillStyle = '#74bbf070';
    ctx.fillRect(x + .17, y + .25, .35, .045);
  }));
  if (water.distance.size) {
    ctx.fillStyle = '#b9e2ff';
    ctx.font = '600 .52px monospace';
    ctx.fillText('INFILTRAÇÃO', 1, 20);
  }
}

function line(ctx, from, to, color, width, dashed, arrow = false) {
  const x = from.x + .5;
  const y = from.y + .5;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  ctx.setLineDash(dashed ? [.32, .23] : []);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y + dy);
  ctx.stroke();
  ctx.setLineDash([]);
  if (arrow) {
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x + dx * .62, y + dy * .62);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-.32, -.24);
    ctx.lineTo(.07, 0);
    ctx.lineTo(-.32, .24);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderMap(container, stadium, network, options = {}) {
  const { layer = 'routes', path = [], visited = [], onNode, selected, wave = Infinity } = options;
  const canvas = element('canvas', { width: 1280, height: 840, 'aria-hidden': 'true' });
  container.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(40, 40);
  field(ctx);
  drawWater(ctx, stadium, network.water, wave);
  const here = node => network.nodes.get(node);
  const bridgeKeys = new Set(network.bridges.map(pair => pair.toSorted().join()));
  const visitedSet = new Set(visited);
  for (const edge of network.edges) {
    const bridge = layer === 'bridges' && bridgeKeys.has([edge.from, edge.to].toSorted().join());
    const group = network.groupOf.get(edge.from);
    const internal = layer === 'groups' && group === network.groupOf.get(edge.to);
    const color = edge.closed ? '#ec7e90' : bridge ? '#ffd080' : internal ? groupColor(group) : '#66839b';
    line(ctx, here(edge.from), here(edge.to), color, bridge ? .16 : .085, edge.closed, !edge.twoWay);
  }
  for (let index = 1; index < path.length; index++) {
    line(ctx, here(path[index - 1]), here(path[index]), '#225d50', .46, false);
    line(ctx, here(path[index - 1]), here(path[index]), '#7bf3d0', .17, false, true);
  }
  for (const node of stadium.nodes) {
    const group = network.groupOf.get(node.id);
    const wet = network.flooded.has(node.id) && (!Number.isFinite(wave) || network.water.distance.get(node.y * 32 + node.x) <= wave);
    const attrs = { className: 'map-node ' + (node.type === 'shelter' ? 'shelter ' : '') + (wet ? 'wet' : ''),
      title: node.name + (wet ? ' · Alagado' : '') };
    if (onNode) Object.assign(attrs, { type: 'button', 'data-map-node': node.id,
      'aria-label': node.id + ' · ' + attrs.title, 'aria-pressed': String(selected === node.id), click: () => onNode(node) });
    else attrs['aria-hidden'] = 'true';
    const marker = element(onNode ? 'button' : 'span', attrs, node.id);
    marker.style.setProperty('--x', ((node.x + .5) * 100 / 32) + '%');
    marker.style.setProperty('--y', ((node.y + .5) * 100 / 21) + '%');
    if (layer === 'groups' && group !== undefined) marker.style.setProperty('--node', groupColor(group));
    if (visitedSet.has(node.id)) marker.style.setProperty('background', '#22594f');
    container.append(marker);
  }
}
