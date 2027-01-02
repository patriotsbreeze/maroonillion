import { hash, type Sprite } from "@/pixel/kit";
import { inAir, named, NAMES, type Name } from "./palette";

/** A colour by name from the table, or a plain hex colour that gets tinted by the time of day. */
export type Ink = Name | `#${string}`;
const LIST: string[] = [""];
const SEEN = new Map<string, number>();
const id = (c: Ink) => { let n = SEEN.get(c); if (n === undefined) { n = LIST.length; LIST.push(c); SEEN.set(c, n); } return n; };
const isNamed = new Set<string>(NAMES);

/** An indexed drawing. x = 0 is the middle of the place, y = 0 the line Ash walks on, up is negative. */
export class Art {
  d: Uint8Array;
  constructor(public w: number, public h: number, public ox = 0, public oy = 0) { this.d = new Uint8Array(w * h); }
  r(x: number, y: number, w: number, h: number, c: Ink) {
    x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; w = Math.round(w); h = Math.round(h);
    const v = id(c), W = this.w, d = this.d, x0 = Math.max(0, x), x1 = Math.min(W, x + w), y1 = Math.min(this.h, y + h);
    // A plain loop: fill() costs more to call than it saves on the short runs these drawings are made of.
    if (x1 - x0 > 24) for (let j = Math.max(0, y); j < y1; j++) d.fill(v, j * W + x0, j * W + x1);
    else for (let j = Math.max(0, y); j < y1; j++) for (let i = j * W + x0, e = j * W + x1; i < e; i++) d[i] = v;
  }
  p(x: number, y: number, c: Ink) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; const v = id(c); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v; }
  /** Raw index at a point, 0 for empty. */
  g(x: number, y: number) { x += this.ox; y += this.oy; return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  is(x: number, y: number, c: Ink) { return this.g(x, y) === id(c); }
  line(x0: number, y0: number, x1: number, y1: number, c: Ink, th = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.r(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), th, 1, c);
  }
  rows(x: number, y: number, rows: string[], pal: Record<string, Ink>, flip = false) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (c) this.p(x + (flip ? r.length - 1 - i : i), y + j, c); }));
  }
  /** Calls back for every pixel of an ellipse. */
  oval(cx: number, cy: number, rx: number, ry: number, c: Ink | ((x: number, y: number) => Ink | null)) {
    for (let y = -ry; y <= ry; y++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      if (typeof c === "string") this.r(cx - hw, cy + y, hw * 2 + 1, 1, c);
      else for (let x = -hw; x <= hw; x++) { const v = c(cx + x, cy + y); if (v) this.p(cx + x, cy + y, v); }
    }
  }
  /** Snow settles on every exposed top edge in the box, thicker where the surface is flat. */
  settle(x0: number, y0: number, x1: number, y1: number, deep = 2, chance = 1) {
    const top = (x: number) => { for (let y = y0; y < y1; y++) if (this.g(x, y)) return y; return y1; };
    const t: number[] = []; for (let x = x0 - 2; x <= x1 + 2; x++) t.push(top(x));
    for (let x = x0; x <= x1; x++) {
      const i = x - x0 + 2, y = t[i];
      if (y >= y1 || hash(x >> 2, y0 + 77) > chance) continue;
      const steep = Math.abs(t[i - 1] - t[i + 1]);
      if (steep > 5 && t[i - 1] !== y && t[i + 1] !== y) continue;
      const n = steep > 1 ? 1 : t[i - 2] === y && t[i + 2] === y ? deep : Math.min(deep, 2);
      this.r(x, y - n + 1, 1, n, "sn2"); this.p(x, y - n + 1, "sn3");
    }
  }
  /** Dark edge on the shaded (left) and lower sides, pale rim on the lit (right) side. */
  edge(x0: number, y0: number, x1: number, y1: number, c: Ink = "ink") {
    const add: number[] = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      if (!this.g(x, y) && (this.g(x + 1, y) || this.g(x - 1, y) || this.g(x, y - 1))) add.push(x, y);
    for (let i = 0; i < add.length; i += 2) this.p(add[i], add[i + 1], c);
  }
  /** Copies another drawing on top. */
  put(a: Art, x: number, y: number, flip = false) {
    for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) {
      const v = a.d[j * a.w + (flip ? a.w - 1 - i : i)]; if (!v) continue;
      const X = x + i + this.ox, Y = y + j + this.oy;
      if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.d[Y * this.w + X] = v;
    }
  }
  /** Turns the drawing into a picture for time k. */
  at(k: number): Sprite {
    const img = document.createElement("canvas"); img.width = this.w; img.height = this.h;
    const c = img.getContext("2d")!, data = c.createImageData(this.w, this.h), out = new Uint32Array(data.data.buffer), lut = tones(k);
    for (let i = 0; i < out.length; i++) out[i] = lut[this.d[i]];
    c.putImageData(data, 0, 0);
    return { img, w: this.w, h: this.h };
  }
}
const cache = new Map<number, Uint32Array>();
function tones(k: number) {
  let t = cache.get(k);
  if (!t || t.length !== LIST.length) {
    t = new Uint32Array(LIST.length);
    for (let i = 1; i < LIST.length; i++) {
      const s = LIST[i], hex = isNamed.has(s) ? named(s as Name, k) : inAir(s, k), n = parseInt(hex.slice(1), 16);
      t[i] = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
    }
    cache.set(k, t);
  }
  return t;
}
