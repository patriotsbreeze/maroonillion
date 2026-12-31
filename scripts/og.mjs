// Share images, one per version, taken from the real title screens. node scripts/og.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
fs.mkdirSync("public/og", { recursive: true });
const b = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" });
for (const v of ["descent", "elevator", "kuvia", "quad"]) {
  const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://localhost:3177/studio?v=${v}&pos=0&phase=home`, { waitUntil: "load" });
  await page.addStyleTag({ content: ".bar,.start,.foot,nextjs-portal{visibility:hidden!important}" + (v === "quad" ? ".tag{visibility:hidden!important}" : "") }); // there the tagline would cover Ash
  await page.waitForSelector("canvas.stage[style]"); await page.waitForTimeout(1500);
  await page.screenshot({ path: `public/og/${v}.png` }); await page.close();
}
await b.close();
