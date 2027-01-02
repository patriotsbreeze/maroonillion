import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { LOCAL } from "./env";

/** A run travels with the player as a signed token, so the game keeps working if the database does not. */
export type Run = {
  id: string; mode: "daily" | "archive" | "warmup"; day: number; player: string;
  i: number;                       // prompt being played
  s: number | null;                // when it was shown, or null if it has not been
  p: { a: string | null; pts: number }[]; // locked answers
  pre?: boolean;                   // played with a preview pass, before launch
};

function secret() {
  const s = process.env.GAME_SECRET;
  if (s) return s;
  if (!LOCAL) throw new Error("GAME_SECRET is not set");
  return "local-development-only";
}
const mac = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");
/** The same id each time a player starts a day, so that a start whose reply or write was lost cannot leave two runs. */
export const dailyId = (day: number, player: string) => mac(`run#${day}#${player}`);

export function seal(run: Run): string {
  const body = Buffer.from(JSON.stringify(run)).toString("base64url");
  return `${body}.${mac(body)}`;
}
export function open(token: unknown): Run | null {
  if (typeof token !== "string" || token.length > 6000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(mac(body)), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try { return JSON.parse(Buffer.from(body, "base64url").toString()) as Run; } catch { return null; }
}
