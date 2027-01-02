// Version K, "Krillion, but for UChicago": one phone, one question, two answers, then the walk. node capture/styles/K.mjs [--only c,r]
// The phone shows the game's own layout for an open keyboard. The small print on the result card is hidden (the note, the deeper cut and the source) and the
// question stays on the result card. Everything else is the real page.
import { camera, reel, set, at } from "../moves.mjs"; import { close } from "../rig.mjs";
const K = Number(process.env.K ?? 1), only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;
const PHONE = { w: 360, h: 780, dpr: 2 * K, touch: true, css: ":root,html,.game{--vvh:470px!important}.deeper,.src,.fact{display:none!important}[data-theme][data-phase=reveal] .ask .prompt{display:block!important}" };
/** A run up to question 1 with the first letters typed, then the rest typed between two frames, and Lock in pressed so that the score lands on `hit`. */
async function phone(name, word, have, from, to, hit, frames, points) {
  const c = await camera(PHONE); await c.page.evaluate(() => document.documentElement.toggleAttribute("data-keys", true)); await c.until(".start .go"); await c.frames(20); await c.click(".start .go"); await c.until("[data-phase=ask] .prompt"); await c.frames(26);
  for (const ch of word.slice(0, have)) { await c.page.keyboard.type(ch); await c.frames(3); }
  await c.roll(`K-${name}`); c.shot = 0; const rest = word.slice(have), step = (to - from) / rest.length;
  for (let i = 0; i < rest.length; i++) { await at(c, "key", Math.round(from + i * step + (i % 3 === 1 ? step * 0.25 : 0))); await c.page.keyboard.type(rest[i]); c.mark(`key.${i}.${rest[i]}`); }
  const b = await c.page.locator("form .go").boundingBox(); await at(c, "down", hit - 9); await c.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await c.page.mouse.down(); c.mark("down"); await at(c, "up", hit - 1); await c.page.mouse.up(); await c.page.evaluate(() => __settle()); c.mark("hit");
  await at(c, "end", frames); const got = (await c.page.textContent(".verdict .tier b")).trim(); if (got !== `+${points}`) throw new Error(`${word} gave ${got}`); await c.cut(); await c.done();
}
/** The scene at walking pace: one art pixel a frame. The game itself never walks this slowly, so the page's minimum speed is changed here. */
async function walk(name, tall, pos, to, frames) {
  const up = !tall && name === "3" ? 150 : 0; // the last wide shot has more sky above it, for the move back into the phone
  const c = await reel("kuvia", tall ? { w: 432, h: 960, dpr: 2.5 * K } : { w: 960, h: 740 + up, dpr: 2 * K }, tall ? [0, 598, 432, 300] : [0, 430 + up, 960, 300], `${pos}&art=${370 + up / 2}`);
  await c.page.evaluate(() => { const M = Math.max; Math.max = (...a) => (a.length === 2 && a[0] === 45 ? 60 / 4.2 : M(...a)); });
  // The elm that stands close to the eye would cross the whole tall picture, so the loop that draws it is given nothing to draw.
  if (tall) await c.page.evaluate(() => { const m = Math.min; Math.min = (...a) => (a.length === 2 && a[0] === 5 ? -1 : m(...a)); });
  await c.frames(120); await set(c, { pos: to }); await c.roll(`K-${tall ? "tall" : "wide"}-${name}`); await c.frames(frames); await c.cut(); await c.done();
}
const SHOTS = {
  c: () => phone("c", "candles", 2, 42, 88, 144, 232, 10),
  r: () => phone("r", "radioactive material", 6, 12, 56, 72, 250, 100),
  ...Object.fromEntries([false, true].flatMap((t) => [["1", 100, 160, 112], ["2", 400, 460, 84], ["3", 685, 700, 480]].map(([n, a, b, f]) => [`${t ? "t" : "w"}${n}`, () => walk(n, t, a, b, f)]))),
};
const list = Object.keys(SHOTS).filter((k) => !only || only.includes(k)); let bad = 0, i = 0;
await Promise.all([0, 1, 2, 3].map(async () => { while (i < list.length) { const k = list[i++]; try { await SHOTS[k](); } catch (e) { bad++; console.log("FAILED", k, e.message); } } }));
await close(); process.exit(bad ? 1 : 0);
