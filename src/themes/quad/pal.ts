import { hash, type Ctx, type Sprite } from "@/pixel/kit";

/** The whole overworld uses these. Afternoon sun from the left: lights go cream and gold, shadows go plum. */
export const P = {
  K: "#2e1b2b", plum: "#594158",
  l1: "#8a7583", l2: "#b7a196", l3: "#dcc8a8", l4: "#f7ebcd",
  r0: "#6b2437", r1: "#9e3839", r2: "#c85f43", r3: "#ea9259",
  o2: "#ee9234", y1: "#d7862c", y2: "#f3bb42", y3: "#ffe58c",
  g0: "#2f4c43", g1: "#4f7443", g2: "#78994a", g3: "#96b250", g4: "#b6c965",
  s0: "#373c5a", s1: "#546a88", s2: "#8097a8",
  w1: "#3b7a9e", w2: "#5da5bf", w3: "#a9dcd8",
  p1: "#c5a27a", p2: "#e3c996",
  b0: "#573730", b1: "#925c3d",
  skin: "#f4c59d", skin2: "#a56a49", M: "#8c1a2d", W: "#fffaf0", blue: "#3f5da6",
} as const;
export type Ramp = readonly [string, string, string, string];
export const RED: Ramp = [P.r0, P.r1, P.r2, P.r3];
export const SLATE: Ramp = [P.s0, P.s1, P.s2, "#a9b6b6"];
export const STONE: Ramp = [P.l1, P.l2, P.l3, P.l4];

export const R = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
export const D = (c: Ctx, x: number, y: number, col: string) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, 1, 1); };

/** Like kit's baked(), but kept in main memory, because outline() has to read the pixels back. */
export function baked(w: number, h: number, draw: (c: Ctx) => void): Sprite {
  const img = document.createElement("canvas"); img.width = w; img.height = h; draw(img.getContext("2d", { willReadFrequently: true })!);
  return { img, w, h };
}
/** Adds a one pixel dark edge around everything drawn so far. The lit side gets a softer colour. */
export function outline(s: Sprite, dark: string = P.K, lit: string = P.plum): Sprite {
  const c = s.img.getContext("2d")!, { w, h } = s, im = c.getImageData(0, 0, w, h), a = im.data;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
  const put: [number, number, string][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y)) {
    if (on(x - 1, y) || on(x, y - 1)) put.push([x, y, dark]);
    else if (on(x + 1, y) || on(x, y + 1)) put.push([x, y, lit]);
  }
  for (const [x, y, col] of put) D(c, x, y, col);
  const img = document.createElement("canvas"); img.width = w; img.height = h; img.getContext("2d")!.drawImage(s.img, 0, 0); // back to a normal canvas for fast drawing
  return { img, w, h };
}
type Blob = { x: number; y: number; r: number };
/** Leafy crown: round clumps stacked back to front, each lit from the upper left, with leaf-shaped texture. */
function crown(c: Ctx, blobs: Blob[], ramp: Ramp, seed: number, w: number, h: number) {
  const n = (x: number, y: number, k: number) => hash(x + k * 131 + seed * 977, y);
  let cx = 0, cy = 0; for (const b of blobs) { cx += b.x; cy += b.y; } cx /= blobs.length; cy /= blobs.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hit: Blob | null = null;
    // leaves are little 3x2 dashes, staggered per row
    const lx = Math.floor((x + ((y >> 1) & 1) * 2) / 3), ly = y >> 1, leaf = n(lx, ly, 1);
    for (const b of blobs) { const dx = x - b.x, dy = (y - b.y) * 1.12; if (dx * dx + dy * dy < (b.r + (leaf - 0.55) * 2.6) ** 2) hit = b; }
    if (!hit) continue;
    const dx = (x - hit.x) / hit.r, dy = (y - hit.y) / hit.r;
    let L = 0.52 - dx * 0.3 - dy * 0.42 + (leaf - 0.5) * 0.34;
    L -= ((x - cx) * 0.35 + (y - cy) * 0.6) / Math.max(w, h);
    D(c, x, y, ramp[L > 0.8 ? 3 : L > 0.46 ? 2 : L > 0.2 ? 1 : 0]);
  }
}
export type TreeKind = "orange" | "yellow" | "red" | "green" | "pine";
const LEAF: Record<TreeKind, Ramp> = {
  orange: [P.r1, P.r2, P.o2, P.y2], yellow: [P.b1, P.y1, P.y2, P.y3], red: [P.r0, P.r1, P.r2, P.o2],
  green: [P.g0, P.g1, P.g2, P.g4], pine: [P.g0, "#3f6048", P.g1, P.g2],
};
const EDGE: Record<TreeKind, string> = { orange: P.r0, yellow: P.b0, red: P.K, green: "#243a38", pine: "#243a38" };

/** size 0 small, 1 medium, 2 a big quad elm. */
export function tree(kind: TreeKind, size: 0 | 1 | 2, seed: number): Sprite {
  if (kind === "pine") return outline(baked(34, 56, (c) => {
    R(c, 15, 47, 5, 8, P.b0); R(c, 15, 47, 2, 8, P.b1);
    for (let k = 0; k < 4; k++) {
      const top = 34 - k * 10.5, half = 15 - k * 3;
      for (let j = 0; j < 17; j++) { const hw = Math.round(half * (j + 2) / 18 + (j % 4 === 3 ? 1.5 : 0));
        for (let i = -hw; i <= hw; i++) { const L = 0.55 - i / half * 0.45 - (j / 17 - 0.5) * 0.5 + (hash(i * 3 + seed, j + k * 50) - 0.5) * 0.35;
          D(c, 17 + i, top + j, LEAF.pine[L > 0.8 ? 3 : L > 0.5 ? 2 : L > 0.2 ? 1 : 0]); } }
    }
  }), P.K, EDGE.pine);
  const w = [30, 46, 70][size], h = [36, 54, 78][size], r = [11, 17, 26][size], cx = w / 2, cy = r + 3;
  const b: Blob[] = [], N = [6, 9, 14][size];
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.283 + hash(seed, i) * 0.9, up = Math.sin(a) < 0 ? 1.04 : 0.88, k = 0.62 + hash(seed, i + 9) * 0.2; b.push({ x: cx + Math.cos(a) * r * k * up * 1.06, y: cy + Math.sin(a) * r * k * 0.86, r: r * (0.3 + hash(seed, i + 40) * 0.16) }); }
  if (size) b.push({ x: cx - r * 0.1, y: cy + r * 0.1, r: r * 0.66 });
  b.sort((p, q) => q.y - p.y); // lower clumps sit behind, so upper ones catch the light
  b.push({ x: cx + r * 0.2, y: cy + r * 0.05, r: r * 0.52 }, { x: cx - r * 0.3, y: cy - r * 0.22, r: r * 0.5 });
  return outline(baked(w, h, (c) => {
    const tw = [3, 5, 7][size], ty = cy + r * 0.5;
    R(c, cx - tw / 2, ty, tw, h - ty - 1, P.b0); R(c, cx - tw / 2, ty, Math.ceil(tw / 2.5), h - ty - 1, P.b1);
    R(c, cx - tw / 2 - 2, h - 3, 3, 2, P.b0); R(c, cx + tw / 2 - 1, h - 3, 3, 2, P.b0); D(c, cx - tw / 2 - 2, h - 3, P.b1);
    if (size) for (let i = 1; i < r * 0.7; i++) { R(c, cx - tw / 2 - i, ty + r * 0.7 - i, 3, 2, P.b0); R(c, cx + tw / 2 + i - 2, ty + r * 0.6 - i, 3, 2, P.b0); }
    crown(c, b, LEAF[kind], seed, w, Math.ceil(cy + r + 2));
  }), EDGE[kind], EDGE[kind]);
}
export function bush(kind: TreeKind, seed: number, w = 18): Sprite {
  const b: Blob[] = []; for (let x = 5; x <= w - 5; x += 4) b.push({ x, y: 7 + hash(seed, x) * 2, r: 5 });
  b.push({ x: w / 2 - 1, y: 5.5, r: 4.6 });
  return outline(baked(w, 14, (c) => crown(c, b, LEAF[kind], seed, w, 13)), EDGE[kind], EDGE[kind]);
}
/** Clipped hedge with a flat lit top. */
export const hedge = (w: number, seed = 1): Sprite => outline(baked(w + 2, 14, (c) => {
  for (let y = 1; y < 13; y++) for (let x = 1; x <= w; x++) {
    const n = hash(((x + (y & 2)) / 3) | 0, (y >> 1) + seed * 31), top = y < 6;
    D(c, x, y, top ? (n > 0.68 ? P.g4 : n > 0.2 ? P.g2 : P.g1) : n > 0.75 ? P.g2 : n > 0.35 ? P.g1 : P.g0);
  }
  R(c, 1, 6, w, 1, P.g1);
}), P.K, P.g0);
export const leafPile = (seed: number, w = 26): Sprite => outline(baked(w, 13, (c) => {
  for (let y = 0; y < 13; y++) for (let x = 0; x < w; x++) {
    const dx = (x - w / 2) / (w / 2 - 1), top = 11 - 10 * Math.sqrt(Math.max(0, 1 - dx * dx)) * (0.85 + hash(x >> 2, seed) * 0.25);
    if (y < top || y > 11 || Math.abs(dx) > 0.98) continue;
    const n = hash((x + (y & 1) * 2) >> 1, y + seed * 17), L = n - (y - top) / 26 - dx * 0.2;
    D(c, x, y, L > 0.75 ? P.y3 : L > 0.5 ? P.y2 : L > 0.24 ? P.o2 : L > 0 ? P.r2 : P.r1);
  }
}), P.r0, P.r0);
