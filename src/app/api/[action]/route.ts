import { NextResponse, type NextRequest } from "next/server";
import { answer, ask, board, feedback, finish, GameError, HOUSES, report, start, status } from "@/lib/game";
import { hasPreview } from "@/lib/preview";

export const dynamic = "force-dynamic";
const json = (data: unknown, code = 200) => NextResponse.json(data, { status: code, headers: { "Cache-Control": "no-store" } });
type Ctx = { params: Promise<{ action: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  const preview = hasPreview(req);
  if (action === "status") return json(status(preview));
  if (action === "houses") return json(HOUSES);
  if (action === "board") return json(await board(req.nextUrl.searchParams.get("day"), preview));
  return json({ error: "not_found" }, 404);
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    if (action === "start") return json(await start(body, hasPreview(req)));
    if (action === "ask") return json(await ask(body));
    if (action === "answer") return json(await answer(body));
    if (action === "finish") return json(await finish(body));
    if (action === "report") return json(await report(body));
    if (action === "feedback") return json(await feedback(body));
    return json({ error: "not_found" }, 404);
  } catch (e) {
    if (e instanceof GameError) return json({ error: e.code }, e.status);
    console.error(e);
    return json({ error: "server" }, 500);
  }
}
