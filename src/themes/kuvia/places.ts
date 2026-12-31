import { clamp, ease, hash } from "@/pixel/kit";
import { Art, type Ink } from "./art";
import { arch, buttress, crenel, gable, lamp, lancet, pane, shrub, spire, spruce, tiles, tree, wall } from "./stone";

export const GAP = 420, UP = 190, DOWN = 210;
/** Something the scene animates: lamps glow, sleepers snore. x and y are local to the place. */
export type Spot = { x: number; y: number; r: number };
export type Place = { art: Art; back?: Art; lamps: Spot[]; naps: Spot[] };

const wave = (x: number, s: number) => Math.sin(x / 23 + s) * 3 + Math.sin(x / 57 + s * 2.3) * 5 + Math.sin(x / 11 + s) * 1.2;
/** Snowy ground. wx turns local x into world x so that neighbours line up. */
function ground(a: Art, x0: number, x1: number, wx: number, top = -12, path = true) {
  for (let x = x0; x < x1; x++) {
    const X = x + wx, lip = top + Math.round(wave(X, 1) * 0.18);
    a.r(x, lip, 1, DOWN + 40, "sn2"); if (hash(X >> 3, 9) > 0.4) a.p(x, lip, "sn3");
    if (path) {
      const up = -4 + Math.round(wave(X, 4) * 0.12), low = 6 + Math.round(wave(X, 6) * 0.14);
      a.r(x, up, 1, low - up, "sn1"); a.p(x, up - 1, "sn3"); a.p(x, up, "sn0"); a.r(x, low, 1, 2, "sn3");
      if (hash(X >> 2, 3) > 0.62) a.p(x, 2 + ((hash(X, 8) * 3) | 0), "sn0");
    }
    const d1 = 24 + Math.round(wave(X, 2)), d2 = 52 + Math.round(wave(X * 0.8, 5) * 1.3), d3 = 92 + Math.round(wave(X * 0.7, 8) * 1.6);
    a.r(x, d1, 1, d2 - d1, "sn1"); a.p(x, d1, "sn3"); a.p(x, d1 + 1, "sn2");
    a.r(x, d2, 1, d3 - d2, "sn0"); a.p(x, d2, "sn2"); a.p(x, d2 + 1, "sn1");
    a.r(x, d3, 1, DOWN, "wa1"); a.p(x, d3, "sn1"); a.p(x, d3 + 1, "sn0");
    // A few wind marks, in groups.
    if (hash(X >> 5, 21) > 0.45) for (const [y, c] of [[13, "sn1"], [17, "sn3"], [36, "sn0"], [41, "sn2"], [70, "wa1"]] as const) if (hash(X >> 3, y) > 0.72 && x > x0) a.p(x, y + ((X >> 3) & 1), c);
  }
}
/** A drift at one edge of a place that carries the snow up to a neighbour with a higher lawn. */
function bank(a: Art, side: -1 | 1, high: number, run = 58) {
  for (let k = 0; k < run; k++) {
    const x = side < 0 ? -210 + k : 209 - k, u = k / run, y = Math.round(high + (-12 - high) * ease(u) + Math.sin(k / 6) * u * (1 - u) * 5);
    a.r(x, y, 1, -4 - y, "sn2"); a.p(x, y, "sn3"); if (hash(k >> 3, 5) > 0.45 && y < -20) a.p(x, y + 5 + ((k >> 3) & 1), "sn1"); if (hash(k >> 3, 6) > 0.5 && y < -16) a.p(x, y + 9, "sn3"); a.r(x, -11 + Math.round(ease(u) * 5), 1, 1, "sn1");
  }
}
const O: Record<string, Ink> = {
  o: "ink", s: "st1", S: "st2", H: "st3", w: "sn2", W: "sn3", r: "#a01c2f", R: "#cf3f45", y: "#f3c04a", g: "#3f7d5a", G: "#66a86f", b: "#7a5236", B: "#a87a4c", c: "#f1e2c6", C: "#d9c19c",
  k: "#33283e", e: "#1c1224", n: "#4d6fa8", N: "#7ea0cf", p: "#e9a0a0", t: "bk0", T: "bk1", q: "#8d8a9c", Q: "#c8c6d4", l: "lit1", L: "lit2",
};
const GARGOYLE = ["......o.o..", ".....oHoHo.", "oo..oSHHeHo", "oSo.oSSHHHo", ".oSooSSSoo.", "..oSSSSHo..", ".oSSsSSHo..", "oSSosSoSSo.", ".oo.oo.oo.."];
const BRUTE = [".oo...oooo..", "oHSo.oSHHHo.", "oSSSooSeHeHo", ".oSSSoSHHHHo", ".oSsSSSSooo.", "..osSSSSHHo.", "..osSSSSSHo.", ".oSSsSSoSHo.", ".oSSSsSooSHo", "..ooooo..ooo"];
const SITTER = ["..o...o..", ".oHo.oHo.", ".oSHHHHo.", "..oeHeHo.", "o.oSHHHo.", "So.oSSo..", "oSoSSHHo.", ".oSsSSHo.", ".oSsSSHSo", ".oooooooo"];
const DUCK = ["....ooo....", "...ogGGo...", ".oooggcyo..", "obBBBggBBoo", "obBbbBBBBQo", ".obbBBBBQo.", "..ooooooo.."];
const TURTLE = ["...ooooo......", "..ogGgGgo.ooo.", ".ogGgGgGgoGGeo", ".oGgGgGgorRGGo", "ooggggggoRroo.", ".oGoooooGorro.", "..o.....o.oo.."];
const SNOWMAN = ["...ooooooo...", "..okkkkkkko..", ".okkkkkkkkko.", "...okkkkko.y.", "...oWWWWWo.y.", "...oWeWeWo...", "...oWWyywo...", "...orRrRro...", "..oWWWWRrwo..", "t.oWWkWWrwo.t", ".toWWWWWWwot.", "..oWWkWWWwo..", ".oWWWWWWWwwo.", ".oWWWWWWWwwo.", ".owWWWWWWwwo.", "..owwwwwwwo.."];
const SLEEPER = ["....................", "..oooo..............", ".okkkko.oooooooo....", ".okccco.orRrRrRroo..", ".okcecocRrRrRrRrRroo", "..occcorRrRrRrRrRrRo", "...ooooooooooooooooo"];
const CAT = ["o.o......", "oOo.ooo..", "oeOoOOOo.", ".oOOOOOOo", "..ooooo.o"];

/** 0. Cobb Gate, with the Reg across the street behind you and Hull Court through the arch. */
function gate(a: Art): Place {
  const B = -9;
  // The Reg, across 57th: stacked grooved slabs.
  for (const [x, w, h] of [[-300, 34, 44], [-272, 30, 66], [-246, 40, 52], [-212, 26, 74], [-190, 34, 58], [-160, 22, 40]] as const) {
    a.r(x, B - h, w, h, "st1"); for (let i = 2; i < w - 1; i += 3) a.r(x + i, B - h + 2, 1, h - 10, hash(i, x) > 0.3 ? "st0" : "ink");
    a.r(x + w - 1, B - h, 1, h, "st2"); a.r(x, B - h, w, 2, "sn2"); a.r(x, B - h, w, 1, "sn3"); a.r(x + 1, B - 8, w - 2, 6, "gl0");
    for (let i = 3; i < w - 4; i += 6) if (hash(x, i) > 0.45) a.r(x + i, B - 8, 4, 5, "lit0");
  }
  tree(a, -140, B, 78, 11);
  // Low arcades with tile roofs, and the lab building past the right one.
  wall(a, 74, B - 64, 134, 64, 1); tiles(a, 72, B - 88, 140, 25, 8, 0.5);
  for (const x of [98, 142, 186]) { gable(a, x, B - 63, 13, 22); pane(a, x - 4, B - 62, 4, 9, x === 142 ? 1 : 0); pane(a, x + 2, B - 62, 4, 9, x === 142 ? 1 : 0); a.settle(x - 16, B - 88, x + 16, B - 62, 2); }
  for (const [j, y] of [B - 50, B - 32, B - 15].entries()) for (let x = 82; x < 202; x += 15) pane(a, x, y, 6, 10, hash(x, j) > 0.86 ? 1 : 0);
  a.r(74, B - 36, 134, 1, "st2"); a.r(74, B - 35, 134, 1, "st0");
  for (const [x0, w] of [[-106, 72], [34, 44]] as const) {
    a.r(x0, B - 25, w, 26, "st0"); a.r(x0, B - 23, w, 10, "gl0"); a.r(x0, B - 12, w, 13, "st1"); a.r(x0, B - 13, w, 2, "st3");
    for (let x = x0 + 3; x < x0 + w - 3; x += 10) { a.r(x, B - 25, 3, 13, "st2"); a.p(x + 2, B - 25, "st3"); a.r(x + 2, B - 25, 1, 13, "st3"); a.r(x + 3, B - 25, 7, 2, "st1"); a.r(x + 3, B - 23, 1, 1, "st1"); a.r(x + 9, B - 23, 1, 1, "st1"); }
    wall(a, x0, B - 11, w, 12, 1, false); tiles(a, x0 - 3, B - 40, w + 6, 16, 2, 0.55); a.r(x0 - 3, B - 24, w + 6, 1, "ink");
  }
  a.r(-84, B - 21, 5, 7, "lit0"); a.r(-83, B - 20, 3, 5, "lit1");
  // The gate itself: one wide flattened arch, a hood over it, a steep gable, creatures climbing.
  const HW = 23;
  wall(a, -36, B - 52, 73, 53); gable(a, 0, B - 51, 39, 58, 3);
  const flat = (cx: number, r: number, h: number, c: Ink | ((x: number, u: number) => Ink | null)) => { for (let k = 0; k < h; k++) { const hw = Math.min(r, Math.round(r * (k / 13) ** 0.6 + 0.6)); for (let x = cx - hw; x <= cx + hw; x++) { const v = typeof c === "string" ? c : c(x, h - k); if (v) a.p(x, B - h + 1 + k, v); } } };
  for (let i = 0; i <= 32; i++) { const y = B - 53 + Math.round(i * 0.42); for (const q of [-1, 1]) { a.p(q * i, y - 1, "st3"); a.p(q * i, y, q > 0 ? "st3" : "st1"); a.p(q * i, y + 1, "st0"); } }
  a.r(-38, B - 40, 6, 2, "st3"); a.r(33, B - 40, 6, 2, "st3");
  flat(0, HW + 5, 45, "st1"); flat(1, HW + 4, 44, "st3"); flat(0, HW + 3, 43, "st0"); flat(1, HW + 1, 42, "st2"); flat(0, HW + 1, 41, "st0");
  flat(0, HW, 40, (x, u) => u > 31 ? "ink" : Math.abs(x) > 15 ? ((x & 3) === 0 ? "ir1" : "ir0") : u < 8 ? (u === 7 ? "sn3" : Math.abs(x + 1) < 5 - u * 0.4 ? "sn1" : "sn2") : u < 22 ? "mi0" : u < 26 ? "rf0" : "fa1");
  for (const y of [B - 12, B - 24]) { a.r(-23, y, 8, 1, "ir1"); a.r(16, y, 8, 1, "ir1"); } a.r(-15, B - 27, 1, 28, "ink"); a.r(15, B - 27, 1, 28, "ink");
  for (const [x, u] of [[-11, 18], [-6, 18], [-1, 18], [4, 18], [-11, 12], [4, 12]] as const) a.r(x, B - u, 2, 3, x === 4 ? "lit1" : "gl0");
  a.r(10, B - 20, 1, 14, "ir0"); a.r(9, B - 23, 3, 3, "lit2"); a.r(0, B - 38, 1, 4, "ir1"); a.r(-1, B - 34, 3, 4, "lit1");
  // String course across the gable, then bare vines creeping up from the left.
  a.r(-24, B - 74, 49, 2, "st3"); a.r(-24, B - 72, 49, 1, "st0");
  for (let v = 0; v < 13; v++) { let x = -33 + v * 4.6, y = B - 44 - hash(v, 1) * 10; for (let i = 0; i < 30 + hash(v, 2) * 34; i++) { x += (hash(v, i) - 0.45) * 1.8; y -= 0.85; const X = Math.round(x), Y = Math.round(y); if (Math.abs(X) < 36 * (1 - (B - 52 - Y) / 58) && !(Y > B - 47 && Math.abs(X) < 27)) { a.p(X, Y, "rf0"); if (hash(i, v + 9) > 0.72) a.p(X + 1, Y, "rf1"); if (hash(i, v + 30) > 0.93) a.p(X, Y - 1, "sn3"); } } }
  for (const q of [-1, 1]) { const x = q < 0 ? -45 : 35; a.r(x, B - 38, 11, 39, "st2"); a.r(x, B - 38, 1, 39, "st1"); a.r(x + 9, B - 38, 2, 39, "st3"); a.r(x - 1, B - 22, 13, 23, "st2"); a.r(x - 1, B - 22, 2, 23, "st1"); a.r(x + 10, B - 22, 2, 23, "st3"); a.r(x - 1, B - 23, 13, 1, "sn3"); a.r(x - 1, B - 22, 13, 1, "st0"); for (let k = 0; k < 9; k++) { a.r(x + (q < 0 ? 9 - k : 0), B - 47 + k, k + 2, 1, k < 2 ? "sn2" : "st2"); } }
  a.settle(-46, B - 112, 47, B - 40, 2, 0.8);
  const creep = (x: number, y: number, flip: boolean) => a.rows(Math.round(x), Math.round(y), GARGOYLE, O, flip);
  for (const t of [0.27, 0.54, 0.8]) { const X = 39 * (1 - t), y = B - 51 - 58 * t; creep(-X - 7, y - 7, false); creep(X - 3, y - 7, true); }
  a.rows(-46, B - 58, BRUTE, O); a.rows(33, B - 58, BRUTE, O, true);
  a.r(-3, B - 113, 7, 5, "st2"); a.r(-3, B - 113, 1, 5, "st1"); a.r(3, B - 113, 1, 5, "st3"); a.r(-4, B - 114, 9, 1, "st3"); a.rows(-4, B - 124, SITTER, O);
  a.r(-74, B - 5, 24, 9, "#6e1423"); a.r(-74, B - 5, 24, 1, "sn3"); a.r(-70, B - 2, 16, 1, "#f1e2c6"); a.r(-70, B, 11, 1, "#f1e2c6"); a.r(-72, B + 4, 2, 2, "ink"); a.r(-54, B + 4, 2, 2, "ink");
  shrub(a, -92, B + 1, 24, 9, 3); shrub(a, 58, B + 1, 22, 9, 4); shrub(a, 90, B + 1, 26, 11, 7);
  lamp(a, -52, B + 2, 36); lamp(a, 52, B + 2, 36);
  // Bike that did not make it to winter break.
  a.rows(138, B - 9, ["....www.........", "...tttt....ww...", ".....t....ttt...", "..ooo.tttttooo..", ".o...ot...o.t.o.", "o..t..o..o..t..o", ".wwwwwwwwwwwwww.", "wwwwwwwwwwwwwwww"], O);
  tree(a, 182, B, 92, 5);
  return { art: a, lamps: [{ x: -51, y: B - 29, r: 30 }, { x: 53, y: B - 29, r: 30 }, { x: 0, y: B - 30, r: 18 }], naps: [] };
}

/** 1. Botany Pond, frozen, in front of Hull Court's red roofs. */
function pond(a: Art): Place {
  const B = -37;
  wall(a, -178, B - 50, 356, 51, 1); tiles(a, -182, B - 78, 364, 29, 10, 0.45);
  for (const [x, half, h] of [[-140, 20, 34], [-78, 14, 24], [-28, 14, 24], [48, 20, 34], [104, 14, 24], [152, 14, 24]] as const) {
    if (half > 15) { wall(a, x - half + 1, B - 52, half * 2 - 1, 52); a.r(x - half - 1, B - 52, half * 2 + 3, 1, "st3"); }
    gable(a, x, B - 49, half, h); a.settle(x - half - 2, B - 90, x + half + 2, B - 50, 2);
    pane(a, x - 6, B - 60 + (half > 15 ? 0 : 4), 5, 9, x === 48 ? 1 : 0); pane(a, x + 1, B - 60 + (half > 15 ? 0 : 4), 5, 9, x === 48 ? 1 : 0);
    if (half > 15) spire(a, x, B - 82, 9, 3);
  }
  for (const [j, y] of [B - 42, B - 27, B - 12].entries()) for (let x = -170; x < 172; x += 14) pane(a, x, y, 6, j === 2 ? 9 : 10, hash(x, j + 5) > 0.88 ? 1 : 0);
  // Vines, bare in winter.
  for (let v = 0; v < 9; v++) { let x = 74 + v * 3.4, y = B + 1; for (let i = 0; i < 22 + hash(v, 2) * 30; i++) { x += (hash(v, i) - 0.5) * 2; y -= 1; const X = Math.round(x), Y = Math.round(y); if (a.is(X, Y, "gl0") || a.is(X, Y, "lit1")) continue; a.p(X, Y, "rf0"); if (hash(i, v + 9) > 0.75) a.p(X + 1, Y, "rf1"); } }
  for (const s of [[-160, 26, 9], [-120, 20, 8], [-66, 24, 9], [20, 18, 7], [118, 26, 10], [160, 30, 10]] as const) shrub(a, s[0], B + 2, s[1], s[2], s[0]);
  ground2(a, B);
  // Ice.
  const cy = -21;
  a.oval(4, cy + 1, 98, 13, "sn0"); a.oval(4, cy, 97, 12, "ic1");
  a.oval(4, cy, 97, 12, (x, y) => { const s = x + y * 3; const n = hash((s / 17) | 0, (y / 3) | 0); return n > 0.7 ? "ic2" : n < 0.2 ? "ic0" : null; });
  for (const [x, y, dx, dy] of [[-60, -26, 18, 3], [-42, -23, 9, 6], [-42, -23, 14, -5], [10, -14, 24, -4], [34, -18, 10, 5]] as const) a.line(x, y, x + dx, y + dy, "ic2");
  for (let i = 0; i < 26; i++) { const t = (i / 26) * Math.PI * 2; a.oval(Math.round(4 + Math.cos(t) * 98), Math.round(cy + Math.sin(t) * 13), 4 + ((hash(i, 2) * 4) | 0), 2, "sn2"); a.r(Math.round(Math.cos(t) * 98), Math.round(cy + Math.sin(t) * 13) - 2, 7, 1, "sn3"); }
  // Footbridge.
  const deck = (x: number) => Math.round(-15 - 13 * Math.sin(((x - 38) / 66) * Math.PI));
  for (let x = 38; x <= 104; x++) {
    const y = deck(x), low = Math.round(-9 - 14 * Math.sqrt(Math.max(0, 1 - ((x - 71) / 23) ** 2)));
    a.r(x, y, 1, Math.max(0, (Math.abs(x - 71) < 23 ? low : -8) - y), x % 9 === 0 ? "st1" : "st2"); if (Math.abs(x - 71) < 23) { a.p(x, low, "st0"); a.p(x, low - 1, "st3"); }
    a.p(x, y, "st0"); a.r(x, y - 5, 1, 5, x % 11 < 2 ? "st3" : x % 11 === 2 ? "st0" : "st1"); a.r(x, y - 7, 1, 2, "sn2"); a.p(x, y - 7, "sn3");
  }
  for (const x of [38, 101]) { a.r(x, -24, 5, 18, "st2"); a.r(x, -24, 1, 18, "st1"); a.r(x + 4, -24, 1, 18, "st3"); a.r(x - 1, -26, 7, 2, "sn3"); }
  // Reeds, in two clumps.
  for (const c of [-88, 24]) for (let i = 0; i < 13; i++) { const x = c + i * 2 + ((hash(i, c) * 2) | 0), h = 9 + ((hash(i, c + 1) * 13) | 0); a.line(x, -11 - (i % 3) * 2, x + (hash(i, 4) > 0.5 ? 2 : -1), -11 - h, "bk2"); if (i % 3 === 0) { a.r(x + 1, -11 - h, 2, 5, "bk0"); a.r(x + 1, -12 - h, 2, 1, "sn3"); } }
  a.rows(-60, -27, DUCK, O); a.rows(-51, -21, DUCK, O, true); a.rows(-9, -28, DUCK, O); a.rows(6, -21, DUCK, O);
  a.oval(-72, -13, 9, 3, "st1"); a.r(-79, -16, 14, 1, "sn3"); a.rows(-79, -22, TURTLE, O);
  tree(a, -128, -14, 118, 8, true, 0.46); tree(a, 166, -14, 104, 23);
  lamp(a, 126, -9, 36); lamp(a, -176, -9, 36);
  return { art: a, lamps: [{ x: 127, y: -40, r: 30 }, { x: -175, y: -40, r: 30 }], naps: [{ x: -53, y: -31, r: 0 }, { x: 12, y: -24, r: 1 }] };
}
/** Lawn between a building set back at B and the path. */
function ground2(a: Art, B: number, x0 = -210, x1 = 210) {
  a.r(x0, B + 1, x1 - x0, -B - 5, "sn2");
  for (let x = x0; x < x1; x++) { if (hash(x >> 2, B) > 0.35) a.p(x, B + 1, "sn1"); for (const y of [B + 6, B + 12, B + 19]) if (y < -5 && hash(x >> 3, y) > 0.7) a.p(x, y + ((x >> 3) & 1), hash(x >> 4, y) > 0.5 ? "sn3" : "sn1"); }
}

/** 2. The Main Quad: Cobb Hall, the circle, the C-Bench. */
function quad(a: Art): Place {
  const B = -36;
  // Cobb Hall.
  wall(a, -208, B - 64, 178, 65); tiles(a, -210, B - 86, 180, 23, 6, 0.5);
  for (const x of [-184, -112, -48]) {
    wall(a, x - 17, B - 68, 35, 68); gable(a, x, B - 67, 19, 30); a.r(x - 19, B - 68, 39, 1, "st3"); a.r(x - 19, B - 67, 39, 1, "st0");
    spire(a, x, B - 96, 7, 3); a.settle(x - 20, B - 104, x + 20, B - 68, 2);
    pane(a, x - 2, B - 80, 5, 9, 0);
    for (const [j, y] of [B - 61, B - 45, B - 29].entries()) for (const d of [-12, -3, 6]) pane(a, x + d, y, 6, 11, hash(x + d, j) > 0.84 ? 1 : 0);
  }
  for (const [j, y] of [B - 58, B - 43, B - 28, B - 13].entries()) for (const x of [-160, -149, -138, -87, -76]) pane(a, x, y, 6, 9, hash(x, j + 2) > 0.86 ? 1 : 0);
  for (const x of [-196, -186, -176, -60, -50, -40]) pane(a, x, B - 13, 6, 9, x === -50 ? 1 : 0);
  a.r(-208, B - 17, 178, 1, "st3"); a.r(-208, B - 16, 178, 1, "st0");
  arch(a, -112, B, 21, 24, "st3", 13); arch(a, -113, B, 19, 23, "st1", 12); arch(a, -112, B, 15, 20, (x, y) => (B - y > 13 ? "lit0" : x === -112 ? "ink" : (x & 3) === 0 ? "bk0" : "bk1"), 9);
  a.r(-124, B + 1, 25, 2, "st3"); a.r(-126, B + 3, 29, 2, "sn2");
  // Physics side: a battlemented hall with a square tower.
  wall(a, 44, B - 56, 164, 57); crenel(a, 44, B - 58, 164, 6, 4); a.settle(44, B - 66, 208, B - 56, 1);
  for (const [j, y] of [B - 46, B - 30, B - 14].entries()) for (let x = 52; x < 200; x += 13) pane(a, x, y, 6, 10, hash(x, j + 9) > 0.87 ? 1 : 0);
  wall(a, 92, B - 84, 38, 85); buttress(a, 87, B, 7, 78, 4); buttress(a, 128, B, 7, 78, 4); crenel(a, 91, B - 86, 40, 6, 4, 5);
  for (const x of [91, 131]) spire(a, x, B - 84, 20, 7);
  lancet(a, 104, B - 52, 9, 24, 0, 2); lancet(a, 119, B - 52, 9, 24, 0, 2); lancet(a, 111, B - 20, 13, 24, 1, 3);
  arch(a, 111, B, 14, 16, "st3", 9); arch(a, 111, B, 10, 14, "bk0", 7); a.settle(86, B - 110, 136, B - 80, 2);
  for (const s of [[-150, 30, 10], [-82, 22, 9], [70, 26, 10], [150, 34, 11], [190, 26, 9]] as const) shrub(a, s[0], B + 2, s[1], s[2], s[0]);
  ground2(a, B);
  // The circle.
  a.oval(20, -20, 74, 13, "sn0"); a.oval(20, -20, 72, 12, "sn1"); a.oval(20, -21, 56, 8, "sn3"); a.oval(20, -20, 55, 8, "sn2");
  for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; a.p(Math.round(20 + Math.cos(t) * 73), Math.round(-20 + Math.sin(t) * 12.4), i % 2 ? "st3" : "st1"); }
  for (const [x, w, s] of [[-14, 18, 1], [6, 16, 2], [28, 20, 3], [50, 16, 4]] as const) shrub(a, x, -17, w, 7, s);
  a.rows(14, -34, SNOWMAN, O);
  // C-Bench, stone, curved, cold.
  for (let i = 0; i <= 60; i++) {
    const t = Math.PI * (0.94 + (i / 60) * 1.12), x = Math.round(-78 + Math.cos(t) * 28), y = Math.round(-13 + Math.sin(t) * 9);
    a.r(x - 1, y - 9, 3, 10, i < 20 ? "st1" : i > 44 ? "st3" : "st2"); a.r(x - 1, y - 11, 3, 2, "sn2"); a.r(x - 1, y - 11, 3, 1, "sn3");
  }
  for (let i = 0; i <= 60; i++) { const t = Math.PI * (0.94 + (i / 60) * 1.12), x = Math.round(-78 + Math.cos(t) * 21), y = Math.round(-10 + Math.sin(t) * 5); a.r(x - 2, y - 3, 5, 1, "sn3"); a.r(x - 2, y - 2, 5, 1, "st3"); a.r(x - 2, y - 1, 5, 3, "st1"); }
  a.r(-108, -14, 5, 11, "st2"); a.r(-108, -14, 1, 11, "st1"); a.r(-109, -16, 7, 2, "sn3"); a.r(-53, -14, 5, 11, "st2"); a.r(-49, -14, 1, 11, "st3"); a.r(-54, -16, 7, 2, "sn3");
  a.rows(-90, -21, SLEEPER, O);
  tree(a, -140, -15, 126, 3, true, 0.44); tree(a, 168, -13, 130, 17, true, 0.46);
  lamp(a, -46, -9, 36); lamp(a, 112, -8, 36);
  return { art: a, lamps: [{ x: -45, y: -40, r: 30 }, { x: 113, y: -39, r: 30 }], naps: [{ x: -84, y: -24, r: 2 }] };
}

/** 3. Harper: two towers that do not match, and one lamp on in the reading room. */
function harper(a: Art): Place {
  const B = -14;
  wall(a, -208, B - 52, 100, 53, 1); tiles(a, -210, B - 70, 100, 19, 4, 0.5); wall(a, 110, B - 52, 98, 53, 1); tiles(a, 110, B - 70, 100, 19, 4, 0.5);
  for (const x of [-196, -182, -168, -154, -140, 142, 156, 170, 184, 196]) for (const y of [B - 42, B - 24]) pane(a, x, y, 6, 11, hash(x, y) > 0.88 ? 1 : 0);
  // Reading room.
  tiles(a, -72, B - 83, 144, 14, 0, 0.7); wall(a, -72, B - 70, 144, 71); crenel(a, -72, B - 72, 144, 6, 4);
  a.r(-72, B - 20, 144, 2, "st3"); a.r(-72, B - 18, 144, 1, "st0");
  [-54, -27, 0, 27, 54].forEach((x, i) => {
    lancet(a, x, B - 23, 17, 41, i === 3 ? 1 : 0, 3);
    if (i !== 2) { pane(a, x - 6, B - 14, 5, 8, 0); pane(a, x + 2, B - 14, 5, 8, 0); }
  });
  // Who is still up: a head, a stack of books, a lamp.
  a.r(22, B - 32, 5, 4, "ink"); a.r(21, B - 28, 8, 5, "ink"); a.r(30, B - 26, 5, 3, "ink"); a.r(31, B - 28, 3, 2, "rf1"); a.r(19, B - 23, 17, 1, "ink");
  for (const x of [-67, -40, -13, 14, 41, 68]) { buttress(a, x - 3, B, 6, 64, 3); spire(a, x, B - 69, 13, 3); }
  arch(a, 0, B, 19, 20, "st3", 12); arch(a, 0, B, 15, 18, "st1", 10); arch(a, 0, B, 13, 16, (x) => (x === 0 ? "ink" : x % 3 ? "bk1" : "bk0"), 8); a.r(-12, B + 1, 25, 2, "st3");
  // West tower: eight-sided corner turrets, plain and heavy.
  wall(a, -116, B - 100, 44, 101); for (const y of [B - 32, B - 62]) { a.r(-117, y, 46, 1, "st3"); a.r(-117, y + 1, 46, 1, "st0"); }
  crenel(a, -114, B - 102, 40, 6, 4, 5);
  for (const x of [-120, -78]) { wall(a, x, B - 110, 10, 111); a.r(x - 1, B - 112, 12, 2, "st3"); a.r(x, B - 116, 3, 4, "st2"); a.r(x + 4, B - 116, 3, 4, "st2"); a.r(x + 8, B - 116, 2, 4, "st3"); a.r(x + 4, B - 104, 2, 12, "st0"); a.r(x + 4, B - 78, 2, 8, "st0"); a.settle(x - 1, B - 118, x + 11, B - 108, 1); }
  lancet(a, -99, B - 67, 9, 28, 0, 2); lancet(a, -87, B - 67, 9, 28, 0, 2); pane(a, -103, B - 54, 6, 13); pane(a, -90, B - 54, 6, 13); pane(a, -103, B - 26, 6, 13); pane(a, -90, B - 26, 6, 13);
  // East tower: taller parapet, spikes, one big window.
  wall(a, 72, B - 94, 44, 95); buttress(a, 67, B, 9, 92, 4); buttress(a, 113, B, 9, 92, 4);
  a.r(70, B - 96, 48, 2, "st3"); a.r(72, B - 104, 44, 8, "st2"); for (let x = 74; x < 115; x += 5) { a.r(x, B - 103, 2, 6, "st0"); a.r(x + 2, B - 104, 1, 7, "st3"); } a.r(70, B - 106, 48, 2, "st3");
  for (const [x, h] of [[72, 22], [83, 11], [94, 17], [105, 11], [116, 22]] as const) spire(a, x, B - 105, h > 12 ? h - 5 : h - 2, h > 12 ? 5 : 3);
  a.settle(66, B - 130, 123, B - 90, 1, 0.8);
  lancet(a, 94, B - 50, 23, 38, 0, 4); a.r(71, B - 43, 46, 1, "st3"); a.r(71, B - 42, 46, 1, "st0"); pane(a, 80, B - 37, 5, 13); pane(a, 91, B - 37, 6, 13, 1); pane(a, 103, B - 37, 5, 13); arch(a, 94, B, 14, 17, "st3", 9); arch(a, 94, B, 10, 15, "bk0", 7);
  ground2(a, B, -210, 210);
  for (const s of [[-140, 34, 12], [-58, 22, 9], [-30, 18, 8], [32, 20, 8], [60, 18, 9], [142, 30, 11]] as const) shrub(a, s[0], B + 3, s[1], s[2], s[0]);
  tree(a, -170, B + 3, 100, 31); tree(a, 172, B + 3, 104, 14, true, 0.46);
  lamp(a, -54, -7, 36); lamp(a, 128, -7, 36);
  return { art: a, lamps: [{ x: -53, y: -38, r: 30 }, { x: 129, y: -38, r: 30 }, { x: 27, y: B - 38, r: 26 }], naps: [] };
}

/** 4. Rockefeller, from the southwest lawn: the turreted front, three great windows, then the tower. */
function chapel(a: Art): Place {
  const B = -13;
  // Ida Noyes, next door.
  wall(a, 122, B - 44, 84, 45, 1); tiles(a, 119, B - 65, 90, 22, 8, 0.5);
  for (const x of [142, 180]) { gable(a, x, B - 43, 13, 22); a.settle(x - 15, B - 68, x + 15, B - 42, 2); pane(a, x - 5, B - 52, 4, 9); pane(a, x + 1, B - 52, 4, 9, x === 142 ? 1 : 0); }
  for (const [j, y] of [B - 36, B - 18].entries()) for (let x = 128; x < 202; x += 12) pane(a, x, y, 6, 10, hash(x, j) > 0.8 ? 1 : 0);
  // Nave: three bays, each a deep arch around one enormous window.
  wall(a, -66, B - 70, 104, 71); a.r(-66, B - 72, 104, 2, "st3"); a.r(-66, B - 70, 104, 1, "st0"); a.settle(-64, B - 76, 34, B - 68, 3);
  for (const x of [-46, -15, 16]) {
    arch(a, x, B - 13, 29, 53, "st1", 24); arch(a, x + 1, B - 13, 27, 51, "st0", 22); arch(a, x + 1, B - 13, 25, 50, "st2", 21);
    lancet(a, x, B - 14, 19, 43, x === -46 ? 1 : 0, 4); a.r(x - 14, B - 13, 29, 2, "sn2"); a.r(x - 14, B - 13, 29, 1, "sn3"); a.r(x - 14, B - 11, 29, 1, "st0");
    pane(a, x - 7, B - 7, 4, 5); pane(a, x + 4, B - 7, 4, 5);
  }
  for (const x of [-34, -3]) { buttress(a, x, B, 7, 64, 3); }
  // The front: a shallow gable crowded with small stone people, between two pointed turrets.
  const F = -98;
  wall(a, F - 27, B - 72, 55, 73); gable(a, F, B - 71, 28, 13, 2);
  for (const q of [-1, 1]) for (let i = 1; i < 6; i++) { const x = F + q * i * 4 + (q > 0 ? 0 : 0), y = B - 85 + Math.round(i * 1.9); a.r(x - 1, y - 3, 3, 9, "st1"); a.r(x, y - 2, 1, 7, "st3"); a.p(x, y - 4, "st3"); }
  a.r(F - 1, B - 92, 3, 10, "st1"); a.r(F, B - 91, 2, 8, "st3"); a.p(F, B - 93, "sn3");
  arch(a, F, B - 21, 45, 53, "st1", 30); arch(a, F + 1, B - 21, 43, 52, "st3", 29); arch(a, F, B - 21, 39, 49, "st0", 27);
  arch(a, F, B - 22, 35, 45, (x, y) => (B - 22 - y > 26 && x > F + 1 ? "gl1" : (x + y) % 11 < 2 ? "gl1" : "gl0"), 26);
  for (let i = 1; i < 6; i++) { const x = F - 18 + Math.round(i * 6), t = B - 22 - (i === 3 ? 38 : i % 2 ? 29 : 26); a.r(x, t, 1, B - 21 - t, i === 3 ? "st2" : "st1"); }
  for (const y of [B - 30, B - 38]) a.r(F - 17, y, 35, 1, "st1");
  const ring = (cx: number, cy: number, r: number) => { for (let i = 0; i < 40; i++) a.p(Math.round(cx + Math.cos(i / 6.36) * r), Math.round(cy + Math.sin(i / 6.36) * r), "st2"); a.r(cx - 1, cy, 3, 1, "st2"); a.r(cx, cy - 1, 1, 3, "st2"); };
  ring(F, B - 58, 5); ring(F - 9, B - 49, 4); ring(F + 9, B - 49, 4);
  // Balcony and the door under it.
  a.r(F - 24, B - 21, 49, 2, "st3"); a.r(F - 24, B - 22, 49, 1, "sn3"); for (let x = F - 23; x < F + 24; x += 4) { a.r(x, B - 19, 2, 3, "st0"); } a.r(F - 24, B - 16, 49, 1, "st1");
  arch(a, F, B, 23, 17, "st3", 9); arch(a, F, B, 19, 15, "st1", 8); arch(a, F, B, 15, 13, (x) => (x === F ? "ink" : (x & 3) === 0 ? "bk0" : "bk1"), 7); a.r(F - 13, B + 1, 27, 2, "st3");
  for (const x of [F - 32, F + 23]) {
    wall(a, x, B - 98, 11, 99); a.r(x + 3, B - 98, 1, 99, "st1"); a.r(x + 7, B - 98, 1, 99, "st3");
    for (const y of [B - 34, B - 72, B - 98]) { a.r(x - 1, y, 13, 2, "st3"); a.r(x - 1, y + 2, 13, 1, "st0"); } a.r(x + 5, B - 94, 1, 10, "ink"); a.r(x + 5, B - 60, 1, 9, "st0"); a.r(x + 9, B - 94, 1, 8, "st0");
    for (let k = 0; k < 14; k++) { const w = Math.round((k / 13) * 5); a.r(x + 5 - w, B - 112 + k, w * 2 + 1, 1, "st2"); a.p(x + 5 + w, B - 112 + k, "st3"); if (w) a.p(x + 5 - w, B - 112 + k, "st1"); } a.settle(x - 1, B - 114, x + 12, B - 99, 1);
    buttress(a, x - 1, B, 13, 32, 2);
  }
  // Tower.
  const T = 62, h = 112;
  wall(a, T - 21, B - h, 43, h + 1);
  buttress(a, T - 27, B, 9, 92, 5); buttress(a, T + 19, B, 9, 92, 5);
  for (const y of [B - 46, B - 68]) { a.r(T - 22, y, 45, 2, "st3"); a.r(T - 22, y + 2, 45, 1, "st0"); }
  for (let i = -3; i <= 3; i++) { a.r(T + i * 6 - 2, B - 66, 4, 5, "st1"); a.r(T + i * 6 - 1, B - 65, 3, 3, "st3"); }
  lancet(a, T, B - 13, 13, 30, 0, 3);
  for (const x of [T - 8, T + 8]) { // belfry louvres, in pairs
    arch(a, x, B - 71, 14, 37, "st3", 11); arch(a, x - 1, B - 71, 12, 36, "st1", 10); arch(a, x, B - 71, 10, 34, (X, y) => (X === x - 1 ? "st2" : (y & 3) === 0 ? "st1" : "ink"), 9);
  }
  for (const x of [T - 13, T, T + 13]) { arch(a, x, B - 49, 7, 11, "st3", 5); arch(a, x, B - 49, 5, 9, "st0", 4); }
  a.r(T - 23, B - h - 1, 47, 2, "st3"); a.r(T - 23, B - h + 1, 47, 1, "st0");
  for (let x = T - 15; x < T + 15; x += 6) { a.r(x, B - h - 6, 4, 5, "st2"); a.r(x + 3, B - h - 6, 1, 5, "st3"); a.r(x + 1, B - h - 5, 1, 3, "st0"); }
  for (const s of [-1, 1]) { const x = T + s * 20 - 4; wall(a, x, B - h - 9, 9, 32); a.r(x - 1, B - h - 10, 11, 2, "st3"); a.r(x + 1, B - h - 13, 2, 3, "st2"); a.r(x + 5, B - h - 13, 3, 3, "st3"); a.r(x + 4, B - h - 4, 1, 12, "st0"); }
  a.settle(T - 28, B - h - 16, T + 28, B - h + 4, 1);
  arch(a, T, B, 16, 12, "st3", 9); arch(a, T, B, 12, 10, "bk0", 7);
  // Bare creeper on the corner by the front and up the tower, where it goes red in October.
  for (const [x0, w, H] of [[-70, 16, 52], [36, 14, 40], [76, 12, 34]] as const) for (let v = 0; v < 7; v++) { let x = x0 + (v / 6) * w, y = B; for (let i = 0; i < H * (0.45 + hash(v, x0) * 0.55); i++) { x += (hash(v + x0, i) - 0.5) * 2; y--; const X = Math.round(x), Y = Math.round(y); if (!a.is(X, Y, "gl0") && !a.is(X, Y, "gl1")) { a.p(X, Y, "rf0"); if (hash(i, v + 9) > 0.7) a.p(X + 1, Y, "rf1"); } } }
  ground2(a, B);
  for (const s of [[-134, 22, 10], [-54, 22, 10], [-8, 20, 9], [18, 22, 10], [96, 24, 10], [160, 34, 10]] as const) shrub(a, s[0], B + 3, s[1], s[2], s[0]);
  tree(a, -172, B + 3, 104, 41); tree(a, 116, B + 3, 84, 12);
  lamp(a, -74, -7, 36); lamp(a, 104, -7, 36);
  return { art: a, lamps: [{ x: -73, y: -38, r: 30 }, { x: 105, y: -38, r: 30 }, { x: -46, y: B - 32, r: 30 }], naps: [] };
}

const LINNE = [
  "......WWW......", ".....WWwww.....", ".....uCCc......", "....uuCCCc.....", "....uuCcCc.....", ".....uCCCc.....", "....uuCCCcu....", "...uCcCCCcCC...", "..uCCcCCCcCCC..", "..uCCuCCcCuCCC.", ".uCCuuCCcCuuCC.",
  ".uCCu.CCcCCuCCC", ".uCC..CCcCCCCCC", ".uCCu.CCcCcCCCu", "..uCC.CCcCccCu.", "..uCC.CCcCCccu.", "..uCu.CCCcCCcu.", "...Cu.cCCcCCCu.", "...C..cCCCcCCu.", "......cCCCcCCCu", ".....CcCCuCcCCu", ".....CcCCuCcCCu", ".....CcCuuCcCCu",
  ".....CCCu.CcCCu", ".....CCu..CcCuu", "......CC..CCCuu", "......CCu.uCCu.", "......CCu..CCu.", "......CC...CCu.", ".....uCCu..CCCu", "...uuuuuuuuuuuu"];
/** 5. The Midway: sunken, flat, windy, with a rink. Rockefeller and Harper look over the trees from 59th. */
function midway(a: Art, far: Art): Place {
  const top = (x: number) => { const e = ease(clamp((Math.abs(x + 0.5) - 158) / 50)); return Math.round(-12 - 44 * (1 - e) + wave(x + 5 * GAP, 3) * 0.2 * (1 - e)); };
  const shade = (x: number, w: number, y: number) => { far.r(x, y, w, -y - 40, "mi1"); far.r(x, y, Math.max(1, w >> 3), -y - 40, "mi0"); far.r(x + w - 1, y, 1, -y - 40, "mi2"); };
  const battle = (x: number, w: number, y: number) => { for (let k = 0; k < w - 2; k += 5) { far.r(x + k, y - 3, 3, 3, "mi1"); far.p(x + k + 2, y - 3, "mi2"); } far.r(x - 1, y, w + 2, 1, "mi2"); };
  shade(-192, 46, -96); far.r(-192, -97, 46, 1, "mi2"); for (const x of [-196, -160]) { shade(x, 6, -106); for (let k = 0; k < 7; k++) far.r(x + 3 - (k >> 1), -113 + k, (k >> 1) * 2, 1, "mi1"); } for (const x of [-182, -170]) far.r(x, -88, 6, 22, "mi0");
  shade(-146, 26, -124); battle(-146, 26, -124); for (const x of [-140, -130]) far.r(x, -118, 5, 24, "mi0"); shade(-148, 5, -128); shade(-123, 5, -128);
  shade(40, 74, -82); battle(40, 74, -82); for (let x = 54; x < 100; x += 10) far.r(x, -77, 5, 16, "mi0"); shade(30, 20, -106); battle(30, 20, -106); far.r(36, -101, 7, 15, "mi0"); shade(104, 20, -104); battle(104, 20, -104); for (const x of [104, 113, 122]) far.r(x, -112, 1, 8, "mi1"); far.r(110, -99, 8, 16, "mi0");
  for (const [x, y] of [[74, -70], [-172, -72], [112, -78]] as const) far.r(x, y, 3, 4, "lit0");
  for (let x = -210; x < 210; x++) { const t = top(x); a.r(x, t, 1, -4 - t, "sn1"); a.p(x, t, "sn3"); if (t < -20) { a.r(x, t + 4, 1, -t - 8, "sn2"); if (hash(x >> 3, 4) > 0.5) a.p(x, t + 4, "sn3"); } else a.r(x, t + 1, 1, -5 - t, "sn2"); }
  for (let x = -204; x < 208; x += 15) { const X = x + ((hash(x, 1) * 8) | 0); tree(a, X, top(X), 22 + hash(x, 2) * 14, x + 900, false, 0.55); }
  // The ice, with boards round the far side.
  const L = -76, R = 106;
  for (let y = -47; y <= -27; y++) {
    const u = (y + 47) / 20, inset = Math.round(12 * Math.max(0, Math.abs(u * 2 - 1) ** 3)) - Math.round(u * 5);
    a.r(L + inset, y, R - L - inset * 2, 1, "ic1"); for (let x = L + inset; x < R - inset; x++) { const n = hash(((x + y * 2 + 300) / 13) | 0, ((y + 90) / 2) | 0); if (n > 0.74) a.p(x, y, "ic2"); else if (n < 0.14) a.p(x, y, "ic0"); }
  }
  for (const [x, y, w] of [[-52, -42, 30], [-10, -33, 42], [44, -42, 26], [50, -31, 30]] as const) { a.r(x, y, w, 1, "ic2"); a.r(x + 6, y + 2, w * 0.6, 1, "ic2"); }
  a.r(L + 8, -54, R - L - 16, 7, "sn3"); a.r(L + 8, -49, R - L - 16, 2, "#a01c2f"); a.r(L + 8, -47, R - L - 16, 1, "ic0"); a.r(L + 8, -55, R - L - 16, 1, "st1"); for (let x = L + 8; x <= R - 8; x += 18) a.r(x, -55, 1, 8, "st1");
  for (let x = L - 4; x < R + 4; x++) { const y = -26 + Math.round(Math.sin(x / 13)); a.r(x, y, 1, 3, "sn2"); a.p(x, y, "sn3"); a.p(x, y + 3, "sn1"); }
  for (let y = -20; y < -12; y += 6) for (let x = -200; x < 200; x += 9) if (hash(x, y) > 0.7) a.r(x, y + (x & 1), 5, 1, "sn1");
  // Warming hut.
  const H = 116;
  a.r(H, -60, 58, 29, "br1"); a.r(H, -60, 2, 29, "br0"); a.r(H + 57, -60, 1, 29, "rf2"); for (let y = -58; y < -33; y += 4) for (let x = H + 2; x < H + 54; x += 8) if (hash(x, y) > 0.5) a.r(x + (y & 4), y, 4, 1, "br0");
  for (const x of [H + 6, H + 41]) { a.r(x - 1, -53, 12, 13, "st3"); a.r(x, -52, 10, 11, "lit1"); a.r(x, -44, 10, 3, "lit0"); a.r(x + 5, -52, 1, 11, "bk0"); a.r(x, -47, 10, 1, "bk0"); }
  a.r(H + 25, -52, 9, 21, "bk1"); a.r(H + 26, -50, 7, 7, "lit1"); a.r(H - 5, -63, 68, 4, "bk0"); a.r(H - 6, -67, 70, 4, "sn2"); a.r(H - 6, -67, 70, 1, "sn3"); for (let x = H - 3; x < H + 62; x += 5) a.r(x, -59, 1, 1 + ((hash(x, 3) * 4) | 0), "ic2");
  a.r(H - 3, -31, 64, 2, "sn1");
  // Linnaeus, looking for something to classify.
  const Z = -103, G = -18;
  a.r(Z - 21, G - 4, 43, 5, "st1"); a.r(Z - 21, G - 5, 43, 1, "sn3"); a.r(Z - 17, G - 13, 35, 8, "st2"); a.r(Z - 17, G - 13, 2, 8, "st1"); a.r(Z + 16, G - 13, 2, 8, "st3"); a.r(Z - 18, G - 15, 37, 2, "st3"); a.r(Z - 18, G - 16, 37, 1, "sn3"); a.r(Z + 4, G - 11, 9, 4, "st1");
  for (let k = 0; k < 18; k++) { const w = 11 + (k >> 3); a.r(Z - w, G - 34 + k, w * 2 + 1, 1, "st2"); a.r(Z - w, G - 34 + k, 2, 1, "st1"); a.r(Z + w - 1, G - 34 + k, 2, 1, "st3"); }
  a.r(Z - 13, G - 37, 27, 3, "st3"); a.r(Z - 13, G - 34, 27, 1, "st0"); a.r(Z - 13, G - 38, 27, 1, "sn3"); write(a, Z - 9, G - 28, "LINNE", "st0");
  a.rows(Z - 7, G - 69, LINNE, { W: "sn3", w: "sn2", C: "#79c4a8", c: "#4a9284", u: "#255a5a" }); a.edge(Z - 9, G - 71, Z + 9, G - 39);
  // The tall masts, all bent the same way, as if the wind won.
  const heads: Spot[] = [];
  for (const [x, base, h] of [[-66, -54, 66], [-2, -55, 68], [62, -54, 66], [112, -27, 94]] as const) {
    let was: number = x; for (let i = 0; i < h; i++) { const u = i / h, X = Math.round(x + 19 * u ** 2.7); a.r(was, base - i, X - was + 2, 1, "ir0"); a.p(X + 1, base - i, "ir1"); was = X; }
    a.r(was - 1, base - h, 13, 2, "ir0"); a.r(was + 1, base - h + 2, 10, 2, "lit2"); a.r(was + 1, base - h + 4, 10, 1, "lit1"); a.r(was - 1, base - h - 1, 13, 1, "sn3"); a.r(x - 1, base - 5, 4, 5, "ir0"); a.r(x - 2, base - 1, 6, 2, "ir0"); a.r(x - 3, base + 1, 8, 1, "sn3");
    heads.push({ x: was + 6, y: base - h + 4, r: 30 });
  }
  // Park sign: green board, red cap on the post.
  a.r(82, -37, 2, 27, "ir0"); a.r(82, -41, 2, 4, "#c9352f"); a.r(84, -36, 27, 11, "#1f4a3e"); a.r(84, -36, 27, 1, "sn3"); a.r(84, -26, 27, 2, "#e8d9b8"); write(a, 86, -33, "MIDWAY", "#f1e2c6"); a.r(79, -10, 8, 1, "sn3");
  a.r(-210, -11, 420, 3, "sn2"); for (let x = -210; x < 210; x++) if (hash(x >> 2, 6) > 0.4) a.p(x, -10, "sn3");
  // Someone's sled.
  a.rows(38, -17, ["...........o.", "rrrrrrrrrrro.", ".o..o...o.o..", "ooooooooooo.."], O);
  return { art: a, back: far, lamps: [...heads, { x: H + 29, y: -44, r: 34 }], naps: [] };
}

const LETTERS: Record<string, string[]> = { D: ["##.", "#.#", "#.#", "#.#", "##."], U: ["#.#", "#.#", "#.#", "#.#", "###"], C: ["###", "#..", "#..", "#..", "###"], B: ["##.", "#.#", "##.", "#.#", "##."], O: ["###", "#.#", "#.#", "#.#", "###"], K: ["#.#", "#.#", "##.", "#.#", "#.#"], S: ["###", "#..", "###", "..#", "###"], "5": ["###", "#..", "##.", "..#", "##."], "7": ["###", "..#", ".#.", ".#.", ".#."], T: ["###", ".#.", ".#.", ".#.", ".#."], H: ["#.#", "#.#", "###", "#.#", "#.#"], E: ["###", "#..", "##.", "#..", "###"], G: ["###", "#..", "#.#", "#.#", "###"], A: [".#.", "#.#", "###", "#.#", "#.#"], M: ["#.#", "###", "###", "#.#", "#.#"], R: ["##.", "#.#", "##.", "#.#", "#.#"], L: ["#..", "#..", "#..", "#..", "###"], I: ["###", ".#.", ".#.", ".#.", "###"], N: ["##.", "#.#", "#.#", "#.#", "#.#"], W: ["#.#", "#.#", "###", "###", "#.#"], Y: ["#.#", "#.#", ".#.", ".#.", ".#."], V: ["#.#", "#.#", "#.#", "#.#", ".#."], "6": ["###", "#..", "###", "#.#", "###"], " ": ["...", "...", "...", "...", "..."] };
export const write = (a: Art, x: number, y: number, s: string, c: Ink) => [...s].forEach((ch, i) => a.rows(x + i * 4, y, LETTERS[ch] ?? LETTERS[" "], { "#": c }));

/** 6. 57th Street: a bookshop, then the Metra tracks, then the museum. */
function street(a: Art, back: Art): Place {
  const B = -9;
  // The museum over the tracks: low copper domes, a pediment, stone women holding up the attic, tall columns.
  const M = 82, stone = (x: number, y: number, w: number, h: number) => { back.r(x, y, w, h, "mi1"); back.r(x + w - 1, y, 1, h, "mi2"); };
  back.oval(M, -113, 21, 14, (x, y) => (y > -113 ? null : x > M + 8 ? "cu1" : (x - M + 40) % 6 === 0 ? "ev1" : "cu0")); back.r(M - 3, -130, 7, 4, "cu0"); back.r(M + 1, -130, 3, 4, "cu1"); back.r(M - 23, -113, 47, 3, "mi2");
  stone(M - 78, -93, 157, 40); back.r(M - 79, -95, 159, 2, "mi2"); back.r(M - 79, -96, 159, 1, "sn2"); for (let x = M - 74; x < M + 74; x += 9) { back.r(x, -90, 3, 34, "mi2"); back.r(x + 3, -90, 1, 34, "mi0"); }
  for (const x of [M - 78, M + 62]) { stone(x, -99, 17, 46); back.r(x - 1, -101, 19, 2, "mi2"); back.r(x - 1, -102, 19, 1, "sn2"); back.r(x + 5, -92, 7, 26, "mi0"); }
  stone(M - 30, -108, 61, 54); for (let k = 0; k < 11; k++) { const w = Math.round(((k + 1) / 11) * 33); back.r(M - w, -119 + k, w * 2 + 1, 1, "mi1"); back.r(M - w, -119 + k, 4, 1, "sn2"); back.r(M + w - 3, -119 + k, 4, 1, "sn2"); } back.r(M - 33, -108, 67, 2, "mi2"); back.r(M - 33, -106, 67, 1, "mi0"); back.r(M - 1, -122, 3, 4, "mi2");
  for (let i = 0; i < 6; i++) { const x = M - 26 + Math.round(i * 10.2); back.r(x, -104, 3, 9, "mi2"); back.r(x - 1, -102, 1, 6, "mi0"); back.p(x + 1, -105, "mi2"); back.p(x, -104, "mi0"); if (i < 5) { back.r(x + 5, -102, 4, 4, "mi0"); back.r(x + 6, -101, 2, 2, "mi1"); } }
  back.r(M - 33, -95, 67, 2, "mi2"); back.r(M - 33, -93, 67, 1, "mi0"); back.r(M - 26, -92, 53, 36, "mi0"); for (let i = 0; i < 6; i++) { const x = M - 26 + Math.round(i * 9.8); back.r(x, -92, 4, 36, "mi2"); back.r(x, -92, 1, 36, "mi1"); back.r(x - 1, -92, 6, 2, "mi2"); }
  // Embankment carrying the tracks behind the shop.
  wall(back, -210, -64, 220, 60, 0, false); for (let j = 0; j < 60; j++) for (let x = -210; x < 10; x++) if (back.g(x, -64 + j)) { if (back.is(x, -64 + j, "st2")) back.p(x, -64 + j, "mi1"); else if (back.is(x, -64 + j, "st1")) back.p(x, -64 + j, "mi0"); else back.p(x, -64 + j, "mi2"); } back.r(-210, -65, 220, 2, "sn2");
  // Upstairs brick, downstairs books.
  a.r(-126, B - 76, 108, 77, "br1"); a.r(-126, B - 76, 2, 77, "br0"); a.r(-19, B - 76, 1, 77, "rf2");
  for (let y = B - 74; y < B - 38; y += 3) for (let x = -124; x < -20; x += 6) { const n = hash((x + 200) / 18 | 0, y / 9 | 0); if (n > 0.45 && hash(x, y) > 0.3) a.r(x + ((y / 3) & 1) * 3, y, 4, 1, "br0"); if (n < 0.2) a.r(x, y + 1, 3, 1, "rf2"); }
  a.r(-129, B - 80, 114, 4, "st2"); a.r(-129, B - 81, 114, 1, "st3"); a.r(-129, B - 76, 114, 1, "br0"); for (let x = -126; x < -18; x += 6) a.r(x, B - 76, 3, 3, "st1"); a.settle(-130, B - 86, -14, B - 78, 3);
  a.r(-116, B - 92, 9, 14, "br0"); a.r(-114, B - 92, 7, 14, "br1"); a.r(-117, B - 94, 11, 2, "sn3");
  for (const x of [-117, -93, -61, -37]) { a.r(x - 1, B - 68, 13, 22, "st2"); a.r(x, B - 67, 11, 19, x === -93 ? "lit1" : "gl0"); a.r(x, B - 58, 11, 1, "st3"); a.r(x + 5, B - 67, 1, 19, "st3"); a.r(x - 2, B - 47, 15, 2, "st3"); a.r(x - 2, B - 48, 15, 1, "sn3"); if (x !== -93) a.r(x + 7, B - 66, 3, 5, "gl1"); }
  a.rows(-91, B - 53, CAT, { o: "ink", O: "bk0", e: "lit2" });
  a.r(-126, B - 41, 108, 41, "ev0"); a.r(-126, B - 41, 108, 1, "ev1"); a.r(-126, B - 39, 108, 9, "rf0"); a.r(-126, B - 30, 108, 1, "lit0"); write(a, -98, B - 37, "57TH BOOKS", "lit2"); 
  // Window: shelves behind, stacks in front.
  a.r(-121, B - 28, 60, 25, "lit1"); a.r(-121, B - 28, 60, 2, "lit0");
  const spines: Ink[] = ["#a01c2f", "#3f5f96", "#3f7d5a", "#d9a62e", "#e8d9b8", "#6b3f6e", "#c9622e"];
  for (const y of [B - 21, B - 13]) { a.r(-121, y, 60, 1, "bk1"); for (let x = -120; x < -62; ) { const w = 1 + ((hash(x, y) * 2.6) | 0), h = 4 + ((hash(x, y + 1) * 2.5) | 0); if (hash(x, y + 2) > 0.16) a.r(x, y - h, w, h, spines[(hash(x, y + 3) * 7) | 0]); x += w; } }
  for (const [x, n] of [[-117, 7], [-106, 4], [-96, 8], [-84, 5], [-74, 9]] as const) for (let i = 0; i < n; i++) { const w = 7 + ((hash(x, i) * 4) | 0); a.r(x + ((hash(i, x) * 3) | 0), B - 5 - i * 2, w, 2, spines[(hash(x, i + 9) * 7) | 0]); a.r(x + ((hash(i, x) * 3) | 0) + w - 2, B - 5 - i * 2, 1, 2, "#e8d9b8"); }
  for (const x of [-122, -92, -61]) a.r(x, B - 29, 1, 27, "ev1"); a.r(-123, B - 3, 63, 3, "ev0"); a.r(-123, B - 3, 63, 1, "ev1");
  a.r(-54, B - 28, 17, 29, "bk1"); a.r(-52, B - 26, 13, 17, "lit1"); a.r(-52, B - 14, 13, 5, "lit0"); a.r(-50, B - 21, 8, 5, "#e8d9b8"); a.r(-48, B - 19, 4, 1, "#a01c2f"); a.p(-40, B - 7, "lit2"); a.r(-46, B - 26, 1, 17, "bk1");
  a.r(-33, B - 27, 12, 20, "bk0"); a.r(-32, B - 26, 10, 18, "gl0"); a.r(-32, B - 14, 10, 6, "#e8d9b8"); a.r(-30, B - 12, 6, 1, "#a01c2f"); a.r(-30, B - 10, 4, 1, "#33283e");
  // Awning with snow on it.
  for (let x = -125; x < -58; x++) { a.r(x, B - 30, 1, 5, ((x + 200) / 5 | 0) % 2 ? "#a01c2f" : "#e8d9b8"); a.p(x, B - 25, ((x + 200) / 5 | 0) % 2 ? "rf1" : "st2"); a.r(x, B - 32, 1, 2, "sn2"); a.p(x, B - 32, "sn3"); }
  // The dollar cart, optimistically left out.
  a.r(-14, B - 8, 14, 6, "bk1"); a.r(-15, B - 12, 16, 1, "sn3"); a.r(-15, B - 11, 16, 3, "sn2"); a.p(-12, B - 2, "ink"); a.p(-3, B - 2, "ink"); a.r(-13, B - 1, 3, 2, "ink"); a.r(-4, B - 1, 3, 2, "ink"); for (let x = -13; x < -1; x += 2) a.r(x, B - 7, 1, 4, spines[(hash(x, 3) * 7) | 0]);
  // Viaduct.
  const D = -64;
  a.r(6, D, 206, 5, "st1"); a.r(6, D - 1, 206, 1, "sn3"); a.r(6, D + 5, 206, 13, "br0"); a.r(6, D + 5, 206, 1, "ink"); a.r(6, D + 16, 206, 2, "rf1");
  for (let x = 8; x < 212; x += 9) { a.r(x, D + 6, 1, 10, "rf1"); for (let y = D + 7; y < D + 15; y += 3) a.p(x + 3, y, "br1"); }
  for (let x = 10; x < 212; x += 6) { a.r(x, D - 7, 1, 7, "ir0"); } a.r(6, D - 7, 206, 1, "ir1");
  a.r(6, D + 18, 206, B - D - 17, "ink"); a.r(6, D + 18, 206, 9, "ir0");
  for (let x = 14; x < 112; x++) { const y0 = B - 14 - Math.round(((112 - x) / 98) * 2); a.r(x, y0, 1, B - y0 + 1, "wa0"); a.r(x, B - 4, 1, 5, "sn0"); }
  a.r(36, B - 26, 64, 13, "gl0"); a.r(36, B - 14, 64, 1, "sn1"); for (let x = 40; x < 98; x += 11) { a.r(x, B - 22, 4, 9, "mi0"); a.p(x + 1, B - 19, "lit1"); }
  a.r(20, D + 26, 88, 1, "ir1"); for (const x of [40, 74]) { a.r(x, D + 24, 10, 2, "lit2"); a.r(x + 1, D + 26, 8, 1, "lit0"); }
  for (const x of [6, 58, 106]) { wall(a, x, D + 18, 12, B - D - 17); a.r(x - 2, D + 17, 16, 3, "st3"); a.r(x - 2, D + 20, 16, 1, "st0"); a.r(x - 2, B - 3, 16, 4, "st1"); a.r(x - 2, B - 4, 16, 1, "sn3"); }
  wall(a, 118, D + 18, 94, B - D - 17, 1); a.r(118, D + 18, 94, 2, "st2"); for (let x = 136; x < 212; x += 22) { a.r(x, D + 24, 14, 24, "st0"); a.r(x + 1, D + 25, 13, 22, "st1"); }
  // Copper-roofed platform shelter, catenary masts and the wire.
  a.r(134, D - 7, 60, 7, "ir1"); a.r(134, D - 9, 60, 2, "lit0"); for (const x of [140, 160, 180]) a.r(x, D - 21, 2, 13, "ir0"); for (let k = 0; k < 6; k++) { a.r(132 + 3 - (k >> 1), D - 26 + k, 60 + k, 1, k < 2 ? "sn2" : "cu1"); if (k > 1) for (let x = 134; x < 194; x += 5) a.p(x, D - 26 + k, "cu0"); } a.r(131, D - 20, 66, 1, "ev0");
  a.r(142, D - 19, 18, 9, "#2f4f8f"); write(a, 144, D - 17, "57TH", "#f1e2c6");
  for (const x of [22, 126]) { for (let y = D - 40; y < D; y++) { a.p(x, y, "ir0"); a.p(x + 4, y, "ir0"); a.p(x + ((y & 7) < 4 ? y & 3 : 3 - (y & 3)) + 0, y, "ir1"); } a.r(x - 9, D - 36, 23, 1, "ir0"); a.r(x - 9, D - 35, 1, 5, "ir0"); a.r(x + 13, D - 35, 1, 5, "ir0"); a.r(x - 1, D - 41, 7, 1, "sn3"); }
  a.r(-14, D - 30, 220, 1, "ir1"); for (let x = -14; x < 206; x++) { const u = (((x - 24) % 104) + 104) % 104 / 104; a.p(x, D - 36 + Math.round(Math.sin(u * Math.PI) * 4), "ir1"); }
  // A brown-brick three-flat, which is where everybody lives by fourth year. Trains leave behind it.
  const X = -210; a.r(X, -104, 44, 97, "bk1"); a.r(X, -104, 2, 97, "bk0"); a.r(X + 43, -104, 1, 97, "bk2"); for (let y = -100; y < -10; y += 3) for (let i = 2; i < 40; i += 6) if (hash(X + i, y) > 0.55) a.r(X + i + (y & 1) * 3, y, 4, 1, "bk0");
  a.r(X - 2, -108, 48, 4, "st2"); a.r(X - 2, -108, 48, 1, "st3"); for (let x = X; x < X + 44; x += 4) a.r(x, -104, 2, 2, "st1"); a.r(X - 2, -111, 48, 3, "sn2"); a.r(X - 2, -111, 48, 1, "sn3");
  a.r(X + 4, -98, 27, 91, "bk2"); a.r(X + 4, -98, 5, 91, "bk1"); a.r(X + 30, -98, 1, 91, "st2");
  for (const [f, y] of [-94, -66, -38].entries()) { a.r(X + 3, y + 17, 29, 2, "st3"); a.r(X + 3, y + 16, 29, 1, "sn3"); a.r(X + 3, y - 3, 29, 2, "st2"); for (const [x, w] of [[5, 4], [11, 11], [25, 4]] as const) { a.r(X + x, y, w, 15, f === 1 ? "lit1" : "gl0"); a.r(X + x, y + 7, w, 1, "st3"); if (f !== 1) a.r(X + x + w - 2, y + 1, 1, 5, "gl1"); else a.r(X + x, y + 12, w, 3, "lit0"); } }
  a.r(X + 13, -56, 3, 5, "ev0"); a.r(X + 12, -59, 5, 3, "ev1"); a.r(X + 13, -51, 3, 2, "#b0563c");
  a.r(X + 34, -34, 8, 22, "st1"); a.r(X + 35, -32, 6, 20, "#7a2a34"); a.r(X + 36, -30, 4, 8, "lit1"); for (let k = 0; k < 4; k++) { a.r(X + 33 - k, -12 + k * 1, 11 + k, 1, k ? "st2" : "sn3"); }
  spruce(a, 190, B + 2, 126, 30, 3); spruce(a, 214, B + 2, 88, 20, 8);
  for (const s of [[136, 24, 9]] as const) shrub(a, s[0], B + 2, s[1], s[2], s[0]);
  lamp(a, -134, B + 2, 36); tree(a, -152, B, 76, 27); lamp(a, 128, B + 2, 36);
  return { art: a, back, lamps: [{ x: -133, y: B - 29, r: 30 }, { x: 129, y: B - 29, r: 30 }, { x: -90, y: B - 14, r: 36 }, { x: 45, y: D + 26, r: 26 }, { x: 79, y: D + 26, r: 26 }], naps: [] };
}

/** Where the snow gives way to rock, as a slant that starts at the Point and runs down past 57th Street. In the Point's own x. */
const bankEdge = (y: number) => Math.round(-146 - Math.max(0, y - 8) * 1.1 + Math.sin(y / 8) * 3 + Math.sin(y / 17 + 1) * 10);
let SHORE: Art | undefined;
/** Four courses of tumbled limestone, then open water with plates of ice. */
function shoreline(): Art {
  const R = 440, W = 400, a = new Art(W + R, DOWN, W, 0);
  for (let x = -W; x < R; x++) {
    a.r(x, 7, 1, 88, "st0"); a.r(x, 7, 1, 5, "sn1");
  }
  const sea = () => { for (let x = -W; x < R; x++) { a.r(x, 95, 1, DOWN, "wa1"); for (let k = 0; k < 9; k++) { const n = hash((x + 900) >> 4, k + 60); if (n > 0.6) a.p(x, 98 + k * 12 + (((x + 900) >> 4) & 3), n > 0.85 ? "ic2" : "wa2"); else if (n < 0.2) a.p(x, 102 + k * 12, "wa0"); } } };
  for (let j = 0; j < 4; j++) for (let x = -W + ((hash(j, 41) * 30) | 0); x < R; ) {
    const w = 26 + ((hash(x + 500, j) * 48) | 0), sink = j === 3 ? hash(x, 77) * 9 : hash(x + 500, j + 9) * 4, y = Math.round(8 + j * 20 + sink), h = 24, lean = (hash(x, j + 21) - 0.5) * 6, cut = 1 + ((hash(x, j + 31) * 2) | 0), split = 0.42 + hash(x, j + 13) * 0.3;
    for (let i = 0; i < w; i++) {
      const X = x + i, ends = Math.min(i, w - 1 - i), Y = Math.round(y + lean * (i / w) + (ends < cut ? cut - ends : 0) * 0.8), cap = 5 + ((hash(x, j + 5) * 3) | 0) + (hash((X + 500) >> 3, j + 3) > 0.7 ? 1 : 0);
      a.r(X, Y, 1, h, i === w - 1 ? "ink" : i > w * split ? "st2" : "st1"); if (i === w - 2 || i === w - 3) a.r(X, Y, 1, h, "st3"); if (i < 2) a.r(X, Y, 1, h, "st0");
      a.r(X, Y, 1, cap, "sn2"); a.p(X, Y, "sn3"); a.p(X, Y + cap - 1, "sn1"); a.p(X, Y + cap, "st0"); if (hash((X + 500) >> 1, j + 40) > 0.9) a.p(X, Y + cap, "sn2");
      a.r(X, Y + h - 6, 1, 6, "st0"); a.r(X, Y + h - 3, 1, 3, "ink");
    }
    for (let i = 0; i < w / 9; i++) { const X = x + 4 + hash(x + i, j) * (w - 14), n = 3 + hash(i, x + 3) * 7; a.r(X, y + 11 + ((hash(i, x) * 7) | 0), n, 1, X > x + w * split ? "st1" : "st0"); if (hash(i, x + 8) > 0.6) a.r(X + 1, y + 12 + ((hash(i, x) * 7) | 0), n - 1, 1, "st3"); }
    if (hash(x, j + 3) > 0.66) for (let i = 0; i < 12; i += 2) a.r(x + 6 + i, y + 7, 1, 2 + ((hash(i, x) * 6) | 0), "ic2");
    x += w;
  }
  sea();
  for (let x = -W; x < R; x++) { const y = 92 + Math.round(wave(x, 3) * 0.3); a.r(x, y, 1, 7, "wa1"); a.p(x, y, "ic2"); a.p(x, y + 1, "wa0"); a.p(x, y + 2, "wa0"); }
  for (let i = 0; i < 62; i++) { const x = -W + hash(i, 70) * 820, y = 104 + hash(i, 71) * 90, w = 8 + hash(i, 72) * 15; a.oval(Math.round(x), Math.round(y) + 1, Math.round(w), 3, "wa0"); a.oval(Math.round(x), Math.round(y), Math.round(w), 3, "ic1"); a.oval(Math.round(x), Math.round(y) - 1, Math.round(w) - 2, 2, "ic2"); if (hash(i, 73) > 0.6) a.r(x - w * 0.3, y - 1, w * 0.5, 1, "sn3"); }
  return a;
}
/** Lays the shore over whatever snow is already there. off turns this place's x into the Point's x. */
function lay(a: Art, off: number, x0: number, x1: number) {
  const s = (SHORE ??= shoreline());
  for (let y = 7; y < DOWN; y++) for (let x = x0, e = bankEdge(y); x < x1; x++) {
    const X = x + off, v = X >= e && X + s.ox >= 0 ? s.d[y * s.w + X + s.ox] : 0;
    if (X === e - 1) a.p(x, y, "sn3"); else if (X === e - 2 || X === e - 3) a.p(x, y, "sn2"); if (!v) continue;
    a.d[(y + a.oy) * a.w + x + a.ox] = v; if (X < e + 2) a.p(x, y, y > 98 ? "wa0" : "st0");
  }
}

/** 7. Promontory Point: field house, council ring, step rocks, the whole lake. */
function point(a: Art): Place {
  const B = -10, R = 440;
  ground(a, -210, -66, 7 * GAP); for (let x = -122; x < -66; x++) for (let y = -6; y < 9; y++) if (Math.abs(y - 1) > 7 * (1 - (x + 122) / 56)) a.p(x, y, "sn2");
  for (let x = -66; x < R; x++) { const far = x > -40 ? Math.min(4, (x + 40) / 30) : 0; a.r(x, -12 + far + Math.round(wave(x, 1) * 0.15), 1, 30, "sn2"); a.p(x, -12 + far + Math.round(wave(x, 1) * 0.15), "sn3"); }
  // Field house: rough stone, low roofs, small round tower.
  const stone = (x: number, y: number, w: number, h: number) => { a.r(x, y, w, h, "st2"); for (let j = 0; j < h; j += 3) for (let i = 0; i < w; i += 5) { const n = hash(x + i, y + j); if (n > 0.35) a.r(x + i + (j % 2) * 2, y + j, 3 + ((n * 3) | 0), 1, n > 0.75 ? "st3" : "st1"); } a.r(x, y, 1, h, "st1"); a.r(x + w - 1, y, 1, h, "st3"); };
  const wing = (x: number, w: number, lit: number) => {
    stone(x, B - 24, w, 25);
    for (let j = 0; j < 20; j++) { const X = x - 3 + Math.round(j * 0.5), W = w + 6 - j; a.r(X, B - 25 - j, W, 1, j % 4 === 3 ? "bk0" : "bk1"); for (let k = 0; k < W; k++) if (hash((X + k) >> 1, j) > 0.8) a.p(X + k, B - 25 - j, j % 4 === 3 ? "bk1" : "bk2"); }
    a.r(x - 4, B - 24, w + 8, 1, "cu1"); a.r(x - 4, B - 23, w + 8, 1, "st0");
    for (let k = 0; k < w - 13; k++) { const X = x + 7 + k, d = Math.round(7 + Math.sin(X / 5) * 2 + Math.sin(X / 11 + 1) * 3); a.r(X, B - 45, 1, d, "sn2"); a.p(X, B - 45, "sn3"); a.p(X, B - 45 + d, "sn1"); }
    for (let X = x + 8, n = 0; X < x + w - 12; X += 20, n++) { a.r(X - 1, B - 19, 13, 14, "st3"); a.r(X, B - 18, 11, 12, n === lit ? "lit1" : "gl0"); for (const q of [3, 7]) a.r(X + q, B - 18, 1, 12, "bk0"); a.r(X, B - 12, 11, 1, "bk0"); }
  };
  wing(-206, 72, 2); wing(-104, 40, 0);
  // The tower: round, tapering, copper gutter, small cone, weathervane.
  const cx = -118;
  for (let j = 0; j < 72; j++) {
    const hw = Math.round(14 + (j / 72) * 3), y = B - 71 + j;
    for (let x = -hw; x <= hw; x++) { const u = x / hw, n = hash(((x + 60 + (j >> 2) * 3) / 5) | 0, (j / 3) | 0); a.p(cx + x, y, u < -0.72 ? "st0" : u < -0.3 ? (n > 0.55 ? "st1" : "st2") : u > 0.88 ? "st2" : u > 0.35 ? (n > 0.6 ? "st2" : "st3") : j % 3 === 2 && n > 0.5 ? "st1" : n > 0.82 ? "st3" : "st2"); }
  }
  a.r(cx - 16, B - 74, 33, 3, "cu0"); a.r(cx - 16, B - 74, 33, 1, "cu1"); a.r(cx + 6, B - 73, 10, 1, "cu1"); a.r(cx - 15, B - 71, 31, 1, "st0"); a.r(cx - 15, B - 75, 31, 1, "sn3");
  for (let k = 0; k < 17; k++) { const w = 1 + Math.round(k * 0.78); a.r(cx - w, B - 92 + k, w * 2 + 1, 1, k % 3 === 2 ? "rf0" : "bk1"); a.r(cx + Math.round(w * 0.25), B - 92 + k, w - Math.round(w * 0.25) + 1, 1, k % 3 === 2 ? "bk1" : "bk2"); const n = Math.round(w * (k < 11 ? 0.75 : 0.75 - (k - 10) * 0.12)); a.r(cx - w, B - 92 + k, Math.max(1, n), 1, "sn2"); if (k % 4 === 0) a.p(cx - w + n, B - 92 + k, "sn3"); }
  a.r(cx, B - 100, 1, 8, "ir0"); a.r(cx - 1, B - 94, 3, 2, "cu1"); a.rows(cx - 5, B - 104, ["..oo....", "ooooo..o", "o.oooooo", "...o.oo."], { o: "ir0" });
  for (const x of [cx - 9, cx - 3, cx + 3]) { a.r(x, B - 64, 5, 7, "ink"); a.r(x + 1, B - 63, 3, 5, "gl1"); } a.r(cx - 10, B - 57, 19, 1, "st3"); a.r(cx + 12, B - 63, 2, 6, "gl0");
  a.r(cx - 5, B - 40, 9, 12, "bk0"); a.r(cx - 4, B - 39, 7, 11, "lit1"); a.r(cx - 1, B - 39, 1, 11, "bk0"); a.r(cx - 8, B - 30, 15, 1, "bk1"); a.r(cx - 8, B - 31, 15, 1, "sn3"); for (let x = cx - 8; x <= cx + 6; x += 3) a.r(x, B - 30, 1, 5, "bk1"); a.r(cx - 8, B - 25, 15, 2, "bk0"); a.r(cx - 7, B - 23, 2, 2, "bk0"); a.r(cx + 4, B - 23, 2, 2, "bk0");
  arch(a, cx, B, 17, 20, "st3", 7); arch(a, cx, B, 14, 18, (x, y) => (B - y > 12 ? "gl1" : x === cx ? "ink" : "#b06a48"), 6); a.r(cx - 7, B - 12, 14, 1, "bk1"); a.p(cx - 2, B - 6, "lit2"); a.p(cx + 1, B - 6, "lit2");
  shrub(a, -146, B + 2, 18, 7, 4); shrub(a, -88, B + 2, 20, 7, 9); shrub(a, -60, B + 2, 22, 8, 5); shrub(a, -205, B + 2, 26, 13, 6);
  // Council ring.
  a.oval(-28, -8, 17, 3, "st1"); a.oval(-28, -9, 14, 2, "sn1"); for (const x of [-46, -38, -30, -22, -14]) { a.r(x, -9, 6, 4, "st2"); a.r(x, -10, 6, 1, "sn3"); a.r(x + 5, -9, 1, 4, "st3"); }
  spruce(a, -230, 1, 126, 30, 3); spruce(a, -206, 1, 88, 20, 8);
  lay(a, 0, -210, R);
  return { art: a, lamps: [], naps: [] };
}

const BIKE = ["......sss..........", "...tttttt....sss...", ".....t.....tttt....", ".....tt.....t......", "..ooottttttttooo...", ".o...t......to..o..", "o....tt....t.o...o.", "o.....tttttt.o...o.", "WWWWWWWWWWWWWWWWWWW", "wwwwwwwwwwwwwwwwwww"];
const CONE = ["..oo..", "..rr..", ".occo.", ".rrrr.", "occcco", "orrrro", "oooooo"];
/** Small things in the near snow, seen on wide screens to the left and right of the card. */
function near(a: Art, i: number) {
  const prints = (x: number, y: number, n: number, dx: number, dy: number, gap = 7) => { for (let k = 0; k < n; k++) { const X = Math.round(x + k * dx * gap), Y = Math.round(y + k * dy * gap + (k & 1) * 3); a.r(X, Y, 2, 1, "sn0"); a.p(X + 1, Y - 1, "sn0"); a.p(X, Y + 1, "sn3"); } };
  if (i === 0) {
    for (const x of [-186, -160, -134]) { a.rows(x, 26, BIKE, O); a.r(x + 5, 25, 7, 2, "sn3"); } a.r(-192, 37, 86, 2, "sn2"); a.r(-192, 36, 86, 1, "sn3");
    // Snow angel, wings and all, and one lost mitten.
    a.r(114, 12, 32, 27, "ink"); a.r(115, 13, 30, 24, "bk1"); a.r(117, 15, 26, 20, "#26304e"); write(a, 120, 17, "KUVIA", "lit2"); write(a, 122, 24, "6 AM", "lit1"); a.r(121, 32, 14, 1, "#f1e2c6"); a.p(133, 31, "#f1e2c6"); a.p(133, 33, "#f1e2c6"); a.r(113, 10, 34, 3, "sn2"); a.r(113, 10, 34, 1, "sn3"); a.r(115, 37, 3, 6, "bk0"); a.r(142, 37, 3, 6, "bk0"); a.r(110, 42, 40, 1, "sn3"); // it starts at six and they mean it
    a.oval(174, 42, 7, 6, "sn0"); a.oval(174, 32, 4, 3, "sn0"); for (let k = 0; k < 15; k++) { a.r(166 - k, 38 + k * 0.35 - 3, 2, 8 - k * 0.3, "sn0"); a.r(181 + k, 38 + k * 0.35 - 3, 2, 8 - k * 0.3, "sn0"); } a.r(152, 34, 14, 1, "sn3"); a.r(183, 34, 14, 1, "sn3"); a.oval(170, 52, 3, 5, "sn0"); a.oval(178, 52, 3, 5, "sn0");
    a.rows(160, 58, [".rr..", "rrrr.", "rRrrr", "rRrr.", "cccc."], O);
  }
  if (i === 1) {
    // Duck housing.
    a.oval(-162, 44, 22, 17, (x, y) => (y > 48 ? null : x > -150 ? "sn3" : x < -174 ? "sn1" : "sn2")); for (const [y, s] of [[32, 0], [38, 5], [44, 2]] as const) for (let x = -182 + s; x < -142; x += 9) { if (a.is(x, y, "sn2") || a.is(x, y, "sn3")) { a.r(x, y, 7, 1, "sn1"); a.r(x, y, 1, 5, "sn1"); } }
    a.oval(-152, 46, 7, 9, (x, y) => (y > 48 ? null : "ink")); a.oval(-152, 47, 5, 7, (x, y) => (y > 48 ? null : "lit0")); a.r(-154, 44, 4, 4, "lit1"); a.r(-184, 49, 46, 1, "sn3"); a.r(-162, 29, 21, 8, "bk1"); a.r(-162, 29, 21, 1, "sn3"); write(a, -159, 31, "DUCK", "#f1e2c6"); prints(-136, 46, 12, 0.9, -0.28);
    for (const [x, y] of [[138, 34], [151, 40], [165, 38]] as const) a.rows(x, y, DUCK, O); a.oval(152, 49, 26, 2, "sn1"); prints(180, 40, 5, 1, 0.1);
  }
  if (i === 2) {
    // A dining hall tray, used correctly.
    for (let k = 0; k < 90; k++) { a.p(-200 + k, 24 + Math.round(k * 0.28), "sn0"); a.p(-200 + k, 33 + Math.round(k * 0.28), "sn0"); }
    a.rows(-116, 38, ["......ooooo.....", ".....okkkkko....", ".....okcceco....", ".....orrrrro....", "...oooNNNNNoo...", "..occNNNNNNcco..", "..oooNNNNNNooo..", "oooooqqqqqqooooo", "oBBBBBBBBBBBBBBo", ".oooooooooooooo."], O);
    a.r(140, 36, 40, 14, "sn2"); for (let x = 140; x < 180; x += 10) { a.r(x, 31, 6, 6, "sn2"); a.r(x, 31, 6, 1, "sn3"); a.r(x + 5, 32, 1, 5, "sn3"); } for (const y of [40, 45]) for (let x = 142 + (y & 1) * 4; x < 178; x += 8) a.r(x, y, 6, 1, "sn1"); a.r(140, 36, 1, 14, "sn1"); a.r(138, 50, 44, 1, "sn0"); a.r(160, 16, 1, 16, "bk1"); a.rows(161, 16, ["rrrrrr.", "rrrrrrr", "rrrrr..", "rrrr..."], O); a.rows(128, 46, [".WW.", "WWWw", "wWWw", ".ww."], O); a.rows(122, 47, [".WW.", "WWWw", "wWWw", ".ww."], O);
  }
  if (i === 3) {
    a.oval(-150, 48, 30, 5, "sn2"); a.r(-172, 43, 44, 1, "sn3"); for (const [k, c] of (["#a01c2f", "#e8d9b8", "#3f5f96", "#3f7d5a", "#d9a62e"] as Ink[]).entries()) { const x = -164 + ((hash(k, 2) * 5) | 0), y = 42 - k * 4; a.r(x - 1, y - 1, 24, 5, "ink"); a.r(x, y, 22, 3, c); a.r(x + 19, y, 3, 3, "#f1e2c6"); } a.r(-164, 23, 22, 2, "sn3"); a.r(-163, 22, 18, 1, "sn3");
    a.rows(-134, 34, ["oooo...", "onnooo.", "onno.o.", "oNnooo.", "onno...", "oooo..."], O);
    a.r(134, 38, 48, 4, "bk1"); a.r(134, 37, 48, 2, "sn2"); a.r(134, 36, 48, 1, "sn3"); a.r(134, 26, 48, 4, "bk1"); a.r(134, 24, 48, 2, "sn3"); for (const x of [138, 176]) { a.r(x, 26, 2, 24, "ir0"); a.r(x - 2, 49, 6, 1, "sn3"); } a.rows(146, 30, SLEEPER, O);
  }
  if (i === 4) for (const [k, x] of [-190, -174, -158, -142, 134, 150, 166, 182].entries()) {
    // The choir.
    const y = 48 + (k % 2) * 3, s = hash(k, 5) > 0.5 ? 1 : 0, scarf = (["r", "g", "n", "y"] as const)[k % 4]; a.oval(x, y - 4, 6, 5, "sn2"); a.oval(x + 1, y - 5, 4, 3, "sn3"); a.oval(x, y - 13 - s, 4, 4, "sn2"); a.oval(x + 1, y - 14 - s, 2, 2, "sn3"); a.r(x - 4, y - 9 - s, 9, 2, O[scarf]); a.r(x + 3, y - 8, 2, 5, O[scarf]); a.r(x + 1, y - 13 - s, 2, 2 + (k % 2), "ink"); a.p(x, y - 15 - s, "ink"); a.p(x + 3, y - 15 - s, "ink"); a.r(x - 6, y + 1, 13, 1, "sn0"); if (k % 3 === 0) { a.r(x - 3, y - 18 - s, 8, 1, "ink"); a.r(x - 1, y - 21 - s, 4, 3, "ink"); }
  }
  if (i === 5) {
    // The ice machine, off duty.
    a.r(-196, 26, 46, 20, "#c9d3e6"); a.r(-196, 26, 46, 1, "sn3"); a.r(-196, 40, 46, 3, "#a01c2f"); a.r(-196, 26, 1, 20, "st1"); a.r(-150, 34, 18, 12, "#c9d3e6"); a.r(-150, 34, 18, 1, "sn3"); a.r(-133, 37, 2, 4, "lit2"); a.r(-148, 20, 2, 14, "ir0"); a.r(-148, 30, 9, 4, "ir0"); a.rows(-146, 23, ["oooo.", "oooo.", ".o..."], O); a.r(-198, 22, 50, 4, "sn2"); a.r(-198, 22, 50, 1, "sn3"); for (const x of [-190, -162, -144]) { a.oval(x, 47, 5, 5, "ink"); a.oval(x, 47, 2, 2, "ir1"); } a.r(-200, 52, 72, 1, "sn3"); a.r(-200, 53, 72, 2, "sn2");
    for (const [x, y] of [[134, 44], [141, 45], [138, 39]] as const) a.oval(x, y, 4, 3, "sn2"); a.r(131, 36, 11, 1, "sn3"); prints(150, 30, 9, 0.8, 0.35);
  }
  if (i === 6) {
    // Dibs.
    a.r(-196, 30, 78, 18, "sn0"); a.r(-196, 30, 78, 1, "wa1"); a.r(-200, 26, 6, 22, "sn2"); a.r(-200, 26, 6, 1, "sn3"); a.r(-120, 26, 8, 22, "sn2"); a.r(-120, 26, 8, 1, "sn3"); a.rows(-166, 21, ["oo..........", "onNo........", "oNno........", "onNo........", "oNno........", "onNooooooo..", ".oNnNnNnNno.", ".oooooooooo.", "..o.o..o.o..", "..oo....oo..", "..oo....oo..", ".o..o..o..o."], O); a.rows(-186, 34, CONE, O); a.rows(-138, 36, CONE, O);
    a.r(136, 34, 60, 3, "ir1"); for (let x = 136; x < 196; x += 14) { a.r(x, 34, 2, 14, "ir1"); } a.rows(144, 33, BIKE, O); a.r(148, 32, 9, 2, "sn3"); a.r(132, 47, 68, 2, "sn2"); a.r(132, 46, 68, 1, "sn3");
  }
  if (i === 7) {
    a.rows(-104, 30, ["...WWW.....", "..WWeWy....", "..WWWW.....", ".wwWWW.....", "wwwwWWW....", "kwwwwWW....", ".kkwwW.....", "....y......", "....yy....."], O); a.rows(150, 24, ["...oooo..", "...onnoo.", "...onno.o", "...onnoo.", "...onno..", "...oooo.."], O); a.r(170, 26, 26, 3, "#a01c2f"); a.r(170, 27, 26, 1, "#f1e2c6"); a.r(190, 26, 6, 6, "#a01c2f"); a.r(190, 28, 6, 1, "#f1e2c6");
  }
}

/** How far place i reaches to the left and right of its middle. */
export const reach = (i: number) => [i === 0 ? -470 : -210, i === 7 ? 440 : 210];
/** Builds place i with everything standing on the ground, in three goes. */
export function* build(i: number): Generator<void, Place & { left: number }> {
  const [x0, x1] = reach(i), w = x1 - x0;
  const a = new Art(w, UP + DOWN, -x0, UP);
  if (i !== 7) ground(a, x0, x1, i * GAP);
  yield;
  const body = new Art(w, UP + DOWN, -x0, UP);
  const p = [gate, pond, quad, harper, chapel, (b: Art) => midway(b, new Art(w, UP + DOWN, -x0, UP)), (b: Art) => street(b, new Art(w, UP + DOWN, -x0, UP)), point][i](body);
  yield;
  // Buildings stand behind the near half of the ground.
  if (i === 7) { near(body, 7); return { ...p, left: x0 }; }
  a.put(body, x0, -UP); if (i === 0) bank(a, 1, -36); if (i === 3) bank(a, -1, -35); if (i === 6) lay(a, -GAP, 20, x1); near(a, i);
  return { ...p, art: a, left: x0 };
}
