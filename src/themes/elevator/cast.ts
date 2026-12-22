import { hash, type Ctx, type Sprite } from "@/pixel/kit";
import { dots, figure, line, oval, P, poly, r, text } from "./draw";
import { COAT, SKIN } from "./people";

/** Ash up close. Same chick as src/pixel/ash.ts, about twice the size because we are in the car with them. */
const A = { m: "#a01c2f", d: "#7a0f22", l: "#c93a42", F: "#ff8a2b", Y: "#ffd04f", y: "#fff0a6", C: "#ffe6c2", c: "#efc694", B: "#f6a723", b: "#cf7a12", S: "#f4efe6", s: "#cfc6bb", k: "#5a0a1a" };
export type Look = "open" | "blink" | "happy" | "sad" | "side";
type Pose = { back: boolean; look: Look; flame: number; wing: number; step: number };
const W = 48, H = 60, X = 23;
function draw(c: Ctx, p: Pose) {
  // Crest: three tongues of flame.
  const f = p.flame; 
  poly(c, [[X - 7, 14], [X - 9 + f, 7], [X - 5, 9], [X - 4 + f, 2], [X, 7], [X + 4 - f, 0], [X + 5, 8], [X + 8 - f, 6], [X + 7, 14]], A.F);
  poly(c, [[X - 5, 14], [X - 6 + f, 10], [X - 3, 11], [X - 2 + f, 6], [X + 1, 10], [X + 3 - f, 5], [X + 4, 10], [X + 5, 14]], A.Y);
  poly(c, [[X - 2, 14], [X - 1, 10], [X + 1, 12], [X + 3 - f, 9], [X + 3, 14]], A.y);
  // Feet.
  const lift = p.step === 1 ? 2 : 0, lift2 = p.step === 2 ? 2 : 0;
  for (const [x, u] of [[X - 7, lift], [X + 4, lift2]]) { r(c, x + 1, 50 - u, 2, 5, A.b); r(c, x - 1, 54 - u, 7, 2, A.B); r(c, x - 1, 55 - u, 7, 1, A.b); }
  // Tail feathers.
  if (p.back) { poly(c, [[X - 6, 44], [X + 6, 44], [X + 8, 55], [X + 4, 52], [X, 57], [X - 4, 52], [X - 8, 55]], A.d); poly(c, [[X - 3, 46], [X + 3, 46], [X + 4, 51], [X, 55], [X - 4, 51]], A.F); r(c, X - 1, 47, 2, 6, A.Y); }
  else poly(c, [[X - 12, 40], [X - 21, 40], [X - 17, 43], [X - 22, 46], [X - 10, 48]], A.F);
  // Body, then head, both lit from the left.
  oval(c, X, 41, 15, 11.5, A.d); oval(c, X - 1, 40.5, 13.5, 11, A.m); 
  oval(c, X, 22, 15.5, 12.5, A.d); oval(c, X - 1, 21.5, 14, 12, A.m); oval(c, X - 4, 17, 8, 6, A.l); dots(c, X - 14, 13, 22, 14, A.l, (x, y) => (Math.hypot((x - 10) / 12, (y - 4) / 9) < 1 ? 0.45 : 0));
  oval(c, X - 7, 14.5, 3, 1.5, "#e2625c");
  if (p.back) {
    for (const [x, y] of [[X - 5, 24], [X + 1, 27], [X + 6, 22], [X - 10, 26]]) { r(c, x, y, 3, 1, A.d); r(c, x + 1, y + 1, 1, 1, A.d); }
    if (p.look === "side") { r(c, X + 13, 21, 3, 4, A.C); r(c, X + 14, 23, 5, 3, A.B); r(c, X + 14, 25, 4, 1, A.b); r(c, X + 12, 18, 2, 3, "#1c070c"); }
  } else {
    oval(c, X + 6, 23, 9.5, 8.5, A.C); oval(c, X + 5, 41, 9.5, 9, A.C); dots(c, X + 2, 38, 13, 12, A.c, (x, y) => (((x - 2) / 9) ** 2 + ((y - 3) / 8.4) ** 2 < 1 ? (x + y) / 26 : 0));
    const y = 18, e1 = X + 1, e2 = X + 10, k = "#1c070c";
    if (p.look === "open" || p.look === "side") for (const e of [e1, e2]) { r(c, e, y, 3, 5, k); r(c, e, y, 1, 2, P.white); }
    if (p.look === "blink") for (const e of [e1, e2]) r(c, e, y + 3, 3, 1, k);
    if (p.look === "happy") for (const e of [e1, e2]) { r(c, e - 1, y + 2, 1, 2, k); r(c, e, y + 1, 2, 1, k); r(c, e + 2, y + 2, 1, 2, k); }
    if (p.look === "sad") { for (const e of [e1, e2]) { r(c, e, y + 1, 3, 4, k); r(c, e + 1, y + 1, 1, 2, P.white); } line(c, e1 - 1, y, e1 + 1, y - 2, A.k); line(c, e2 + 1, y - 2, e2 + 3, y, A.k); r(c, e1, y + 6, 2, 4, P.blue3); r(c, e1, y + 6, 1, 1, P.white); }
    r(c, e1 - 3, y + 6, 3, 2, "#f27d72"); r(c, e2 + 3, y + 6, 2, 2, "#f27d72");
    poly(c, [[X + 4, 25], [X + 7, 23], [X + 11, 25], [X + 8, 30]], A.B); r(c, X + 5, 26, 5, 1, A.b); r(c, X + 6, 24, 2, 1, A.Y);
  }
  // Wings.
  const u = p.wing;
  if (u) { poly(c, [[X - 13, 38], [X - 22, 27], [X - 20, 34], [X - 23, 34], [X - 18, 42], [X - 12, 45]], A.d); poly(c, [[X + 13, 38], [X + 22, 27], [X + 20, 34], [X + 23, 34], [X + 18, 42], [X + 12, 45]], A.d); poly(c, [[X - 20, 29], [X - 22, 27], [X - 19, 33]], A.F); poly(c, [[X + 20, 29], [X + 22, 27], [X + 19, 33]], A.F); }
  else { poly(c, [[X - 12, 35], [X - 17, 41], [X - 15, 48], [X - 10, 50], [X - 8, 42]], A.d); r(c, X - 15, 41, 1, 5, A.l); r(c, X - 13, 46, 3, 2, A.F); if (p.back) { poly(c, [[X + 12, 35], [X + 17, 41], [X + 15, 48], [X + 10, 50], [X + 8, 42]], A.k); r(c, X + 11, 46, 3, 2, A.F); } }
  // Scarf.
  r(c, X - 13, 32, 26, 5, A.S); r(c, X - 11, 31, 22, 1, A.S); r(c, X - 11, 37, 22, 1, A.s); for (let i = 0; i < 6; i++) r(c, X - 11 + i * 4, 33 + (i % 2), 2, 3, A.s); r(c, X + 9, 32, 4, 5, A.s);
  if (p.back) { r(c, X - 5, 36, 6, 13, A.S); r(c, X, 36, 1, 13, A.s); r(c, X - 5, 40, 6, 2, A.m); r(c, X - 5, 44, 6, 2, A.m); for (let i = 0; i < 3; i++) r(c, X - 5 + i * 2, 49, 1, 2, A.S); }
}
const store = new Map<string, Sprite>();
/** Feet at x,y. */
export function bigAsh(c: Ctx, x: number, y: number, p: Pose, squash = 0) {
  const key = `${p.back}${p.look}${p.flame}${p.wing}${p.step}`; let s = store.get(key); if (!s) store.set(key, (s = figure(W, H, (q) => draw(q, p), "#2b0a12")));
  c.drawImage(s.img, 0, 0, W, H, Math.round(x - X), Math.round(y - 57 + squash), W, H - squash);
}

type Who = "books" | "prof" | "coat" | "squirrel";
const BOOKS = [P.maroon, P.blue2, P.green1, P.brass2, P.cream, P.wine, P.wood3, P.blue1, P.red];
/** Fellow passengers, seen from behind, feet at the bottom of the sprite. */
export function makeCast() {
  const legs = (c: Ctx, col: string, x: number, y: number, step: number) => { r(c, x - 9, y - 16 - (step === 1 ? 2 : 0), 8, 16, col); r(c, x + 2, y - 16 - (step === 2 ? 2 : 0), 8, 16, col); r(c, x - 10, y - 4 - (step === 1 ? 2 : 0), 10, 4, P.ink); r(c, x + 1, y - 4 - (step === 2 ? 2 : 0), 10, 4, P.ink); r(c, x - 9, y - 16, 1, 11, P.steel2); };
  // Third-year with a BA thesis and a tower to match.
  const books = [0, 1, 2].map((st) => figure(48, 104, (c) => {
    const k = COAT.green, x = 24; legs(c, P.blue1, x, 103, st);
    for (let i = 0; i < 11; i++) { const w = 22 + Math.floor(hash(i, 3) * 8), o = Math.round(Math.sin(i * 0.9) * 2 + i * 0.35), y = 60 - i * 5, col = BOOKS[i % BOOKS.length]; r(c, x - w / 2 + o, y, w, 5, col); r(c, x - w / 2 + o, y + 4, w, 1, P.plum); r(c, x - w / 2 + o + 3, y + 1, 2, 3, i % 3 ? P.brass2 : P.sand); r(c, x + w / 2 + o - 2, y + 1, 2, 3, P.cream); }
    poly(c, [[x - 11, 56], [x + 11, 56], [x + 17, 64], [x + 16, 90], [x - 16, 90], [x - 17, 64]], k[1]); poly(c, [[x - 11, 56], [x - 17, 64], [x - 16, 90], [x - 12, 90], [x - 12, 60]], k[0]); poly(c, [[x + 8, 58], [x + 17, 64], [x + 16, 90], [x + 9, 90]], k[2]);
    r(c, x - 14, 87, 28, 3, k[2]);
    const b = COAT.maroon; r(c, x - 10, 62, 21, 24, b[1]); r(c, x - 10, 62, 21, 3, b[0]); r(c, x + 7, 63, 4, 23, b[2]); r(c, x - 7, 73, 14, 11, b[2]); r(c, x - 7, 73, 14, 1, b[0]); r(c, x - 3, 59, 7, 3, P.ink); r(c, x - 5, 68, 5, 4, P.cream); r(c, x + 8, 76, 2, 9, P.yellow);
    r(c, x - 19, 65, 5, 14, k[0]); r(c, x + 14, 65, 5, 14, k[2]);
    oval(c, x, 44, 13, 13, P.wood1); oval(c, x - 1, 43, 12, 12, P.wood2); oval(c, x - 4, 39, 6, 5, P.wood3); r(c, x - 5, 54, 10, 4, P.wood1); oval(c, x + 1, 30, 6, 4.5, P.wood2); r(c, x - 4, 33, 10, 2, P.maroon); r(c, x - 1, 28, 3, 1, P.wood4);
  }));
  // Professor. Tenure is a state of rest.
  const prof = [0, 1, 2].map((st) => figure(52, 92, (c) => {
    const x = 26, k = COAT.wood; legs(c, P.steel1, x, 91, st);
    poly(c, [[x - 11, 42], [x + 11, 42], [x + 17, 50], [x + 16, 80], [x - 16, 80], [x - 17, 50]], k[1]); poly(c, [[x - 11, 42], [x - 17, 50], [x - 16, 80], [x - 12, 80], [x - 12, 46]], k[0]); poly(c, [[x + 8, 44], [x + 17, 50], [x + 16, 80], [x + 9, 80]], k[2]);
    for (let y = 46; y < 79; y += 4) for (let i = 0; i < 9; i++) r(c, x - 13 + i * 3 + ((y / 4) % 2), y, 1, 1, i > 5 ? P.wood1 : P.wood2); r(c, x, 66, 1, 14, P.wood1);
    r(c, x - 20, 51, 6, 20, k[1]); r(c, x - 20, 51, 2, 20, k[0]); r(c, x - 20, 59, 6, 6, P.wood1); r(c, x - 19, 71, 4, 4, SKIN.a[1]); r(c, x + 14, 51, 6, 20, k[2]); r(c, x + 14, 59, 6, 6, P.wood0); r(c, x + 15, 71, 4, 4, SKIN.a[2]);
    r(c, x + 11, 76, 14, 11, P.wood1); r(c, x + 11, 76, 14, 1, P.wood3); r(c, x + 16, 78, 4, 3, P.brass2);
    const hx = x + 4, hy = 32; r(c, x - 3, 40, 9, 4, SKIN.a[2]); oval(c, hx, hy, 13, 12, SKIN.a[1]); oval(c, hx - 3, hy - 4, 7, 5, SKIN.a[0]); r(c, hx - 13, hy - 1, 26, 8, P.steel4); oval(c, hx, hy + 5, 13, 6, P.steel4); oval(c, hx - 1, hy + 4, 11, 5, P.steel5); for (let i = 0; i < 6; i++) r(c, hx - 10 + i * 4, hy + 2 + (i % 2), 1, 5, P.steel3); r(c, hx + 11, hy - 3, 5, 6, P.steel5); r(c, hx - 15, hy - 3, 4, 6, P.white); r(c, x - 9, 42, 20, 2, P.cream);
  }));
  // Coat, hat, clipboard. Will not say which department.
  const coat = [0, 1, 2].map((st) => figure(50, 98, (c) => {
    const x = 25, k = COAT.dark; legs(c, P.plum, x, 97, st);
    poly(c, [[x - 12, 42], [x + 12, 42], [x + 18, 50], [x + 19, 90], [x - 19, 90], [x - 18, 50]], k[1]); poly(c, [[x - 12, 42], [x - 18, 50], [x - 19, 90], [x - 14, 90], [x - 13, 48]], k[0]); poly(c, [[x + 8, 44], [x + 18, 50], [x + 19, 90], [x + 10, 90]], k[2]);
    r(c, x, 74, 1, 16, k[2]); r(c, x - 13, 66, 27, 4, k[2]); r(c, x - 13, 66, 21, 1, k[0]); r(c, x - 3, 65, 3, 6, P.brass1); r(c, x + 3, 65, 3, 6, P.brass1); 
    r(c, x - 21, 52, 6, 22, k[1]); r(c, x - 21, 52, 2, 22, k[0]); r(c, x - 20, 74, 5, 4, SKIN.a[1]); r(c, x + 15, 52, 6, 22, k[2]); r(c, x + 16, 74, 5, 4, SKIN.a[2]);
    r(c, x + 12, 72, 12, 15, P.wood2); r(c, x + 13, 74, 10, 12, P.cream); for (let i = 0; i < 4; i++) r(c, x + 14, 76 + i * 2, 6 + (i % 2) * 2, 1, P.steel2); r(c, x + 16, 71, 4, 3, P.brass2);
    r(c, x - 13, 40, 26, 5, k[2]); r(c, x - 13, 40, 20, 1, k[0]);
    oval(c, x, 29, 13, 12, P.plum); r(c, x - 6, 36, 12, 5, SKIN.a[2]); r(c, x - 14, 26, 3, 6, SKIN.a[1]); r(c, x + 11, 26, 3, 6, SKIN.a[2]);
    const h = COAT.wood; oval(c, x, 23, 21, 4.5, h[2]); oval(c, x, 22, 21, 3.5, h[1]); r(c, x - 12, 8, 24, 14, h[1]); r(c, x - 12, 8, 4, 14, h[0]); r(c, x + 6, 9, 6, 13, h[2]); oval(c, x, 9, 12, 3, h[1]); r(c, x - 2, 7, 5, 3, h[2]); r(c, x - 12, 18, 24, 4, P.ink); r(c, x - 14, 22, 14, 1, h[0]);
  }));
  const sq = [0, 1].map((st) => figure(48, 48, (c) => {
    const a = P.wood3, b = P.wood2, l = P.wood4; oval(c, 11, 20, 10, 17, b); oval(c, 10, 18, 7, 15, a); oval(c, 14, 7 + st, 8, 6, a); oval(c, 8, 14, 3, 9, l); r(c, 12, 5 + st, 5, 2, l); for (let i = 0; i < 5; i++) r(c, 5 + (i % 3) * 3, 14 + i * 4, 1, 3, b);
    oval(c, 26, 32, 10, 13, b); oval(c, 25, 31, 9, 12, a); oval(c, 29, 34, 6, 10, P.sand); r(c, 18, 43, 18, 4, b); r(c, 28, 43, 9, 3, a);
    oval(c, 30, 16, 10, 9, a); r(c, 23, 3, 5, 7, a); r(c, 32, 3, 5, 7, a); r(c, 25, 5, 2, 4, P.rose); r(c, 34, 5, 2, 4, P.rose); oval(c, 27, 13, 4, 3, l); r(c, 32, 13, 3, 4, P.ink); r(c, 32, 13, 1, 2, P.white); oval(c, 37, 19, 4, 3.5, P.sand); r(c, 39, 17, 3, 2, P.ink); r(c, 27, 20, 3, 2, P.rose);
    r(c, 29, 29, 8, 3, b); 
  }));
  const nut = figure(12, 14, (c) => { oval(c, 6, 8, 5, 5, P.brass1); oval(c, 4, 7, 2, 3, P.brass2); r(c, 1, 3, 10, 3, P.wood1); r(c, 5, 1, 2, 2, P.wood1); });
  const board = (s: string) => figure(38, 22, (c) => { r(c, 1, 1, 36, 14, P.tan); r(c, 1, 1, 36, 2, P.sand); r(c, 17, 15, 3, 6, P.wood2); text(c, "STILL", 5, 6, P.ink); text(c, s, 27, 6, P.maroon); });
  return { books, prof, coat, squirrel: sq, nut, board };
}
export type Cast = ReturnType<typeof makeCast>;
export type { Who };
