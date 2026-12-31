// Drawing tools for the edit. Coordinates are always those of the 1080p film; K is 2 for the 4K master.
const q = new URLSearchParams(location.search);
export const FMT = q.get("fmt") ?? "wide", CUT = q.get("cut") ?? "day0", K = Number(q.get("k") ?? 1);
export const TALL = FMT === "tall", W = TALL ? Number(q.get("tw") ?? 1080) : 1920, H = TALL ? Number(q.get("th") ?? 1920) : 1080, FPS = 60, PX = 4;
export const canvas = document.querySelector("canvas"); canvas.width = W * K; canvas.height = H * K;
export const g = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
export const C = { night: "#15163a", ink: "#1b1838", paper: "#eee2d6", paper2: "#d2c0c0", dim: "#574a68", yarn: "#7a1a31", yarn2: "#64132a", accent: "#8f1d35", cream: "#fff1dc", snow: "#eef3ff", logo: "#c9384a", logoHi: "#e07a6c", gold: "#ffb52e", t10: "#b9c3dc", t30: "#f0c65a", t60: "#f2953f", t85: "#ea5f4a", t100: "#ffb52e", flake: "#d7c9d8" };
export const reset = () => { g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.textBaseline = "alphabetic"; g.textAlign = "left"; };
export const snap = (v, p = PX) => Math.round(v / p) * p;
export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, out = (t) => 1 - (1 - clamp(t)) ** 3;
export const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

// ---- Captured clips. Each is a folder of PNG frames plus clip.json. ----
const metas = new Map(), pics = new Map();
export const meta = async (name) => { if (!metas.has(name)) metas.set(name, await (await fetch(`/clips/${name}/clip.json`)).json()); return metas.get(name); };
async function pic(name, i) {
  const k = `${name}/${i}`; if (pics.has(k)) return pics.get(k);
  const b = await createImageBitmap(await (await fetch(`/clips/${name}/${String(i).padStart(5, "0")}.png`)).blob());
  pics.set(k, b); if (pics.size > 14) { const [old, bm] = pics.entries().next().value; bm.close(); pics.delete(old); } return b;
}
/** Draws frame i of a clip. crop is in film pixels of the clip (1080p); it is scaled by a whole number to fill `to`. */
export async function clip(name, i, { x = 0, y = 0, zoom = 1, to = [0, 0, W, H] } = {}) {
  const m = await meta(name), b = await pic(name, clamp(Math.round(i), 0, m.frames - 1)), s = b.width / (m.film?.[0] ?? W);
  const [dx, dy, dw, dh] = to; g.drawImage(b, Math.round(x) * s, Math.round(y) * s, (dw / zoom) * s, (dh / zoom) * s, dx, dy, dw, dh);
}

// ---- Type. Jersey 15 has 27 pixels to the em and capitals 15 high, so size it by its own pixel. ----
export const jersey = (px) => `400 ${27 * px}px Jersey`, pixelify = (px, w = 700) => `${w} ${10 * px}px Pixelify`;
export const width = (s, font) => { g.font = font; return g.measureText(s).width; };
export function text(s, x, y, { font = jersey(6), color = C.snow, align = "left", edge = 0, edgeColor = C.night, drop = 0 } = {}) {
  g.font = font; const w = g.measureText(s).width, X = Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x), Y = Math.round(y);
  if (edge) { g.fillStyle = edgeColor; for (let a = -edge; a <= edge; a += edge) for (let b = -edge; b <= edge + drop; b += edge) if (a || b) g.fillText(s, X + a, Y + b); }
  g.fillStyle = color; g.fillText(s, X, Y); return w;
}
/** The game's notched card: the outline is four bars, so the corner pixel stays empty. */
export function card(x, y, w, h, { fill = C.paper, line = C.night, p = 8, band = false, lip = C.paper2 } = {}) {
  rect(x, y - p, w, h + p * 2, line); rect(x - p, y, w + p * 2, h, line); rect(x, y + h + p, w, p, line);
  rect(x, y, w, h, fill); if (lip) rect(x, y + h - p, w, p, lip);
  if (band) knit(x, y, w, band, p);
}
/** Knit band with snowflakes, as on the prompt card. */
export function knit(x, y, w, h, p = 8) {
  rect(x, y, w, h, C.yarn); g.fillStyle = C.yarn2; for (let j = 0; j < h / p; j++) for (let i = (j % 2) ; i < w / p; i += 4) g.fillRect(x + i * p, y + j * p, Math.min(p, w - i * p), p);
  rect(x, y + h, w, p, C.night);
}
// ---- Hard-edged transitions ----
/** Calls draw() only inside tiles that have turned over. t runs 0 to 1. dir is the way the wave travels. */
export async function tiles(t, draw, { size = 60, dir = [1, 0.35], jitter = 0.18 } = {}) {
  if (t <= 0) return; if (t >= 1) return draw();
  g.save(); g.beginPath(); const nx = Math.ceil(W / size), ny = Math.ceil(H / size), L = Math.abs(dir[0]) + Math.abs(dir[1]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = dir[0] < 0 ? 1 - i / nx : i / nx, v = dir[1] < 0 ? 1 - j / ny : j / ny, k = (u * Math.abs(dir[0]) + v * Math.abs(dir[1])) / L; if (k * (1 - jitter) + hash(i, j) * jitter < t) g.rect(i * size, j * size, size, size); }
  g.clip(); await draw(); g.restore();
}
export async function within(x, y, w, h, draw) { g.save(); g.beginPath(); g.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.clip(); await draw(); g.restore(); }
await Promise.all([["Jersey", "jersey15", "400"], ["Pixelify", "pixelify", "400 700"]].map(async ([n, f, weight]) => { const x = new FontFace(n, `url(/edit/fonts/${f}.woff2)`, { weight }); document.fonts.add(await x.load()); }));
