import "server-only";
import fs from "node:fs";
import path from "node:path";
import { LOCAL } from "./env";
import { DynamoStore } from "./dynamo";

export type RunRow = {
  id: string; day: number; player_id: string; name: string | null; house: string | null;
  score: number; finished_at: string | null;
};
export type PickRow = {
  run_id: string; idx: number; prompt_id: string; started_at: string;
  answer: string | null; points: number | null; answered_at: string | null;
};
export type BoardRow = { name: string; house: string | null; score: number };
export type HouseRow = { house: string; players: number; average: number };

/** One player's run on one day. The id tells a run apart from another attempt by the same player. */
export type RunKey = { id: string; day: number; player: string };

export interface Store {
  /** Creates today's run, or returns the one this player already has. */
  openRun(run: RunKey): Promise<{ run: RunRow; picks: PickRow[] }>;
  /** First call wins, so asking for a prompt twice never restarts its clock. */
  startPick(run: RunKey, idx: number, prompt: string, now: number): Promise<number>;
  /** First answer wins. Returns what is on record. */
  lockPick(run: RunKey, idx: number, answer: string | null, points: number, now: number): Promise<{ answer: string | null; points: number }>;
  /** First call wins, name included, so a name taken off the board stays off. */
  finish(run: RunKey, name: string | null, house: string | null, now: number): Promise<number>;
  tally(prompt: string): Promise<Record<string, number>>;
  board(day: number): Promise<{ top: BoardRow[]; players: number; houses: HouseRow[] }>;
  rank(day: number, score: number): Promise<{ above: number; players: number }>;
  /** A guess that a player says should have counted. */
  report(prompt: string, guess: string): Promise<void>;
}

export type Finished = { name: string | null; house: string | null; score: number; at: string };
/** The board for a day, worked out from everyone who finished. */
export function standings(done: Finished[]) {
  const by = new Map<string, number[]>();
  for (const r of done) if (r.house) by.set(r.house, [...(by.get(r.house) ?? []), r.score]);
  return {
    top: done.filter((r) => r.name).sort((a, b) => b.score - a.score || a.at.localeCompare(b.at)).slice(0, 20)
      .map((r) => ({ name: r.name!, house: r.house, score: r.score })),
    players: done.length,
    houses: [...by].filter(([, s]) => s.length >= 3)
      .map(([house, s]) => ({ house, players: s.length, average: Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 }))
      .sort((a, b) => b.average - a.average || b.players - a.players),
  };
}

/** For local development and tests: the same behaviour, kept in memory and written to .data/. */
export class FileStore implements Store {
  private runs: RunRow[] = [];
  private picks: PickRow[] = [];
  private reports: Record<string, number> = {};
  constructor(private file: string | null) {
    if (file && fs.existsSync(file)) Object.assign(this, JSON.parse(fs.readFileSync(file, "utf8")));
  }
  private save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify({ runs: this.runs, picks: this.picks, reports: this.reports }));
  }
  async openRun({ id, day, player }: RunKey) {
    let run = this.runs.find((r) => r.day === day && r.player_id === player);
    if (!run) { run = { id, day, player_id: player, name: null, house: null, score: 0, finished_at: null }; this.runs.push(run); this.save(); }
    return { run, picks: this.picks.filter((p) => p.run_id === run.id).sort((a, b) => a.idx - b.idx) };
  }
  async startPick({ id: run }: RunKey, idx: number, prompt: string, now: number) {
    let p = this.picks.find((x) => x.run_id === run && x.idx === idx);
    if (!p) { p = { run_id: run, idx, prompt_id: prompt, started_at: new Date(now).toISOString(), answer: null, points: null, answered_at: null }; this.picks.push(p); this.save(); }
    return Date.parse(p.started_at);
  }
  async lockPick({ id: run }: RunKey, idx: number, answer: string | null, points: number, now: number) {
    const p = this.picks.find((x) => x.run_id === run && x.idx === idx);
    if (!p) throw new Error("no such pick");
    if (!p.answered_at) { p.answer = answer; p.points = points; p.answered_at = new Date(now).toISOString(); this.save(); }
    return { answer: p.answer, points: p.points ?? 0 };
  }
  async finish({ id: run }: RunKey, name: string | null, house: string | null, now: number) {
    const r = this.runs.find((x) => x.id === run);
    if (!r) throw new Error("no such run");
    if (!r.finished_at) { r.score = this.picks.filter((p) => p.run_id === run).reduce((s, p) => s + (p.points ?? 0), 0); r.finished_at = new Date(now).toISOString(); r.name = name; r.house = house; this.save(); }
    return r.score;
  }
  async tally(prompt: string) {
    const out: Record<string, number> = {};
    for (const p of this.picks) if (p.prompt_id === prompt && p.answered_at) out[p.answer ?? ""] = (out[p.answer ?? ""] ?? 0) + 1;
    return out;
  }
  async board(day: number) {
    return standings(this.runs.filter((r) => r.day === day && r.finished_at).map((r) => ({ ...r, at: r.finished_at! })));
  }
  async rank(day: number, score: number) {
    const done = this.runs.filter((r) => r.day === day && r.finished_at);
    return { above: done.filter((r) => r.score > score).length, players: done.length };
  }
  async report(prompt: string, guess: string) { const k = `${prompt}: ${guess}`; this.reports[k] = (this.reports[k] ?? 0) + 1; this.save(); }
}

const g = globalThis as { __store?: Store | null };
/** Null means there is no database. The game still plays; there is just no leaderboard. */
export function store(): Store | null {
  if (g.__store !== undefined) return g.__store;
  if (process.env.TABLE) return (g.__store = new DynamoStore(process.env.TABLE));
  return (g.__store = LOCAL ? new FileStore(path.join(process.cwd(), ".data", "db.json")) : null);
}
/** Runs a database call, and carries on without it if it fails or stalls. */
export async function soft<T>(work: (s: Store) => Promise<T>, fallback: T, ms = 2500): Promise<T> {
  try {
    const s = store();
    if (!s) return fallback;
    return await Promise.race([work(s), new Promise<never>((_, no) => setTimeout(() => no(new Error("database timeout")), ms))]);
  } catch (e) { console.error("[store]", (e as Error).message); return fallback; }
}
