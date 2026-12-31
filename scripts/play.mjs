// Plays the real API and the real page against a running server. [KEY=<PREVIEW_KEY>] node scripts/play.mjs [base] [version] [desktop|phone]
// ZERO=1 plays day 0 as the public does before launch, instead of day 1 with the preview pass.
import { chromium } from "playwright-core";
import fs from "node:fs";
const base = process.argv[2] ?? "http://localhost:3177", v = process.argv[3] ?? "kuvia", size = process.argv[4] ?? "desktop", zero = !!process.env.ZERO;
let bad = 0; const ok = (c, m) => { console.log(`${c ? "pass" : "FAIL"}  ${m}`); if (!c) bad++; };
const bank = {}; for (const f of fs.readdirSync("content/verified")) if (f !== "houses.json") for (const p of JSON.parse(fs.readFileSync(`content/verified/${f}`))) bank[p.prompt.replace(/\.?$/, ".")] = p;
const b = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" });
const ctx = await b.newContext({ viewport: size === "phone" ? { width: 390, height: 844 } : { width: 1440, height: 810 }, hasTouch: size === "phone", isMobile: size === "phone", permissions: ["clipboard-read", "clipboard-write"] });
ctx.setDefaultTimeout(8000); const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && !/40\d/.test(m.text()) && errors.push(m.text()));
const seen = []; page.on("response", async (r) => { if (r.url().includes("/api/")) seen.push(await r.text().catch(() => "")); });

await page.goto(zero ? `${base}/?v=${v}` : `${base}/preview?key=${process.env.KEY ?? "dev"}&v=${v}`); await page.waitForSelector(".go:enabled"); // it is on the page before it works
const name = `T${Date.now() % 1e6}`;
await page.fill(".who input", name); await page.selectOption(".who select", { index: 2 });
await page.click(".go");
let total = 0;
for (let i = 0; i < 7; i++) {
  await page.waitForSelector(".game[data-phase=ask] .prompt");
  const text = await page.textContent(".prompt"), p = bank[text];
  ok(!!p, `prompt ${i + 1}: ${text}`); if (!p) break;
  const best = p.answers.find((a) => a.tier === [100, 85, 60, 30, 10, 0, 100][i]);
  if (i === 0) {
    await page.fill(".guess", "zzzz not a thing"); await page.keyboard.press("Enter"); await page.waitForSelector(".nope");
    ok(true, "a wrong guess can be retried");
    ok(!seen.join("").includes(p.answers.at(-1).a), "answers are not sent to the browser before you answer");
    await page.waitForTimeout(1500); await page.reload(); await page.waitForSelector(".go:enabled");
    ok((await page.textContent(".go")).includes("Pick up"), "reload offers to resume"); await page.click(".go"); await page.waitForSelector(".guess");
    ok(Number(await page.textContent(".time b")) < 25, "clock kept running over the reload");
    ok((await page.textContent(".prompt")) === text, "same prompt after the reload");
  }
  if (best) { await page.fill(".guess", best.a.toUpperCase()); await page.keyboard.press("Enter"); total += best.tier; } else await page.click(".link");
  await page.waitForSelector(".game[data-phase=reveal]");
  ok((await page.textContent(".answer")) === (best?.a ?? "Skipped"), `reveal ${best?.tier ?? "skip"}`);
  await page.waitForTimeout(500);
  if (i === 6 && size === "phone") { // leaves before the results
    await page.click(".bar .icon >> nth=0"); await page.waitForSelector(".start .count");
    ok((await page.locator(".who").count()) === 0, "the last answer finishes the day"); await page.click(".start .go");
  } else await page.keyboard.press("Enter");
}
await page.waitForSelector(".game[data-phase=done]");
if (zero) {
  await page.click(".feels button >> nth=1"); await page.fill(".feedback input", "More of these"); await page.click(".feedback .chip");
  await page.waitForSelector(".done .fact[role=status]"); ok(true, "a tester can say what they thought");
}
ok(Number(await page.textContent(".total b")) === total, `score ${total}`);
ok((await page.locator(".picks li").count()) === 7, "seven picks listed");
if (size !== "phone") { await page.click(".done .go"); await page.waitForTimeout(200); const clip = await page.evaluate(() => navigator.clipboard.readText()); console.log(clip); ok(clip.includes(`${total}/700`), "share text"); }
await page.click(".done .chip >> nth=0"); await page.waitForSelector(".board, dialog p"); await page.waitForTimeout(400);
ok((await page.textContent("dialog")).includes(name), "on the leaderboard");
await page.keyboard.press("Escape"); await page.reload(); await page.waitForSelector(".start .count");
ok((await page.textContent(".start")).includes(`${zero ? "Day 0" : "Today"}: ${total}`), "cannot play the same day twice");
await page.click(".bar .chip >> nth=1"); ok(/Played/.test(await page.textContent("dialog")) && (await page.textContent(".stats")).includes(String(total)), "stats saved");
ok(!errors.length, `no page errors ${errors.slice(0, 3).join(" | ")}`);

const fresh = await b.newContext(), q = await fresh.newPage(); await q.goto(base); await q.waitForSelector(".start .go:enabled");
ok(/Day 0 is open.*January 5/.test(await q.textContent(".start")), "before launch the public gets day 0 and the date of day 1");
const locked = await q.evaluate(async () => (await fetch("/api/start", { method: "POST", body: JSON.stringify({ mode: "archive", day: 1, player: "abcdefgh1" }) })).status);
ok(locked === 403, "server keeps day 1 shut before launch");
ok((await q.locator(".versions").count()) === 0, "version switcher hidden from the public");
await b.close(); console.log(bad ? `${bad} FAILED` : "ALL PASS"); process.exit(bad ? 1 : 0);
