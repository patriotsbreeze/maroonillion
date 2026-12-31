import { dither, hash, type Ctx } from "@/pixel/kit";

/** The whole version draws from this list. Shadows lean plum, light leans cream. */
export const P = {
  ink: "#1d0d1c", plum: "#33162b", wine: "#4e1226", maroon: "#7a1428", red: "#b0283a", rose: "#d9605c",
  wood0: "#3d1d22", wood1: "#5c2f28", wood2: "#7d4630", wood3: "#a0633b", wood4: "#c48a52",
  steel0: "#262a40", steel1: "#414a63", steel2: "#66738a", steel3: "#93a1ae", steel4: "#c1ccce", steel5: "#ebf0e6",
  brass0: "#6b4020", brass1: "#a87028", brass2: "#dba843", brass3: "#f8dc86",
  cream: "#fbf0d2", sand: "#e0c79b", tan: "#b8956f", stone1: "#5b5268", stone2: "#857b86", stone3: "#b3a79f",
  navy: "#18203f", blue1: "#2c4377", blue2: "#4f78ae", blue3: "#8fb8d9", ice: "#d3e7ef", white: "#ffffff",
  green0: "#1c3838", green1: "#3a6950", green2: "#7ea662", orange: "#f08430", yellow: "#ffcf4d",
} as const;

export const r = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
export type Pt = [number, number];
/** Hard-edged polygon fill, one scanline at a time. */
export function poly(c: Ctx, pts: Pt[], col: string) {
  c.fillStyle = col;
  const ys = pts.map((p) => p[1]), top = Math.floor(Math.min(...ys)), bot = Math.ceil(Math.max(...ys));
  for (let y = top; y < bot; y++) {
    const at = y + 0.5, xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if (y0 <= at !== y1 <= at) xs.push(x0 + ((at - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) c.fillRect(a, y, b - a, 1); }
  }
}
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string, thick = 1) {
  c.fillStyle = col; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  for (let e = dx + dy; ;) {
    c.fillRect(x0, y0, thick, thick);
    if (x0 === x1 && y0 === y1) return;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}
export function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string) {
  c.fillStyle = col;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const k = 1 - ((y + 0.5 - cy) / ry) ** 2; if (k <= 0) continue;
    const half = rx * Math.sqrt(k), a = Math.round(cx - half), b = Math.round(cx + half);
    if (b > a) c.fillRect(a, y, b - a, 1);
  }
}
export function ring(c: Ctx, cx: number, cy: number, rad: number, col: string, from = 0, to = Math.PI * 2, thick = 1) {
  c.fillStyle = col; const n = Math.ceil(rad * (to - from) * 1.6);
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; c.fillRect(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), thick, thick); }
}
let pad: HTMLCanvasElement | null = null;
/** Bayer-dithered area. `k` gives coverage 0..1 at each pixel. */
export function dots(c: Ctx, x: number, y: number, w: number, h: number, col: string, k: number | ((x: number, y: number) => number)) {
  // A large area goes through one image: hundreds of single pixels cost far more than one picture.
  if (w * h > 400 && Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(w) && Number.isInteger(h)) {
    pad ??= document.createElement("canvas"); pad.width = w; pad.height = h; const q = pad.getContext("2d")!, d = q.createImageData(w, h), p = new Uint32Array(d.data.buffer), v = 0xff000000 | (parseInt(col.slice(5, 7), 16) << 16) | (parseInt(col.slice(3, 5), 16) << 8) | parseInt(col.slice(1, 3), 16);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (dither(x + i, y + j, typeof k === "number" ? k : k(i, j))) p[j * w + i] = v;
    q.putImageData(d, 0, 0); c.drawImage(pad, x, y); return;
  }
  c.fillStyle = col;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (dither(x + i, y + j, typeof k === "number" ? k : k(i, j))) c.fillRect(x + i, y + j, 1, 1);
}
/** Horizontal wood grain with a few knots. */
export function grain(c: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string, light: string, seed = 1, upright = true) {
  r(c, x, y, w, h, base);
  const L = upright ? h : w, S = upright ? w : h;
  for (let i = 0; i < (S * L) / 90; i++) {
    const s = Math.floor(hash(i, seed) * S), a = Math.floor(hash(i, seed + 1) * L), len = 8 + Math.floor(hash(i, seed + 2) * 26), l = Math.min(len, L - a);
    c.fillStyle = hash(i, seed + 3) < 0.62 ? dark : light;
    if (upright) c.fillRect(x + s, y + a, 1, l); else c.fillRect(x + a, y + s, l, 1);
  }
}

const G: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447", O: "25552",
  P: "65644", R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", X: "55255", Y: "55222", Z: "71247",
  0: "75557", 1: "26227", 2: "61247", 3: "61216", 4: "55711", 5: "74616", 6: "34757", 7: "71222", 8: "75757", 9: "75716",
  ".": "00002", ",": "00024", "!": "22202", "?": "61202", ":": "02020", "-": "00700", "+": "02720", "/": "11244", "'": "22000", "(": "24442", ")": "21112", "=": "07070", "^": "25000", "&": "25367", "%": "51245", "$": "36236",
};
/** Letters that three columns cannot hold. */
const FAT: Record<string, string[]> = { M: ["1...1", "11.11", "1.1.1", "1...1", "1...1"], W: ["1...1", "1...1", "1.1.1", "11.11", "1...1"], N: ["1..1", "11.1", "1.11", "1..1", "1..1"], Q: [".11.", "1..1", "1..1", "1.1.", ".1.1"] };
const step = (ch: string) => (FAT[ch]?.[0].length ?? 3) + 1;
/** Five pixel tall lettering, drawn as pixels. */
export function text(c: Ctx, s: string, x: number, y: number, col: string, big = 1) {
  c.fillStyle = col; x = Math.round(x); y = Math.round(y);
  for (const ch of s.toUpperCase()) {
    const f = FAT[ch], g = G[ch];
    if (f) f.forEach((row, j) => { for (let k = 0; k < row.length; k++) if (row[k] === "1") c.fillRect(x + k * big, y + j * big, big, big); });
    else if (g) for (let j = 0; j < 5; j++) { const b = +g[j]; for (let k = 0; k < 3; k++) if (b & (4 >> k)) c.fillRect(x + k * big, y + j * big, big, big); }
    x += step(ch) * big;
  }
}
export const wide = (s: string, big = 1) => ([...s.toUpperCase()].reduce((n, ch) => n + step(ch), 0) - 1) * big;
export const mid = (c: Ctx, s: string, cx: number, y: number, col: string, big = 1) => text(c, s, Math.round(cx - wide(s, big) / 2), y, col, big);

/** Bakes a figure and gives it a one pixel dark outline. */
export function figure(w: number, h: number, draw: (c: Ctx) => void, line: string | null = P.ink) {
  const img = document.createElement("canvas"); img.width = w; img.height = h;
  const c = img.getContext("2d", { willReadFrequently: true })!; draw(c);
  if (line) {
    const d = c.getImageData(0, 0, w, h).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    c.fillStyle = line;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c.fillRect(x, y, 1, 1);
  }
  return { img, w, h };
}
