"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Phase } from "../types";
import { P } from "./colors";

/* Ash's portrait for the dialogue box: 32x32, drawn into a grid here and output as crisp rects. */
const N = 32, RED = "#a01c2f", HOT = "#cf4545", CREAM = "#ffe6c2", TAN = "#efc694", FIRE = "#ff8a2b";
type Grid = (string | null)[][];
const grid = (): Grid => Array.from({ length: N }, () => Array<string | null>(N).fill(null));
const oval = (g: Grid, cx: number, cy: number, rx: number, ry: number, col: string | ((x: number, y: number) => string | null)) => {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) { const c = typeof col === "string" ? col : col(x, y); if (c) g[y][x] = c; }
};
const rows = (g: Grid, x0: number, y0: number, lines: string[], pal: Record<string, string>) => lines.forEach((l, j) => [...l].forEach((ch, i) => { if (pal[ch] && g[y0 + j]?.[x0 + i] !== undefined) g[y0 + j][x0 + i] = pal[ch]; }));
function rects(g: Grid): ReactNode[] {
  const out: ReactNode[] = [];
  g.forEach((row, y) => { for (let x = 0; x < N;) { const c = row[x]; let w = 1; while (x + w < N && row[x + w] === c) w++; if (c) out.push(<rect key={`${x},${y}`} x={x} y={y} width={w} height={1} fill={c} />); x += w; } });
  return out;
}
const base = grid();
{
  oval(base, 16, 20.5, 14, 12.5, P.K);
  oval(base, 16, 20.5, 13, 11.5, (x, y) => (x < 10 && y < 18 && x + y > 18 ? HOT : x > 25 || y > 28 ? P.r0 : RED));
  oval(base, 13, 12, 5, 2, HOT);
  oval(base, 11, 21.5, 6.2, 6.6, CREAM); oval(base, 21, 21.5, 6.2, 6.6, CREAM); oval(base, 16, 25, 9, 5, CREAM);
  oval(base, 24.5, 24, 2.6, 4.4, TAN); oval(base, 16, 28.6, 8, 1.4, TAN);
  rows(base, 2, 28, [".KKSSSSSSSSSSSSSSSSSSSSSSKK.", "KSSSSsSSSSSSSsSSSSSSSsSSSSSK", "KSSsSSSSSsSSSSSSSsSSSSSSssSK", "KsSSSSSsSSSSSsSSSSSsSSSsssSK"], { K: P.K, S: P.W, s: "#cfc6bb" });
}
const FL = { F: FIRE, Y: P.y2, y: P.y3, r: P.r2 };
const flames = [
  [".........F..........", "........FF....F.....", "....F...FYF..FF.....", "....FF.FYYF..FYF....", "...FYF.FYYFF.FYF..F.", "...FYYFFYyYFFYYF.FF.", "..FYYYYYyyYYYYYFFYF.", "..rFYyyyyyyyyyYYYFr.", "...rFYyyyyyyyyYFFr.."],
  ["......F.............", "......FF....F.......", "...F..FYF...FF......", "...FF.FYYF.FYF..F...", "...FYFFYYF.FYYF.FF..", "..FYYYFYyYFFYYF.FYF.", "..FYYYYYyyYYYYYFFYF.", "..rFYyyyyyyyyyYYYFr.", "...rFYyyyyyyyyYFFr.."],
].map((l) => { const g = grid(); rows(g, 6, 0, l, FL); return rects(g); });

type Look = "open" | "think" | "worry" | "sad" | "meh" | "happy" | "wow";
const EP = { K: P.K, W: "#ffffff", P: "#f27d72", B: "#f6a723", b: P.y1, T: P.w2, t: P.w3, r: P.r1, Y: P.y3, y: P.y2 };
const beak = ["KBBBBK", "KBBBbK", ".KbbK."], mouth = ["KBBBBK", "KrrrrK", "KBbbbK", ".KKKK."];
const FACES: Record<Look, [number, number, string[]][]> = {
  open: [[8, 17, [".KKK.", "KWWKK", "KWKKK", "KKKKK", ".KKK."]], [19, 17, [".KKK.", "KWWKK", "KWKKK", "KKKKK", ".KKK."]], [13, 22, beak], [6, 24, ["PPP"]], [23, 24, ["PPP"]]],
  think: [[8, 13, ["..KKK", "KK..."]], [8, 17, [".KKK.", "KKWWK", "KKWWK", "KKKKK", ".KKK."]], [19, 17, [".KKK.", "KKWWK", "KKWWK", "KKKKK", ".KKK."]], [19, 14, ["KKKKK"]], [13, 22, beak], [6, 24, ["PPP"]], [23, 24, ["PPP"]]],
  worry: [[8, 14, ["...KK", ".KK..", "K...."]], [19, 14, ["KK...", "..KK.", "....K"]], [9, 18, ["KKK", "KWK", "KKK"]], [20, 18, ["KKK", "KWK", "KKK"]], [13, 22, mouth], [26, 11, [".t.", ".T.", "TtT", "TTT", ".T."]]],
  sad: [[8, 15, ["...KK", ".KK.."]], [19, 15, ["KK...", "..KK."]], [8, 19, ["KKKKK", ".KKK."]], [19, 19, ["KKKKK", ".KKK."]], [13, 23, beak], [9, 21, ["Tt", "TT", "TT", ".T"]], [22, 22, ["Tt", "TT"]]],
  meh: [[8, 18, ["KKKKK", ".KWK.", ".KKK."]], [19, 18, ["KKKKK", ".KWK.", ".KKK."]], [13, 22, beak], [6, 24, ["PPP"]], [23, 24, ["PPP"]]],
  happy: [[8, 17, ["..K..", ".K.K.", "K...K"]], [19, 17, ["..K..", ".K.K.", "K...K"]], [13, 21, mouth], [5, 22, ["PPPP", ".PP."]], [23, 22, ["PPPP", ".PP."]]],
  wow: [[7, 16, ["...K...", "..KyK..", "KKyYyKK", ".KyYyK.", ".KyKyK.", ".KK.KK."]], [18, 16, ["...K...", "..KyK..", "KKyYyKK", ".KyYyK.", ".KyKyK.", ".KK.KK."]], [13, 21, ["KBBBBK", "KrrrrK", "KrPPrK", "KBbbbK", ".KKKK."]], [5, 23, ["PPP"]], [24, 23, ["PPP"]]],
};
const body = rects(base), faces = Object.entries(FACES).map(([k, parts]) => { const g = grid(); for (const [x, y, l] of parts) rows(g, x, y, l, EP); return <g key={k} className={`look ${k}`}>{rects(g)}</g>; });

/** Seven badge shapes, one for each prompt slot on the final card. */
const CUT = [
  ["..KKKKK..", ".KaaaaaK.", "KaaaaaacK", "KaabbbacK", "KaabbbacK", "KaaaaaacK", ".KaaaacK.", "..KKKKK.."], ["....K....", "...KaK...", "..KaaaK..", ".KaabaaK.", "KaabbbacK", ".KaabacK.", "..KaacK..", "...KKK..."],
  [".KKK.KKK.", "KaaaKaaaK", "KaabbbacK", ".KabbbcK.", "KaabbbacK", "KaaaKaacK", ".KKK.KKK.", "........."], ["KKKKKKKKK", "KaaaaaacK", "KabbbbacK", "KabbbbacK", ".KabbacK.", "..KaacK..", "...KcK...", "....K...."],
  ["...KKK...", ".KKaaaKK.", "KaaabaacK", "KaabbbacK", "KaaabaacK", "KKaaaacKK", ".KKaacKK.", "...KKK..."], ["....K....", "...KaK...", "KKKaaaKKK", "KaaabaacK", ".KabbbcK.", ".KaaaacK.", "KaaKKaacK", "KKK..KKKK"],
  ["....K....", "..K.KaK..", ".KaKaaK..", ".KaaabaK.", "KaabbbacK", "KaabbbacK", ".KaaaacK.", "..KKKKK.."],
];
const METAL: Record<number, [string, string, string]> = { 0: [P.l2, P.l3, P.l1], 10: [P.l3, P.l4, P.l1], 30: [P.w2, P.w3, P.w1], 60: [P.y2, P.y3, P.y1], 85: [P.r2, P.r3, P.r1], 100: [FIRE, P.y3, P.r2] };
const badge = (i: number, p: number) => { const g = grid(), [a, b, c] = METAL[p] ?? METAL[0]; rows(g, 0, 0, CUT[i % 7], { K: P.K, a, b, c }); return <svg key={i} viewBox="0 0 9 8" shapeRendering="crispEdges" data-miss={p === 0 || undefined}>{rects(g)}</svg>; };

const HIT: [number, string][] = [[0, "Ash hesitated. Nothing happened."], [10, "Everybody had that one."], [30, "It landed. A few people flinched."], [60, "A solid hit."], [85, "It went deep. The squirrel looked up."], [100, "Ash caught fire. This is a good thing."]];

export function Portrait({ phase, points, score, area }: { phase: Phase; points: number[]; score: number; area: string }) {
  // The area sign is the score bar's own label. It swings in again whenever the area changes.
  const last = useRef(""), playing = phase === "ask" || phase === "reveal";
  useEffect(() => {
    if (!playing || last.current === area) return;
    last.current = area; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelector('[data-theme="quad"] .where')?.animate([{ translate: "0 -90px" }, { translate: "0 6px", offset: 0.7 }, { translate: "0 0" }], { duration: 520, easing: "steps(9)" });
  }, [area, playing]);
  if (phase === "home") return null;
  const mood = score >= 500 ? "wow" : score >= 250 ? "happy" : score >= 100 ? "open" : "meh";
  return (
    <>
      <div className="face" aria-hidden="true" data-mood={phase === "done" ? mood : undefined}>
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges"><g className="f1">{flames[0]}</g><g className="f2">{flames[1]}</g>{body}{faces}</svg>
      </div>
      {phase === "reveal" && <p className="battle">{HIT.map(([t, s]) => <span key={t} data-for={t}>{s}</span>)}</p>}
      {phase === "done" && <div className="badges" aria-hidden="true" style={{ "--n": points.length } as CSSProperties}>{points.map((p, i) => badge(i, p))}</div>}
    </>
  );
}
