import { hash, type Ctx, type Sprite } from "@/pixel/kit";
import { brick, buttress, crenel, door, gable, ivy, leads, plinth, roof, stone, turret, win } from "./build";
import { text } from "./font";
import { baked, D, outline, P, R, RED, SLATE, type Ramp } from "./pal";

/* The places people will check against memory. Proportions come from photographs of each one. */

/** October creeper over any shape: shingled 3x2 leaves, bare where the noise says so. */
const RUST: Ramp = [P.b0, P.r2, P.y1, P.y2], WINE: Ramp = [P.r0, P.r1, P.r2, P.o2];
function vine(c: Ctx, x: number, y: number, w: number, h: number, seed: number, cols: Ramp, cover: (u: number, v: number) => number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const row = j >> 1, col = Math.floor((i + (row & 1) * 2) / 3), n = hash(col + seed * 53, row + 7), lump = hash((col >> 1) + seed, (row >> 1) + 40);
    if (n * 0.4 + lump * 0.6 > cover(i / w, j / h)) continue;
    const L = n * 0.55 + hash((i >> 3) + seed, (j >> 3) + 3) * 0.45 - (i / w) * 0.16, under = (j & 1) === 1 && (i + (row & 1) * 2) % 3 === 2 && n > 0.5;
    D(c, x + i, y + j, under ? cols[0] : L > 0.72 ? cols[3] : L > 0.4 ? cols[2] : cols[1]);
  }
}
const put = (c: Ctx, rows: string[], x: number, y: number, pal: Record<string, string>, flip = false) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) D(c, x + (flip ? r.length - 1 - i : i), y + j, pal[ch]); }));
const STONE = { a: P.l4, b: P.l2, c: P.l1, k: P.r1, K: P.K };
/** Winged grotesque, looking left unless flipped. */
const BIG = [".....KK.........", "....KbcK..KK....", "..K.KabK.KbcK...", ".KaKaabKKabcK...", ".KaaaabKabbcK...", "KakaaaKaabcK....", "KaaabbKabbcK....", ".KKKabbabbcK....", "...KaabbbcK.....", "...KaabbbccK....", "..KaabKbbbcK.KK.", "..KabK.KbbcKKcK.", ".KaaK.KaabccccK.", ".KKKK.KKKKKKKK.."];
const SMALL = ["..K.K.......", ".KaKaK......", "KakaaaKK....", "KaaabbbaKK..", ".KKaabbbbcK.", "..KabKbbccK.", ".KaaKKabcKcK", ".KKK.KKKK.K."];
const beast = (c: Ctx, x: number, y: number, right: boolean, big: boolean) => { const g = big ? BIG : SMALL; put(c, g, x - (g[0].length >> 1), y - g.length, STONE, right); };

/** Cobb Gate: a steep stone gable under rust-coloured creeper, a low pointed arch, and grotesques all the way up. */
export function cobbGate(): Sprite {
  const W = 112, H = 128, b = H - 2, w = 72, x = 20, cx = 56, wall = 46, rise = 50, top = b - wall - rise;
  return outline(baked(W, H, (c) => {
    gable(c, x, b, w, wall, rise, 7, RED, 5);
    for (let j = 5; j < rise - 1; j++) { const hw = Math.round(((j + 1) / rise) * (w / 2)) - 3; vineRow(c, cx - hw, top + j, hw * 2, j); }
    vine(c, x + 3, b - wall, w - 5, wall - 6, 9, RUST, (u, v) => (u > 0.62 ? 0.72 - v * 0.2 : 0.5 - v * 0.62));
    for (const j of [21, 38, rise]) { const hw = Math.round((j / rise) * (w / 2)) - 1; R(c, cx - hw, top + j, hw * 2, 1, P.l4); R(c, cx - hw, top + j + 1, hw * 2, 1, P.l1); }
    // corner piers
    for (const px of [x - 7, x + w - 5]) { stone(c, px, b - 50, 12, 50, 2); R(c, px, b - 50, 3, 50, P.l4); R(c, px + 9, b - 50, 3, 50, P.l1); R(c, px - 1, b - 53, 14, 3, P.l4); R(c, px - 1, b - 50, 14, 1, P.l1); R(c, px, b - 27, 12, 1, P.l4); R(c, px, b - 26, 12, 1, P.l1); plinth(c, px, b, 12); }
    vine(c, x + w - 5, b - 46, 12, 40, 4, RUST, (_u, v) => 0.66 - v * 0.3); vine(c, x - 7, b - 26, 12, 22, 6, RUST, () => 0.26);
    // the arch: straight sides, then two shallow slopes to a point
    const arch = (hw: number, sp: number, ap: number, col: string) => { for (let j = 0; j < ap; j++) { const y = ap - j, k = y > sp ? hw * Math.pow((ap - y + 1) / (ap - sp), 0.72) : hw; R(c, cx - k, b - y, Math.round(k) * 2, 1, col); } };
    arch(28, 24, 41, P.l1); arch(27, 23, 40, P.l4); arch(25, 22, 37, P.l2); arch(24, 21, 36, P.l4); arch(22, 20, 33, P.K);
    // through it: the walk north, trees, light
    for (let j = 0; j < 25; j++) { const k = Math.min(13, 3 + j * 1.6); R(c, cx - k, b - 26 + j, k * 2, 1, j < 5 ? P.y3 : P.p2); }
    vine(c, cx - 12, b - 22, 24, 12, 3, [P.r2, P.o2, P.y2, P.y3], (u) => 0.35 + Math.abs(u - 0.5)); R(c, cx - 13, b - 10, 26, 5, P.g3); R(c, cx - 13, b - 6, 26, 1, P.g2);
    for (let j = 0; j < 10; j++) R(c, cx - 4 - j * 1.3, b - 10 + j, 8 + j * 2.6, 1, j % 4 === 3 ? P.p1 : P.p2);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const gx = cx + s * (21 - i) - (s > 0 ? 1 : 0), gh = 24 - (i >> 1); R(c, gx, b - gh, 1, gh, i % 2 ? P.K : P.s0); R(c, gx, b - gh + 7, 1, 1, P.s1); R(c, gx, b - 9, 1, 1, P.s1); } // iron leaves, folded back
    R(c, cx, b - 33, 1, 4, P.l1); R(c, cx - 2, b - 29, 5, 6, P.K); R(c, cx - 1, b - 28, 3, 4, P.y3); // lantern
    for (const px of [x - 4, x + w - 2]) { R(c, px, b - 20, 6, 4, P.M); R(c, px + 1, b - 19, 4, 1, P.l4); }
    // finial, then the climbers
    R(c, cx - 4, top - 2, 8, 4, P.l3); R(c, cx - 4, top - 2, 8, 1, P.l4); R(c, cx + 2, top - 1, 2, 3, P.l1); R(c, cx - 2, top - 6, 4, 4, P.l3); R(c, cx + 1, top - 6, 1, 4, P.l1);
    put(c, ["..KKK..", ".KaabK.", "KKaabKK", "KaaabcK", "KaaabcK", "KKabcKK", ".KabcK.", ".KabcK.", ".KKKKK."], cx - 4, top - 15, STONE);
    beast(c, cx - 14, top + 16, false, false); beast(c, cx + 14, top + 16, true, false); beast(c, cx - 25, top + 33, false, false); beast(c, cx + 25, top + 33, true, false);
    beast(c, x - 2, b - 52, false, true); beast(c, x + w + 2, b - 52, true, true); // the big ones at the bottom are still applying
  }));
  function vineRow(c: Ctx, x0: number, y: number, ww: number, j: number) {
    for (let i = 0; i < ww; i++) { const row = y >> 1, px = x0 + i, col = Math.floor((px + (row & 1) * 2) / 3), n = hash(col + 91, row + 7), lump = hash((col >> 1) + 5, (row >> 1) + 40); if (n * 0.4 + lump * 0.6 > 0.78 - (j > 40 ? 0.12 : 0)) continue;
      const L = n * 0.55 + hash((px >> 3) + 2, (y >> 3) + 3) * 0.45 - (i / ww) * 0.16; D(c, px, y, (y & 1) === 1 && (px + (row & 1) * 2) % 3 === 2 && n > 0.5 ? RUST[0] : L > 0.7 ? RUST[3] : L > 0.4 ? RUST[2] : RUST[1]); }
  }
}
/** The low tiled arcade that ties the gate to the halls on either side. */
export const cloister = (w: number, seed: number): Sprite => outline(baked(w + 2, 48, (c) => {
  const b = 46; roof(c, 1, b - 40, w, 17, RED, 0, seed); stone(c, 1, b - 23, w, 23, seed); R(c, 1, b - 23, w, 1, P.plum); R(c, 1, b - 22, w, 1, P.l1);
  for (let i = 5; i + 9 < w; i += 13) { R(c, 1 + i, b - 14, 9, 12, P.l4); R(c, 2 + i, b - 15, 7, 1, P.l4); R(c, 2 + i, b - 13, 7, 11, P.s0); R(c, 3 + i, b - 14, 5, 1, P.s0); R(c, 5 + i, b - 13, 1, 11, P.l3); }
  vine(c, 1, b - 21, w, 18, seed, seed & 1 ? RUST : WINE, (_u, v) => 0.52 - v * 0.42); R(c, 1, b - 2, w, 2, P.l2);
}));

/** The class-gift bridge over Botany Pond: two flat parapets with a raised middle, one shallow arch. */
export const bridgeBack = (): Sprite => outline(baked(94, 14, (c) => { R(c, 1, 3, 92, 10, P.l2); R(c, 1, 3, 92, 3, P.l4); R(c, 1, 6, 92, 1, P.l1); R(c, 34, 1, 26, 12, P.l2); R(c, 34, 1, 26, 3, P.l4); R(c, 34, 4, 26, 1, P.l1); }));
export const bridgeFront = (): Sprite => outline(baked(96, 38, (c) => {
  const b = 36; stone(c, 2, 5, 92, b - 5, 4);
  for (const x of [1, 81]) { stone(c, x, 4, 14, b - 4, 3); R(c, x + 12, 4, 2, b - 4, P.l1); R(c, x + 3, 11, 7, 7, P.l1); R(c, x + 4, 12, 5, 5, P.l3); R(c, x + 4, 18, 5, 1, P.l1); R(c, x + 6, 13, 1, 3, P.l2); }
  R(c, 0, 3, 96, 3, P.l4); R(c, 0, 6, 96, 1, P.l1); stone(c, 34, 1, 28, 18, 8); R(c, 33, 0, 30, 3, P.l4); R(c, 33, 3, 30, 1, P.l1); R(c, 41, 6, 14, 9, P.l1); R(c, 42, 7, 12, 7, P.l2); for (const y of [8, 10, 12]) R(c, 43, y, y === 12 ? 6 : 10, 1, P.l1);
  // voussoirs around the opening, then the dark water under it with daylight at the back
  for (let i = -32; i <= 32; i++) { const h = Math.round(14 * Math.sqrt(1 - (i / 33) ** 2)); R(c, 48 + i, b - h - 3, 1, 3, Math.abs(i) % 6 === 0 ? P.l1 : P.l4); R(c, 48 + i, b - h, 1, h, P.s0); if (Math.abs(i) < 24) R(c, 48 + i, b - Math.round(h * 0.62), 1, 3, i % 5 ? P.w1 : P.w2); if (Math.abs(i) < 18) R(c, 48 + i, b - Math.round(h * 0.62) - 1, 1, 1, P.g2); }
  for (const [x, y] of [[30, b - 3], [52, b - 5], [62, b - 2]]) R(c, x, y, 6, 1, P.w1);
}));
export const reeds = (n: number, seed: number): Sprite => outline(baked(n * 3 + 4, 24, (c) => { for (let i = 0; i < n * 2; i++) { const h = 11 + Math.floor(hash(i, seed) * 9), x = 2 + Math.floor(i * 1.5), lean = Math.round(hash(i, seed + 5) * 2 - 1); R(c, x, 23 - h, 1, h, i % 3 ? P.g2 : P.g1); D(c, x + lean, 22 - h, i % 3 ? P.g4 : P.g2); if (i % 5 === 2) R(c, x, 22 - h, 1, 4, P.b1); } }), P.g0, P.g0);

/** Harper from 59th Street. The slim one fits a phone with both towers in the picture. */
export function harper(slim = false): Sprite {
  const [tw, mid, n, th, wall, rh] = slim ? [48, 132, 5, 150, 80, 28] : [56, 184, 7, 121, 66, 24], x0 = 6, W = x0 * 2 + tw * 2 + mid - 6, H = th + 28, b = H - 2, rw = slim ? 32 : 25;
  return outline(baked(W, H, (c) => {
    const mx = x0 + tw - 3;
    roof(c, mx, b - wall - rh + 2, mid, rh, SLATE, 0, 4); stone(c, mx, b - wall, mid, wall, 9); crenel(c, mx, b - wall + 1, mid); R(c, mx, b - wall + 3, mid, 1, P.l1);
    const step = mid / n, half = (n - 1) / 2, lo = slim ? 11 : 9;
    for (let i = 0; i < n; i++) {
      const cx = Math.round(mx + step * (i + 0.5)), lit = i === half - 1 || i === n - 2;
      win(c, cx - 8, b - wall + 11, 3, 4, rw, lit, true); R(c, cx - 8, b - wall + 18, 16, 1, P.l3); // the reading room
      if (i !== half) win(c, cx - 6, b - lo - 13, 2, 4, lo, i === 1);
    }
    R(c, mx, b - lo - 20, mid, 1, P.l4); R(c, mx, b - lo - 19, mid, 1, P.l1);
    for (let i = 0; i <= n; i++) buttress(c, Math.round(mx + step * i) - 2, b, wall - 6);
    plinth(c, mx, b, mid); gable(c, mx + mid / 2 - 15, b, 30, 25, 12, 3, SLATE, 3); door(c, mx + mid / 2 - 8, b, 16, 22);
    for (const [tx, k] of [[x0, 1], [x0 + tw + mid - 6, 2]] as const) {
      const t = 12, in0 = tx + t, iw = tw - t * 2 - 1;
      stone(c, tx, b - th, tw, th, k * 5); R(c, tx + tw - 9, b - th, 9, th, P.l2);
      const w2 = 2 * 5 + 1; win(c, in0 + 2, b - th + 13, 2, 4, 27, false, true); win(c, in0 + iw - w2 - 2, b - th + 13, 2, 4, 27, false, true);
      const belt = (y: number) => { R(c, tx + 8, y, tw - 16, 1, P.l4); R(c, tx + 8, y + 1, tw - 16, 1, P.l1); };
      belt(b - th + 45); const wx = Math.round(tx + tw / 2 - 8); win(c, wx, b - th + 53, 3, 4, 15, k === 2);
      belt(b - th + 73); if (slim) { win(c, wx, b - th + 82, 3, 4, 14, k === 1); belt(b - th + 102); } win(c, wx, b - (slim ? 38 : 37), 3, 4, 15, k === 1);
      leads(c, tx + 6, b - th + 1, tw - 12); crenel(c, tx + 8, b - th + 3, tw - 16);
      turret(c, tx - 2, b, 13, th + 11, k); turret(c, tx + tw - 11, b, 13, th + (k === 1 ? 11 : 18), k + 6); plinth(c, tx, b, tw);
    }
    const e = x0 + tw + mid - 6; ivy(c, x0 + 11, b, slim ? 24 : 30, 44, 4); ivy(c, mx + 6, b, slim ? 18 : 26, 34, 9); ivy(c, e + 9, b, slim ? 30 : 38, 58, 6, [P.b1, P.y1, P.y2, P.y3]); if (!slim) ivy(c, mx + 140, b, 24, 26, 2);
  }));
}

/** Rockefeller Chapel: a blunt south front with two needle turrets and one enormous window. The carillon tower stands off to the east. */
export function chapel(tall = false): Sprite {
  const [w, hB, rise, th, tw] = tall ? [92, 104, 13, 196, 48] : [84, 78, 11, 128, 42], x = 24, W = x + w + tw + 26, H = th + 26, b = H - 2, cx = x + w / 2;
  return outline(baked(W, H, (c) => {
    // the tower: buttressed corners, two tall louvred openings, an open crown
    const tx = x + w + 12, tb = b - 10, t0 = tb - th;
    stone(c, tx, t0 + 8, tw, th - 8, 7);
    const belt = (y: number) => { R(c, tx + 3, y, tw - 6, 1, P.l4); R(c, tx + 3, y + 1, tw - 6, 1, P.l1); }, bell = tall ? 66 : 42;
    for (const lx of [tx + tw / 2 - 11, tx + tw / 2 + 2]) { R(c, lx - 1, t0 + 16, 11, bell + 1, P.l4); R(c, lx + 9, t0 + 17, 1, bell, P.l1); for (let j = 0; j < bell; j++) { const cut = j < 4 ? [4, 3, 1, 1][j] : 0; R(c, lx + cut, t0 + 17 + j, 9 - cut * 2, 1, j % 5 === 4 ? P.l3 : j % 5 === 0 ? P.K : P.s0); } R(c, lx + 4, t0 + 18, 1, bell - 1, P.l3); R(c, lx - 1, t0 + 17 + (bell >> 1), 11, 3, P.l3); R(c, lx - 1, t0 + 17 + (bell >> 1), 11, 1, P.l4); }
    belt(t0 + bell + 22); for (let i = 0; i < 5; i++) { R(c, tx + tw / 2 - 15 + i * 7, t0 + bell + 26, 3, 7, P.l1); R(c, tx + tw / 2 - 15 + i * 7, t0 + bell + 26, 1, 7, P.s0); } belt(t0 + bell + 36);
    win(c, tx + tw / 2 - 5, t0 + bell + 44, 2, 4, tall ? 22 : 15, false, true); if (tall) win(c, tx + tw / 2 - 5, t0 + bell + 82, 2, 4, 15, false, true);
    for (const [px, side] of [[tx - 3, 0], [tx + tw - 7, 1]] as const) { stone(c, px, t0 + 3, 10, th - 3, 2); R(c, px, t0 + 3, 3, th - 3, side ? P.l3 : P.l4); R(c, px + 7, t0 + 3, 3, th - 3, side ? P.l1 : P.l2); for (const k of [0.36, 0.62]) { R(c, px - 1, t0 + th * k, 12, 2, P.l4); R(c, px - 1, t0 + th * k + 2, 12, 1, P.l1); } R(c, px - 1, t0 + 2, 12, 2, P.l4); R(c, px + 2, t0 - 3, 6, 5, P.l3); R(c, px + 2, t0 - 3, 2, 5, P.l4); R(c, px + 4, t0 - 6, 2, 3, P.l4); }
    leads(c, tx + 7, t0 + 9, tw - 14, 6); for (let i = 0; i < 4; i++) { R(c, tx + 9 + i * ((tw - 20) / 3), t0 + 1, 3, 10, P.l3); R(c, tx + 9 + i * ((tw - 20) / 3), t0 + 1, 1, 10, P.l4); } R(c, tx + 7, t0 + 9, tw - 14, 2, P.l4); R(c, tx + 7, t0 + 11, tw - 14, 1, P.l1);
    vine(c, tx, tb - 34, tw + 2, 32, 12, WINE, (u, v) => v * 0.9 + Math.abs(u - 0.5) * 0.3); plinth(c, tx - 2, tb, tw + 4);
    // the nave runs back behind the front, and a low aisle links it to the tower
    const f0 = b - hB, nx = x + 9, nw = w - 18; for (let k = -12; k < (tall ? 20 : 15); k++) { R(c, nx, f0 - 12 - k, nw, 1, k % 4 === 0 ? P.s1 : P.s2); R(c, nx + nw - 12, f0 - 12 - k, 12, 1, k % 4 === 0 ? P.s0 : P.s1); R(c, nx, f0 - 12 - k, 3, 1, P.l4); R(c, nx + nw - 3, f0 - 12 - k, 3, 1, P.l2); }
    stone(c, x + w - 4, b - 34, 22, 26, 3); R(c, x + w - 4, b - 36, 22, 3, P.l4); R(c, x + w - 4, b - 33, 22, 1, P.l1); win(c, x + w + 7, b - 26, 1, 4, 11);
    // the front, with saints in a row under the parapet
    stone(c, x, f0, w, hB, 11); R(c, x + w - 8, f0, 8, hB, P.l2);
    const gw = w / 2 - 6, step = (i: number) => Math.round(rise * (1 - Math.floor(Math.abs(i) / 7) * 7 / gw));
    for (let i = -gw; i < gw; i++) { const h = Math.max(2, step(i)); R(c, cx + i, f0 - h, 1, h + 1, P.l3); R(c, cx + i, f0 - h, 1, 2, P.l4); }
    for (let i = -28; i <= 28; i += 7) { const y = f0 - Math.max(2, step(i)) + 4; R(c, cx + i - 2, y, 4, 11, P.l1); R(c, cx + i - 1, y + 1, 2, 9, P.l4); D(c, cx + i, y + 5, P.l2); R(c, cx + i - 3, y, 1, 12, P.l4); }
    R(c, x + 6, f0 + 14, w - 12, 1, P.l4); R(c, x + 6, f0 + 15, w - 12, 1, P.l1); R(c, cx - 1, f0 - rise - 5, 2, 6, P.l4); R(c, cx - 2, f0 - rise - 3, 4, 1, P.l3);
    // the great window, set deep
    const wy = f0 + 18, wh = tall ? 50 : 34, hw = tall ? 19 : 17, tip = tall ? 24 : 19, k = (j: number, g: number) => { const u = (j + g) / tip; return Math.round(u < 1 ? (hw + g) * Math.pow(Math.max(0, u), 0.58) : hw + g); };
    for (const [g, col] of [[8, P.l1], [7, P.l4], [5, P.l2], [4, P.l4], [2, P.l1], [1, P.l4]] as const) for (let j = -g; j < wh; j++) R(c, cx - k(j, g), wy + j, k(j, g) * 2, 1, col);
    for (let j = 0; j < wh; j++) for (let i = -k(j, 0); i < k(j, 0); i++) { const pane = hash((i + 40) >> 2, j >> 2), warm = pane > 0.9 && j > tip; D(c, cx + i, wy + j, (j & 3) === 3 || (i + 40) % 4 === 3 ? P.s0 : warm ? P.y2 : pane > 0.55 ? P.s2 : P.s1); }
    for (const i of [-12, -4, 4, 12]) { const y0 = Math.round(tip * Math.pow(Math.abs(i) / hw, 1.7)) + 2; R(c, cx + i, wy + y0, 1, wh - y0, P.l4); }
    for (const [i, y] of [[-8, 13], [0, 10], [8, 13], [-4, 5], [4, 5]]) { for (const [a, e] of [[-3, 3], [-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1], [3, 3]]) D(c, cx + i + a, wy + y + e, P.l4); D(c, cx + i - 3, wy + y + 4, P.l4); D(c, cx + i + 3, wy + y + 4, P.l4); }
    R(c, cx - hw, wy + wh, hw * 2, 2, P.l4);
    // gallery of small statues over the portal
    const gy = wy + wh + 3; R(c, cx - 26, gy, 52, 1, P.l4); for (let i = -23; i <= 23; i += 5) { R(c, cx + i - 1, gy + 1, 3, 5, P.l1); D(c, cx + i, gy + 2, P.l4); R(c, cx + i, gy + 3, 1, 3, P.l4); } R(c, cx - 26, gy + 6, 52, 1, P.l4); R(c, cx - 26, gy + 7, 52, 1, P.l1);
    // two needle turrets
    for (const px of [x - 3, x + w - 9]) { stone(c, px, f0 - 14, 12, hB + 14, 5); R(c, px, f0 - 14, 4, hB + 14, P.l4); R(c, px + 9, f0 - 14, 3, hB + 14, P.l1); R(c, px + 3, f0 - 9, 2, 13, P.l1); R(c, px + 7, f0 - 9, 2, 13, P.l1); R(c, px - 1, f0 - 15, 14, 2, P.l4); R(c, px - 1, f0 + 8, 14, 2, P.l4); R(c, px - 1, f0 + 10, 14, 1, P.l1); for (let j = 0; j < 12; j++) { const q = Math.floor(j / 2); R(c, px + 6 - q, f0 - 27 + j, q * 2 + 1, 1, P.l3); R(c, px + 6 - q, f0 - 27 + j, Math.max(1, q), 1, P.l4); R(c, px + 6 + Math.ceil(q / 2) + 1, f0 - 27 + j, Math.floor(q / 2), 1, P.l1); } }
    // low outer piers and their creeper: wine on the west, rust on the east
    for (const [px, side] of [[x - 15, 0], [x + w + 1, 1]] as const) { const h = Math.round(hB * 0.42); stone(c, px, b - h, 14, h, 6); R(c, px, b - h, 3, h, side ? P.l3 : P.l4); R(c, px + 11, b - h, 3, h, P.l1); R(c, px - 1, b - h - 2, 16, 3, P.l4); R(c, px - 1, b - h + 1, 16, 1, P.l1); }
    const lowH = Math.round(hB * 0.38); vine(c, x - 15, b - lowH, 38, lowH - 3, 21, WINE, (u, v) => 0.24 + v * 0.6 + (1 - u) * 0.2); vine(c, cx + 14, b - lowH, 42, lowH - 3, 5, RUST, (u, v) => 0.24 + v * 0.5 + u * 0.16);
    // the portal
    const ph = tall ? 29 : 23, pw = 13; for (const [g, col] of [[5, P.l1], [4, P.l4], [2, P.l2], [1, P.l4], [0, P.K]] as const) for (let j = -g; j < ph; j++) { const u = (j + g) / 13, q = Math.round(u < 1 ? (pw + g) * Math.pow(Math.max(0, u), 0.52) : pw + g); R(c, cx - q, b - ph + j, q * 2, 1, col); }
    for (let j = 3; j < 10; j++) R(c, cx - 8 + (j < 5 ? 3 : 0), b - ph + j, 16 - (j < 5 ? 6 : 0), 1, j % 3 ? P.s1 : P.l2); R(c, cx - 11, b - ph + 10, 22, 2, P.l4); for (const dx of [-10, 2]) { R(c, cx + dx, b - ph + 12, 8, ph - 13, P.r1); R(c, cx + dx, b - ph + 12, 1, ph - 13, P.r2); R(c, cx + dx + 4, b - ph + 13, 1, ph - 14, P.r0); } R(c, cx - 1, b - ph + 12, 2, ph - 12, P.l4); D(c, cx - 4, b - 6, P.y2); D(c, cx + 3, b - 6, P.y2);
    R(c, cx - 20, b - 2, 40, 1, P.l4); R(c, cx - 22, b - 1, 44, 2, P.l3); R(c, cx - 22, b + 1, 44, 1, P.l1);
  }));
}

/** The horseman at the east end of the Midway. He has been about to leave since 1955. */
export const knight = (): Sprite => outline(baked(40, 58, (c) => {
  const B = { K: P.K, s: P.s2, S: P.s1, d: P.s0, l: "#a9b6b6", w: P.l4 };
  put(c, [
    "..............KK..........", ".............KllK.........", ".............KssK.........", ".............KKKK....K....", "............KlssK...KlK...", "...........KlssSSK.KlsK...", "...........KlsSSSKKKsssK..", "..........KlssSSKKlssKslK.", ".........KlssSSKKlsssK.KK.", "...KKKKKKKlsSSKlssssK.....", "..KSdKlllssKSKlsssSK......", ".KSdKlssssssKKssssSK......", ".KdKKlsssssssssssSdK......", ".KdKKssssssssssssSdK......", ".KdKKSssssssssssSdK.......", "..K.KSSsSSSSSSSssdK.......", "....KSSdKKKKKKSSsKdK......", "....KSdK......KSdKKdK.....", "...KSdK.......KSdK.KdK....", "...KSK........KSdK.KK.....", "...KSdK.......KSdK........", "....KsK.......KssK........", "....KKK.......KKKK........",
  ], 7, 2, B);
  R(c, 18, 8, 1, 14, P.b0); // lance
  R(c, 6, 25, 28, 3, P.l4); R(c, 6, 28, 28, 1, P.l1); R(c, 8, 29, 24, 17, P.l3); R(c, 8, 29, 3, 17, P.l4); R(c, 27, 29, 5, 17, P.l1); R(c, 13, 33, 13, 8, P.l2); R(c, 14, 35, 11, 1, P.l1); R(c, 14, 37, 9, 1, P.l1);
  R(c, 5, 46, 30, 3, P.l4); R(c, 5, 49, 30, 2, P.l1); R(c, 2, 51, 36, 3, P.l4); R(c, 2, 54, 36, 2, P.l1);
}));
/** A Monster of the Midway. He came with the nickname and never left. */
export const monster = (k: 0 | 1): Sprite => { const m = { K: P.K, M: P.M, m: P.r0, y: P.y2, G: P.g1, L: P.g3, l: P.g4, w: P.W, O: P.g0 }; const body = [
  "....KKKKKKKK....", "..KKMMMMMMMMKK..", ".KyKMMMwwMMMKyK.", ".KKMMMMwwMMMMKK.", ".KMMMMMMMMMMMmK.", ".KMKKKKKKKKKKmK.", "KlLwwKLLLwwKLLGK", "KlLwKKLLLwKKLLGK", "KlLLLLLLLLLLLGGK", "KLLKwKKwKKwKLGGK", "KLLLKKKKKKKLLGGK", ".KLLLLLLLLLLGGK.", ".KLlLLLlLLLGGGK."];
  return outline(baked(20, 19, (c) => { put(c, body, 2, 1 + k, m); put(c, k ? ["..KLLK...KGGK..."] : ["..KLLK...KGGK...", "..KKKK...KKKK..."], 2, 14 + k, m); })); };

/** The bookshop on 57th is down a flight of steps, under somebody's apartment. */
export const basementBooks = (w = 86): Sprite => outline(baked(w + 8, 118, (c) => {
  const x = 4, b = 116, top = b - 92;
  R(c, x, top - 10, w, 11, P.s1); R(c, x, top - 10, w, 2, P.l2); R(c, x + 10, top - 14, 10, 12, P.r1); R(c, x + 9, top - 15, 12, 2, P.l3); brick(c, x, top, w, 92, undefined, 12);
  R(c, x - 1, top - 2, w + 2, 5, P.l3); R(c, x - 1, top - 2, w + 2, 1, P.l4); R(c, x, top + 3, w, 1, P.plum); for (let i = 2; i < w - 3; i += 5) R(c, x + i, top + 4, 2, 2, P.l2);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { const wx = x + 7 + i * 20, wy = top + 11 + f * 24, lit = (i + f * 3) % 5 === 1; R(c, wx - 1, wy - 2, 14, 2, P.l4); R(c, wx, wy, 12, 16, P.l4); R(c, wx + 1, wy, 10, 15, lit ? P.y2 : P.s0); R(c, wx + 1, wy + 1, 4, 5, lit ? P.y3 : P.s1); R(c, wx + 1, wy + 7, 10, 1, P.l3); R(c, wx - 1, wy + 15, 14, 2, P.l3); if (i === 2) { R(c, wx, wy + 13, 12, 3, P.g1); for (let q = 0; q < 6; q++) D(c, wx + 1 + q * 2, wy + 12, q & 1 ? P.r3 : P.y2); } }
  R(c, x, b - 34, w, 2, P.l4); R(c, x, b - 32, w, 1, P.l1);
  // the shop front, half under the pavement
  R(c, x + 3, b - 29, 50, 24, P.b0); R(c, x + 5, b - 27, 46, 20, P.y1); for (let k = 0; k < 2; k++) { for (let i = 0; i < 46; i += 2) { const hh = 5 + (hash(i, k + 3) * 3 | 0); R(c, x + 5 + i, b - 18 + k * 10 - hh, 2, hh, [P.r2, P.blue, P.y3, P.g1, P.l4, P.M, P.w2][Math.floor(hash(i + 2, k) * 7)]); } R(c, x + 5, b - 18 + k * 10, 46, 1, P.b1); } for (const i of [15, 31]) R(c, x + 5 + i, b - 27, 1, 20, P.b0);
  R(c, x + 1, b - 5, 54, 5, P.K); for (let i = 0; i < 6; i++) R(c, x + 4 + i * 8, b - 5 + (i >> 1), 8, 1, P.l1); // steps down
  for (let i = 0; i < 54; i += 4) R(c, x + 1 + i, b - 10, 1, 10, P.s0); R(c, x + 1, b - 11, 54, 1, P.s1); // railing
  door(c, x + w - 23, b, 13, 23, P.g1);
}));
/** Navy board, gold letters, on an iron arm. */
export const hangingSign = (): Sprite => outline(baked(34, 30, (c) => { R(c, 1, 2, 32, 1, P.K); R(c, 1, 0, 2, 5, P.K); for (const x of [8, 26]) R(c, x, 3, 1, 4, P.K); R(c, 4, 7, 28, 20, P.s0); R(c, 5, 8, 26, 1, P.y2); R(c, 5, 25, 26, 1, P.y2); text(c, "57TH", 10, 11, P.y3); text(c, "BOOKS", 8, 18, P.y2); }));
/** Outside the used bookshop: take one, they need the shelf. */
export const freeBox = (): Sprite => outline(baked(28, 22, (c) => { for (let i = 0; i < 11; i++) { const hh = 4 + (hash(i, 8) * 4 | 0); R(c, 3 + i * 2, 8 - hh + 3, 2, hh, [P.r2, P.blue, P.y2, P.g2, P.l4, P.M, P.w2][Math.floor(hash(i, 4) * 7)]); } R(c, 1, 9, 26, 11, P.p1); R(c, 1, 9, 26, 1, P.p2); R(c, 23, 10, 4, 10, P.b1); R(c, 5, 11, 17, 7, P.l4); text(c, "FREE", 6, 12, P.M); }));

export const all = (): Sprite[] => [cobbGate(), cloister(34, 1), bridgeFront(), bridgeBack(), reeds(8, 2), chapel(), chapel(true), harper(), harper(true), knight(), monster(0), monster(1), basementBooks(), hangingSign(), freeBox()];
