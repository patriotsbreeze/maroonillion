// Version C. One walk, before dawn to sunrise, with the words set under the picture like a film's.
import { g, C, W, H, clip, rect, jersey, clamp, ease, snap } from "../lib.js";
const B = 48; // frames in a beat: 75 beats a minute
/** Shot, first beat, and where to look: x and y are clip pixels at the picture's top left, zoom 2 is a close-up at 8x, from is the clip frame it starts on. */
const SHOTS = [
  ["gate", 0, { x: 480 }], ["ducks", 4, { x: 1600, y: 344, zoom: 2 }], ["pond", 7, { x: 704, dy: 28 }], ["bench", 10, { x: 1600, y: 336, zoom: 2 }], ["bird", 12, { x: 440, dy: 56 }], ["window", 16, { x: 1708, y: 280, zoom: 2 }],
  ["choir", 18, { x: 880, y: 300, zoom: 2 }], ["chapel", 20, { x: 560, tilt: true }], ["midway", 23, { x: 600, dy: 68 }], ["dawn", 25, { x: 600, dy: 64, from: B }],
];
export const frames = 42 * B, OPEN = 28 * B, END = 38 * B, SLIDE = 80, TOP = 556, BAR = 136, NIGHT = "#0b0d2b", T10 = C.t10, T100 = C.gold;
/** The words: from, to, then pieces of text with their colour. */
export const LINES = [
  [0, 184, ["Trivia. Obvious answer, ", 0, "10", T10, ". Rarest, ", 0, "100", T100, "."]],
  [4 * B + 12, 7 * B - 4, ["Name a Catholic pope."]],
  [7 * B + 12, 10 * B - 8, ["Leo, ", 0, "10", T10, "."]],
  [12 * B + 36, 16 * B - 8, ["Hyginus, ", 0, "100", T100, "."]],
  [23 * B + 8, 28 * B, ["Points walk you to the sunrise."]],
];
const set = (font, track) => { g.font = font; g.letterSpacing = `${track}px`; g.textBaseline = "alphabetic"; g.textAlign = "left"; };
function line(parts, x, y, px, { color = C.cream, mid = true, track = px } = {}) {
  set(jersey(px), track); const p = []; for (let i = 0; i < parts.length; i += 2) p.push([parts[i], parts[i + 1] || color]);
  const w = p.reduce((s, [t]) => s + g.measureText(t).width, 0) - track; let X = mid ? Math.round((x - w / 2) / px) * px : x;
  for (const [t, c] of p) { g.fillStyle = c; g.fillText(t, X, y); X += g.measureText(t).width; } g.letterSpacing = "0px"; return w;
}
/** Down the tower to the walkers, 56 art pixels, with a soft start and stop. */
const tilt = (i) => Math.round(56 * (clamp((i - 14) / 92) ** 2 * (3 - 2 * clamp((i - 14) / 92)))) * 4;
export async function film(n) {
  if (n >= END) return end(n - END);
  // The last shot runs on under the sunrise: the bars open, the walk does not stop.
  const [name, beat, o] = SHOTS.findLast((s) => n >= s[1] * B), i = n - beat * B + (o.from ?? 0), open = Math.round(clamp((n - OPEN) / 68) * BAR / 4) * 4, dy = Math.round((o.dy ?? 0) * (1 - open / BAR) / 4) * 4;
  rect(0, 0, W, H, NIGHT);
  if (n >= END - SLIDE) return sunrise(n, ease((n - END + SLIDE + 1) / SLIDE));
  if (o.zoom) await clip(`C-${name}`, i, { x: o.x, y: o.y, zoom: 2, to: [0, BAR, W, H - 2 * BAR] });
  else if (o.tilt) await clip(`C-${name}`, i, { x: o.x, y: tilt(i), to: [0, BAR, W, H - 2 * BAR] });
  else await clip(`C-${name}`, i, { x: o.x, y: BAR - open - dy, to: [0, BAR - open, W, H - 2 * (BAR - open)] });
  const l = LINES.find((l) => n >= l[0] && n < l[1]); if (l) line(l[2], W / 2, H - 38, 4);
}
/** The sunrise moves up by whole art pixels to make room, t from 0 to 1. The night comes up under it. */
async function sunrise(n, t) { const h = H - snap((H - TOP) * t); rect(0, 0, W, H, NIGHT); await clip("C-dawn", n - 24 * B, { x: 600, y: snap(316 * t), to: [0, 0, W, h] }); }
/** It is in place before the words come, all at once. */
async function end(i) {
  const top = TOP; await sunrise(END + i, 1);
  line(["maroonillion.vercel.app"], W / 2, top + 152, 7); line(["Day 0 is open now.  ", T100, "Day 1 is January 5."], W / 2, top + 270, 4);
  line(["Unofficial student project."], W / 2, top + 376, 3, { color: C.flake, track: 0 }); line(["Not affiliated with the University of Chicago or Krillion."], W / 2, top + 444, 3, { color: C.flake, track: 0 });
}
