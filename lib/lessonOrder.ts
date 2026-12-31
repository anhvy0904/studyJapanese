// Shuffle a copy. A learner who presses shuffle should see a different next
// item whenever at least two items are still available.
export function shuffleRemaining<T>(items: readonly T[], start = 0): T[] {
  const next = [...items];
  if (start < 0 || start >= next.length - 1) return next;
  for (let i = next.length - 1; i > start; i--) {
    const j = start + Math.floor(Math.random() * (i - start + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  if (next[start] === items[start]) {
    const j = start + 1 + Math.floor(Math.random() * (next.length - start - 1));
    [next[start], next[j]] = [next[j], next[start]];
  }
  return next;
}

// Restore by ID so changing a lesson cannot restore stale text or duplicate cards.
export function orderedCards<T extends { id: string }>(cards: T[], order: string[]) {
  if (!order.length) return cards;
  const remaining = new Map(cards.map(card => [card.id, card]));
  const sorted: T[] = [];
  for (const id of order) {
    const card = remaining.get(id);
    if (card) sorted.push(card);
    remaining.delete(id);
  }
  return [...sorted, ...Array.from(remaining.values())];
}
