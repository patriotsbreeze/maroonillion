// Style A, "Same question". 16 s at 150 beats a minute: a beat is 24 frames, and every cut is on one.
// The question is pinned to the top of the film and never moves. Answers and numbers hit underneath it, until the 100 takes the whole frame.
import { g, W, H, C, clip, rect, text, width, jersey, within, hash } from "../lib.js";
import { label } from "../film.js";
/** lock: the button goes down. pick, press: the suggestion is chosen and pressed. ten: the first answer lands. again: second run. ask: "Did you mean". hundred: the drop. run: six places, a beat each. sun, end. */
export const T = { lock: 72, ten: 96, obvious: 120, again: 192, ask: 252, pick: 360, press: 372, hundred: 384, rarest: 456, run: 528, sun: 672, end: 720, stop: 960 }, frames = T.stop;
const PIN = 382, FEET = 1040, P8 = 8;
/** The scene at 8x. ax is where Ash's middle goes, and his feet are always on the same line. */
const ASH = 855, GROUND = 864, near = (name, i, ax, dy = 0) => clip(name, i, { x: Math.round((ASH - ax / 2) / 4) * 4, y: GROUND - (FEET + dy) / 2, zoom: 2 });
/** The pinned question, cut from the filmed card itself. */
const pin = async () => { await within(0, 0, W, PIN, () => clip("A-ask1", 0)); rect(0, PIN, W, 12, C.paper2); rect(0, PIN + 12, W, 18, C.night); };
/** The knitted edge of the card, as filmed. */
const cuff = () => within(0, 0, W, 60, () => clip("A-ask1", 0));
/** A number standing in the snow. bands are colours from the top down, in rows of the font's own pixels, 15 in all. The outline is half a font pixel, which fills the notches. */
function numeral(s, x, base, px, bands, e = px / 2) {
  const font = jersey(px); g.font = font; g.fillStyle = C.night; for (const dx of [-e, 0, e]) for (const dy of [-e, 0, e, e * 2]) g.fillText(s, x + dx, base + dy);
  let y = base - 15 * px; for (const [rows, c] of bands) { g.save(); g.beginPath(); g.rect(0, y, W, rows * px); g.clip(); g.fillStyle = c; g.fillText(s, x, base); g.restore(); y += rows * px; } return width(s, font);
}
const ICE = [[2, "#eef3ff"], [9, C.t10], [4, "#8d95b8"]], HIT = [[15, "#ffffff"]], HEAT = [[2, "#fff8d0"], [3, "#ffe27a"], [5, "#ffb52e"], [3, "#f77f24"], [2, "#d8432a"]];
/** Snow, or sparks, thrown up by something heavy. */
function burst(i, x0, x1, y, cols, n = 40, v0 = 1) { if (i > 40) return; for (let k = 0; k < n; k++) { const x = x0 + hash(k, 1) * (x1 - x0), v = (9 + hash(k, 2) * 15) * v0, X = x + (hash(k, 3) - 0.5) * 15 * i, Y = y - v * i + 0.55 * i * i, s = hash(k, 4) > 0.6 ? 16 : 8; if (Y < y + 8) rect(Math.round(X / 8) * 8, Math.round(Y / 8) * 8, s, s, cols[k % cols.length]); } }
const JOLT = [16, 8, -8, 0], jolt = (i, k = 1) => (JOLT[i] ?? 0) * k;

/** The filmed card, its foot drawn 38 px higher so that more of the scene shows. */
const CARD1 = 728, CARD2 = 780, BTN = [1412, 476, 444, 208];
const foot = (y) => { rect(0, y - 30, W, 12, C.paper2); rect(0, y - 18, W, 18, C.night); };
async function lockDown(name, i) { const [x, y, w, h] = BTN; rect(x, y, w, h + 8, C.paper); await clip(name, i, { x, y, to: [x, y + 8, w, h - 8] }); rect(x, y + 8, w, h - 8, "#15163a55"); }
async function ask(name, i, scene, si) {
  const low = name === "A-ask2" && i >= 60, y = low ? CARD2 : CARD1; await near(scene, si, 1400); await within(0, 0, W, y - 30, () => clip(name, i)); foot(y);
  if (name === "A-ask1" ? i >= T.lock && i < T.lock + 8 : i >= 54 && i < 60) await lockDown(name, i);
  // The suggestion is a link in the game. Here it is chosen, then pressed.
  const n = i + T.again; if (low && n >= T.pick) { const d = n >= T.press ? 8 : 0; rect(726, 388, W - 726 - 40, 116, C.paper); rect(732, 390 + d, 1048, 104, d ? C.yarn2 : C.accent); if (!d) rect(732, 494, 1048, 8, C.night); text("Radioactive material", 740, 478 + d, { font: jersey(5), color: C.cream }); text("?", 1792, 478, { font: jersey(5), color: C.ink }); }
}
async function ten(n) {
  const i = n - T.ten, d = jolt(i); await near("A-gate1", n, 1400, d); const w = numeral("10", 96, FEET + d, 38, ICE); burst(i + 2, 96, 96 + w, FEET, ["#eef3ff", "#ffffff", "#b9c3dc"]); await pin();
  if (n >= T.obvious) label(["Obvious:", "10 points."], 1010, 470, { font: jersey(7), px: 7, pop: n - T.obvious });
}
const birdX = (i) => Math.round((-500 + 34 * i) / 8) * 8, BASE = 728, NX = 236;
async function hundred(n) {
  const i = n - T.hundred, d = jolt(i, 2); await near("A-fire", i, 300, d); numeral("100", NX, BASE + d, 44, i < 3 ? HIT : ICE);
  // The number stands alone for eight frames. Then the bird sets it alight: everything behind the wing burns, with a ragged edge.
  const X = birdX(i); g.save(); g.beginPath(); for (let y = 0; y < 900; y += 16) g.rect(0, y, Math.max(0, X - 40 + Math.round(hash(y, i >> 2) * 9) * 16), 16); g.clip(); numeral("100", NX, BASE + d, 44, HEAT); g.restore();
  burst(i + 2, NX, 1680, BASE + 8, ["#fff0a6", "#ffb03a", "#e0562c"], 90, 1.5);
  const Y = Math.round((540 - 3.4 * i + Math.sin(i / 11) * 40) / 8) * 8; await clip("A-bird", Math.floor(i / 6) % 4, { to: [X - 92 * P8, Y - 66 * P8, 150 * P8, 120 * P8], zoom: P8 });
  if (n >= T.rarest) label("Rarest: 100 points.", 476, 808, { font: jersey(6), px: 6, pop: n - T.rarest });
}
/** A beat in each place, wide and close by turns. Ash keeps his spot, so only the campus changes. */
const PLACES = [["A-run", 66], ["A-run", 106], ["A-run", 148], ["A-run", 180], ["A-run", 222], ["A-sun", 0]], SUN = 46;
async function run(n) {
  const i = n - T.run, k = Math.floor(i / 24), [name, from] = PLACES[k], f = from + (i % 24); await (k % 2 ? near(name, f, 856) : clip(name, f));
  rect(0, 0, W, 232, C.paper); rect(0, 224, W, 8, C.paper2); rect(0, 232, W, 14, C.night); await cuff(); text("More points, longer walk.", W / 2, 180, { font: jersey(6), color: C.ink, align: "center" });
}
/** The end card is the question card again: the address stands in the answer box, where the film starts over. */
async function sun(n) {
  const f = n - T.sun + SUN; if (n < T.end) return clip("A-sun", f); const i = n - T.end, d = jolt(i);
  await clip("A-sun", f, { to: [0, 200, W, H] }); rect(0, 0, W, CARD1 - 30 + d, C.paper); foot(CARD1 + d); await cuff();
  rect(64, 88 + d, 1792, 108, C.night); rect(70, 94 + d, 1780, 96, C.gold); rect(70, 178 + d, 1780, 12, "#ee8f33"); // the clock, full
  text("Day 0 is open now.", 108, 168 + d, { font: jersey(4), color: C.ink }); text("Day 1 is January 5.", W - 108, 168 + d, { font: jersey(4), color: C.ink, align: "right" });
  text("Unofficial student project. Not affiliated", 108, 308 + d, { font: jersey(4), color: C.dim }); text("with the University of Chicago or Krillion.", 108, 396 + d, { font: jersey(4), color: C.dim });
  rect(64, 476 + d, 1792, 208, C.night); rect(70, 482 + d, 1780, 196, "#fffaf0"); const w = text("maroonillion.vercel.app", 108, 632 + d, { font: jersey(7), color: C.ink }); if ((T.stop - 1 - n) % 64 < 32) rect(108 + w + 8, 502 + d, 16, 152, C.ink);
}
export async function film(n) {
  if (n < T.ten) return ask("A-ask1", n, "A-gate1", n); if (n < T.again) return ten(n);
  if (n < T.hundred) return ask("A-ask2", n - T.again, "A-gate2", n - T.again); if (n < T.run) return hundred(n); if (n < T.sun) return run(n); return sun(n);
}

