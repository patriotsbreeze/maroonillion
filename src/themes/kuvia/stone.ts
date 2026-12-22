import { hash } from "@/pixel/kit";
import type { Art, Ink } from "./art";

/** Building parts. Every measure is in art pixels; "base" is the bottom row of the part. */

/** Limestone. Light from the right: pale right edge, cool left edge, courses showing in patches. */
export function wall(a: Art, x: number, y: number, w: number, h: number, tone: 0 | 1 = 0, edge = true) {
  const [base, dark, pale]: Ink[] = tone ? ["st1", "st0", "st2"] : ["st2", "st1", "st3"];
  a.r(x, y, w, h, base);
  for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 7) {
    const X = x + i + ((j >> 2) & 1) * 3, k = hash(((X + 400) / 15) | 0, ((y + j + 400) / 11) | 0);
    if (k < 0.6) continue;
    const r = hash(X, y + j), n = 3 + ((r * 4) | 0);
    if (X + n < x + w - 1) { a.r(X, y + j + 3, n, 1, dark); if (r > 0.45) a.r(X, y + j, n - 1, 1, r > 0.8 ? pale : base); if (r > 0.6) a.p(X + n, y + j + 2, dark); }
  }
  if (edge) { a.r(x, y, Math.min(2, w / 4), h, dark); a.r(x + w - 1, y, 1, h, pale); }
}
/** Half width of a pointed arch at row k below its tip, for an arch of half width r. */
const point = (k: number, r: number, rise: number) => {
  const R = (r * r + rise * rise) / (2 * r), y = rise - k;
  return Math.max(0, Math.round(Math.sqrt(Math.max(0, R * R - y * y)) - (R - r)));
};
export function arch(a: Art, cx: number, base: number, w: number, h: number, c: Ink | ((x: number, y: number) => Ink | null), rise = Math.round(w * 0.8)) {
  const r = Math.floor(w / 2);
  for (let k = 0; k < h; k++) {
    const hw = k < rise ? point(k + 1, r, rise) : r, y = base - h + 1 + k;
    if (typeof c === "string") a.r(cx - hw, y, hw * 2 + (w & 1), 1, c);
    else for (let x = cx - hw; x < cx + hw + (w & 1); x++) { const v = c(x, y); if (v) a.p(x, y, v); }
  }
}
/** Small mullioned window with a stone hood. lit: 0 dark, 1 lamp on. */
export function pane(a: Art, x: number, y: number, w: number, h: number, lit = 0) {
  a.r(x - 1, y - 1, w + 2, 1, "st3"); a.r(x - 1, y, 1, h, "st1"); a.r(x - 1, y + h, w + 2, 1, "st3");
  a.r(x, y, w, h, lit ? "lit1" : "gl0");
  if (lit) { a.r(x, y + h - 2, w, 2, "lit0"); a.p(x + 1, y + 1, "lit2"); } else a.r(x + w - 1, y, 1, Math.ceil(h / 2), "gl1");
  if (w >= 5) a.r(x + (w >> 1), y, 1, h, "st1");
  if (h >= 7) a.r(x, y + (h >> 1) - 1, w, 1, "st1");
}
/** Tall pointed window with tracery at the top. */
export function lancet(a: Art, cx: number, base: number, w: number, h: number, lit = 0, lights = 3) {
  const rise = Math.round(w * 0.8);
  arch(a, cx, base + 1, w + 4, h + 4, "st3"); arch(a, cx - 1, base + 1, w + 3, h + 3, "st1");
  arch(a, cx, base, w, h, (x, y) => {
    const up = base - y;
    if (!lit) return x + (up >> 1) > cx + w * 0.25 + 4 && up > h * 0.3 ? "gl1" : "gl0";
    return up < h * 0.22 ? "lit0" : hash(x >> 1, y >> 2) > 0.86 ? "lit2" : "lit1";
  }, rise);
  const step = w / lights, top = base - h + 1;
  for (let i = 1; i < lights; i++) { const x = Math.round(cx - (w >> 1) + i * step); a.r(x, top + rise - 2, 1, h - rise + 2, "st1"); }
  for (let y = base - 7; y > top + rise + 2; y -= 8) a.r(cx - (w >> 1), y, w, 1, lit ? "lit0" : "st0");
  if (w >= 9) { // tracery: small heads over each light and one ring
    for (let i = 0; i < lights; i++) { const x = Math.round(cx - (w >> 1) + (i + 0.5) * step), s = Math.floor(step / 2); for (let k = 0; k <= s; k++) { a.p(x - k, top + rise - 3 + k, "st2"); a.p(x + k, top + rise - 3 + k, "st2"); } }
    const cy = top + Math.round(rise * 0.48), r = Math.max(1, Math.round(w * 0.16));
    a.r(cx - r, cy - r - 1, r * 2, 1, "st2"); a.r(cx - r, cy + r, r * 2, 1, "st2"); a.r(cx - r - 1, cy - r, 1, r * 2, "st2"); a.r(cx + r, cy - r, 1, r * 2, "st2");
  }
}
/** Battlements along the top of a wall. */
export function crenel(a: Art, x: number, y: number, w: number, big = 5, gap = 3, h = 4) {
  a.r(x - 1, y, w + 2, 2, "st3"); a.r(x - 1, y + 2, w + 2, 1, "st0");
  const n = Math.max(2, Math.round((w + gap) / (big + gap))), step = (w - big) / (n - 1);
  for (let i = 0; i < n; i++) { const X = Math.round(x + i * step); a.r(X, y - h, big, h, "st2"); a.r(X, y - h, 1, h, "st1"); a.r(X + big - 1, y - h, 1, h, "st3"); }
}
/** Thin stone spire with a knob. */
export function spire(a: Art, cx: number, base: number, h: number, w = 5) {
  const cap = Math.round(h * 0.62), r = w >> 1;
  a.r(cx - r, base - h + cap, w, h - cap + 1, "st2"); a.r(cx - r, base - h + cap, 1, h - cap + 1, "st1"); a.r(cx + r, base - h + cap, 1, h - cap + 1, "st3");
  for (let k = 0; k < cap; k++) { const hw = Math.round((k / cap) * r); a.r(cx - hw, base - h + k, hw * 2 + 1, 1, "st2"); a.p(cx + hw, base - h + k, "st3"); if (hw) a.p(cx - hw, base - h + k, "st1"); }
  a.r(cx - r - 1, base - h + cap, w + 2, 1, "st3"); a.p(cx, base - h - 1, "st3");
}
/** Stepped buttress with sloped, snow-catching set-offs. */
export function buttress(a: Art, x: number, base: number, w: number, h: number, steps = 3) {
  for (let i = 0; i < steps; i++) {
    const inset = Math.floor((i * w) / (steps * 2.4)), top = base - Math.round((h * (i + 1)) / steps), hh = Math.round(h / steps) + 1;
    a.r(x + inset, top, w - inset * 2, hh, "st2"); a.r(x + inset, top, 1, hh, "st1"); a.r(x + w - inset - 2, top, 2, hh, "st3");
    a.r(x + inset - 1, top, w - inset * 2 + 2, 1, "sn2"); a.r(x + inset, top + 1, w - inset * 2, 1, "st0");
  }
}
/** Steep gable end. Draws the stone triangle with a coping; returns nothing. */
export function gable(a: Art, cx: number, base: number, half: number, h: number, coping = 2) {
  for (let k = 0; k < h; k++) {
    const hw = Math.round((half * (k + 1)) / h), y = base - h + k;
    a.r(cx - hw, y, hw * 2 + 1, 1, "st2");
    if (hash(k >> 2, cx) > 0.62 && hw > 9) { const s = Math.round((hash(k >> 2, 5) - 0.5) * hw); if (k % 4 === 3) a.r(cx + s, y, 5, 1, "st1"); }
    a.r(cx - hw, y, coping + 1, 1, "st1"); a.r(cx + hw - coping, y, coping + 1, 1, "st3");
  }
}
/** Red tile roof seen side on, with tile courses and snow slipping off it. */
export function tiles(a: Art, x: number, y: number, w: number, h: number, slant = 0, snowy = 0.5) {
  for (let j = 0; j < h; j++) {
    const inset = Math.round(slant * (1 - j / h)), X = x + inset, W = w - inset * 2;
    a.r(X, y + j, W, 1, j < 2 ? "rf2" : "rf1");
    for (let i = 0; i < W; i++) {
      const wx = X + i, n = hash((wx / 9) | 0, (j / 5) | 0);
      if (j % 4 === 3 && n > 0.35) a.p(wx, y + j, "rf0");
      else if (n > 0.72 && (wx + (j >> 2) * 2) % 4 === 0) a.p(wx, y + j, "rf0");
      else if (n < 0.22 && j % 4 === 0) a.p(wx, y + j, "rf2");
    }
  }
  // Snow lies in tongues from the ridge down.
  for (let i = 0; i < w; i++) {
    const wx = x + i, d = Math.round(h * snowy * (0.25 + 0.95 * hash(wx >> 3, 3) * (0.5 + 0.5 * Math.sin(wx * 0.5 + hash(wx >> 3, 4) * 6) ** 2)));
    for (let j = 0; j < d; j++) { const inset = Math.round(slant * (1 - j / h)); if (i >= inset && i < w - inset) a.p(wx, y + j, j === 0 ? "sn3" : j === d - 1 ? "sn1" : "sn2"); }
  }
}
/** Bare tree. Same numbers, same tree. */
export function tree(a: Art, x: number, base: number, h: number, seed: number, near = true, spread = 0.5) {
  const [dark, mid, pale]: Ink[] = near ? ["bk0", "bk1", "bk2"] : ["mi0", "mi1", "mi1"];
  const tips: number[] = [];
  const limb = (px: number, py: number, ang: number, len: number, th: number, d: number) => {
    const n = Math.ceil(len); let X = px, Y = py;
    for (let i = 0; i < n; i++) {
      const bend = (hash(seed * 31 + d * 7 + i, px | 0) - 0.5) * 0.24; ang += bend + (d > 0 ? -Math.sign(Math.cos(ang)) * 0.012 : 0);
      X += Math.cos(ang); Y += Math.sin(ang);
      const t = Math.max(1, Math.round(th * (1 - (i / n) * 0.45)));
      a.r(X - t / 2, Y, t, 1, mid); if (t > 2) { a.r(X - t / 2, Y, 1, 1, dark); a.r(X + t / 2 - 1, Y, 1, 1, pale); }
      if (d > 0 && Math.abs(Math.cos(ang)) > 0.5 && hash(X | 0, (Y | 0) + seed) > 0.45) a.p(X, Y - 1, near ? "sn2" : "mi2");
    }
    if (d >= 5 || len < 4) { tips.push(X, Y); return; }
    const kids = d === 0 ? 4 : hash(seed + d, X | 0) > 0.55 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const s = (k - (kids - 1) / 2) * (d === 0 ? spread : spread * 1.15) + (hash(seed + k * 3, (Y | 0) + d) - 0.5) * 0.4;
      limb(X, Y, ang + s, len * (d === 0 ? 0.62 : 0.72) * (0.8 + 0.4 * hash(seed + k, X | 0)), Math.max(1, th * 0.58), d + 1);
    }
  };
  limb(x, base, -Math.PI / 2, h * 0.34, Math.max(2, h / 17), 0);
  if (near) { a.r(x - 4, base, 9, 1, "sn1"); a.r(x - 2, base - 1, 6, 1, "sn2"); a.r(x - Math.round(h / 34), base - 5, Math.max(2, Math.round(h / 17)), 5, mid); }
}
/** Evergreen shrub under snow. */
export function shrub(a: Art, cx: number, base: number, w: number, h: number, seed = 1) {
  for (let i = 0; i < w; i++) {
    const u = (i / (w - 1)) * 2 - 1, top = Math.round(h * Math.sqrt(1 - u * u * 0.85) * (0.8 + 0.25 * hash((i / 3) | 0, seed))), X = cx - (w >> 1) + i;
    a.r(X, base - top, 1, top + 1, "ev0");
    for (let j = 2; j < top; j++) if (hash(X, j + seed) > 0.72) a.p(X, base - j, "ev1");
    a.r(X, base - top, 1, 2 + ((hash(i >> 1, seed + 4) * h * 0.35) | 0), "sn2"); a.p(X, base - top, "sn3");
  }
}
/** Campus lamp: dark post, caged lantern with a crown. The lantern sits at base - h. */
export function lamp(a: Art, x: number, base: number, h = 34) {
  a.r(x, base - h + 9, 1, h - 8, "ir0"); a.r(x + 1, base - h + 9, 1, h - 8, "ir1");
  a.r(x - 1, base - 6, 4, 6, "ir0"); a.r(x - 2, base - 1, 6, 2, "ir0"); a.p(x + 2, base - 5, "ir1");
  a.r(x - 1, base - h + 9, 4, 1, "ir0");
  a.r(x - 2, base - h + 2, 6, 6, "lit1"); a.r(x - 1, base - h + 8, 4, 1, "lit0"); a.r(x, base - h + 3, 2, 4, "lit2");
  a.r(x - 3, base - h + 1, 8, 1, "ir0"); a.r(x - 2, base - h, 6, 1, "ir1"); a.p(x - 3, base - h, "ir0"); a.p(x + 4, base - h, "ir0"); a.r(x, base - h - 2, 2, 2, "ir0");
  a.r(x - 2, base - h - 1, 2, 1, "sn3"); a.r(x + 2, base - h - 1, 2, 1, "sn3");
}
/** Spruce loaded with snow. Solid enough to hide the end of a train. */
export function spruce(a: Art, cx: number, base: number, h: number, half: number, seed = 1) {
  const tier = 13; a.r(cx - 2, base - 5, 4, 6, "bk0");
  for (let k = 0; k < h - 4; k++) {
    const u = k / (h - 4), step = (k % tier) / tier, hw = Math.max(0, half * (u * 0.8 + step * 0.26 * Math.min(1, u * 3))), y = base - h + k;
    const l = Math.round(hw + (hash(k, seed) - 0.5) * 2.4 * u), r = Math.round(hw + (hash(k, seed + 5) - 0.5) * 2.4 * u);
    a.r(cx - l, y, l + r + 1, 1, "ev0"); a.r(cx + Math.round(r * 0.25), y, Math.max(0, Math.round(r * 0.7)), 1, "ev1");
    for (let x = cx - l; x <= cx + r; x++) {
      const n = hash((x + 300) >> 2, Math.floor(k / tier) + seed), far = Math.abs(x - cx) / (hw + 1);
      if (step < 0.1 + n * 0.4 - far * 0.12) a.p(x, y, x > cx ? "sn3" : "sn2"); else if (step < 0.16 + n * 0.4 - far * 0.12) a.p(x, y, "sn1");
    }
  }
  a.p(cx, base - h - 1, "sn3");
}
