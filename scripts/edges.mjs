// Quick fingers and slow networks, in the real page. Each check is a bug that once reached the last review.
// npm run build, then node scripts/edges.mjs. It starts two servers of its own: before launch, and at noon on day 1.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let bad = 0; const ok = (c, m) => { console.log(`${c ? "pass" : "FAIL"}  ${m}`); if (!c) bad++; };

async function serve(port, FAKE_NOW) {
  const base = `http://localhost:${port}`;
  if (await fetch(base).then(() => true, () => false)) throw new Error(`Something is already running on port ${port}`);
  const env = { ...process.env, TABLE: "", ALLOW_LOCAL: "1", GAME_SECRET: "edges", FAKE_NOW };
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { env, stdio: "ignore" });
  process.once("exit", () => p.kill());
  for (let i = 0; i < 200; i++) { if (await fetch(`${base}/api/status`).then((r) => r.ok, () => false)) return base; await wait(100); }
  throw new Error("The server did not start. Run npm run build first.");
}
const [early, live] = await Promise.all([serve(3191, "2027-01-02T18:00:00Z"), serve(3192, "2027-01-05T18:00:00Z")]);
const b = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" });

/** A new player on the title screen. `sent` lists the guesses that reach the server. */
async function player(base) {
  const page = await (await b.newContext({ viewport: { width: 1000, height: 760 } })).newPage(), sent = [];
  page.setDefaultTimeout(9000);
  page.on("request", (r) => { if (r.url().includes("/api/answer")) sent.push(JSON.parse(r.postData()).guess); });
  await page.goto(base); await page.waitForSelector(".start .go:enabled");
  return { page, sent };
}
/** Delays the replies to one API call, and can change them. */
const slow = (page, action, ms, edit = () => {}) => page.route(`**/api/${action}`, async (route) => {
  const response = await route.fetch(), json = await response.json(); edit(json);
  await wait(ms); await route.fulfill({ response, json }).catch(() => {});
});
const phase = (page, name) => page.waitForSelector(`.game[data-phase=${name}]`);
const begin = async (page) => { await page.click(".start .go"); await page.waitForSelector(".game[data-phase=ask] .guess"); };
const guess = async (page, text) => { await page.fill(".guess", text); await page.keyboard.press("Enter"); };
const home = async (page) => { await page.click("[aria-label=Home]"); await page.waitForSelector(".start .go:enabled"); };
/** Skips `n` questions and stops at the last answer. */
async function skip(page, n) {
  for (let i = 0; i < n; i++) {
    if (i) await page.keyboard.press("Enter");
    await page.waitForSelector(".game[data-phase=ask] .guess"); await wait(60);
    await page.click(".ask .link"); await phase(page, "reveal"); await wait(650); // Enter does nothing for the first moment
  }
}

const checks = {
  async "results opened over a replay that is still loading stay as they are"() {
    const { page } = await player(live), replay = async () => { await page.click(".start .link >> text=Past days"); await page.click(`dialog button[aria-label^="Jan 4"]`); };
    await begin(page); await skip(page, 7); await page.keyboard.press("Enter"); await phase(page, "done"); await home(page);
    await replay(); await skip(page, 2); await home(page);
    await slow(page, "ask", 900); await slow(page, "start", 900);
    await replay(); await wait(150); await page.click(".start .go"); await wait(2600);
    return (await page.getAttribute(".game", "data-phase")) === "done" && (await page.locator(".picks li").count()) === 7;
  },
  async "a second guess entered in time is sent, even if the first reply comes after zero"() {
    const { page, sent } = await player(early);
    await slow(page, "start", 0, (r) => { if (r.ask) r.ask.left = 3000; }); await slow(page, "answer", 1500);
    await begin(page); await wait(1700); await guess(page, "zzzzz"); await wait(350); await guess(page, "Candles"); await wait(250); await page.fill(".guess", "p"); await wait(3500);
    return sent.includes("Candles");
  },
  async "Enter on a new guess does not take the suggestion for the old one"() {
    const { page, sent } = await player(early); await slow(page, "answer", 900);
    await begin(page); await guess(page, "Cndls"); await wait(200); await page.fill(".guess", "hoverboard thing");
    await page.waitForSelector(".close"); await wait(500); await page.keyboard.press("Enter"); await wait(2300);
    return sent.at(-1) === "hoverboard thing" && (await page.getAttribute(".game", "data-phase")) === "ask";
  },
  async "Enter on the same guess takes the suggestion, and so does a tap"() {
    for (const take of [(page) => page.keyboard.press("Enter"), (page) => page.click(".close button")]) {
      const { page } = await player(early); await begin(page); await guess(page, "Cndls"); await page.waitForSelector(".close"); await wait(500);
      await take(page); await phase(page, "reveal"); if ((await page.textContent(".answer")) !== "Candles") return false;
    }
    return true;
  },
  async "a sheet opened while the run loads does not cover the question"() {
    const { page } = await player(early); await slow(page, "start", 1200);
    await page.click(".start .go"); await wait(200); await page.click(".bar .chip >> nth=0");
    await page.waitForSelector(".game[data-phase=ask] .guess"); await wait(300); await page.keyboard.type("hello");
    return (await page.locator("dialog").count()) === 0 && (await page.inputValue(".guess")) === "hello";
  },
  async "testers keep the feedback box over a reload, until they have used it"() {
    const { page } = await player(early), boxes = async () => { await page.click(".start .go"); await phase(page, "done"); await wait(300); return page.locator("form.feedback").count(); };
    await begin(page); await skip(page, 7); await page.keyboard.press("Enter"); await page.waitForSelector("form.feedback");
    await home(page); await page.reload(); await page.waitForSelector(".start .go:enabled"); if ((await boxes()) !== 1) return false;
    await page.click(".feels button >> nth=1"); await page.click(".feedback .chip"); await page.waitForSelector("p.feedback");
    await home(page); return (await boxes()) === 0;
  },
};
await Promise.all(Object.entries(checks).map(async ([name, check]) => {
  try { ok(await check(), name); } catch (e) { ok(false, `${name}: ${e.message.split("\n")[0]}`); }
}));
await b.close(); console.log(bad ? `${bad} FAILED` : "ALL PASS"); process.exit(bad ? 1 : 0);
