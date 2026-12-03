import { element as el } from './dom.js';

export function comparison(headers, rows) {
  return el('div', { className: 'table-scroll' }, el('table', { className: 'comparison' },
    el('thead', {}, el('tr', {}, headers.map(header => el('th', { scope: 'col' }, header)))),
    el('tbody', {}, rows.map(row => el('tr', {}, row.map((item, index) =>
      el(index ? 'td' : 'th', index ? {} : { scope: 'row' }, item)))))));
}

export function treeDiagram(title, root, keyLabel = String, visited = []) {
  const canvas = el('canvas', { width: 600, height: 265, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  const positions = new Map();
  const nodes = [];
  const keys = [];
  function collect(node, depth) {
    if (!node || depth >= 5) return;
    collect(node.left, depth + 1);
    positions.set(node, { index: nodes.length, y: 28 + depth * 51 });
    nodes.push(node);
    keys.push(keyLabel(node.key));
    collect(node.right, depth + 1);
  }
  collect(root, 0);
  const x = node => 30 + 540 * (positions.get(node).index + .5) / nodes.length;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#52687a';
  for (const node of nodes) for (const child of [node.left, node.right]) {
    if (!positions.has(child)) continue;
    ctx.beginPath();
    ctx.moveTo(x(node), positions.get(node).y);
    ctx.lineTo(x(child), positions.get(child).y);
    ctx.stroke();
  }
  const highlights = new Set(visited);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px monospace';
  for (const node of nodes) {
    const left = x(node);
    const { y } = positions.get(node);
    const label = keyLabel(node.key);
    const width = Math.max(28, ctx.measureText(label).width + 14);
    ctx.beginPath();
    ctx.roundRect(left - width / 2, y - 12, width, 24, 7);
    ctx.fillStyle = node.red ? '#692e43' : '#182837';
    ctx.strokeStyle = highlights.has(node.key) ? '#66e5c4' : node.red ? '#ee8797' : '#668298';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#edf4f7';
    ctx.fillText(label, left, y);
  }
  return el('section', { className: 'tree' }, el('h3', {}, title), canvas,
    el('p', { className: 'sr-only' }, 'Chaves desenhadas em ordem: ' + (keys.join(', ') || 'árvore vazia') + '.'));
}
