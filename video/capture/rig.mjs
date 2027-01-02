// A camera for the real game. Each frame is one screenshot after moving the page's clock on by exactly 1/60 s.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const here = import.meta.dirname;
export const GAME = process.env.GAME ?? "http://localhost:3201", BOARD = process.env.BOARD ?? "http://localhost:3202";
export const OUT = process.env.CLIPS ?? path.join(here, "../out/clips");
let browser;
export const close = async () => (await browser)?.close();
/** w and h are CSS pixels. w*dpr by h*dpr is the size of the film. */
export async function camera({ w = 960, h = 540, dpr = 2, url = "/", base = GAME, css = "", epoch = "2027-01-05T15:00:00Z", save = {}, touch = false } = {}) {
  browser ??= chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb"] });
  const ctx = await (await browser).newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, permissions: ["clipboard-read", "clipboard-write"], locale: "en-US", timezoneId: "America/Chicago" });
  await ctx.addInitScript(`window.__epoch=${Date.parse(epoch)};window.__dpr=${dpr};`); await ctx.addInitScript(fs.readFileSync(path.join(here, "inject.js"), "utf8"));
  await ctx.addInitScript((s) => { if (!localStorage.getItem("maroonillion:v1")) localStorage.setItem("maroonillion:v1", JSON.stringify({ player: crypto.randomUUID(), name: "", house: "", muted: false, seenHelp: true, days: {}, live: null, ...s })); }, save);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); page.setDefaultTimeout(30000);
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.goto(base + url, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready);
  if (css) await page.addStyleTag({ content: css });
  let rec = null, chain = Promise.resolve();
  const cam = {
    page,
    async frames(n) {
      if (!rec) { await page.evaluate((k) => window.__step(k), n); return; }
      for (let i = 0; i < n; i++) {
        await page.evaluate(() => window.__step(1));
        const { data } = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, clip: { x: 0, y: 0, width: w, height: h, scale: dpr } });
        const f = path.join(rec.dir, `${String(rec.n++).padStart(5, "0")}.png`), before = chain; chain = fs.promises.writeFile(f, Buffer.from(data, "base64")).then(() => before);
      }
    },
    secs: (s) => cam.frames(Math.round(s * 60)),
    /** Let the page live without filming until a selector shows up. */
    async until(sel, max = 900) { for (let i = 0; i < max; i++) { if (await page.locator(sel).count()) return; await cam.frames(1); } throw new Error(`never saw ${sel}`); },
    async roll(name) { const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); rec = { name, dir, n: 0, marks: {}, from: await page.evaluate(() => __film.vt), s0: await page.evaluate(() => __film.sounds.length) }; },
    mark(k) { if (rec) rec.marks[k] = rec.n; },
    async cut() {
      await chain; const s = await page.evaluate((i) => __film.sounds.slice(i), rec.s0);
      const k = Number(process.env.K ?? 1), meta = { frames: rec.n, film: [(w * dpr) / k, (h * dpr) / k], marks: rec.marks, sounds: s.map((x) => ({ ...x, t: x.t - rec.from / 1000 })) };
      fs.writeFileSync(path.join(rec.dir, "clip.json"), JSON.stringify(meta)); console.log(rec.name, meta.frames, JSON.stringify(meta.marks)); rec = null; return meta;
    },
    /** Types like a person: uneven, but the same every time. */
    async type(text, { cps = 12, mark = "type" } = {}) {
      cam.mark(mark); let i = 0;
      for (const ch of text) { await page.keyboard.type(ch); cam.mark(`${mark}.${i}`); await cam.frames(Math.max(2, Math.round((60 / cps) * (0.75 + ((Math.sin(++i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.5)))); }
    },
    async enter(mark = "enter") { cam.mark(mark); await page.keyboard.press("Enter"); await page.evaluate(() => __settle()); },
    async click(sel, mark = "click") { cam.mark(mark); await page.evaluate((s) => document.querySelector(s).click(), sel); await page.evaluate(() => __settle()); },
    done: () => ctx.close(),
  };
  return cam;
}
