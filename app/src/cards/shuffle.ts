// An order that a writer's habits don't show in, and that stays the same for the same scenario.

/** FNV-1a, a small well-spread hash. */
function hash(text: string): number {
  let sum = 2166136261;
  for (let i = 0; i < text.length; i += 1) sum = Math.imul(sum ^ text.charCodeAt(i), 16777619);
  return sum >>> 0;
}

export const shuffled = <T extends { id: string }>(items: readonly T[], seed: string): T[] =>
  items
    .map((item) => ({ item, place: hash(`${item.id}/${seed}`) }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
