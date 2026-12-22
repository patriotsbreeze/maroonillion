import type { Ctx } from "@/pixel/kit";
import { figure, line, oval, P, poly, r } from "./draw";

/** Tones run light, base, shade. */
export type Tone = readonly [string, string, string];
export const COAT: Record<string, Tone> = {
  maroon: [P.red, P.maroon, P.wine], blue: [P.blue3, P.blue2, P.blue1], navy: [P.blue2, P.blue1, P.navy], sand: [P.cream, P.sand, P.tan],
  green: [P.green2, P.green1, P.green0], wood: [P.wood4, P.wood3, P.wood2], grey: [P.steel4, P.steel3, P.steel2], dark: [P.steel2, P.steel1, P.steel0],
  white: [P.white, P.ice, P.steel4], yellow: [P.brass3, P.yellow, P.brass2],
};
export const SKIN: Record<string, Tone> = { a: ["#ffe3c4", "#f3c39c", "#d2926f"], b: ["#e5ac7c", "#c4835a", "#985a42"], c: ["#a86a4a", "#7f4a37", "#5a302b"] };
type Opt = { skin?: string; hair?: string; coat?: string; legs?: string; view?: "front" | "back" | "side"; hat?: "beanie" | "fedora" | "cap"; hatTone?: string; long?: boolean; apron?: string; pack?: string; scarf?: string; glasses?: boolean; asleep?: boolean; tie?: boolean; longHair?: boolean; arm?: "up" | "out" };
/** Background people, about 46 tall. Light from the left. */
export function person(o: Opt) {
  const s = SKIN[o.skin ?? "a"], k = COAT[o.coat ?? "blue"], hair = o.hair ?? P.plum, view = o.view ?? "front";
  return figure(34, 50, (c) => {
    const leg = o.legs ?? P.steel0;
    r(c, 12, 38, 4, 9, leg); r(c, 18, 38, 4, 9, leg); r(c, 11, 46, 5, 3, P.ink); r(c, 18, 46, 5, 3, P.ink);
    // Torso with sloped shoulders.
    poly(c, [[12, 22], [22, 22], [25, 26], [24, o.long ? 44 : 39], [10, o.long ? 44 : 39], [9, 26]], k[1]);
    r(c, 10, 26, 2, o.long ? 17 : 12, k[0]); r(c, 21, 25, 4, o.long ? 19 : 14, k[2]);
    if (view === "front") {
      if (o.apron) { r(c, 12, 28, 10, 12, o.apron); r(c, 13, 24, 2, 4, o.apron); r(c, 19, 24, 2, 4, o.apron); r(c, 14, 33, 6, 1, k[2]); }
      else { r(c, 17, 25, 1, o.long ? 18 : 13, k[2]); }
      if (o.tie) { r(c, 15, 22, 5, 3, P.white); r(c, 17, 24, 1, 8, P.maroon); }
    }
    if (o.pack) { const b = COAT[o.pack]; r(c, 11, 24, 12, 14, b[1]); r(c, 11, 24, 12, 2, b[0]); r(c, 20, 25, 3, 13, b[2]); r(c, 13, 31, 8, 5, b[2]); r(c, 13, 31, 8, 1, b[0]); }
    // Arms.
    if (o.arm === "up") { line(c, 24, 26, 28, 18, k[1], 3); r(c, 28, 15, 3, 4, s[1]); } else if (o.arm === "out") { r(c, 23, 27, 8, 3, k[1]); r(c, 30, 27, 3, 3, s[1]); } else { r(c, 23, 26, 3, 10, k[2]); r(c, 23, 36, 3, 2, s[2]); }
    r(c, 8, 26, 3, 10, k[1]); r(c, 8, 26, 1, 10, k[0]); r(c, 8, 36, 3, 2, s[1]);
    // Head.
    if (o.longHair) { if (view === "back") oval(c, 17, 18, 9, 10, hair); else { r(c, 8, 12, 4, 17, hair); r(c, 23, 12, 3, 17, hair); } }
    oval(c, 17, 14, 8, 8, s[1]);
    if (view === "back") { oval(c, 17, 13, 9, 9, hair); if (!o.longHair) r(c, 14, 20, 6, 3, s[2]); else r(c, 13, 20, 1, 7, P.wood1); r(c, 12, 7, 5, 1, P.wood3); r(c, 11, 8, 2, 2, P.wood3); }
    else {
      const e = view === "side" ? 3 : 0;
      r(c, 21, 10, 3, 8, s[2]); r(c, 10, 11, 2, 6, s[0]);
      oval(c, 17, 9, 9, 5.5, hair); r(c, 8, 8, 3, 7, hair); if (!e) r(c, 23, 8, 3, 7, hair);
      if (o.asleep) { r(c, 12 + e, 15, 3, 1, P.ink); r(c, 18 + e, 15, 3, 1, P.ink); } else { r(c, 13 + e, 14, 2, 3, P.ink); r(c, 19 + e, 14, 2, 3, P.ink); }
      if (o.glasses) { for (const x of [11, 18]) { r(c, x + e, 13, 5, 5, P.ice); r(c, x + 2 + e, 14, 2, 3, P.ink); r(c, x + e, 13, 5, 1, P.steel0); r(c, x + e, 17, 5, 1, P.steel0); r(c, x + e, 13, 1, 5, P.steel0); r(c, x + 4 + e, 13, 1, 5, P.steel0); } }
      r(c, 11 + e, 18, 2, 1, P.rose); r(c, 21, 18, 2, 1, P.rose); r(c, 16 + e, 19, 2, 1, s[2]);
    }
    if (o.scarf) { r(c, 11, 21, 12, 3, o.scarf); r(c, 12, 23, 3, 7, o.scarf); }
    const h = COAT[o.hatTone ?? "maroon"];
    if (o.hat === "beanie") { oval(c, 17, 8, 9, 6.5, h[1]); r(c, 8, 9, 18, 3, h[0]); r(c, 22, 5, 3, 4, h[2]); oval(c, 17, 2, 2.5, 2, P.cream); }
    if (o.hat === "fedora") { r(c, 6, 8, 23, 2, h[2]); r(c, 10, 2, 15, 6, h[1]); r(c, 10, 6, 15, 2, P.ink); r(c, 10, 2, 3, 4, h[0]); }
    if (o.hat === "cap") { oval(c, 17, 7, 9, 5, h[1]); r(c, 7, 8, 14, 2, h[2]); }
  });
}
/** A Hyde Park squirrel: eats well, fears nothing. */
export const squirrel = (sign = false) => figure(sign ? 34 : 30, 30, (c) => {
  const a = P.wood3, b = P.wood2, l = P.wood4;
  oval(c, 7, 13, 6, 10, b); oval(c, 6, 11, 4, 8, a); oval(c, 9, 5, 5, 4, a); oval(c, 5, 9, 2, 5, l);  // tail
  oval(c, 15, 20, 6, 8, a); oval(c, 17, 21, 4, 6, P.sand); r(c, 11, 26, 11, 3, b);
  oval(c, 18, 10, 6, 5.5, a); r(c, 14, 3, 3, 4, a); r(c, 19, 3, 3, 4, a); r(c, 15, 4, 1, 2, P.rose); r(c, 20, 4, 1, 2, P.rose);
  r(c, 19, 9, 2, 2, P.ink); r(c, 19, 9, 1, 1, P.white); oval(c, 22, 12, 2.5, 2, P.sand); r(c, 23, 11, 2, 1, P.ink);
  if (!sign) { oval(c, 22, 18, 3, 3, P.brass1); r(c, 20, 15, 5, 2, P.wood1); }
  r(c, 17, 18, 5, 2, b);
});
