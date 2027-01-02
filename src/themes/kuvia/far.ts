import { hash } from "@/pixel/kit";
import { Art } from "./art";
import { tree } from "./stone";

export const FAR_W = 1180, MID_W = 1700, LAKE = -46;

/** City along the horizon, thinning into nothing but lake. y = 0 is the waterline. */
export function city(): Art {
  const a = new Art(FAR_W, 90, 0, 84);
  const block = (x: number, w: number, h: number, c: "fa0" | "fa1", lit = 0.8) => { a.r(x, -h, w, h, c); if (c === "fa1") a.r(x + w - 1, -h, 1, h, "mi1"); for (let j = 3; j < h - 2; j += 3) for (let i = 1; i < w - 1; i += 2) if (hash(x + i, j) > lit) a.p(x + i, -h + j, hash(i, j + x) > 0.6 ? "lit1" : "lit0"); };
  for (let x = 0; x < 660; ) { const w = 7 + ((hash(x, 1) * 13) | 0), tall = hash(x, 2) > 0.86; block(x, w, tall ? 34 + hash(x, 3) * 26 : 10 + hash(x, 3) * 14, hash(x, 4) > 0.5 ? "fa1" : "fa0", 0.86); x += w - (hash(x, 5) > 0.6 ? 2 : 0); }
  return a;
}
/** Downtown from the Point: seven miles off, up the shore to the left. x = 0 is its left end, y = 0 the waterline. */
export function downtown(): Art {
  const a = new Art(108, 44, 0, 42);
  const block = (x: number, w: number, h: number, c: "fa0" | "fa1", lit = 0.86) => { a.r(x, -h, w, h, c); if (c === "fa1") a.r(x + w - 1, -h, 1, h, "mi1"); for (let j = 3; j < h - 1; j += 3) for (let i = 1; i < w - 1; i += 2) if (hash(x + i, j) > lit) a.p(x + i, -h + j, "lit1"); };
  for (let i = 0; i < 23; i++) block(i * 4, 4 + ((hash(i, 8) * 3) | 0), 3 + hash(i, 9) * 11 * Math.sin((Math.PI * (i + 2)) / 26), i % 2 ? "fa0" : "fa1", 0.9);
  block(17, 7, 23, "fa1"); block(18, 5, 30, "fa1"); a.r(19, -36, 1, 6, "fa1"); a.r(21, -36, 1, 6, "fa1"); // the Sears, if you are from here
  block(32, 4, 17, "fa0"); block(39, 4, 23, "fa1"); a.r(41, -27, 1, 4, "fa1"); block(47, 5, 22, "fa1"); block(55, 4, 18, "fa0");
  for (let j = 0; j < 23; j++) { const w = 2 + Math.round(j / 9); a.r(66 - w, -23 + j, w * 2, 1, "fa1"); } a.r(64, -29, 1, 6, "fa1"); a.r(67, -29, 1, 6, "fa1"); // the Hancock
  block(76, 5, 10, "fa0"); block(84, 6, 6, "fa1"); a.r(90, -2, 14, 2, "fa1");
  return a;
}
/** The rest of campus behind the near buildings. y = 0 is its foot. The longest job before the first picture, so it stops for breath. */
export function* roofs(): Generator<void, Art> {
  const a = new Art(MID_W, 130, 0, 116);
  for (let x = -10, i = 0; x < 1500; i++) {
    const w = 38 + ((hash(i, 1) * 40) | 0), h = 32 + ((hash(i, 2) * 22) | 0), kind = hash(i, 3);
    a.r(x, -h, w, h, "mi1"); a.r(x + w - 1, -h, 1, h, "mi2"); a.r(x, -h, 1, h, "mi0");
    if (kind < 0.55) { for (let j = 0; j < 14; j++) { a.r(x - 1 + j / 2, -h - j, w + 2 - j, 1, "mi0"); } a.r(x + 6, -h - 14, w - 12, 1, "mi2"); for (let g = x + 10; g < x + w - 8; g += 19) for (let j = 0; j < 12; j++) a.r(g - (11 - j) / 2, -h - 12 + 12 - j, 12 - j, 1, j > 9 ? "mi2" : "mi1"); }
    else if (kind < 0.85) { for (let c = x; c < x + w - 2; c += 6) a.r(c, -h - 3, 4, 3, "mi1"); a.r(x + 4, -h - 24, 15, 24, "mi1"); a.r(x + 18, -h - 24, 1, 24, "mi2"); for (let c = x + 4; c < x + 18; c += 5) a.r(c, -h - 28, 3, 4, "mi1"); a.r(x + 9, -h - 18, 4, 11, "mi0"); }
    else { a.r(x + 5, -h - 9, 5, 9, "mi0"); a.r(x + w - 12, -h - 7, 5, 7, "mi0"); a.r(x, -h - 1, w, 1, "mi2"); }
    for (let j = 6; j < h - 6; j += 9) for (let c = 5; c < w - 5; c += 7) a.r(x + c, -h + j, 3, 5, hash(x + c, j) > 0.84 ? "lit0" : "mi0");
    x += w + ((hash(i, 6) * 16) | 0); if (i % 8 === 7) yield;
  }
  for (let i = 0; i < 52; i++) { tree(a, 14 + i * 32 + hash(i, 7) * 14, 0, 44 + hash(i, 8) * 28, i + 300, false, 0.5); if (i % 8 === 7) yield; }
  for (let x = 0; x < MID_W; x++) { const h = 3 + ((hash(x >> 2, 3) * 5) | 0); a.r(x, -h, 1, h + 14, "mi0"); }
  return a;
}
