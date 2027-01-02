import { bakeNow, type Bake, baked, clamp, dither, hash, rect, type Ctx, type Sprite } from "@/pixel/kit";

/** One palette for the whole trip. Every ramp leans to plum in the shade and to cream or gold in the light. */
export const P = {
  K0: "#170d18", K1: "#2a1826", K2: "#452a3a",
  E0: "#38202a", E1: "#573236", E2: "#7c4839", E3: "#a4673f", E4: "#cb935a",
  L0: "#6b5a6a", L1: "#94807f", L2: "#bba491", L3: "#dbc6a3", L4: "#f6e9c9",
  S0: "#48608a", S1: "#6c8cb4", S2: "#9fbad2", S3: "#cddde6", S4: "#f5f7f0",
  M0: "#5c1122", M1: "#8f1d2e", M2: "#c04440",
  G0: "#b4631f", G1: "#e59a33", G2: "#ffcf66", G3: "#fff1b4",
  B0: "#1a2036", B1: "#2b3755", B2: "#48597a", B3: "#7a8fa6",
  V0: "#1f3a3c", V1: "#37625c", V2: "#6c9a7c", V3: "#bcd6a2",
  C0: "#0f4860", C1: "#1b8c9a", C2: "#55d8c6", C3: "#d2fbe0",
  R: "#f0b99a",
} as const;
export type Col = string;

const CHAINS: Col[][] = [
  [P.S4, P.S3, P.S2, P.S1, P.S0, P.B1, P.B0, P.K0],
  [P.L4, P.L3, P.L2, P.L1, P.L0, P.K2, P.K1, P.K0],
  [P.G3, P.G2, P.G1, P.G0, P.E2, P.E1, P.E0, P.K0],
  [P.R, P.E4, P.E3, P.E2, P.E1, P.E0, P.K0],
  [P.M2, P.M1, P.M0, P.K1, P.K0], [P.B3, P.B2, P.B1, P.B0, P.K0],
  [P.V3, P.V2, P.V1, P.V0, P.B0, P.K0], [P.C3, P.C2, P.C1, P.C0, P.B0, P.K0],
];
const pack = (hex: string) => (255 << 24 | parseInt(hex.slice(5, 7), 16) << 16 | parseInt(hex.slice(3, 5), 16) << 8 | parseInt(hex.slice(1, 3), 16)) >>> 0;
const DOWN = new Map<number, number>();
for (const ch of CHAINS) for (let i = 0; i + 1 < ch.length; i++) if (!DOWN.has(pack(ch[i]))) DOWN.set(pack(ch[i]), pack(ch[i + 1]));

/** Walks each pixel down its own ramp by dark(x, y) steps. This is how rooms get light pools without leaving the palette. */
export function* shadePixels(p: Uint32Array, w: number, x0: number, y0: number, x1: number, y1: number, dark: (x: number, y: number) => number): Bake<void> {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * w + x; let v = p[i]; if (v >>> 24 === 0) continue;
      const a = dark(x, y); if (a <= 0) continue;
      let n = Math.floor(a); if (dither(x, y, clamp((a - n - 0.4) / 0.2))) n++;
      while (n-- > 0) { const q = DOWN.get(v); if (q === undefined) break; v = q; }
      p[i] = v;
    }
    if ((y & 7) === 7) yield;
  }
}
export function relight(s: Sprite, dark: (x: number, y: number) => number) {
  const c = s.img.getContext("2d")!, d = c.getImageData(0, 0, s.w, s.h);
  bakeNow(shadePixels(new Uint32Array(d.data.buffer), s.w, 0, 0, s.w, s.h, dark)); c.putImageData(d, 0, 0);
}
export { pack };
let pad: HTMLCanvasElement | undefined;
const packed = new Map<Col, number>([["", 0]]);
/** One colour for each pixel, or "" for none. Goes through one image: thousands of single pixels cost far more than one picture. */
export function field(c: Ctx, x: number, y: number, w: number, h: number, col: (x: number, y: number) => Col) {
  pad ??= document.createElement("canvas"); pad.width = w; pad.height = h; const q = pad.getContext("2d")!, d = q.createImageData(w, h), p = new Uint32Array(d.data.buffer);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = col(i, j); let v = packed.get(k); if (v === undefined) packed.set(k, (v = pack(k))); p[j * w + i] = v; }
  q.putImageData(d, 0, 0); c.drawImage(pad, x, y);
}
export type Lamp = { x: number; y: number; r: number; p: number; sy?: number; down?: boolean };
/** Darkness everywhere, minus what the lamps give back. */
export const lamps = (ambient: number, list: Lamp[], max = 7) => (x: number, y: number) => {
  let a = ambient;
  for (const l of list) {
    const dx = x - l.x, dy = (y - l.y) * (l.sy ?? 1);
    if (l.down && dy < 0) continue;
    const q = 1 - Math.sqrt(dx * dx + dy * dy) / l.r; if (q > 0) a -= l.p * q;
  }
  return Math.min(max, a);
};

export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: Col, t = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy; c.fillStyle = col;
  for (;;) { c.fillRect(x0, y0, t, t); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
/** Filled ellipse, row by row. */
export function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: Col, from = -ry, to = ry) {
  c.fillStyle = col;
  for (let y = Math.ceil(from); y <= to; y++) { const k = 1 - (y / (ry + 0.5)) ** 2; if (k <= 0) continue; const w = Math.round(rx * Math.sqrt(k)); c.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); }
}
/** A box lit from the upper left: light top and left edge, dark right and bottom edge. */
export function block(c: Ctx, x: number, y: number, w: number, h: number, hi: Col, mid: Col, lo: Col, out?: Col) {
  if (out) { rect(c, x - 1, y, w + 2, h, out); rect(c, x, y - 1, w, h + 2, out); }
  rect(c, x, y, w, h, mid); rect(c, x, y + h - 1, w, 1, lo); rect(c, x + w - 1, y, 1, h, lo); rect(c, x, y, w - 1, 1, hi); if (h > 3) rect(c, x, y, 1, h - 1, hi);
}

const F: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447", M: "57755", N: "65555",
  O: "25552", P: "65644", Q: "25563", R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", W: "55775", X: "55255", Y: "55222", Z: "71247",
  0: "75557", 1: "26227", 2: "61247", 3: "61216", 4: "55711", 5: "74616", 6: "34652", 7: "71122", 8: "25252", 9: "25316",
  ".": "00002", ",": "00024", ":": "02020", "?": "61202", "!": "22202", "-": "00700", "=": "07070", "+": "02720", "/": "11244", "'": "22000", ">": "42124", "<": "12421",
};
/** 3x5 letters, one pixel apart. */
export function text(c: Ctx, x: number, y: number, s: string, col: Col, z = 1) {
  c.fillStyle = col;
  [...s].forEach((ch, i) => { const g = F[ch]; if (g) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (Number(g[r]) & (4 >> b)) c.fillRect(Math.round(x) + (i * 4 + b) * z, Math.round(y) + r * z, z, z); });
}

/** Wavy line shared by all soil layers. */
export const wave = (x: number, s: number) => Math.round(2.2 * Math.sin(x / 31 + s * 1.7) + 1.4 * Math.sin(x / 11 + s * 3.1) + 0.8 * Math.sin(x / 5 + s));

export type Layer = { h: number; ramp: [Col, Col, Col]; kind: "clay" | "sand" | "rubble" | "rock" | "snow" | "slab" };
/** Soil in layers. Marks come in clusters so it reads as ground, not as noise. */
export function* strata(c: Ctx, x0: number, x1: number, y0: number, layers: Layer[], seed: number, depth = 0): Bake<void> {
  const deep = layers.reduce((q, l) => q + l.h, 0); if (depth > deep) layers = layers.map((l, i) => (i === layers.length - 1 ? { ...l, h: l.h + depth - deep } : l));
  let y = y0;
  for (const [n, l] of layers.entries()) {
    const [lo, mid, hi] = l.ramp, wavy = n > 0 && l.kind !== "slab";
    for (let x = x0; x < x1; x++) { if (x % 240 === 0) yield; const o = wavy ? wave(x, seed + n) : 0; rect(c, x, y + o, 1, l.h - o + 4, mid); if (wavy) { rect(c, x, y + o, 1, 1, hi); if (hash(x >> 2, seed + n) > 0.45) rect(c, x, y + o - 1, 1, 1, lo); } }
    yield; const area = ((x1 - x0) * l.h) / 1000;
    if (l.kind === "clay") for (let i = 0; i < area * 9; i++) { if (i % 24 === 23) yield;
      const x = x0 + hash(i, seed * 7 + n) * (x1 - x0), yy = y + 4 + hash(i, seed * 9 + n) * (l.h - 6), w = 4 + hash(i, 3) * 11, k = hash(i, 5);
      rect(c, x, yy, w, 1, k > 0.62 ? hi : lo); rect(c, x + 2, yy + 1, w - 3, k > 0.62 ? 1 : 2, k > 0.62 ? mid : lo);
      if (k > 0.93) pebble(c, x + 5, yy + 4, 3 + (i % 3), P.L0, P.L1, P.L2, P.E0);
    }
    if (l.kind === "sand") for (let yy = 4; yy < l.h; yy += 4) { yield; for (let x = x0; x < x1; x++) {
      const o = Math.round(1.6 * Math.sin(x / 13 + yy) + Math.sin(x / 41 + yy * 2)), g = hash((x + yy * 5) >> 4, yy + seed);
      if (g > 0.3) rect(c, x, y + yy + o, 1, 1, g > 0.72 ? lo : hi); if (g > 0.86) rect(c, x, y + yy + o + 1, 1, 1, lo);
    } }
    if (l.kind === "rubble") for (let yy = 1; yy < l.h - 2; yy += 9) { yield; for (let x = x0 - (yy % 2) * 9; x < x1;) {
      const w = 11 + Math.floor(hash(x, yy + seed) * 13), v = hash(x + 3, yy);
      if (v > 0.05) { block(c, x + 1, y + yy + 1, w - 2, 7, v > 0.7 ? P.L2 : P.L1, v > 0.7 ? P.L1 : P.L0, P.K2, lo); if (v > 0.8) rect(c, x + 4, y + yy + 4, 4, 1, P.L0); }
      x += w;
    } }
    if (l.kind === "rock") for (let i = 0; i < area * 6; i++) { if (i % 24 === 23) yield;
      const x = x0 + hash(i, seed + 11) * (x1 - x0), yy = y + 3 + hash(i, seed + 12) * (l.h - 8), w = 14 + hash(i, 4) * 34;
      rect(c, x, yy, w, 1, lo); rect(c, x + 3, yy + 1, w - 8, 1, hi); if (i % 3 === 0) line(c, x + w, yy, x + w + 4, yy + 7, lo);
    }
    y += l.h; yield;
  }
}
export function pebble(c: Ctx, x: number, y: number, r: number, lo: Col, mid: Col, hi: Col, out: Col) {
  oval(c, x, y, r + 1, Math.ceil(r * 0.7) + 1, out); oval(c, x, y, r, Math.ceil(r * 0.7), lo); oval(c, x - 1, y - 1, r - 1, Math.max(1, Math.ceil(r * 0.7) - 1), mid); rect(c, x - r + 1, y - 1, Math.max(1, r - 1), 1, hi);
}

/** Row of books standing on y, spines only. */
const SPINES: [Col, Col][] = [[P.M1, P.M2], [P.E2, P.E3], [P.V1, P.V2], [P.B2, P.B3], [P.E3, P.E4], [P.M0, P.M1], [P.L1, P.L2], [P.B1, P.B2], [P.G0, P.G1], [P.L2, P.L3]];
export function books(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  let i = 0;
  for (let q = 0; q < w;) {
    const v = hash(seed, i), bw = Math.min(w - q, 2 + Math.floor(v * 3)), bh = h - Math.floor(hash(seed + 5, i) * h * 0.3), run = hash(seed + 9, i >> 2);
    if (v > 0.965 && w - q > 6) { q += 3; i++; continue; }
    const [a, b] = SPINES[Math.floor((run * 0.6 + v * 0.4) * SPINES.length) % SPINES.length];
    rect(c, x + q, y - bh, bw, bh, a); rect(c, x + q, y - bh, 1, bh, b); if (bw > 2 && v > 0.3) rect(c, x + q + 1, y - bh + 2, bw - 1, 1, i % 3 ? P.G1 : P.L3);
    if (h > 7 && v > 0.55) rect(c, x + q + 1, y - 3, Math.max(1, bw - 1), 1, P.L3);
    q += bw; i++;
  }
}

export type Look = { skin?: 0 | 1 | 2; hair?: [Col, Col]; top?: [Col, Col]; legs?: [Col, Col]; style?: "short" | "long" | "bun" | "curly" | "beanie" | "hood" | "fedora" | "bald"; hat?: [Col, Col]; coat?: boolean; pack?: Col; glasses?: boolean; pose?: "stand" | "up" | "sit" | "hold"; dark?: number; scarf?: Col; step?: 0 | 1 };
const SKIN: [Col, Col][] = [[P.R, P.E4], [P.E4, P.E3], [P.E2, P.E1]];
const BODY = [
  ".....oooooo.....", "...ooHHHHHHoo...", "..oHHHjjHHHHHo..", "..oHHjHHHHHHHo..", ".oHHHHHHHHHHHHo.", ".oHHHHssSSSSSSo.", ".oHHHsSSSSSSSSo.", ".oHHHsSSeSSSeSo.", ".oHHssSSeSSSeSo.", ".oHssSSSSSSSSSo.", "..ossSbSSSSbSo..", "...oosSSSSSoo...",
  "....oosSSSoo....", "...oTTTTTTTTo...", "..oTTTTTTTTTto..", "..oTTTTTTTTTto..", "..oTtTTTTTtTto..", "..oTtTTTTTtTto..", "..oTtTTTTTtTto..", "..oTtTTTTTtTto..", "..oSotTTTToSso..", "...ooPPPPPPoo...", "....oPPPPPpo....", "....oPPPoPpo....", "....oPPooPpo....", "....oPPooPpo....", "....oPPooPpo....", "....okkookko....", "....okkkokkko...", "....ooooooooo...",
];
export const PW = 26, PH = 42;
/** A small person with a big head, facing right, feet at the bottom. */
export function person(l: Look): Sprite {
  const ox = 5, oy = PH - BODY.length, [S, s] = SKIN[l.skin ?? 0], [T, t] = l.top ?? [P.M1, P.M0], [Q, q] = l.legs ?? [P.B2, P.B1], [Hh, Hd] = l.hair ?? [P.E1, P.E0], up = l.pose === "up", blush = [P.E4, P.E3, P.E2][l.skin ?? 0];
  const map: Record<string, Col> = { o: P.K0, H: Hd, j: Hh, S, s, e: P.K0, b: blush, T, t, P: Q, p: q, k: P.K2 };
  const sp = baked(PW, PH, (c) => {
    const r = (x: number, y: number, w: number, h: number, col: Col) => rect(c, ox + x, oy + y, w, h, col);
    if (l.pack) block(c, ox - 2, oy + 14, 6, 9, P.L3, l.pack, P.K1, P.K0);
    BODY.forEach((row, y) => { if (l.pose === "sit" && y > 21) return; [...row].forEach((ch, x) => { const col = map[ch]; if (col) r(x, y, 1, 1, col); }); });
    // Two strides: legs apart, then one passing the other.
    if (l.step !== undefined) {
      c.clearRect(ox, oy + 23, 16, 7); const leg = (x: number, y: number, dx: number, n: number, col: Col) => { for (let i = 0; i < n; i++) { const X = Math.round(x + (dx * i) / n); r(X - 1, y + i, 5, 1, P.K0); } for (let i = 0; i < n - 1; i++) r(Math.round(x + (dx * i) / n), y + i, 3, 1, col); const X = Math.round(x + dx); r(X - 1, y + n - 1, 6, 3, P.K0); r(X, y + n - 1, 4, 2, P.K2); };
      if (l.step) { leg(7, 23, -4, 5, q); leg(6, 23, 4, 5, Q); } else { leg(7, 23, -2, 4, q); leg(6, 23, 0, 5, Q); }
    }
    if (l.style === "long") { r(0, 4, 1, 12, P.K0); r(1, 5, 4, 11, Hd); r(2, 5, 1, 10, Hh); r(1, 16, 4, 1, P.K0); }
    if (l.style === "bun") { r(4, -4, 7, 5, P.K0); r(5, -3, 5, 4, Hd); r(5, -3, 2, 1, Hh); }
    if (l.style === "curly") { for (const [x, y] of [[1, 2], [3, 0], [6, -1], [9, 0], [12, 2], [0, 5], [0, 8]]) { r(x - 1, y - 1, 5, 5, P.K0); } for (const [x, y] of [[1, 2], [3, 0], [6, -1], [9, 0], [12, 2], [0, 5], [0, 8]]) { r(x, y, 3, 3, Hd); r(x, y, 1, 1, Hh); } r(3, 2, 10, 3, Hd); r(2, 5, 3, 3, Hd); }
    if (l.style === "beanie" || l.style === "hood") { const [a, b] = l.hat ?? [P.M2, P.M1]; r(3, 1, 10, 3, a); r(2, 2, 12, 2, a); r(3, 1, 2, 3, b); r(1, 4, 14, 2, b); for (let x = 2; x < 14; x += 2) r(x, 4, 1, 2, a); r(4, 0, 8, 1, P.K0); if (l.style === "beanie") { r(6, -4, 4, 1, P.K0); r(5, -3, 6, 3, P.K0); r(7, -3, 2, 1, P.L4); r(6, -2, 4, 2, P.L4); r(8, -1, 2, 1, P.L2); } else { r(1, 6, 4, 6, a); r(1, 6, 1, 6, b); r(4, 11, 7, 2, a); } }
    if (l.style === "fedora") { r(3, -3, 10, 7, P.K0); r(4, -2, 8, 4, P.L0); r(4, -2, 4, 1, P.L1); r(4, 2, 8, 2, P.M0); r(0, 4, 16, 2, P.K0); r(1, 4, 14, 1, P.L0); }
    if (l.style === "bald") { r(3, 1, 10, 4, S); r(2, 3, 12, 3, S); r(3, 2, 2, 3, s); r(1, 5, 3, 4, Hd); }
    if (l.glasses) { r(6, 6, 8, 1, P.K1); r(7, 7, 1, 2, P.S3); r(9, 7, 1, 2, P.K1); r(11, 7, 1, 2, P.S3); r(6, 9, 4, 1, P.K1); r(11, 9, 3, 1, P.K1); }
    if (l.coat) { r(3, 21, 10, 5, T); r(11, 21, 2, 5, t); r(2, 21, 1, 5, P.K0); r(13, 21, 1, 5, P.K0); r(3, 26, 10, 1, P.K0); r(9, 13, 1, 13, t); r(8, 13, 2, 3, P.M1); r(4, 22, 3, 1, t); r(10, 18, 2, 1, P.B2); }
    if (l.scarf) { r(3, 12, 10, 2, l.scarf); r(4, 14, 3, 5, l.scarf); }
    if (up) for (const x of [0, 14]) { r(x - 1, 2, 4, 14, P.K0); r(x, 6, 2, 9, T); r(x, 3, 2, 3, S); }
    if (l.pose === "hold") { r(9, 15, 9, 5, P.K0); r(9, 16, 6, 3, T); r(9, 18, 6, 1, t); r(15, 16, 2, 2, S); }
  });
  if (l.dark) relight(sp, () => l.dark!);
  return sp;
}

/** Bare winter tree with snow lying on the upper side of its branches. */
export function tree(h: number, seed: number, near = true): Sprite {
  const W = Math.round(h * 1.1), a = near ? P.E0 : P.L0, b = near ? P.E1 : P.L1;
  return baked(W, h, (c) => {
    // Breadth first, so the whole crown fills in evenly.
    const t0 = Math.max(2, Math.round(h / 24)), q: [number, number, number, number, number, number][] = [[W / 2, h - 1, -Math.PI / 2 + (hash(seed) - 0.5) * 0.12, h * 0.27, t0, 0]], twigs: number[][] = [];
    for (let n = 0; n < q.length && n < 420; n++) {
      const [x, y, ang, len, t, d] = q[n], x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len, r = hash(seed, n);
      for (let i = 0; i < t; i++) line(c, x + i, y, x1 + Math.min(i, Math.max(0, t - 2)), y1, i === 0 && t > 1 ? b : a);
      if (d > 0 && t <= 2 && r > 0.2) twigs.push([x + (x1 - x) * 0.15, y - 1 + (y1 - y) * 0.15, x1, y1 - 1]);
      if (len < 3.2) continue;
      const k = d === 0 ? 3 : r > 0.75 && d < 4 ? 3 : 2;
      for (let i = 0; i < k; i++) { const na = ang + (i - (k - 1) / 2) * (0.5 + hash(seed + 1, n) * 0.3) + (hash(seed + 2, n * 3 + i) - 0.5) * 0.45; q.push([x1, y1, na * 0.93 - Math.PI / 2 * 0.07, len * (0.68 + hash(seed + 3, n * 3 + i) * 0.16), Math.max(1, t - 1), d + 1]); }
    }
    for (const [x, y, x1, y1] of twigs) if (Math.abs(x1 - x) >= Math.abs(y1 - y) * 0.7) line(c, x, y, x1, y1, P.S4);
    rect(c, W / 2 - 2, h - 2, t0 + 4, 2, a); rect(c, W / 2 - 4, h - 1, t0 + 8, 1, near ? P.S4 : P.S3);
  });
}
