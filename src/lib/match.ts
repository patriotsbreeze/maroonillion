/** Turns what a player typed into an answer, a "did you mean", or a miss. */
export type Matchable = { a: string; aliases?: string[] };

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ")
    .replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");

const squash = (s: string) => s.replace(/ /g, "");
const digits = (s: string) => s.replace(/\D/g, "");

/** Edit distance where swapping two neighbouring letters counts once. */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

export type Match =
  | { kind: "hit"; index: number }
  | { kind: "close"; index: number }
  /** The guess is part of several answers, such as a shared last name. */
  | { kind: "many" }
  | { kind: "miss" };

/** Words that say what kind of thing it is, not which one. */
const GENERIC = new Set("a an and at in of on the to university chicago uchicago street st avenue ave boulevard blvd road rd drive dr court ct place pl beach park house hall library building center centre cafe coffee shop dining commons market restaurant bar grill pizza station stop school college department program museum gallery garden tower society club team group dance company prize journal review magazine art arts studies john".split(" "));
const core = (s: string) => s.split(" ").filter((w) => !GENERIC.has(w));
const within = (small: string[], big: string[]) => small.length > 0 && small.every((w) => big.includes(w));

/** Cleaned-up names for each answer list, worked out once. The longest list has thousands of people. */
const cleaned = new WeakMap<Matchable[], string[][]>();
const keysOf = (answers: Matchable[]) => {
  let keys = cleaned.get(answers);
  if (!keys) cleaned.set(answers, keys = answers.map((x) => [x.a, ...(x.aliases ?? [])].map(norm)));
  return keys;
};

export function match(guess: string, answers: Matchable[], exact = false): Match {
  const g = norm(guess);
  if (!g) return { kind: "miss" };
  const gs = squash(g);
  const keys = keysOf(answers);

  let i = keys.findIndex((ks) => ks.includes(g));
  if (i < 0) i = keys.findIndex((ks) => ks.some((k) => squash(k) === gs));
  if (i >= 0) return { kind: "hit", index: i };

  if (exact) return { kind: "miss" };

  // Part of a name, or a name with the wrong kind of word after it: "cathey dining", "renee granville". Never a
  // silent hit, because the player may mean something else.
  const words = core(g);
  if (squash(words.join(" ")).length >= 4) {
    const same = keys.flatMap((ks, idx) => (ks.some((k) => core(k).join(" ") === words.join(" ")) ? [idx] : []));
    const whole = keys.flatMap((ks, idx) => (ks.some((k) => within(g.split(" "), k.split(" "))) ? [idx] : []));
    const part = same.length === 1 ? same : whole.length === 1 ? whole : same.length ? same : keys.flatMap((ks, idx) => (ks.some((k) => within(words, k.split(" ")) || (core(k).length > 1 && within(core(k), words))) ? [idx] : []));
    if (part.length === 1) return { kind: "close", index: part[0] };
    if (part.length > 1) return { kind: "many" };
  }

  // Typos. Numbers must match exactly: the 171 is not the 172.
  let best = Infinity, second = Infinity, at = -1, len = 0, near = "";
  keys.forEach((ks, idx) => {
    let d = Infinity, l = 0, n = "";
    for (const k of ks) {
      const s = squash(k);
      if (digits(s) !== digits(gs) || Math.abs(s.length - gs.length) > 3) continue;
      const x = distance(s, gs);
      if (x < d) { d = x; l = s.length; n = k; }
    }
    if (d < best) { second = best; best = d; at = idx; len = l; near = n; } else if (d < second) second = d;
  });
  if (at < 0 || best === second) return { kind: "miss" };
  // A changed short word is usually a different word: the lab school is not the law school. So is a changed first
  // letter: Way Back is not Payback. Ask instead.
  const a = g.split(" "), b = near.split(" "), off = a.length === b.length ? b.findIndex((w, j) => w !== a[j]) : -1;
  const other = (b.length > 1 && off >= 0 && b[off].length < 5) || near[0] !== g[0];
  if (best === 1 && len >= 6 && second > 2 && !other) return { kind: "hit", index: at };
  const slack = len >= 9 ? 3 : len >= 7 ? 2 : len >= 4 ? 1 : 0;
  return best <= slack ? { kind: "close", index: at } : { kind: "miss" };
}
