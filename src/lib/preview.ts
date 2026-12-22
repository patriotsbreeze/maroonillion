import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { LOCAL } from "./env";

export const PREVIEW_COOKIE = "mrn_preview";
const hash = (s: string) => createHash("sha256").update(s).digest();
/** The pass that opens the game before launch. On your machine it is just "dev". Online, unset means closed. */
const pass = () => process.env.PREVIEW_KEY || (LOCAL ? "dev" : null);
export function passes(key: string | null | undefined): boolean {
  const p = pass();
  return !!p && !!key && timingSafeEqual(hash(p), hash(key));
}
export const hasPreview = (req: NextRequest) => passes(req.cookies.get(PREVIEW_COOKIE)?.value);
