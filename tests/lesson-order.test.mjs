import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLocalModule } from '../scripts/project-module.mjs';

const { shuffleRemaining, orderedCards } = loadLocalModule('lessonOrder');

test('Shuffling leaves graded and partially typed responses in place', () => {
  const items = Object.freeze(Array.from({ length: 20 }, (_, id) => ({ id })));
  for (let first = 0; first < items.length - 1; first++) {
    const next = shuffleRemaining(items, first);
    assert.deepEqual(next.slice(0, first), items.slice(0, first));
    assert.notEqual(next[first], items[first]);
    assert.deepEqual(next.slice().sort((a,b) => a.id - b.id), items);
  }
});

test('A shuffle of zero or one remaining item is a no-op', () => {
  assert.deepEqual(shuffleRemaining([]), []);
  assert.deepEqual(shuffleRemaining(['a']), ['a']);
  assert.deepEqual(shuffleRemaining(['a', 'b'], 1), ['a', 'b']);
  assert.deepEqual(shuffleRemaining(['a', 'b'], 2), ['a', 'b']);
  assert.deepEqual(shuffleRemaining(['a', 'b']), ['b', 'a']);
});

test('Restoring a shuffled deck keeps updated cards and appends new cards once', () => {
  const cards = [{id:'a'}, {id:'b', word:'日本'}, {id:'c'}];
  assert.deepEqual(orderedCards(cards, []), cards);
  assert.deepEqual(orderedCards(cards, ['b','old','b','a']), [cards[1], cards[0], cards[2]]);
});
