import "server-only";
import { after } from "next/server";

/** Runs once the player has their reply. On Vercel this keeps the server awake until it is done. */
export async function later(work: () => Promise<unknown>): Promise<void> {
  const safe = async () => { try { await work(); } catch (e) { console.error("[later]", (e as Error).message); } };
  try { after(safe); } catch { await safe(); } // no request to wait for, as in the tests
}

type Held<T> = { at: number; value?: T; next?: Promise<T> };
/** Reads kept for a few seconds, so that a crowd asking the same thing costs one read. */
export class Fresh<T> {
  private held = new Map<string, Held<T>>();
  constructor(private ms: number) {}
  /** Changes the copy in memory, and the one on its way. */
  edit(key: string, f: (value: T) => void) {
    const h = this.held.get(key);
    if (h?.value !== undefined) f(h.value);
    h?.next?.then(f, () => {});
  }
  /** A copy up to `stale` old is used while the next one is on its way. If that one fails, the last good copy stands. */
  async get(key: string, read: () => Promise<T>, stale = 0): Promise<T> {
    let h = this.held.get(key);
    if (!h) this.held.set(key, h = { at: 0 });
    const held = h, old = h.value, age = Date.now() - h.at;
    if (old !== undefined && age < this.ms) return old;
    const next = (h.next ??= read().then((v) => { held.value = v; held.at = Date.now(); return v; }).finally(() => { held.next = undefined; }));
    next.catch(() => {}); // it may fail before anybody waits for it
    if (old === undefined) return next;
    if (age < stale) { void later(() => next); return old; }
    return next.catch(() => old);
  }
}
