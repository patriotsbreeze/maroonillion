// node edit/render.mjs --cut day0 --fmt wide [--k 2] [--from 0 --to 600] [--jobs 4] --out out/x.mkv      lossless picture, no sound
// --style A renders edit/styles/A.js instead of the main cut.
// node edit/render.mjs ... --stills 0,60,120 --out out/dir                                              single PNG frames
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process";
const { chromium } = createRequire(import.meta.url)("playwright"), root = path.join(import.meta.dirname, "..");
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/)));
const clips = process.env.CLIPS ?? path.join(root, "out/clips"), k = Number(o.k ?? 1), jobs = Number(o.jobs ?? 4);
const sinks = new Map(), types = { html: "text/html", js: "text/javascript", json: "application/json", png: "image/png", woff2: "font/woff2" };
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/frame") { const parts = []; req.on("data", (d) => parts.push(d)); req.on("end", () => { const s = sinks.get(u.searchParams.get("id")), ok = s.write(Buffer.concat(parts)); const go = () => res.end(); ok ? go() : s.once("drain", go); }); return; }
  const f = u.pathname.startsWith("/clips/") ? path.join(clips, u.pathname.slice(7)) : path.join(root, u.pathname);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { "Content-Type": types[f.split(".").pop()] ?? "application/octet-stream" }); res.end(d); } });
}).listen(0); await new Promise((r) => srv.once("listening", r));
const url = `http://localhost:${srv.address().port}/edit/film.html?cut=${o.cut ?? "day0"}&fmt=${o.fmt ?? "wide"}&k=${k}${o.style ? `&style=${o.style}` : ""}`;
const all = []; // one browser for each worker, because pages of one browser share a thread
const open = async () => { const b = await chromium.launch({ args: ["--force-color-profile=srgb", "--font-render-hinting=none"] }); all.push(b); const p = await b.newPage(); p.on("pageerror", (e) => { console.error("PAGE", e.message); process.exit(1); }); p.on("console", (m) => m.type() === "error" && console.error(m.text())); await p.goto(url); await p.waitForFunction("window.ready"); return p; };
const first = await open(), [w, h] = await first.evaluate("size"), total = await first.evaluate("total");
if (o.stills) {
  fs.mkdirSync(o.out, { recursive: true });
  const list = o.stills.split(",").map(Number), pages = [first, ...await Promise.all(Array.from({ length: Math.min(jobs, list.length) - 1 }, open))];
  await Promise.all(pages.map(async (p, j) => { for (let i = j; i < list.length; i += pages.length) { const d = await p.evaluate(async (n) => { await draw(n); return document.querySelector("canvas").toDataURL("image/png"); }, list[i]); fs.writeFileSync(path.join(o.out, `${String(list[i]).padStart(5, "0")}.png`), Buffer.from(d.split(",")[1], "base64")); } }));
} else {
  const from = Number(o.from ?? 0), to = Math.min(total, Number(o.to ?? total)), n = to - from, t0 = Date.now(), parts = Array.from({ length: jobs }, (_, j) => [from + Math.floor((n * j) / jobs), from + Math.floor((n * (j + 1)) / jobs)]);
  const pages = [first, ...await Promise.all(parts.slice(1).map(open))];
  const segs = await Promise.all(parts.map(async ([a, z], j) => {
    const seg = `${o.out}.${j}.mkv`, ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "png", "-framerate", "60", "-i", "-", "-c:v", "libx264rgb", "-qp", "0", "-preset", "ultrafast", "-threads", "2", seg], { stdio: ["pipe", "inherit", "inherit"] });
    sinks.set(String(j), ff.stdin); for (let i = a; i < z; i++) await pages[j].evaluate(([i, j]) => send(i, j), [i, j]);
    ff.stdin.end(); await new Promise((r) => ff.once("close", r)); return seg;
  }));
  fs.writeFileSync(`${o.out}.txt`, segs.map((s) => `file '${path.resolve(s)}'`).join("\n"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", `${o.out}.txt`, "-c", "copy", o.out]); for (const s of [...segs, `${o.out}.txt`]) fs.rmSync(s);
  console.log(`${n} frames ${w}x${h} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await Promise.all(all.map((b) => b.close())); srv.close();
