/** Everything about a player lives in their own browser. */
export type SavedPick = { prompt: string; answer: string | null; points: number; best?: string | null };
export type SavedDay = { score: number; picks: SavedPick[]; ranked: boolean; at: number };
export type Save = {
  player: string; name: string; house: string; muted: boolean; seenHelp: boolean;
  days: Record<string, SavedDay>;
  live: { token: string; day: number; mode: "daily" | "archive"; picks: SavedPick[] } | null;
  /** Finished runs that the board has not confirmed yet. They are sent again until it has. */
  owed: Owed[];
  /** The finished day 0 run, until its player has said what they thought of it. */
  day0?: string;
};
export type Owed = { token: string; day: number; name: string; house: string };
let space = "live";
let unsaved = false; // the last write failed, so memory is newer than storage
/** Returns true if the space changed and the save has to be loaded again. */
export function setSpace(to: "live" | "preview"): boolean { const changed = to !== space; space = to; if (changed) unsaved = false; return changed; }
const key = () => (space === "live" ? "maroonillion:v1" : "maroonillion:preview");
const blank = (): Save => ({
  player: globalThis.crypto?.randomUUID?.() ?? `p-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
  name: "", house: "", muted: false, seenHelp: false, days: {}, live: null, owed: [],
});
/** A day that counted is never replaced by one that did not. */
const mergeDays = (a: Save["days"], b: Save["days"]) => {
  const out = { ...a, ...b };
  for (const d in a) if (a[d].ranked && !out[d].ranked) out[d] = a[d];
  return out;
};
/** Writes down a finished daily run. The first one counts. Hearing about the same one again only fills in what it lacked. */
export function record(days: Save["days"], day: number, score: number, picks: SavedPick[]): Save["days"] {
  const was = days[day]?.ranked ? days[day] : null;
  if (was?.picks.some((p, i) => p.answer !== picks[i]?.answer)) return days;
  return { ...days, [day]: { score, picks, ranked: true, at: was?.at ?? Date.now() } };
}
/** What is in storage, plus anything only this tab knows. Other tabs may have written since we last looked. */
export function load(mine?: Save | null): Save {
  let s: Save | null = null;
  try { const x = JSON.parse(localStorage.getItem(key()) || "null"); if (x?.player) s = { ...blank(), ...x, days: x.days ?? {}, owed: Array.isArray(x.owed) ? x.owed : [] }; } catch { /* blocked */ }
  if (mine && (!s || unsaved)) return mine;
  if (s) return mine ? { ...s, days: mergeDays(mine.days, s.days) } : s;
  s = blank(); store(s); return s;
}
export function store(s: Save) { try { localStorage.setItem(key(), JSON.stringify(s)); unsaved = false; } catch { unsaved = true; /* full or blocked */ } }
/** Applies a change to the newest copy, so that an old tab cannot wipe days played in another one. */
export function change(mine: Save, f: (s: Save) => Save): Save { const n = f(load(mine)); store(n); return n; }
export const isOurs = (k: string | null) => k === null || k === key();

export type Stats = { played: number; streak: number; longest: number; best: number; average: number; tiers: Record<string, number> };
/** Only runs played on their own day count, so replays from the archive cannot build a streak. */
export function stats(s: Save, today: number): Stats {
  const ranked = Object.entries(s.days).filter(([, d]) => d.ranked).map(([n, d]) => ({ n: Number(n), d })).sort((a, b) => a.n - b.n);
  const tiers: Record<string, number> = { 100: 0, 85: 0, 60: 0, 30: 0, 10: 0, 0: 0 };
  let longest = 0, run = 0, prev = -9;
  for (const { n, d } of ranked) {
    run = n === prev + 1 ? run + 1 : 1; prev = n; longest = Math.max(longest, run);
    for (const p of d.picks) tiers[p.points] = (tiers[p.points] ?? 0) + 1;
  }
  const scores = ranked.map((r) => r.d.score);
  return {
    played: scores.length, streak: prev >= today - 1 ? run : 0, longest, best: Math.max(0, ...scores),
    average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0, tiers,
  };
}
