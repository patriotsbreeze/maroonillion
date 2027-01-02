// Version B, the play-along. One take, six wooden tiles, ten seconds of the real clock.
import { g, K, W, C, clip, meta, rect, text, width, jersey, snap, hash, clamp, ease, out, card } from "../lib.js";
/** Frames. Everything lands on a multiple of 20, a third of a second. */
const T = { up: 594 /* the game calls time at 9.9 s */, go: 660, rule: 1140, ruled: 1252, ask: 1320, reply: 1380, end: 1500, stop: 1680 }, PART = 280; export const frames = T.stop;
const INK = "#2a1430", S = 288, GAP = 16, X0 = 56, Y0 = 752, TIER = { 10: "#dfe6f7", 30: "#ffd873", 60: "#ffb163", 85: "#ff8468", 100: "#ffc23a" };
const LETTERS = [..."MAROON"], Q = ["Name a word you can spell", "with the letters in MAROON."];
const RUNGS = [["Moon", 10, 660], ["Roman", 30, 780], ["Manor", 60, 900], ["Roan", 85, 1020], ["Oom", 100, 1140]], HIT = 60;
/** Which tile stands in which place, and from when. A tile that is not named goes under the snow. */
const ORDER = [[0, [0, 1, 2, 3, 4, 5]], [240, [0, 2, 1, 3, 4, 5]], [320, [0, 2, 5, 3, 4, 1]], [400, [2, 0, 5, 3, 4, 1]], [480, [2, 0, 5, 1, 4, 3]], [660, [0, 4, 3, 5]], [780, [2, 4, 0, 1, 5]], [900, [0, 1, 5, 4, 2]], [1020, [2, 4, 1, 5]], [1140, [3, 4, 0]]];
/** Small hops while the clock runs. The first six spell the word, one tile for each half second. */
const HOPS = [[30, 0], [60, 1], [90, 2], [120, 3], [150, 4], [180, 5], [300, 4], [360, 0], [380, 5], [440, 1], [540, 2], [560, 3], [570, 0]];
const ZERO = 1784; /* where the bar draws the nought of its 10 */
const place = (k) => X0 + k * (S + GAP), DOWN = 340;

// ---- Wood ----
const WOOD = { hi: "#fbdba0", a: "#eab674", b: "#dfa562", c: "#cb8c4e", lip: "#a4623a", lip2: "#7c4331" };
/** A board in 4 pixel steps: outline with empty corners, light from above, grain, and a thick front edge. */
function board(x, y, w, h, seed, { p = 4, lip = 5, nails = false } = {}) {
  rect(x + p, y - p, w - p * 2, h + p * 2, INK); rect(x - p, y + p, w + p * 2, h - p * 2, INK); rect(x, y, w, h, INK);
  rect(x + p, y, w - p * 2, h, WOOD.a); rect(x, y + p, w, h - p * 2, WOOD.a); const face = h - lip * p;
  for (let j = 2, n = 0; j * p < face - p; j += 2 + Math.floor(hash(seed, j) * 3), n++) { // grain
    let i = Math.floor(hash(seed + 7, j) * 10); while (i * p < w - p * 3) { const len = 4 + Math.floor(hash(seed + i, j + 3) * 22), L = Math.min(len * p, w - p * 2 - i * p); rect(x + p + i * p, y + j * p, L, p, n % 3 === 2 ? WOOD.c : WOOD.b); if (hash(i, j + seed) > 0.6) rect(x + p * 2 + i * p, y + (j + 1) * p, Math.max(0, L - p * 3), p, WOOD.b); i += len + 2 + Math.floor(hash(i, j) * 9); }
  }
  rect(x + p, y, w - p * 2, p, WOOD.hi); rect(x, y + p, p, face - p, WOOD.hi); rect(x + w - p, y + p, p, face - p, WOOD.c);
  rect(x, y + face, w, lip * p - p, WOOD.lip); rect(x + p, y + h - p, w - p * 2, p, WOOD.lip2); rect(x, y + face, w, p, WOOD.lip2);
  if (nails) for (const [a, b] of [[5, 5], [w / p - 8, 5], [5, face / p - 8], [w / p - 8, face / p - 8]]) { rect(x + a * p, y + b * p, 3 * p, 3 * p, WOOD.lip2); rect(x + a * p, y + b * p, 2 * p, 2 * p, "#c9c3da"); }
}
const cut = (s, x, y, px, color = INK, align = "center") => { text(s, x, y + 4, { font: jersey(px), color: WOOD.hi, align }); text(s, x, y, { font: jersey(px), color, align }); };
const tile = (id, x, y) => { board(x, y, S, S, id * 31 + 5); cut(LETTERS[id], x + S / 2, y + 134 + 7.5 * 14, 14, C.yarn2); };

/** Where a tile is on frame n: its place, how far down, how high up, and whether it passes in front. */
function where(id, n) {
  let i = ORDER.findLastIndex((o) => n >= o[0]); const [at, now] = ORDER[i], was = i ? ORDER[i - 1][1] : now, a = was.indexOf(id), b = now.indexOf(id), k = n - at, quick = at < T.go;
  const jolt = (land) => { const j = k - land; return j < 0 ? 0 : j < 2 ? 8 : j < 4 ? 4 : 0; };
  if (b < 0) { if (a < 0) return null; const t = clamp((k + 1) / 12); return t >= 1 ? null : { x: place(a), y: DOWN * t * t, z: 0 }; }
  if (n >= T.up && quick) return { x: place(b), y: n < T.up + 2 ? 8 : n < T.up + 4 ? 4 : 0, z: 0 };
  if (quick) { const hop = HOPS.findLast((x) => x[1] === id && n >= x[0]), q = hop ? n - hop[0] : 99; if (q < 8) return { x: place(b), y: q < 2 ? -8 : q < 6 ? -12 : -4, z: 0 }; if (a === b || !i) return { x: place(b), y: 0, z: 0 }; const t = clamp(k / 20), over = a < b, h = over ? Math.sin(Math.PI * t) * 124 : 0; return { x: place(a) + (place(b) - place(a)) * ease(t), y: -h + jolt(20), z: over ? 2 : 1 }; }
  if (at === 1140 && k >= HIT + b * 5) { const j = (k - HIT - b * 5) % 60; return { x: place(b), y: j < 3 ? -12 : j < 7 ? -20 : j < 10 ? -8 : 0, z: 0 }; } // the tiles are pleased as well
  const land = 20 + b * 8, from = land - 20, t = clamp((k - from) / 20);
  if (a < 0) { if (t <= 0) return null; return { x: place(b), y: DOWN * (1 - out(t)) - (t >= 1 && k - land < 2 ? 8 : 0), z: 0 }; }
  if (a === b) return { x: place(b), y: k >= 4 && k < 8 ? -8 : 0, z: 0 };
  return { x: place(a) + (place(b) - place(a)) * ease(t), y: -Math.sin(Math.PI * t) * (a < b ? 116 : 28) + (k >= land && k < land + 3 ? 4 : 0), z: a < b ? 3 : 2 };
}
/** The numbers stand beside the word. The hundred is as tall as the tiles. */
function number(pts, k, len) {
  const px = pts === 100 ? 20 : 12, e = pts === 100 ? 12 : 8, x = place(len) + (pts === 100 ? 40 : 20), d = k < 2 ? -64 : k < 4 ? -24 : k < 6 ? 8 : 0;
  text(String(pts), x, Y0 + (S + px * 15) / 2 + d - (pts === 100 ? 20 : 4), { font: jersey(px), color: TIER[pts], edge: e, edgeColor: INK, drop: e });
}
/** Snow in front, so that things stand in it and sink into it. Its colour follows the sunrise. */
const mix = (a, b, t) => { const v = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = v(a), B = v(b); return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * t)).join()})`; };
function drift(n) {
  const t = clamp((n - 720) / 500), top = mix("#d9a2c6", "#f0c3c4", t), body = mix("#b985b8", "#d9a9bd", t), low = mix("#9a71ab", "#bd90b4", t);
  for (let x = 0; x < W; x += 4) { const h = snap((n < T.end ? 30 : 14) + Math.sin(x / 173) * 9 + Math.sin(x / 61 + 2) * 5 + Math.sin(x / 397 + 1) * (n < T.end ? 8 : 2), 4), y = 1080 - h - 12; rect(x, y, 4, 80, body); rect(x, y, 4, 8, top); rect(x, y + 28, 4, 80, low); }
}
const shadow = (x, w, n) => rect(x - 12, Y0 + S - 12, w + 24, 24, mix("#6b4f92", "#8d6a9c", clamp((n - 720) / 500)));

// ---- The strip along the top: first the clock, then the ladder ----
const SG = 20, FIT = (() => { // each plate is as wide as its word needs, and the five fill the row
  const need = RUNGS.map(([w, p]) => width(w, jersey(4)) + width(String(p), jersey(4))), air = (1808 - SG * 4 - need.reduce((a, b) => a + b)) / 5; let x = X0;
  return RUNGS.map((_, i) => { const w = i === 4 ? X0 + 1808 - x : snap(need[i] + air), r = [x, w, air / 3]; x += w + SG; return r; });
})();
async function strip(n) {
  if (n < T.go) { const m = await meta("B-clock"), [bx, by, bw, bh] = m.box; await clip("B-clock", Math.min(n, 592), { x: bx, y: by, to: [X0, 32, bw, bh] });
    if (n >= T.up) { await clip("B-clock", 0, { x: 1000, y: by, to: [X0 + 10, 32, 80, bh] }); await clip("B-clock", 0, { x: ZERO, y: by, to: [X0 + ZERO - bx, 32, 44, bh] }); } // nought, from the bar's own pixels
    return; }
  RUNGS.forEach(([word, pts, at], i) => {
    const [x, SW, pad] = FIT[i], k = n - at - HIT - 20; if (n - T.go < i * 2) return;
    if (k < 0) { card(x, 40, SW, 88, { fill: "#4a2f63", line: INK, lip: "#3b2453" }); return; }
    card(x, 40 + (k < 2 ? -12 : k < 4 ? 4 : 0), SW, 88, { fill: pts === 100 ? "#fff2d2" : C.paper, line: INK, lip: pts === 100 ? "#ffdc9c" : C.paper2 });
    text(word, x + pad, 112 + (k < 2 ? -12 : k < 4 ? 4 : 0), { font: jersey(4), color: INK }); text(String(pts), x + SW - pad, 112 + (k < 2 ? -12 : k < 4 ? 4 : 0), { font: jersey(4), color: C.accent, align: "right" });
  });
}
const sky = (s, y, px, color = C.cream) => text(s, W / 2, y, { font: jersey(px), color, align: "center", edge: 8, edgeColor: INK, drop: 8 });

export async function film(n) {
  const part = Math.floor(n / PART); await clip(`B-scene${part}`, n - part * PART);
  if (n < T.end) await strip(n);
  if (n < T.up) { rect(856, 204, 32, 36, INK); /* a street light behind the r */ sky(Q[0], 236, 5); sky(Q[1], 352, 5); } else if (n < T.go) sky("Time's up", 356 + (n < T.up + 2 ? -12 : n < T.up + 4 ? 4 : 0), 7);
  if (n >= T.rule && n < T.ruled) sky("Rare is worth more.", 252 + (n < T.rule + 2 ? 8 : 0), 5);
  if (n < T.ask) {
    const list = LETTERS.map((_, id) => ({ id, p: where(id, n) })).filter((x) => x.p).sort((a, b) => a.p.z - b.p.z || a.id - b.id);
    for (const { p } of list) if (p.y < DOWN * 0.6) shadow(snap(p.x), S, n);
    for (const { id, p } of list) tile(id, snap(p.x), Y0 + snap(p.y));
    const r = RUNGS.findLast((x) => n >= x[2]); if (r && n >= r[2] + HIT) number(r[1], n - r[2] - HIT, r[0].length);
  } else {
    const last = n >= T.end, k = n - (last ? T.end : T.ask), top = last ? 728 : 744, y = top + (last ? 0 : k < 2 ? 12 : k < 4 ? 4 : 0); shadow(X0, 1808, n); board(X0, y, 1808, (last ? 1060 : 1040) - top, 77, { nails: !last });
    if (!last) { cut("What was yours worth?", W / 2, y + (n < T.reply ? 178 : 134), 7, C.yarn2); if (n >= T.reply) cut("Reply with it.", W / 2, y + 236 + (n < T.reply + 2 ? 8 : 0), 5, C.yarn2); }
    else {
      cut("maroonillion.vercel.app", W / 2, 856, 7, C.yarn2); ["Unofficial student project. Not affiliated", "with the University of Chicago or Krillion."].forEach((l, i) => text(l, W / 2, 950 + i * 74, { font: jersey(4), color: INK, align: "center" }));
      [["Day 0", "is open now.", X0, "#fff2d2", "#ffdc9c"], ["Day 1", "is January 5.", X0 + 914, C.paper, C.paper2]].forEach(([a, b, x, fill, lip]) => { // the strip again, now with the dates
        card(x, 40, 894, 104, { fill, line: INK, lip }); const f = jersey(4), wa = width(a, f), x0 = Math.round(x + (894 - wa - 28 - width(b, f)) / 2); text(a, x0, 120, { font: f, color: C.accent }); text(b, x0 + wa + 28, 120, { font: f, color: INK });
      });
    }
  }
  drift(n);
}
