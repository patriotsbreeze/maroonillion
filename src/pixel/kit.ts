/** Small pixel-art toolkit. Everything draws in whole logical pixels on a canvas that is scaled up. */
export type Ctx = CanvasRenderingContext2D;

export const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export const px = (c: Ctx, x: number, y: number, color: string) => rect(c, x, y, 1, 1, color);

/** Stable random number in 0..1 for a pair of integers. Use it instead of Math.random() so art never flickers. */
export function hash(a: number, b = 0): number {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Mix two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => Math.round(lerp(v, y[i], clamp(t))).toString(16).padStart(2, "0")).join("");
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Dithered blend: is the pixel at x,y "on" for a coverage of 0..1? */
export const dither = (x: number, y: number, amount: number) => amount > BAYER[(y & 3) * 4 + (x & 3)];

/** Vertical gradient through several colours in flat bands, with a dithered seam between bands. */
export function bands(c: Ctx, x: number, y: number, w: number, h: number, colors: string[], seam = 4) {
  const n = colors.length, bh = h / n;
  for (let i = 0; i < n; i++) rect(c, x, y + Math.floor(i * bh), w, Math.ceil(bh) + 1, colors[i]);
  for (let i = 1; i < n; i++) {
    const y0 = Math.floor(y + i * bh) - seam;
    c.fillStyle = colors[i];
    for (let j = 0; j < seam; j++) for (let k = 0; k < w; k++)
      if (dither(x + k, y0 + j, (j + 1) / (seam + 1))) c.fillRect(Math.round(x) + k, y0 + j, 1, 1);
  }
}

export type Sprite = { img: HTMLCanvasElement; w: number; h: number };
/** Builds a sprite from rows of characters. "." and " " are see-through; other characters look up the palette. */
export function sprite(rows: string[], palette: Record<string, string>): Sprite {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  const img = document.createElement("canvas"); img.width = w; img.height = h;
  const c = img.getContext("2d")!;
  rows.forEach((r, y) => [...r].forEach((ch, x) => { const col = palette[ch]; if (col) px(c, x, y, col); }));
  return { img, w, h };
}
/** Work that can stop between two steps and go on in a later frame. */
export type Bake<T> = Generator<void, T, void>;
export function bakeNow<T>(g: Bake<T>): T { for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** An empty sprite to paint into. */
export function blank(w: number, h: number): Sprite { const img = document.createElement("canvas"); img.width = w; img.height = h; img.getContext("2d")!.imageSmoothingEnabled = false; return { img, w, h }; }
/** Pre-renders something expensive once (a building, a tree) so each frame only blits it. */
export function baked(w: number, h: number, draw: (c: Ctx) => void): Sprite {
  const img = document.createElement("canvas"); img.width = w; img.height = h;
  const c = img.getContext("2d")!; c.imageSmoothingEnabled = false; draw(c);
  return { img, w, h };
}
/** Draws a sprite with its bottom centre at x,y. */
export function stamp(c: Ctx, s: Sprite, x: number, y: number, flip = false) {
  const dx = Math.round(x - s.w / 2), dy = Math.round(y - s.h);
  if (!flip) return void c.drawImage(s.img, dx, dy);
  c.save(); c.translate(dx + s.w, dy); c.scale(-1, 1); c.drawImage(s.img, 0, 0); c.restore();
}
export const blit = (c: Ctx, s: Sprite, x: number, y: number) => c.drawImage(s.img, Math.round(x), Math.round(y));

/** Falling snow in two depths. Give it the area to fill. */
export function snow(c: Ctx, t: number, w: number, h: number, amount = 1, dx = 0) {
  const n = Math.floor((w * h) / 900 * amount);
  for (let i = 0; i < n; i++) {
    const near = i % 3 === 0, sp = (near ? 16 : 9) * (0.7 + hash(i, 1) * 0.6);
    const x = (hash(i, 2) * w + Math.sin(t * 0.7 + i) * 5 + t * 3 + dx * (near ? 1 : 0.5)) % w;
    const y = (hash(i, 3) * h + t * sp) % h;
    c.fillStyle = near ? "#ffffff" : "#dfe8f3";
    c.fillRect(Math.floor((x + w) % w), Math.floor(y), near ? 2 : 1, near ? 2 : 1);
  }
}
