// Version E: one real Day 0 run on a phone. CLIPS=... node capture/styles/E.mjs --only home,dorm,pope,j2,j3,j5,j6,j7,done,og,dusk
// The page is 360 by 600 at 2.75, so an art pixel is exactly 4 film pixels. Nothing is zoomed. The words that must not
// be published (other questions, their answers and sources, the tester box) are hidden in the shots marked HIDE.
import fs from "node:fs"; import { camera, at, reel, set } from "../moves.mjs"; import { close, OUT } from "../rig.mjs";
const K = Number(process.env.K ?? 1), PHONE = { w: 360, h: 600, dpr: 2.75 * K, touch: true }, KEYS = 376;
const RUN = ["candles", "stars", "chance", "hyginus", "half chicken", "60628", "oom"], WORTH = [10, 30, 85, 100, 60, 85, 100];
const HIDE = "[data-phase=reveal] :is(.prompt,.answer,.fact,.deeper,.src){display:none!important} .feedback,.picks{display:none!important}";
// The dorm card keeps the question, the answer and the points, so it lines up with the pope card. Its small print also gives away another answer.
const LIGHT = "[data-phase=reveal] :is(.fact,.deeper,.src,.should){display:none!important}";
const only = (process.argv[process.argv.indexOf("--only") + 1] ?? "").split(",");
/** visualViewport is what a phone keyboard shrinks. */
const keys = (c, on) => { c.mark(on ? "kbup" : "kbdown"); return c.page.evaluate((h) => { Object.defineProperty(visualViewport, "height", { get: () => h, configurable: true }); visualViewport.dispatchEvent(new Event("resize")); }, on ? KEYS : 600); };
const roll = async (c, n) => { await c.roll(`E-${n}`); c.shot = 0; c.name = `E-${n}`; c.taps = []; c.text = []; };
const cut = async (c) => { const m = await c.cut(), f = `${OUT}/${c.name}/clip.json`; fs.writeFileSync(f, JSON.stringify({ ...m, taps: c.taps, text: c.text.join("") })); };
/** A thumb: down for 5 frames so the button's own :active shows, then up. */
const tap = async (c, sel, f, mark) => {
  await at(c, "tap", f); const b = await c.page.locator(sel).first().boundingBox(), x = Math.round(b.x + b.width * 0.55), y = Math.round(b.y + b.height / 2);
  c.taps.push([f, x, y]); c.mark(mark + ".down"); await c.page.mouse.move(x, y); await c.page.mouse.down(); await at(c, "held", f + 5); await c.page.mouse.up(); await c.page.evaluate(() => __settle()); c.mark(mark);
};
/** Two thumbs: uneven gaps, the same every time. */
const type = async (c, text, from, gap) => { let f = from; for (let i = 0; i < text.length; i++) { await at(c, "key", f); await c.page.keyboard.type(text[i]); c.mark(`key.${c.text.length}`); c.text.push(text[i]); f += Math.max(3, Math.round(gap * (0.7 + ((Math.sin((i + from) * 12.9) * 43758.5) % 1 + 1) % 1 * 0.6))); } return f; };
const open = async (css = "") => { const c = await camera({ ...PHONE, css }); await keys(c, false); await c.until(".go"); await c.frames(20); return c; };
/** Plays the run up to question n off camera with the same answers, and checks what each one was worth. */
async function upto(n, css) {
  const c = await open(css); if (n < 0) return c; await c.click(".start .go"); await c.until("[data-phase=ask] .prompt");
  for (let i = 0; i < n; i++) await answer(c, i);
  return c;
}
async function answer(c, i, wait = 400) { await c.frames(4); await c.page.fill(".guess", RUN[i]); await c.enter(); await c.frames(3); await worth(c, i); await c.frames(wait); await c.enter("next"); await c.frames(3); }
const worth = async (c, i) => { const p = await c.page.textContent(".verdict .tier b"); if (p !== `+${WORTH[i]}`) throw new Error(`${RUN[i]} was worth ${p}`); };
const jump = async (n) => {
  const c = await upto(n, HIDE); await c.frames(30); await c.page.fill(".guess", RUN[n]); await c.enter(); await worth(c, n); await c.frames(2); await roll(c, `j${n + 1}`); await at(c, "end", 80); await cut(c); await c.done();
};
const SHOTS = {
  async home() { const c = await open(); await c.frames(30); await roll(c, "home"); await tap(c, ".start .go", 66, "start"); await at(c, "end", 90); await cut(c); await c.done(); },
  async dorm() {
    const c = await open(LIGHT); await c.frames(30); await c.click(".start .go"); await c.until("[data-phase=ask] .prompt"); await roll(c, "dorm");
    await tap(c, ".guess", 18, "field"); await keys(c, true); const a = await type(c, "my roommate", 70, 6); await tap(c, ".ask .go", a + 10, "lock"); const miss = c.shot; await c.frames(1); c.shot++; console.log(await c.page.innerText(".nope"));
    const b = await type(c, "candles", miss + 92, 5); await tap(c, ".ask .go", b + 8, "hit"); await keys(c, false); await c.frames(1); c.shot++; await worth(c, 0); await at(c, "end", c.shot + 130); await cut(c); await c.done();
  },
  async pope() {
    const c = await upto(3); await keys(c, true); await c.frames(20); await roll(c, "pope");
    const a = await type(c, "hyginus", 58, 7); await tap(c, ".ask .go", a + 10, "hit"); await keys(c, false); await c.frames(1); c.shot++; await worth(c, 3); await at(c, "end", c.shot + 230); await cut(c); await c.done();
  },
  j2: () => jump(1), j3: () => jump(2), j5: () => jump(4), j6: () => jump(5), j7: () => jump(6),
  async done() {
    const c = await upto(6, HIDE); await c.page.fill(".guess", RUN[6]); await c.enter(); await c.frames(3); await worth(c, 6); await c.frames(400); await c.enter("next"); await c.until("[data-phase=done] .total"); await c.frames(45); await roll(c, "done");
    await tap(c, ".done .go", 96, "share"); await c.frames(1); c.shot++; const msg = await c.page.evaluate(() => navigator.clipboard.readText()); console.log(JSON.stringify(msg), await c.page.innerText(".done .go"));
    await at(c, "end", 160); await cut(c); fs.writeFileSync(`${OUT}/E-done/share.json`, JSON.stringify(msg)); await c.done();
  },
  /** The site's own link picture, for the preview in the chat. */
  async og() { const c = await camera({ w: 1200, h: 630, dpr: K, url: "/og/kuvia.png" }); await c.roll("E-og"); await c.frames(1); await c.cut(); await c.done(); },
  /** Where this run stopped, with no card, for the end. */
  async dusk() { const c = await reel("kuvia", PHONE, [0, 440, 360, 160], 400); await c.frames(60); await roll(c, "dusk"); await set(c, { pos: 470, phase: "done" }); await at(c, "end", 230); await cut(c); await c.done(); },
};
let bad = 0; const t0 = Date.now(); await Promise.all(only.map(async (s) => { try { await SHOTS[s](); } catch (e) { bad++; console.log("FAILED", s, e.message); } }));
await close(); console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(bad);
