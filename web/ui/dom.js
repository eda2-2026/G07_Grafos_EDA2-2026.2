export const byId = id => document.getElementById(id);

export function element(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'className') node.className = value;
    else if (key === 'click') node.addEventListener('click', value);
    else if (key === 'change') node.addEventListener('change', value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  node.append(...children.flat());
  return node;
}

export function announce(text) {
  byId('announcement').textContent = text;
}

export function selectOf(options, selected, change, label) {
  const select = element('select', { change, 'aria-label': label }, options.map(([value, name]) =>
    element('option', { value }, name)));
  select.value = selected;
  return select;
}
