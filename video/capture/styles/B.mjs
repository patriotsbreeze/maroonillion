// Films version B, the play-along. CLIPS=<dir> [K=2] node capture/styles/B.mjs --only clock|check --words moon,oom|scene.0 to scene.5|look
import fs from "node:fs"; import { close, OUT } from "../rig.mjs"; import { begin, reel, set, WIDE, PLAY_WIDE } from "../moves.mjs";
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/)));
const BEFORE = ["ottoman", "stars", "love", "evaristus", "fries", "60637"];
/** The whole film is one walk. Ash waits by the rink, and moves on by the points of each word when its number lands. */
export const BASE = 525, HITS = [[720, 10], [840, 30], [960, 60], [1080, 85], [1200, 100]], STOP = 1680, PART = 280;
/** The scene takes 24 frames to let the phoenix out, so it is asked for that much early and is seen first on the frame of the 100. It then stays to the end. */
export const BIRD = 1176;
const SHOTS = {
  /** Every answer in the film, checked in the real game. */
  async check() { for (const w of o.words.split(",")) { const c = await begin(BEFORE); const q = await c.page.textContent(".prompt"); await c.page.fill(".guess", w); await c.enter(); await c.until(".verdict"); console.log(q, "|", w, "->", await c.page.textContent(".answer"), await c.page.textContent(".verdict .tier")); await c.done(); } },
  /** The real clock, from the moment it says 10 to the moment it runs out. Browser zoom, and a taller bar so that the number can be read. */
  async clock() {
    const c = await begin(BEFORE, { css: PLAY_WIDE + ".ask{zoom:1.75!important;width:540px!important}.time{position:fixed!important;left:16px;top:8px;width:516.5714px;height:32px!important}.time b{font-size:30px!important;right:8px!important}.prompt{font-size:20px!important}.play{padding-bottom:0!important}" });
    for (let i = 0; i < 1400 && (await c.page.textContent(".time b")) !== "10"; i++) await c.frames(1);
    const box = await c.page.evaluate(() => { const b = document.querySelector(".time").getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((x) => x * 2); });
    await c.roll("B-clock"); await c.frames(600); const m = await c.cut(); fs.writeFileSync(`${OUT}/B-clock/clip.json`, JSON.stringify({ ...m, box })); console.log(box, JSON.stringify(m.sounds)); await c.done();
  },
  async scene(k) {
    const c = await reel("kuvia", WIDE, [0, 370, 960, 170], BASE), a = k * PART, z = Math.min(STOP, a + PART);
    for (let n = 0; n < z; n++) { if (n === a) await c.roll(`B-scene${k}`); const h = HITS.findIndex((x) => x[0] === n); if (h >= 0) await set(c, { phase: "reveal", tier: HITS[h][1], index: h, pos: BASE + HITS[h][1] }); if (n === BIRD) await set(c, { tier: 100, index: 4 }); await c.frames(1); }
    await c.cut(); await c.done();
  },
  /** Looking for a place. */
  async look() { for (const pos of o.pos.split(",").map(Number)) { const c = await reel("kuvia", WIDE, [0, Number(o.y ?? 370), 960, 540 - Number(o.y ?? 370)], pos); await c.frames(20); if (o.tier) { await set(c, { phase: "reveal", tier: Number(o.tier), pos: pos + 1 }); await c.frames(100); } await c.page.screenshot({ path: `${o.dir}/look-${pos}-${o.y ?? 370}-${o.tier ?? 0}.png` }); await c.done(); } },
};
try { await SHOTS[o.only.split(".")[0]](Number(o.only.split(".")[1])); } finally { await close(); }
