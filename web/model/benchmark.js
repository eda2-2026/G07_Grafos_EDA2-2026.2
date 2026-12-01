import { AVL } from '../algorithms/avl.js';
import { RedBlack } from '../algorithms/red-black.js';

export function treeHeight(node) {
  return node ? 1 + Math.max(treeHeight(node.left), treeHeight(node.right)) : 0;
}

export function benchmarkTrees(count, pattern, removeThird = false) {
  const keys = Array.from({ length: count }, (_, index) => index + 1);
  if (pattern === 'reverse') keys.reverse();
  if (pattern === 'shuffle') {
    let seed = 42;
    for (let i = keys.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [keys[i], keys[j]] = [keys[j], keys[i]];
    }
  }
  const trees = [new AVL(), new RedBlack()];
  return trees.map((tree, index) => {
    for (const key of keys) tree.set(key);
    const insertedRotations = tree.rotations;
    if (removeThird) for (const key of keys) if (key % 3 === 0) tree.delete(key);
    const target = Math.ceil(count / 2);
    const visited = index === 0 ? tree.range(target, target).visited : tree.lookup(target).visited;
    return { tree, height: treeHeight(tree.root), insertedRotations,
      removedRotations: tree.rotations - insertedRotations, visited, target };
  });
}
