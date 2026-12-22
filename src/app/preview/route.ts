import { LOCAL } from "@/lib/env";
import { NextResponse, type NextRequest } from "next/server";
import { passes, PREVIEW_COOKIE } from "@/lib/preview";
/** /preview?key=... opens the game early in this browser. /preview?off=1 goes back to the public view. */
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, key = q.get("key"), v = q.get("v");
  const res = new NextResponse(null, { status: 307, headers: { Location: v && /^[a-z0-9]+$/.test(v) ? `/?v=${v}` : "/" } });
  if (q.get("off")) res.cookies.delete(PREVIEW_COOKIE);
  else if (passes(key)) res.cookies.set(PREVIEW_COOKIE, key!, { httpOnly: true, sameSite: "lax", secure: !LOCAL, maxAge: 60 * 60 * 24 * 30, path: "/" });
  return res;
}
