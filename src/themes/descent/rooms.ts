import { type Bake, baked, blank, dither, hash, rect, stamp, type Ctx, type Sprite } from "@/pixel/kit";
import type { Frame } from "../types";
import { shadePixels, block, books, lamps, line, oval, P, pack, pebble, person, relight, strata, text, wave, type Col, type Lamp, type Layer, type Look } from "./art";

/** Every floor is one segment: soil on top, then the room, with its floor at the bottom edge. x = 0 is the middle. */
export const SEG = 260, WIDE = 720, MID = WIDE / 2, HALF = 206;
type Actor = { x: number; y?: number; idle: Sprite; up?: Sprite; flip?: boolean; k: number };
export type Room = { top: number; img: Sprite; actors: Actor[]; live?: (c: Ctx, f: Frame, on: number) => void };

const SOIL: [Col, Col, Col] = [P.E0, P.E1, P.E2], CLAY: [Col, Col, Col] = [P.K2, P.L0, P.L1], SAND: [Col, Col, Col] = [P.E3, P.E4, P.L3], DEEP: [Col, Col, Col] = [P.K1, P.E0, P.E1], RUB: [Col, Col, Col] = [P.K1, P.K2, P.L0];

/** Soil, then a hole cut into it with a thick concrete lip, like a slice through a doll house. */
function* shell(c: Ctx, top: number, layers: Layer[], seed: number, lip: [Col, Col, Col] = [P.L2, P.L1, P.L0]): Bake<void> {
  yield* strata(c, -MID, MID, 0, layers, seed, SEG);
  yield; const [a, b, d] = lip;
  for (let y = top - 7; y < SEG; y++) { const j = Math.round(hash(y >> 2, seed) * 3); rect(c, -HALF - 9 - j, y, HALF * 2 + 18 + j * 2, 1, P.K0); }
  rect(c, -HALF - 7, top - 6, HALF * 2 + 14, SEG, b);
  for (let y = top - 5; y < SEG; y += 11) for (const x of [-HALF - 7, HALF]) { rect(c, x, y, 7, 1, a); rect(c, x, y + 10, 7, 1, d); if (hash(y, x) > 0.6) rect(c, x + 2, y + 4, 3, 1, d); }
  rect(c, -HALF - 7, top - 6, HALF * 2 + 14, 1, a); rect(c, -HALF - 7, top - 1, HALF * 2 + 14, 1, d);
  for (let x = -HALF; x < HALF; x += 23) rect(c, x, top - 5, 1, 4, d);
}
const floor = (c: Ctx, y: number, a: Col, b: Col, d: Col, step: number) => { rect(c, -HALF, y, HALF * 2, SEG - y, b); rect(c, -HALF, y, HALF * 2, 1, a); for (let r = y + 1, n = 0; r < SEG; r += 5, n++) { rect(c, -HALF, r + 4, HALF * 2, 1, d); for (let x = -HALF + ((n * step) >> 1); x < HALF; x += step) rect(c, x, r, 1, 4, d); } };
/** Contact shadow. */
const shade = (c: Ctx, x: number, w: number, y = SEG - 5) => rect(c, x, y, w, 2, P.K1);
const S = (l: Look) => person(l);
const pal = (l: Look, x: number, k: number, y = SEG - 3, flip = false): Actor => ({ x, y, k, flip, idle: S(l), up: S({ ...l, pose: "up" }) });
/** Lamps for the inside of a room. The soil around it keeps its own colours. */
const finish = (top: number, img: Sprite, light: Lamp[], ambient: number, max = 6) => shadeRoom(img, top, lamps(ambient, light.map((l) => ({ ...l, x: l.x + MID })), max));
function* shadeRoom(s: Sprite, top: number, dark: (x: number, y: number) => number): Bake<void> {
  const [d, p] = pixels(s); yield; yield* shadePixels(p, WIDE, MID - HALF, Math.ceil(top), MID + HALF, SEG, dark); s.img.getContext("2d")!.putImageData(d, 0, 0); yield;
}
const pixels = (s: Sprite): [ImageData, Uint32Array] => { const d = s.img.getContext("2d")!.getImageData(0, 0, s.w, s.h); return [d, new Uint32Array(d.data.buffer)]; };
function* make(paint: (c: Ctx) => Bake<void>): Bake<Sprite> { const s = blank(WIDE, SEG), c = s.img.getContext("2d")!; c.translate(MID, 0); yield* paint(c); c.setTransform(1, 0, 0, 1, 0, 0); return s; }
const after = (s: Sprite, paint: (c: Ctx) => void) => { const c = s.img.getContext("2d")!; c.setTransform(1, 0, 0, 1, MID, 0); paint(c); };

export const zzz = (c: Ctx, x: number, y: number, t: number) => { for (let i = 0; i < 2; i++) { const k = (t * 0.35 + i * 0.5) % 1, X = Math.round(x + k * 7 + Math.sin(k * 6) * 2), Y = Math.round(y - k * 16), s = k > 0.45 ? 4 : 3; rect(c, X, Y, s, 1, P.S4); for (let j = 1; j < s - 1; j++) rect(c, X + s - 1 - j, Y + j, 1, 1, P.S4); rect(c, X, Y + s - 1, s, 1, P.S4); } };
export function puff(c: Ctx, x: number, y: number, t: number, dx: number, n: number, a: Col = P.S4, b: Col = P.S3) {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.55 + i / n + hash(i, n) * 0.1) % 1, r = 1 + k * 4.5, X = Math.round(x + dx * k * 22 + Math.sin(i * 3 + t * 1.6) * 2.5 * k), Y = Math.round(y - k * 24), thin = k < 0.45 ? 1 : 1.35 - k * 1.1;
    for (let v = -Math.ceil(r); v <= r; v++) for (let u = -Math.ceil(r); u <= r; u++) { if (u * u + v * v > r * r + 0.5 || !dither(u + 40, v + 40, thin)) continue; rect(c, X + u, Y + v, 1, 1, u + v < -r * 0.2 ? a : b); }
  }
}
function pendant(c: Ctx, x: number, top: number, len: number) { rect(c, x, top, 1, len, P.K1); rect(c, x - 3, top + len, 7, 1, P.K0); rect(c, x - 5, top + len + 1, 11, 2, P.M1); rect(c, x - 6, top + len + 3, 13, 2, P.M1); rect(c, x - 5, top + len + 1, 4, 1, P.M2); rect(c, x - 6, top + len + 3, 3, 1, P.M2); rect(c, x - 3, top + len + 5, 7, 2, P.G3); rect(c, x - 2, top + len + 7, 5, 1, P.G2); }
function laptop(c: Ctx, x: number, y: number, screen: Col = P.S3) { rect(c, x, y - 8, 11, 7, P.K0); rect(c, x + 1, y - 7, 9, 5, screen); rect(c, x + 2, y - 6, 5, 1, P.B2); rect(c, x + 2, y - 4, 6, 1, P.B3); rect(c, x - 1, y - 1, 13, 1, P.B3); }
const cup = (c: Ctx, x: number, y: number, col: Col = P.L4) => { rect(c, x, y - 5, 4, 5, col); rect(c, x + 3, y - 4, 1, 4, P.L2); rect(c, x - 0, y - 6, 4, 1, P.E1); rect(c, x, y - 3, 4, 1, P.M1); };
const can = (c: Ctx, x: number, y: number, col: Col, hi: Col) => { rect(c, x, y - 6, 4, 6, col); rect(c, x, y - 6, 1, 6, hi); rect(c, x, y - 6, 4, 1, P.S3); rect(c, x + 1, y - 4, 2, 2, P.G2); };
function bulb(c: Ctx, x: number, y: number, on: boolean) { rect(c, x, y - 3, 3, 3, P.B1); rect(c, x - 1, y, 5, 5, P.K0); rect(c, x, y, 3, 4, on ? P.G3 : P.E1); if (on) { rect(c, x, y + 4, 3, 1, P.G2); } }

/* 1. Ex Libris -------------------------------------------------------------------------------------------- */
function* cafe(): Bake<Room> {
  const top = 74, img = yield* make(function* (c) {
    yield* shell(c, top, [{ h: 24, ramp: SOIL, kind: "clay" }, { h: 60, ramp: CLAY, kind: "rubble" }], 1); yield;
    yield; // Roots, a bike lock with no bike, a lost mitten.
    for (let i = 0; i < 9; i++) { const x = -190 + i * 47; line(c, x, 0, x + 6 - (i % 3) * 6, 15 + (i % 4) * 4, P.E3); line(c, x + 3, 8, x + 11, 17, P.E2); }
    rect(c, 34, 20, 9, 9, P.B3); rect(c, 36, 22, 5, 9, P.E0); rect(c, 33, 28, 11, 5, P.K1); rect(c, 34, 28, 9, 1, P.B2);
    rect(c, 120, 13, 7, 7, P.M2); rect(c, 126, 15, 3, 3, P.M2); rect(c, 120, 19, 7, 3, P.L4); rect(c, 120, 13, 6, 1, P.R);
    yield; // Back wall: oak panels below, plaster above.
    rect(c, -HALF, top, HALF * 2, SEG - top, P.L3);
    for (let x = -HALF; x < HALF; x++) if (hash(x >> 4, 9) > 0.7) for (let y = top; y < 190; y += 7) if (hash(x, y) > 0.86) rect(c, x, y, 3, 1, P.L2);
    rect(c, -HALF, 176, HALF * 2, SEG - 176, P.E3); rect(c, -HALF, 175, HALF * 2, 2, P.E4); rect(c, -HALF, 177, HALF * 2, 1, P.E1);
    for (let x = -HALF + 6; x < HALF; x += 19) { block(c, x, 182, 14, 60, P.E2, P.E3, P.E4); rect(c, x + 16, 178, 1, 80, P.E2); if (hash(x, 3) > 0.4) rect(c, x + 4, 188, 1, 20, P.E2); }
    yield; // Dark tile behind the bar.
    c.save(); c.beginPath(); c.rect(-31, 126, 136, 68); c.clip(); rect(c, -30, 128, 136, 66, P.V0); for (let y = 128; y < 194; y += 6) for (let x = -30 + ((y / 6) % 2) * 5; x < 104; x += 10) { rect(c, x, y, 9, 5, hash(x, y) > 0.7 ? P.V2 : P.V1); rect(c, x, y, 9, 1, P.V2); } c.restore(); rect(c, -31, 126, 1, 68, P.K1); rect(c, 104, 126, 1, 68, P.K1);
    yield; // Ceiling: oak beams and ducts.
    rect(c, -HALF, top, HALF * 2, 4, P.E2); for (let x = -HALF + 10; x < HALF; x += 52) { block(c, x, top, 9, 9, P.E3, P.E2, P.E0); }
    yield; // Menu board on chains.
    for (const x of [-18, 92]) for (let y = top + 4; y < 92; y += 2) rect(c, x, y, 1, 1, P.K1);
    block(c, -26, 91, 126, 42, P.E4, P.E3, P.E1, P.K0); rect(c, -23, 94, 120, 36, P.K1);
    text(c, 16, 97, "EX LIBRIS", P.G2); rect(c, 14, 104, 39, 1, P.M2);
    ["DRIP", "CHAI", "MOCHA"].forEach((s, i) => { text(c, -19, 107 + i * 7, s, P.L4); for (let k = 0; k < 4; k++) rect(c, 3 + k * 3, 111 + i * 7, 1, 1, P.L1); rect(c, 16, 108 + i * 7, 5, 3, P.L2); });
    ["BAGEL", "SOUP?", "NAPS"].forEach((s, i) => { text(c, 32, 107 + i * 7, s, i === 2 ? P.L1 : P.L4); if (i === 2) rect(c, 31, 123, 17, 1, P.M2); for (let k = 0; k < 4; k++) rect(c, 56 + k * 3, 111 + i * 7, 1, 1, P.L1); rect(c, 69, 108 + i * 7, 5, 3, P.L2); });
    oval(c, 86, 118, 5, 4, P.L4); rect(c, 83, 114, 6, 1, P.E2); rect(c, 91, 116, 2, 3, P.L4); // chalk mug
    yield; // Two shelves of cups, beans and books.
    for (const y of [150, 172]) { rect(c, -28, y, 132, 3, P.E3); rect(c, -28, y, 132, 1, P.E4); rect(c, -28, y + 3, 132, 1, P.K1); }
    for (let i = 0; i < 7; i++) { cup(c, -24 + i * 6, 150, i % 3 === 1 ? P.M2 : P.L4); if (i < 5) cup(c, -21 + i * 6, 144, P.L4); }
    for (let i = 0; i < 4; i++) { block(c, 24 + i * 9, 139, 7, 11, P.E4, P.E2, P.E0, P.K1); rect(c, 26 + i * 9, 143, 3, 3, P.L3); }
    books(c, 64, 150, 34, 12, 3); books(c, -25, 172, 24, 12, 8); for (let i = 0; i < 5; i++) { rect(c, 6 + i * 8, 164, 5, 8, P.S3); rect(c, 6 + i * 8, 167, 5, 5, [P.G1, P.E2, P.M1, P.V2, P.L3][i]); rect(c, 6 + i * 8, 163, 5, 1, P.K1); }
    for (let i = 0; i < 4; i++) cup(c, 56 + i * 11, 172, i % 2 ? P.S2 : P.L4);
    yield; // Pictures on the plaster: a grotesque off the quad, a founder with a pigeon.
    const frame = (x: number, y: number, w: number, h: number, bg: Col) => { rect(c, x + w / 2, y - 5, 1, 4, P.K1); block(c, x, y, w, h, P.G1, P.G0, P.E1, P.K0); rect(c, x + 2, y + 2, w - 4, h - 4, P.K1); rect(c, x + 3, y + 3, w - 6, h - 6, bg); };
    frame(-100, 104, 27, 33, P.S1); rect(c, -97, 125, 21, 9, P.L1); rect(c, -97, 125, 21, 1, P.L3); rect(c, -92, 114, 11, 12, P.L2); rect(c, -92, 114, 5, 12, P.L3); rect(c, -94, 111, 4, 5, P.L2); rect(c, -83, 111, 4, 5, P.L1); rect(c, -90, 117, 2, 2, P.K1); rect(c, -85, 117, 2, 2, P.K1); rect(c, -90, 121, 7, 3, P.K1); rect(c, -89, 121, 1, 1, P.L4); rect(c, -85, 121, 1, 1, P.L4);
    frame(-66, 98, 25, 31, P.V0); oval(c, -54, 110, 5, 6, P.R); rect(c, -59, 104, 11, 3, P.L1); rect(c, -58, 111, 9, 5, P.L2); rect(c, -56, 109, 1, 1, P.K0); rect(c, -52, 109, 1, 1, P.K0); rect(c, -61, 118, 15, 7, P.K1); rect(c, -56, 118, 5, 3, P.L4); rect(c, -56, 100, 5, 3, P.S1); rect(c, -52, 99, 3, 2, P.S0); rect(c, -50, 100, 2, 1, P.G1);
    yield; // Bar: machine, pastry case, till.
    shade(c, -26, 130); block(c, -22, 222, 122, 35, P.E3, P.E2, P.E1, P.K0); for (let x = -19; x < 96; x += 12) { block(c, x, 230, 10, 23, P.E1, P.E2, P.E3); }
    rect(c, -25, 217, 128, 5, P.L3); rect(c, -25, 217, 128, 1, P.L4); rect(c, -25, 221, 128, 1, P.L0); rect(c, -26, 216, 130, 1, P.K0);
    block(c, -18, 196, 28, 20, P.S3, P.B3, P.B2, P.K0); rect(c, -15, 203, 22, 7, P.B1); rect(c, -12, 205, 2, 6, P.K1); rect(c, 0, 205, 2, 6, P.K1); cup(c, -13, 216); rect(c, -14, 199, 3, 2, P.M2); rect(c, -9, 199, 2, 2, P.G2); rect(c, -18, 192, 28, 3, P.B2); for (let i = 0; i < 4; i++) cup(c, -15 + i * 6, 195);
    block(c, 42, 197, 42, 19, P.S4, P.S2, P.S1, P.K0); rect(c, 44, 200, 38, 14, P.E1); rect(c, 44, 207, 38, 1, P.S3);
    for (let i = 0; i < 4; i++) { rect(c, 46 + i * 9, 204, 6, 3, P.G1); rect(c, 47 + i * 9, 203, 4, 1, P.G2); rect(c, 46 + i * 9, 211, 6, 3, i % 2 ? P.E3 : P.R); rect(c, 47 + i * 9, 210, 4, 1, i % 2 ? P.E4 : P.L4); }
    yield; // Notice board and a deep chair on the far left.
    block(c, -198, 100, 62, 44, P.E4, P.E3, P.E1, P.K0); rect(c, -195, 103, 56, 38, P.E4); ([[-192, 106, 14, 18, P.L4], [-174, 104, 18, 12, P.V3], [-153, 108, 12, 15, P.R], [-175, 119, 15, 18, P.S3], [-191, 127, 12, 11, P.G2], [-156, 126, 14, 12, P.L4]] as const).forEach(([x, y, w, h, k], i) => { rect(c, x + 1, y + 1, w, h, P.E2); rect(c, x, y, w, h, k); for (let q = i === 1 ? 9 : 3; q < h - 2; q += 3) rect(c, x + 2, y + q, w - 4 - (q % 2) * 3, 1, i % 2 ? P.V1 : P.L0); rect(c, x + w / 2, y, 1, 1, P.M2); });
    text(c, -172, 107, "LOST", P.M1); shade(c, -202, 40); block(c, -200, 216, 36, 40, P.M2, P.M1, P.M0, P.K0); block(c, -204, 230, 9, 26, P.M2, P.M1, P.M0, P.K0); block(c, -168, 230, 9, 26, P.M2, P.M1, P.M0, P.K0); rect(c, -194, 236, 26, 6, P.M2); rect(c, -194, 241, 26, 1, P.M0);
    yield; // Right: tables, a tall bookcase, a plant that is doing its best.
    block(c, 122, 96, 78, 70, P.E4, P.E2, P.E0, P.K0); for (let k = 0; k < 4; k++) { rect(c, 125, 98 + k * 17, 72, 15, P.E0); books(c, 126, 113 + k * 17, k === 2 ? 40 : 70, 12, 20 + k); rect(c, 125, 113 + k * 17, 72, 1, P.E4); } rect(c, 172, 142, 13, 5, P.L2); rect(c, 174, 141, 9, 2, P.L3); rect(c, 176, 138, 4, 4, P.L2); rect(c, 174, 132, 8, 7, P.L4); rect(c, 174, 132, 2, 7, P.L2); rect(c, 175, 131, 6, 1, P.L3); rect(c, 181, 135, 2, 2, P.L4); rect(c, 179, 134, 1, 1, P.K1); // plaster bust
    floor(c, 250, P.L2, P.L1, P.L0, 26);
    for (const x of [142, 186]) { shade(c, x - 12, 26); rect(c, x - 1, 236, 3, 19, P.K1); rect(c, x - 7, 254, 15, 2, P.K1); rect(c, x - 14, 232, 29, 4, P.E4); rect(c, x - 14, 232, 29, 1, P.L3); rect(c, x - 14, 235, 29, 1, P.E1); }
    yield; // Sandwich board. The number has been the same since autumn.
    shade(c, -68, 36, 256); line(c, -66, 256, -62, 222, P.K0, 2); line(c, -36, 256, -40, 222, P.K0, 2); block(c, -65, 220, 28, 32, P.E4, P.E3, P.E1, P.K0); rect(c, -63, 222, 24, 27, P.K1); text(c, -61, 224, "TODAY", P.L4); text(c, -61, 232, "CURVE", P.G2); rect(c, -61, 239, 20, 1, P.M2); text(c, -57, 242, "43", P.L4);
    cup(c, 134, 232); cup(c, 191, 232, P.M2); laptop(c, 172, 232, P.S4); books(c, 148, 232, 8, 9, 5);
  });
  const L: Lamp[] = [-148, -2, 62, 124, 176].map((x) => ({ x, y: 104, r: 128, p: 3.1, sy: 0.72 }));
  yield* finish(top, img, [...L, { x: 62, y: 206, r: 60, p: 1.8 }, { x: -186, y: 172, r: 96, p: 2.6 }, { x: -52, y: 226, r: 90, p: 1.9 }, { x: -64, y: 112, r: 96, p: 2.2 }], 2.4, 3);
  yield;
  after(img, (c) => { rect(c, -190, 178, 7, 3, P.K0); rect(c, -188, 172, 3, 7, P.G0); rect(c, -192, 160, 11, 12, P.K0); rect(c, -191, 161, 9, 10, P.G2); rect(c, -190, 161, 4, 10, P.G3); rect(c, -191, 170, 9, 1, P.G1);
    for (const x of [-148, -2, 62, 124, 176]) pendant(c, x, top + 4, x === -2 || x === 62 ? 5 : 16); rect(c, 44, 200, 38, 1, P.G3); });
  yield; const barista = pal({ hair: [P.M2, P.M1], style: "bun", top: [P.V1, P.V0], skin: 1 }, 28, 1, 242), sit = S({ hair: [P.E3, P.E2], style: "curly", skin: 2, top: [P.G1, P.G0], glasses: true, pose: "sit" });
  yield;
  return { top, img, actors: [
    pal({ hair: [P.E3, P.E2], style: "long", top: [P.M2, P.M1], pack: P.L2 }, 116, 2, SEG - 2, true), pal({ style: "beanie", hat: [P.G1, P.G0], skin: 1, top: [P.B2, P.B1], legs: [P.L1, P.L0] }, 136, 5, SEG - 1, true), pal({ style: "hood", hat: [P.V2, P.V1], top: [P.V2, P.V1], skin: 2, pack: P.M1 }, 157, 9, SEG - 2, true),
  ], live: (c, f, on) => {
    // The barista stays behind the bar.
    c.save(); c.beginPath(); c.rect(10, 150, 32, 66); c.clip(); stamp(c, on && barista.up ? barista.up : barista.idle, 26 + Math.round(Math.sin(f.t * 0.4) * 6), 232 + (Math.floor(f.t * 2) % 2)); c.restore();
    puff(c, -11, 208, f.t, 0.2, 3); puff(c, 136, 224, f.t * 0.6, 0.1, 2, P.L4, P.L3);
    stamp(c, sit, 195, 243 + (Math.floor(f.t * 0.7) % 2)); rect(c, 180, 232, 21, 4, P.E4); rect(c, 180, 232, 21, 1, P.L3); cup(c, 191, 232, P.M2);
  } };
}

/* 2. A-Level ---------------------------------------------------------------------------------------------- */
function* alevel(): Bake<Room> {
  const top = 58, tubes = [-176, -112, -30, 34, 98, 160], dead = 98, img = yield* make(function* (c) {
    yield* shell(c, top, [{ h: 8, ramp: RUB, kind: "slab" }, { h: 60, ramp: CLAY, kind: "rubble" }], 2); yield;
    yield; // Building guts between the floors.
    for (let x = -MID; x < MID; x += 6) rect(c, x, 2, 3, 2, P.L1);
    block(c, -220, 14, 440, 14, P.S2, P.B3, P.B2, P.K0); for (let x = -210; x < 220; x += 34) rect(c, x, 14, 2, 14, P.B2); rect(c, -HALF, 34, 412, 3, P.M1); rect(c, -HALF, 34, 412, 1, P.M2); for (let x = -190; x < 200; x += 58) block(c, x, 32, 6, 7, P.G2, P.G1, P.G0, P.K0); rect(c, -HALF, 42, 412, 2, P.V2);
    rect(c, -HALF, top, HALF * 2, SEG - top, P.S4);
    for (let y = 96; y < 250; y += 12) { rect(c, -HALF, y, HALF * 2, 1, P.S3); for (let x = -HALF + ((y / 12) % 2) * 12; x < HALF; x += 24) rect(c, x, y, 1, 12, P.S3); }
    yield; // Drop ceiling, with the tile that has leaked since forever.
    rect(c, -HALF, top, HALF * 2, 12, P.L4); for (let x = -HALF; x < HALF; x += 20) rect(c, x, top, 1, 12, P.L2); rect(c, -HALF, top + 12, HALF * 2, 2, P.L1); rect(c, -86, top + 1, 17, 10, P.L3); oval(c, -78, top + 6, 6, 3, P.E4); oval(c, -79, top + 6, 3, 1, P.L3);
    rect(c, -HALF, 214, HALF * 2, 30, P.V3); rect(c, -HALF, 213, HALF * 2, 1, P.V1); for (let x = -HALF; x < HALF; x += 9) if (hash(x, 1) > 0.6) rect(c, x, 217, 5, 1, P.V2);
    yield; // Whiteboard, with a proof that stops.
    block(c, -34, 86, 122, 62, P.S3, P.B3, P.B2, P.K1); rect(c, -31, 89, 116, 56, P.S4); rect(c, -14, 148, 60, 2, P.B3); rect(c, -8, 146, 8, 2, P.M2); rect(c, 4, 146, 8, 2, P.B1); rect(c, 30, 145, 10, 3, P.K1);
    text(c, -27, 93, "THM. P=NP", P.B1); text(c, -27, 102, "PROOF. LET N>0", P.B1); text(c, -27, 110, "CLEARLY,", P.B1); text(c, 9, 110, "WLOG", P.M2); text(c, -27, 118, "SO BY LEMMA 4", P.B1); text(c, -27, 126, "WHICH WE", P.B1); line(c, 6, 130, 22, 137, P.B1); line(c, 22, 137, 28, 143, P.B1);
    rect(c, 38, 92, 42, 1, P.M2); text(c, 41, 95, "DO NOT", P.M2); text(c, 43, 102, "ERASE", P.M2); rect(c, 38, 109, 42, 1, P.M2); rect(c, 38, 92, 1, 18, P.M2); rect(c, 79, 92, 1, 18, P.M2);
    for (let i = 0; i < 9; i++) line(c, 46 + i * 3, 138 - (i % 3), 49 + i * 3, 128 - i, P.S3); oval(c, 62, 125, 7, 7, P.M2); oval(c, 62, 125, 6, 6, P.S4); rect(c, 59, 123, 1, 2, P.M2); rect(c, 64, 123, 1, 2, P.M2); rect(c, 59, 129, 7, 1, P.M2); rect(c, 58, 130, 1, 1, P.M2); rect(c, 66, 130, 1, 1, P.M2);
    yield; // Clock.
    oval(c, 106, 100, 9, 9, P.K1); oval(c, 106, 100, 7, 7, P.S4); line(c, 106, 100, 110, 102, P.K1); line(c, 106, 100, 103, 104, P.M2);
    yield; // Concrete columns.
    for (const x of [-104, 122]) { rect(c, x - 1, top + 14, 20, 190, P.K1); rect(c, x, top + 14, 18, 190, P.L3); rect(c, x, top + 14, 4, 190, P.L4); rect(c, x + 12, top + 14, 4, 190, P.L2); rect(c, x + 16, top + 14, 2, 190, P.L1); for (let y = 90; y < 240; y += 32) rect(c, x, y, 18, 1, P.L2); rect(c, x + 1, 160, 16, 20, P.M1); rect(c, x + 1, 160, 16, 1, P.M2); for (const [a, b, w, h] of [[6, 164, 6, 2], [4, 166, 3, 10], [11, 166, 3, 10], [7, 170, 4, 2]]) rect(c, x + a, b, w, h, P.L4); }
    yield; // Left: carrels. Right: a vending machine that has given up on row C.
    for (const x of [-202, -152]) { shade(c, x, 44); block(c, x, 176, 44, 80, P.E4, P.E3, P.E2, P.K0); rect(c, x + 3, 180, 38, 42, P.E2); rect(c, x + 3, 180, 38, 2, P.E1); rect(c, x + 5, 188, 34, 2, P.E4); books(c, x + 6, 188, 18, 7, x); rect(c, x - 1, 222, 46, 4, P.E4); rect(c, x + 5, 230, 34, 26, P.E1); rect(c, x + 28, 183, 9, 3, P.G3); }
    laptop(c, -186, 222); cup(c, -170, 222); laptop(c, -136, 222, P.V3);
    shade(c, 154, 44); block(c, 156, 172, 40, 84, P.M2, P.M1, P.M0, P.K0); rect(c, 160, 177, 25, 60, P.K1); for (let r = 0; r < 5; r++) { rect(c, 160, 187 + r * 11, 25, 1, P.B3); for (let k = 0; k < 5; k++) if (r !== 2 && hash(r, k) > 0.25) can(c, 161 + k * 5, 187 + r * 11, [P.V2, P.G1, P.M2, P.B3, P.S1][(r + k) % 5], P.S4); } text(c, 163, 201, "SORRY", P.L2); rect(c, 188, 184, 5, 10, P.V1); rect(c, 189, 186, 3, 2, P.V3); rect(c, 188, 198, 5, 8, P.L1); rect(c, 162, 242, 22, 8, P.K0); rect(c, 162, 242, 22, 1, P.M0);
    floor(c, 246, P.M2, P.M1, P.M0, 18); for (let i = 0; i < 40; i++) rect(c, -200 + i * 10 + (i % 2) * 4, 249 + (i % 3) * 3, 2, 1, P.M2);
  });
  yield* shadeRoom(img, top, (x, y) => { const X = x - MID, d = Math.abs(X - dead - 22) / 46, side = Math.max(0, Math.abs(X) - 150) / 60; return Math.min(2, (y - top) / 175 + (d < 1 ? (1 - d) * 0.7 : 0) + side * 0.6 - (Math.hypot(X - 172, y - 204) < 40 ? 0.7 : 0)); });
  yield;
  after(img, (c) => {
    for (const x of tubes) { rect(c, x, top + 9, 44, 6, P.K1); rect(c, x + 1, top + 10, 42, 4, x === dead ? P.L0 : P.V3); if (x !== dead) rect(c, x + 2, top + 11, 40, 2, P.S4); else rect(c, x + 2, top + 11, 40, 1, P.L1); }
    // Tables go on last, they stand in front of the people.
    for (const [x, w] of [[-34, 92], [70, 68]] as const) { shade(c, x + 2, w - 4, 256); for (const q of [4, w - 8]) { rect(c, x + q, 236, 3, 21, P.B2); rect(c, x + q, 236, 1, 21, P.B3); } rect(c, x - 1, 229, w + 2, 9, P.K0); rect(c, x, 230, w, 5, P.L4); rect(c, x, 230, w, 1, P.S4); rect(c, x, 235, w, 2, P.L2); }
    // Cans, pizza, books.
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) can(c, -4 + k * 5 + r * 2.5, 230 - r * 6, (r + k) % 2 ? P.V2 : P.B2, (r + k) % 2 ? P.V3 : P.B3);
    rect(c, 28, 226, 22, 4, P.L3); rect(c, 28, 226, 22, 1, P.L4); rect(c, 27, 218, 1, 9, P.L2); line(c, 28, 225, 24, 214, P.L3, 2); rect(c, 33, 224, 9, 2, P.G1); rect(c, 35, 223, 2, 1, P.M2); laptop(c, -26, 230);
    for (let i = 0; i < 4; i++) { rect(c, 74 - (i % 2) * 2, 226 - i * 4, 18, 4, [P.M1, P.V1, P.B2, P.E3][i]); rect(c, 74 - (i % 2) * 2, 226 - i * 4, 18, 1, [P.M2, P.V2, P.B3, P.E4][i]); rect(c, 90 - (i % 2) * 2, 227 - i * 4, 2, 2, P.L4); }
    can(c, 132, 230, P.V2, P.V3);
    // Extension cord, daisy chained past every rule.
    for (let x = -30; x < 150; x++) rect(c, x, 251 + Math.round(Math.sin(x / 9) * 2), 1, 1, P.G1); rect(c, 60, 248, 12, 4, P.L4); rect(c, 62, 249, 2, 2, P.K1); rect(c, 66, 249, 2, 2, P.K1);
  });
  // Asleep under a coat: only hair and one sleeve are left.
  yield; const nap = baked(40, 24, (c) => { oval(c, 20, 20, 19, 14, P.K0, -14, 3); oval(c, 20, 20, 18, 13, P.B1, -13, 2); oval(c, 17, 18, 14, 10, P.B2, -10, 0); for (let i = 0; i < 4; i++) line(c, 8 + i * 6, 10 + (i % 2) * 2, 10 + i * 7, 21, P.B1); rect(c, 28, 9, 10, 2, P.L3); rect(c, 26, 10, 3, 9, P.L3); rect(c, 27, 11, 1, 8, P.L4); oval(c, 34, 18, 5, 5, P.K0); oval(c, 34, 18, 4, 4, P.E2); rect(c, 31, 15, 4, 1, P.E3); rect(c, 0, 20, 7, 3, P.K0); rect(c, 1, 20, 6, 2, P.E4); });
  const a = pal({ hair: [P.G1, P.G0], style: "bun", top: [P.V2, P.V1], pose: "stand" }, -20, 3, 250), b = pal({ hair: [P.K2, P.K1], style: "short", skin: 1, top: [P.L4, P.L3], glasses: true }, 60, 8, 250, true);
  yield; const mop = pal({ style: "curly", hair: [P.E2, P.E0], skin: 2, top: [P.M2, P.M1], legs: [P.K2, P.K1] }, 146, 6, SEG - 1, true);
  yield;
  return { top, img, actors: [mop], live: (c, f, on) => {
    c.save(); c.beginPath(); c.rect(-HALF, 60, 412, 169); c.clip();
    for (const p of [a, b]) stamp(c, on && p.up ? p.up : p.idle, p.x, 238 + (Math.floor(f.t * 1.3 + p.k) % 2), p.flip); c.restore();
    c.fillStyle = P.K0; const breathe = Math.floor(f.t * 0.8) % 2; c.drawImage(nap.img, 95, 208 + (breathe ? 1 : 0)); rect(c, 94, 229, 44, 1, P.K0); rect(c, 94, 230, 44, 5, P.L4); rect(c, 94, 230, 44, 1, P.S4);
    zzz(c, 130, 208, f.t);
    // The dying tube ticks now and then.
    if (!f.calm && Math.floor(f.t * 6) % 31 < 2) rect(c, dead + 2, top + 11, 40, 2, P.L3);
    rect(c, 48, 227, 2, 2, P.K0);
  } };
}

/* 3. B-Level ---------------------------------------------------------------------------------------------- */
/** Push-button panel on a shelf end. The real shelves are motorised. A lamp comes on while one rolls. */
const movePad = (c: Ctx, x: number, y: number, on: boolean) => { rect(c, x - 6, y - 6, 12, 13, P.K0); rect(c, x - 5, y - 5, 10, 11, P.L1); rect(c, x - 5, y - 5, 10, 1, P.L3); rect(c, x - 3, y - 3, 6, 2, on ? P.M2 : P.K1); rect(c, x - 4, y + 1, 3, 3, P.L4); rect(c, x + 1, y + 1, 3, 3, P.L4); rect(c, x - 3, y + 2, 1, 1, P.K0); rect(c, x + 2, y + 2, 1, 1, P.K0); };
function shelfEnd(label: string, seed: number, dark: (x: number, y: number) => number): Sprite {
  const w = 36, h = 158, s = baked(w, h, (c) => {
    rect(c, 0, 0, w, h, P.K0); rect(c, 1, 4, w - 2, h - 8, P.L2); rect(c, 1, 4, 3, h - 8, P.L4); rect(c, w - 5, 4, 4, h - 8, P.L1); rect(c, 1, 4, w - 2, 2, P.L4); rect(c, w / 2 - 1, 6, 1, h - 12, P.L1); rect(c, 4, 60, w - 9, 1, P.L1); rect(c, 4, 61, w - 9, 1, P.L3);
    rect(c, 6, 14, 24, 13, P.K1); rect(c, 7, 15, 22, 11, P.L4); rect(c, 7, 15, 22, 3, P.M1); text(c, 18 - label.length * 2, 20, label, P.K0);
    rect(c, 8, 32, 9, 13, P.L3); rect(c, 8, 32, 9, 2, P.M2); for (let i = 0; i < 4; i++) rect(c, 10, 36 + i * 2, 5 - (i % 2) * 2, 1, P.L0); if (seed % 2) { rect(c, 21, 33, 8, 7, P.G2); rect(c, 22, 35, 5, 1, P.E1); rect(c, 22, 37, 4, 1, P.E1); }
    books(c, 2, 4, seed % 3 ? 22 : 31, 4, seed); rect(c, 2, h - 5, w - 4, 2, P.B1); rect(c, 6, h - 4, 5, 4, P.K1); rect(c, w - 11, h - 4, 5, 4, P.K1);
  });
  relight(s, dark); return s;
}
function* blevel(): Bake<Room> {
  const top = 74, Y = 96, bulbAt = { x: 72, y: 104 };
  const paint = function* (c: Ctx): Bake<void> {
    yield* shell(c, top, [{ h: 6, ramp: RUB, kind: "slab" }, { h: 34, ramp: CLAY, kind: "clay" }, { h: 60, ramp: SOIL, kind: "clay" }], 3); yield;
    yield; // Things that fell through: a dorm key, a die, a fork from the dining hall.
    rect(c, 58, 22, 7, 7, P.G1); rect(c, 60, 24, 3, 3, P.E1); rect(c, 65, 25, 10, 2, P.G1); rect(c, 71, 27, 2, 3, P.G1); rect(c, 58, 22, 6, 1, P.G2); block(c, 108, 40, 9, 9, P.L4, P.L3, P.L1, P.K1); rect(c, 110, 42, 2, 2, P.M1); rect(c, 114, 46, 2, 2, P.M1); rect(c, 112, 44, 2, 2, P.M1); line(c, -96, 32, -78, 44, P.S2); rect(c, -99, 29, 5, 3, P.S2); rect(c, -99, 27, 1, 3, P.S2); rect(c, -97, 27, 1, 3, P.S2); rect(c, -95, 27, 1, 3, P.S2);
    rect(c, -HALF, top, HALF * 2, SEG - top, P.B2);
    yield; // Raw concrete ceiling, conduit, a duct held up by habit.
    rect(c, -HALF, top, HALF * 2, 8, P.L2); for (let x = -HALF; x < HALF; x += 40) { rect(c, x, top, 3, 8, P.L1); rect(c, x + 3, top, 1, 8, P.L3); } rect(c, -HALF, top + 8, HALF * 2, 2, P.K1); rect(c, -HALF, top + 11, HALF * 2, 4, P.B3); rect(c, -HALF, top + 11, HALF * 2, 1, P.S2); for (let x = -190; x < HALF; x += 46) { rect(c, x, top + 9, 3, 7, P.M1); rect(c, x + 1, top + 16, 1, 3, P.M2); }
    rect(c, -HALF, 100, HALF * 2, 150, P.K1);
    yield; // The open aisle. Books shrink toward the far end.
    const ax = 50, aw = 46, vx = 73, vy = 176; rect(c, ax, 96, aw, 156, P.K1);
    for (let i = 0; i < 9; i++) { const k = 1 - i * 0.1, w = aw * k, y = vy - 78 * k; rect(c, vx - w / 2, y, w, 9 * k, i % 2 ? P.L0 : P.L1); if (i % 2 === 0) { rect(c, vx - 7 * k, y + 2, 14 * k, 3 * k, i < 6 ? P.G2 : P.G1); } }
    for (let i = 0; i < 13; i++) { const k = 1 - i * 0.068, l = vx - (vx - ax) * k, r = vx + (ax + aw - vx) * k, cw = 2 - (i > 6 ? 1 : 0);
      for (let s = 0; s < 6; s++) { const y0 = vy + (100 + s * 25 - vy) * k, sh = 21 * k; for (const x of [l, r - cw]) { const v = hash(i * 3 + (x > vx ? 50 : 0), s), b = [P.M1, P.E3, P.V1, P.B2, P.G0, P.L2, P.M2][Math.floor(v * 7)]; rect(c, x, y0 + sh * 0.18, cw, sh * 0.78, b); if (v > 0.5) rect(c, x, y0 + sh * 0.3, cw, 1, P.L3); rect(c, x, y0 + sh * 0.96, cw, 1, P.L1); } }
      }
    rect(c, vx - 5, vy - 14, 9, 30, P.E0); rect(c, vx - 4, vy - 13, 7, 4, P.G0);
    for (let i = 0; i < 34; i++) { const k = 0.2 + (i / 34) * 0.8; rect(c, vx - 23 * k, vy + 76 * k - 1, 46 * k, 1, i % 5 ? P.L2 : P.L1); }
    yield; // Reader on a step stool at the end of the aisle light.
    block(c, 78, 240, 13, 10, P.M2, P.M1, P.M0, P.K0);
    yield; // Narrow aisle on the right, for the moving shelf.
    rect(c, 170, 100, 36, 150, P.E1); for (let k = 0; k < 6; k++) { books(c, 170, 124 + k * 25, 36, 19, 60 + k); rect(c, 170, 124 + k * 25, 36, 3, P.L1); rect(c, 170, 124 + k * 25, 36, 1, P.L3); }
    rect(c, -HALF, 250, HALF * 2, 10, P.L1); rect(c, -HALF, 250, HALF * 2, 1, P.L3); rect(c, -HALF, 253, HALF * 2, 2, P.G0); rect(c, -HALF, 253, HALF * 2, 1, P.G2); rect(c, -HALF, 257, HALF * 2, 1, P.L0);
  };
  const L = (on: boolean): Lamp[] => [{ x: bulbAt.x, y: 118, r: 104, p: on ? 4.2 : 1.1, sy: 0.7 }, { x: -120, y: 100, r: 130, p: 2.6, sy: 0.7 }, { x: 2, y: 204, r: 74, p: 2.4 }, { x: 188, y: 120, r: 90, p: 1.5 }];
  const amb = 3.3, on = yield* make(paint), off = blank(WIDE, SEG); off.img.getContext("2d")!.drawImage(on.img, 0, 0); yield* finish(top, on, L(true), amb, 6); yield* finish(top, off, L(false), amb, 6);
  const units: [number, string][] = [[-206, "AC 5"], [-170, "BL 65"], [-134, "DS 41"], [-98, "HB 3"], [-62, "PA 26"], [-26, "PR 12"], [12, "PS 35"]];
  units[6][0] = 13;
  for (const [s, lit] of [[on, true], [off, false]] as const) {
    const c = s.img.getContext("2d")!; c.setTransform(1, 0, 0, 1, MID, 0);
    const f = lamps(amb, L(lit), 6);
    for (const [i, [x, l]] of units.entries()) { const u = shelfEnd(l, i + 3, (a, b) => f(a + x, b + Y)); c.drawImage(u.img, x, Y); yield; }
    units.forEach(([x]) => { const w = baked(16, 16, (q) => movePad(q, 8, 8, false)); relight(w, () => f(x + 18, Y + 92)); c.drawImage(w.img, x + 10, Y + 84); });
    bulb(c, bulbAt.x, bulbAt.y - 4, lit); rect(c, bulbAt.x + 1, top + 14, 1, 12, P.K0);
    block(c, -19, top + 18, 23, 9, P.L4, P.L3, P.L1, P.K0); text(c, -17, top + 20, "SHHHH", P.M1);
  }
  yield;
  const mv = ["QC 77", "QD 47"].map((l, i) => { const f = lamps(amb, L(true), 6); return shelfEnd(l, i + 11, (a, b) => f(a + 97 + i * 36, b + Y)); });
  yield;
  const camp = baked(74, 62, (q) => {
    // Seventh year. Two walls of books, a lamp, a hot plate, a sleeping bag.
    const pile = (x: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const w = 15 + Math.floor(hash(i, seed) * 5), X = x + Math.floor(hash(i, seed + 1) * 4), k = Math.floor(hash(i, seed + 2) * 5), y = 57 - i * 4; rect(q, X - 1, y - 1, w + 2, 5, P.K0); rect(q, X, y, w, 3, [P.M1, P.V1, P.B2, P.E3, P.L1][k]); rect(q, X, y, w, 1, [P.M2, P.V2, P.B3, P.E4, P.L3][k]); rect(q, X + w - 3, y + 1, 2, 1, P.L4); } };
    pile(1, 11, 5); pile(51, 8, 9); rect(q, 22, 53, 30, 8, P.K0); rect(q, 23, 54, 28, 6, P.V1); rect(q, 23, 54, 28, 2, P.V2); for (let i = 0; i < 4; i++) rect(q, 28 + i * 6, 55, 1, 5, P.V0);
    rect(q, 57, 13, 7, 3, P.K0); rect(q, 60, 16, 2, 10, P.K0); rect(q, 54, 8, 13, 6, P.K0); rect(q, 55, 9, 11, 4, P.G2); rect(q, 56, 9, 4, 4, P.G3);
    block(q, 1, 3, 29, 10, P.L4, P.L3, P.L1, P.K0); text(q, 4, 5, "YEAR 7", P.M1);
  }), abd = S({ hair: [P.E2, P.E1], style: "curly", top: [P.L2, P.L1], glasses: true, pose: "sit", scarf: P.M2 }), abdUp = S({ hair: [P.E2, P.E1], style: "curly", top: [P.L2, P.L1], glasses: true, pose: "up", scarf: P.M2 });
  const reader = S({ hair: [P.K2, P.K1], style: "long", top: [P.G1, P.G0], pose: "sit", skin: 0 }), readerUp = S({ hair: [P.K2, P.K1], style: "long", top: [P.G1, P.G0], pose: "up" });
  yield;
  return { top, img: on, actors: [pal({ style: "beanie", hat: [P.V2, P.V1], skin: 1, top: [P.L3, P.L1], legs: [P.B1, P.B0], pose: "hold", scarf: P.M2 }, 122, 4, SEG - 1)], live: (c, f, cheer) => {
    // A tired bulb: it dips for a moment every few seconds. Never fast.
    const p = f.t % 7.3, dark = !f.calm && ((p > 5.2 && p < 5.45) || (p > 5.8 && p < 6.3)); if (dark) c.drawImage(off.img, MID - 24, top, 170, SEG - top, -24, top, 170, SEG - top);
    const dx = f.w < 360 ? 44 : 0; stamp(c, cheer ? abdUp : abd, dx - 20, cheer ? 246 : 255 + (Math.floor(f.t * 0.8) % 2)); c.drawImage(camp.img, dx - 58, 189); puff(c, dx - 1, 238, f.t * 0.5, 0.1, 2, P.L3, P.L2);
    if (cheer) stamp(c, readerUp, 84, 251); else { stamp(c, reader, 82, 258 + (Math.floor(f.t * 0.9) % 2)); rect(c, 85, 239, 11, 7, P.K0); rect(c, 86, 240, 9, 5, P.M2); rect(c, 90, 240, 1, 5, P.L4); rect(c, 79, 249, 14, 7, P.K0); rect(c, 80, 250, 5, 5, P.B1); rect(c, 87, 250, 5, 5, P.B1); }
    // Two shelves roll over and squeeze the last aisle.
    const q = f.t % 16, s = q < 6 ? 0 : q < 8.5 ? (q - 6) / 2.5 : q < 13 ? 1 : (16 - q) / 3, d = Math.round(s * 24);
    mv.forEach((m, i) => { c.drawImage(m.img, 97 + i * 36 + (i ? d : 0), Y); movePad(c, 97 + i * 36 + (i ? d : 0) + 18, Y + 92, !!i && s > 0 && s < 1); });
    const gx = 133; if (d > 6) { rect(c, gx, Y + 2, d, 154, P.K0); if (d > 14 && Math.floor(f.t * 2) % 9 > 0) { rect(c, gx + d / 2 - 4, 196, 2, 3, P.L4); rect(c, gx + d / 2 + 2, 196, 2, 3, P.L4); rect(c, gx + d / 2 - 3, 197, 1, 1, P.K0); rect(c, gx + d / 2 + 3, 197, 1, 1, P.K0); } }
    // Dust in the light.
    if (!dark) for (let i = 0; i < 16; i++) { const x = 44 + hash(i, 1) * 58 + Math.sin(f.t * 0.4 + i) * 4, y = 116 + ((hash(i, 2) * 120 + f.t * (2 + hash(i, 3) * 3)) % 122); rect(c, x, y, 1, 1, i % 3 ? P.L2 : P.G3); }
  } };
}

/* 4. The vault ------------------------------------------------------------------------------------------- */
function* vault(): Bake<Room> {
  const top = 40, R = 98, aisles = [[16, 34], [134, 34], [-122, 30]] as const;
  const img = yield* make(function* (c) {
    yield* shell(c, top, [{ h: 12, ramp: RUB, kind: "slab" }, { h: 60, ramp: DEEP, kind: "rubble" }], 4, [P.S1, P.B3, P.B2]); yield;
    rect(c, -HALF, top, HALF * 2, SEG - top, P.B1);
    yield; // Racks: bins in steel, each one numbered, a few pulled forward.
    c.save(); c.beginPath(); c.rect(-HALF, top, HALF * 2, SEG); c.clip();
    for (let x = -HALF, n = 0; x < HALF; x += 17, n++) {
      if (aisles.some(([a, w]) => x + 14 > a && x < a + w)) continue;
      for (let y = R, r = 0; y < 250; y += 11, r++) {
        rect(c, x, y, 16, 11, P.K0); const v = hash(n, r), out = v > 0.9;
        block(c, x + 1, y + (out ? 1 : 2), 14, out ? 9 : 8, P.S2, v > 0.55 ? P.B3 : P.S1, P.B2); rect(c, x + 2, y + 5, 12, 1, P.B2); rect(c, x + 5, y + 7, 6, 2, v < 0.12 ? P.G2 : P.L3); if (v > 0.35) rect(c, x + 6, y + 8, 4, 1, P.L0); if (v < 0.05) { rect(c, x + 1, y + 2, 14, 7, P.K0); }
        rect(c, x, y + 10, 16, 1, P.B3);
      }
      if (n % 3 === 0) { rect(c, x - 2, R - 6, 3, 160, P.G0); rect(c, x - 2, R - 6, 1, 160, P.G1); for (let y = R; y < 250; y += 6) rect(c, x - 1, y, 1, 2, P.K1); }
    }
    for (let x = -HALF; x < HALF; x++) if (!aisles.some(([a, w]) => x >= a && x < a + w)) rect(c, x, R - 7, 1, 3, x % 9 < 7 ? P.B3 : P.B2);
    c.restore();
    yield; // Aisles run away into the dark.
    for (const [a, w] of aisles) {
      rect(c, a, R - 8, w, 170, P.B0); const m = a + w / 2, vy = 178;
      for (let i = 0; i < 9; i++) { const k = 1 - i * 0.1; for (let r = 0; r < 14; r++) { const y = vy + (R - 6 + r * 11 - vy) * k, h = 9 * k; for (const s of [-1, 1]) { const x = m + s * (w / 2) * k - (s > 0 ? 2 : 0); rect(c, x, y, 2, h, [P.S1, P.S0, P.B2, P.B2, P.B1, P.B1, P.B1, P.B0, P.B0][i]); if (i < 4 && hash(i + r * 5, s + a) > 0.5) rect(c, x, y + h * 0.5, 2, 1, i < 2 ? P.L3 : P.L1); } } }
      for (let y = 0; y < 60; y++) { const k = y / 60; rect(c, m - (w / 2) * k, vy + 14 + y, w * k, 1, y % 6 ? P.B1 : P.B2); } rect(c, m - 1, vy + 12, 2, 66, P.G0);
    }
    floor(c, 250, P.S1, P.B3, P.B2, 34); rect(c, -HALF, 252, HALF * 2, 2, P.G1); for (let x = -HALF; x < HALF; x += 8) line(c, x, 253, x + 3, 252, P.K1);
    yield; // The dome, seen from very far down. The floor of the reading room is the bright line.
    rect(c, -HALF, top, HALF * 2, 48, P.B0);
    for (let x = -HALF; x < HALF; x += 26) { rect(c, x, top, 5, 50, P.B1); rect(c, x, top, 1, 50, P.B2); }
    const cx = 34, rx = 104, ry = 40, by = 84; oval(c, cx, by, rx + 4, ry + 4, P.K0, -ry - 4, 0); oval(c, cx, by, rx + 2, ry + 2, P.B3, -ry - 2, 0);
    for (let y = -ry; y < 0; y++) for (let x = -rx; x <= rx; x++) { if (x === -rx && y % 4 === 0) yield; const nx = x / rx, ny = -y / ry; if (nx * nx + ny * ny > 1) continue; const u = Math.asin(nx / Math.sqrt(1.0001 - ny * ny)) * 5.4, v = Math.asin(ny) * 3.4, g = (q: number) => Math.abs((((q % 1) + 1) % 1) - 0.5) > 0.44; rect(c, cx + x, by + y, 1, 1, g(u + v) || g(u - v) ? P.S1 : ny > 0.62 ? P.S3 : ny > 0.3 ? (dither(x + 200, y + 200, (ny - 0.3) * 3) ? P.S3 : P.L4) : dither(x + 200, y + 200, ny * 3.2) ? P.L4 : P.G2); }
    rect(c, cx - rx - 6, by, rx * 2 + 13, 4, P.L4); rect(c, cx - rx - 6, by + 3, rx * 2 + 13, 2, P.L1); rect(c, cx - rx - 6, by + 5, rx * 2 + 13, 2, P.K0);
    for (let i = 0; i < 13; i++) { const x = cx - 84 + i * 14; rect(c, x, by - 4, 8, 1, P.E2); rect(c, x + 1, by - 3, 1, 3, P.E1); rect(c, x + 6, by - 3, 1, 3, P.E1); if (hash(i, 7) > 0.35) { rect(c, x + 3, by - 8, 2, 2, P.E1); rect(c, x + 2, by - 6, 4, 2, [P.M1, P.V1, P.B1][i % 3]); } }
  });
  yield* finish(top + 48, img, [{ x: 34, y: 84, r: 210, p: 3.1, sy: 0.92 }, { x: 33, y: 250, r: 60, p: 0.9 }, { x: 151, y: 230, r: 60, p: 1 }], 2.9, 4);
  // Shafts of daylight, dithered, a step lighter than what they fall on.
  { const [d, p] = pixels(img); yield;
    for (let y = 92; y <= 236; y++) { for (let x = -200; x <= 200; x++) { const k = x - 34 - (y - 84) * 0.42, band = ((k % 58) + 58) % 58; if (Math.abs(k) > 96 || band > 17 || !dither(x + MID, y, 0.62 - (y - 92) / 210)) continue; const at = y * WIDE + x + MID; p[at] = UP.get(p[at]) ?? p[at]; } if (y % 16 === 15) yield; }
    img.img.getContext("2d")!.putImageData(d, 0, 0); yield; }
  yield; const car = baked(30, 26, (c) => { block(c, 1, 4, 28, 16, P.G3, P.G1, P.G0, P.K0); for (let x = 2; x < 28; x += 6) { line(c, x, 18, x + 3, 15, P.K1, 2); } rect(c, 5, 6, 20, 7, P.K1); block(c, 7, 5, 16, 8, P.S3, P.B3, P.B2, P.K0); rect(c, 12, 8, 6, 2, P.L4); rect(c, 3, 21, 24, 3, P.K0); rect(c, 4, 21, 22, 1, P.G0); rect(c, 24, 1, 3, 3, P.K0); });
  const mast = (c: Ctx, x: number, y0: number, y1: number) => { rect(c, x - 1, y0, 5, y1 - y0, P.K0); rect(c, x, y0, 3, y1 - y0, P.G1); rect(c, x, y0, 1, y1 - y0, P.G2); for (let y = y0 + 3; y < y1; y += 7) rect(c, x + 1, y, 2, 2, P.G0); };
  const go = (t: number, s: number) => { const n = Math.floor(t / 5), q = Math.min(1, (t % 5) / 3), k = q * q * (3 - 2 * q), a = hash(n, s), b = hash(n + 1, s); return a + (b - a) * k; };
  yield; const book = baked(9, 7, (c) => { rect(c, 0, 0, 9, 7, P.K0); rect(c, 1, 1, 7, 5, P.M2); rect(c, 2, 2, 4, 1, P.G2); rect(c, 1, 5, 7, 1, P.L4); });
  yield;
  return { top, img, actors: [pal({ style: "beanie", hat: [P.G2, P.G1], skin: 2, top: [P.V2, P.V1], legs: [P.K2, P.K1], pose: "hold" }, 116, 3, SEG - 2)], live: (c, f, on) => {
    aisles.forEach(([a, w], i) => {
      const m = a + w / 2, y = Math.round(R + 8 + go(on ? f.t * 1.7 : f.t, i + 3) * 112), hint = f.t % 5 > 3.1;
      mast(c, m - 13, R - 10, 252); mast(c, m + 10, R - 10, 252); block(c, m - 17, 248, 34, 6, P.G2, P.G1, P.G0, P.K0); rect(c, m - 17, R - 14, 34, 5, P.K0); rect(c, m - 16, R - 13, 32, 2, P.G1);
      rect(c, m, R - 9, 1, y - R + 14, P.B3); c.drawImage(car.img, m - 15, y); rect(c, m + 10, y + 2, 1, 1, Math.floor(f.t * 1.2 + i) % 2 ? P.M2 : P.V3);
      if (hint) { const e = Math.min(1, (f.t % 5 - 3.1) * 2) * 6; rect(c, m + 14, y + 8, e, 3, P.S2); }
      if (on) for (let k = 0; k < 3; k++) c.drawImage(book.img, m - 14 + k * 9, y - 6 - Math.round(Math.abs(Math.sin(f.t * 4 + k)) * 5));
    });
    // Somebody walks across the reading room, very far up.
    const x = 34 - 90 + ((f.t * 5) % 180); rect(c, x, 76, 2, 2, P.K1); rect(c, x - (Math.floor(f.t * 4) % 2), 78, 3, 5, P.M1); rect(c, x, 83, 1, 1, P.K0);
  } };
}
const UP = new Map<number, number>(([[P.B0, P.B1], [P.B1, P.B2], [P.B2, P.B3], [P.B3, P.S2], [P.S0, P.S1], [P.S1, P.S2], [P.S2, P.S3], [P.K0, P.B0], [P.K1, P.K2], [P.L0, P.L1], [P.L1, P.L2], [P.G0, P.G1], [P.G1, P.G2], [P.S3, P.S4], [P.L3, P.L4], [P.L2, P.L3]] as const).map(([a, b]) => [pack(a), pack(b)]));

/* 5. Steam tunnels ---------------------------------------------------------------------------------------- */
function* steam(): Bake<Room> {
  const top = 118, lampsAt = [-164, -84, 2, 84, 168], img = yield* make(function* (c) {
    yield* shell(c, top, [{ h: 10, ramp: RUB, kind: "slab" }, { h: 26, ramp: CLAY, kind: "rubble" }, { h: 34, ramp: SAND, kind: "sand" }, { h: 90, ramp: SOIL, kind: "clay" }], 5, [P.M2, P.E2, P.E1]); yield;
    yield; // Lake sand keeps shells. The clay keeps a tusk.
    for (const [x, y] of [[-30, 50], [22, 58], [96, 48], [150, 60], [-120, 56]]) { oval(c, x, y, 4, 3, P.E1); oval(c, x, y, 3, 2, P.L4); for (let i = -2; i <= 2; i += 2) rect(c, x + i, y - 1, 1, 3, P.L1); }
    for (let i = 0; i < 40; i++) { const k = i / 39, x = 30 + k * 66, y = 104 - Math.sin(k * 2.7) * 20, r = 1 + k * 3.2; rect(c, x, y - r - 1, 2, r * 2 + 3, P.K0); } for (let i = 0; i < 40; i++) { const k = i / 39, x = 30 + k * 66, y = 104 - Math.sin(k * 2.7) * 20, r = 1 + k * 3.2; rect(c, x, y - r, 2, r * 2 + 1, P.L3); rect(c, x, y - r, 2, 1, P.L4); rect(c, x, y + r, 2, 1, P.L1); if (i % 9 === 4) rect(c, x, y - r + 1, 1, r, P.L1); }
    rect(c, 96, 86, 3, 12, P.K0); rect(c, 96, 88, 2, 3, P.L2); rect(c, 96, 92, 1, 4, P.L1); rect(c, 95, 89, 1, 7, P.K1);
    yield; // Brick vault.
    const br = (x: number, y: number, w: number, v: number) => { rect(c, x, y, w, 5, v > 0.78 ? P.E4 : v > 0.3 ? P.E3 : P.E2); rect(c, x, y, w, 1, v > 0.6 ? P.E4 : P.E3); };
    rect(c, -HALF, top, HALF * 2, SEG - top, P.E1);
    for (let y = top, r = 0; y < 250; y += 6, r++) for (let x = -HALF - (r % 2) * 6, first = x; x < HALF; x += 12) { if (x === first && r % 4 === 3) yield; const a = Math.max(-HALF, x), v = hash(x, r); if (hash(x >> 6, r >> 2) > 0.84 && v > 0.4) continue; br(a, y, Math.min(11, HALF - a), v); }
    yield; // Barrel vaults between brick piers.
    for (let q = -HALF - 3; q < HALF; q += 82) {
      for (let x = 0; x < 82; x++) { if (x === 40) yield; const u = Math.abs(x - 41) / 41, y1 = top + Math.round((1 - Math.sqrt(1 - u * u * 0.98)) * 30), X = q + x; if (X < -HALF || X >= HALF) continue; for (let y = top; y < y1; y++) rect(c, X, y, 1, 1, hash(X >> 3, y >> 2) > 0.6 ? P.E1 : P.E0); rect(c, X, y1, 1, 2, (x >> 2) % 2 ? P.E4 : P.L3); rect(c, X, y1 + 2, 1, 1, P.E1); }
      const X = Math.max(-HALF, q - 5), W = q + 6 - X; for (let y = top + 24; y < 250; y += 6) { rect(c, X, y, W, 6, P.E1); rect(c, X, y, W, 5, hash(q, y) > 0.5 ? P.E4 : P.E3); rect(c, X, y, 2, 5, P.L3); rect(c, X + W - 2, y, 2, 6, P.E1); }
    }
    yield; // Side tunnel with lights going off into it.
    for (const [ax, aw] of [[128, 34], [22, 30]] as const) { const m = ax + aw / 2; for (let k = 0; k < 6; k++) { const s = 1 - k * 0.15, w = aw * s, y1 = 250 - k * 5, h = 74 * s; oval(c, m, y1 - h + w / 2, w / 2, w / 2, [P.K0, P.E2, P.E1, P.E0, P.K1, P.K0][k], -w / 2, 0); rect(c, m - w / 2, y1 - h + w / 2, w + 1, h - w / 2, [P.K0, P.E2, P.E1, P.E0, P.K1, P.K0][k]); } rect(c, m - 1, 194, 3, 2, P.G2); rect(c, m, 208, 2, 2, P.G1); }
    yield; // Chalk.
    text(c, -26, 192, "KEEP LEFT", P.L4); line(c, -20, 202, 4, 202, P.L4); line(c, -20, 202, -16, 199, P.L4); line(c, -20, 202, -16, 205, P.L4); text(c, 60, 196, "NOT", P.L4); text(c, 58, 204, "THIS", P.L4); text(c, 60, 212, "ONE", P.L4); for (let i = 0; i < 4; i++) rect(c, 96 + i * 3, 196, 1, 8, P.L4); line(c, 94, 203, 107, 197, P.L4); for (let i = 0; i < 3; i++) rect(c, 96 + i * 3, 208, 1, 8, P.L4); text(c, -122, 180, "MATH", P.L4); text(c, -120, 188, "WUZ", P.L4); text(c, -122, 196, "HERE", P.L4); text(c, -194, 206, "LOST", P.L4); text(c, -196, 214, "SINCE", P.L4); text(c, -198, 222, "O-WEEK", P.L4);
    yield; // Pipes. The fat one is wrapped, the thin ones sweat.
    const pipe = (y: number, r: number, a: Col, b: Col, d: Col) => { rect(c, -HALF, y - 1, HALF * 2, r + 2, P.K0); rect(c, -HALF, y, HALF * 2, r, b); rect(c, -HALF, y + 1, HALF * 2, Math.max(1, Math.round(r / 5)), a); rect(c, -HALF, y + r - Math.max(1, Math.round(r / 4)), HALF * 2, Math.max(1, Math.round(r / 4)), d); };
    pipe(130, 20, P.L4, P.L3, P.L1); for (let x = -196; x < HALF; x += 29) { rect(c, x, 129, 3, 22, P.L1); rect(c, x, 130, 1, 20, P.L4); if (hash(x, 5) > 0.6) { rect(c, x + 9, 141, 9, 5, P.L2); rect(c, x + 11, 146, 4, 3, P.L1); } } text(c, 40, 138, "HOT > > >", P.M1); text(c, -176, 138, "HOT > >", P.M1);
    pipe(156, 9, P.M2, P.M1, P.M0); pipe(170, 5, P.V3, P.V2, P.V1); for (let x = -180; x < HALF; x += 60) { rect(c, x, 154, 6, 13, P.K0); rect(c, x + 1, 155, 4, 11, P.B3); rect(c, x + 1, 155, 1, 11, P.S2); rect(c, x + 2, 118, 2, 12, P.K0); }
    for (const x of [-60, 118]) { rect(c, x, 164, 8, 86, P.K0); rect(c, x + 1, 164, 6, 86, P.M1); rect(c, x + 2, 164, 1, 86, P.M2); rect(c, x + 6, 164, 1, 86, P.M0); for (const y of [168, 204, 238]) { rect(c, x - 2, y, 12, 5, P.K0); rect(c, x - 1, y + 1, 10, 3, P.B3); } }
    yield; // Gauge.
    oval(c, 70, 176, 8, 8, P.K0); oval(c, 70, 176, 7, 7, P.G1); oval(c, 70, 176, 5, 5, P.L4); rect(c, 66, 175, 2, 1, P.M2); rect(c, 72, 173, 1, 1, P.M2);
    floor(c, 250, P.E4, P.E2, P.E1, 21); for (let x = -40; x < 190; x += 76) { rect(c, x, 251, 26, 5, P.K0); for (let q = 1; q < 26; q += 3) rect(c, x + q, 252, 2, 3, P.G0); }
    oval(c, 100, 256, 13, 2, P.B2); oval(c, 97, 255, 7, 1, P.S1);
  });
  yield* finish(top, img, lampsAt.map((x) => ({ x, y: 184, r: 74, p: 3.3, sy: 0.75 })), 3, 5);
  yield;
  after(img, (c) => {
    for (const x of lampsAt) { rect(c, x - 2, 175, 9, 4, P.K0); rect(c, x - 1, 175, 7, 3, P.B3); rect(c, x - 2, 178, 9, 11, P.K0); rect(c, x - 1, 179, 7, 9, P.G2); rect(c, x, 180, 5, 6, P.G3); rect(c, x + 2, 178, 1, 11, P.G0); rect(c, x - 1, 183, 7, 1, P.G0); rect(c, x, 189, 5, 1, P.K0); }
    // The flip-flop. Left foot.
    rect(c, -8, 251, 16, 5, P.K0); rect(c, -7, 252, 14, 2, P.G2); rect(c, -7, 254, 14, 1, P.G0); rect(c, -2, 248, 3, 4, P.C1); rect(c, 0, 249, 5, 3, P.C2); rect(c, 1, 248, 3, 1, P.C3);
    // Valves.
    for (const [x, y] of [[-57, 190], [121, 186]]) { oval(c, x, y, 8, 8, P.K0); oval(c, x, y, 7, 7, P.M2); oval(c, x, y, 5, 5, P.E0); rect(c, x - 6, y, 13, 1, P.M2); rect(c, x, y - 6, 1, 13, P.M2); rect(c, x - 1, y - 1, 3, 3, P.G2); rect(c, x - 4, y - 7, 5, 1, P.R); }
  });
  yield; const rat = baked(17, 9, (c) => { rect(c, 4, 2, 9, 6, P.K0); rect(c, 12, 3, 4, 4, P.K0); rect(c, 5, 3, 8, 4, P.L0); rect(c, 5, 3, 6, 1, P.L1); rect(c, 12, 4, 3, 2, P.L1); rect(c, 15, 5, 1, 1, P.R); rect(c, 13, 4, 1, 1, P.K0); rect(c, 11, 1, 2, 2, P.R); rect(c, 0, 6, 5, 1, P.R); rect(c, 6, 7, 1, 2, P.R); rect(c, 11, 7, 1, 2, P.R); });
  yield;
  return { top, img, actors: [pal({ style: "long", hair: [P.G1, P.G0], top: [P.C1, P.C0], legs: [P.R, P.E4] }, 136, 5, SEG - 2, true)], live: (c, f, on) => {
    puff(c, 48, 166, f.t, 0.5, 5); puff(c, 172, 164, f.t * 0.8 + 3, -0.4, 5); if (f.t % 9 < 3 || on) puff(c, -60, 200, f.t * 1.3, -1, 6); puff(c, -30, 250, f.t * 0.5, 0.1, 3, P.L4, P.L3);
    // Gauge needle shivers. Drip into the puddle.
    const a = -0.7 + Math.sin(f.t * 5) * (on ? 0.9 : 0.12) + (on ? 1.2 : 0); line(c, 70, 176, 70 + Math.sin(a) * 4, 176 - Math.cos(a) * 4, P.M1);
    const d = (f.t * 0.6) % 1; if (d < 0.45) rect(c, 100, 176 + (d / 0.45) ** 2 * 78, 1, 2, P.S2); else if (d < 0.7) rect(c, 100 - (d - 0.45) * 30, 255, (d - 0.45) * 60, 1, P.S3);
    // The rat has a cookie and somewhere to be.
    const k = (f.t * 0.05) % 1, x = -210 + k * 430, stop = Math.floor(f.t * 0.7) % 4 === 0; c.drawImage(rat.img, Math.round(x), 246 + (stop ? 0 : Math.floor(f.t * 9) % 2)); rect(c, x + 15, 250, 4, 4, P.E4); rect(c, x + 16, 251, 1, 1, P.K1);
  } };
}

/* 6. Racquets court --------------------------------------------------------------------------------------- */
function graphite(c: Ctx, x: number, y: number, w: number, n: number, seed: number) {
  // n courses of graphite: long bricks, then the square ends, turn about.
  for (let r = 0; r < n; r++) for (let q = 0; q < w;) { const e = r % 2 === 1, bw = Math.min(w - q, e ? 6 : 17), v = hash(seed + q, r), Y = y - (r + 1) * 6; rect(c, x + q, Y, bw, 6, P.K0); rect(c, x + q, Y, bw - 1, 5, v > 0.75 ? P.B3 : v > 0.3 ? P.B2 : P.B1); rect(c, x + q, Y, bw - 1, 1, v > 0.4 ? P.S1 : P.B3); if (e && v > 0.5) rect(c, x + q + 2, Y + 2, 2, 2, P.K0); q += bw; }
}
/** A stack with a lid and a dark right side, so it has weight. */
function stack(c: Ctx, x: number, y: number, w: number, n: number, seed: number) {
  const h = n * 6; for (let i = 0; i < 6; i++) { rect(c, x + w + i, y - h - i, 1, h, i === 5 ? P.K0 : P.B0); rect(c, x + i, y - h - i - 1, w, 1, P.B3); } for (let r = 0; r < n; r++) for (let i = 0; i < 5; i++) rect(c, x + w + i, y - r * 6 - i - 1, 1, 1, P.K0);
  rect(c, x + 5, y - h - 7, w + 1, 1, P.K0); for (let q = 8; q < w; q += 17) line(c, x + q, y - h - 1, x + q + 5, y - h - 6, P.B1); rect(c, x + 5, y - h - 6, w, 1, P.S1); graphite(c, x, y, w, n, seed); rect(c, x - 1, y - h, 1, h, P.K0);
}
function* court(): Bake<Room> {
  const top = 76, img = yield* make(function* (c) {
    yield* shell(c, top, [{ h: 8, ramp: RUB, kind: "slab" }, { h: 30, ramp: SOIL, kind: "clay" }, { h: 60, ramp: CLAY, kind: "clay" }], 6, [P.L3, P.L2, P.L1]); yield;
    yield; // The team left in 1939. The ball stayed.
    oval(c, 62, 36, 13, 9, P.K0); oval(c, 62, 36, 12, 8, P.E3); oval(c, 60, 34, 9, 5, P.E4); rect(c, 53, 30, 3, 13, P.L4); rect(c, 69, 30, 3, 13, P.L4); rect(c, 57, 35, 10, 1, P.L4); for (let i = 0; i < 4; i++) rect(c, 58 + i * 3, 34, 1, 3, P.L4);
    line(c, -70, 24, -50, 34, P.L3, 2); oval(c, -72, 23, 3, 2, P.L4); oval(c, -48, 35, 3, 2, P.L4); oval(c, -118, 40, 9, 7, P.K0); oval(c, -118, 40, 8, 6, P.L2); for (let i = 0; i < 3; i++) { oval(c, -118 + i, 40, 6 - i * 2, 4 - i, i % 2 ? P.L2 : P.L0); }
    pebble(c, 132, 30, 7, P.L0, P.L1, P.L3, P.E0); pebble(c, 154, 46, 5, P.B2, P.B3, P.S2, P.E0);
    yield; // Brick walls, dark slate paint to head height, long since scuffed.
    rect(c, -HALF, top, HALF * 2, SEG - top, P.E1);
    for (let y = top, r = 0; y < 250; y += 5, r++) for (let x = -HALF - (r % 2) * 5, first = x; x < HALF; x += 10) { if (x === first && r % 4 === 3) yield; const a = Math.max(-HALF, x), v = hash(x + 7, r); rect(c, a, y, Math.min(9, HALF - a), 4, v > 0.86 ? P.E3 : v > 0.35 ? P.M1 : P.M0); if (v > 0.5) rect(c, a, y, Math.min(9, HALF - a), 1, P.M2); }
    rect(c, -HALF, 186, HALF * 2, 2, P.L4); rect(c, -HALF, 188, HALF * 2, 1, P.M0);
    yield; // Three high windows, boarded up on purpose.
    for (const x of [-196, -128, 158]) { rect(c, x - 3, 86, 46, 56, P.L1); rect(c, x - 3, 86, 46, 2, P.L3); rect(c, x - 3, 140, 46, 4, P.L3); rect(c, x, 90, 40, 50, P.K1); for (let i = 0; i < 5; i++) { const y = 92 + i * 10; rect(c, x, y, 40, 8, i % 2 ? P.E3 : P.E2); rect(c, x, y, 40, 1, P.E4); rect(c, x + 3, y + 3, 1, 1, P.K1); rect(c, x + 36, y + 4, 1, 1, P.K1); if (hash(i, x) > 0.4) rect(c, x + 10, y + 5, 14, 1, P.E1); } }
    line(c, -128, 134, -92, 96, P.E4, 4); line(c, -127, 137, -90, 99, P.E2);
    yield; // Chalkboard.
    block(c, -34, 94, 128, 64, P.E4, P.E3, P.E1, P.K0); rect(c, -30, 98, 120, 56, P.V0); for (let i = 0; i < 26; i++) rect(c, -28 + hash(i, 1) * 104, 100 + hash(i, 2) * 50, 10, 1, P.V1);
    text(c, -25, 102, "LAYERS", P.S4); for (let g = 0; g < 11; g++) { const gx = -25 + (g % 6) * 13, gy = 110 + Math.floor(g / 6) * 10, n = g === 10 ? 3 : 4; for (let i = 0; i < n; i++) rect(c, gx + i * 2, gy, 1, 7, P.S3); if (n === 4) line(c, gx - 1, gy + 5, gx + 8, gy + 1, P.S3); }
    text(c, 60, 102, "K<1", P.G2); text(c, 60, 111, "K<1", P.G2); text(c, 60, 120, "K<1", P.G2); text(c, 60, 129, "K=1?", P.S4); rect(c, 58, 136, 19, 1, P.S4); text(c, -25, 134, "NO SMOKING", P.R); text(c, -25, 142, "NEAR PILE", P.R); rect(c, -20, 154, 14, 2, P.L4);
    block(c, 101, 104, 45, 20, P.L4, P.L3, P.L1, P.K0); text(c, 110, 107, "THIS IS", P.M1); text(c, 104, 115, "NOT SQUASH", P.M1);
    yield; // Lumber on the left, graphite on the right.
    shade(c, -204, 96); for (let i = 0; i < 6; i++) { block(c, -202 + (i % 2) * 6, 246 - i * 7, 84 - i * 5, 6, P.E4, P.E3, P.E2, P.K0); rect(c, -122 - i * 5 + (i % 2) * 6, 247 - i * 7, 4, 4, P.L3); rect(c, -190 + i * 9, 248 - i * 7, 20, 1, P.E2); }
    floor(c, 250, P.E4, P.E3, P.E2, 40); rect(c, -40, 252, 246, 1, P.L3);
    shade(c, 96, 112); stack(c, 158, 244, 42, 15, 3); stack(c, 112, 246, 38, 10, 2); stack(c, 134, 255, 60, 5, 1); stack(c, 12, 246, 36, 8, 6); stack(c, 24, 255, 42, 3, 4);
  });
  const L: Lamp[] = [{ x: 30, y: 100, r: 170, p: 3.6, sy: 0.8 }, { x: 150, y: 150, r: 110, p: 2.2, sy: 0.8 }, { x: -130, y: 150, r: 170, p: 2.8 }, { x: -20, y: 220, r: 100, p: 1.7 }];
  yield* finish(top, img, L, 3.1, 5);
  yield;
  after(img, (c) => {
    // Racquet and a ball that did not survive.
    line(c, 66, 252, 82, 238, P.K0, 3); line(c, 67, 252, 81, 239, P.E4); oval(c, 87, 232, 7, 8, P.K0); oval(c, 87, 232, 6, 7, P.E4); oval(c, 87, 232, 4, 5, P.K1); for (let i = -3; i <= 3; i += 2) { rect(c, 87 + i, 229, 1, 7, P.L3); rect(c, 84, 232 + i, 7, 1, P.L3); }
    oval(c, 72, 254, 3, 2, P.L4); rect(c, 71, 252, 1, 3, P.K0); rect(c, 72, 254, 2, 1, P.K0); rect(c, 78, 255, 3, 2, P.L3);
    for (let i = 0; i < 9; i++) line(c, 205 - i * 3, top, 205, top + 26 - i * 3, i % 3 ? P.L0 : P.L1);
  });
  const mover = S({ style: "fedora", top: [P.L4, P.L2], coat: true, legs: [P.K2, P.K1], pose: "hold", step: 0 }), mover2 = S({ style: "fedora", top: [P.L4, P.L2], coat: true, legs: [P.K2, P.K1], pose: "hold", step: 1 }), pal1 = pal({ style: "short", hair: [P.L2, P.L1], glasses: true, coat: true, top: [P.L4, P.L2], legs: [P.K2, P.K1] }, 6, 4, SEG - 2);
  yield;
  return { top, img, actors: [pal1, pal({ style: "bun", hair: [P.E2, P.E1], skin: 1, coat: true, top: [P.L4, P.L2], legs: [P.E1, P.E0] }, 106, 7, SEG - 1, true)], live: (c, f) => {
    // Bulb on a long wire. It moves a little, because trains.
    const s = f.calm ? 0 : Math.round(Math.sin(f.t * 1.1) * 3); line(c, 30, top, 30 + s, 84, P.K0); bulb(c, 29 + s, 86, true); rect(c, 26 + s, 83, 9, 2, P.K0);
    // One brick at a time.
    const q = (f.t * 0.07) % 2, back = q > 1, k = back ? 2 - q : q, x = Math.round(-90 + k * 68), y = SEG - 1; stamp(c, Math.floor(f.t * 4) % 2 ? mover2 : mover, x, y, back); if (!back) { rect(c, x + 5, y - 15, 12, 6, P.K0); rect(c, x + 6, y - 14, 10, 4, P.B2); rect(c, x + 6, y - 14, 10, 1, P.S1); }
  } };
}

/* 7. Chicago Pile-1 --------------------------------------------------------------------------------------- */
export const WAKE = 7;
function* pile(): Bake<Room & { wake: Sprite[] }> {
  const top = 62, px0 = -72, px1 = 134, crib = 176; // where the timber ends
  const JOINT = P.K0, halfAt = (r: number) => (r < 4 ? 96 : r < 7 ? 84 : r < 10 ? 66 : r < 12 ? 48 : 30);
  const paint = function* (c: Ctx): Bake<void> {
    yield* shell(c, top, [{ h: 8, ramp: RUB, kind: "slab" }, { h: 70, ramp: SAND, kind: "sand" }], 7, [P.L2, P.L1, P.L0]); yield;
    yield; // A second fossil, smaller, unimpressed.
    oval(c, 74, 34, 8, 10, P.E1); oval(c, 74, 34, 7, 9, P.L2); for (let i = 0; i < 6; i++) rect(c, 68 + (i > 4 ? 2 : 0), 30 + i * 2, 13 - (i > 4 ? 4 : 0), 1, P.L0); rect(c, 73, 28, 2, 15, P.L3); rect(c, 69, 27, 2, 2, P.K1); rect(c, 78, 27, 2, 2, P.K1);
    rect(c, -HALF, top, HALF * 2, SEG - top, P.L2);
    for (let y = top; y < 250; y += 14) { rect(c, -HALF, y, HALF * 2, 1, P.L1); for (let x = -HALF + ((y / 14) % 2) * 14; x < HALF; x += 28) { rect(c, x, y, 1, 14, P.L1); if (hash(x, y) > 0.7) rect(c, x + 5, y + 6, 12, 1, P.L1); if (hash(x, y) < 0.2) rect(c, x + 2, y + 2, 20, 1, P.L3); } }
    yield; // Ceiling planks, and the balloon cloth that never got used, rolled up under them.
    rect(c, -HALF, top, HALF * 2, 9, P.E2); for (let x = -HALF; x < HALF; x += 15) rect(c, x, top, 1, 9, P.E0); rect(c, -HALF, top + 8, HALF * 2, 2, P.K0);
    rect(c, px0 - 8, top + 11, px1 - px0 + 16, 11, P.K0); rect(c, px0 - 7, top + 12, px1 - px0 + 14, 9, P.L3); rect(c, px0 - 7, top + 12, px1 - px0 + 14, 2, P.L4); rect(c, px0 - 7, top + 18, px1 - px0 + 14, 3, P.L1); for (let x = px0; x < px1; x += 24) { rect(c, x, top + 11, 2, 11, P.E1); for (let k = 0; k < 7; k++) rect(c, x + 6 + k * 2, top + 14 + (k % 3), 1, 4, P.L2); }
    floor(c, 250, P.L2, P.L1, P.L0, 30);
    shade(c, px0 - 14, px1 - px0 + 30);
    yield; // Upper courses step in, three or four at a time, to a flat top.
    for (let r = 0; r < 14; r++) { const y = crib - (r + 1) * 6 + 2, hw = halfAt(r), m = 31; course(c, m - hw, y, hw * 2, r, 11, JOINT);
      rect(c, m + hw, y - 2, 7, 7, P.K0); rect(c, m + hw, y - 2, 6, 5, P.B1); rect(c, m + hw, y - 2, 6, 1, P.B2); rect(c, m - hw - 1, y, 1, 6, P.K0);
      if (r === 13 || halfAt(r + 1) < hw) { rect(c, m - hw, y - 4, hw * 2 + 6, 4, P.K0); rect(c, m - hw + 2, y - 3, hw * 2 + 3, 2, P.S1); rect(c, m - hw + 1, y - 1, hw * 2 + 2, 1, P.S2); } }
    yield; // Timber crib around the lower half, one bay open on the graphite.
    for (let y = crib, r = 0; y < 252; y += 7, r++) for (const [a, b] of [[px0 - 10, px0 + 60], [px1 - 44, px1 + 10]]) { rect(c, a, y, b - a, 7, P.K1); const v = hash(r, a); rect(c, a, y, b - a, 6, v > 0.6 ? P.E4 : P.E3); rect(c, a, y, b - a, 1, v > 0.6 ? P.L3 : P.E4); rect(c, a + 8 + v * 20, y + 3, 18, 1, P.E2); rect(c, a + 3, y + 2, 1, 2, P.K1); rect(c, b - 4, y + 2, 1, 2, P.K1); }
    for (let r = 0; r < 13; r++) course(c, px0 + 60, 246 - r * 6, px1 - 44 - (px0 + 60), r + 1, 31, JOINT);
    rect(c, px0 - 11, crib - 1, 1, 78, P.K0); rect(c, px1 + 10, crib - 1, 1, 78, P.K0); rect(c, px0 - 10, crib - 3, 71, 3, P.K0); rect(c, px0 - 10, crib - 3, 71, 1, P.L3); rect(c, px1 - 44, crib - 3, 55, 3, P.K0); rect(c, px1 - 44, crib - 3, 55, 1, P.L3); rect(c, px0 + 60, crib, 2, 76, P.K0); rect(c, px1 - 45, crib, 2, 76, P.K0);
    yield; // Hoist tower and the balcony on the right.
    for (const x of [142, 156]) { rect(c, x, 72, 4, 180, P.K0); rect(c, x + 1, 72, 2, 180, P.E4); } for (let y = 76; y < 246; y += 18) { line(c, 146, y, 156, y + 16, P.E3); line(c, 156, y, 146, y + 16, P.E2); rect(c, 145, y, 12, 2, P.E4); }
    rect(c, 140, 152, 66, 6, P.K0); rect(c, 140, 153, 66, 4, P.E3); rect(c, 140, 153, 66, 1, P.E4); for (let x = 146; x < HALF; x += 16) rect(c, x, 157, 3, 95, P.E2); for (let x = 162; x < HALF; x += 16) line(c, x, 196, x + 14, 160, P.E1);
    yield; // Left: control desk and a bench of instruments.
    shade(c, -200, 60); block(c, -200, 216, 54, 38, P.V2, P.V1, P.V0, P.K0); block(c, -196, 190, 46, 26, P.V2, P.V1, P.V0, P.K0); for (let i = 0; i < 3; i++) { oval(c, -187 + i * 14, 199, 5, 5, P.K0); oval(c, -187 + i * 14, 199, 4, 4, P.L4); line(c, -187 + i * 14, 200, -185 + i * 14, 197, P.M2); } for (let i = 0; i < 8; i++) rect(c, -194 + i * 5, 208, 3, 3, i % 3 ? P.L1 : P.M2); rect(c, -198, 224, 50, 1, P.V2); for (let i = 0; i < 6; i++) rect(c, -194 + i * 8, 229, 5, 12, P.V0);
  };
  const course = (c: Ctx, x: number, y: number, w: number, r: number, seed: number, joint: Col) => {
    rect(c, x, y, w, 6, joint);
    for (let q = 0; q < w;) { const e = r % 2 === 1, bw = Math.min(w - q, e ? 6 : 18), v = hash(seed + q, r); rect(c, x + q, y, bw - 1, 5, v > 0.8 ? P.B3 : v > 0.32 ? P.B2 : P.B1); rect(c, x + q, y, bw - 1, 1, v > 0.6 ? P.S1 : P.B3); if (e && (q / 6 + (r >> 1)) % 3 === 0) { rect(c, x + q + 1, y + 1, 3, 3, joint); rect(c, x + q + 2, y + 2, 1, 1, P.G0); } q += bw; }
  };
  // One painting, then three copies of its pixels: as drawn, asleep and awake.
  const sheet = (p: Uint32Array) => new ImageData(new Uint8ClampedArray(p.buffer as ArrayBuffer), WIDE, SEG);
  const rawP = pixels(yield* make(paint))[1], A = rawP.slice(), B = rawP.slice(), light = (p: Uint32Array, l: Lamp[], ambient: number, max: number) => shadePixels(p, WIDE, MID - HALF, top, MID + HALF, SEG, lamps(ambient, l.map((q) => ({ ...q, x: q.x + MID })), max));
  yield; yield* light(A, [{ x: 172, y: 110, r: 80, p: 2.6 }, { x: -172, y: 196, r: 100, p: 3.4 }, { x: 40, y: 80, r: 130, p: 1 }], 3.7, 5);
  // Awake: the light comes out of the joints and washes over everything nearby.
  const inPile = (x: number, y: number) => { if (y >= crib) return x >= px0 + 62 && x < px1 - 45 && y < 252; const r = (crib - y) / 6; if (r < 0 || r > 14) return false; return Math.abs(x - 31) < halfAt(Math.floor(r)); };
  const k0 = pack(JOINT), dg = pack(P.G0), hot = [pack(P.C3), pack(P.C2), pack(P.C1), pack(P.C0)];
  const wash = new Map<number, number>(([[P.L4, P.C3], [P.L3, P.C2], [P.L2, P.C1], [P.L1, P.C0], [P.L0, P.C0], [P.E4, P.C2], [P.E3, P.V2], [P.E2, P.V1], [P.E1, P.C0], [P.E0, P.B0], [P.B1, P.C0], [P.B2, P.C0], [P.B3, P.C1], [P.S1, P.C2], [P.K2, P.C0], [P.K1, P.B0], [P.V1, P.C1], [P.V0, P.C0]] as const).map(([a, b]) => [pack(a), pack(b)]));
  const core = new Map<number, number>([[pack(P.B1), pack(P.C0)], [pack(P.B2), pack(P.C0)], [pack(P.B3), pack(P.C1)], [pack(P.S1), pack(P.C2)]]);
  const cool = new Map<number, number>(([[P.L4, P.S3], [P.L3, P.S2], [P.L2, P.S1], [P.L1, P.S0], [P.L0, P.B2], [P.K2, P.B1], [P.E4, P.V2], [P.E3, P.V1], [P.E2, P.C0], [P.E1, P.V0], [P.E0, P.B0]] as const).map(([a, b]) => [pack(a), pack(b)]));
  yield* light(B, [{ x: 31, y: 150, r: 190, p: 3.4, sy: 0.9 }, { x: 172, y: 110, r: 90, p: 1.6 }, { x: -172, y: 196, r: 100, p: 2.4 }], 2.6, 4);
  const wake1 = (v: number, X: number, y: number) => {
    const x = X - MID; if (y < top || x < -HALF || x >= HALF) return v;
    const d = Math.hypot(x - 31, (y - 150) * 1.2);
    if (inPile(x, y)) { const q = rawP[y * WIDE + X]; if (q === k0 || q === dg) { const e = d + hash(x >> 4, y >> 3) * 26; return hot[e < 44 ? 0 : e < 78 ? 1 : e < 108 ? 2 : 3]; } return dither(X, y, (60 - d) / 10 + 0.5) ? core.get(v) ?? v : v; }
    // Two flat zones of light with a thin dithered seam. Anything else turns to noise.
    const zone = (R: number) => dither(X, y, (R - d) / 12 + 0.5);
    return zone(96) ? wash.get(v) ?? v : zone(158) ? cool.get(v) ?? v : v;
  };
  for (let y = top; y < SEG; y++) { for (let X = MID - HALF; X < MID + HALF; X++) { const i = y * WIDE + X; B[i] = wake1(B[i], X, y); } if (y % 12 === 0) yield; }
  // Steps between asleep and awake, as a ring that grows with a dithered edge.
  const decorate = (c: Ctx, k: number) => {
    for (const x of [36, 47]) { line(c, x, 251, x + 8, 158, P.K0, 3); line(c, x + 1, 251, x + 9, 158, P.E2); } for (let y = 166; y < 250; y += 8) { const x = 38 + ((251 - y) / 93) * 8; rect(c, x, y, 11, 1, P.E3); rect(c, x, y + 1, 11, 1, P.K0); }
    // Cadmium rod, pulled a little further out each time.
    rect(c, 58, 207, 24 + k * 7, 5, P.K0); rect(c, 59, 208, 22 + k * 7, 2, P.S3); rect(c, 59, 210, 22 + k * 7, 1, P.B3); rect(c, 78 + k * 7, 206, 3, 7, P.M2);
    oval(c, -138, 112, 10, 10, P.K0); oval(c, -138, 112, 9, 9, P.E3); oval(c, -138, 112, 7, 7, P.L4); for (const [a, b] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) rect(c, -138 + a, 112 + b, 1, 1, P.K1); line(c, -138, 112, -134, 114, P.K0); line(c, -138, 112, -135, 117, P.M1); // 3:25 in the afternoon
    for (const x of [172]) { pendant(c, x, top + 9, 5); } pendant(c, -172, top + 9, 74);
  };
  const wake: Sprite[] = [];
  for (let n = 0; n < WAKE; n++) {
    const R = 16 + n * 27, W = blank(WIDE, SEG), c = W.img.getContext("2d")!, O = n === 0 ? A : n === WAKE - 1 ? B : new Uint32Array(WIDE * SEG);
    if (O !== A && O !== B) for (let y = 0; y < SEG; y++) { for (let x = 0; x < WIDE; x++) { const i = y * WIDE + x, a = A[i], b = B[i]; O[i] = a === b || !dither(x, y, (R - Math.hypot(x - MID - 31, (y - 150) * 1.15)) / 34 + 0.5) ? a : b; } if (y % 32 === 31) yield; }
    c.putImageData(sheet(O), 0, 0); c.translate(MID, 0); decorate(c, n); wake.push(W); yield;
  }
  yield; const crew: Look[] = [{ style: "bald", hair: [P.K2, P.K1], glasses: false }, { style: "bun", hair: [P.E2, P.E1] }, { style: "fedora" }, { style: "short", hair: [P.L2, P.L1], glasses: true }];
  const coat = { coat: true, top: [P.L4, P.L2] as [Col, Col], legs: [P.K2, P.K1] as [Col, Col] };
  yield; const staff: Actor[] = crew.map((l, i) => pal({ ...l, ...coat }, 148 + i * 17, i * 3 + 1, 153, true));
  yield; const rodMan = pal({ ...coat, style: "short", hair: [P.E1, P.E0], pose: "hold" }, 106, 5, SEG - 2, true);
  yield; const cheers = ([{ style: "short", hair: [P.K2, P.K1], skin: 1 }, { style: "long", hair: [P.M2, P.M1], glasses: true }] as Look[]).map((l) => S({ ...l, ...coat, pose: "up" }));
  yield;
  return { top, img: wake[0], wake, actors: [...staff, { ...rodMan, x: 128 }, pal({ ...coat, style: "beanie", hat: [P.M2, P.M1], skin: 1 }, -138, 2, SEG - 2)], live: (c, f) => {
    // Railing in front of the crew, a counter that ticks faster near the end, one bottle in straw.
    for (let x = 142; x < HALF; x += 9) rect(c, x, 140, 1, 13, P.K1); rect(c, 140, 139, 66, 2, P.K0); rect(c, 140, 139, 66, 1, P.E4);
    block(c, 176, 128, 18, 11, P.V2, P.V1, P.V0, P.K0); const near = Math.max(0, Math.min(1, (f.pos - 600) / 100)), rate = 1 + near * 5, tick = Math.floor(f.t * rate) % 2; oval(c, 181, 133, 3, 3, P.L4); line(c, 181, 134, 181 + (near * 4 - 2) + tick, 131, P.M2); rect(c, 188, 131, 3, 3, tick ? P.G2 : P.G0);
    rect(c, 199, 129, 5, 9, P.K0); rect(c, 200, 133, 3, 5, P.E4); rect(c, 201, 128, 1, 5, P.V1);
    if (near > 0.4) for (let i = 0; i < Math.round(near * 4); i++) { const k = (f.t * 0.5 + i * 0.27) % 1; if (k < 0.5) { text(c, 186 + (i % 2) * 8, 122 - k * 26, "CLK", P.G3); break; } }
    // It works. Two of them come down to drink to it, out of paper cups.
    if (f.pos >= 700) cheers.forEach((p, i) => { const hop = f.calm ? 0 : Math.max(0, Math.round(Math.sin(f.t * 4 + i * 2) * 3)), x = 25 + i * 33, y = SEG - 1 - hop; stamp(c, p, x, y, i === 1);
      if (i) { rect(c, x - 9, y - 34, 5, 6, P.K0); rect(c, x - 8, y - 33, 3, 4, P.L4); rect(c, x - 8, y - 33, 3, 1, P.M1); } else { rect(c, x - 1, y - 40, 2, 14, P.K0); block(c, x - 12, y - 52, 25, 13, P.G3, P.G2, P.G0, P.K0); text(c, x - 5, y - 48, "K=1", P.M1); } });
    if (near >= 1) for (let i = 0; i < 22; i++) { const k = (f.t * (0.12 + hash(i, 1) * 0.12) + hash(i, 2)) % 1, x = 31 + (hash(i, 3) - 0.5) * 190 + Math.sin(f.t + i) * 4; rect(c, x, 200 - k * 118, i % 4 ? 1 : 2, i % 4 ? 1 : 2, k < 0.5 ? P.C3 : P.C2); }
  } };
}

/** What is under the last floor: old reef rock, and something with a lot of legs. */
export function* bedrock(): Bake<Sprite> {
  const s = blank(WIDE, 170), c = s.img.getContext("2d")!; c.translate(MID, 0); yield* strata(c, -MID, MID, 0, [{ h: 7, ramp: RUB, kind: "slab" }, { h: 46, ramp: [P.K1, P.K2, P.L0], kind: "rock" }, { h: 130, ramp: [P.B0, P.K1, P.K2], kind: "rock" }], 8);
  oval(c, 176, 26, 9, 12, P.K0); oval(c, 176, 26, 8, 11, P.L1); oval(c, 176, 19, 8, 5, P.L2, -5, 1); for (let i = 0; i < 6; i++) { rect(c, 169, 23 + i * 2, 15, 1, P.K2); } rect(c, 174, 18, 1, 18, P.L3); rect(c, 178, 18, 1, 18, P.L0); rect(c, 171, 17, 2, 2, P.K0); rect(c, 180, 17, 2, 2, P.K0);
  for (const [x, y] of [[-190, 24], [-176, 40], [120, 34]]) for (let i = 0; i < 5; i++) { rect(c, x + i * 3, y + (i % 2), 2, 4, P.L1); rect(c, x + i * 3, y + (i % 2), 1, 4, P.L2); }
  return s;
}
/** Hole that Ash's cart goes through, cut to the same depth as the soil it crosses. */
export const shaft = (h: number, seed: number) => baked(64, h + 12, (c) => {
  for (let y = 0; y < h + 12; y++) { const l = 6 + Math.round(hash(y >> 2, seed) * 4 + wave(y, seed) * 0.5), r = 58 - Math.round(hash(y >> 2, seed + 1) * 4 + wave(y + 40, seed) * 0.5); rect(c, l - 1, y, r - l + 2, 1, P.K0); rect(c, l + 1, y, r - l - 2, 1, P.K1); if (hash(y >> 1, seed + 2) > 0.75) rect(c, l + 5, y, 9, 1, P.E0); }
  for (let y = 5; y < h + 4; y += 26) { rect(c, 5, y, 54, 6, P.K0); rect(c, 6, y + 1, 52, 3, P.E3); rect(c, 6, y + 1, 52, 1, P.E4); rect(c, 14, y + 3, 14, 1, P.E1); line(c, 11, y + 5, 11, y + 28, P.E1, 2); line(c, 51, y + 5, 51, y + 28, P.E1, 2); }
});
export const ROOMS: (() => Bake<Room>)[] = [cafe, alevel, blevel, vault, steam, court, pile];
export type { Actor };
