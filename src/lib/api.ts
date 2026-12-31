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
/** Longer than the server ever waits for its database. */
const patience = () => AbortSignal.timeout?.(8000);
export class ApiError extends Error { constructor(public code: string) { super(code); } }

/** Retries once on a dropped connection. The server keeps the first answer, so a repeat is safe. */
export async function post<T>(action: string, body: unknown, tries = 2): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`/api/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: patience() });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new ApiError(data.error ?? "server");
      return data as T;
    } catch (e) {
      if (e instanceof ApiError || i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 500));
    }
  }
}
export const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`/api/${path}`, { cache: "no-store", signal: patience() });
  if (!r.ok) throw new ApiError("server");
  return r.json();
};
