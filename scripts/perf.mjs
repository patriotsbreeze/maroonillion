// Speed checks against a production build. node scripts/perf.mjs <cold|api|load|draw> [label]
//   cold  time from starting the server to its first answers, and memory
//   api   latency of a full run, with the hardest guesses, and under a crowd
//   load  what a phone on slow 4G downloads and when it can play
//   draw  milliseconds of script per frame for each version
// Run `npm run build` first (`ALLOW_LOCAL=1 npm run build` for draw, which needs the studio). Run one part at a time, or they slow each other down.
import { spawn } from "node:child_process";
import fs from "node:fs";
const [part = "api", label = ""] = process.argv.slice(2), port = 3190, base = `http://localhost:${port}`;
// Like the live site with no database. Only the studio, for draw, needs the local shortcuts.
const env = { ...process.env, TABLE: "", GAME_SECRET: "perf", PREVIEW_KEY: "perf", ALLOW_LOCAL: part === "draw" ? "1" : "" };
const q = (xs, p) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))];
const r1 = (x) => Math.round(x * 10) / 10;
const show = (name, data) => console.log(JSON.stringify({ part, label, name, ...data }));
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function serve() {
  if (await fetch(base).then(() => true, () => false)) throw new Error(`Something is already running on port ${port}`);
  const t = performance.now(), p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { env, stdio: "ignore" });
  process.once("exit", () => p.kill());
  for (;;) { try { const r = await fetch(`${base}/api/status`); await r.text(); break; } catch { await wait(5); } }
  return { p, up: performance.now() - t, stop: () => new Promise((ok) => { p.once("exit", ok); p.kill(); }) };
}
const post = async (action, body) => {
  const t = performance.now(), r = await fetch(`${base}/api/${action}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: "mrn_preview=perf" }, body: JSON.stringify(body) });
  const data = await r.json(); return { ms: performance.now() - t, data, status: r.status };
};
const rss = (pid) => Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, "utf8"))[1]) / 1024;
const browser = async () => (await import("playwright-core")).chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: "chrome" });

if (part === "cold") {
  const up = [], start = [], ask = [], ans = [], mem = [];
  for (let i = 0; i < 5; i++) {
    const s = await serve(); up.push(s.up);
    const a = await post("start", { mode: "daily", player: `cold-${process.pid}-${i}` }); start.push(a.ms);
    const b = await post("ask", { token: a.data.token }); ask.push(b.ms);
    ans.push((await post("answer", { token: b.data.token, guess: "regenstien libary" })).ms); mem.push(rss(s.p.pid)); await s.stop();
  }
  show("cold", { firstStatus: r1(q(up, .5)), firstStart: r1(q(start, .5)), firstAsk: r1(q(ask, .5)), firstAnswer: r1(q(ans, .5)), rssMB: r1(q(mem, .5)) });
}
if (part === "api") {
  const s = await serve(), guesses = ["zzzz not a thing", "regenstien", "milton freidmann", "x", "saul belo"];
  const run = async (id, sink) => {
    const t = await post("start", { mode: "daily", player: id });
    (sink.start ??= []).push(t.ms); let token = t.data.token;
    for (let i = 0; i < 7; i++) {
      const k = await post("ask", { token }); (sink.ask ??= []).push(k.ms); token = k.data.token;
      for (const g of guesses) { const m = await post("answer", { token, guess: g }); (sink[`guess${i + 1}`] ??= []).push(m.ms); if (m.data.token) { token = m.data.token; break; } }
      { const o = await post("answer", { token, giveUp: true }); if (o.data.token) token = o.data.token; }
    }
    const f = await post("finish", { token, name: "Perf" }); (sink.finish ??= []).push(f.ms);
  };
  await run(`warm-${process.pid}-x`, {});
  const one = {}; for (let i = 0; i < 8; i++) await run(`one-${process.pid}-${i}`, one);
  for (const k in one) show(k, { p50: r1(q(one[k], .5)), p95: r1(q(one[k], .95)) });
  const many = {}, t = performance.now(); await Promise.all(Array.from({ length: 40 }, (_, i) => run(`many-${process.pid}-${i}`, many)));
  const all = Object.values(many).flat(), sec = (performance.now() - t) / 1000;
  show("40 players at once", { requestsPerSecond: Math.round(all.length / sec), p50: r1(q(all, .5)), p95: r1(q(all, .95)), p99: r1(q(all, .99)) });
  await s.stop();
}
if (part === "load") {
  const s = await serve(), b = await browser();
  for (const v of ["", "?v=descent"]) {
    const got = [];
    for (let i = 0; i < 3; i++) {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), page = await c.newPage(), d = await c.newCDPSession(page);
      const size = {}, kind = {}; let total = 0, n = 0;
      await d.send("Network.enable"); await d.send("Network.setCacheDisabled", { cacheDisabled: true });
      d.on("Network.responseReceived", (e) => { kind[e.requestId] = e.type; });
      d.on("Network.loadingFinished", (e) => { n++; total += e.encodedDataLength; const k = kind[e.requestId] ?? "Other"; size[k] = (size[k] ?? 0) + e.encodedDataLength; });
      await d.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 });
      await d.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const t = performance.now(); await page.goto(`${base}/${v}`, { waitUntil: "commit" });
      await page.waitForSelector(".start .go:enabled", { timeout: 30000 }); const ready = performance.now() - t; await page.waitForTimeout(800);
      const m = await page.evaluate(() => new Promise((ok) => { let lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        setTimeout(() => ok({ fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0, lcp, long: performance.getEntriesByType("longtask").length }), 100); }));
      got.push({ ready, fcp: m.fcp, lcp: m.lcp, kb: total / 1024, n, js: (size.Script ?? 0) / 1024, css: (size.Stylesheet ?? 0) / 1024, font: (size.Font ?? 0) / 1024 }); await c.close();
    }
    show(v || "home", Object.fromEntries(Object.keys(got[0]).map((k) => [k, r1(q(got.map((g) => g[k]), .5))])));
  }
  await b.close(); await s.stop();
}
if (part === "draw") {
  const s = await serve(), b = await browser();
  for (const v of ["kuvia", "descent", "elevator", "quad"]) for (const [size, vp] of [["desktop", { width: 1920, height: 1080 }], ["phone", { width: 390, height: 844 }]]) {
    const page = await b.newPage({ viewport: vp, deviceScaleFactor: size === "phone" ? 3 : 1 });
    await page.addInitScript(() => { const raf = requestAnimationFrame.bind(window), ms = (window.__ms = []); window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); ms.push(performance.now() - a); }); });
    const out = {};
    for (const pos of [0, 350, 700]) {
      await page.goto(`${base}/studio?v=${v}&pos=${pos}&phase=ask`); await page.waitForSelector("canvas.stage"); await page.waitForTimeout(200);
      const ms = await page.evaluate(async () => { const m = window.__ms; m.length = 0; await new Promise((ok) => setTimeout(ok, 800)); return [...m]; });
      out[pos] = `${r1(q(ms, .5))}/${r1(q(ms, .95))} (${ms.length} frames)`;
    }
    show(`${v} ${size}`, out); await page.close();
  }
  await b.close(); await s.stop();
}
