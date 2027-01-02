"use client";
// Copied into the scratch copy of the app at src/app/reel/page.tsx. The real scenes with no card, at any point of the walk.
// Never part of the game itself.
import { useEffect, useReducer, useRef } from "react";
import { Stage } from "@/components/Stage";
import { descent } from "@/themes/descent";
import { elevator } from "@/themes/elevator";
import { kuvia } from "@/themes/kuvia";
import { quad } from "@/themes/quad";
import type { Phase } from "@/themes/types";
const THEMES = [kuvia, descent, elevator, quad];
type S = { v: string; pos: number; phase: Phase; index: number; tier: number | null; clock: number };
export default function Reel() {
  const panel = useRef<HTMLDivElement>(null), s = useRef<S>({ v: "kuvia", pos: 0, phase: "ask", index: 0, tier: null, clock: 1 }), [, go] = useReducer((n: number) => n + 1, 0);
  const ready = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    s.current = { ...s.current, v: q.get("v") ?? "kuvia", pos: Number(q.get("pos") ?? 0), phase: (q.get("phase") ?? "ask") as Phase };
    // art=<height> sets how many art pixels fit from top to bottom, for a window taller than the film.
    if (q.get("art")) THEMES.find((t) => t.id === s.current.v)!.artHeight = Number(q.get("art"));
    ready.current = true;
    (window as unknown as { __reel: (x: Partial<S>) => void }).__reel = (x) => { Object.assign(s.current, x); go(); };
    go();
  }, []);
  if (!ready.current) return null;
  const x = s.current, theme = THEMES.find((t) => t.id === x.v)!;
  return (
    <main className="game" data-theme={theme.id} data-phase={x.phase}>
      <Stage theme={theme} panel={panel} state={{ phase: x.phase, target: x.pos, index: x.index, tier: x.tier, clock: () => s.current.clock }} />
      <div id="panel" ref={panel} style={{ position: "fixed", visibility: "hidden" }} />
    </main>
  );
}
