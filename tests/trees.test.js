import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVL } from '../web/algorithms/avl.js';
import { RedBlack } from '../web/algorithms/red-black.js';
import { benchmarkTrees } from '../web/model/benchmark.js';

function avl(node, min = -Infinity, max = Infinity) {
  if (!node) return { size: 0, height: 0 };
  assert.ok(min < node.key && node.key < max);
  const left = avl(node.left, min, node.key);
  const right = avl(node.right, node.key, max);
  assert.ok(Math.abs(left.height - right.height) <= 1);
  assert.equal(node.height, 1 + Math.max(left.height, right.height));
  assert.equal(node.size, 1 + left.size + right.size);
  return node;
}

function blackHeight(node, min = -Infinity, max = Infinity) {
  if (!node) return 1;
  assert.ok(min < node.key && node.key < max);
  assert.notEqual(node.right?.red, true);
  if (node.red) assert.notEqual(node.left?.red, true);
  const left = blackHeight(node.left, min, node.key);
  assert.equal(left, blackHeight(node.right, node.key, max));
  return left + Number(!node.red);
}

test('AVL and LLRB retain their invariants over 3,000 mixed updates', () => {
  const first = new AVL();
  const second = new RedBlack();
  const oracle = new Map();
  let state = 16899;
  for (let i = 0; i < 3000; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const key = (state >>> 9) % 183;
    if (state & 1) {
      first.set(key, i);
      second.set(key, i);
      oracle.set(key, i);
    } else {
      first.delete(key);
      second.delete(key);
      oracle.delete(key);
    }
    const sorted = [...oracle].sort((a, b) => a[0] - b[0]);
    const values = sorted.map(([, value]) => value);
    avl(first.root);
    assert.notEqual(second.root?.red, true);
    blackHeight(second.root);
    assert.deepEqual(first.range(-Infinity, Infinity).items, values);
    assert.deepEqual(second.values(), values);
    assert.deepEqual(first.range(42, 60).items, sorted.filter(([item]) => item >= 42 && item <= 60).map(([, value]) => value));
    const midpoint = Math.floor(values.length / 2);
    assert.equal(first.select(midpoint), values[midpoint]);
  }
});

test('benchmark runs the same operations for the compared trees', () => {
  for (const order of ['ordered', 'reverse', 'shuffle']) {
    const [first, second] = benchmarkTrees(4096, order, true);
    assert.deepEqual(first.tree.range(-Infinity, Infinity).items, second.tree.values());
    assert.ok(first.height < 20 && second.height < 30);
    assert.equal(second.tree.lookup(3).node, null);
    assert.equal(second.tree.lookup(4).node.value, 4);
  }
});
