import { type Bake, bands, blank, clamp, dither, hash, mix, type Ctx, type Sprite } from "@/pixel/kit";
import { dots, figure, grain, line, mid, oval, P, poly, r, ring, text } from "./draw";
import { COAT, person, SKIN, squirrel } from "./people";

/** Size of the view through the doors. */
export const VW = 168, VH = 132, SLAB = 58, STEP = VH + SLAB;
export type Floor = { img: Sprite; live: (c: Ctx, t: number, calm: boolean) => void; spill: [string, string]; label: string };

const bake = (draw: (c: Ctx) => void, w = VW, h = VH): Sprite => {
  const img = document.createElement("canvas"); img.width = w; img.height = h; draw(img.getContext("2d")!); return { img, w, h };
};
function* slow(draw: (c: Ctx) => Bake<void>): Bake<Sprite> { const s = blank(VW, VH); yield* draw(s.img.getContext("2d")!); return s; }
const put = (c: Ctx, s: Sprite, x: number, foot: number, flip = false) => {
  const dx = Math.round(x - s.w / 2), dy = Math.round(foot - s.h);
  if (!flip) return void c.drawImage(s.img, dx, dy);
  c.save(); c.translate(dx + s.w, dy); c.scale(-1, 1); c.drawImage(s.img, 0, 0); c.restore();
};
const steam = (c: Ctx, x: number, y: number, t: number, n: number, rise: number, drift: number, col: string = P.white) => {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.45 + hash(i, 51)) % 1, s = 2 + Math.floor(k * 6);
    const px = Math.round(x + drift * k + Math.sin(t * 2 + i * 2) * 2 * k), py = Math.round(y - rise * k);
    c.fillStyle = k > 0.7 ? P.steel4 : col;
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) if (((a && a < s - 1) || (b && b < s - 1)) && dither(px + a, py + b, 1.05 - k * 0.8)) c.fillRect(px + a, py + b, 1, 1);
  }
};
const zz = (c: Ctx, x: number, y: number, t: number, col: string = P.cream) => { for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i * 0.5) % 1; if (k < 0.85) text(c, "Z", x + k * 7 + i, y - k * 14, col); } };
/** Two walls running back to a vanishing point, coloured one pixel at a time. `pick` gets depth 1 (near) to 0 and height in wall units. */
function* recede(c: Ctx, x0: number, x1: number, vx: number, vy: number, near: number, top: number, bottom: number, pick: (z: number, y: number, s: number) => string | null): Bake<void> {
  for (let x = x0; x < x1; x++) {
    if (x % 12 === 11) yield;
    const s = Math.abs(x + 0.5 - vx) / near; if (s <= 0) continue;
    const a = Math.max(0, Math.round(vy + (top - vy) * s)), b = Math.min(VH, Math.round(vy + (bottom - vy) * s));
    for (let y = a; y < b; y++) { const col = pick(1 / s, (y - vy) / s + vy, s); if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }
  }
}
const planks = (c: Ctx, y0: number, vx: number, vy: number, n: number, col: string) => { for (let i = -n; i <= n; i++) { const X = vx + i * 24; line(c, vx + (X - vx) * ((y0 - vy) / (VH - vy)), y0, X, VH, col); } };

/* 1 Lobby. Turnstiles, a guard, and winter on the other side of the glass. */
function* lobby(): Bake<Floor> {
  const guard = person({ coat: "navy", hat: "cap", hatTone: "navy", skin: "b", asleep: true }), walker = [0, 1].map((st) => figure(16, 26, (c) => {
    r(c, 6 - st, 19, 2, 5, P.steel1); r(c, 9 + st, 19, 2, 5, P.steel1); r(c, 5, 11, 7, 9, P.maroon); r(c, 5, 11, 1, 9, P.red); r(c, 2, 11, 4, 7, P.green1); r(c, 2, 11, 4, 1, P.green2); r(c, 5, 10, 7, 2, P.cream); r(c, 2 + st, 9, 4, 2, P.cream);
    r(c, 5, 5, 7, 5, SKIN.a[1]); r(c, 10, 6, 1, 2, P.ink); r(c, 4, 2, 8, 4, P.yellow); r(c, 4, 5, 9, 1, P.brass3); r(c, 7, 1, 2, 1, P.cream);
  })), sq = squirrel();
  const front = (c: Ctx) => {
    // Wooden entrance gates with glass leaves, and a reader that has seen your ID before.
    for (const x of [16, 46, 76, 106]) {
      if (x < 106) { r(c, x + 13, 91, 8, 17, P.blue3); r(c, x + 14, 92, 2, 15, P.ice); r(c, x + 22, 91, 7, 17, P.blue3); r(c, x + 23, 92, 2, 15, P.ice); r(c, x + 13, 91, 8, 1, P.white); r(c, x + 22, 91, 7, 1, P.white); }
      r(c, x - 1, 84, 15, 34, P.ink); r(c, x, 87, 13, 30, P.wood3); r(c, x, 87, 3, 30, P.wood4); r(c, x + 10, 87, 3, 30, P.wood2); r(c, x + 5, 100, 1, 14, P.wood2); r(c, x + 7, 93, 1, 9, P.wood2);
      r(c, x, 85, 13, 3, P.steel4); r(c, x, 85, 13, 1, P.steel5); r(c, x + 4, 90, 6, 7, P.steel0); r(c, x + 5, 91, 4, 3, P.green2); r(c, x, 113, 13, 4, P.wood1);
    }
    // Guard desk.
    grain(c, 128, 97, 40, 26, P.wood2, P.wood1, P.wood3, 4, false); r(c, 126, 93, 42, 4, P.wood4); r(c, 126, 96, 42, 1, P.wood1); r(c, 126, 123, 42, 1, P.ink);
    r(c, 128, 101, 1, 20, P.wood4); r(c, 154, 82, 12, 9, P.steel0); r(c, 155, 83, 10, 7, P.blue2); r(c, 155, 83, 4, 2, P.blue3); r(c, 158, 91, 4, 2, P.steel1);
    r(c, 131, 88, 5, 5, P.cream); r(c, 131, 88, 5, 1, P.wood1); r(c, 136, 89, 2, 2, P.cream);
    mid(c, "ID PLEASE", 148, 106, P.sand);
    // Wet floor board, and the reason for it.
    poly(c, [[7, 124], [13, 101], [20, 101], [24, 124]], P.ink); poly(c, [[9, 123], [14, 102], [19, 102], [22, 123]], P.yellow); r(c, 14, 106, 5, 6, P.ink); r(c, 15, 107, 3, 3, P.yellow); r(c, 13, 115, 7, 1, P.brass1); r(c, 12, 118, 9, 1, P.brass1);
  };
  const desk = bake(front);
  const img = yield* slow(function* (c) {
    yield; // Across 57th Street: Cobb Gate in the snow, with Hull Court on either side of it.
    bands(c, 0, 14, VW, 60, [P.blue1, P.blue2, P.blue3, P.ice], 4);
    const far = mix(P.blue2, P.blue1, 0.4), farHi = mix(P.blue3, P.blue2, 0.5);
    for (const [x, w, y] of [[18, 38, 48], [112, 40, 46]]) {
      r(c, x, y, w, 36, far); poly(c, [[x - 2, y], [x + 7, y - 13], [x + w - 7, y - 13], [x + w + 2, y]], farHi); r(c, x + 6, y - 14, w - 12, 2, P.white); for (const g of [x + 6, x + w - 18]) { poly(c, [[g, y], [g + 6, y - 9], [g + 12, y]], far); r(c, g + 5, y - 5, 2, 3, P.yellow); }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) r(c, x + 3 + i * 6, y + 5 + j * 11, 3, 6, hash(i + x, j) > 0.5 ? P.yellow : P.navy);
    }
    yield; // The gate: a steep gable, two stout piers, one pointed arch.
    r(c, 63, 42, 42, 36, P.stone3); r(c, 63, 42, 42, 1, P.sand); poly(c, [[64, 43], [84, 17], [104, 43]], P.stone3); poly(c, [[84, 17], [104, 43], [96, 43]], P.stone2);
    for (let i = 0; i < 6; i++) { r(c, 66 + i * 3, 38 - i * 4, 3, 2, P.white); r(c, 100 - i * 3, 38 - i * 4, 3, 2, P.cream); }
    for (const x of [58, 101]) { r(c, x, 32, 9, 46, P.sand); r(c, x + 6, 32, 3, 46, P.stone2); r(c, x, 32, 1, 46, P.cream); poly(c, [[x - 1, 33], [x + 4.5, 22], [x + 10, 33]], P.stone2); poly(c, [[x - 1, 33], [x + 4, 22], [x + 4, 33]], P.stone3); r(c, x + 4, 19, 1, 4, P.stone1); r(c, x - 1, 32, 11, 2, P.white); for (const y of [44, 57, 68]) r(c, x, y, 9, 1, P.stone1); r(c, x + 3, 48, 2, 6, P.stone1); }
    const arch = (g: number, top: number, col: string) => { for (let y = top; y < 78; y++) { const k = Math.min(1, (y - top + 1) / 13), e = Math.round((14 - g) * Math.sqrt(1 - (1 - k) ** 2)); r(c, 84 - e, y, e * 2, 1, col); } };
    arch(0, 45, P.stone1); arch(2, 48, P.sand); arch(4, 51, P.navy); for (let y = 58; y < 78; y++) { const e = Math.min(9, Math.round((y - 56) * 1.6)); r(c, 84 - e, y, e * 2, 1, y < 66 ? P.blue2 : y < 72 ? P.blue3 : P.white); } r(c, 82, 60, 1, 12, P.plum); line(c, 82, 65, 86, 60, P.plum);
    oval(c, 84, 36, 4, 4, P.stone1); oval(c, 84, 36, 2.6, 2.6, P.brass3); r(c, 83, 33, 1, 6, P.stone1); r(c, 81, 35, 6, 1, P.stone1);
    yield; // First-years cling to the bottom, fourth-years have the view.
    const imp = (x: number, y: number, f: number) => { r(c, x, y, 4, 4, P.plum); r(c, x + (f > 0 ? 3 : -1), y - 2, 3, 3, P.plum); r(c, x + (f > 0 ? 0 : 3), y - 2, 1, 2, P.plum); };
    imp(64, 38, 1); imp(100, 38, -1); imp(70, 29, 1); imp(94, 29, -1); r(c, 82, 12, 5, 6, P.plum); r(c, 80, 11, 3, 4, P.plum); r(c, 87, 10, 3, 5, P.plum); r(c, 85, 9, 2, 4, P.plum);
    r(c, 20, 72, 130, 10, P.white); for (const [x, w] of [[30, 13], [50, 9], [118, 12], [140, 12]]) oval(c, x, 73, w, 4, P.white); dots(c, 20, 75, 130, 7, P.ice, (_, y) => y / 9); poly(c, [[78, 73], [90, 73], [98, 82], [70, 82]], P.ice);
    const elm = (x: number, y: number, h: number, s: number) => { r(c, x, y - h, 2, h, P.plum); for (let i = 0; i < 9; i++) { const a = y - h * (0.35 + i * 0.08), d = i % 2 ? 1 : -1, l = 6 + hash(i, s) * 8; line(c, x, a, x + d * l, a - l * 0.8, P.plum); line(c, x + d * l * 0.6, a - l * 0.5, x + d * l * 0.7, a - l * 1.1, P.plum); } };
    elm(30, 74, 44, 1); elm(134, 74, 46, 5);
    yield; // A lamp post, and a bicycle nobody is coming back for.
    r(c, 48, 46, 2, 28, P.ink); r(c, 46, 40, 6, 7, P.ink); r(c, 47, 41, 4, 5, P.yellow); r(c, 46, 39, 6, 1, P.white);
    ring(c, 114, 73, 4, P.maroon); ring(c, 125, 73, 4, P.maroon); line(c, 114, 73, 119, 68, P.maroon); line(c, 119, 68, 125, 73, P.maroon); r(c, 117, 66, 4, 1, P.ink); r(c, 116, 65, 6, 1, P.white); oval(c, 119, 77, 13, 4, P.white);
    yield; // Mullions.
    for (const x of [18, 40, 62, 106, 128, 150]) { r(c, x, 14, 3, 68, P.steel0); r(c, x, 14, 1, 68, P.steel2); }
    r(c, 18, 80, 134, 3, P.steel0); r(c, 18, 80, 134, 1, P.steel3);
    yield; // Waffle ceiling.
    poly(c, [[0, 0], [VW, 0], [150, 15], [18, 15]], P.stone2);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
      const a = [0, 6, 11][j], b = [5, 10, 14][j], f = (X: number, y: number) => 84 + (X - 84) * (1 - y * 0.0143);
      const X0 = i * 24 + 3, X1 = X0 + 18; poly(c, [[f(X0, a), a], [f(X1, a), a], [f(X1, b), b], [f(X0, b), b]], P.stone1); r(c, f(X0, a), a, f(X1, a) - f(X0, a), 1, P.plum);
      if ((i + j) % 2 === 0) r(c, f(X0 + 6, b), b - 3, 6, 2, P.cream);
    }
    yield; // Floor with the window lying across it.
    r(c, 0, 83, VW, 49, P.stone3); planks(c, 83, 84, 60, 9, P.stone2); for (const y of [87, 93, 102, 115]) r(c, 0, y, VW, 1, P.stone2);
    for (let i = 0; i < 6; i++) { const x = 24 + i * 22, w = 15; dots(c, 0, 83, VW, 36, P.ice, (X, y) => { const s = 1 + y * 0.018, a = 84 + (x - 84) * s, b = 84 + (x + w - 84) * s; return X > a && X < b ? 0.85 - y / 42 : 0; }); }
    yield; // Rib-faced concrete columns, the Reg's own corduroy.
    for (const [x, w] of [[0, 19], [149, 19]]) { r(c, x, 0, w, 100, P.stone3); for (let i = 0; i < w; i += 3) { r(c, x + i, 0, 1, 100, P.stone1); r(c, x + i + 1, 0, 1, 100, P.sand); } if (x) r(c, x, 0, 2, 100, P.stone1); r(c, x + (x ? 12 : 14), 0, 5, 100, P.stone2); for (let i = 0; i < 26; i++) r(c, x + Math.floor(hash(i, x) * w), Math.floor(hash(i, x + 1) * 96), 2, 1, P.stone2); r(c, x, 98, w, 3, P.stone1); }
    yield; // Overhead sign.
    r(c, 45, 0, 79, 11, P.ink); r(c, 46, 0, 77, 10, P.maroon); r(c, 46, 9, 77, 1, P.wine); mid(c, "EXIT (OPTIONAL)", 84.5, 3, P.cream);
    put(c, guard, 144, 124); c.drawImage(desk.img, 0, 0);
  }); yield;
  return { img, spill: [P.ice, P.blue3], label: "1", live: (c, t) => {
    for (let i = 0; i < 46; i++) { const x = Math.floor(21 + ((hash(i, 2) * 128 + t * (3 + hash(i, 4) * 4)) % 128)), y = Math.floor(16 + ((hash(i, 3) * 62 + t * (9 + hash(i, 5) * 8)) % 62)); if (((x - 18) % 22 > 2 || (x > 80 && x < 90)) ) r(c, x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, P.white); }
    const w = (t * 11 + 40) % 260; if (w < 120) { c.save(); c.beginPath(); for (const [x, e] of [[21, 19], [43, 19], [65, 41], [109, 19], [131, 19]]) c.rect(x, 34, e, 46); c.clip(); c.drawImage(walker[Math.floor(t * 4) % 2].img, Math.round(18 + w), 54); c.restore(); }
    zz(c, 152, 74, t); for (const x of [16, 46, 76, 106]) r(c, x + 5, 91, 4, 3, Math.floor(t * 0.8 + x) % 5 ? P.green2 : P.yellow);
    if (t % 17 > 11) { const k = t % 17 - 11; put(c, sq, 172 - Math.min(k * 30, 52), 130 - (k < 1.7 ? Math.floor(t * 9) % 2 : 0), true); }
  } };
}

/* Ex Libris. */
function* cafe(): Bake<Floor> {
  const barista = person({ coat: "white", apron: P.maroon, skin: "c", hair: P.ink, glasses: true }), line1 = person({ view: "back", coat: "green", pack: "maroon", hair: P.wood1, longHair: true }), nap = person({ coat: "sand", hair: P.wood3, asleep: true });
  const counter = bake((c) => {
    grain(c, 0, 82, VW, 36, P.wood2, P.wood1, P.wood3, 12); for (let x = 0; x < VW; x += 12) { r(c, x, 82, 1, 36, P.wood0); r(c, x + 1, 82, 1, 36, P.wood3); }
    r(c, 0, 76, VW, 6, P.sand); r(c, 0, 76, VW, 1, P.cream); r(c, 0, 81, VW, 1, P.wood1); r(c, 0, 82, VW, 2, P.wood0); r(c, 0, 115, VW, 3, P.wood0);
    // Pastry case.
    r(c, 8, 50, 50, 27, P.steel0); r(c, 9, 51, 48, 25, P.brass3); r(c, 9, 62, 48, 1, P.steel2); r(c, 9, 74, 48, 2, P.steel2);
    for (let i = 0; i < 4; i++) { oval(c, 15 + i * 12, 59, 4, 3, P.brass1); r(c, 12 + i * 12, 57, 2, 1, P.brass2); r(c, 15 + i * 12, 56, 1, 4, P.wood3); r(c, 18 + i * 12, 57, 1, 3, P.wood3); }
    for (let i = 0; i < 4; i++) { r(c, 12 + i * 12, 69, 6, 5, i % 2 ? P.maroon : P.wood1); oval(c, 15 + i * 12, 68, 4.5, 3, i % 2 ? P.rose : P.wood3); r(c, 13 + i * 12, 66, 2, 1, P.cream); }
    for (let i = 0; i < 22; i++) { r(c, 46 - i, 51 + i, 2, 1, P.cream); } r(c, 8, 49, 50, 2, P.steel4);
    // Till.
    r(c, 64, 64, 14, 12, P.steel1); r(c, 65, 65, 12, 7, P.blue1); text(c, "4", 67, 66, P.brass3); text(c, "00", 70, 66, P.brass3); r(c, 62, 73, 18, 3, P.steel0);
    // Espresso machine, polished more often than the books.
    r(c, 112, 47, 44, 30, P.ink); r(c, 113, 48, 42, 11, P.steel4); r(c, 113, 48, 42, 2, P.steel5); r(c, 113, 56, 42, 3, P.steel2); r(c, 113, 59, 42, 12, P.steel1); r(c, 113, 71, 42, 5, P.steel3); r(c, 113, 71, 42, 1, P.steel5);
    for (const x of [118, 132, 146]) { r(c, x, 59, 6, 3, P.ink); r(c, x + 5, 60, 5, 1, P.wood1); r(c, x, 66, 5, 5, P.cream); r(c, x + 5, 67, 1, 2, P.cream); }
    for (let i = 0; i < 5; i++) r(c, 118 + i * 6, 52, 2, 2, i === 1 ? P.red : P.steel0); r(c, 148, 51, 4, 4, P.cream); r(c, 150, 51, 1, 2, P.red);
    for (let i = 0; i < 5; i++) { r(c, 114 + i * 8, 43, 6, 4, i === 3 ? P.maroon : P.cream); r(c, 114 + i * 8, 46, 6, 1, P.tan); }
    // Tip jar.
    r(c, 99, 65, 9, 11, P.ice); r(c, 100, 70, 7, 6, P.green2); r(c, 99, 65, 9, 1, P.steel3); r(c, 101, 68, 3, 1, P.brass2);
  });
  const lamp = (c: Ctx, x: number, y: number) => { r(c, x, 0, 1, y, P.ink); poly(c, [[x - 2, y], [x + 3, y], [x + 9, y + 8], [x - 8, y + 8]], P.maroon); r(c, x - 2, y, 2, 8, P.red); r(c, x - 7, y + 8, 15, 2, P.yellow); };
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, 78, P.wood3); for (let y = 0; y < 78; y += 7) { r(c, 0, y, VW, 1, P.wood2); r(c, 0, y + 1, VW, 1, P.wood4); for (let i = 0; i < 6; i++) r(c, Math.floor(hash(i, y) * VW), y + 3, 14, 1, P.wood2); }
    dots(c, 0, 44, VW, 34, P.wood2, (_, y) => y / 40);
    text(c, "EX LIBRIS", 50, 8, P.wood0, 2); text(c, "EX LIBRIS", 49, 6, P.cream, 2);
    yield; // Menu board, chalk.
    r(c, 34, 21, 64, 27, P.wood0); r(c, 35, 22, 62, 25, P.wood4); r(c, 37, 24, 58, 21, P.green0); text(c, "COFFEE", 40, 26, P.cream); text(c, "MORE COFFEE", 40, 32, P.cream); text(c, "DECAF: WHY", 40, 38, P.steel3); for (const y of [26, 32]) r(c, 88, y + 2, 4, 1, P.steel4);
    yield; // Shelf of mugs and beans.
    for (const y of [28, 42]) { r(c, 106, y, 58, 3, P.wood1); r(c, 106, y, 58, 1, P.wood4); }
    for (let i = 0; i < 6; i++) { const k = [P.cream, P.maroon, P.blue2, P.cream, P.green1, P.yellow][i]; r(c, 109 + i * 9, 22, 6, 6, k); r(c, 115 + i * 9, 23, 1, 3, k); r(c, 109 + i * 9, 22, 1, 6, P.white); }
    yield; // Pool of lamplight on the wall.
    for (const x of [18, 152]) dots(c, x - 18, 12, 36, 40, P.wood4, (a, y) => Math.max(0, 0.8 - Math.hypot(a - 18, y * 0.7) / 20));
    r(c, 0, 118, VW, 14, P.maroon); for (let y = 0; y < 2; y++) for (let x = 0; x < 12; x++) if ((x + y) % 2) { const f = (X: number, Y: number) => 84 + (X - 84) * (1 + Y * 0.02); poly(c, [[f(x * 14, y * 7), 118 + y * 7], [f(x * 14 + 14, y * 7), 118 + y * 7], [f(x * 14 + 14, y * 7 + 7), 125 + y * 7], [f(x * 14, y * 7 + 7), 125 + y * 7]], P.sand); }
    put(c, barista, 88, 98); c.drawImage(counter.img, 0, 0);
    yield; // Somebody's two-top.
    put(c, nap, 146, 128); r(c, 124, 108, 44, 3, P.sand); r(c, 124, 111, 44, 2, P.wood1); r(c, 144, 113, 3, 17, P.steel0); r(c, 137, 129, 17, 2, P.steel0); r(c, 128, 100, 14, 8, P.steel3); r(c, 129, 101, 12, 6, P.steel2); r(c, 126, 107, 18, 1, P.steel1); r(c, 156, 102, 5, 6, P.cream); r(c, 156, 102, 5, 1, P.wood1); r(c, 156, 104, 5, 2, P.maroon);
    put(c, line1, 40, 131);
    lamp(c, 18, 14); lamp(c, 152, 9);
  }); yield;
  return { img, spill: [P.brass3, P.wood4], label: "EX", live: (c, t) => {
    steam(c, 120, 58, t, 7, 24, 5); steam(c, 158, 101, t + 3, 4, 13, -2, P.cream); zz(c, 153, 80, t);
    const k = t % 9; if (k > 7) { r(c, 92, 68, 6, 1, P.cream); r(c, 92, 69, 6, 7, P.cream); r(c, 92, 71, 6, 3, P.maroon); }
  } };
}

/* A-Level. */
function* alevel(): Bake<Floor> {
  const A = person({ coat: "maroon", asleep: true, hair: P.wood1 }), B = person({ coat: "blue", glasses: true, hair: P.ink, skin: "b" }), C = person({ coat: "yellow", hair: P.wood3, longHair: true }), D = person({ coat: "green", hat: "beanie", hatTone: "blue", skin: "c", asleep: true }), E = person({ coat: "grey", hair: P.ink });
  const laptop = (c: Ctx, x: number, y: number) => { r(c, x, y - 9, 16, 9, P.steel0); r(c, x + 1, y - 8, 14, 7, P.steel2); r(c, x + 1, y - 8, 14, 1, P.steel4); r(c, x + 7, y - 5, 2, 2, P.steel5); r(c, x - 1, y, 18, 1, P.steel1); };
  const books = (c: Ctx, x: number, y: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const k = [P.maroon, P.blue2, P.green1, P.brass2, P.cream][Math.floor(hash(i, s) * 5)], w = 13 + Math.floor(hash(i, s + 1) * 5), o = Math.floor(hash(i, s + 2) * 3); r(c, x + o, y - 4 - i * 4, w, 4, k); r(c, x + o, y - 1 - i * 4, w, 1, P.plum); r(c, x + o + w - 2, y - 3 - i * 4, 2, 2, P.cream); } };
  const tube = (c: Ctx, i: number, on: boolean) => { const y = [2, 11, 18][i], h = [6, 4, 2][i], s = [1, 0.72, 0.5][i]; for (const X of [-42, 42]) { const w = 36 * s; r(c, 84 + X * s - w / 2, y, w, h, on ? P.white : P.stone2); r(c, 84 + X * s - w / 2, y + h, w, 1, P.stone1); } };
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, 26, P.stone3); for (let i = -6; i < 7; i++) line(c, 84 + i * 14, 25, 84 + i * 28, 0, P.stone2); for (const y of [9, 17, 22]) r(c, 0, y, VW, 1, P.stone2);
    for (let i = 0; i < 3; i++) tube(c, i, true);
    r(c, 0, 25, VW, 53, P.steel4); r(c, 0, 25, VW, 2, P.stone1); dots(c, 0, 27, VW, 20, P.steel5, (_, y) => 0.7 - y / 26); r(c, 0, 62, VW, 16, P.stone2); r(c, 0, 61, VW, 1, P.stone1); r(c, 0, 62, VW, 1, P.stone3);
    yield; // The walls are whiteboards down here. Everyone has proved something.
    r(c, 54, 29, VW - 54, 32, P.white); r(c, 54, 29, VW - 54, 1, P.steel2); r(c, 53, 29, 1, 33, P.steel2); r(c, 54, 59, VW - 54, 2, P.steel3); r(c, 111, 30, 1, 29, P.steel4); dots(c, 84, 40, 24, 9, P.ice, 0.5);
    text(c, "P(SLEEP)=0", 58, 33, P.blue1); text(c, "QED", 95, 50, P.red); r(c, 94, 56, 14, 1, P.red); r(c, 59, 41, 1, 15, P.green1); r(c, 59, 55, 31, 1, P.green1); line(c, 60, 44, 66, 50, P.green1); line(c, 66, 50, 74, 47, P.green1); line(c, 74, 47, 88, 54, P.green1); text(c, "GPA", 74, 41, P.green1);
    text(c, "DO NOT", 115, 33, P.red); text(c, "ERASE", 115, 40, P.red); text(c, "SINCE 08", 115, 49, P.blue1); r(c, 122, 58, 9, 2, P.wood2); r(c, 133, 58, 6, 1, P.red);
    yield; // Clock.
    oval(c, 158, 41, 7, 7, P.ink); oval(c, 158, 41, 6, 6, P.cream); line(c, 158, 41, 161, 43, P.ink); line(c, 158, 41, 155, 45, P.maroon);
    yield; // Vending machines.
    const vend = (x: number, k: readonly string[], items: string[]) => { r(c, x, 34, 22, 50, P.ink); r(c, x + 1, 35, 20, 48, k[1]); r(c, x + 1, 35, 2, 48, k[0]); r(c, x + 3, 38, 12, 32, P.navy); for (let j = 0; j < 4; j++) { for (let i = 0; i < 3; i++) r(c, x + 4 + i * 4, 39 + j * 8, 3, 5, items[(i * 2 + j) % items.length]); r(c, x + 3, 44 + j * 8, 12, 1, P.steel3); } r(c, x + 17, 42, 3, 8, P.ink); r(c, x + 17, 43, 2, 2, P.green2); r(c, x + 5, 74, 10, 5, P.ink); };
    vend(4, COAT.maroon, [P.yellow, P.orange, P.cream, P.green2]); vend(28, COAT.navy, [P.red, P.white, P.blue3, P.yellow]);
    r(c, 30, 52, 15, 6, P.cream); text(c, "OUT", 32, 53, P.red);
    yield; // Carpet.
    r(c, 0, 78, VW, 54, P.wine); for (let y = 0; y < 54; y += 3) for (let x = 0; x < VW; x += 6) if (hash(x, y) > 0.55) r(c, x + ((y / 3) % 2) * 3, 78 + y, 2, 1, hash(y, x) > 0.5 ? P.maroon : P.plum);
    yield; // Back table.
    put(c, E, 72, 104); put(c, D, 116, 108); dots(c, 46, 100, 92, 3, P.ink, 0.6); r(c, 46, 87, 92, 4, P.wood4); r(c, 46, 87, 92, 1, P.sand); r(c, 46, 91, 92, 2, P.wood1); r(c, 49, 93, 2, 9, P.steel0); r(c, 133, 93, 2, 9, P.steel0); laptop(c, 64, 87); books(c, 90, 87, 4, 3); r(c, 128, 81, 4, 6, P.cream); r(c, 128, 83, 4, 2, P.maroon);
    yield; // Front table.
    put(c, A, 34, 128); put(c, B, 84, 124); put(c, C, 132, 124); dots(c, 6, 126, 158, 4, P.ink, 0.6);
    r(c, 4, 106, 160, 5, P.wood4); r(c, 4, 106, 160, 1, P.sand); r(c, 4, 111, 160, 3, P.wood1); r(c, 9, 114, 3, 16, P.steel0); r(c, 156, 114, 3, 16, P.steel0);
    books(c, 52, 106, 5, 9); laptop(c, 76, 106); books(c, 142, 106, 2, 21); r(c, 122, 101, 16, 5, P.white); r(c, 123, 102, 14, 1, P.steel4); r(c, 123, 104, 11, 1, P.steel4);
    yield; // One student has gone down on the reading.
    r(c, 22, 102, 26, 4, P.cream); r(c, 34, 102, 1, 4, P.tan); r(c, 21, 99, 9, 6, P.maroon); r(c, 40, 100, 8, 5, P.wine);
    yield; // Coffee tower.
    for (let i = 0; i < 6; i++) { r(c, 107 + (i % 2), 101 - i * 5, 6, 5, P.cream); r(c, 107 + (i % 2), 102 - i * 5, 6, 2, P.green1); } r(c, 107, 75, 6, 1, P.wood1);
    yield; // Backpack in the aisle.
    r(c, 98, 117, 14, 13, P.ink); r(c, 99, 116, 12, 13, P.blue1); r(c, 99, 116, 3, 13, P.blue2); r(c, 101, 122, 8, 6, P.navy); r(c, 101, 122, 8, 1, P.blue3); r(c, 103, 114, 4, 2, P.ink);
  }); yield;
  return { img, spill: [P.steel5, P.steel4], label: "A", live: (c, t) => {
    zz(c, 40, 78, t); zz(c, 122, 64, t + 1.7); if (t % 13 > 11.6) tube(c, 1, false);
    for (let i = 0; i < 3; i++) if (Math.floor(t * 6 + i * 1.7) % 3 === 0) r(c, 80 + i * 4, 95 - ((t * 7 + i) % 3), 1, 1, P.ice);
    r(c, 21, 43, 2, 2, Math.floor(t) % 2 ? P.green2 : P.green0); if (t % 21 > 16) { const k = Math.min(1, (t % 21) - 16); r(c, 9, 75 + Math.floor(k * 1), 5, 3, P.orange); }
  } };
}

/* B-Level: the shelves roll. */
const SPINES = [P.maroon, P.wine, P.red, P.blue1, P.blue2, P.green1, P.green0, P.brass1, P.wood2, P.wood3, P.sand, P.cream, P.steel2, P.plum];
function* blevel(): Bake<Floor> {
  const end = (range: string, sub: string, seed: number) => figure(34, 96, (c) => {
    r(c, 1, 1, 32, 94, P.green1); r(c, 1, 1, 3, 94, P.green2); r(c, 28, 1, 5, 94, P.green0); r(c, 1, 1, 32, 2, P.green2); r(c, 5, 7, 22, 34, P.green0); r(c, 6, 8, 21, 33, P.green1); r(c, 5, 48, 22, 38, P.green0); r(c, 6, 49, 21, 37, P.green1);
    r(c, 6, 10, 21, 15, P.brass1); r(c, 7, 11, 19, 13, P.cream); mid(c, range, 17, 12, P.ink); mid(c, sub, 17, 18, P.maroon);
    if (seed === 2) { r(c, 9, 29, 14, 9, P.yellow); r(c, 11, 31, 10, 1, P.wood1); r(c, 11, 34, 7, 1, P.wood1); } if (seed === 3) { text(c, "HI", 10, 31, P.green2); }
    r(c, 1, 89, 32, 6, P.steel0); r(c, 4, 92, 6, 3, P.steel3); r(c, 24, 92, 6, 3, P.steel3);
    for (let i = 0; i < 12; i++) r(c, 3 + Math.floor(hash(i, seed) * 26), 5 + Math.floor(hash(i, seed + 9) * 80), 2, 1, P.green0);
  });
  const ends = [end("BX", "1700", 1), end("DK", "268", 2), end("PG", "3476", 3), end("QA", "9.54", 4)];
  // Push-button panels. The real shelves are motorised; the lamp is on while one rolls.
  const pads = [false, true].map((on) => figure(20, 22, (c) => {
    r(c, 1, 1, 18, 20, P.steel4); r(c, 1, 1, 18, 1, P.steel5); r(c, 1, 19, 18, 2, P.steel2); r(c, 4, 4, 12, 4, on ? P.yellow : P.steel0);
    for (const x of [3, 11]) { r(c, x, 11, 6, 6, P.ink); r(c, x + 1, 11, 4, 5, x === 3 ? P.green2 : P.red); }
  }));
  const reader = person({ coat: "sand", skin: "a", hair: P.wood1, longHair: true, glasses: true }), alarm = person({ coat: "sand", skin: "a", hair: P.wood1, longHair: true, glasses: true, arm: "up" });
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, VH, P.ink); r(c, 0, 0, VW, 18, P.plum);
    yield; // Ducts and one tube.
    r(c, 0, 3, VW, 7, P.steel1); r(c, 0, 3, VW, 2, P.steel2); r(c, 0, 9, VW, 1, P.steel0); for (let x = 9; x < VW; x += 26) { r(c, x, 2, 2, 9, P.steel3); r(c, x + 2, 2, 1, 9, P.steel0); }
    r(c, 0, 12, VW, 2, P.brass1); r(c, 0, 13, VW, 1, P.brass0);
    yield; // The open aisle, books all the way down.
    yield* recede(c, 46, 124, 84, 60, 40, 10, 122, (z, y, s) => {
      const row = Math.floor((y - 12) / 18), yy = (y - 12) - row * 18; if (y < 12) return P.steel0;
      const n = Math.floor(z * 26), dark = clamp((z - 1.1) * 0.24, 0, 0.85), hh = 5 + hash(n, row) * 5;
      let k: string; if (yy > 15) k = P.green1; else if (yy < hh - 1 || hash(n, row + 40) > 0.94) k = P.plum; else k = SPINES[Math.floor(hash(n, row + 7) * SPINES.length)];
      if (yy > hh + 2 && yy < hh + 4 && hash(n, row + 90) > 0.5) k = P.sand;
      return dark ? mix(k, P.ink, Math.round(dark * 6) / 6) : s > 0 ? k : null;
    });
    r(c, 76, 48, 16, 28, P.ink); poly(c, [[76, 74], [92, 74], [124, 123], [44, 123]], P.stone1); poly(c, [[79, 78], [89, 78], [106, 118], [62, 118]], P.stone2); dots(c, 60, 84, 48, 34, P.stone3, (x, y) => Math.max(0, 0.95 - Math.hypot(x - 24, (y - 22) * 1.4) / 24));
    r(c, 73, 28, 22, 2, P.yellow); r(c, 73, 30, 22, 1, P.brass1); r(c, 78, 38, 12, 1, P.brass2);
    yield; // Floor and rails.
    r(c, 0, 116, VW, 16, P.stone1); dots(c, 0, 116, VW, 16, P.stone2, (_, y) => y / 18); for (const y of [119, 127]) { r(c, 0, y, VW, 2, P.steel3); r(c, 0, y, VW, 1, P.steel5); r(c, 0, y + 2, VW, 1, P.ink); }
  }); yield;
  return { img, spill: [P.sand, P.stone2], label: "B", live: (c, t, calm) => {
    const creep = calm ? 0 : Math.max(0, Math.sin(t * 0.5 - 1.1)) * 15, scared = creep > 9;
    if (t % 7 < 5.4) { r(c, 81, 58, 2, 2, P.yellow); r(c, 86, 58, 2, 2, P.yellow); }
    put(c, scared ? alarm : reader, 82, 120);
    if (!scared) { r(c, 74, 102, 17, 8, P.ink); r(c, 75, 101, 15, 8, P.maroon); r(c, 82, 101, 1, 8, P.wine); r(c, 77, 103, 4, 1, P.brass3); } else { mid(c, "!", 100, 72, P.yellow, 2); }
    for (let i = 0; i < 3; i++) { r(c, 98 - i, 116 - i * 4, 13, 4, [P.blue2, P.red, P.brass2][i]); r(c, 98 - i, 119 - i * 4, 13, 1, P.ink); }
    c.drawImage(ends[0].img, -10, 24); c.drawImage(ends[1].img, 22, 24); c.drawImage(ends[2].img, Math.round(113 - creep), 24); c.drawImage(ends[3].img, 145, 24);
    const rolling = !calm && creep > 0.3 && creep < 14.6;
    c.drawImage(pads[0].img, -3, 78); c.drawImage(pads[0].img, 29, 78); c.drawImage(pads[rolling ? 1 : 0].img, Math.round(120 - creep), 78); c.drawImage(pads[0].img, 152, 78);
  } };
}

/* Mansueto, the part under the dome. */
function* vault(): Bake<Floor> {
  const cab = figure(46, 34, (c) => {
    r(c, 4, 6, 38, 22, P.orange); r(c, 4, 6, 38, 3, P.yellow); r(c, 4, 24, 38, 4, P.wood2); r(c, 38, 6, 4, 22, P.brass1);
    for (let i = 0; i < 6; i++) poly(c, [[5 + i * 6, 28], [8 + i * 6, 28], [11 + i * 6, 24], [8 + i * 6, 24]], P.ink);
    r(c, 9, 10, 26, 11, P.navy); r(c, 9, 10, 26, 1, P.ink); // face plate
    r(c, 1, 28, 44, 3, P.steel3); r(c, 1, 28, 44, 1, P.steel5); r(c, 10, 2, 3, 4, P.steel2); r(c, 33, 2, 3, 4, P.steel2);
  });
  const bin = figure(34, 17, (c) => { for (let i = 0; i < 10; i++) { const h = 3 + Math.floor(hash(i, 6) * 4); r(c, 2 + i * 3, 8 - h, 3, h + 2, SPINES[Math.floor(hash(i, 8) * 12)]); } r(c, 1, 8, 32, 8, P.steel3); r(c, 1, 8, 32, 1, P.steel5); r(c, 1, 14, 32, 2, P.steel2); r(c, 12, 10, 10, 3, P.cream); r(c, 13, 11, 6, 1, P.ink); });
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, VH, P.navy); dots(c, 60, 30, 48, 70, P.blue1, (x, y) => Math.max(0, 0.9 - Math.hypot((x - 24) / 24, (y - 36) / 36)));
    yield; // Racks of steel bins, fifty feet of them.
    yield* recede(c, 0, VW, 84, 92, 84, -170, 112, (z, y, s) => {
      if (s < 0.17) return null;
      const n = Math.floor(z * 11), f = z * 11 - n, row = Math.floor((y + 170) / 26), yy = (y + 170) - row * 26, d = Math.min(0.8, Math.round((z - 1) * 0.22 * 6) / 6);
      let k: string; if (f < 0.1) k = P.blue1; else if (yy < 2) k = P.blue3; else if (yy < 4) k = P.ink; else {
        const full = hash(n, row) > 0.22, b = yy - 4;
        if (!full) k = b > 19 ? P.steel1 : P.navy; else if (b < 7) k = b < hash(Math.floor(z * 88), row) * 5 ? P.navy : SPINES[Math.floor(hash(Math.floor(z * 88), row + 3) * SPINES.length)]; else k = b < 9 ? P.steel5 : b > 19 ? P.steel1 : f > 0.38 && f < 0.7 && b > 11 && b < 16 ? P.cream : hash(n, row + 9) > 0.5 ? P.steel3 : P.steel2;
      }
      return d > 0 ? mix(k, P.navy, d) : k;
    });
    yield; // Aisle floor and the crane's rail.
    poly(c, [[70, 95], [98, 95], [190, 132], [-22, 132]], P.steel0); dots(c, 20, 104, 128, 28, P.steel1, 0.5); poly(c, [[82, 94], [86, 94], [92, 132], [76, 132]], P.steel1); poly(c, [[83, 94], [84, 94], [83, 132], [79, 132]], P.steel4);
    line(c, 72, 95, 24, 131, P.yellow, 2); line(c, 96, 95, 142, 131, P.yellow, 2);
    yield; // Ceiling lamps going away.
    for (const [y, w] of [[2, 34], [17, 24], [29, 17], [39, 12], [47, 8]]) { r(c, 84 - w / 2, y, w, w > 20 ? 3 : 2, P.ice); r(c, 84 - w / 2, y + (w > 20 ? 3 : 2), w, 1, P.blue2); }
    yield; // The far crane.
    r(c, 78, 40, 2, 56, P.blue3); r(c, 88, 40, 2, 56, P.blue3); r(c, 76, 94, 16, 3, P.blue2);
    yield; // Climate reading, taped where the humans can see it.
    r(c, 6, 98, 27, 18, P.ink); r(c, 7, 99, 25, 16, P.steel1); text(c, "60 F", 11, 101, P.green2); text(c, "30 RH", 9, 108, P.yellow);
  }); yield;
  const mast = bake((c) => { for (const x of [62, 100]) { r(c, x - 1, 0, 7, 118, P.ink); r(c, x, 0, 5, 118, P.brass2); r(c, x, 0, 2, 118, P.yellow); r(c, x + 4, 0, 1, 118, P.brass1); for (let y = 5; y < 116; y += 9) r(c, x + 1, y, 3, 4, P.wood2); } r(c, 54, 114, 60, 10, P.ink); r(c, 55, 115, 58, 7, P.orange); r(c, 55, 115, 58, 2, P.yellow); r(c, 55, 120, 58, 2, P.wood2); for (const x of [59, 102]) { oval(c, x + 4, 123, 5, 5, P.ink); oval(c, x + 4, 123, 3, 3, P.steel3); r(c, x + 3, 122, 2, 2, P.steel5); } });
  return { img, spill: [P.blue3, P.blue2], label: "V", live: (c, t) => {
    const fy = 52 + Math.round(Math.sin(t * 0.8 + 2) * 12); r(c, 79, fy, 10, 7, P.orange); r(c, 79, fy, 10, 1, P.yellow); r(c, 81, fy + 3, 2, 2, P.ice); r(c, 85, fy + 3, 2, 2, P.ice);
    c.drawImage(mast.img, 0, 0);
    const y = Math.round(58 + Math.sin(t * 0.55) * 22), look = Math.round(Math.sin(t * 0.9) * 3);
    r(c, 83, 0, 1, y, P.steel4); r(c, 86, 0, 1, y, P.steel2); c.drawImage(bin.img, 67, y - 15); c.drawImage(cab.img, 61, y - 2);
    const blink = t % 4.3 < 0.16; for (const x of [77, 88]) r(c, x + look, y + (blink ? 13 : 11), 4, blink ? 1 : 5, P.ice); r(c, 81 + look, y + 17, 7, 1, P.green2);
    r(c, 71, y + 1, 3, 3, Math.floor(t * 1.4) % 2 ? P.red : P.wine);
  } };
}

/* Steam tunnels. */
function* tunnels(): Bake<Floor> {
  const vx = 96, vy = 62, sq = squirrel();
  const pipe = (c: Ctx, x: number, y: number, rad: number, tone: readonly string[], end = 0.12) => { // x,y at the near end, relative to the vanishing point
    const n = 240; for (let i = 0; i <= n; i++) { const s = end + ((1.5 - end) * i) / n, X = vx + x * s, Y = vy + y * s, R = Math.max(1, rad * s); const k = s < 0.3 ? 2 : s < 0.5 ? 1 : 0; r(c, X - 1, Y - R, 3, R * 2 + 1, tone[2]); r(c, X - 1, Y - R, 3, R * 1.3, tone[Math.min(2, k + 1)]); if (k < 2) r(c, X - 1, Y - R * 0.7, 3, Math.max(1, R * 0.4), tone[k]); r(c, X, Y + R, 1, 1, P.ink); }
    for (const s of [0.2, 0.28, 0.4, 0.56, 0.78, 1.06]) { const X = vx + x * s, Y = vy + y * s, R = rad * s + 1; r(c, X - 1, Y - R, Math.max(2, 5 * s), R * 2 + 1, tone[2]); r(c, X - 1, Y - R, 1, R * 2, tone[0]); }
  };
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, VH, P.wood1);
    yield; // Brick lining: each pixel looks up its course from its place on the wall.
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      if (x === 0 && y % 4 === 3) yield; const dx = x + 0.5 - vx, dy = y + 0.5 - vy; const wall = Math.abs(dx) / 100, s0 = Math.max(wall, dy / 66), s = Math.max(s0, dy < 0 ? solve(dx, dy) : 0);
      if (s < 0.11) { r(c, x, y, 1, 1, P.ink); continue; }
      const z = 1 / s, floor = dy / 66 >= s - 0.001; let k: string;
      if (floor) { const u = dx / s; const g = Math.abs(u + 26); k = g < 9 ? ((z * 30) % 1 < 0.5 ? P.ink : P.steel1) : g < 11 ? P.steel2 : (z * 5) % 1 < 0.05 ? P.plum : hash(Math.floor(z * 26), Math.floor(u / 6)) > 0.9 ? P.stone2 : P.stone1; }
      else { const ang = dy / s, course = Math.floor((Math.abs(dx) > 92 * s ? ang : ang * 1 + Math.abs(dx / s) * 0.35) / 5), u = z * 9 + (course % 2) * 0.5, a = u - Math.floor(u), v = (Math.abs(dx) > 92 * s ? ang : ang + Math.abs(dx / s) * 0.35) / 5 - course; const h = hash(Math.floor(u), course); k = a < 0.1 || v < 0.22 ? P.wood0 : h > 0.86 ? P.wood3 : h > 0.4 ? P.wood2 : P.wood1; if (dx > 0 && k === P.wood3) k = P.wood2; }
      const d = clamp((z - 1.5) * 0.12, 0, 0.8), lamp = [0.92, 0.5, 0.29].reduce((m, L) => Math.max(m, 1 - Math.abs(Math.log(s / L)) * 2.2), 0) * (dy < 0 ? 1 : 0.45);
      const q = Math.round((d - Math.max(0, lamp) * 0.3 + (dither(x, y, 0.5) ? 0.04 : -0.04)) * 7) / 7;
      r(c, x, y, 1, 1, q > 0 ? mix(k, P.ink, q) : q < -0.1 ? mix(k, P.orange, 0.25) : k);
    }
    yield; // Something warm at the far end.
    oval(c, vx, vy + 2, 8, 9, P.wood3); oval(c, vx, vy + 3, 5, 7, P.orange); oval(c, vx, vy + 4, 3, 5, P.yellow);
    pipe(c, -90, 20, 13, [P.cream, P.sand, P.tan]); pipe(c, -90, -14, 8, [P.steel4, P.steel3, P.steel2]);
    pipe(c, 88, -20, 5, [P.brass3, P.brass2, P.brass1]); pipe(c, 88, -6, 5, [P.rose, P.red, P.maroon]); pipe(c, 88, 8, 5, [P.steel4, P.steel3, P.steel2]);
    yield; // Caged bulbs.
    for (const s of [0.92, 0.5, 0.29]) { const y = Math.max(5, vy - 70 * s), R = Math.max(2, 6 * s); r(c, vx - R - 1, y - R - 1, R * 2 + 2, 2, P.ink); oval(c, vx, y, R + 1, R + 2, P.ink); oval(c, vx, y, R, R + 1, P.yellow); oval(c, vx - 1, y - 1, R * 0.5, R * 0.6, P.white); if (s > 0.4) r(c, vx - 1, y - R, 1, R * 2, P.ink); }
    yield; // Valve wheel on the big main.
    r(c, 40, 66, 4, 9, P.steel1); ring(c, 42, 62, 9, P.red, 0, Math.PI * 2, 2); line(c, 34, 62, 51, 62, P.red, 2); line(c, 42, 54, 42, 71, P.maroon, 2); r(c, 41, 61, 4, 4, P.brass2);
    yield; // Notices, official and otherwise.
    r(c, 118, 78, 48, 20, P.ink); r(c, 119, 79, 46, 18, P.yellow); mid(c, "STAFF ONLY", 142.5, 81, P.ink); mid(c, "(NOT YOU)", 142.5, 89, P.maroon);
    text(c, "SCAV", 128, 104, P.sand); text(c, "WAS HERE", 128, 111, P.sand);
    yield; // Gauge.
    oval(c, 14, 46, 8, 8, P.ink); oval(c, 14, 46, 6.5, 6.5, P.cream); line(c, 14, 46, 18, 42, P.red); ring(c, 14, 46, 5, P.steel2, Math.PI * 0.8, Math.PI * 2.2);
    yield; // Puddle.
    oval(c, 104, 121, 24, 5, P.navy); oval(c, 104, 120, 21, 3, P.blue1); oval(c, 103, 120, 8, 1.6, P.orange); r(c, 100, 119, 6, 1, P.yellow);
  }); yield;
  function solve(dx: number, dy: number) { // scale at which this pixel sits on the vault
    let a = Math.abs(dx) / 100, b = 3; for (let i = 0; i < 18; i++) { const s = (a + b) / 2, yy = (dy + 18 * s) / (62 * s), xx = dx / (98 * s); if (yy >= 0 ? Math.abs(xx) > 1.02 : xx * xx + yy * yy > 1) a = s; else b = s; } return b;
  }
  return { img, spill: [P.orange, P.wood3], label: "T", live: (c, t) => {
    steam(c, 30, 76, t, 16, 34, 26); steam(c, 124, 60, t + 2, 6, 14, -14);
    const k = (t * 0.7) % 1; if (k < 0.55) r(c, 104, 10 + k * k * 360, 1, 3, P.blue3); else { const s = Math.floor((k - 0.55) * 28); r(c, 104 - s, 119, s * 2, 1, P.blue3); }
    const p = t % 14; if (p > 6 && p < 10.5) { const x = p < 7 ? (p - 6) * 100 : p < 9.4 ? 100 : 100 - (p - 9.4) * 100; put(c, sq, x, 126 - (p < 7 || p > 9.4 ? Math.floor(t * 12) % 2 * 2 : 0), p > 9.4); }
  } };
}

/* The court under the stands, before it was famous. */
const brick = (c: Ctx, x: number, y: number, w: number, h: number, hot = false) => { r(c, x, y, w, h, hot ? P.steel1 : P.steel0); r(c, x, y, w, 1, hot ? P.steel3 : P.steel2); r(c, x, y, 1, h, P.steel1); r(c, x + w - 1, y, 1, h, P.ink); r(c, x, y + h - 1, w, 1, P.ink); };
function* court(): Bake<Floor> {
  const carry = person({ coat: "white", legs: P.steel1, hair: P.plum, view: "side" }), sweep = person({ coat: "wood", hat: "cap", hatTone: "dark", skin: "a", view: "front" }), boss = [person({ coat: "dark", hat: "fedora", hatTone: "wood", tie: true }), person({ coat: "wood", hat: "fedora", hatTone: "dark", tie: true, glasses: true })];
  const img = yield* slow(function* (c) {
    r(c, 0, 0, VW, VH, P.plum);
    yield; // Gallery with an audience.
    r(c, 22, 0, 124, 24, P.wine); put(c, boss[0], 52, 45); put(c, boss[1], 74, 44); put(c, person({ coat: "navy", hair: P.wood1, longHair: true }), 112, 44);
    yield; // Plaster walls.
    r(c, 24, 24, 120, 62, P.cream); poly(c, [[0, 0], [24, 24], [24, 86], [0, 118]], P.sand); poly(c, [[168, 0], [144, 24], [144, 86], [168, 118]], P.tan); r(c, 24, 24, 1, 62, P.tan); r(c, 143, 24, 1, 62, P.stone2);
    dots(c, 24, 24, 120, 14, P.sand, (_, y) => 0.9 - y / 14); dots(c, 24, 62, 120, 24, P.stone3, (x, y) => (y / 26) * (0.5 + hash(Math.floor(x / 9), 5))); dots(c, 0, 80, 24, 38, P.stone2, (_, y) => y / 50);
    yield; // Gallery rail.
    r(c, 20, 21, 128, 4, P.wood2); r(c, 20, 21, 128, 1, P.wood4); for (let x = 26; x < 146; x += 9) r(c, x, 11, 1, 10, P.steel3); r(c, 22, 10, 124, 2, P.steel4);
    yield; // Court lines.
    r(c, 24, 31, 120, 2, P.red); r(c, 24, 58, 120, 2, P.red); r(c, 24, 80, 120, 2, P.red); line(c, 0, 12, 23, 31, P.red, 2); line(c, 145, 31, 167, 12, P.maroon, 2);
    yield; // Maple floor under a coat of graphite.
    r(c, 24, 86, 120, 1, P.wood1); poly(c, [[24, 86], [144, 86], [168, 118], [168, 132], [0, 132], [0, 118]], P.wood4);
    for (let i = -13; i < 14; i++) line(c, 84 + i * 9.4, 87, 84 + i * 16, 132, P.wood3); dots(c, 0, 87, VW, 45, P.steel1, (x, y) => Math.max(0, 0.72 - Math.hypot((x - 116) / 62, (y - 30) / 26) * 0.7) + (hash(x >> 2, y >> 1) > 0.94 ? 0.3 : 0));
    r(c, 83, 88, 2, 28, P.red);
    yield; // Chalk count.
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6 - j; i++) { const x = 32 + i * 9, y = 38 + j * 9; for (let k = 0; k < 4; k++) r(c, x + k * 2, y, 1, 6, P.steel1); line(c, x - 1, y + 5, x + 7, y, P.steel1); }
    text(c, "NO RACQUETS", 94, 40, P.steel1); text(c, "SEE E.F.", 94, 48, P.steel2);
    yield; // Bulbs.
    yield; // Timber on sawhorses.
    for (const x of [6, 46]) { line(c, x, 112, x + 5, 96, P.wood1, 2); line(c, x + 10, 112, x + 5, 96, P.wood1, 2); }
    for (let i = 0; i < 3; i++) { grain(c, 1 + i * 3, 92 - i * 5, 56 - i * 7, 5, P.wood3, P.wood2, P.wood4, i, false); r(c, 1 + i * 3, 92 - i * 5, 56 - i * 7, 1, P.wood4); r(c, 55 - i * 4, 92 - i * 5, 3, 5, P.sand); }
    yield; // Graphite, stacked like it is only graphite.
    for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const w = 13, x = 104 + i * w + (j % 2) * 6 + (j > 4 ? 7 : 0); if (i < 5 - (j > 5 ? 2 : j > 3 ? 1 : 0) && x < VW) brick(c, x, 121 - j * 6, w, 6, (i * 3 + j) % 7 === 0); }
    r(c, 102, 127, 66, 3, P.wood2); r(c, 102, 127, 66, 1, P.wood4);
    for (let i = 0; i < 3; i++) brick(c, 68 + i * 4, 121 - i * 6, 15, 6, i === 1); brick(c, 84, 122, 14, 6);
    yield; // A racquet nobody claimed.
    ring(c, 14, 114, 6, P.wood1, 0, 7, 2); dots(c, 10, 110, 10, 10, P.cream, 0.5); line(c, 19, 119, 28, 127, P.wood1, 2); oval(c, 36, 127, 2, 2, P.ink); r(c, 35, 126, 1, 1, P.steel4);
  }); yield;
  return { img, spill: [P.cream, P.sand], label: "C", live: (c, t) => {
    for (const x of [44, 122]) { const s = Math.round(Math.sin(t * 0.8 + x) * 1.4); line(c, x, 0, x + s, 28, P.ink); r(c, x + s - 3, 28, 7, 2, P.green0); oval(c, x + s + 0.5, 32, 3, 3, P.yellow); r(c, x + s, 31, 1, 1, P.white); }
    const k = (t * 0.16) % 1, go = k < 0.5, u = go ? k * 2 : 2 - k * 2, x = 46 + u * 48; put(c, carry, x, 118 - (Math.floor(t * 6) % 2), !go); if (go) { brick(c, x - 1, 96, 16, 7, true); }
    const b = (t * 0.9) % 1.6; if (b < 1) oval(c, 62 - b * 26, 126 - Math.abs(Math.sin(b * 7)) * 12 * (1 - b), 2, 2, P.ink);
    for (let i = 0; i < 9; i++) { const q = (t * 0.07 + hash(i, 61)) % 1; r(c, 30 + hash(i, 62) * 110 + Math.sin(t + i) * 4, 34 + q * 80, 1, 1, i % 2 ? P.stone2 : P.white); }
  } };
}

/* Chicago Pile-1: black graphite in a square cradle of timber, domed at the top, in the court from one floor up. */
function* pile(): Bake<Floor> {
  const weil = person({ coat: "white", legs: P.steel1, hair: P.plum, view: "side", arm: "out" }), fermi = person({ coat: "grey", hair: P.wood1, view: "back", long: true });
  const crowd = [person({ coat: "dark", hat: "fedora", hatTone: "wood", tie: true }), person({ coat: "navy", hair: P.wood1, longHair: true }), person({ coat: "wood", hair: P.plum, glasses: true, tie: true }), person({ coat: "grey", hat: "fedora", hatTone: "dark", tie: true }), person({ coat: "dark", hair: P.steel4, glasses: true, tie: true })];
  const LAYERS = 12, top = 33, lh = 6, MX = 84, MY = 72, floor = top + LAYERS * lh;
  const half = (j: number) => [17, 27, 34, 39, 42, 44][j] ?? 45; // half width of a layer of graphite
  const heat = (x: number, y: number) => Math.hypot((x - 76) / 45, (y - 71) / 40);
  const core = yield* slow(function* (c) {
    yield; // Timber cradle: square at the bottom, stepping in as it climbs. Long beams, one sawn end each.
    for (let j = 3; j < LAYERS; j++) {
      const y = top + j * lh, out = j < 5 ? 49 : j < 8 ? 55 : 61;
      r(c, MX - out - 1, y - 1, out * 2 + 2, lh + 1, P.ink);
      for (const s of [-1, 1]) { const x = s < 0 ? MX - out : MX + 40, w = out - 40; r(c, x, y, w, lh, P.wood2); r(c, x, y, w, 1, P.brass2); r(c, x, y + lh - 1, w, 1, P.wood0); if (j % 2) { const e = s < 0 ? x : x + w - 6; r(c, e, y, 6, lh - 1, P.sand); r(c, e + 2, y + 2, 2, 1, P.wood3); } }
    }
    for (let j = 0; j < LAYERS; j++) {
      const hw = half(j), y = top + j * lh; r(c, MX - hw - 1, y - 1, hw * 2 + 2, lh + 1, P.ink);
      for (let x = MX - hw - (j % 2) * 6; x < MX + hw; x += 12) {
        const a = Math.max(x, MX - hw), b = Math.min(x + 12, MX + hw), d = heat((a + b) / 2, y + 3), n = d < 0.26 ? 0 : d < 0.44 ? 1 : d < 0.6 ? 2 : d < 0.78 ? 3 : 4; if (b - a < 2) continue;
        r(c, a, y, b - a, lh, [P.white, P.brass3, P.yellow, P.wood2, P.steel0][n]); r(c, a, y, b - a, 1, [P.white, P.white, P.brass3, P.orange, P.steel2][n]); r(c, a, y + lh - 1, b - a, 1, [P.brass3, P.yellow, P.orange, P.plum, P.ink][n]); r(c, b - 1, y, 1, lh, [P.brass3, P.yellow, P.orange, P.plum, P.ink][n]);
        if (n === 4) r(c, a, y, 1, lh - 1, P.steel1); if (n === 3) dots(c, a, y + 1, b - a - 1, lh - 2, P.wood0, 0.5);
        // Uranium, two slugs to a block, every other layer.
        if (j % 2 && n > 1) for (const k of [2, 7]) { const u = x + k; if (u < MX - hw + 1 || u + 2 > MX + hw) continue; r(c, u, y + 2, 2, 2, n === 2 ? P.white : n === 3 ? P.yellow : P.orange); }
      }
    }
    r(c, MX - 17, top - 1, 34, 1, P.white);
  }); yield;
  const frames: Sprite[] = []; for (const f of [0, 1, 2]) { frames.push(yield* slow(function* (c) {
    // Light behind it, in flat fans.
    for (let y = 0; y < floor; y++) { let from = 0, tone = ""; for (let x = 0; x < VW; x++) {
      const dx = x - MX, dy = (y - MY) * 1.12, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), v = 1.5 - d / 82 + (Math.sin(a * 14 + f * 2.1) > 0.3 ? 0.2 : 0);
      const col = v > 1.02 ? P.white : v > 0.84 ? P.cream : v > 0.62 ? P.brass3 : v > 0.42 ? P.yellow : v > 0.26 ? P.brass2 : P.brass1;
      if (col !== tone) { if (x) r(c, from, y, x - from, 1, tone); from = x; tone = col; }
    } r(c, from, y, VW - from, 1, tone); if (y % 8 === 7) yield; }
    // The same gallery as upstairs, the same audience, much quieter.
    r(c, 24, 0, 120, 23, P.wine); r(c, 24, 0, 120, 3, P.plum); c.save(); c.beginPath(); c.rect(24, 0, 120, 23); c.clip(); crowd.forEach((p, i) => put(c, p, 39 + i * 23, 45 + (i % 2))); c.restore();
    for (let x = 28; x < 142; x += 8) r(c, x, 18, 1, 5, P.brass2); r(c, 22, 17, 124, 1, P.brass3); r(c, 22, 22, 124, 4, P.wood1); r(c, 22, 22, 124, 1, P.brass2); r(c, 22, 26, 124, 1, P.wood0);
    // Floor of the court, lit from the front.
    r(c, 0, floor, VW, VH - floor, P.brass2); for (let i = -12; i < 13; i++) line(c, 84 + i * 8, floor, 84 + i * 19, VH, P.brass1); poly(c, [[36, floor], [132, floor], [142, floor + 9], [26, floor + 9]], P.brass3); r(c, 0, floor, VW, 1, P.wood0);
    c.drawImage(core.img, 0, 0);
    // Balloon cloth: one big grey square envelope, open on this side and roped back.
    const cloth = (x: number, w: number, m: number) => {
      const tone = [P.stone2, P.stone3, P.stone3, P.stone2, P.stone1, P.stone2];
      for (let i = 0; i < w; i++) { const e = m > 0 ? w - 1 - i : i, sag = 126 - Math.round(Math.sin((e / w) * 3) * 4); r(c, x + i, 0, 1, sag, tone[Math.floor(e / 3.4) % 6]); }
      for (const y of [30, 74]) { r(c, x, y, w, 1, P.plum); for (let i = 1; i < w; i += 3) r(c, x + i, y - 1, 1, 3, P.sand); } // stitched seams
      r(c, m > 0 ? x : x + w - 1, 0, 1, 124, P.cream); r(c, m > 0 ? x : x + w - 1, 118, 1, 6, P.sand);
    };
    cloth(0, 20, -1); cloth(148, 20, 1); r(c, 4, 40, 13, 27, P.sand); r(c, 4, 40, 13, 1, P.cream); mid(c, "TOP", 10.5, 43, P.ink); mid(c, "SI-", 10.5, 51, P.ink); mid(c, "DE?", 10.5, 59, P.ink);
    // The clock says 3:25.
    oval(c, 158, 50, 7, 7, P.ink); oval(c, 158, 50, 6, 6, P.cream); line(c, 158, 50, 161, 51, P.ink); line(c, 158, 50, 156, 54, P.maroon); r(c, 158, 45, 1, 1, P.stone1);
  })); yield; }
  const front = bake((c) => {
    // Something for afterwards, and paper cups.
    grain(c, 62, 119, 26, 12, P.wood3, P.wood2, P.wood4, 6, false); r(c, 61, 118, 28, 1, P.ink); r(c, 61, 118, 1, 13, P.ink); r(c, 88, 118, 1, 13, P.ink); r(c, 62, 125, 26, 1, P.wood1);
    r(c, 66, 105, 7, 13, P.ink); r(c, 67, 99, 5, 7, P.ink); r(c, 67, 106, 5, 5, P.green1); r(c, 68, 100, 3, 7, P.green0); r(c, 67, 111, 5, 7, P.brass1); r(c, 67, 113, 5, 1, P.brass0); r(c, 67, 116, 5, 1, P.brass0); r(c, 68, 98, 3, 2, P.red); for (let i = 0; i < 2; i++) { r(c, 76 + i * 6, 112, 5, 6, P.ink); r(c, 77 + i * 6, 113, 3, 5, P.white); }
    // The counter.
    r(c, 3, 103, 27, 22, P.ink); r(c, 4, 104, 25, 15, P.steel1); r(c, 4, 104, 25, 1, P.steel4); oval(c, 12, 111, 5, 5, P.cream); r(c, 19, 107, 8, 3, P.ink); for (let i = 0; i < 3; i++) r(c, 19 + i * 3, 113, 2, 2, [P.red, P.green2, P.yellow][i]); r(c, 5, 119, 3, 8, P.steel0); r(c, 25, 119, 3, 8, P.steel0);
  });
  return { img: frames[0], spill: [P.cream, P.brass3], label: "", live: (c, t, calm) => {
    c.drawImage(frames[calm ? 0 : Math.floor(t * 1.6) % 3].img, 0, 0);
    // One long rod, drawn out a foot at a time.
    const pull = calm ? 2 : Math.round(Math.min(1, (t % 9) / 7) * 5); r(c, 84 + pull, 84, 34, 4, P.ink); r(c, 84 + pull, 85, 34, 1, P.steel5); r(c, 84 + pull, 86, 34, 1, P.steel2); r(c, 79, 82, 6, 8, P.ink); r(c, 80, 83, 4, 6, P.wood1); put(c, weil, 118 + pull, 120, true); c.drawImage(front.img, 0, 0);
    const j = Math.floor(t * 9) % 3; line(c, 12, 111, 14 + (j === 0 ? 1 : 0), 108, P.red);
    put(c, fermi, 151, 131); r(c, 134, 107, 9, 5, P.ink); r(c, 135, 108, 7, 3, P.cream); r(c, 138, 108, 2, 3, P.brass2);
    for (let i = 0; i < 16; i++) { const k = (t * (0.12 + hash(i, 71) * 0.1) + hash(i, 72)) % 1; r(c, 26 + hash(i, 73) * 114 + Math.sin(t + i * 2) * 3, 104 - k * 80, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 2 ? P.white : P.brass3); }
  } };
}

/** What the gap shows between one floor and the next. */
const slab = (n: number): Sprite => bake((c) => {
  const top = [P.stone2, P.stone2, P.stone1, P.stone1, P.steel1, P.wood2, P.wood1, P.plum][n], dark = [P.stone1, P.stone1, P.plum, P.plum, P.steel0, P.wood1, P.wood0, P.ink][n], hi = [P.stone3, P.stone3, P.stone2, P.stone2, P.steel2, P.wood3, P.wood2, P.wine][n];
  r(c, 0, 0, VW, SLAB, top); for (let i = 0; i < 90; i++) { const w = 2 + Math.floor(hash(i, n) * 7), x = Math.floor(hash(i, n + 20) * VW), y = 6 + Math.floor(hash(i, n + 40) * 46); if (y > 11 && y < 27 && x > 20 && x < 148) continue; r(c, x, y, w, hash(i, 9) > 0.7 ? 2 : 1, hash(i, n + 60) > 0.5 ? dark : hi); }
  r(c, 0, 0, VW, 4, P.steel2); r(c, 0, 0, VW, 1, P.steel4); r(c, 0, 4, VW, 1, P.ink); r(c, 0, SLAB - 4, VW, 4, P.steel1); r(c, 0, SLAB - 5, VW, 1, P.ink);
  const name = ["DOWN", "LOWER", "QUIET", "MORE", "DUCK", "WHY", "1942", ""][n]; mid(c, name, 84, 15, hi, 2);
  if (n === 1) { r(c, 20, 32, 128, 4, P.brass1); r(c, 20, 32, 128, 1, P.brass3); for (const x of [40, 90, 130]) r(c, x, 30, 4, 8, P.brass0); }
  if (n === 2) { r(c, 60, 32, 50, 12, P.ink); oval(c, 72, 38, 4, 4, P.cream); r(c, 70, 37, 1, 2, P.ink); r(c, 73, 37, 1, 2, P.ink); r(c, 78, 38, 24, 1, P.cream); for (let i = 0; i < 5; i++) r(c, 81 + i * 3, 35, 1, 7, P.cream); r(c, 100, 34, 8, 9, P.maroon); }
  if (n === 3) { oval(c, 60, 38, 9, 7, hi); oval(c, 60, 38, 6, 4, top); oval(c, 61, 38, 3, 2, hi); for (let i = 0; i < 6; i++) r(c, 96 + i * 5, 36 - (i % 2), 4, 7, hi); }
  if (n === 4) { for (let i = 0; i < 3; i++) { r(c, 0, 31 + i * 6, VW, 3, [P.red, P.brass2, P.blue2][i]); } }
  if (n === 5) { oval(c, 84, 38, 12, 7, P.wood3); r(c, 76, 37, 16, 1, P.cream); for (let i = 0; i < 4; i++) r(c, 79 + i * 3, 35, 1, 5, P.cream); }
  if (n === 6) for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) brick(c, i * 14 - (j % 2) * 7, 31 + j * 7, 14, 7, (i + j) % 5 === 0);
}, VW, SLAB);

/** Floors from the lobby down. Each one is painted when it is needed, or ahead of time in small steps. */
export const FLOORS: (() => Bake<Floor>)[] = [lobby, cafe, alevel, blevel, vault, tunnels, court, pile];
export { slab };
