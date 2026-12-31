// Films every clip a cut needs. CLIPS=<dir> [K=2 for 4K] node capture/shots.mjs --cut day0 --fmt wide [--only ten,walk]
import { camera as open, close, BOARD } from "./rig.mjs"; import { CUTS, T, ONE, TWO, WORLDS } from "../cuts.js";
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/)));
const cut = o.cut ?? "day0", fmt = o.fmt ?? "wide", tall = fmt === "tall", k = Number(process.env.K ?? 1), D = CUTS[cut], name = (s) => `${cut}-${fmt}-${s}`;
const film = { wide: { w: 960, h: 540, dpr: 2 * k }, tall: { w: 432, h: 768, dpr: 2.5 * k } }[fmt], bare = tall ? { w: 540, h: 960, dpr: 2 * k } : film;
// Browser zoom on the card, and the small print and buttons that nobody can read at this size taken away. The words and the scene are the game's own.
const camera = (x) => open({ base: `http://localhost:${D.site}`, epoch: D.site === 3201 ? "2026-12-31T15:00:00Z" : undefined, ...x });
const base = ".bar,.hud,.rail,.hint,.src,.deeper,.should,.fact,.ask>.meta,.versions{display:none!important}.prompt{text-wrap:wrap!important}[data-phase=reveal] .ask form{position:absolute!important;opacity:0!important;bottom:0}[data-phase=reveal] .ask{min-height:0}";
const play = base + (tall ? ".game{height:556px!important}.play{padding-bottom:0!important}.ask .go{font-size:26px}[data-theme] .prompt{font-size:36px!important;text-wrap:balance!important}[data-theme][data-phase=reveal] .prompt{font-size:26px!important}[data-theme] .answer{font-size:42px!important}[data-theme] .verdict .tier{font-size:25px}[data-theme] .verdict .tier b{font-size:64px!important;line-height:.8}.close{font-size:26px!important}.guess{font-size:30px!important;height:62px!important}"
  : ".ask{zoom:1.25;width:672px!important}[data-theme] .prompt{text-wrap:balance!important}.play{padding-bottom:16px!important}[data-theme] .verdict .tier b{font-size:85px!important;line-height:.55}[data-theme] .answer{font-size:47px!important}.close{font-size:32px!important}[data-theme] .verdict .tier{font-size:27px}");
const at = async (c, clip, f) => { const n = f - c.shot; if (n < 0) throw new Error(`${clip} is late by ${-n}`); await c.frames(n); c.shot = f; };
/** Types so that the last letter lands `end` frames into the shot. */
async function type(c, text, from, end) {
  await at(c, "type", from); c.mark("type"); const step = (end - from) / text.length;
  for (let i = 0; i < text.length; i++) { const wob = i && i < text.length - 1 ? Math.round(Math.sin(i * 7.3) * step * 0.3) : 0; await at(c, "key", Math.max(c.shot, Math.round(from + step * i) + wob)); await c.page.keyboard.type(text[i]); c.mark(`key.${i}`); }
  await at(c, "typed", end);
}
async function begin(before) {
  const c = await camera({ ...film, css: play }); await c.until(".go"); await c.frames(20);
  await c.click(".start .go"); await c.until("[data-phase=ask] .prompt");
  for (const g of before) { await c.frames(4); await c.page.fill(".guess", g); await c.enter(); await c.frames(3); if (await c.page.locator(".close").count()) { await c.frames(26); await c.enter(); } if (await c.page.locator(".nope").count()) throw new Error(`not a clean hit: ${g}`); await c.until(".verdict"); await c.frames(400); await c.enter("next"); await c.until("[data-phase=ask] .prompt"); }
  await c.frames(42); return c; // the scene settles above the new card
}
const reel = async (v, size, panel, pos = 0) => { const c = await camera({ ...size, url: `/reel?v=${v}&pos=${pos}` }); await c.until("canvas.stage"); await c.page.evaluate((p) => { const e = document.querySelector("#panel"); e.style.left = p[0] + "px"; e.style.top = p[1] + "px"; e.style.width = p[2] + "px"; e.style.height = p[3] + "px"; }, panel); await c.frames(60); return c; };
const set = (c, x) => c.page.evaluate((x) => window.__reel(x), x);
const SHOTS = {
  /** The obvious answer. */
  async one() {
    const c = await begin(D.tryBefore); await c.roll(name("one")); c.shot = 0;
    await type(c, D.obvious, ONE.type, ONE.typed); await at(c, "enter", ONE.yes); await c.enter("yes"); await c.frames(1); c.shot++; if (!(await c.page.locator(".verdict").count())) throw new Error("the obvious answer did not go straight in");
    await at(c, "end", T.two - T.one); await c.cut(); await c.done();
  },
  /** Another run up to the same question, and a rare answer this time, with a "Did you mean" on the way. */
  async two() {
    const c = await begin(D.tryBefore); await c.roll(name("two")); c.shot = 0;
    await type(c, D.rare, TWO.type, TWO.typed); await at(c, "enter", TWO.ask); await c.enter("ask"); if (!(await c.page.locator(".close").count())) throw new Error("no did you mean");
    await at(c, "yes", TWO.yes); await c.enter("yes"); await at(c, "end", T.walk - T.two); await c.cut(); await c.done();
  },
  async turn() { const c = await begin(D.turnBefore); for (let i = 0; i < 1400 && (await c.page.textContent(".time b")) !== "5"; i++) await c.frames(1); await c.roll(name("turn")); await c.frames(T.end - T.turn); await c.cut(); await c.done(); },
  async hookL() { const c = await reel("kuvia", tall ? { w: 540, h: 440, dpr: 2 * k } : { w: 1440, h: 540, dpr: 2 * k }, tall ? [20, 291, 500, 140] : [0, 390, 1440, 150]); await set(c, { phase: "reveal", tier: 10, pos: 23 }); await c.frames(126); await c.roll(name("hookL")); await c.frames(T.ladder + 30); await c.cut(); await c.done(); },
  async hookR() { const c = await reel("kuvia", tall ? { w: 540, h: 960, dpr: 2 * k } : { w: 1440, h: 540, dpr: 2 * k }, tall ? [20, 300, 500, 640] : [0, 390, 1440, 150], Math.max(0, D.hook.highPos - 233)); await set(c, { phase: "reveal", tier: 100, pos: D.hook.highPos }); await c.frames(126); await c.roll(name("hookR")); await c.frames(T.title + 30); await c.cut(); await c.done(); },
  async home() { const c = await camera({ ...film, css: ".bar,.foot,.versions,.tag{visibility:hidden!important}.start{display:none!important}" + (tall ? "[data-theme] .home .logo{font-size:62px!important}[data-theme] .home{padding-top:150px!important}" : "[data-theme] .logo{font-size:120px!important}[data-theme] .home{align-items:center!important;padding-left:0!important;padding-top:36px!important}") }); await c.until(".go"); await c.frames(30); await c.roll(name("home")); await c.frames(T.one - T.title); await c.cut(); await c.done(); },
  /** One take: from where the last answer left Ash to the Point, then the sunrise behind the slips. */
  async walk() {
    const from = D.rarePos, n = T.sun - T.walk, c = await reel("kuvia", bare, tall ? [0, 484, 540, 476] : [0, 500, 960, 40], from); await c.roll(name("walk"));
    // On a tall screen the game puts an elm in front when the ground is low, and its top is cut flat. Stay above that, then tilt down for the sunrise.
    const run = n - 2, top = (700 - from) / (run - 45); let p = from; // up to speed in 40 frames, down again in 50, and there as the bells start
    for (let i = 0; i < T.worlds - T.walk; i++) { p = Math.min(700, p + top * Math.max(0, Math.min(1, (i + 1) / 40, (run - i) / 50))); await set(c, { pos: i >= run ? 700 : Math.round(p * 100) / 100 }); if (tall && p > 668) await c.page.evaluate(() => { document.querySelector("#panel").style.top = "600px"; }); await c.frames(1); }
    await c.cut(); await c.done();
  },
  /** The same sunrise, composed to sit above the end card. */
  async end() { const c = await reel("kuvia", bare, tall ? [0, 600, 540, 360] : [36, 235, 888, 290], 640); await set(c, { pos: 700, phase: "done" }); await c.frames(260); await c.roll(name("end")); await c.frames(T.stop - T.end); await c.cut(); await c.done(); },
  async elevator() { const c = await reel("elevator", bare, tall ? [0, 590, 540, 370] : [0, 408, 960, 40], 300); await set(c, { phase: "reveal", tier: 85, pos: 385 }); await c.frames(Number(o.skip ?? 60)); await c.roll(name("elevator")); await c.frames(90); await c.cut(); await c.done(); },
  async descent() { const c = await reel("descent", bare, tall ? [0, 590, 540, 370] : [0, 500, 960, 40], 640); await set(c, { pos: 700 }); await c.frames(24); await c.roll(name("descent")); await c.frames(60); await c.cut(); await c.done(); },
  async quad() { const c = await reel("quad", bare, tall ? [0, 590, 540, 370] : [0, 408, 960, 40], 150); await c.roll(name("quad")); for (let i = 0; i < 60; i++) { await set(c, { pos: 170 + i }); await c.frames(1); } await c.cut(); await c.done(); },
  async cup() {
    const c = await camera({ w: 1000, h: 1000, dpr: 2 * k, base: BOARD, css: `.sheet{zoom:${tall ? 1.02 : 1.08};margin:0!important;position:fixed;left:20px!important;top:20px!important;box-shadow:none!important}.sheet .fine,.board small,.sheet header,.board li:nth-child(n+4){display:none!important}.tabs button{font-size:28px!important;min-height:52px!important}.board li{font-size:34px!important;padding:13px 4px!important}` });
    await c.until(".go"); await c.page.evaluate(() => [...document.querySelectorAll(".chip")].find((x) => x.textContent === "Board").click()); await c.until(".tabs"); await c.page.evaluate(() => document.querySelectorAll("[role=tab]")[1].click()); await c.until(".board li"); await c.frames(4);
    const r = await c.page.evaluate(() => { const b = document.querySelector(".sheet").getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    await c.roll(name("cup")); await c.frames(1); const m = await c.cut(); console.log("cup", r); const fs = await import("node:fs"), { OUT } = await import("./rig.mjs"); fs.writeFileSync(`${OUT}/${name("cup")}/clip.json`, JSON.stringify({ ...m, film: [2000, 2000], box: r.map((x) => x * 2) })); await c.done();
  },
};
const list = (o.only ? o.only.split(",") : Object.keys(SHOTS)); let i = 0, bad = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Number(o.jobs ?? 4) }, async () => { while (i < list.length) { const s = list[i++]; try { await SHOTS[s](); } catch (e) { bad++; console.log("FAILED", s, e.message); } } }));
await close(); console.log(`filmed in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(bad ? 1 : 0);
