import { NextResponse, type NextRequest } from "next/server";
import { now } from "@/lib/clock";
import { later } from "@/lib/fresh";
import { hasPreview } from "@/lib/preview";
import { statusAt } from "@/lib/status";
import { notReady, toWarm } from "@/lib/warm";

export const dynamic = "force-dynamic";
/** Room for `finish` to keep trying after the reply. */
export const maxDuration = 60;
/** The answers and the database code. Loaded on demand, so that a new server can tell the time at once. Keep it that way: no plain import of it here. */
const game = () => import("@/lib/game");
const json = (data: unknown, code = 200) => NextResponse.json(data, { status: code, headers: { "Cache-Control": "no-store" } });
type Ctx = { params: Promise<{ action: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  const preview = hasPreview(req);
  if (action === "status") {
    const st = statusAt(now(), preview), days = toWarm(st);
    if (days.length) void later(async () => {
      await new Promise((ok) => setTimeout(ok, 300)); // the others waiting on this new server get their status first
      try { await (await game()).warmUp(days); } catch (e) { notReady(days); throw e; }
    });
    return json(st);
  }
  if (action === "board") return json(await (await game()).board(req.nextUrl.searchParams.get("day"), preview));
  return json({ error: "not_found" }, 404);
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params, g = await game();
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    if (action === "start") return json(await g.start(body, hasPreview(req)));
    if (action === "ask") return json(await g.ask(body));
    if (action === "answer") return json(await g.answer(body));
    if (action === "finish") return json(await g.finish(body));
    if (action === "report") return json(await g.report(body));
    if (action === "feedback") return json(await g.feedback(body));
    return json({ error: "not_found" }, 404);
  } catch (e) {
    if (e instanceof g.GameError) return json({ error: e.code }, e.status);
    console.error(e);
    return json({ error: "server" }, 500);
  }
}
