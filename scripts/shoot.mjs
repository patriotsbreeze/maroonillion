// Screenshots of one version at chosen moments, without playing through the UI.
// node scripts/shoot.mjs <version> [desktop|phone|small|side|wide|ultra] [score,score,...] [--phase home|ask|reveal|done] [--tier 100] [--out dir]
// It opens /studio?v=...&pos=... which draws the real scene and card with fixed state.
import { chromium } from "playwright-core";
import fs from "node:fs";
const [v, size = "desktop", list = "0,350,700", ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i < 0 ? d : rest[i + 1]; };
const dir = opt("out", "shots"), phase = opt("phase", "ask"), tier = opt("tier", "60"), base = opt("base", "http://localhost:3177");
fs.mkdirSync(dir, { recursive: true });
const vp = { desktop: { width: 1440, height: 810 }, phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, wide: { width: 1920, height: 1080 }, side: { width: 844, height: 390 }, ultra: { width: 3440, height: 1440 } }[size];
const b = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" });
const page = await b.newPage({ viewport: vp, deviceScaleFactor: ({ phone: 2, small: 2, side: 3 })[size] ?? 1 });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text().slice(0, 300)));
for (const s of list.split(",")) {
  await page.goto(`${base}/studio?v=${v}&pos=${s}&phase=${phase}&tier=${tier}`, { waitUntil: "load" });
  await page.waitForSelector("canvas.stage[style]");
  await page.waitForTimeout(1100);
  const f = `${dir}/${v}-${size}-${phase}-${s}.png`; await page.screenshot({ path: f }); console.log(f);
}
await b.close();
