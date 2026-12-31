import { type Bake, blank, dither, hash, type Ctx, type Sprite } from "@/pixel/kit";
import { dots, figure, grain, line, mid, oval, P, poly, r, text } from "./draw";
import { VH, VW } from "./floors";

export const HALF = VW / 2, JAMB = 8, PLATE = 54, UP = 420, ROOF = 196;
const sheet = (w: number, h: number, draw: (c: Ctx) => void): Sprite => { const img = document.createElement("canvas"); img.width = w; img.height = h; draw(img.getContext("2d")!); return { img, w, h }; };

/** Button rows below the four floors nobody asked about. */
export const BUTTONS = [27, 41, 56, 68, 80, 92, 104, 122];
export const buttonAt = (cx: number) => cx - HALF - JAMB - PLATE + 14;
export const plateTop = -146;

const flyer = (w: number, h: number, paper: string, draw: (c: Ctx) => void) => sheet(w + 4, h + 5, (c) => { r(c, 3, 4, w, h, P.wood0); r(c, 1, 2, w, h, paper); draw(c); r(c, 1, h + 1, w, 1, P.tan); for (const x of [0, w - 5]) { r(c, x, 0, 7, 4, P.sand); r(c, x, 0, 7, 1, P.cream); } });
function flyers() {
  return [
    flyer(34, 46, P.cream, (c) => { mid(c, "LOST", 18, 7, P.red); r(c, 8, 15, 20, 14, P.sand); r(c, 10, 18, 16, 3, P.white); r(c, 20, 21, 4, 6, P.white); r(c, 20, 23, 4, 1, P.red); mid(c, "1 SCARF", 18, 32, P.ink); mid(c, "WARM", 18, 39, P.ink); }),
    flyer(38, 44, P.yellow, (c) => { mid(c, "SCAV", 20, 7, P.maroon, 2); mid(c, "NEEDED:", 20, 21, P.ink); mid(c, "1 KILN", 20, 28, P.ink); mid(c, "1 ALIBI", 20, 35, P.ink); }),
    flyer(36, 40, P.blue3, (c) => { mid(c, "A CAPP", 19, 7, P.navy); mid(c, "ELLA", 19, 14, P.navy); oval(c, 13, 27, 3, 2.5, P.navy); oval(c, 24, 25, 3, 2.5, P.navy); r(c, 15, 21, 1, 6, P.navy); r(c, 26, 19, 1, 6, P.navy); r(c, 15, 20, 12, 2, P.navy); mid(c, "(AGAIN)", 19, 33, P.navy); }),
    flyer(38, 48, P.white, (c) => { mid(c, "MIDTERMS", 20, 7, P.maroon); mid(c, "WEEKS", 20, 15, P.ink); mid(c, "3 TO 9", 20, 22, P.ink); for (let i = 0; i < 7; i++) { if (i === 2 || i === 5) continue; r(c, 2 + i * 5, 32, 4, 18, P.ice); r(c, 3 + i * 5, 34, 1, 12, P.steel2); } r(c, 1, 31, 38, 1, P.steel3); r(c, 12, 32, 4, 18, P.wood2); r(c, 27, 32, 4, 18, P.wood2); }),
  ];
}

export type Car = { wall: Sprite; leaf: [Sprite, Sprite]; left: number; right: number };
/** Everything that never moves: walls, floor, ceiling, frame. The floor line sits at y = UP and the doorway is left empty. */
export function buildWall(w: number, h: number, cx: number, plate: boolean, notices: boolean): Sprite {
  const L = cx - HALF - JAMB - (plate ? PLATE + 3 : 3), R = cx + HALF + JAMB, x0 = L >= 5 ? L : 0, x1 = w - R > 60 ? w - 14 : w, top = UP - ROOF;
  return sheet(w, UP + h, (c) => {
    // Ceiling with one honest fluorescent panel.
    r(c, 0, 0, w, top, P.steel1); dots(c, 0, 0, w, top, P.steel0, (_, y) => 1 - y / top); for (let i = -9; i < 10; i++) line(c, cx + i * 34, top, cx + i * 78, top - 150, P.steel0);
    for (const d of [16, 44, 88]) r(c, 0, top - d, w, 1, P.steel0);
    poly(c, [[cx - 62, top - 7], [cx + 62, top - 7], [cx + 96, top - 42], [cx - 96, top - 42]], P.ink); poly(c, [[cx - 60, top - 9], [cx + 60, top - 9], [cx + 90, top - 40], [cx - 90, top - 40]], P.cream);
    for (let i = -5; i < 6; i++) line(c, cx + i * 11, top - 9, cx + i * 16.5, top - 40, P.sand); r(c, cx - 74, top - 24, 148, 1, P.sand); r(c, cx - 28, top - 13, 3, 2, P.ink); r(c, cx + 31, top - 17, 4, 1, P.ink); // two flies
    // Veneer, in panels, with steel strips between.
    r(c, 0, top, w, ROOF, P.wood2);
    const panel = (a: number, b: number, s: number) => { if (b - a < 3) return; grain(c, a, top + 6, b - a, ROOF - 18, P.wood2, P.wood1, P.wood3, s); r(c, a, top + 6, 1, ROOF - 18, P.wood3); r(c, b - 1, top + 6, 1, ROOF - 18, P.wood0); dots(c, a, top + 6, b - a, 22, P.wood4, (_, y) => 0.42 - y / 50); dots(c, a, UP - 60, b - a, 48, P.wood1, (_, y) => y / 70); };
    const strip = (x: number) => { r(c, x, top, 3, ROOF, P.steel2); r(c, x, top, 1, ROOF, P.steel4); r(c, x + 2, top, 1, ROOF, P.steel0); for (let y = top + 16; y < UP; y += 40) r(c, x + 1, y, 1, 1, P.ink); };
    panel(x0, cx - HALF, 2); panel(cx - HALF, cx + HALF, 3); for (let x = R, i = 0; x < x1; x += 58, i++) { panel(x + (i ? 3 : 0), Math.min(x + 58, x1), 10 + i); if (i) strip(x); }
    r(c, 0, top, w, 5, P.steel1); r(c, 0, top + 4, w, 1, P.ink); r(c, 0, top, w, 1, P.steel3);
    // Kick plate and handrail.
    r(c, 0, UP - 12, w, 12, P.steel2); r(c, 0, UP - 12, w, 1, P.steel4); r(c, 0, UP - 1, w, 1, P.ink); for (let i = 0; i < w / 9; i++) r(c, Math.floor(hash(i, 5) * w), UP - 10 + Math.floor(hash(i, 6) * 8), 5, 1, hash(i, 7) > 0.5 ? P.steel1 : P.steel3);
    if (x1 - R > 40) { r(c, R + 6, UP - 57, x1 - R - 10, 6, P.ink); r(c, R + 6, UP - 56, x1 - R - 10, 4, P.steel3); r(c, R + 6, UP - 56, x1 - R - 10, 1, P.steel5); for (let x = R + 16; x < x1 - 10; x += 60) r(c, x, UP - 52, 4, 4, P.steel1); }
    // Side walls, folding toward us.
    if (x0) { poly(c, [[0, top - x0], [x0, top], [x0, UP], [0, UP + x0]], P.wood1); r(c, x0 - 1, top, 1, ROOF, P.wood0); poly(c, [[0, UP - 14 + x0], [x0, UP - 12], [x0, UP], [0, UP + x0]], P.steel1); }
    if (x1 < w) { const d = w - x1; poly(c, [[x1, top], [w, top - d], [w, UP + d], [x1, UP]], P.wood1); r(c, x1, top, 1, ROOF, P.wood0); poly(c, [[x1, UP - 12], [w, UP - 14 + d], [w, UP + d], [x1, UP]], P.steel1); line(c, x1 + 1, UP - 56, w, UP - 52, P.steel3, 3); }
    // Flyers, tape, history.
    const fl = flyers(); if (notices && x1 - R > 90) { let x = R + 12; const ys = [ROOF - 12, ROOF - 18, ROOF - 9, ROOF - 16]; for (let i = 0; x + 40 < x1 - 2 && i < 4; i++) { const f = fl[[1, 0, 3, 2][i]]; c.drawImage(f.img, x, UP - ys[i]); x += f.w + 9; } }
    // Frame.
    const a = cx - HALF - JAMB, y = UP - VH - 7; r(c, a - 1, y - 1, VW + JAMB * 2 + 2, VH + 8, P.ink); r(c, a, y, VW + JAMB * 2, VH + 7, P.steel3); r(c, a, y, VW + JAMB * 2, 1, P.steel5); r(c, a, y, 2, VH + 7, P.steel4); r(c, a + 5, y + 5, 3, VH + 2, P.steel1); r(c, cx + HALF, y + 5, 2, VH + 2, P.steel4); r(c, cx + HALF + 5, y, 3, VH + 7, P.steel2); r(c, a + 5, y + 5, VW + 6, 2, P.steel1);
    for (let i = 0; i < 26; i++) r(c, a + 2 + Math.floor(hash(i, 31) * 3), y + 4 + Math.floor(hash(i, 32) * VH), 1, 3 + Math.floor(hash(i, 33) * 8), hash(i, 34) > 0.5 ? P.steel2 : P.steel5);
    r(c, cx + HALF + 1, UP - 74, 5, 4, P.rose); r(c, cx + HALF + 2, UP - 75, 3, 1, P.rose); r(c, cx + HALF + 2, UP - 74, 1, 1, P.cream); r(c, cx + HALF + 5, UP - 72, 1, 2, P.red); // gum
    // Dial.
    const dy = UP - VH - 9; for (let k = 33; k > 0; k--) { const col = k > 31 ? P.ink : k > 29 ? P.brass3 : k > 27 ? P.brass1 : k > 26 ? P.ink : P.cream; c.fillStyle = col; for (let j = 0; j <= k; j++) { const e = Math.floor(Math.sqrt(Math.max(0, k * k - j * j))); c.fillRect(cx - e, dy - j, e * 2 + 1, 1); } }
    r(c, cx - 34, dy + 1, 69, 3, P.ink); r(c, cx - 33, dy, 67, 2, P.brass2); r(c, cx - 33, dy, 67, 1, P.brass3);
    ["1", "X", "A", "B", "V", "T", "C", ""].forEach((s, i) => { const q = Math.PI * (1 - (i + 0.5) / 8), X = cx + Math.cos(q) * 20, Y = dy - Math.sin(q) * 20; if (s) text(c, s, X - 1, Y - 2, i > 3 ? P.maroon : P.ink); else { r(c, X - 1, Y - 1, 3, 3, P.orange); r(c, X, Y, 1, 1, P.yellow); } const o = Math.PI * (1 - i / 8); if (i) line(c, cx + Math.cos(o) * 24, dy - Math.sin(o) * 24, cx + Math.cos(o) * 26, dy - Math.sin(o) * 26, P.tan); });
    // Capacity plaque and the bell.
    if (cx + 92 <= w) { r(c, cx + 42, UP - 170, 48, 22, P.ink); r(c, cx + 43, UP - 169, 46, 20, P.brass2); r(c, cx + 43, UP - 169, 46, 1, P.brass3); r(c, cx + 43, UP - 150, 46, 1, P.brass1); mid(c, "CAPACITY", cx + 66, UP - 166, P.brass0); mid(c, "1 THESIS", cx + 66, UP - 158, P.brass0); }
    r(c, cx - 64, UP - 168, 16, 4, P.steel1);
    // Button plate.
    if (plate) {
      const X = cx - HALF - JAMB - PLATE + 2, Y = UP + plateTop, W = PLATE - 5, H = 138; r(c, X - 1, Y - 1, W + 2, H + 2, P.ink); r(c, X, Y, W, H, P.steel3); r(c, X, Y, W, 1, P.steel5); r(c, X, Y, 1, H, P.steel5); r(c, X + W - 2, Y, 2, H, P.steel2); r(c, X, Y + H - 2, W, 2, P.steel2);
      for (let i = 0; i < 40; i++) r(c, X + 2 + Math.floor(hash(i, 41) * (W - 14)), Y + 2 + Math.floor(hash(i, 42) * (H - 6)), 9, 1, hash(i, 43) > 0.5 ? P.steel4 : P.steel2);
      for (const [a, b] of [[2, 2], [W - 4, 2], [2, H - 4], [W - 4, H - 4]]) { r(c, X + a, Y + b, 2, 2, P.steel1); }
      ["5", "4", "3", "2"].forEach((s, i) => { const bx = X + 5 + i * 10, by = Y + 8; r(c, bx - 1, by - 1, 9, 9, P.steel1); r(c, bx, by, 7, 7, P.steel4); text(c, s, bx + 2, by + 1, P.steel0); });
      line(c, X + 3, Y + 7, X + 41, Y + 15, P.sand, 3); line(c, X + 3, Y + 7, X + 41, Y + 15, P.cream); // taped off
      const tape = (i: number, lines: string[], tilt = 0, col: string = P.sand) => { const ww = Math.max(...lines.map((s) => [...s].length * 4 + (s.includes("M") || s.includes("N") ? 2 : 0))) + 3, yy = Y + BUTTONS[i] - lines.length * 3 - 1, xx = X + 18; for (let k = 0; k < ww; k++) r(c, xx + k, yy + Math.round((k / ww) * tilt), 1, lines.length * 6 + 3, col); lines.forEach((s, j) => text(c, s, xx + 2, yy + 2 + j * 6 + (tilt > 0 ? 1 : 0), P.ink)); };
      for (const [i, s] of [[0, "1"], [2, "A"], [3, "B"]] as const) { r(c, X + 18, Y + BUTTONS[i] - 4, 9, 9, P.ink); text(c, s, X + 21, Y + BUTTONS[i] - 2, P.white); r(c, X + 30, Y + BUTTONS[i], 11, 1, P.steel1); }
      tape(1, ["EX", "LIBRIS"], 1, P.cream); tape(4, ["VAULT"], -1); tape(5, ["TUNNEL"], 1, P.yellow); tape(6, ["COURT"], 1); 
    }
    // Sill and vinyl.
    r(c, 0, UP, w, h, P.wine); r(c, cx - HALF - 8, UP, VW + 16, 6, P.steel2); r(c, cx - HALF - 8, UP, VW + 16, 1, P.steel5); r(c, cx - HALF - 8, UP + 2, VW + 16, 1, P.ink); r(c, cx - HALF - 8, UP + 4, VW + 16, 1, P.steel0);
    const rows = [6, 12, 20, 31, 46, 66, 92, 126, 170, 230, 330, 460]; for (let j = 0; j + 1 < rows.length && rows[j] < h; j++) for (let i = -16; i < 16; i++) { if ((i + j) & 1) continue; const f = (X: number, y: number) => cx + X * 26 * (1 + y * 0.013); poly(c, [[f(i, rows[j]), UP + rows[j]], [f(i + 1, rows[j]), UP + rows[j]], [f(i + 1, rows[j + 1]), UP + rows[j + 1]], [f(i, rows[j + 1]), UP + rows[j + 1]]], P.maroon); }
    for (let i = 0; i < w / 6; i++) { const X = hash(i, 81) * w, y = 8 + hash(i, 82) * Math.min(h, 60); r(c, X, UP + y, 3 + hash(i, 83) * 9, 1, hash(i, 84) > 0.6 ? P.rose : P.plum); }
    if (x0) poly(c, [[0, UP + x0], [x0, UP], [0, UP]], P.wood0); r(c, 0, UP + 6, w, 2, P.plum);
    c.clearRect(cx - HALF, UP - VH, VW, VH);
  });
}

export function buildLeaves(): [Sprite, Sprite] {
  const make = (right: boolean) => sheet(HALF, VH, (c) => {
    r(c, 0, 0, HALF, VH, P.steel3); const tone = [P.steel2, P.steel3, P.steel4, P.steel4, P.steel5, P.steel4, P.steel3, P.steel3, P.steel2, P.steel2];
    for (let i = 0; i < 10; i++) r(c, i * 8.4, 0, 9, VH, tone[right ? (i + 4) % 10 : i]); for (let i = 1; i < 10; i++) dots(c, i * 8.4 - 3, 0, 6, VH, tone[right ? (i + 4) % 10 : i], (x) => x / 6);
    for (let i = 0; i < 90; i++) if (right || hash(i, 91) < 0.12 || hash(i, 91) > 0.78 || hash(i, 93) < 0.5) r(c, Math.floor(hash(i, 91) * HALF), Math.floor(hash(i, right ? 92 : 93) * VH), 1, 4 + Math.floor(hash(i, 94) * 16), hash(i, 95) > 0.5 ? P.steel2 : P.steel4);
    const e = right ? 0 : HALF - 3; r(c, e, 0, 3, VH, P.steel0); r(c, right ? 3 : HALF - 4, 0, 1, VH, P.steel5); r(c, 0, 0, HALF, 2, P.steel1); r(c, 0, VH - 16, HALF, 16, P.steel2); r(c, 0, VH - 16, HALF, 1, P.steel5); for (let i = 0; i < 14; i++) r(c, Math.floor(hash(i, 96) * 76), VH - 13 + Math.floor(hash(i, 97) * 10), 6, 1, i % 2 ? P.steel1 : P.steel4);
    const X = right ? 9 : 28, W = 46, H = 70; r(c, X - 3, 9, W + 6, H + 6, P.steel1); r(c, X - 2, 10, W + 4, H + 4, P.steel5); r(c, X - 1, 11, W + 3, H + 3, P.steel2); r(c, X, 12, W, H, P.ink);
    // Lower part: decades of keys and opinions.
    if (!right) { text(c, "HEGEL", 28, 88, P.steel0); text(c, "WAS HERE", 28, 95, P.steel0); text(c, "NOT YET", 30, 104, P.maroon); } else { r(c, 7, 90, 51, 18, P.ink); r(c, 8, 91, 49, 16, P.yellow); mid(c, "DO NOT HOLD", 32.5, 93, P.ink); mid(c, "THE DOOR", 32.5, 100, P.maroon); r(c, 52, 104, 6, 4, P.steel3); }
    c.clearRect(X + 1, 13, W - 2, H - 2);
    // Wired glass, thin enough to see who is out there.
    c.fillStyle = P.steel1; for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) if (((x + y) % 14 === 0 || (x - y + 140) % 14 === 0) && (x + y) % 2 === 0) c.fillRect(X + 1 + x, 13 + y, 1, 1);
    for (let i = 0; i < 12; i++) r(c, X + 4 + i, 30 - i, 2, 1, P.steel5); for (let i = 0; i < 6; i++) r(c, X + 5 + i, 35 - i, 1, 1, P.steel5);
  });
  return [make(false), make(true)];
}

const wash = (c: Ctx, col: string, k: number, x: number, y: number, w: number, h: number) => { c.globalAlpha = k; r(c, x, y, w, h, col); c.globalAlpha = 1; };
/** Light from the open doors on the floor: flat steps, stronger near the sill. */
export const spillSprite = (tone: [string, string]): Sprite => sheet(VW + 60, 50, (c) => {
  for (let y = 0; y < 50; y++) { const g = Math.round(y * 0.55), k = y < 7 ? 0.62 : y < 16 ? 0.46 : y < 28 ? 0.32 : y < 40 ? 0.2 : 0.1; wash(c, tone[1], k, 30 - g, y, VW + g * 2, 1); if (y < 34) wash(c, tone[0], k * 0.7, 42 - Math.round(y * 0.45), y, VW - 24 + Math.round(y * 0.45) * 2, 1); }
});

/** The same light through a door that is only ajar. */
export const slitSprite = (tone: [string, string]): Sprite => sheet(110, 40, (c) => { for (let y = 0; y < 40; y++) { const e = 23 + Math.round(y * 0.6), k = y < 6 ? 0.66 : y < 14 ? 0.48 : y < 24 ? 0.32 : y < 32 ? 0.2 : 0.1; wash(c, tone[1], k, 55 - e, y, e * 2, 1); wash(c, tone[0], k * 0.6, 55 - e + 6, y, e * 2 - 12, 1); } });

/** What a one in a Maroonillion does to a small room: hard-edged light leaning out of the doorway, in three steps. Four turns of the same fan. */
export function* beams(w: number, h: number, cx: number, fy: number, plate: boolean, f: number): Bake<Sprite> {
  const s = blank(w, h), c = s.img.getContext("2d")!;
  const x0 = cx - HALF - 5, x1 = cx + HALF + 4, y0 = fy - VH - 5, my = fy - VH * 0.45, px = buttonAt(cx) - 13, im = c.createImageData(w, h), d = im.data;
  const rgb = [P.cream, P.brass3, P.brass2].map((q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x === 0 && y % 16 === 15) yield;
    const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - fy); if (!dx && !dy) continue;
    if (plate && x >= px && x < px + PLATE - 3 && y >= fy + plateTop - 1 && y < fy - 7) continue;
    if (y < fy - VH - 5 && Math.hypot(x - cx, y - (fy - VH - 9)) < 34) continue;
    if (x >= cx + 41 && x < cx + 92 && y >= fy - 171 && y < fy - 147) continue;
    const q = Math.hypot(dx, dy) / (y > fy ? 90 : 150) + (dither(x, y, 0.5) ? 0.012 : -0.012); if (q > 1) continue; // out of reach, ray or not
    const a = (Math.atan2(y - my, x - cx) / (Math.PI * 2)) * 18 + f / 4, ray = a - Math.floor(a) < 0.5;
    const R = Math.hypot(x - cx, (y - my) * 1.15) + (dither(x, y, 0.5) ? 2 : -2), step = R < 128 ? 0 : R < 178 ? 1 : 2; if (q > (ray ? 1 : 0.03)) continue;
    const k = (ray ? [0.8, 0.5, 0.26][step] * (R > 236 ? 0.55 : 1) : 0.8), i = (y * w + x) * 4, col = rgb[step]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.round(k * 255);
  }
  c.putImageData(im, 0, 0); return s;
}

export const bell = figure.bind(null, 22, 22, (c: Ctx) => { oval(c, 11, 11, 9, 9, P.maroon); oval(c, 10, 10, 7.5, 7.5, P.red); oval(c, 8, 8, 3, 2.5, P.rose); r(c, 10, 10, 3, 3, P.brass2); r(c, 10, 10, 1, 1, P.brass3); });
