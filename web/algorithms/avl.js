const height = node => node?.height ?? 0;
const size = node => node?.size ?? 0;
const balance = node => height(node.left) - height(node.right);

function update(node) {
  node.height = 1 + Math.max(height(node.left), height(node.right));
  node.size = 1 + size(node.left) + size(node.right);
  return node;
}

export class AVL {
  constructor(compare = (a, b) => a - b) {
    this.compare = compare;
    this.root = null;
    this.rotations = 0;
  }

  rotate(node, side) {
    const other = side === 'left' ? 'right' : 'left';
    const pivot = node[other];
    node[other] = pivot[side];
    pivot[side] = update(node);
    this.rotations++;
    return update(pivot);
  }

  repair(node) {
    update(node);
    if (balance(node) > 1) {
      if (balance(node.left) < 0) node.left = this.rotate(node.left, 'left');
      return this.rotate(node, 'right');
    }
    if (balance(node) < -1) {
      if (balance(node.right) > 0) node.right = this.rotate(node.right, 'right');
      return this.rotate(node, 'left');
    }
    return node;
  }

  set(key, value = key) {
    const insert = node => {
      if (!node) return { key, value, height: 1, size: 1, left: null, right: null };
      const order = this.compare(key, node.key);
      if (!order) {
        node.value = value;
        return node;
      }
      const side = order < 0 ? 'left' : 'right';
      node[side] = insert(node[side]);
      return this.repair(node);
    };
    this.root = insert(this.root);
  }

  delete(key) {
    const remove = (node, target) => {
      if (!node) return null;
      const order = this.compare(target, node.key);
      if (order < 0) node.left = remove(node.left, target);
      else if (order > 0) node.right = remove(node.right, target);
      else {
        if (!node.left || !node.right) return node.left ?? node.right;
        let successor = node.right;
        while (successor.left) successor = successor.left;
        node.key = successor.key;
        node.value = successor.value;
        node.right = remove(node.right, successor.key);
      }
      return this.repair(node);
    };
    this.root = remove(this.root, key);
  }

  range(min, max) {
    const items = [];
    const visited = [];
    const scan = node => {
      if (!node) return;
      visited.push(node.key);
      const lower = this.compare(node.key, min);
      const upper = this.compare(node.key, max);
      if (lower > 0) scan(node.left);
      if (lower >= 0 && upper <= 0) items.push(node.value);
      if (upper < 0) scan(node.right);
    };
    scan(this.root);
    return { items, visited };
  }

  select(index) {
    let node = this.root;
    while (node && index >= 0) {
      const leftSize = size(node.left);
      if (leftSize === index) return node.value;
      if (index < leftSize) node = node.left;
      else {
        index -= leftSize + 1;
        node = node.right;
      }
    }
    return undefined;
  }
}
