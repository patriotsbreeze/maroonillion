import { afterEach, beforeEach, vi } from "vitest";
import { promptsOn, warmupPrompts } from "@/lib/bank";
import { answer, ask, start } from "@/lib/game";
import { forgetHealth, type Store } from "@/lib/store";
import { LAUNCH_AT } from "@/lib/time";
import { fakeDynamo } from "./fake-dynamo";
import { settled } from "./settled";

// Shared by the server tests. They are in several files because many wait in real time, and files run side by side.
export const fake = await fakeDynamo(), db = globalThis as { __store?: Store | null };
export const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
let n = 0; export const someone = () => `player-${n++}-abcdef`;
export const LIVE = LAUNCH_AT + 36e5; // an hour into day 1
beforeEach(() => { vi.useFakeTimers({ now: LIVE, toFake: ["Date"] }); vi.spyOn(console, "error").mockImplementation(() => {}); forgetHealth(); });
afterEach(async () => { vi.useRealTimers(); Object.assign(fake, { mode: "ok", only: null, delay: 0, maxWrites: 0, maxReads: 0 }); await settled(); vi.restoreAllMocks(); delete db.__store; }, 40000);

export type Asked = Awaited<ReturnType<typeof ask>>;
export const begin = async (body: Record<string, unknown>, preview = false) => { const s = await start({ mode: "daily", ...body }, preview); if ("done" in s) throw new Error("already done"); return s; };
/** Plays what is left, right answers only, and returns the token to finish with. */
export async function play(player: string, more: Record<string, unknown> = {}, think = 0) {
  const s = await begin({ player, first: true, ...more }), prompts = more.mode === "warmup" ? warmupPrompts : promptsOn(s.day);
  let token = s.token, q: Asked | undefined = s.ask;
  for (let i = s.index; i < s.total; i++) {
    q ??= await ask({ token }); if (think) await sleep(think * (0.5 + Math.random()));
    const r = await answer({ token: q.token, guess: prompts[i].answers[i].a }); if (!("token" in r)) throw new Error("no verdict");
    token = r.token; q = undefined;
  }
  return token;
}
export const names = (day: number) => [...(fake.table.get(`board#${day}`)?.keys() ?? [])];
