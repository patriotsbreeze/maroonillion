// Version E: a phone, one real run, no captions. The page is film pixels as shot; we draw only the phone, its keyboard, the taps and the chat.
import { g, C, W, H, clip, meta, rect, text, width, jersey, within, card } from "../lib.js";
const X = 45, Y = 58, SW = 990, SH = 1800, PAGE = 118, BAR = PAGE + 1650, KEYS = 706, KEYTOP = PAGE + 1034, CSS = 2.75;
const M = {}; for (const s of ["home", "dorm", "pope", "j2", "j3", "j5", "j6", "j7", "done"]) M[s] = await meta(`E-${s}`);
const J = 34, dorm = M.dorm.marks, pope = M.pope.marks;
// [shot, frames, first clip frame]
const PLAN = [["chat", 176], ["home", 78, 0], ["dorm", dorm.hit + 100 - 6, 6], ["j2", J, 0], ["j3", J, 0], ["pope", pope.hit + 172, 0], ["j5", J, 0], ["j6", J, 0], ["j7", J + 10, 0], ["done", 124, 0], ["sent", 350], ["end", 192]];
export const SHOTS = []; let sum = 0; for (const [name, len, first = 0] of PLAN) { SHOTS.push({ name, at: sum, len, first }); sum += len; }
export const frames = sum;
const P = { desk: "#d2c0c0", body: "#17161f", grey: "#e6e4ea", mid: "#c9c7d2", line: "#a9a6b6", ink: "#1b1838", soft: "#6a6678", white: "#fbfaf7", me: "#8f1d35", cream: "#fff1dc" };
/** A box with stepped corners. */
const box = (x, y, w, h, c, s = 8) => { rect(x + s * 2, y, w - s * 4, h, c); rect(x + s, y + s, w - s * 2, h - s * 2, c); rect(x, y + s * 2, w, h - s * 4, c); };

// ---- The phone ----
function phone() { rect(0, 0, W, H, P.desk); box(X - 24, Y - 26, SW + 48, SH + 52, P.body, 12); }
/** Black corners over the screen, so that it sits in the case. */
function corners() { for (const [cx, cy, dx, dy] of [[X, Y, 1, 1], [X + SW, Y, -1, 1], [X, Y + SH, 1, -1], [X + SW, Y + SH, -1, -1]]) for (const [a, b, w] of [[0, 0, 32], [0, 8, 16], [0, 16, 8], [0, 24, 8]]) rect(dx > 0 ? cx + a : cx - a - w, dy > 0 ? cy + b : cy - b - 8, w, 8, P.body); }
function status(time, c = P.ink) { text(time, X + 48, Y + 48, { font: jersey(2), color: c }); const x = X + SW - 112, y = Y + 18; rect(x, y, 56, 4, c); rect(x, y + 28, 56, 4, c); rect(x, y, 4, 32, c); rect(x + 52, y, 4, 32, c); rect(x + 56, y + 10, 6, 12, c); rect(x + 8, y + 8, 28, 16, c); for (let i = 0; i < 4; i++) rect(x - 64 + i * 12, y + 24 - i * 8, 8, 8 + i * 8, c); }
const CLOCK = { home: "9:01", dorm: "9:02", j2: "9:02", j3: "9:03", pope: "9:03", dusk: "9:06" };
function browser(s0) {
  // The address is at the bottom, as phones have it, so the page sits higher and clear of what the feed draws over the picture.
  rect(X, Y, SW, PAGE - Y, P.grey); status(CLOCK[s0] ?? "9:04"); rect(X, BAR, SW, 90, P.grey); box(X + 32, BAR + 8, SW - 64, 72, P.white); const o = BAR - Y - 56; const s = "maroonillion.vercel.app", f = jersey(3), w = width(s, f), x = X + (SW - w) / 2 + 20;
  text(s, x, Y + o + 116, { font: f, color: P.ink }); const l = Math.round(x) - 48; rect(l, Y + o + 92, 28, 24, P.soft); rect(l + 4, Y + o + 76, 4, 16, P.soft); rect(l + 20, Y + o + 76, 4, 16, P.soft); rect(l + 4, Y + o + 72, 20, 4, P.soft);
}
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function keyboard(off, lit) {
  const y0 = KEYTOP + off; if (off >= KEYS) return; rect(X, y0, SW, KEYS, P.mid); rect(X, y0, SW, 4, P.line);
  const key = (x, y, w, s, o = {}) => { const on = lit === (o.id ?? s), q = on ? 6 : 0; box(x, y + q + 6, w, 112 - q, P.line, 4); box(x, y + q, w, 112, on ? P.me : o.dark ? "#b3b1c0" : P.white, 4); if (s) text(s, x + w / 2, y + q + 78, { font: jersey(o.px ?? 4), color: on ? P.cream : P.ink, align: "center" }); };
  ROWS.forEach((r, j) => [...r].forEach((k, i) => key(X + [5, 54, 153][j] + i * 99 - (0), y0 + 22 + j * 138, 87, k)));
  const y2 = y0 + 22 + 2 * 138, y3 = y2 + 138; key(X + 5, y2, 132, "", { dark: true, id: "shift" }); key(X + SW - 138, y2, 132, "", { dark: true, id: "del" });
  const a = X + 71, b = y2 + 28; for (let i = 0; i < 4; i++) rect(a - 8 - i * 8, b + i * 8, 16 + i * 16, 8, P.ink); rect(a - 12, b + 32, 24, 24, P.ink); // shift
  const d = X + SW - 100, e = y2 + 32; for (let i = 0; i < 4; i++) rect(d - i * 4 + 12, e + i * 6, 8, 6, P.ink), rect(d - i * 4 + 12, e + 42 - i * 6, 8, 6, P.ink); rect(d + 16, e, 44, 48, P.ink); rect(d + 28, e + 14, 8, 8, "#b3b1c0"); rect(d + 44, e + 14, 8, 8, "#b3b1c0"); rect(d + 36, e + 20, 8, 8, "#b3b1c0"); rect(d + 28, e + 26, 8, 8, "#b3b1c0"); rect(d + 44, e + 26, 8, 8, "#b3b1c0"); // delete
  key(X + 5, y3, 190, "123", { dark: true, px: 3 }); key(X + 207, y3, 576, "", { id: " " }); key(X + 795, y3, 190, "go", { dark: true, px: 3 });
}
/** A tap: a ring that closes on the spot. i counts from the touch. */
function ring(x, y, i) {
  if (i < -5 || i > 4) return; const r = i < 0 ? 64 : 52, t = 16; // gone when the page answers, so it never lies on new words
  for (const [p, c] of [[8, C.night], [0, "#ffffff"]]) for (let a = -r - 8; a <= r + 8; a += 4) for (let b = -r - 8; b <= r + 8; b += 4) { const d = Math.hypot(a + 2, b + 2); if (d <= r + p && d > r - t - p) rect(x + a, y + b, 4, 4, c); }
}
/** One frame of a filmed shot inside the phone. */
async function screen(s, f) {
  const name = `E-${s}`, m = M[s] ?? await meta(name), k = m.marks ?? {}; phone();
  await within(X, PAGE, SW, SH - PAGE + Y, () => clip(name, f, { to: [X, PAGE, SW, 1650] })); browser(s);
  let off = s === "pope" ? 0 : KEYS; if (k.kbup > 0 && f >= k.kbup) off = Math.max(0, KEYS - (f - k.kbup + 1) * 104); if (k.kbdown > 0 && f >= k.kbdown) off = Math.min(KEYS, (f - k.kbdown + 1) * 104);
  let lit = null; [...(m.text ?? "")].forEach((c, i) => { const d = f - k[`key.${i}`]; if (d >= -1 && d < 5) lit = c; });
  await within(X, Y, SW, SH, () => keyboard(off, lit)); for (const [at, x, y] of m.taps ?? []) ring(X + Math.round(x * CSS), PAGE + Math.round(y * CSS), f - at); corners();
}

// ---- The group chat ----
const SQ = { 10: ["#f7f4ff", "#8d95b8", "#cdd2e6"], 30: ["#f0c65a", "#9a6f1e", "#d9a238"], 60: ["#f2953f", "#98501a", "#d3742a"], 85: ["#ea5f4a", "#8f2a25", "#c94436"] };
const FIRE = ["....r....", "...rr....", "...ror.r.", ".r.roorr.", ".rroyoor.", "rroyyyor.", "royyyyyor", "royywyyor", ".royyyor."];
function square(x, y, p, pts) {
  if (pts === 100) { const c = { r: "#c42f3b", o: "#f2772d", y: "#ffb52e", w: "#fff2c0" }; FIRE.forEach((row, j) => [...row].forEach((k, i) => c[k] && rect(x + i * p, y + j * p, p, p, c[k]))); return; }
  const [a, b, l] = SQ[pts]; rect(x + p, y, 7 * p, 9 * p, b); rect(x, y + p, 9 * p, 7 * p, b); rect(x + p, y + p, 7 * p, 7 * p, a); rect(x + p, y + 7 * p, 7 * p, p, l);
}
const SENT = JSON.parse(await (await fetch("/clips/E-done/share.json")).text()).replace(/http:\/\/localhost:\d+/, "https://maroonillion.vercel.app").split("\n"), EMO = { "⬜": 10, "🟨": 30, "🟧": 60, "🟥": 85, "🔥": 100 };
function chatBase(time) { phone(); rect(X, Y, SW, SH, P.white); rect(X, Y, SW, 150, P.grey); rect(X, Y + 146, SW, 4, P.line); status(time); text("study group", W / 2, Y + 124, { font: jersey(4), color: P.ink, align: "center" }); for (let i = 0; i < 5; i++) { rect(X + 60 - i * 8, Y + 72 + i * 8, 12, 8, P.me); rect(X + 60 - i * 8, Y + 136 - i * 8, 12, 8, P.me); } rect(X, 1716, SW, 4, P.mid); box(X + 32, 1744, SW - 64, 84, P.grey); text("Message", X + 64, 1802, { font: jersey(3), color: "#8a8798" }); }
const name = (s, y) => text(s, X + 60, y, { font: jersey(3), color: P.soft });
function bubble(lines, y, { mine = false, px = 4, extra = 0 } = {}) { const f = jersey(px), w = Math.max(extra, ...lines.map((l) => width(l, f))) + 64, h = lines.length * px * 22 + 44, x = mine ? X + SW - 32 - w : X + 32; box(x, y, w, h, mine ? P.me : P.grey); lines.forEach((l, i) => l && text(l, x + 32, y + 22 + px * 18 + i * px * 22, { font: f, color: mine ? P.cream : P.ink })); return { x, y, w, h }; }
const OBVIOUS = ["the obvious", "answer is", "the worst one"], UP = 716, MORE = 300, ANSWER = 250; // how far the chat scrolls when the grid is sent
/** What Duck sent. dy is how far it has scrolled. */
async function duck(dy, down) {
  name("Duck", 294 - dy); const x = X + 32, y = 320 - dy, w = 880, h = 480;
  box(x, y, w, h + 108, down ? P.mid : P.grey); await within(x + 8, y + 16, w - 16, h - 8, () => clip("E-og", 0, { x: 36, y: 58, to: [x + 8, y + 16, w - 16, h - 8] })); text("maroonillion.vercel.app", x + 32, y + h + 74, { font: jersey(3), color: P.ink });
  bubble(OBVIOUS, 940 - dy, { px: 6 });
}
/** Three dots, one up at a time. */
const dots = (y, i) => { box(X + 32, y, 184, 110, P.grey); for (let k = 0; k < 3; k++) rect(X + 72 + k * 40, y + 48 - (Math.floor(i / 8) % 3 === k ? 8 : 0), 20, 20, P.soft); };
const inside = (draw) => within(X, Y + 150, SW, 1716 - Y - 150, draw);
async function first(i) { chatBase("9:01"); await inside(async () => { await duck(0, i >= 160 && i < 166); if (i >= 20 && i < 140) { name("Ash", 1432); dots(1454, i - 20); } }); ring(700, 672, i - 160); corners(); }
async function sent(i) {
  chatBase("9:05"); const step = (from, by) => Math.round((by * Math.min(1, Math.max(0, (i - from) / 6))) / 4) * 4, more = step(ANSWER - 7, MORE), dy = step(11, UP) + more;
  await inside(async () => {
    await duck(dy); if (i < 12) return;
    const p = 8, s = p * 9 + 6, [a, b, c, d] = SENT, em = [...b].filter((k) => EMO[k]), rest = b.replace(/[^\d/ ]/gu, "").trim(), sw = em.length * s + 14 + width(rest, jersey(4));
    const r = bubble([a, "", c, d.replace(".vercel.app", ""), ".vercel.app"], 1416 - dy, { mine: true, extra: sw }); em.forEach((k, j) => square(r.x + 32 + j * s, r.y + 118, p, EMO[k])); text(rest, r.x + 32 + em.length * s + 14, r.y + 182, { font: jersey(4), color: P.cream });
    if (i < 90) return; name("Ash", 1244 - more); if (i < 130) return dots(1264, i - 90);
const pop = (t) => (t < 2 ? 16 : t < 4 ? 8 : 0); bubble(["what was the", "white square"], 1264 - more + pop(i - 130));
    if (i >= ANSWER) bubble(["candles"], 1504 - MORE + pop(i - ANSWER), { mine: true, px: 6 });
  }); corners();
}
async function end(i) {
  await screen("dusk", i); const w = 910, x = X + 40, y = 292; card(x, y, w, 812, { band: 48 }); const t = (s, yy, px, color = C.ink) => text(s, W / 2, y + yy, { font: jersey(px), color, align: "center" });
  t("maroonillion", 178, 6); t(".vercel.app", 294, 6); t("Day 0 is open now.", 410, 4, C.accent); t("Day 1 is January 5.", 498, 4); ["Unofficial student project.", "Not affiliated with the", "University of Chicago", "or Krillion."].forEach((s, k) => t(s, 590 + k * 62, 3, C.dim)); corners();
}
export async function film(n) {
  const s = SHOTS.findLast((q) => n >= q.at), i = n - s.at;
  if (s.name === "chat") return first(i); if (s.name === "sent") return sent(i); if (s.name === "end") return end(i); return screen(s.name, s.first + i);
}
