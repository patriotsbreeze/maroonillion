// Version K, "Krillion, but for UChicago". Modern type on a clean page, one phone with the real game, one big move. 16.8 s, a beat is 36 frames.
import { g, W, H, TALL, K, clip, meta, clamp } from "../lib.js";
await Promise.all([600, 700].map(async (w) => { const f = new FontFace("Figtree", `url(/edit/fonts/figtree-${w}.woff2)`, { weight: String(w) }); document.fonts.add(await f.load()); }));
export const frames = 1008;
const T = { hit1: 144, again: 216, hit2: 288, open: 432, chapel: 512, sun: 560, reach: 590, close: 720 }, END = new URLSearchParams(location.search).get("cut") === "day1" ? ["New questions", "every midnight."] : ["Try it now.", "Daily from January 5."];
const INK = "#1B1838", MAROON = "#8F1D35", SLATE = "#5B6488", SNOW = "#EDF1F8", PEACH = "#FFE9D2";
// cubic-bezier, solved by halving
const bez = (x1, y1, x2, y2) => (x) => { if (x <= 0 || x >= 1) return clamp(x); let a = 0, b = 1, t = x; const f = (p, q, t) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3; for (let i = 0; i < 24; i++) { t = (a + b) / 2; f(x1, x2, t) < x ? (a = t) : (b = t); } return f(y1, y2, t); };
const rise = bez(0.22, 1, 0.36, 1), move = bez(0.65, 0, 0.35, 1), lerp = (a, b, t) => a + (b - a) * t;

/** A line of words. parts is a string, or [string, colour] pairs. from and to are frames; dur 0 puts it there at once. */
function say(n, parts, x, y, size, { from = -99, to = 1e9, color = INK, weight = 700, dur = 18, out = 9, align = "left", lift = 24 } = {}) {
  if (n < from || n >= to) return; const t = dur ? clamp((n - from + 1) / dur) : 1, a = rise(t) * clamp((to - n) / out), list = typeof parts === "string" ? [[parts, color]] : parts;
  g.save(); g.globalAlpha = a; g.font = `${weight} ${size}px Figtree`; g.letterSpacing = size >= 76 ? `${-0.025 * size}px` : "0px"; const w = list.reduce((s, p) => s + g.measureText(p[0]).width, 0); let X = align === "right" ? x - w : x; const Y = y + (from > -99 && dur >= 18 ? (1 - rise(t)) * lift : 0);
  for (const [s, c] of list) { g.fillStyle = c; g.fillText(s, X, Y); X += g.measureText(s).width; } g.restore(); return w;
}
const points = (n, num, color, x, y, s, u, o) => { g.save(); g.font = `700 ${s}px Figtree`; g.letterSpacing = `${-0.025 * s}px`; const w = g.measureText(num).width; g.restore(); say(n, num, x, y, s, { color, ...o }); say(n, "points", x + w + s * 0.085, y, u, { color, ...o }); };

// ---- The phone ----
const P = TALL ? { x: 166, y: 730 } : { x: 1062, y: 40 }, OUT = 748, BEZEL = 14, STRIP = 44, LONG = 1640, KEYS = 940;
const screenOf = (p) => [p.x + BEZEL, p.y + BEZEL, 720, LONG - BEZEL * 2];
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** The phone around a screen at (x, y). It stays closed around the screen while the screen grows. */
function body(x, y, w, h, r) {
  const e = (d, rr) => round(x - d, y - d, w + d * 2, h + d * 2, rr + d);
  g.save(); g.shadowColor = "rgba(27,24,56,0.22)"; g.shadowBlur = 90 * K; g.shadowOffsetY = 40 * K; g.fillStyle = "#14152B"; e(BEZEL, r); g.fill(); g.shadowColor = "transparent"; g.strokeStyle = "#34365C"; g.lineWidth = 2; e(BEZEL - 2, r); g.stroke(); g.restore();
}
function strip([x, y], a = 1, left = x, wide = 720) {
  g.save(); g.globalAlpha = a; g.fillStyle = "#0B1130"; g.fillRect(left, y, wide, STRIP + 1); g.fillStyle = "#14152B"; round(x + 290, y + 9, 140, 28, 14); g.fill(); g.fillStyle = "#fff"; g.font = "600 24px Figtree"; g.fillText("6:00", x + 62, y + 35);
  g.fillRect(x + 612, y + 27, 5, 8); g.fillRect(x + 620, y + 22, 5, 13); g.fillRect(x + 628, y + 17, 5, 18); g.globalAlpha = a * 0.5; g.strokeStyle = "#fff"; g.lineWidth = 2; round(x + 642, y + 17, 34, 18, 6); g.stroke(); g.globalAlpha = a; round(x + 645, y + 20, 28, 12, 3); g.fill(); g.restore();
}
/** A plain keyboard. The key being typed is darker. */
function keyboard([x, y], lit, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = "#D5D9E3"; const top = y + STRIP + KEYS; g.fillRect(x, top, 720, 700); g.font = "600 38px Figtree"; g.textAlign = "center";
  ["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach((row, j) => { const kw = 61, gap = 10, w = row.length * (kw + gap) - gap, x0 = x + (720 - w) / 2; [...row].forEach((k, i) => { const X = x0 + i * (kw + gap), Y = top + 18 + j * 102; g.fillStyle = "#B3B9C9"; round(X, Y + 3, kw, 82, 11); g.fill(); g.fillStyle = k === lit ? "#A9B0C4" : "#fff"; round(X, Y, kw, 82, 11); g.fill(); g.fillStyle = INK; g.fillText(k, X + kw / 2, Y + 53); }); });
  g.restore();
}
const litKey = async (name, i) => { for (const [k, v] of Object.entries((await meta(name)).marks)) if (k.startsWith("key.") && i >= v && i < v + 5) return k.split(".")[2]; };
/** Draws the phone's picture at its own size. Art pixels stay whole. */
async function picture(name, i, [x, y], a = 1, oy = STRIP) { const m = await meta(name); g.save(); g.globalAlpha = a; await clip(name, i, { to: [x, y + oy, m.film[0], m.film[1]] }); g.restore(); }
async function onPhone(n, scr) { // the second try pushes the first one off to the left
  const b = n - T.again, x = b < 0 ? 0 : move((b + 1) / 20), at = (d) => [scr[0] + Math.round(d), scr[1]];
  if (x < 1) await picture("K-c", n, at(-720 * x)); if (b >= 0) await picture("K-r", b, at(720 * (1 - x)));
  keyboard(scr, b < 0 ? await litKey("K-c", n) : await litKey("K-r", b)); strip(scr);
}
/** Fades a whole drawing as one picture: what is under it is kept, and laid back over it. */
const under = new OffscreenCanvas(W * K, H * K), u = under.getContext("2d");
async function fading(a, paint) { u.drawImage(g.canvas, 0, 0); await paint(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - a; g.drawImage(under, 0, 0); g.restore(); }
// ---- The walk ----
// Ash's middle in each picture, in the picture's own pixels. The phone shows 3 pixels per art pixel and the film 4, so the walk starts at 3/4 size and grows with the window.
const FULL = (s) => `K-${TALL ? "tall" : "wide"}-${s}`, HERE = TALL ? [458, 1418] : [854, 778], UP = TALL ? 0 : 300, HERE3 = [HERE[0], HERE[1] + UP], ON_R = [298, 436], ON_S = [TALL ? 260 : 195, 802];
const FROM = { 1: 426, 2: 496, 3: 542 }, SWEEP = 22;
/** The three stops. The next one sweeps in from the right, the way the ground goes by, and Ash is at the same spot in each. */
async function scene(n) {
  const put = async (s) => { const m = await meta(FULL(s)); await clip(FULL(s), n - FROM[s], { to: [0, s === "3" ? -UP : 0, m.film[0], m.film[1]] }); }, t = (c) => move((n - c + SWEEP / 2) / SWEEP), two = t(T.chapel), three = t(T.sun);
  if (three >= 1) return put("3"); if (two >= 1 && three <= 0) return put("2"); if (two <= 0) return put("1");
  const [from, to, p] = three > 0 ? ["2", "3", three] : ["1", "2", two], soft = 260, edge = lerp(W, -soft, p); await put(from);
  // the new picture through a soft upright edge
  u.globalCompositeOperation = "copy"; u.drawImage(g.canvas, 0, 0); u.globalCompositeOperation = "source-over"; await put(to);
  const G = u.createLinearGradient(edge * K, 0, (edge + soft) * K, 0); G.addColorStop(0, "#000"); G.addColorStop(1, "transparent"); u.globalCompositeOperation = "destination-in"; u.fillStyle = G; u.fillRect(0, 0, W * K, H * K); u.globalCompositeOperation = "source-over";
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(under, 0, 0); g.restore();
}
/** A picture drawn so that Ash's middle is at (x, y), at the given size. */
async function about(name, i, [ax, ay], x, y, size, a) { const m = await meta(name); g.save(); g.globalAlpha = a; const still = size % 0.25 === 0, r = still ? Math.round : (v) => v; g.imageSmoothingEnabled = !still; g.translate(r(x - ax * size), r(y - ay * size)); g.scale(size, size); await clip(name, i, { to: [0, 0, m.film[0], m.film[1]] }); g.restore(); }
function shade(n) { // a quiet tint of the sky behind white words
  const a = clamp((n - 464) / 16) * clamp((T.close + 9 - n) / 18); if (a <= 0) return; const s = clamp((n - T.sun + 12) / 24), h = TALL ? 640 : 430, c = [lerp(10, 36, s), lerp(13, 80, s), lerp(40, 143, s)].map(Math.round).join(), G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, `rgba(${c},${lerp(TALL ? 0.6 : 0.5, 0.6, s)})`); G.addColorStop(0.55, `rgba(${c},${lerp(TALL ? 0.45 : 0.36, 0.52, s)})`); G.addColorStop(1, `rgba(${c},0)`); g.save(); g.globalAlpha = a; g.fillStyle = G; g.fillRect(0, 0, W, h); g.restore();
}
/** The phone's screen grows to the whole frame (p 0 to 1), or back. */
async function windowed(p, home, paint) {
  const [x, y, w, h] = screenOf(home), box = [lerp(x, 0, p), lerp(y, 0, p), lerp(w, W, p), lerp(h, H + 200, p), 72 * (1 - p)]; body(...box);
  g.save(); round(...box); g.clip(); await paint(box); g.restore();
}
/** The walk at step p of the move. Ash starts where the phone had them. */
async function moving(n, p, scr, [ax, ay], shot, i) {
  const x = lerp(scr[0] + ax, HERE[0], p), y = lerp(scr[1] + STRIP + ay, HERE[1], p), size = lerp(0.75, 1, p);
  await about(shot, i, shot === FULL("3") ? HERE3 : HERE, x, y, size, 1);
}

export async function film(n) {
  g.fillStyle = n < T.close ? SNOW : PEACH; g.fillRect(0, 0, W, H); const scr = screenOf(P), X = TALL ? 90 : 110;
  const top = (b, p, a) => { if (a > 0) strip([b[0] + (b[2] - 720) / 2, b[1]], a, b[0], b[2]); };
  if (n < T.open) { body(...scr, 72); g.save(); round(...scr, 72); g.clip(); await onPhone(n, scr); g.restore(); }
  else if (n < T.close) {
    const t = n - T.open + 1, p = move((t - 8) / 40), a = 1 - clamp(t / 12); // the card clears first, then the window opens
    if (p < 1) await windowed(p, P, async (box) => { await moving(n, p, scr, ON_R, FULL("1"), n - FROM[1]); if (a > 0) await fading(a, () => onPhone(n, scr)); top(box, p, 1 - clamp(p * 5)); shade(n); });
    else { await scene(n); shade(n); }
  } else {
    const home = TALL ? { x: P.x, y: 800 } : P, p = 1 - move((n - T.close + 1) / 46);
    await windowed(p, home, async (box) => { await moving(n, p, screenOf(home), ON_S, FULL("3"), n - FROM[3]); top(box, p, 1 - clamp(p * 5)); shade(n); });
  }
  // Words
  const H1 = TALL ? [345, 500, 625, 150] : [430, 578, 716, 138], open = { to: T.hit1 };
  say(n, "Maroonillion", X, H1[0] - (TALL ? 165 : 158), 60, { ...open, color: MAROON }); say(n, "Krillion, but", X, H1[0], H1[3], open); say(n, [["for ", INK], ["UChicago.", MAROON]], X, H1[1], H1[3], open); say(n, "A daily trivia game.", X, H1[2], 80, open);
  const R = TALL ? { a: [200, 365, 500, 665], w: 88, s: 176 } : { a: [258, 466, 668, 876], w: 96, s: 240 }, till = { to: T.open };
  say(n, "Obvious answer", X, R.a[0], R.w, { from: T.hit1, dur: 7, ...till }); points(n, "10", SLATE, X, R.a[1], R.s, R.w, { from: T.hit1, dur: 7, ...till });
  say(n, "Rare answer", X, R.a[2], R.w, { from: T.again, ...till }); points(n, "100", MAROON, X, R.a[3], R.s, R.w, { from: T.hit2, dur: 7, ...till });
  const C = TALL ? [236, 352] : [150, 280], white = { color: "#fff" };
  for (const [l1, l2, from, to] of [["Seven questions", "a day.", 472, T.reach], ["Points walk you", "to the sunrise.", T.reach, T.close - 6]]) { say(n, l1, X, C[0], 116, { from, to, ...white }); say(n, l2, X, C[1], 116, { from: from + 4, to, ...white }); }
  for (const [num, a, b] of [["100", 472, T.chapel], ["400", T.chapel, T.sun], ["700", T.sun, T.close - 6]]) {
    const o = { from: a, to: b, dur: num === "100" ? 18 : 0, lift: 0, out: num === "700" ? 9 : 1, color: "#fff" }; // the number changes on one frame
    if (TALL) points(n, num, "#fff", X, 510, 130, 72, o); else { const w = say(n, "points", 1810, 190, 72, { ...o, align: "right" }); if (w) say(n, num, 1810 - w - 14, 190, 160, { ...o, align: "right" }); }
  }
  const E = TALL ? [300, 410, 510, 582, 690, 740] : [420, 530, 650, 722, 900, 950], f = T.close + 33;
  say(n, "Maroonillion", X, E[0], 148, { from: f, color: MAROON }); say(n, "maroonillion.vercel.app", X, E[1], 76, { from: f + 3 }); END.forEach((l, i) => say(n, l, X, E[2 + i], 60, { from: f + 6, weight: 600 }));
  say(n, "An unofficial student project. Not affiliated", X, E[4], 40, { from: f + 9, weight: 600 }); say(n, "with the University of Chicago or Krillion.", X, E[5], 40, { from: f + 9, weight: 600 });
}
