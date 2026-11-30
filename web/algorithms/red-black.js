const red = node => node?.red === true;

// Árvore vermelha e preta inclinada à esquerda (LLRB).
export class RedBlack {
  constructor(compare = (a, b) => a - b) {
    this.compare = compare;
    this.root = null;
    this.rotations = 0;
    this.flips = 0;
  }

  rotate(node, side) {
    const other = side === 'left' ? 'right' : 'left';
    const pivot = node[other];
    node[other] = pivot[side];
    pivot[side] = node;
    pivot.red = node.red;
    node.red = true;
    this.rotations++;
    return pivot;
  }

  flip(node) {
    node.red = !node.red;
    node.left.red = !node.left.red;
    node.right.red = !node.right.red;
    this.flips++;
  }

  repair(node) {
    if (red(node.right) && !red(node.left)) node = this.rotate(node, 'left');
    if (red(node.left) && red(node.left.left)) node = this.rotate(node, 'right');
    if (red(node.left) && red(node.right)) this.flip(node);
    return node;
  }

  set(key, value = key) {
    const insert = node => {
      if (!node) return { key, value, red: true, left: null, right: null };
      const order = this.compare(key, node.key);
      if (order < 0) node.left = insert(node.left);
      else if (order > 0) node.right = insert(node.right);
      else node.value = value;
      return this.repair(node);
    };
    this.root = insert(this.root);
    this.root.red = false;
  }

  moveRedLeft(node) {
    this.flip(node);
    if (red(node.right.left)) {
      node.right = this.rotate(node.right, 'right');
      node = this.rotate(node, 'left');
      this.flip(node);
    }
    return node;
  }

  moveRedRight(node) {
    this.flip(node);
    if (red(node.left.left)) {
      node = this.rotate(node, 'right');
      this.flip(node);
    }
    return node;
  }

  deleteMin(node) {
    if (!node.left) return null;
    if (!red(node.left) && !red(node.left.left)) node = this.moveRedLeft(node);
    node.left = this.deleteMin(node.left);
    return this.repair(node);
  }

  lookup(key) {
    const visited = [];
    let node = this.root;
    while (node) {
      visited.push(node.key);
      const order = this.compare(key, node.key);
      if (!order) return { node, visited };
      node = order < 0 ? node.left : node.right;
    }
    return { node: null, visited };
  }

  delete(key) {
    if (!this.lookup(key).node) return;
    const remove = node => {
      if (this.compare(key, node.key) < 0) {
        if (!red(node.left) && !red(node.left.left)) node = this.moveRedLeft(node);
        node.left = remove(node.left);
      } else {
        if (red(node.left)) node = this.rotate(node, 'right');
        if (!this.compare(key, node.key) && !node.right) return null;
        if (!red(node.right) && !red(node.right.left)) node = this.moveRedRight(node);
        if (!this.compare(key, node.key)) {
          let successor = node.right;
          while (successor.left) successor = successor.left;
          node.key = successor.key;
          node.value = successor.value;
          node.right = this.deleteMin(node.right);
        } else node.right = remove(node.right);
      }
      return this.repair(node);
    };
    if (!red(this.root.left) && !red(this.root.right)) this.root.red = true;
    this.root = remove(this.root);
    if (this.root) this.root.red = false;
  }

  values() {
    const values = [];
    function traverse(node) {
      if (!node) return;
      traverse(node.left);
      values.push(node.value);
      traverse(node.right);
    }
    traverse(this.root);
    return values;
  }
}
