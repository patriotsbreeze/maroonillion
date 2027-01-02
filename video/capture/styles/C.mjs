// Version C, the quiet one: one walk from Cobb Gate to the Point at a real walking pace. CLIPS=<dir> node capture/styles/C.mjs --only gate,ducks [--from 0 --to 200] [--probe 0,90]
import fs from "node:fs"; import path from "node:path"; import { close, OUT } from "../rig.mjs"; import { reel, set, begin, at } from "../moves.mjs";
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/))), K = Number(process.env.K ?? 1);
const STEP = 4.2, FX = 360, BIG = { w: 1440, h: 540, dpr: 2 * K }; // 720 art pixels across, so the edit can choose the frame. One place is 420 art pixels.
/** The scene with Ash at world x (art pixels, 0 is where he starts), the ground at art row g. The game hurries him along at 189 art pixels a second; here he walks at 60, which is one a frame. */
async function scene(x, g, { warm = 90, bird = false, h = 540 } = {}) {
  const c = await reel("kuvia", { ...BIG, h }, [0, (g + 10) * 2, 1440, h - (g + 10) * 2], (x + 0.3) / STEP);
  await c.page.evaluate(([px, bird]) => {
    const M = Math.max; Math.max = (...a) => (a.length === 2 && a[0] === 45 ? px : M(...a));
    if (!bird) return; // The phoenix of a 100 hangs over Ash. Here it crosses the sky instead: same bird, same light and sparks, moved along by whole pixels.
    const D = CanvasRenderingContext2D.prototype, draw = D.drawImage; let on = false; window.__bird = null;
    D.drawImage = function (im, ...r) { if (im.width === 193 && !on && window.__bird !== null) { on = true; this.translate(window.__bird, 0); } draw.call(this, im, ...r); if (im.width === 150 && im.height === 120 && on) { on = false; this.setTransform(1, 0, 0, 1, 0, 0); } };
  }, [60 / STEP, bird]);
  await c.frames(warm); return c;
}
const go = (c, x) => set(c, { pos: (x + 0.3) / STEP });
const probe = o.probe?.split(",").map(Number);
/** Films n frames. each(i) runs before frame i. */
async function film(name, c, n, each = () => {}) {
  if (probe) { for (let i = 0; i < n; i++) { await each(i); await c.frames(1); if (probe.includes(i)) await c.page.screenshot({ path: path.join(o.out, `${name}-${String(i).padStart(3, "0")}.png`), scale: "device" }); } await c.done(); return; }
  await c.roll(`C-${name}`); const t0 = await c.page.evaluate(() => __film.vt); for (let i = 0; i < n; i++) { await each(i); await c.frames(1); }
  const m = await c.cut(); fs.writeFileSync(path.join(OUT, `C-${name}`, "clip.json"), JSON.stringify({ ...m, vt0: t0 })); await c.done();
}
const still = (name, x, g, n, warm) => async () => film(name, await scene(x, g, { warm }), n);
const walk = (name, x, g, n, { start = 0, stop = 1e9, ...how } = {}) => async () => { const c = await scene(x, g, how); await film(name, c, n, async (i) => { if (i === start) await go(c, Math.min(2940 - 0.3, x + stop)); }); };
const SHOTS = {
  gate: walk("gate", 0, 184, 196, { start: 48 }),
  ducks: still("ducks", 230, 170, 150, 100),
  /** 10 points are 42 art pixels at the game's 4.2 a point: he sets off as "Leo, 10." appears, and that is as far as it gets him. */
  pond: walk("pond", 330, 200, 152, { start: 12, stop: 42 }),
  bench: still("bench", 620, 170, 104, 130),
  async bird() { const c = await scene(690, 206, { bird: true, warm: 10 }); await set(c, { phase: "reveal", tier: 100 }); await c.frames(366); /* he cheers for six seconds; let him finish */ await film("bird", c, 200, async (i) => { if (i === 36) await go(c, 2900); await c.page.evaluate((b) => { window.__bird = b; }, -336 + i * 3); }); },
  window: still("window", 1100, 190, 104, 100),
  /** A taller window, because the scene keeps the ground off its bottom edge and this one starts up in the tower. */
  chapel: walk("chapel", 1560, 236, 152, { h: 640 }),
  choir: walk("choir", 1452, 120, 104),
  midway: walk("midway", 2060, 200, 104),
  /** One take from 57th Street to the Point: the train, the first of the sun, and the rest of it. He gets there on frame 470. */
  async dawn() { const c = await scene(2470, 200, { warm: 160 }); await film("dawn", c, 864, async (i) => { if (i === 0) await go(c, 2939.7); if (i === 474) await set(c, { phase: "done" }); }); },
  /** The two answers, asked of the real game. */
  async check() {
    for (const [g, pts] of [["leo", "10"], ["hyginus", "100"]]) { const c = await begin(["ottoman", "stars", "love"]); const q = await c.page.textContent("[data-phase=ask] .prompt"); await c.page.fill(".guess", g); await c.enter(); await c.until(".verdict"); await c.frames(120); console.log(q.trim(), "|", g, "|", (await c.page.textContent(".verdict")).trim()); if (!(await c.page.textContent(".verdict")).includes(`+${pts}`)) throw new Error("wrong points"); await c.done(); }
  },
};
let bad = 0; const list = o.only ? o.only.split(",") : Object.keys(SHOTS), t0 = Date.now(); let i = 0; if (o.out) fs.mkdirSync(o.out, { recursive: true });
await Promise.all(Array.from({ length: Number(o.jobs ?? 3) }, async () => { while (i < list.length) { const s = list[i++]; try { await SHOTS[s](); } catch (e) { bad++; console.log("FAILED", s, e.message); } } }));
await close(); console.log(`filmed in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(bad ? 1 : 0);
