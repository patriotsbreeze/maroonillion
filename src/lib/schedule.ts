import { CATEGORIES, type Category } from "./rules";

/** Small seeded generator so that every server picks the same day. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled<T>(list: readonly T[], seed: number): T[] {
  const r = rng(seed), out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * One prompt from each category a day. Prompts run in file order, so a day can be planned by hand by
 * reordering the content files. When a category runs out it starts again, shifted a little per category
 * so that the second time round pairs prompts differently.
 */
export function promptsForDay(n: number, sizes: Record<Category, number>): { category: Category; index: number }[] {
  const order = n === 1 ? [...CATEGORIES] : shuffled(CATEGORIES, 1890 + n);
  return order.map((category) => {
    const size = sizes[category], i = n - 1, cycle = Math.floor(i / size);
    const shift = (cycle * (CATEGORIES.indexOf(category) % 4)) % size;
    return { category, index: (i + shift) % size };
  });
}
