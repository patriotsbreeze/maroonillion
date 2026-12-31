// The handheld game trailer. CLIPS=<dir> node capture/styles/D.mjs --only kuvia,descent [--take 40 to film every 40th frame while designing]
// Every world clip covers the menu (frames 0 to 168) and then the world itself (from 168).
import { close } from "../rig.mjs"; import { WIDE, begin, reel, set } from "../moves.mjs";
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/))), thin = Number(o.take ?? 0);
/** Films n frames, calling each(i) before every one. */
async function shoot(c, name, n, each = () => {}) {
  if (!thin) { await c.roll(`D-${name}`); for (let i = 0; i < n; i++) { await each(i); await c.frames(1); } await c.cut(); return c.done(); }
  const { mkdirSync } = await import("node:fs"); mkdirSync(o.out, { recursive: true });
  for (let i = 0; i < n; i++) { await each(i); await c.frames(1); if (i % thin === 0) await c.page.screenshot({ path: `${o.out}/${name}-${String(i).padStart(3, "0")}.png` }); } await c.done();
}
const SHOTS = {
  /** Up before dawn: Harper to 57th Street. */
  async kuvia() { const c = await reel("kuvia", WIDE, [36, 384, 888, 130], 330); let p = 330; await shoot(c, "kuvia", 352, async (i) => { p += 0.98; await set(c, { pos: p + 0.6 }); }); },
  /** The cart, down to the pile. */
  async descent() { const c = await reel("descent", WIDE, [36, 500, 888, 30], 445); let p = 445; await shoot(c, "descent", 352, async () => { p = Math.min(700, p + 1); await set(c, { pos: Math.min(700, p + 0.6) }); }); },
  /** Waiting in the car, then a very good answer. */
  async elevator() { const c = await reel("elevator", WIDE, [36, 384, 888, 130], 400); await c.frames(60); await shoot(c, "elevator", 352, async (i) => { if (i === 138) await set(c, { phase: "reveal", tier: 100, pos: 500 }); }); },
  /** The doors already open, for the end card. */
  async elevend() { const c = await reel("elevator", WIDE, [36, 384, 888, 130], 400); await c.frames(60); await set(c, { phase: "reveal", tier: 100, pos: 500 }); await c.frames(160); await shoot(c, "elevend", 204); },
  /** Down the map. */
  async quad() { const c = await reel("quad", WIDE, [36, 384, 888, 130], 60); let p = 60; await shoot(c, "quad", 352, async () => { p += 0.98; await set(c, { pos: p + 0.6 }); }); },
  /** Pleased with himself, for the end card. */
  async quadend() { const c = await reel("quad", WIDE, [36, 384, 888, 130], 210); await c.frames(60); await set(c, { phase: "reveal", tier: 60 }); await shoot(c, "quadend", 204, async (i) => { if (i === 90) await set(c, { phase: "ask", tier: null }); if (i === 120) await set(c, { phase: "reveal", tier: 60 }); }); },
  /** The label on the cartridge. */
  async label() { const c = await reel("kuvia", WIDE, [0, 390, 960, 150], 233); await set(c, { phase: "reveal", tier: 100 }); await c.frames(126); await shoot(c, "label", 84); },
  /** Night behind the logo. */
  async title() { const c = await reel("kuvia", WIDE, [0, 470, 960, 70], 0); await c.frames(60); await shoot(c, "title", 152); },
  /** The encounter: the obvious answer at 0, the rare one at 90. */
  async fight() {
    const c = await reel("kuvia", WIDE, [0, 284, 960, 256], 233); await set(c, { index: 3 }); await c.frames(60);
    await shoot(c, "fight", 336, async (i) => { if (i === Number(o.low ?? 112)) await set(c, { phase: "reveal", tier: 10 }); if (i === Number(o.up ?? 178)) await set(c, { phase: "ask", tier: null }); if (i === Number(o.high ?? 224)) await set(c, { phase: "reveal", tier: 100 }); });
  },
  /** Nothing on film: asks the real game what each pope is worth. */
  async check() {
    for (const [name, points] of [["leo", 10], ["hyginus", 100]]) {
      const c = await begin(["ottoman", "stars", "love"]); const q = await c.page.textContent("[data-phase=ask] .prompt"); await c.page.fill(".guess", name); await c.enter(); await c.frames(10); const v = await c.page.textContent(".verdict");
      console.log(q, "|", name, "|", v.replace(/\s+/g, " ")); if (!q.includes("Name a Catholic pope.") || !v.includes(`+${points}`)) throw new Error("not what the film says"); await c.done();
    }
  },
};
const t0 = Date.now(); let bad = 0, i = 0; const list = o.only ? o.only.split(",") : Object.keys(SHOTS);
await Promise.all(Array.from({ length: Number(o.jobs ?? 3) }, async () => { while (i < list.length) { const s = list[i++]; try { await SHOTS[s](); } catch (e) { bad++; console.log("FAILED", s, e.message); } } }));
await close(); console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(bad ? 1 : 0);
