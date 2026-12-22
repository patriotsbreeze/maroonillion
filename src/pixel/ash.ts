import { sprite, stamp, px, hash, type Ctx, type Sprite } from "./kit";

/**
 * Ash, the mascot: a small round phoenix chick in a scarf. Original character.
 * 20 wide, faces right. Anchor is the point between the feet.
 */
const PAL: Record<string, string> = {
  o: "#2b0a12", M: "#a01c2f", m: "#7a0f22", r: "#c93a42", F: "#ff8a2b", Y: "#ffd04f", y: "#fff0a6",
  C: "#ffe6c2", c: "#efc694", B: "#f6a723", b: "#cf7a12", E: "#1c070c", W: "#ffffff",
  S: "#f4efe6", s: "#cfc6bb", P: "#f27d72", L: "#e08a1e", T: "#6db7e8",
};
const crestA = ["......F.............", ".....FY..F..........", ".....FYF.YF.........", "......YyYYF........."];
const crestB = [".......F............", "....F.FY............", "....YFYF.F..........", ".....YYyYYF........."];
const head = [
  "....oooMMMooo.......",
  "...oMMMrrrMMMo......",
  "..oMMMrrrrrMMMo.....",
];
const eyes = {
  open:  ["..oMMMMrrCCCCCo.....", "..oMMMMMCCWECCCo....", "..oMMMMMCCEECPCBBo..", "..oMMMMMCCCCCCCBBBo.", "..omMMMMMCCCCCCbbo.."],
  blink: ["..oMMMMrrCCCCCo.....", "..oMMMMMCCCCCCCo....", "..oMMMMMCCEECPCBBo..", "..oMMMMMCCCCCCCBBBo.", "..omMMMMMCCCCCCbbo.."],
  happy: ["..oMMMMrrCCECCo.....", "..oMMMMMCCECECCo....", "..oMMMMMCCCCCPCBBo..", "..oMMMMMCCCCCCCBBBo.", "..omMMMMMCCCCCPbbo.."],
  sad:   ["..oMMMMrrCCCCCo.....", "..oMMMMMCCEECCCo....", "..oMMMMMCCWECCCBBo..", "..oMMMMMCCTCCCCBBBo.", "..omMMMMMCTCCCCbbo.."],
};
const scarf = ["..osSSSSSSSSSSSo....", "...osSsSSsSSsSo....."];
const bodies = {
  down: ["o.oMMMMMMCCCCCo.....", "FooMmmmMMMCCCCCo....", "YFoMMmmmMMCCCcCo....", ".YFomMMMMMCCCco.....", "..ooomMMMMCccoo.....", ".....ooooooooo......"],
  up:   ["..oMMMMMMCCCCCo.....", "o.omMMmmMCCCCCCo....", "FoommmmMMMCCCcCo....", "YFommMMMMMCCCco.....", ".YooomMMMMCccoo.....", ".....ooooooooo......"],
};
const feet = {
  stand: [".....L..L...........", ".....LL.LL.........."],
  a:     ["....L....L..........", "....LL...LL........."],
  b:     [".....L.L............", "......LLL..........."],
  tuck:  ["......LL.LL.........", "...................."],
};
type Look = keyof typeof eyes;
type Feet = keyof typeof feet;
const cache = new Map<string, Sprite>();
function frame(look: Look, foot: Feet, wing: keyof typeof bodies, flame: boolean): Sprite {
  const key = look + foot + wing + flame;
  let s = cache.get(key);
  if (!s) cache.set(key, (s = sprite([...(flame ? crestA : crestB), ...head, ...eyes[look], ...scarf, ...bodies[wing], ...feet[foot]], PAL)));
  return s;
}

export type AshMood = "idle" | "walk" | "happy" | "sad" | "fall";
/** Draws Ash with feet at x,y. t is seconds. */
export function ash(c: Ctx, x: number, y: number, t: number, mood: AshMood = "idle", flip = false) {
  const flame = Math.floor(t * 5) % 2 === 0;
  let look: Look = Math.floor(t * 10) % 37 < 2 ? "blink" : "open", foot: Feet = "stand", wing: keyof typeof bodies = "down", dy = 0;
  if (mood === "walk") { const k = Math.floor(t * 8) % 4; foot = (["a", "stand", "b", "stand"] as const)[k]; dy = k % 2; }
  if (mood === "happy") { look = "happy"; const k = (t * 3) % 1; dy = Math.round(Math.sin(k * Math.PI) * 6); foot = dy > 1 ? "tuck" : "stand"; wing = Math.floor(t * 10) % 2 ? "up" : "down"; }
  if (mood === "sad") look = "sad";
  if (mood === "fall") { foot = "tuck"; wing = Math.floor(t * 14) % 2 ? "up" : "down"; }
  stamp(c, frame(look, foot, wing, flame), x, y - dy, flip);
  // Scarf tail, blowing behind.
  const back = flip ? 1 : -1, w = Math.floor(t * (mood === "idle" ? 3 : 8));
  for (let i = 0; i < 5; i++) px(c, x + back * (8 + i), y - dy - 9 + (((i + w) >> 1) % 2) + (mood === "fall" ? -i : 0), i % 2 ? "#cfc6bb" : "#f4efe6");
  if (mood === "happy") for (let i = 0; i < 4; i++) { const k = (t * 1.4 + hash(i, 9)) % 1; px(c, x - 8 + i * 5, y - 22 - k * 10, i % 2 ? "#ffd04f" : "#ff8a2b"); }
}
