import { hash, lerp, type Ctx, type Sprite } from "@/pixel/kit";
import { bush, hedge, leafPile, P, R, SLATE, tree, type TreeKind } from "./pal";
import * as B from "./build";
import * as M from "./marks";
import { bits } from "./folk";
import { bigText } from "./font";

export const W = 2240, H = 1664;
/* Terrain ids */
export const GRASS = 0, PAVE = 1, ROAD = 2, WALK = 3, LAKE = 4, POND = 5, BANK = 6, LAWN = 7, SAND = 8, BED = 9, RAIL = 10, BRICKS = 11, RIM = 12, CROSS = 13, FLOWER = 14, LINE = 15;

/* ---------- The route. Stations sit on the corners marked with `at`. ---------- */
type Stop = [x: number, y: number, at?: number];
const ring: Stop[] = []; for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 - (i / 12) * Math.PI; ring.push([432 + Math.cos(a) * 66, 712 + Math.sin(a) * 56]); }
const ROUTE: Stop[] = [
  [432, 388, 0], [352, 389], [352, 452], [432, 452, 100], [512, 452], [512, 534], [432, 536], [432, 656], ...ring, [432, 776, 200],
  [432, 868], [240, 868], [240, 1046], [432, 1048, 300], [900, 1046, 400], [1010, 1048], [1010, 1156], [1060, 1226, 500],
  [1120, 1156], [1120, 1048], [1177, 1048], [1177, 234], [1244, 234], [1244, 166], [1352, 166, 600], [1720, 166], [1772, 226], [1800, 296], [1858, 306], [1956, 316], [2004, 298, 700],
];
type Leg = { x0: number; y0: number; x1: number; y1: number; d: number; len: number };
const legs: Leg[] = []; let total = 0; const marks: [number, number][] = [[0, 0]];
for (let i = 1; i < ROUTE.length; i++) {
  const [x0, y0] = ROUTE[i - 1], [x1, y1, at] = ROUTE[i], len = Math.hypot(x1 - x0, y1 - y0);
  legs.push({ x0, y0, x1, y1, d: total, len }); total += len; if (at !== undefined) marks.push([at, total]);
}
export const LENGTH = total;
export function distAt(pos: number): number { for (let i = 1; i < marks.length; i++) if (pos <= marks[i][0]) { const [a, da] = marks[i - 1], [b, db] = marks[i]; return lerp(da, db, (pos - a) / (b - a)); } return total; }
export function placeAt(d: number): { x: number; y: number; dx: number; dy: number } {
  const l = legs.find((q) => d <= q.d + q.len) ?? legs[legs.length - 1], k = Math.max(0, Math.min(1, (d - l.d) / l.len));
  return { x: lerp(l.x0, l.x1, k), y: lerp(l.y0, l.y1, k), dx: (l.x1 - l.x0) / l.len, dy: (l.y1 - l.y0) / l.len };
}

/** `slim` is a second drawing of the same building, framed for a phone. */
export type Thing = { s: Sprite; x: number; y: number; w: number; h: number; slim?: { s: Sprite; x: number } };
export type World = { ground: HTMLCanvasElement; T: Uint8Array; things: Thing[]; map: HTMLCanvasElement };

export function* buildWorld(): Generator<void, World> {
  const T = new Uint8Array(W * H);
  const box = (x: number, y: number, w: number, h: number, t: number) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) T.fill(t, j * W + Math.max(0, x), j * W + Math.min(W, x + w)); };
  /** Ellipse, with a slightly wandering edge when rough > 0. */
  const oval = (cx: number, cy: number, rx: number, ry: number, t: number, rough = 0) => {
    for (let j = -ry - rough; j <= ry + rough; j++) for (let i = -rx - rough; i <= rx + rough; i++) {
      const a = rough ? Math.atan2(j, i) : 0, w = 1 + (rough ? (Math.sin(a * 3 + cx) * 0.6 + Math.sin(a * 7 + cy) * 0.4) * rough / rx : 0);
      if ((i / rx) ** 2 + (j / ry) ** 2 <= w * w) T[(cy + j) * W + cx + i] = t; }
  };
  const lane = (x0: number, y0: number, x1: number, y1: number, r: number, t: number) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (let k = 0; k <= n; k++) oval(Math.round(lerp(x0, x1, k / n)), Math.round(lerp(y0, y1, k / n)), r, r, t); };

  // Lake Michigan, and the Point sticking out into it
  box(1770, 0, W - 1770, H, LAKE); box(1740, 470, 36, H, SAND);
  oval(1890, 296, 168, 128, GRASS, 14); box(1700, 180, 100, 220, GRASS);
  // The Midway
  box(0, 1128, 1536, 226, BANK); box(0, 1148, 1536, 186, LAWN);
  // Streets
  box(0, 1360, 1740, 40, ROAD); box(0, 1350, 1740, 10, WALK); box(0, 1400, 1740, 12, WALK);
  box(0, 1064, 1740, 40, ROAD); box(0, 1026, 1740, 38, WALK); box(0, 1104, 1740, 14, WALK);
  for (const x of [330, 760]) { box(x, 1104, 46, 256, ROAD); box(x - 8, 1104, 8, 256, WALK); box(x + 46, 1104, 8, 256, WALK); }
  box(1222, 64, 314, 88, WALK); box(0, 174, 1740, 48, ROAD); box(0, 150, 1740, 24, WALK); box(0, 222, 1740, 22, WALK);
  for (const x of [84, 752, 1184]) { box(x - 14, 222, 66, 840, WALK); box(x, 222, 38, 842, ROAD); }
  box(1022, 244, 0, 0, 0); box(790, 820, 394, 34, ROAD); box(790, 808, 394, 12, WALK); box(790, 854, 394, 12, WALK); // 58th
  box(1222, 560, 314, 30, ROAD); box(1222, 550, 314, 10, WALK); box(1222, 590, 314, 10, WALK);
  box(1222, 820, 314, 30, ROAD); box(1222, 810, 314, 10, WALK); box(1222, 850, 314, 10, WALK);
  // crossings
  for (const [x, y, w, h] of [[752, 1028, 38, 34], [1000, 1064, 22, 40], [1109, 1064, 22, 40], [1234, 174, 22, 48], [1184, 226, 38, 16], [418, 174, 28, 48]]) box(x, y, w, h, CROSS);
  for (let x = 10; x < 1740; x += 22) { box(x, 197, 11, 2, LINE); box(x, 1083, 11, 2, LINE); box(x, 1379, 11, 2, LINE); }
  for (let y = 256; y < 1020; y += 22) for (const x of [102, 770, 1202]) if (T[y * W + x] === ROAD) box(x, y, 2, 11, LINE);
  // Campus paths
  box(418, 244, 28, 140, PAVE); box(338, 398, 28, 68, PAVE); box(366, 440, 30, 26, PAVE); box(468, 440, 58, 26, PAVE); box(498, 466, 28, 80, PAVE); box(418, 520, 80, 26, PAVE); box(418, 546, 28, 118, PAVE); box(196, 700, 556, 24, PAVE); box(418, 750, 28, 130, PAVE); box(228, 856, 424, 24, PAVE); box(228, 870, 24, 160, PAVE);
  for (const [x, y] of [[250, 660], [612, 660], [262, 852], [602, 852]]) lane(432, 712, x, y, 6, PAVE);
  box(228, 380, 420, 18, PAVE); box(700, 244, 18, 800, PAVE); box(150, 244, 18, 800, PAVE);
  oval(432, 712, 78, 66, BRICKS); oval(432, 712, 52, 42, GRASS); oval(432, 712, 26, 20, RIM); oval(432, 712, 23, 17, FLOWER);
  // Botany Pond
  // two pools and the neck of water between them, which is where the bridge goes
  oval(493, 419, 104, 20, RIM, 9); oval(388, 494, 98, 31, RIM, 9); box(398, 424, 68, 60, RIM);
  oval(493, 419, 100, 16, POND, 9); oval(388, 494, 94, 27, POND, 9); box(402, 424, 60, 60, POND);
  // Chapel lawn and door paths
  box(884, 1010, 32, 20, PAVE); box(418, 1016, 28, 12, PAVE);
  // The Point
  box(1716, 154, 40, 26, PAVE); lane(1736, 168, 1772, 226, 8, PAVE); lane(1772, 226, 1800, 296, 8, PAVE); lane(1800, 296, 1960, 316, 8, PAVE); lane(1956, 316, 2010, 296, 8, PAVE); lane(1858, 306, 1858, 268, 8, PAVE);
  oval(1962, 352, 22, 16, BRICKS); oval(1962, 352, 8, 6, BED); oval(1776, 372, 18, 13, BRICKS); oval(1776, 372, 7, 5, BED);
  // Railway embankment and the Drive
  box(1536, 0, 68, H, RAIL); box(1660, 244, 48, H - 244, ROAD); box(1660, 0, 48, 150, ROAD);
  for (let y = 6; y < H; y += 22) if (T[y * W + 1683] === ROAD) box(1683, y, 2, 11, LINE);

  const ground = document.createElement("canvas"); ground.width = W; ground.height = H;
  const g = ground.getContext("2d")!;
  yield; yield* paint(g, T); yield;
  // embankment walls
  B.ballast(g, 1540, 0, 60, H); for (const x of [1534, 1600]) { R(g, x, 0, 6, H, P.l3); R(g, x, 0, 2, H, P.l4); R(g, x + 5, 0, 1, H, P.plum); for (let y = 8; y < H; y += 16) R(g, x, y, 6, 1, P.l1); }

  // Bridge deck
  R(g, 388, 436, 88, 24, P.p2); for (let y = 436; y < 460; y += 6) { R(g, 388, y + 5, 88, 1, P.p1); for (let x = 392 + ((y / 6) & 1) * 6; x < 476; x += 13) R(g, x, y, 1, 5, P.p1); }
  // The Midway: stone steps down the bank, the path everybody has worn into the lawn, and a chalked field
  for (const x of [999, 1109]) { for (let y = 1124; y < 1152; y += 4) { R(g, x, y, 22, 3, P.l3); R(g, x, y, 22, 1, P.l4); R(g, x, y + 3, 22, 1, P.l1); } for (const q of [x - 4, x + 22]) { R(g, q, 1122, 4, 32, P.l2); R(g, q, 1122, 4, 2, P.l4); R(g, q, 1122, 1, 32, P.l4); R(g, q, 1153, 4, 2, P.l1); } }
  const worn = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.hypot(x1 - x0, y1 - y0); for (let d = 0; d < n; d++) { const cx = lerp(x0, x1, d / n) + Math.sin(d / 17) * 2, cy = lerp(y0, y1, d / n); for (let i = -8; i <= 8; i++) { const e = Math.abs(i) / (5.5 + hash(d >> 2, i > 0 ? 1 : 2) * 3), px = Math.round(cx + i), py = Math.round(cy); if (e > 1) continue; const h = hash(px >> 1, py); if (e > 0.62 ? h > 0.55 : h > 0.12 || e < 0.3) R(g, px, py, 1, 1, h > 0.86 ? P.p1 : e > 0.7 ? P.g3 : P.p2); } } };
  worn(1010, 1152, 1010, 1160); worn(1010, 1158, 1060, 1228); worn(1060, 1228, 1120, 1158); worn(1120, 1160, 1120, 1152);
  const chalk = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hash(x + i, y + j) > 0.12) R(g, x + i, y + j, 1, 1, P.W); }, FX = 1138, FY = 1166, FW = 150, FH = 92;
  for (const x of [FX, FX + FW - 26]) { for (let j = 0; j < FH; j++) for (let i = 0; i < 26; i++) if ((i > 8 && i < 18) || hash((x + i) >> 1, (FY + j) >> 1) > 0.07) R(g, x + i, FY + j, 1, 1, (i + j) % 8 < 1 ? P.r1 : P.M); [..."MAROONS"].forEach((ch, k) => bigText(g, ch, x + 11, FY + 9 + k * 11, P.l4)); }
  for (let x = FX + 26; x <= FX + FW - 26; x += 14) { chalk(x, FY, 1, FH); if (x < FX + FW - 26) for (const y of [FY + 30, FY + 61]) chalk(x + 6, y, 3, 1); }
  chalk(FX - 1, FY - 2, FW + 2, 2); chalk(FX - 1, FY + FH, FW + 2, 2); chalk(FX - 2, FY - 2, 2, FH + 4); chalk(FX + FW, FY - 2, 2, FH + 4);

  /* ---------- Things that stand up ---------- */
  const things: Thing[] = [], solid: [number, number, number, number][] = [], shade: ((c: Ctx) => void)[] = [];
  const put = (s: Sprite, x: number, y: number) => { things.push({ s, x: Math.round(x), y: Math.round(y), w: s.w, h: s.h }); };
  const blockShadow = (x: number, y: number, w: number, tall: number) => shade.push((c) => { const len = Math.min(34, tall * 0.4); for (let k = 0; k < len; k++) R(c, x + w - 2 + k, y - tall * 0.42 + k * 0.5, 1, tall * 0.42 - k * 0.15, "#000"); });
  /** A building, by its left edge and base line. */
  const house = (s: Sprite, x: number, y: number, tall = s.h) => { put(s, x, y); solid.push([x - 4, y - s.h + 4, s.w + 8, s.h + 6]); blockShadow(x, y, s.w, Math.min(tall, 110)); };
  const spot = (x: number, y: number, rx: number, ry: number) => shade.push((c) => { for (let j = -ry; j <= ry; j++) { const k = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.5)) ** 2)); R(c, x - k, y + j, k * 2, 1, "#000"); } });

  yield;
  house(B.reg(), 222, 148);
  yield;
  house(M.cobbGate(), 376, 354); put(M.cloister(26, 3), 358, 352); put(M.cloister(32, 4), 476, 352);
  yield;
  house(B.hall({ w: 146, floors: 2, bays: [[8, 30]], dormers: [54, 80, 106], chimneys: [44, 128], door: 78, ivy: [[104, 34, 40]], seed: 3 }), 206, 354);
  yield;
  house(B.hall({ w: 180, floors: 2, bays: [[24, 30], [136, 34]], dormers: [70, 96], chimneys: [60, 118], door: 88, ivy: [[2, 22, 36, "y"], [62, 22, 26]], seed: 8 }), 506, 354);
  yield;
  house(B.hall({ w: 164, floors: 2, bays: [[122, 32]], dormers: [18, 46, 74], chimneys: [8, 100], door: 60, ivy: [[84, 34, 40], [0, 20, 30, "y"]], seed: 5 }), 236, 642);
  yield;
  house(B.hall({ w: 180, floors: 2, bays: [[98, 34]], dormers: [58, 146], tower: [6, 36, 100], door: 108, chimneys: [76, 140], ivy: [[44, 40, 36], [150, 28, 40, "y"]], seed: 12 }), 460, 642);
  yield;
  house(B.deepHall(62, 46, 120, 4), 168, 850); house(B.deepHall(62, 46, 120, 9), 624, 850);
  yield;
  house(M.harper(), 284, 1022); { const s = M.harper(true); things[things.length - 1].slim = { s, x: 432 - (s.w >> 1) }; }
  yield;
  house(B.hall({ w: 96, floors: 3, bays: [[32, 34]], door: 42, chimneys: [10, 80], ivy: [[2, 26, 50]], seed: 21, T: SLATE }), 610, 1018); house(B.hall({ w: 60, floors: 3, bays: [[14, 32]], door: 23, seed: 23, T: SLATE, ivy: [[0, 14, 40, "y"]] }), 162, 1018);
  yield;
  house(M.chapel(), 834, 1020); { const s = M.chapel(true); things[things.length - 1].slim = { s, x: 830 }; }
  yield;
  house(B.robie(), 968, 800);
  // West of Ellis, east of University, and the six-flats
  yield;
  for (const [x, y, k] of [[-30, 354, 1], [-30, 560, 2], [-30, 800, 3], [-20, 1018, 4]]) house(B.hall({ w: 90, floors: 3, bays: [[28, 32]], door: 37, seed: k + 30, chimneys: [8], ivy: [[2, 24, 44]], T: k % 2 ? SLATE : undefined }), x, y);
  yield;
  house(B.hall({ w: 170, floors: 2, bays: [[12, 30], [128, 30]], dormers: [56, 84, 106], door: 78, seed: 41, chimneys: [48], ivy: [[44, 28, 30, "y"]] }), 800, 372);
  yield;
  house(B.hall({ w: 130, floors: 2, bays: [[46, 38]], door: 58, seed: 44, chimneys: [10, 110], ivy: [[88, 36, 42]] }), 812, 560);
  yield;
  for (const [x, y, w, k] of [[1000, 372, 66, 1], [1074, 372, 70, 0], [990, 560, 70, 0], [1068, 560, 72, 1], [700, 146, 64, 0], [776, 146, 70, 1], [860, 146, 64, 1], [938, 146, 72, 0], [1024, 146, 64, 1], [1100, 146, 68, 0],
    [1238, 372, 64, 1], [1312, 372, 70, 0], [1392, 372, 66, 1], [1466, 372, 60, 0], [1236, 540, 70, 0], [1318, 540, 64, 1], [1396, 540, 66, 0], [1466, 540, 60, 1], [1238, 720, 66, 1], [1390, 720, 70, 0], [1466, 720, 58, 1],
    [1240, 800, 64, 0], [1312, 800, 70, 1], [1462, 800, 64, 0], [1238, 980, 70, 1], [1320, 980, 64, 0], [1396, 980, 66, 1], [1460, 980, 62, 0], [1040, 1018, 66, 0], [0, 146, 70, 0], [80, 146, 70, 1], [150, 146, 66, 0]] as const) house(B.flat(w, !!k, x + y), x, y);
  // 57th Street
  yield;
  for (const [x, w, k] of [[1226, 74, 0], [1306, 70, 1], [1382, 68, 0], [1456, 72, 1]]) house(B.flat(w, !!k, x + 5), x, 62); // the backs of 56th
  yield;
  house(M.basementBooks(), 1224, 148);
  yield;
  house(B.shop(68, "COFFEE", { ramp: [P.s0, P.s1, P.s2, P.l3], awning: [P.r2, P.l4], sign: P.M, ink: P.y3, kind: "cafe", seed: 3 }), 1312, 148);
  yield;
  house(B.shop(78, "PIZZA", { ramp: [P.b0, P.b0, P.b1, P.p1], awning: [P.g1, P.l4], sign: P.l4, ink: P.r1, kind: "pizza", seed: 6, floors: 2 }), 1382, 148);
  yield;
  house(B.shop(66, "USED BOOKS", { awning: [P.blue, P.l4], sign: P.s0, ink: P.y2, kind: "books", seed: 9 }), 1462, 148);
  yield;
  house(B.fieldHouse(), 1792, 270, 60);
  yield;
  put(B.overpass(68, 214, true), 1532, 248); put(B.overpass(48, 214, false), 1658, 248);
  yield;
  put(B.overpass(68, 72, true), 1532, 1132); put(B.overpass(68, 46, true), 1532, 1430);
  // South of the Midway
  yield;
  for (const [x, w, k] of [[60, 150, 1], [440, 170, 2], [660, 140, 3], [880, 180, 4], [1120, 150, 5], [1330, 160, 6]]) house(B.hall({ w, floors: 3, bays: [[10, 32], [w - 44, 34]], dormers: k % 2 ? [54, 80] : [58], door: Math.round(w / 2 - 7), chimneys: [48, w - 60], seed: 60 + k, ivy: [[44, 24, 44]], T: k % 3 ? undefined : SLATE }), x, 1524);

  // Furniture
  const b = bits();
  const lamp = (x: number, y: number) => { put(b.lamp, x - 4, y); spot(x + 4, y - 1, 6, 2); };
  yield;
  for (const [x, y] of [[404, 376], [332, 420], [534, 474], [410, 566], [454, 566], [404, 654], [460, 654], [340, 694], [524, 694], [340, 740], [524, 740], [404, 850], [460, 850], [262, 906], [300, 1034], [396, 1034], [468, 1034], [566, 1034], [700, 1034], [838, 1040], [962, 1040], [1090, 1040], [988, 1130], [1142, 1130], [1378, 158], [1460, 158], [1816, 300], [1912, 302], [1780, 250], [1286, 1130], [560, 1130], [620, 236], [900, 236], [1120, 236]]) lamp(x, y);
  const seat = (x: number, y: number) => { put(b.bench, x, y); spot(x + 14, y - 1, 13, 2); };
  yield;
  for (const [x, y] of [[532, 500], [308, 428], [596, 408], [320, 694], [476, 1040], [350, 1040], [930, 1040], [1906, 334], [1240, 1146], [600, 1146]]) seat(x, y);
  yield;
  for (const [x, y, w] of [[260, 660, 60], [336, 660, 60], [470, 660, 60], [560, 660, 60], [282, 1036, 40], [480, 1036, 30], [846, 1034, 34], [926, 1034, 34], [980, 818, 90]]) put(hedge(w, x), x, y);
  yield;
  put(B.bookCart(), 1284, 166); put(B.cafeTable(P.r2), 1318, 160); put(M.freeBox(), 1500, 166); put(M.bridgeBack(), 385, 440); put(M.bridgeFront(), 384, 490); put(M.reeds(9, 2), 398, 413); put(M.reeds(12, 5), 548, 412); put(M.reeds(8, 7), 302, 480); put(B.signpost(), 456, 392); put(B.signpost(), 1744, 210); put(M.knight(), 1314, 1196); spot(1338, 1194, 20, 5);
  yield;
  for (const [x, y] of [[604, 372], [618, 374], [590, 1036], [1300, 236], [1318, 238], [1446, 170]]) put(b.bike, x, y);

  // Rocks around the Point, two courses of them
  yield;
  for (let row = 0; row < 2; row++) for (let k = 0; k < 128; k++) {
    const a = (k / 128) * Math.PI * 2, w = 1 + (Math.sin(a * 3 + 1890) * 0.6 + Math.sin(a * 7 + 296) * 0.4) * 14 / 168;
    const x = 1890 + Math.cos(a) * (170 + row * 11) * w, y = 296 + Math.sin(a) * (130 + row * 9) * w;
    if (x < 1778) continue; const rw = 12 + Math.floor(hash(k, row) * 9); put(B.rock(rw, 7 + Math.floor(hash(k, row + 4) * 4), k + row * 7), x - rw / 2, y + 6);
  }
  yield;
  for (let y = 0; y < H; y += 9) if (y < 170 || (y > 404 && y < 474)) { const rw = 12 + Math.floor(hash(y, 3) * 8); put(B.rock(rw, 8, y), 1764 + hash(y, 8) * 8, y + 8); }

  /* ---------- Trees: some placed by hand, the rest scattered where they fit ---------- */
  const kinds: TreeKind[] = ["orange", "yellow", "orange", "red", "yellow", "green"], store = new Map<string, Sprite>();
  const get = (k: TreeKind, z: 0 | 1 | 2, v: number) => { const key = k + z + (v % 3); let s = store.get(key); if (!s) store.set(key, (s = tree(k, z, (v % 3) * 7 + z + 3))); return s; };
  const walk: { x: number; y: number }[] = []; for (let d = 0; d < LENGTH; d += 8) walk.push(placeAt(d));
  const leaves: [number, number, number, TreeKind][] = [];
  const plant = (k: TreeKind, z: 0 | 1 | 2, x: number, y: number, v = 0) => { const s = get(k, z, v); put(s, x - s.w / 2, y); const r = [9, 15, 23][z]; spot(x + r * 0.5, y - 2, r, Math.round(r * 0.32)); if (k !== "green" && k !== "pine") leaves.push([x, y, r, k]); trunks.push([x, y, r]); };
  yield;
  const trunks: [number, number, number][] = [];
  const LAND = new Set([GRASS, LAWN]);
  const fits = (x: number, y: number, z: number) => {
    const w = [15, 23, 35][z], h = [36, 54, 78][z];
    for (const [dx, dy] of [[0, 0], [-8, 0], [8, 0], [0, 5], [0, -8]]) if (!LAND.has(T[(y + dy) * W + x + dx])) return false;
    if (trunks.some(([a, c, r]) => Math.hypot(a - x, (c - y) * 1.5) < r + w * 0.9)) return false;
    if (solid.some(([a, c, sw, sh]) => x > a - 6 && x < a + sw + 6 && y > c + 14 && y < c + sh + 4)) return false;
    // never in front of a door or a facade people came to see, never over the route
    if (solid.some(([a, c, sw, sh]) => x + w * 0.7 > a && x - w * 0.7 < a + sw && y > c + sh && y - h * 0.62 < c + sh - 8)) return false;
    return !walk.some((p) => Math.abs(p.x - x) < w + 10 && y > p.y - 6 && y - h - 6 < p.y);
  };
  const HAND: [TreeKind, 0 | 1 | 2, number, number][] = [["yellow", 2, 262, 470], ["orange", 2, 612, 500], ["red", 1, 566, 560], ["green", 1, 262, 556], ["orange", 2, 336, 606], ["yellow", 0, 470, 588], ["orange", 2, 258, 772], ["yellow", 2, 604, 812], ["red", 2, 304, 846], 
    ["orange", 2, 706, 960], ["yellow", 2, 808, 1012], ["red", 1, 1036, 1010], ["yellow", 2, 1066, 1142], ["orange", 1, 930, 1144], ["green", 1, 1760, 300], ["yellow", 1, 1950, 260], ["orange", 1, 1766, 350], ["green", 2, 1874, 384], ["pine", 1, 1934, 246], ["orange", 1, 1988, 232]];
  yield;
  for (const [k, z, x, y] of HAND) plant(k, z, x, y, x);
  // The Midway's two rows of elms
  yield;
  for (let x = 40; x < 1520; x += 78) { if ([330, 760].every((r) => x < r - 36 || x > r + 82)) { if (x < 980 || x > 1150) plant(kinds[(x / 78 | 0) % 5], 2, x, 1140, x); plant(kinds[((x / 78 | 0) + 2) % 5], 2, x + 20, 1350, x + 1); } }
  yield;
  for (let cy = 0; cy < H; cy += 34) for (let cx = 0; cx < 1780; cx += 40) {
    const x = Math.round(cx + hash(cx, cy) * 32 + 6), y = Math.round(cy + hash(cy, cx + 5) * 26 + 8), n = hash(cx + 3, cy + 7);
    if (x > W - 20 || y > H - 8 || y < 8) continue;
    const mid = y > 1156 && y < 1330; if (mid) continue; // the Midway lawn stays open
    if (y > 372 && y < 560 && x > 270 && x < 610) continue; // the tour needs to be seen
    if (y > 656 && y < 850 && x > 236 && x < 630) continue; // and so does the main quad
    const z = (n > 0.55 ? 2 : n > 0.25 ? 1 : 0) as 0 | 1 | 2; if (fits(x, y, z)) plant(kinds[Math.floor(hash(cx, cy + 99) * 6)], z, x, y, Math.floor(n * 90));
  }
  yield;
  for (let k = 0; k < 420; k++) { const x = Math.floor(hash(k, 61) * 1760) + 8, y = Math.floor(hash(k, 62) * (H - 40)) + 20; if (T[y * W + x] !== GRASS || T[(y + 3) * W + x + 10] !== GRASS || T[(y + 3) * W + x - 8] !== GRASS || solid.some(([a, c, sw, sh]) => x > a - 12 && x < a + sw + 12 && y > c + 10 && y < c + sh + 2) || walk.some((p) => Math.abs(p.x - x) < 18 && Math.abs(p.y - y) < 16)) continue; const s = bush(hash(k, 63) > 0.6 ? "red" : "green", k, 16 + (k % 3) * 4); put(s, x - s.w / 2, y); spot(x + 3, y - 1, s.w / 2, 2); }
  yield;
  for (const [x, y] of [[562, 794], [560, 520], [640, 560], [690, 980], [1092, 1152], [1140, 300], [1140, 520]]) { const s = leafPile(x, 28); put(s, x - 14, y); spot(x + 4, y - 1, 14, 2); }

  // Shadows go down in one coat so they never double up
  yield;
  const sh = document.createElement("canvas"); sh.width = W; sh.height = H; const sc = sh.getContext("2d")!; for (const f of shade) f(sc);
  sc.globalCompositeOperation = "source-in"; R(sc, 0, 0, W, H, "#3a2350"); g.globalAlpha = 0.34; g.drawImage(sh, 0, 0); g.globalAlpha = 1; sh.width = 1;
  // Fallen leaves, thickest under the trunk
  const LC: Record<string, string[]> = { orange: [P.o2, P.r2, P.y1], yellow: [P.y2, P.y1, P.y3], red: [P.r1, P.r2, P.r0] };
  yield;
  for (const [x, y, r, k] of leaves) for (let i = 0; i < r * 4; i++) { const a = hash(x + i, y) * 6.283, d = Math.pow(hash(y + i, x), 0.8) * r * 2.1, lx = Math.round(x + Math.cos(a) * d + r * 0.2), ly = Math.round(y + Math.sin(a) * d * 0.6); const q = T[ly * W + lx]; if (q === LAKE || q === POND || q === undefined) continue; R(g, lx, ly, hash(i, x) > 0.4 ? 2 : 1, 1, LC[k][i % 3]); }
  yield;
  things.sort((p, q) => p.y - q.y);

  // Minimap, one pixel to 32
  const map = document.createElement("canvas"); map.width = 70; map.height = 46; const m = map.getContext("2d")!;
  yield;
  const MC: Record<number, string> = { [GRASS]: P.g3, [PAVE]: P.p2, [ROAD]: P.l2, [WALK]: P.l3, [LAKE]: P.w2, [POND]: P.w1, [BANK]: P.g2, [LAWN]: P.g4, [SAND]: P.l4, [RAIL]: P.plum, [BRICKS]: P.p2, [CROSS]: P.l2, [LINE]: P.l2, [RIM]: P.w1, [FLOWER]: P.o2, [BED]: P.b1 };
  yield;
  for (let y = 0; y < 46; y++) for (let x = 0; x < 70; x++) { const cnt: Record<number, number> = {}; for (let k = 0; k < 16; k++) { const q = T[(y * 32 + 4 + (k >> 2) * 8) * W + x * 32 + 4 + (k & 3) * 8]; cnt[q] = (cnt[q] ?? 0) + (q === LAKE || q === GRASS || q === LAWN ? 0.7 : 1); } R(m, x, y, 1, 1, MC[+Object.entries(cnt).sort((p, q) => q[1] - p[1])[0][0]]); }
  yield;
  for (const [x, y, w, h] of solid) { const mw = Math.max(1, Math.round(w / 32)), my = Math.round((y + h) / 32) - 1, mh = h > 150 ? 3 : 2; R(m, Math.round(x / 32), my - mh + 1, mw, mh, h > 150 ? P.l4 : P.r2); R(m, Math.round(x / 32), my, mw, 1, h > 150 ? P.l1 : P.r0); }
  return { ground, T, things, map };
}

/** Turns the terrain map into pixels. */
function* paint(g: Ctx, T: Uint8Array): Generator<void, void> {
  const im = g.createImageData(W, H), out = new Uint32Array(im.data.buffer);
  const q = (hex: string) => (255 << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16);
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, q(v) >>> 0])) as Record<keyof typeof P, number>;
  const ROADC = q("#85798a") >>> 0, ROAD2 = q("#786b80") >>> 0, G34 = q("#a4bc58") >>> 0;
  // smooth noise, for meadow-sized patches
  const layer = (s: number, k: number) => {
    const cols = Math.ceil(W / s) + 2, m = new Float32Array(cols * (Math.ceil(H / s) + 2)); for (let i = 0; i < m.length; i++) m[i] = hash((i % cols) + k, Math.floor(i / cols));
    return (x: number, y: number) => { const px = (x / s) | 0, py = (y / s) | 0, ux = x / s - px, uy = y / s - py, i = py * cols + px, t0 = m[i] + (m[i + 1] - m[i]) * ux, b0 = m[i + cols] + (m[i + cols + 1] - m[i + cols]) * ux; return t0 + (b0 - t0) * uy; };
  };
  const n12_5 = layer(12, 5), n120_11 = layer(120, 11), n13_21 = layer(13, 21), n17_60 = layer(17, 60), n22_13 = layer(22, 13), n26_40 = layer(26, 40), n30_7 = layer(30, 7), n44_90 = layer(44, 90), n60_3 = layer(60, 3);
  const soft = (t: number) => t === GRASS || t === LAWN || t === BANK;
  for (let y = 0; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < W; x++) {
    const i = y * W + x, t = T[i], up = y ? T[i - W] : t, dn = y < H - 1 ? T[i + W] : t, lf = x ? T[i - 1] : t, rt = x < W - 1 ? T[i + 1] : t;
    let c = 0;
    if (soft(t)) {
      if (t === LAWN) c = ((x + (y >> 1)) >> 5) & 1 ? G34 : C.g4;
      else if (t === BANK) { c = (y < 1140 ? y - 1128 : 1354 - y) < 8 ? C.g3 : C.g2; if (hash(x >> 1, y >> 1) > 0.86) c = C.g1; }
      else { const n = n30_7(x, y); c = n > 0.66 + (hash(x, y) - 0.5) * 0.06 ? G34 : n < 0.24 + (hash(x, y) - 0.5) * 0.04 ? C.g2 : C.g3; }
      // tufts, in clusters
      const bx = x >> 3, by = y >> 3, h = hash(bx, by), ox = x & 7, oy = y & 7;
      if (h < 0.24 && n44_90(x, y) > 0.42) {
        const sx = 1 + Math.floor(h * 16), k = ox - sx;
        if (oy === 4 && (k === 0 || k === 2)) c = C.g2; else if (oy === 5 && (k === 0 || k === 1 || k === 2)) c = k === 1 ? C.g1 : C.g2; else if (oy === 3 && k === 0) c = C.g4;
        if (h < 0.018 && t === GRASS) { if (oy === 3 && k === 1) c = C.W; if (oy === 4 && k === 1) c = C.y2; }
      }
      if (!soft(dn) && dn !== CROSS) c = C.g1; else if (!soft(rt) || !soft(lf)) c = C.g2; else if (y > 1 && !soft(up)) c = C.g2;
      if (t === LAWN && up === BANK) c = C.g1;
    } else if (t === PAVE) {
      const row = Math.floor(y / 7), off = (row & 1) * 6, n = hash(Math.floor((x + off) / 12) >> 1, row >> 1);
      c = C.p2; if (n > 0.45 && (y % 7 === 6 || (x + off) % 12 === 11)) c = C.p1; else if (hash(Math.floor((x + off) / 12), row) > 0.9) c = C.l4;
      if (soft(up) || soft(lf)) c = C.p1; if (soft(up) && hash(x, y) > 0.6) c = C.g1; if (soft(dn) && hash(x, y) > 0.72) c = C.g3; if (soft(rt)) c = C.l4;
    } else if (t === BRICKS) {
      const row = y >> 2, off = (row & 1) * 3; c = (y & 3) === 3 || (x + off) % 6 === 5 ? C.p1 : hash(Math.floor((x + off) / 6), row) > 0.72 ? C.l4 : C.p2;
      if (soft(up) || soft(lf) || soft(dn) || soft(rt)) c = C.l1;
    } else if (t === ROAD) { const n = hash(x, y); c = n26_40(x, y) > 0.62 ? ROAD2 : ROADC; if (n > 0.985) c = C.l2; if (up === WALK) c = C.plum; if (n60_3(x, y) > 0.68 && Math.abs(n17_60(x, y) - 0.5) < 0.012) c = ROAD2; }
    else if (t === CROSS) c = (y < 226 && y >= 174 || y >= 1064 ? x % 8 < 5 : y % 8 < 5) ? C.l4 : ROADC;
    else if (t === LINE) c = C.y2;
    else if (t === WALK) { c = C.l3; const n = hash(x >> 4, y >> 4); if (x % 16 === 15 || y % 16 === 15) c = C.l2; else if (n > 0.86) c = C.p2; if (dn === ROAD || dn === CROSS) c = C.l4; if (up === ROAD || lf === ROAD || rt === ROAD) c = C.l4; if (y < H - 2 && T[i + 2 * W] === ROAD && dn === WALK) c = C.l2; if (soft(up)) c = C.l1; }
    else if (t === LAKE) { const d = x - 1770 + (n120_11(x, y) - 0.5) * 120 + (n22_13(x, y) - 0.5) * 14; c = d > 350 + ((x + y) & 1) * 14 ? C.w1 : C.w2; if (n2(x, y) > 0.93) c = C.w3; }
    else if (t === POND) { const n = n13_21(x, y); c = n > 0.76 ? C.w2 : C.w1; if (up === RIM || (y > 2 && T[i - 3 * W] === RIM)) c = C.s1; }
    else if (t === RIM) { c = C.l3; if (up !== RIM || lf !== RIM) c = C.l4; if (dn !== RIM) c = dn === POND || dn === FLOWER ? C.l1 : C.plum; else if (rt !== RIM) c = C.l1; if (hash(x >> 3, y >> 2) > 0.8 && x % 8 === 0) c = C.l2; }
    else if (t === SAND) { c = hash(x, y) > 0.93 ? C.p1 : n12_5(x, y) > 0.6 ? C.l4 : C.p2; if (rt === LAKE) c = C.W; }
    else if (t === FLOWER) { const h = hash(x >> 1, y >> 1); c = h > 0.75 ? C.y2 : h > 0.5 ? C.o2 : h > 0.3 ? C.r2 : h > 0.14 ? C.g1 : C.g0; }
    else if (t === BED) c = hash(x, y) > 0.7 ? C.b1 : C.b0;
    else c = C.l1;
    out[i] = c;
  } }
  function n2(x: number, y: number) { const r = y >> 1, k = Math.floor((x + hash(r, 5) * 60) / 7); return (y & 1) === 0 ? hash(k, r) * (hash(k >> 2, r >> 2) > 0.7 ? 1 : 0.5) : 0; }
  g.putImageData(im, 0, 0);
}
