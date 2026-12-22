import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LOCAL } from "./env";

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

export interface Store {
  /** Creates today's run, or returns the one this player already has. */
  openRun(id: string, day: number, player: string): Promise<{ run: RunRow; picks: PickRow[] }>;
  /** First call wins, so asking for a prompt twice never restarts its clock. */
  startPick(run: string, idx: number, prompt: string, now: number): Promise<number>;
  /** First answer wins. Returns what is on record. */
  lockPick(run: string, idx: number, answer: string | null, points: number, now: number): Promise<{ answer: string | null; points: number }>;
  /** First call wins, name included, so a name taken off the board in Supabase stays off. */
  finish(run: string, name: string | null, house: string | null, now: number): Promise<number>;
  tally(prompt: string): Promise<Record<string, number>>;
  board(day: number): Promise<{ top: BoardRow[]; players: number; houses: HouseRow[] }>;
  rank(day: number, score: number): Promise<{ above: number; players: number }>;
  /** A guess that a player says should have counted. */
  report(prompt: string, guess: string): Promise<void>;
}

const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  async openRun(id: string, day: number, player: string) {
    must(await this.db.from("runs").upsert({ id, day, player_id: player }, { onConflict: "day,player_id", ignoreDuplicates: true }));
    const run = must(await this.db.from("runs").select("*").eq("day", day).eq("player_id", player).single()) as RunRow;
    const picks = must(await this.db.from("picks").select("*").eq("run_id", run.id).order("idx")) as PickRow[];
    return { run, picks };
  }
  async startPick(run: string, idx: number, prompt: string, now: number) {
    must(await this.db.from("picks").upsert({ run_id: run, idx, prompt_id: prompt, started_at: new Date(now).toISOString() },
      { onConflict: "run_id,idx", ignoreDuplicates: true }));
    const p = must(await this.db.from("picks").select("started_at").eq("run_id", run).eq("idx", idx).single()) as { started_at: string };
    return Date.parse(p.started_at);
  }
  async lockPick(run: string, idx: number, answer: string | null, points: number, now: number) {
    must(await this.db.from("picks").update({ answer, points, answered_at: new Date(now).toISOString() })
      .eq("run_id", run).eq("idx", idx).is("answered_at", null));
    const p = must(await this.db.from("picks").select("answer,points").eq("run_id", run).eq("idx", idx).single()) as PickRow;
    return { answer: p.answer, points: p.points ?? 0 };
  }
  async finish(run: string, name: string | null, house: string | null, now: number) {
    const picks = must(await this.db.from("picks").select("points").eq("run_id", run)) as { points: number | null }[];
    const score = picks.reduce((s, p) => s + (p.points ?? 0), 0);
    must(await this.db.from("runs").update({ score, name, house, finished_at: new Date(now).toISOString() }).eq("id", run).is("finished_at", null));
    return score;
  }
  async tally(prompt: string) {
    const rows = must(await this.db.rpc("tally", { p_prompt: prompt })) as { answer: string | null; n: number }[];
    return Object.fromEntries(rows.map((r) => [r.answer ?? "", Number(r.n)]));
  }
  async board(day: number) {
    const [top, count, houses] = await Promise.all([
      this.db.from("runs").select("name,house,score").eq("day", day).not("finished_at", "is", null).not("name", "is", null)
        .order("score", { ascending: false }).order("finished_at").limit(20),
      this.db.from("runs").select("id", { count: "exact", head: true }).eq("day", day).not("finished_at", "is", null),
      this.db.rpc("house_board", { p_day: day }),
    ]);
    return { top: must(top) as BoardRow[], players: count.count ?? 0,
      houses: (must(houses) as HouseRow[]).map((h) => ({ ...h, players: Number(h.players), average: Number(h.average) })) };
  }
  async rank(day: number, score: number) {
    const q = () => this.db.from("runs").select("id", { count: "exact", head: true }).eq("day", day).not("finished_at", "is", null);
    const [above, all] = await Promise.all([q().gt("score", score), q()]);
    return { above: above.count ?? 0, players: all.count ?? 0 };
  }
  async report(prompt: string, guess: string) { must(await this.db.rpc("report", { p_prompt: prompt, p_guess: guess })); }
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
  async openRun(id: string, day: number, player: string) {
    let run = this.runs.find((r) => r.day === day && r.player_id === player);
    if (!run) { run = { id, day, player_id: player, name: null, house: null, score: 0, finished_at: null }; this.runs.push(run); this.save(); }
    return { run, picks: this.picks.filter((p) => p.run_id === run.id).sort((a, b) => a.idx - b.idx) };
  }
  async startPick(run: string, idx: number, prompt: string, now: number) {
    let p = this.picks.find((x) => x.run_id === run && x.idx === idx);
    if (!p) { p = { run_id: run, idx, prompt_id: prompt, started_at: new Date(now).toISOString(), answer: null, points: null, answered_at: null }; this.picks.push(p); this.save(); }
    return Date.parse(p.started_at);
  }
  async lockPick(run: string, idx: number, answer: string | null, points: number, now: number) {
    const p = this.picks.find((x) => x.run_id === run && x.idx === idx);
    if (!p) throw new Error("no such pick");
    if (!p.answered_at) { p.answer = answer; p.points = points; p.answered_at = new Date(now).toISOString(); this.save(); }
    return { answer: p.answer, points: p.points ?? 0 };
  }
  async finish(run: string, name: string | null, house: string | null, now: number) {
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
    const done = this.runs.filter((r) => r.day === day && r.finished_at);
    const by = new Map<string, number[]>();
    for (const r of done) if (r.house) by.set(r.house, [...(by.get(r.house) ?? []), r.score]);
    return {
      top: done.filter((r) => r.name).sort((a, b) => b.score - a.score || a.finished_at!.localeCompare(b.finished_at!)).slice(0, 20)
        .map((r) => ({ name: r.name!, house: r.house, score: r.score })),
      players: done.length,
      houses: [...by].filter(([, s]) => s.length >= 3)
        .map(([house, s]) => ({ house, players: s.length, average: Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 }))
        .sort((a, b) => b.average - a.average),
    };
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
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return (g.__store = new SupabaseStore(createClient(url, key, { auth: { persistSession: false } })));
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
