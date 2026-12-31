// Style A, "Same question". Films the real page in close-up, and the scene without its card.
// CLIPS=<dir> node capture/styles/A.mjs --only gate,ask1
import fs from "node:fs"; import path from "node:path"; import { close, OUT } from "../rig.mjs"; import { begin, reel, set, type, at, WIDE } from "../moves.mjs";
const o = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/ +/)));
// The game's card, pinned to the top of the film and set in type whose font pixel is a whole number of film pixels (Jersey is 27 to the em).
const CLOSE = ".bar,.hud,.rail,.hint,.src,.deeper,.should,.fact,.ask>.meta,.versions,.ask .link,.time b{display:none!important}.play{padding:0!important}"
  + "[data-phase=ask] .card.ask{position:fixed!important;left:0;top:0;width:960px!important;gap:0!important;padding:0 32px 32px!important}.ask .knit{margin:0 -32px!important;height:30px!important;padding:0 32px!important}"
  + "[data-phase=ask] .card.ask .prompt{font-size:81px!important;line-height:69px!important;order:1;margin:11px 0 15px!important;letter-spacing:0!important}"
  + "[data-phase=ask] .card.ask .time{order:2;height:30px!important;margin:0 0 14px!important}[data-phase=ask] .ask form{order:3}.ask:has(.close) .time{display:none!important}"
  + "[data-phase=ask] .ask form{gap:14px!important;grid-template-columns:minmax(0,1fr) auto!important}.ask .guess{height:104px!important;font-size:108px!important;padding:0 22px 8px!important}.ask .go{font-size:50px!important;height:98px!important;padding:0 24px 6px!important}"
  + "[data-phase=ask] .ask .close{font-size:67.5px!important;line-height:60px!important;margin-top:-4px}"
  // The page draws a text cursor for 24 px type. This one is for 108 px type.
  + "body>div[style*='z-index: 9999']{width:8px!important;height:76px!important;margin:20px 0 0 6px}body:has(.guess:placeholder-shown)>div[style*='z-index: 9999']{margin-left:-9px}";
const ask = (wait = 60) => begin([], { css: CLOSE, wait });
const got = async (c, answer, pts) => { await c.until(".verdict"); const a = (await c.page.textContent(".answer")).trim(), t = await c.page.textContent(".verdict .tier b"); if (a !== answer || t !== `+${pts}`) throw new Error(`${a} ${t}`); console.log("checked in the game:", a, t); };
/** The scene, with the firebird taken out of the picture so that the edit can fly it in front of the numeral. */
const noBird = (c) => c.page.evaluate(() => { window.__birds = new Map(); const f = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) { if (img.width === 150 && img.height === 120) { if (!window.__birds.has(img)) window.__birds.set(img, img.toDataURL()); return; } return f.call(this, img, ...a); }; });
const LOW = [0, 505, 960, 35];
const SHOTS = {
  /** First run. The first letter is there on frame 0, the last lands on frame 60, and the edit presses Lock in at 72. */
  async ask1() { const c = await ask(); await c.page.keyboard.type("c"); await c.roll("A-ask1"); c.shot = 0; for (const [i, f] of [12, 24, 30, 36, 48, 60].entries()) { await at(c, "key", f); await c.page.keyboard.type("andles"[i]); c.mark(`key.${i + 1}`); } await at(c, "end", 97); await c.cut(); await c.enter(); await got(c, "Candles", 10); await c.done(); },
  /** Second run, same question. */
  async ask2() { const c = await ask(); await c.roll("A-ask2"); c.shot = 0; for (let i = 0; i < 9; i++) { await at(c, "key", i * 6); await c.page.keyboard.type("a reactor"[i]); c.mark(`key.${i}`); } await at(c, "enter", 60); await c.enter("ask"); if ((await c.page.textContent(".close")).trim() !== "Did you mean Radioactive material?") throw new Error("no did you mean"); await at(c, "end", 193); await c.cut(); await c.enter(); await got(c, "Radioactive material", 100); await c.done(); },
  async gate1() { const c = await reel("kuvia", WIDE, LOW, 0); await c.frames(40); await c.roll("A-gate1"); await c.frames(96); await set(c, { phase: "reveal", tier: 10, pos: 10 }); await c.frames(110); await c.cut(); await c.done(); },
  async gate2() { const c = await reel("kuvia", WIDE, LOW, 0); await c.frames(150); await c.roll("A-gate2"); await c.frames(200); await c.cut(); await c.done(); },
  async fire() { const c = await reel("kuvia", WIDE, LOW, 0); await noBird(c); await c.frames(150); await c.roll("A-fire"); await set(c, { phase: "reveal", tier: 100, pos: 100 }); await c.frames(150); await c.cut();
    const b = await c.page.evaluate(() => [...window.__birds.values()]); if (b.length !== 4) throw new Error(`${b.length} birds`); const d = path.join(OUT, "A-bird"); fs.mkdirSync(d, { recursive: true }); b.forEach((u, i) => fs.writeFileSync(path.join(d, `${String(i).padStart(5, "0")}.png`), Buffer.from(u.split(",")[1], "base64"))); fs.writeFileSync(path.join(d, "clip.json"), JSON.stringify({ frames: 4, film: [150, 120], marks: {}, sounds: [] })); await c.done(); },
  /** One run from the first gate to the lake, then the sunrise. */
  async run() { const c = await reel("kuvia", WIDE, LOW, 90); await c.roll("A-run"); let p = 100; for (let i = 0; i < 270; i++) { p = Math.min(700, p + 2.75 * Math.min(1, (i + 1) / 8)); await set(c, { pos: p }); await c.frames(1); } await c.cut(); await c.done(); },
  async sun() { const c = await reel("kuvia", WIDE, LOW, 600); for (let p = 600; p < 655; p += 2.4) { await set(c, { pos: p }); await c.frames(1); } await c.roll("A-sun"); let p = 655; for (let i = 0; i < 380; i++) { p = Math.min(700, p + Math.max(0.75, Math.min(2.4, (700 - p) / 9))); await set(c, { pos: p }); if (p >= 700 && c.landed === undefined) { c.landed = i; c.mark("land"); } await c.frames(1); } await c.cut(); await c.done(); },
};
for (const s of o.only ? o.only.split(",") : Object.keys(SHOTS)) await SHOTS[s](); await close();
