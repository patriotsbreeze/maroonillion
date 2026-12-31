// The edit. One function per shot, drawn frame by frame. n is the frame of the whole film, i the frame of the shot.
import { g, snap, W, H, TALL, CUT, C, FMT, clip, meta, card, knit, rect, text, width, jersey, tiles, within, hash, clamp, ease, out } from "./lib.js";
import { CUTS, T, ONE, TWO, WORLDS } from "../cuts.js";
const D = CUTS[CUT], N = (s) => `${CUT}-${FMT}-${s}`; export const frames = T.stop;
const GEM = { 10: C.t10, 30: C.t30, 60: C.t60, 85: C.t85, 100: C.t100 };
/** Sizes by font pixel. Capitals are 15 pixels high. */
export const BIG = jersey(6), MID = jersey(5), SUB = jersey(4), FINE = jersey(3);

// ---- Paper ----
/** A paper label with one or more lines. x is the left edge, or the middle when mid is set. pop is frames since it appeared. */
export function label(lines, x, y, { font = MID, px = 5, mid = false, pop = 99, fill = C.paper, color = C.ink, lip = C.paper2, w: fixed = 0 } = {}) {
  lines = [lines].flat(); const w = snap(Math.max(fixed, ...lines.map((l) => width(l, font))) + px * 14), lh = px * 21, h = lines.length * lh + px * 7, X = snap(mid ? x - w / 2 : x), d = pop < 2 ? 16 : pop < 4 ? 8 : 0;
  card(X, y + d, Math.round(w), h, { fill, lip }); lines.forEach((l, i) => text(l, mid ? X + w / 2 : X + px * 7, y + d + px * 20 + i * lh, { font, color, align: mid ? "center" : "left" })); return { x: X, y, w, h };
}
export const gem = (x, y, s, tier) => { rect(x, y, s, s, C.night); rect(x + 8, y + 8, s - 16, s - 16, GEM[tier]); rect(x + 8, y + 8, s - 16, 8, "#ffffff55"); };
/** The largest name that leaves clear air before the number. */
export const room = (name, pts, { w, px, num, tag = true }) => { for (; px > 3; px--) if ((tag ? 60 + Math.max(36, px * 9) : 36) + width(name, jersey(px)) + 44 + width(String(pts), jersey(num)) + 36 <= w) break; return px; };
/** An answer and what it is worth. num is the font pixel of the number. */
export function plate(x, y, w, h, name, pts, { px = 6, num = 10, d = 0, hot = false, tag = true } = {}) {
  y += d; px = room(name, pts, { w, px, num, tag }); card(x, y, w, h, { fill: hot ? "#fff2d2" : C.paper, lip: hot ? "#ffdc9c" : C.paper2 }); const s = Math.max(36, px * 9);
  if (tag) gem(x + 32, Math.round(y + h / 2 - s / 2 - 4), s, pts); text(name, tag ? x + 32 + s + 28 : x + 36, Math.round(y + h / 2 + px * 7.5 - 6), { font: jersey(px), color: C.ink }); text(String(pts), x + w - 36, Math.round(y + h / 2 + num * 7.5 - 6), { font: jersey(num), color: C.ink, align: "right" });
}
/** The share squares, drawn as pixels so that they look the same on every phone. */
const FIRE = ["....r....", "...rr....", "...ror.r.", ".r.roorr.", ".rroyoor.", "rroyyyor.", "royyyyyor", "royywyyor", ".royyyor."];
export function square(x, y, p, kind) {
  if (kind === "fire") { const c = { r: "#c42f3b", o: "#f2772d", y: "#ffb52e", w: "#fff2c0" }; FIRE.forEach((row, j) => [...row].forEach((k, i) => c[k] && rect(x + i * p, y + j * p, p, p, c[k]))); return; }
  rect(x + p, y, 7 * p, 9 * p, "#8d95b8"); rect(x, y + p, 9 * p, 7 * p, "#8d95b8"); rect(x + p, y + p, 7 * p, 7 * p, "#f7f4ff"); rect(x + p, y + 7 * p, 7 * p, p, "#cdd2e6");
}

// ---- Shots ----
/** The two halves. seam is where the knit strip stands. */
const SEAM = TALL ? 760 : 960;
async function halves(n, seam) {
  if (TALL) {
    const oy = Math.max(0, seam - 96); await within(0, Math.max(0, seam), W, H, () => clip(N("hookR"), n, { to: [0, oy, W, H] }));
    if (seam > 0) await within(0, 0, W, seam, () => clip(N("hookL"), n, { to: [0, 0, W, 880] }));
    if (seam > -40) { rect(0, seam - 8, W, 56, C.night); knitRow(0, seam, W, 40); } return;
  }
  await clip(N("hookR"), n); if (seam > 0) await within(0, 0, seam, H, () => clip(N("hookL"), n, { x: 820, to: [0, 0, 960, H] }));
  if (seam > -24) { rect(seam - 32, 0, 64, H, C.night); knitCol(seam - 24, 0, 48, H); }
}
export const knitRow = (x, y, w, h) => { rect(x, y, w, h, C.yarn); for (let i = x; i < x + w; i += 8) for (let j = 0; j < h; j += 8) if (((i / 8) + (j / 8)) % 4 === 0) rect(i, y + j, 8, 8, C.yarn2); for (let i = 60; i < w; i += 160) flake(x + i, y + h / 2 - 12, 8); };
export const knitCol = (x, y, w, h) => { rect(x, y, w, h, C.yarn); for (let j = 0; j < h; j += 8) for (let i = 0; i < w; i += 8) if (((i / 8) + (j / 8)) % 4 === 0) rect(x + i, y + j, 8, 8, C.yarn2); for (let j = 60; j < h; j += 160) flake(x + w / 2 - 12, y + j, 8); };
export const flake = (x, y, p) => { rect(x + p, y, p, p * 3, C.flake); rect(x, y + p, p * 3, p, C.flake); };

const RULE = ["The obvious answer", "is the worst one."], TURN = 75;
async function hook(n) {
  const { q, low, high } = D.hook; await halves(n, SEAM);
  if (TALL) {
    if (n < TURN) { const f = Math.min(q.length > 1 ? 4 : 5, ...q.map((l) => fitPx(l, 900, 5))); label(q, W / 2, 224, { mid: true, font: jersey(f), px: f }); } else label(RULE, W / 2, 216, { mid: true, font: SUB, px: 4, pop: n - TURN });
    const px = room(high, 100, { w: 880, px: 6, num: 9, tag: false }); plate(100, 592, 880, 136, low, 10, { px, num: 7, tag: false }); plate(100, 1232, 880, 176, high, 100, { px, num: 9, hot: true, tag: false }); return;
  }
  if (n < TURN) label(q, W / 2, q.length > 1 ? 32 : 40, { mid: true, font: q.length > 1 ? MID : BIG, px: q.length > 1 ? 5 : 6 }); else label(RULE, W / 2, 32, { mid: true, font: MID, px: 5, pop: n - TURN });
  const num = room(high, 100, { w: 832, px: 6, num: 11, tag: false }) < 5 ? 8 : 11, px = room(high, 100, { w: 832, px: 6, num, tag: false }); plate(56, 796, 832, 228, low, 10, { px, num, tag: false }); plate(1032, 796, 832, 228, high, 100, { px, num, hot: true, tag: false });
}
export const fitPx = (s, w, px) => { while (px > 3 && width(s, jersey(px)) > w) px--; return px; }, fit = (s, w, px) => jersey(fitPx(s, w, px));

async function ladder(n, i) {
  const seam = SEAM - i * 64; await halves(n, Math.max(-64, seam)); const L = D.ladder;
  // The Ash with 10 points is left behind; the rows climb over his place. The question comes back, because this list answers it.
  const rh = TALL ? 136 : 152, gap = TALL ? 24 : 32, y0 = TALL ? 1246 : 860, x0 = TALL ? 100 : 56, num = TALL ? 6 : 7, wide = (k) => TALL ? 680 + k * 50 : 640 + k * 50, px = Math.min(...L.map((r, k) => room(r[0], r[1], { w: wide(k), px: 6, num })));
  for (let k = 0; k < L.length; k++) { const a = i - Math.max(0, k * 10 - 2); if (a < 0) continue; const [name, pts] = L[k], w = wide(k); plate(x0, y0 - k * (rh + gap), w, rh, name, pts, { px, num, d: a < 2 ? 16 : a < 4 ? 8 : 0, hot: pts === 100 }); }
  if (i >= 14) { if (TALL) label(D.hook.q.join(" "), W / 2, 1432, { mid: true, font: fit(D.hook.q.join(" "), 860, 4), px: 4, pop: i - 14 }); else label(D.hook.q, 1400, 56, { mid: true, font: SUB, px: 4, pop: i - 14 }); }
}
async function title(i) {
  await clip(N("home"), i); if (TALL) label(["Daily UChicago", "trivia."], W / 2, 640, { mid: true, font: BIG, px: 6 }); else label("Daily UChicago trivia.", W / 2, 868, { mid: true, font: BIG, px: 6 });
}
const spot = TALL ? (l, p, o) => label(l, W / 2, 216, { mid: true, pop: p, font: MID, px: 5, ...o }) : (l, p, o) => label(l, 56, 56, { pop: p, ...o });
async function one(i) {
  if (i >= ONE.back) { // Rewind: the answer goes, the letters go one at a time, the clock fills up again.
    const k = i - ONE.back, mix = (a, b, t) => Math.round(a + (b - a) * clamp(t)); return clip(N("one"), k < 6 ? mix(ONE.yes + 10, ONE.yes + 1, k / 5) : k < 28 ? mix(ONE.typed, ONE.type, (k - 6) / 21) : mix(10, 0, (k - 28) / 7));
  }
  await clip(N("one"), i); if (i < ONE.yes) spot("25 seconds.", i); else if (i >= ONE.yes + 8) spot(TALL ? ["Correct.", "Also obvious."] : ["Correct.", "Also obvious."], i - ONE.yes - 8);
}
async function two(i) { await clip(N("two"), i); if (i < TWO.ask) spot("Same question.", i); }
async function walk(i) {
  await clip(N("walk"), i); if (i >= 15 && i < 210) label(TALL ? ["Points walk you", "across campus."] : "Points walk you across campus.", W / 2, TALL ? 296 : 72, { mid: true, font: MID, px: 5, pop: i - 15 });
}
export function slip(x, y, w, h, { title, kind, n, score, max, at }) {
  card(x, y, w, h); text(title, x + 44, y + 72, { font: FINE, color: C.dim }); const p = 11, s = p * 9 + p;
  for (let k = 0; k < n; k++) square(x + 44 + k * s, y + 100, p, kind);
  text(`${score}`, x + 44, y + h - 96, { font: jersey(8), color: C.ink }); const sw = width(`${score}`, jersey(8)); text(`/${max}`, x + 44 + sw + 12, y + h - 96, { font: SUB, color: C.dim }); text(`At: ${at}`, x + 44, y + h - 28, { font: FINE, color: C.ink });
}
async function share(n, i) {
  await clip(N("walk"), n - T.walk); const S = D.share, drop = 12 * Math.max(0, i - 166) ** 2, a = i < 4 ? 32 - i * 8 : 0, b = i - 30 < 4 ? 32 - (i - 30) * 8 : 0;
  const lo = { title: S.title, kind: "white", n: S.n, score: S.low, max: S.max, at: "Cobb Gate" }, hi = { title: S.title, kind: "fire", n: S.n, score: S.max, max: S.max, at: "Promontory Point" };
  if (TALL) { slip(100, 120 - a + drop, 880, 444, lo); if (i >= 30) slip(100, 604 - b + drop, 880, 444, hi); return; }
  slip(64, 56 - a + drop, 856, 444, lo); if (i >= 30) slip(1000, 56 - b + drop, 856, 444, hi);
}
async function cup(n, i) {
  await clip(N("walk"), n - T.walk); const [bx, by, bw, bh] = (await meta(N("cup"))).box, d = i < 4 ? 32 - i * 8 : 0, z = 1;
  // The sheet is a picture of the real board, set on the game's card. Never scaled, so its type stays sharp.
  const w = Math.round(bw * z), h = Math.round(bh * z), x = TALL ? snap((W - w) / 2) : 72, y = (TALL ? 376 : 40) - d;
  card(x, y, w, h, { lip: null }); await clipBox(N("cup"), [bx + 12, by + 12, bw - 24, bh - 24], [x + 12, y + 12, w - 24, h - 24]);
  const stamp = { px: 4, font: SUB, fill: C.accent, color: C.cream, lip: C.yarn2 };
  if (TALL) { label("Sample scores.", W / 2, 216, { mid: true, ...stamp }); label(["Best average", "wins the Cup."], W / 2, 1208, { mid: true, font: SUB, px: 4 }); return; }
  label(["Sample", "scores."], x + w + 72, 40, stamp); label("Best average wins the Cup.", 72, 904, { font: MID, px: 5 });
}
async function clipBox(name, [sx, sy, sw, sh], [dx, dy, dw, dh]) { const b = await createImageBitmap(await (await fetch(`/clips/${name}/00000.png`)).blob()), m = await meta(name), s = b.width / m.film[0]; g.drawImage(b, sx * s, sy * s, sw * s, sh * s, dx, dy, dw, dh); }
const SAY = { elevator: "Or play in an elevator.", descent: "Or in a reactor.", quad: "Or in autumn." };
/** The other worlds, each with the address that opens it. */
async function worlds(i) {
  const [v, from] = WORLDS.findLast((w) => i >= w[1]), px = TALL ? 4 : 5, y = TALL ? 1296 : 832, w = snap(width(SAY.elevator, jersey(px)) + px * 14), h = 200, x = snap((W - w) / 2);
  await clip(N(v), i - from); card(x, y, w, h); text(SAY[v], W / 2, y + 100, { font: jersey(px), color: C.ink, align: "center" }); text(`/?v=${v}`, W / 2, y + 170, { font: FINE, color: C.accent, align: "center" });
}
async function turn(i) { await clip(N("turn"), i); spot("Your turn.", i, TALL ? {} : { font: BIG, px: 6 }); }
export async function end(i) {
  await clip(N("end"), i); const [a, b] = D.end, small = "Unofficial student project. Not affiliated with the University of Chicago or Krillion.";
  if (TALL) {
    card(80, 144, 920, 688, { band: 48 }); text("maroonillion", W / 2, 328, { font: jersey(6), color: C.ink, align: "center" }); text(".vercel.app", W / 2, 454, { font: jersey(6), color: C.ink, align: "center" });
    if (D.endTall) D.endTall.forEach((l, j) => text(l, W / 2, 568 + j * 88, { font: SUB, color: C.accent, align: "center" })); else { text(a, W / 2, 580, { font: fit(a, 840, 4), color: C.accent, align: "center" }); text(b, W / 2, 664, { font: FINE, color: C.ink, align: "center" }); } text("Unofficial student project. Not affiliated", W / 2, 740, { font: jersey(2), color: C.dim, align: "center" }); text("with the University of Chicago or Krillion.", W / 2, 792, { font: jersey(2), color: C.dim, align: "center" }); return;
  }
  card(72, 470, 1776, 556, { band: 56 }); text("maroonillion.vercel.app", W / 2, 680, { font: jersey(7), color: C.ink, align: "center" }); text(a, W / 2, 806, { font: jersey(5), color: C.accent, align: "center" }); text(b, W / 2, 902, { font: jersey(4), color: C.ink, align: "center" }); text(small, W / 2, 984, { font: jersey(2), color: C.dim, align: "center" });
}
export async function film(n) {
  const at = (k) => n - T[k];
  if (n < T.ladder) return hook(n);
  if (n < T.title) return ladder(n, at("ladder"));
  if (n < T.one) { const i = at("title"); if (i < 12) await ladder(n, at("ladder")); return tiles((i + 1) / 12, () => title(i), { dir: [-1, 0.2] }); }
  if (n < T.two) return one(at("one")); if (n < T.walk) return two(at("two"));
  if (n < T.walk + 12) { await two(T.walk - T.two - 1); return tiles((at("walk") + 1) / 12, () => walk(at("walk")), { dir: [1, 0.2] }); } if (n < T.share) return walk(at("walk"));
  if (n < T.cup) return share(n, at("share"));
  if (n < T.worlds) return cup(n, at("cup")); if (n < T.turn) return worlds(at("worlds"));
  if (n < T.end) return turn(at("turn")); return end(at("end"));
}
