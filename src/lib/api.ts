export type { Status } from "./status";
export type Ask = { token: string; index: number; total: number; prompt: string; hint: string | null; category: string; left: number };
export type Deeper = { a: string; tier: number; note: string | null } | null;
export type Reveal = {
  result: "hit" | "out"; token: string; answer: string | null; points: number; note: string | null;
  source: { url: string; title: string } | null; share: number | null; deeper: Deeper; score: number;
};
export type Reply = { result: "miss"; many?: boolean } | { result: "close"; suggestion: string } | Reveal;
export type Recap = {
  score: number; standing: { above: number; players: number } | null;
  picks: { prompt: string; answer: string | null; points: number; best: string | null }[];
  /** False when the board did not get this run, so it has to be sent again. */
  saved?: boolean;
};
export type Start = { token: string; day: number; index: number; total: number; picks: Recap["picks"]; /** The next question, already on the clock, if `first` was sent. */ ask?: Ask } | ({ done: true; day: number } & Recap);
export type Board = {
  day: number; open: boolean; players: number;
  top: { name: string; house: string | null; score: number }[];
  houses: { house: string; players: number; average: number }[];
};
/**
 * How long a first try may take. Always longer than the server itself waits for its database: 2.5 s in ask, twice that in answer.
 * Anything else, and every second try, gets 8 s.
 */
const PATIENCE: Record<string, number> = { ask: 5000, answer: 6500 };
const patience = (ms = 8000) => AbortSignal.timeout?.(ms);
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
export class ApiError extends Error { constructor(public code: string, public status = 500) { super(code); } }

/**
 * Tries again after a dropped connection (2 tries) or a busy server (3 tries), unless `tries` says otherwise.
 * The server keeps the first answer, so a repeat is safe.
 */
export async function post<T>(action: string, body: unknown, tries?: number): Promise<T> {
  const began = performance.now();
  for (let i = 1; ; i++) {
    const luck = 0.6 + Math.random() * 0.8; // so that players do not all come back at the same moment
    let wait = 500 * luck;
    try {
      const r = await fetch(`/api/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: patience(i === 1 ? PATIENCE[action] : undefined) });
      if (r.ok) return (await r.json()) as T;
      const { error } = await r.json().catch(() => ({})), full = r.status === 429, busy = full || r.status >= 500;
      // An answer is against the clock. After 2 s it is better to tell the player.
      if (!busy || i >= (tries ?? 3) || (action === "answer" && performance.now() - began > 2000)) throw new ApiError(full ? "busy" : typeof error === "string" ? error : "server", r.status);
      wait = Math.min(3000, Number(r.headers.get("Retry-After")) * 1000 || 400 * 2 ** (i - 1) * luck);
    } catch (e) {
      if (e instanceof ApiError || i >= (tries ?? 2)) throw e;
    }
    await pause(wait);
  }
}
export const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`/api/${path}`, { cache: "no-store", signal: patience() });
  if (!r.ok) throw new ApiError(r.status === 429 ? "busy" : "server", r.status);
  return r.json();
};
