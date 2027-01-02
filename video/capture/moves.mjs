// Filming moves that every version shares.
import { camera as open } from "./rig.mjs";
const K = Number(process.env.K ?? 1);
export const WIDE = { w: 960, h: 540, dpr: 2 * K }, TALLFILM = { w: 432, h: 768, dpr: 2.5 * K }, TALLBARE = { w: 540, h: 960, dpr: 2 * K };
/** Day 0 lives on 3201, before launch. Day 1 is on 3203. */
export const camera = (x = {}) => { const day1 = x.site === 3203; return open({ base: `http://localhost:${day1 ? 3203 : 3201}`, epoch: day1 ? undefined : "2026-12-31T15:00:00Z", ...x }); };
// Browser zoom on the card, and the small print and buttons that nobody can read at this size taken away. The words and the scene are the game's own.
const base = ".bar,.hud,.rail,.hint,.src,.deeper,.should,.fact,.ask>.meta,.versions{display:none!important}.prompt{text-wrap:wrap!important}[data-phase=reveal] .ask form{position:absolute!important;opacity:0!important;bottom:0}[data-phase=reveal] .ask{min-height:0}";
export const PLAY_TALL = base + ".game{height:556px!important}.play{padding-bottom:0!important}.ask .go{font-size:26px}[data-theme] .prompt{font-size:36px!important;text-wrap:balance!important}[data-theme][data-phase=reveal] .prompt{font-size:26px!important}[data-theme] .answer{font-size:42px!important}[data-theme] .verdict .tier{font-size:25px}[data-theme] .verdict .tier b{font-size:64px!important;line-height:.8}.close{font-size:26px!important}.guess{font-size:30px!important;height:62px!important}";
export const PLAY_WIDE = base + ".ask{zoom:1.25;width:672px!important}[data-theme] .prompt{text-wrap:balance!important}.play{padding-bottom:16px!important}[data-theme] .verdict .tier b{font-size:85px!important;line-height:.55}[data-theme] .answer{font-size:47px!important}.close{font-size:32px!important}[data-theme] .verdict .tier{font-size:27px}";
export const at = async (c, clip, f) => { const n = f - c.shot; if (n < 0) throw new Error(`${clip} is late by ${-n}`); await c.frames(n); c.shot = f; };
/** Types so that the last letter lands `end` frames into the shot. */
export async function type(c, text, from, end) {
  await at(c, "type", from); c.mark("type"); const step = (end - from) / text.length;
  for (let i = 0; i < text.length; i++) { const wob = i && i < text.length - 1 ? Math.round(Math.sin(i * 7.3) * step * 0.3) : 0; await at(c, "key", Math.max(c.shot, Math.round(from + step * i) + wob)); await c.page.keyboard.type(text[i]); c.mark(`key.${i}`); }
  await at(c, "typed", end);
}
/** Plays `before` off camera, one good guess for each question, and stops 42 frames into the next question. */
export async function begin(before, { size = WIDE, css = PLAY_WIDE, site = 3201, wait = 42 } = {}) {
  const c = await camera({ ...size, css, site }); await c.until(".go"); await c.frames(20);
  await c.click(".start .go"); await c.until("[data-phase=ask] .prompt");
  for (const g of before) { await c.frames(4); await c.page.fill(".guess", g); await c.enter(); await c.frames(3); if (await c.page.locator(".close").count()) { await c.frames(26); await c.enter(); } if (await c.page.locator(".nope").count()) throw new Error(`not a clean hit: ${g}`); await c.until(".verdict"); await c.frames(400); await c.enter("next"); await c.until("[data-phase=ask] .prompt"); }
  await c.frames(wait); return c; // the scene settles above the new card
}
export const reel = async (v, size, panel, pos = 0) => { const c = await camera({ ...size, url: `/reel?v=${v}&pos=${pos}` }); await c.until("canvas.stage"); await c.page.evaluate((p) => { const e = document.querySelector("#panel"); e.style.left = p[0] + "px"; e.style.top = p[1] + "px"; e.style.width = p[2] + "px"; e.style.height = p[3] + "px"; }, panel); await c.frames(60); return c; };
export const set = (c, x) => c.page.evaluate((x) => window.__reel(x), x);
