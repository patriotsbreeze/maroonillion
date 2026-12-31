/** Turns what a player typed into an answer, a "did you mean", or a miss. */
export type Matchable = { a: string; aliases?: string[] };

/** Lowercase words with single spaces: most names, and nothing for `norm` to clean. */
const PLAIN = /^[a-z0-9]+(?: [a-z0-9]+)*$/;
export const norm = (s: string) => {
  const low = s.toLowerCase();
  return (PLAIN.test(low) ? low : low.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ")
    .replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim()).replace(/^the /, "");
};

/** Edit distance where swapping two neighbouring letters counts once. */
export function distance(a: string, b: string): number {
  return near(codes(a), 0, a.length, codes(b), 0, b.length, Math.max(a.length, b.length));
}
const codes = (s: string) => Uint16Array.from(s, (_, i) => s.charCodeAt(i));

/**
 * The same edit distance, or `max + 1` as soon as it must be above `max`. Only cells within `max` of the diagonal
 * can be part of an answer, so only those are worked out. Rows are kept three deep for the swapped letters.
 */
let rows = [new Int32Array(128), new Int32Array(128), new Int32Array(128)];
function near(a: ArrayLike<number>, ao: number, al: number, b: ArrayLike<number>, bo: number, bl: number, max: number): number {
  const over = max + 1;
  if (al - bl > max || bl - al > max) return over;
  if (rows[0].length < bl + 2) rows = rows.map(() => new Int32Array(bl + 64));
  let before = rows[0], prev = rows[1], row = rows[2];
  for (let j = 0; j <= bl && j <= over; j++) prev[j] = j;
  for (let i = 1; i <= al; i++) {
    const from = i > max ? i - max : 1, to = i + max < bl ? i + max : bl, c = a[ao + i - 1], c1 = i > 1 ? a[ao + i - 2] : -1;
    let low = row[from - 1] = from === 1 ? i : over;
    for (let j = from; j <= to; j++) {
      const e = b[bo + j - 1];
      let d = prev[j - 1] + (c === e ? 0 : 1);
      // The cell above the last one in a row is outside the previous row's band.
      if (j < i + max && prev[j] + 1 < d) d = prev[j] + 1;
      if (row[j - 1] + 1 < d) d = row[j - 1] + 1;
      if (j > 1 && c1 === e && c === b[bo + j - 2] && before[j - 2] + 1 < d) d = before[j - 2] + 1;
      row[j] = d;
      if (d < low) low = d;
    }
    if (low > max) return over;
    const t = before; before = prev; prev = row; row = t;
  }
  return prev[bl] > max ? over : prev[bl];
}

export type Match =
  | { kind: "hit"; index: number }
  | { kind: "close"; index: number }
  /** The guess is part of several answers, such as a shared last name. */
  | { kind: "many" }
  | { kind: "miss" };

/** Words that say what kind of thing it is, not which one. */
const GENERIC = new Set("a an and at in of on the to university chicago uchicago street st avenue ave boulevard blvd road rd drive dr court ct place pl beach park house hall library building center centre cafe coffee shop dining commons market restaurant bar grill pizza station stop school college department program museum gallery garden tower society club team group dance company prize journal review magazine art arts studies john".split(" "));

/**
 * An answer list, worked out once so that a guess touches few of its names. The longest list has thousands of people.
 * A "key" is one cleaned-up name or alias, numbered in list order. "By length" arrays hold the keys again, shortest
 * first, because a typo can only be a name of about the same length.
 */
type Index = {
  /** Which answer each key belongs to. */
  answer: Int32Array;
  words: Map<string, number>; generic: Uint8Array; wordSize: Int32Array;
  /** The words of key k are said[saidAt[k] .. saidAt[k + 1]]. */
  said: Int32Array; saidAt: Int32Array;
  /** The keys that have word w are has[hasAt[w] .. hasAt[w + 1]]. */
  has: Int32Array; hasAt: Int32Array;
  /** By length: the key, its letters without spaces, which letters it has as bits, and its digits as a number from `digits`. */
  key: Int32Array; text: Uint8Array; textAt: Int32Array; letters: Int32Array; digit: Int32Array;
  digits: Map<string, number>;
  /** Names with n letters are lengthAt[n] .. lengthAt[n + 1] in the "by length" arrays. */
  lengthAt: Int32Array; longest: number;
};

const onlyDigits = (s: string) => s.replace(/\D/g, "");
const number = (map: Map<string, number>, s: string) => {
  let n = map.get(s);
  if (n === undefined) map.set(s, n = map.size);
  return n;
};
/** Running totals: where each group starts when `count[n]` things go into group n. */
const starts = (count: Int32Array) => {
  const at = new Int32Array(count.length + 1);
  for (let n = 0; n < count.length; n++) at[n + 1] = at[n] + count[n];
  return at;
};

function build(answers: Matchable[]): Index {
  const names: string[] = [], owner: number[] = [], spoken: number[] = [], spokenAt = [0];
  const words = new Map<string, number>(), digits = new Map<string, number>();
  let longest = 0, letterCount = 0;
  answers.forEach((x, i) => {
    const first = names.length;
    for (let j = -1; j < (x.aliases?.length ?? 0); j++) {
      const k = norm(j < 0 ? x.a : x.aliases![j]);
      if (names.indexOf(k, first) >= 0) continue;
      const parts = k.split(" "), size = k.length - parts.length + 1;
      names.push(k); owner.push(i);
      for (const w of parts) spoken.push(number(words, w));
      spokenAt.push(spoken.length);
      longest = Math.max(longest, size); letterCount += size;
    }
  });
  const n = names.length, said = Int32Array.from(spoken), saidAt = Int32Array.from(spokenAt);

  const uses = new Int32Array(words.size);
  for (const w of said) uses[w]++;
  const hasAt = starts(uses), has = new Int32Array(said.length), fill = hasAt.slice();
  for (let k = 0; k < n; k++) for (let j = saidAt[k]; j < saidAt[k + 1]; j++) has[fill[said[j]]++] = k;

  const size = (k: number) => names[k].length - (saidAt[k + 1] - saidAt[k]) + 1;
  const sizes = new Int32Array(longest + 1);
  for (let k = 0; k < n; k++) sizes[size(k)]++;
  const lengthAt = starts(sizes), next = lengthAt.slice(), key = new Int32Array(n);
  for (let k = 0; k < n; k++) key[next[size(k)]++] = k;

  const text = new Uint8Array(letterCount), textAt = new Int32Array(n + 1), letters = new Int32Array(n), digit = new Int32Array(n);
  for (let e = 0, at = 0; e < n; e++) {
    const k = names[key[e]];
    let bits = 0, numbers = "";
    for (let j = 0; j < k.length; j++) {
      const c = k.charCodeAt(j);
      if (c === 32) continue;
      text[at++] = c;
      if (c >= 97) bits |= 1 << (c - 97); else numbers += k[j];
    }
    textAt[e + 1] = at; letters[e] = bits; digit[e] = number(digits, numbers);
  }
  const generic = new Uint8Array(words.size);
  const wordSize = Int32Array.from(words.keys(), (w) => w.length);
  for (const w of GENERIC) { const id = words.get(w); if (id !== undefined) generic[id] = 1; }
  return { answer: Int32Array.from(owner), words, generic, wordSize, said, saidAt, has, hasAt, key, text, textAt, letters, digit, digits, lengthAt, longest };
}

const built = new WeakMap<Matchable[], Index>();
/** Call early to have the list ready before the first guess. */
export const prepare = (answers: Matchable[]) => {
  let x = built.get(answers);
  if (!x) built.set(answers, x = build(answers));
  return x;
};

const MISS = -1, MANY = -2;
/** Adds an answer to "none yet", "just this one" or "many". */
const also = (found: number, i: number) => (found === MISS || found === i ? i : MANY);

/** The one answer that shares its words with the guess, or MISS or MANY. `said` are the guess's words, -1 when no answer has it. */
function byWords(x: Index, all: number[], own: number[]): number {
  const { answer, said, saidAt, has, hasAt, generic } = x;
  const inKey = (w: number, k: number) => {
    for (let j = saidAt[k]; j < saidAt[k + 1]; j++) if (said[j] === w) return true;
    return false;
  };
  let same = MISS, whole = MISS, part = MISS;
  if (!own.includes(-1)) {
    // Every kind of match but the last needs all of the guess's own words, so start from the rarest.
    const rare = own.reduce((r, w) => (hasAt[w + 1] - hasAt[w] < hasAt[r + 1] - hasAt[r] ? w : r));
    for (let h = hasAt[rare]; h < hasAt[rare + 1]; h++) {
      const k = has[h], i = answer[k];
      if (!own.every((w) => inKey(w, k))) continue;
      part = also(part, i);
      if (whole !== MANY && all.every((w) => inKey(w, k))) whole = also(whole, i);
      if (same !== MANY) {
        let n = 0;
        for (let j = saidAt[k]; j < saidAt[k + 1]; j++) if (!generic[said[j]]) n = n >= 0 && said[j] === own[n] ? n + 1 : -1;
        if (n === own.length) same = also(same, i);
      }
    }
  }
  if (same >= 0) return same;
  if (whole >= 0) return whole;
  if (same === MANY || part === MANY) return MANY;
  // Names of two or more words of their own that are all in the guess.
  for (let o = 0; o < own.length; o++) {
    const w = own[o];
    if (w < 0 || own.indexOf(w) < o) continue;
    for (let h = hasAt[w]; h < hasAt[w + 1]; h++) {
      const k = has[h];
      let n = 0;
      for (let j = saidAt[k]; j < saidAt[k + 1]; j++) if (!generic[said[j]]) { if (own.includes(said[j])) n++; else { n = 0; break; } }
      if (n > 1 && (part = also(part, answer[k])) === MANY) return MANY;
    }
  }
  return part;
}

export function match(guess: string, answers: Matchable[], exact = false): Match {
  const g = norm(guess);
  if (!g) return { kind: "miss" };
  const x = prepare(answers), { answer, said, saidAt, key, text, textAt, letters, digit, lengthAt, longest } = x;
  const a = g.split(" "), gs = a.join(""), size = gs.length;
  const all = a.map((w) => x.words.get(w) ?? -1);
  const mine = new Uint8Array(size);
  let bits = 0;
  for (let j = 0; j < size; j++) { const c = mine[j] = gs.charCodeAt(j); if (c >= 97) bits |= 1 << (c - 97); }
  const numbers = x.digits.get(onlyDigits(gs)) ?? -1;

  // The same letters. The same spaces too comes first, then the earliest answer.
  if (size <= longest && numbers >= 0) {
    let loose = -1, tight = -1;
    for (let e = lengthAt[size]; e < lengthAt[size + 1]; e++) {
      if (letters[e] !== bits || digit[e] !== numbers) continue;
      let j = 0;
      for (let t = textAt[e]; j < size && text[t] === mine[j]; t++) j++;
      if (j < size) continue;
      const k = key[e], from = saidAt[k];
      if (loose < 0) loose = answer[k];
      if (saidAt[k + 1] - from === all.length && all.every((w, n) => w === said[from + n])) { tight = answer[k]; break; }
    }
    if (loose >= 0) return { kind: "hit", index: tight >= 0 ? tight : loose };
  }

  if (exact) return { kind: "miss" };

  // Part of a name, or a name with the wrong kind of word after it: "cathey dining", "renee granville". Never a
  // silent hit, because the player may mean something else.
  const own = a.filter((w) => !GENERIC.has(w));
  if (own.reduce((n, w) => n + w.length, 0) >= 4) {
    const i = byWords(x, all, all.filter((_, n) => !GENERIC.has(a[n])));
    if (i >= 0) return { kind: "close", index: i };
    if (i === MANY) return { kind: "many" };
  }

  // Typos. Numbers must match exactly: the 171 is not the 172.
  if (numbers < 0) return { kind: "miss" };
  // `best` and `second` are the distances of the two nearest answers, each by its nearest name. `max` is the largest
  // distance that can still change the result. It starts at the most slack that a name near this length can get.
  let best = 99, second = 99, at = -1, by = -1, max = size >= 6 ? 3 : size >= 5 ? 2 : size >= 3 ? 1 : 0;
  for (let step = 1; step <= 7; step++) {
    const off = step >> 1, n = step & 1 ? size - off : size + off; // the same length first, then 1, 2 and 3 away
    if (off > max) break;
    if (n < 0 || n > longest) continue;
    for (let e = lengthAt[n]; e < lengthAt[n + 1]; e++) {
      // Each edit adds at most one new letter and loses at most one.
      let more = letters[e] & ~bits, less = bits & ~letters[e];
      for (let m = 0; m < max; m++) { more &= more - 1; less &= less - 1; }
      if ((more | less) !== 0 || digit[e] !== numbers) continue;
      const d = near(mine, 0, size, text, textAt[e], n, max);
      if (d > max) continue;
      const i = answer[key[e]];
      if (i === at) {
        if (d < best || (d === best && key[e] < key[by])) { best = d; by = e; }
      } else if (d < best) { second = best; best = d; at = i; by = e; } else if (d < second) second = d;
      if (second === 1) return { kind: "miss" };
      max = second === best ? best - 1 : best === 1 ? (second === 2 ? 1 : 2) : best < max ? best : max;
    }
  }
  if (at < 0 || best === second) return { kind: "miss" };
  // A changed short word is usually a different word: the lab school is not the law school. So is a changed first
  // letter: Way Back is not Payback. Ask instead.
  const len = textAt[by + 1] - textAt[by], from = saidAt[key[by]], count = saidAt[key[by] + 1] - from;
  const off = all.length === count ? all.findIndex((w, j) => w !== said[from + j]) : -1;
  const other = (count > 1 && off >= 0 && x.wordSize[said[from + off]] < 5) || text[textAt[by]] !== mine[0];
  if (best === 1 && len >= 6 && second > 2 && !other) return { kind: "hit", index: at };
  const slack = len >= 9 ? 3 : len >= 7 ? 2 : len >= 4 ? 1 : 0;
  return best <= slack ? { kind: "close", index: at } : { kind: "miss" };
}
