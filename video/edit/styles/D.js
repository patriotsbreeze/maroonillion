// The handheld game trailer. 3 beats to a bar, 28 frames to a beat, and every cut is on a bar line.
import { g, C, W, H, snap, rect, clip, within, clamp, ease } from "../lib.js";
const F = new FontFace("Start", "url(/edit/styles/D-pressstart.woff2)"); document.fonts.add(await F.load()); // Press Start 2P, from the game itself (SIL OFL)
export const BEAT = 28, T = { cart: 0, boot: 84, four: 252, select: 336, kuvia: 504, descent: 672, elevator: 840, quad: 1008, rare: 1176, fight: 1260, end: 1596, stop: 1800 }, frames = T.stop;
const N = (s) => `D-${s}`, GOLD = "#ffcf4d", MENU = 168;

// ---- The console's own look: cream paper, thick outline, battlements along the top like every roof on the quads ----
/** Capitals are 7 font pixels high and every letter is 8 wide. */
function say(s, x, y, p, { color = C.ink, align = "left", edge = "" } = {}) {
  g.font = `${8 * p}px Start`; const w = s.length * 8 * p - p, X = Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x), put = (a, b) => [...s].forEach((c, i) => g.fillText(c, X + i * 8 * p + a, y + b)); // letter by letter: the font joins f and i
  if (edge) { g.fillStyle = edge; for (const [a, b] of [[-p, 0], [p, 0], [0, -p], [0, p], [-p, -p], [p, -p], [-p, p], [p, p], [-p, 2 * p], [0, 2 * p], [p, 2 * p]]) put(a, b); } g.fillStyle = color; put(0, 0); return w;
}
function box(x, y, w, h, { fill = C.paper, line = C.night, trim = C.accent } = {}) {
  const p = 12; rect(x - p, y, w + 2 * p, h, line); rect(x, y - p, w, h + 2 * p, line); rect(x, y + h + p, w, p, line);
  for (let i = ((w - 2 * p) % (4 * p)) / 2; i + 2 * p <= w; i += 4 * p) rect(x + i, y - 2 * p, 2 * p, p, line);
  rect(x, y, w, h, fill); rect(x, y, w, 6, trim); rect(x, y + h - 6, w, 6, trim); rect(x, y, 6, h, trim); rect(x + w - 6, y, 6, h, trim);
  for (const [a, b] of [[0, 0], [w - 18, 0], [0, h - 18], [w - 18, h - 18]]) rect(x + a, y + b, 18, 18, trim);
}
const pointer = (x, y, p, c = C.accent) => { for (let i = 0; i < 4; i++) rect(x + i * p, y + i * p, p, (7 - 2 * i) * p, c); };
const FLAME = ["...#....", "...##...", ".#.###..", ".####.#.", "########", "########", ".######.", "..####.."];
/** Menu wallpaper: little flames, drifting one art pixel at a time. */
function paper(n, a = C.yarn, b = C.yarn2) {
  rect(0, 0, W, H, a); const s = Math.floor(n / 2) * 4 % 192; g.fillStyle = b;
  for (let j = -2; j < 13; j++) for (let i = -2; i < 21; i++) if ((i + j) % 2 === 0) FLAME.forEach((r, v) => [...r].forEach((c, u) => c === "#" && g.fillRect(i * 96 + s + u * 8 + 16, j * 96 + s + v * 8 + 16, 8, 8)));
}
/** The logo type (Pixelify Bold) on its own grid: 15 cells high, strokes 3 wide, one number for each row of a letter. */
const LETTERS = {M:[7196,7196,32639,30583,30583,30583,30711,29127,29127,29127,29127,29127,29127,28679,28679],a:[0,0,0,0,2032,2032,8188,7196,7196,7196,7196,7196,8191,2039,2039],r:[0,0,0,0,508,508,2047,1799,1799,1792,1792,1792,1792,1792,1792],o:[0,0,0,0,508,508,2047,1799,1799,1799,1799,1799,2047,508,508],n:[0,0,0,0,2044,2044,2047,1799,1799,1799,1799,1799,1799,1799,1799],i:[7,7,7,0,7,7,7,7,7,7,7,7,7,7,7],l:[7,7,7,7,7,7,7,7,7,7,7,7,7,7,7]}, NAME = (() => {
  const w = [..."Maroonillion"].reduce((a, c) => a + ({ M: 15, a: 13, i: 3, l: 3 }[c] ?? 11) + 3, 0) - 3, grid = () => Array.from({ length: 21 }, () => new Uint8Array(w + 4)), face = grid(), drop = grid(), edge = grid(); let x = 2;
  for (const c of "Maroonillion") { const n = { M: 15, a: 13, i: 3, l: 3 }[c] ?? 11; LETTERS[c].forEach((r, v) => { for (let u = 0; u < n; u++) if (r >> (n - 1 - u) & 1) { face[v + 2][x + u] = 1; drop[v + 4][x + u] = 1; } }); x += n + 3; }
  for (let v = 0; v < 21; v++) for (let u = 0; u < w + 4; u++) if (face[v][u] || drop[v][u]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (edge[v + b]?.[u + a] === 0) edge[v + b][u + a] = 1;
  for (const r of edge) for (let u = 1; u < w + 3; u++) if (!r[u] && r[u - 1] && r[u + 1]) r[u] = 1; // no slits
  return { w: w + 4, face, drop, edge };
})();
/** y is the baseline and h the size of one cell. shine is a column of light, -1 for none. */
function logo(x, y, h, shine = -1, plain = "") {
  const { w, face, drop, edge } = NAME, X = snap(x - w * h / 2), Y = y - 17 * h, lay = (m, c, ok = () => true) => { g.fillStyle = c; m.forEach((r, v) => { for (let u = 0; u < w; u++) if (r[u] && ok(u, v)) g.fillRect(X + u * h, Y + v * h, h, h); }); };
  if (plain) return lay(face, plain); lay(edge, C.night); lay(drop, C.yarn2); lay(face, C.logo); lay(face, C.logoHi, (u, v) => v < 6);
  if (shine >= 0 && shine <= 1) { const q = Math.round(-10 + (w + 10) * shine); lay(face, C.cream, (u) => (u >= q && u < q + 7) || (u >= q + 9 && u < q + 11)); }
}
/** Columns fall away in turn, from the middle. t runs 0 to 1. */
async function gates(t, draw) {
  if (t >= 1) return draw(); if (t <= 0) return; g.save(); g.beginPath(); const n = 16, w = W / n;
  for (let i = 0; i < n; i++) { const k = clamp(t * 2 - Math.abs(i - 7.5) / 7.5 * 1), h = snap(H * k, 12); if (h > 0) g.rect(i * w, i % 2 ? H - h : 0, w, h); } g.clip(); await draw(); g.restore();
}

// ---- Shots ----
const CART = { x: 288, w: 1344 };
async function cart(i) {
  rect(0, 0, W, H, C.paper2); for (let k = 0; k < 9; k++) rect(0, k * 120 + 60, W, 60, "#cbb6b8");
  const bob = i < 58 ? [0, 0, 4, 8, 8, 4][Math.floor(i / 9) % 6] : 0, k = i - 64, y = k < 0 ? 84 + bob - (i >= 58 ? 24 : 0) : Math.min(620, 60 + 3.4 * k * k), { x, w } = CART;
  // The slot behind, the cartridge, then the front of the machine.
  rect(216, 888, 1488, 60, C.night);
  for (let m = 0; m < w; m += 210) rect(x + m - 12, y - 48, 108, 60, C.night); rect(x - 12, y, w + 24, 900, C.night); for (let m = 0; m < w; m += 210) rect(x + m, y - 36, 84, 60, C.accent);
  rect(x, y + 12, w, 888, C.accent); rect(x, y + 12, 12, 888, "#b63f48"); rect(x + w - 12, y + 12, 12, 888, C.yarn2);
  const lx = x + 48, ly = y + 48, lw = w - 96; rect(lx - 12, ly - 12, lw + 24, 756, C.yarn2); rect(lx, ly, lw, 732, C.paper); rect(lx, ly + 156, lw, 480, C.night);
  await clip(N("label"), i, { x: 252, y: 304, to: [lx + 12, ly + 168, lw - 24, 456] }); logo(W / 2, ly + 117, 6);
  say("Obscure trivia.", W / 2, ly + 723, 9, { align: "center" });
  rect(180, 936, 1560, 180, C.night); rect(192, 948, 1536, 168, C.dim); rect(192, 948, 1536, 12, "#8a7a98"); rect(192, 1068, 1536, 48, "#46395a");
  for (let v = 0; v < 6; v++) rect(1420 + v * 36, 996, 12, 72, C.night); rect(264, 996, 60, 36, C.night); rect(276, 1008, 36, 12, k > 15 ? "#ff8a5c" : "#6a2436");
}
/** The logo drops in the middle of an empty screen. The screen flips to its negative for two frames, the sparks fly, and it moves up to make room. */
const LAND = 612, REST = 240, OPEN = 46;
async function boot(i) {
  const k = i - BEAT, fall = k < 0 ? snap(-60 + (LAND + 60) * (i / BEAT) ** 2, 12) : LAND - [0, 24, 36, 48, 48, 36, 24, 0, 0, 12, 12, 0][Math.min(11, Math.floor(k / 1.5))], y = i < OPEN ? fall : snap(LAND - (LAND - REST) * ease((i - OPEN + 1) / 14), 12);
  paper(0, C.paper, "#e5d6cb"); if (k >= 0 && k < 2) { rect(0, 0, W, H, C.night); return logo(W / 2, LAND, 12, -1, C.cream); }
  if (k >= 2 && k < 18) for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { const X = snap(W / 2 + s * (200 + r * 250 + k * (6 + r * 4)), 8), Y = snap(LAND + 40 - k * (22 - r * 5) + 1.9 * k * k, 8); FLAME.forEach((l, v) => [...l].forEach((c, u) => c === "#" && rect(X - 32 + u * 8, Y + v * 8, 8, 8, v < 3 ? C.logo : v < 6 ? "#f2953f" : GOLD))); }
  await gates((i - OPEN) / 14, async () => { await clip(N("title"), i - OPEN); await clip(N("title"), i - OPEN, { x: 1140, y: 272, to: [1280, 272, 140, 120] }); }); // sky over the moon, which would sit in the words
  logo(W / 2, y, 12, (k - 4) / 26);
  if (i >= OPEN + 14) say("UChicago trivia.", W / 2 - 28, 384, 9, { align: "center", color: C.cream, edge: C.night });
  const on = i >= 2 * BEAT + 8 && (i < 5 * BEAT || Math.floor((i - 5 * BEAT) / 6) % 2 === 1); if (i >= 2 * BEAT + 8) { const d = i >= 5 * BEAT && i < 5 * BEAT + 5 ? 12 : 0; box(360, 892 + d, 1200, 132); if (on) say("PRESS START", W / 2, 990 + d, 9, { align: "center", color: C.ink }); }
}
/** A title card: two very large words, one for each hit in the music, and none of it before the wipe is done. */
export const HIT = [12, BEAT + 7];
function big(n, i, s, p) {
  paper(n); const x = W / 2 - (s.length * 8 * p - p) / 2, [a, b] = s.split(" "); [[a, 0], [b, a.length + 1]].forEach(([word, at], k) => { const q = i - HIT[k]; if (q >= 0) say(word, x + at * 8 * p, 540 + 3.5 * p - (q < 2 ? 48 : q < 4 ? 24 : 0), p, { color: C.cream, edge: C.night }); });
}

const WORLDS = [["kuvia", "Kuvia", [92, 400]], ["descent", "Descent", [40, 452]], ["quad", "Overworld", [600, 356]], ["elevator", "Elevator", [560, 384]]];
const WIN = (k) => [84 + (k % 2) * 900, k < 2 ? 60 : 576, 852, 360], TURNS = [0, 1, 3, 2, 0];
async function select(n, i) {
  paper(n); const go = i - 5 * BEAT, now = TURNS[Math.min(4, Math.floor(i / BEAT))];
  for (let k = 0; k < 4; k++) {
    const [v, name, [cx, cy]] = WORLDS[k], [x, y, w, h] = WIN(k), hot = k === now, c = hot && !(go >= 0 && go < 12 && Math.floor(go / 3) % 2 === 0) ? GOLD : C.night;
    rect(x - 12, y - 12, w + 24, h + 24, C.night); if (hot) { rect(x - 24, y - 24, w + 48, h + 48, C.night); rect(x - 18, y - 18, w + 36, h + 36, c); rect(x - 6, y - 6, w + 12, h + 12, C.night); }
    await clip(N(v), i, { x: cx, y: cy, to: [x, y, w, h] }); say(name, x + (hot ? 84 : 0), y + h + 100, 9, { color: hot ? GOLD : C.cream, edge: C.night }); if (hot) pointer(x + 4, y + h + 37, 9, c);
  }
  if (go >= 12) { // The window opens until it is the whole screen.
    const t = 1 - ease((go - 11) / 17), [, , [cx, cy]] = WORLDS[0], [x, y, w, h] = WIN(0), X = snap(x * t), Y = snap(y * t), R = snap(W - (W - x - w) * t), B = snap(H - (H - y - h) * t), dx = snap((x - cx) * t), dy = snap((y - cy) * t);
    rect(X - 12, Y - 12, R - X + 24, B - Y + 24, C.night); await clip(N("kuvia"), i, { x: X - dx, y: Y - dy, to: [X, Y, R - X, B - Y] });
  }
}
/** One line and the address that opens it. */
const SAY = { kuvia: ["6 a.m. in January.", "The default."], descent: ["The basement goes on.", "/?v=descent"], elevator: ["Too many buttons.", "/?v=elevator"], quad: ["The map won't help.", "/?v=quad"] };
export const TYPE = 6, ADDR = 28; // the line types itself out, one letter a frame, and the address drops in on the second beat
async function world(v, i) {
  await clip(N(v), i + MENU); if (v === "kuvia" && i < 2) return; const [a, b] = SAY[v], top = v === "descent" || v === "quad", w = snap(Math.max(a.length, b.length) * 72 + (v === "quad" ? 108 : 144)), x = v === "quad" ? 60 : snap((W - w) / 2), y = top ? 60 : 780, m = x + w / 2; // the pile is at the bottom of the picture, and so is Ash on the map
  box(x, y, w, 240); say(a.slice(0, clamp(i - TYPE + 1, 0, a.length)), Math.round(m - (a.length * 72 - 9) / 2), y + 111, 9); const q = i - ADDR; if (q < 0) return;
  const l = say(b, m + 36, y + 204 - (q < 2 ? 18 : q < 4 ? 9 : 0), 9, { align: "center", color: C.accent }); if (Math.floor(q / 14) % 2 === 0) pointer(snap(m + 36 - l / 2 - 72, 1), y + 141, 9);
}
/** The screen scrolls a whole room at a time, the way the four windows lie in the menu. */
const ROOMS = [["kuvia"], ["descent", 1, 0], ["elevator", 0, 1], ["quad", -1, 0]];
async function worlds(i) {
  const k = Math.floor(i / 168), j = i % 168, [v, dx, dy] = ROOMS[k], s = 1 - (j + 1) / 15; if (!k || s <= 0) return world(v, j);
  g.save(); g.translate(Math.round(dx * (s - 1) * W), Math.round(dy * (s - 1) * H)); await within(0, 0, W, H, () => world(ROOMS[k - 1][0], 168 + j)); g.restore();
  g.save(); g.translate(Math.round(dx * s * W), Math.round(dy * s * H)); await within(0, 0, W, H, () => world(v, j)); g.restore();
}
export const FIGHT = { ask: 28, asked: 70, leo: 88, ten: 112, clear: 178, hyg: 184, hundred: 224 };
const Q = "Name a Catholic pope.";
async function fight(i) {
  const pan = snap(304 * ease((i - 262) / 62)), up = snap(16 * ease((i - 262) / 40)); // follows the phoenix, one art pixel at a time
  await clip(N("fight"), i, { x: 160 + pan, y: 180 - up, zoom: 2 }); const f = FIGHT, x = 72, y = 750; box(x, y, 1776, 294); const shown = clamp(Math.floor((i - f.ask) / 2) + 1, 0, Q.length); say(Q.slice(0, shown), x + 60, y + 96, 9);
  const second = i >= f.clear, word = second ? "HYGINUS" : "LEO", k = second ? Math.floor((i - f.hyg) / 5) + 1 : Math.floor((i - f.leo) / 7) + 1, hit = second ? f.hundred : f.ten, pts = second ? 100 : 10, q = i - hit;
  if (i >= f.asked) { if (q >= 0 || Math.floor(i / 10) % 2 === 0) pointer(x + 60, y + 132, 12); say(word.slice(0, clamp(k, 0, word.length)), x + 156, y + 216, 12); }
  if (q >= 0) say(second ? "OBSCURE." : "OBVIOUS.", 1788, y + 216, 9, { align: "right", color: second ? C.accent : C.dim }); const lit = q < 0 ? 0 : Math.min(pts / 10, Math.floor(q / 3) + 1); rect(x + 60, y + 240, 1656, 36, C.night); for (let s = 0; s < 10; s++) rect(x + 66 + s * 165, y + 246, 159, 24, s < lit ? (pts === 100 ? (s % 2 ? "#ffb52e" : GOLD) : C.t10) : "#3b2f55");
  // The number lands in the scene: small for the obvious one, as large as it goes for the rare one.
  if (q >= 0 && !second) say("10", 108, 300 - (q < 3 ? 24 : q < 6 ? 12 : 0), 16, { color: C.snow, edge: C.night }); if (q >= 0 && second) say("100", 94, 262 - (q < 3 ? 44 : q < 6 ? 22 : 0), 22, { color: GOLD, edge: C.night });
}
async function end(n, i) {
  paper(n); const CROP = [["kuvia", 660, 480], ["descent", 172, 520], ["elevend", 780, 484], ["quadend", 752, 440]];
  for (const [k, [v, cx, cy]] of CROP.entries()) { const x = 72 + k * 452; rect(x - 12, 48, 444, 288, C.night); await clip(N(v), i + (v.endsWith("end") ? 0 : 148), { x: cx, y: cy, to: [x, 60, 420, 264] }); }
  box(72, 396, 1776, 624); rect(72, 396, 1776, 168, C.accent); say("maroonillion.vercel.app", W / 2, 513, 9, { align: "center", color: C.cream });
  if (Math.floor(i / 14) % 2 === 0) pointer(252, 624, 9); say("Day 0 is open now.", 348, 687, 9, { color: C.accent }); say("Day 1 is January 5.", 348, 804, 9);
  say("Unofficial student project. Not affiliated with", W / 2, 902, 4, { align: "center", color: C.dim }); say("the University of Chicago or Krillion.", W / 2, 958, 4, { align: "center", color: C.dim });
}
export async function film(n) {
  const at = (k) => n - T[k];
  if (n < T.boot) return cart(n); if (n < T.four) return boot(at("boot"));
  if (n < T.select) { if (at("four") < 14) await boot(T.four - T.boot - 1); return gates((at("four") + 1) / 14, () => big(n, at("four"), "4 WORLDS.", 24)); }
  if (n < T.kuvia) return select(n, at("select")); if (n < T.rare) return worlds(at("kuvia"));
  if (n < T.fight) { if (at("rare") < 14) await world("quad", 168 + at("rare")); return gates((at("rare") + 1) / 14, () => big(n, at("rare"), "BE OBSCURE.", 20)); }
  if (n < T.end) { if (at("fight") < 22) big(n, 84, "BE OBSCURE.", 20); return gates((at("fight") + 1) / 22, () => fight(at("fight"))); }
  return end(n, at("end"));
}
