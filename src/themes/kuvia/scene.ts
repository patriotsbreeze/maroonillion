import { ash, type AshMood } from "@/pixel/ash";
import { baked, blit, clamp, dither, ease, hash, lerp, mix, px, rect, type Ctx, type Sprite } from "@/pixel/kit";
import type { Baking, Frame } from "../types";
import { Art, type Ink } from "./art";
import { cast, Tint } from "./cast";
import { city, downtown, LAKE, roofs } from "./far";
import { named, SKY } from "./palette";
import { build, DOWN, GAP, reach } from "./places";
import { spruce } from "./stone";

const STEP = GAP / 100;

/** A picture made pixel by pixel. Writing the pixels directly is many times faster than one fillRect each. */
const plot = (w: number, h: number, at: (dot: (x: number, y: number, color: string) => void) => void): Sprite => baked(w, h, (c) => {
  const im = c.createImageData(w, h), out = new Uint32Array(im.data.buffer), seen = new Map<string, number>();
  at((x, y, color) => { let v = seen.get(color); if (v === undefined) { const n = parseInt(color.slice(1), 16); v = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; seen.set(color, v); } out[y * w + x] = v; });
  c.putImageData(im, 0, 0);
});
const lazy = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
/** The same for work with pauses in it: step() does one part and says if there is more, get() does all that is left. */
const parts = <T,>(work: Generator<void, T>) => {
  let v: T | undefined; const step = () => { if (v === undefined) { const r = work.next(); if (r.done) v = r.value; } return v === undefined; };
  return { step, get: () => { while (step()); return v!; } };
};

/** One hour's sky, 64 wide so it tiles with the dither pattern. */
const skyStrip = (k: number, SKY_H: number): Sprite => plot(64, SKY_H, (dot) => {
  for (let y = 0; y < SKY_H; y++) {
    const v = (y / SKY_H) * 8 - 0.5, i = clamp(Math.floor(v), 0, 6), f = clamp((v - i - 0.5) * 1.9 + 0.5);
    for (let x = 0; x < 64; x++) dot(x, y, SKY[k][f > 0 && dither(x, y, f) ? i + 1 : i]);
  }
});
/** Stepped, dithered pool of light. Drawn with "lighter". */
const pool = (r: number, squash: number, tones: string[]) => plot(r * 2 + 1, Math.round(r * 2 * squash) + 1, (dot) => {
  const h = Math.round(r * squash);
  for (let y = -h; y <= h; y++) for (let x = -r; x <= r; x++) {
    const v = (1 - Math.hypot(x / r, y / (h + 0.01))) * tones.length; if (v <= 0) continue;
    const i = Math.floor(v), on = dither(x + r, y + h, v - i) ? i : i - 1; if (on >= 0) dot(x + r, y + h, tones[Math.min(on, tones.length - 1)]);
  }
});
const SUN_R = 28;
const makeSun = () => plot(SUN_R * 2 + 1, SUN_R * 2 + 1, (dot) => {
  for (let y = -SUN_R; y <= SUN_R; y++) for (let x = -SUN_R; x <= SUN_R; x++) if (x * x + y * y <= SUN_R * SUN_R + 8) {
    const v = (y + SUN_R) / (SUN_R * 2) * 3, i = Math.min(3, Math.floor(v) + (dither(x + 40, y + 40, v % 1) ? 1 : 0));
    dot(x + SUN_R, y + SUN_R, ["#fffdee", "#fff6c4", "#ffe98f", "#ffd45e"][i]);
  }
});

/** What Ash grows into for a 100: a long-tailed bird in full flight, seen from the side. Four beats of the wing. */
function firebird(): Sprite[] {
  const heat = ["#fff8d0", "#ffe27a", "#ffb52e", "#f77f24", "#d8432a", "#8f1d35"] as const, D = Math.PI / 180;
  return [0, 1, 2, 3].map((beat) => {
    const a = new Art(150, 120, 92, 66), pose = [0, 1, 2, 1][beat];
    // Five ribbons of tail, streaming back and curling at the ends, each with an eye.
    for (const [i, len] of [[0, 46], [4, 44], [1, 58], [3, 56], [2, 68]] as const) {
      let x = -6, y = 4, g = 180 - (i - 2) * 13; const eye: number[] = [];
      for (let n = 0; n < len; n++) { const u = n / len; g += (i - 2) * 0.34 + Math.sin(n / 9 + beat * 1.57 + i) * 1.5; x += Math.cos(g * D); y += Math.sin(g * D); const th = u < 0.3 ? 4 : u < 0.75 ? 3 : 2; a.r(x, y - th / 2 + 1, 2, th, heat[Math.min(5, 1 + Math.floor(u * 4.4))]); a.r(x, y - th / 2 + 1, 2, 1, heat[Math.min(4, Math.floor(u * 4.4))]); eye.splice(0, 2, x, y); }
      const [ex, ey] = eye.map(Math.round); a.oval(ex, ey, 5, 3, heat[5]); a.oval(ex, ey, 4, 2, heat[3]); a.oval(ex + 1, ey, 2, 1, heat[1]); a.p(ex + 1, ey, heat[5]);
    }
    const wing = (sx: number, sy: number, size: number, dim: number) => {
      // Up: a tall fan. Level: foreshortened, swept back. Down: a narrower fan under the body.
      const [lead, trail, k0] = [[-64, -158, 1], [-150, -200, 0.86], [82, 138, 0.84]][pose], N = pose === 1 ? 8 : 11, S = size * k0;
      for (let i = N; i >= 0; i--) {
        const u = i / N, base = lead + (trail - lead) * u, len = S * (1 - 0.5 * u * u) * (i === 0 ? 0.92 : 1), bend = pose === 2 ? 26 : -22;
        let x = sx - u * 11, y = sy + (pose === 2 ? 2 * u : -Math.sin(u * 3) * 2);
        for (let q = 0; q < len; q++) { const v = q / len, A = (base + bend * v * v) * D, th = v < 0.15 ? 3 : v < 0.78 ? 5 : v < 0.93 ? 3 : 1; x += Math.cos(A); y += Math.sin(A); const k = Math.min(5, Math.floor(v * 4.6) + dim); a.r(x - th / 2, y - th / 2, th, th, heat[Math.min(5, k + 1)]); a.r(x - th / 2 + 1, y - th / 2, Math.max(1, th - 2), Math.max(1, th - 2), heat[k]); }
      }
      for (let i = 0; i <= 6; i++) { const A = (lead + (trail - lead) * (i / 6)) * D; a.oval(Math.round(sx - i * 1.4 + Math.cos(A) * S * 0.18), Math.round(sy + Math.sin(A) * S * 0.18), 3, 2, heat[Math.min(5, (i & 1) + dim)]); }
    };
    wing(8, -5, 40, 2);
    // Body, neck and head along one curve, three coats of paint.
    const spine = [[-13, 4, 2], [-9, 4, 3], [-4, 3, 4], [1, 2, 5], [6, 0, 5], [10, -3, 5], [14, -6, 4], [17, -9, 3], [20, -12, 4], [21, -13, 4]] as const;
    for (const [dx, dy, less, c] of [[0, 0, 0, heat[4]], [0, -1, 1, heat[3]], [1, -1, 2, heat[2]], [2, -1, 4, heat[1]]] as const) for (const [x, y, r] of spine) if (r - less > 0) a.oval(x + dx, y + dy, r - less, r - less, c);
    a.r(25, -14, 4, 3, "#8f1d35"); a.r(25, -14, 5, 1, heat[3]); a.r(28, -13, 2, 2, "#8f1d35"); a.r(22, -15, 2, 2, "#2b0a12"); a.p(23, -15, "#ffffff");
    for (const [x, y, L, t] of [[17, -16, 11, 182], [18, -17, 14, 200], [20, -18, 11, 222]] as const) { let X: number = x, Y: number = y, g: number = t; for (let q = 0; q < L; q++) { g += 4; X += Math.cos(g * D); Y += Math.sin(g * D); a.r(X, Y, 2, 1, q > L - 4 ? heat[0] : heat[2]); } a.oval(Math.round(X), Math.round(Y), 1, 1, heat[4]); a.p(X, Y, heat[0]); }
    wing(3, -2, 50, 0);
    return a.at(7);
  });
}

function train(): Tint {
  // Bilevel Metra Electric cars: steel, a blue band, a thin red line, stripes on the nose.
  const L = 66, n = 4, a = new Art(L * n + 6, 36, 0, 35);
  for (let i = 0; i < n; i++) {
    const x = i * L;
    a.r(x, -21, L - 2, 18, "st3"); a.r(x + 1, -22, L - 4, 1, "sn2"); a.r(x, -21, L - 2, 1, "st2"); a.r(x, -14, L - 2, 6, "#2f5fae"); a.r(x, -5, L - 2, 1, "#c9352f"); a.r(x, -4, L - 2, 1, "st2"); a.r(x + 3, -3, L - 8, 3, "ink");
    for (let k = 4; k < L - 7; k += 7) if (k < 25 || k > 33) { a.r(x + k, -19, 5, 4, hash(i, k) > 0.25 ? "lit1" : "gl0"); a.r(x + k, -12, 5, 4, "lit1"); if (hash(i, k + 1) > 0.5) a.r(x + k + 1, -11, 3, 3, "bk0"); }
    a.r(x + 26, -16, 8, 13, "st1"); a.r(x + 30, -16, 1, 13, "st0"); a.r(x + 27, -14, 2, 4, "lit1"); a.r(x + 32, -14, 1, 4, "lit1"); a.r(x + L - 2, -15, 2, 10, "ink"); for (const w of [7, 14, 46, 53]) a.r(x + w, -3, 5, 3, "ir1");
    if (i & 1) { a.line(x + 40, -23, x + 44, -25, "ir0"); a.line(x + 44, -25, x + 41, -27, "ir0"); a.r(x + 37, -28, 9, 1, "ir0"); a.r(x + 38, -23, 8, 1, "ir1"); }
  }
  const e = L * n - 9; for (let y = -13; y < -4; y++) for (let k = 0; k < 7; k++) a.p(e + k, y, ((k + y + 40) >> 1) % 3 ? "#c9352f" : "#f1e2c6"); a.r(e, -20, 7, 6, "gl0"); a.r(e + 5, -20, 2, 2, "lit2"); a.r(e + 5, -4, 2, 2, "lit2");
  return new Tint(a);
}
function water(): Tint {
  const a = new Art(320, 80, 0, 0);
  a.r(0, 0, 320, 80, "wa1"); a.r(0, 0, 320, 2, "wa2"); a.r(0, 34, 320, 46, "wa0");
  for (let y = 2; y < 80; y++) for (let x = 0; x < 320; x++) { const s = 6 + (y >> 1), n = hash((x / s) | 0, y); if (y < 12 ? n > 0.8 : n > 0.94) a.p(x, y, y < 34 ? "wa2" : "wa1"); else if (y < 34 && n < 0.18) a.p(x, y, "wa0"); }
  for (let i = 0; i < 34; i++) { const y = 5 + ((hash(i, 1) ** 1.3 * 40) | 0), w = 3 + ((y / 4) * (0.5 + hash(i, 2))) | 0, x = 12 + hash(i, 3) * 296, h = y > 16 ? 2 : 1; a.oval(Math.round(x), y + 1, w, h, "wa0"); a.oval(Math.round(x), y, w, h - 1 || 0, "ic1"); a.r(x - w * 0.7, y - (h > 1 ? 1 : 0), w * 1.5, 1, "ic2"); }
  return new Tint(a);
}
function clouds(): Tint {
  const a = new Art(620, 90);
  for (let i = 0; i < 17; i++) {
    const x = hash(i, 1) * 540, y = 6 + hash(i, 2) * 78, w = 34 + hash(i, 3) * 70;
    for (let j = 0; j < 3 + (hash(i, 4) > 0.5 ? 1 : 0); j++) { const s = hash(i, j + 5) * 16; a.r(x + s, y + j, w - s * 1.7, 1, j < 2 ? "cl0" : "cl1"); a.r(x + s + w * 0.75, y + j + 1, w * 0.25, 1, j < 1 ? "cl0" : "cl1"); }
  }
  return new Tint(a);
}
/** Close to the eye: drift tops with an iron fence, spruces and coneflowers, for the bottom corners. */
function front(): Tint {
  const a = new Art(900, 130, 0, 118), H = (x: number) => 14 + Math.round(Math.sin((x / 900) * Math.PI * 6) * 6 + Math.sin((x / 900) * Math.PI * 14 + 1) * 4);
  const fence = (x0: number, x1: number) => {
    for (let x = x0; x < x1; x += 5) { a.r(x, -39, 1, 40, "ir0"); a.r(x - 1, -38, 3, 1, "ir0"); a.p(x, -40, "ir1"); a.p(x, -41, "sn3"); }
    for (const y of [-34, -16]) { a.r(x0, y, x1 - x0, 2, "ir0"); for (let x = x0; x < x1; x++) { a.p(x, y - 1, "sn2"); if (hash(x >> 2, y) > 0.4) a.p(x, y - 2, "sn3"); } }
    for (const x of [x0 - 10, x1]) { a.r(x, -44, 13, 50, "st1"); a.r(x, -44, 2, 50, "st0"); a.r(x + 12, -44, 1, 50, "st2"); for (let y = -40; y < 0; y += 7) a.r(x, y, 13, 1, "st0"); a.r(x - 1, -46, 15, 3, "st2"); a.r(x, -50, 13, 4, "sn2"); a.r(x + 2, -52, 9, 2, "sn3"); a.r(x, -50, 13, 1, "sn3"); }
  };
  fence(50, 190); fence(640, 760);
  spruce(a, 470, 0, 66, 19, 4); spruce(a, 504, 4, 48, 15, 6);
  // Coneflowers left standing for the birds.
  for (const [i, x] of [250, 276, 338, 366, 560, 588, 820, 850].entries()) {
    const n = 3 + ((hash(i, 5) * 4) | 0);
    for (let k = 0; k < n; k++) { let X = x + k * 4 + hash(k, i) * 3, Y = -10; const q1 = 14 + hash(k, i + 1) * 20, lean = (hash(i, k + 2) - 0.45) * 0.5; for (let q = 0; q < q1; q++) { X += lean * (q / q1); Y--; a.p(X, Y, "bk0"); if (q === ((q1 * 0.45) | 0)) a.line(X, Y, X + (k & 1 ? 4 : -4), Y - 3, "bk0"); } a.oval(Math.round(X), Math.round(Y), 2, 1, "bk0"); a.r(X - 1, Y - 2, 3, 1, "bk1"); a.r(X - 1, Y - 3, 3, 1, "sn2"); }
  }
  for (let x = 0; x < 900; x++) { a.r(x, -H(x), 1, H(x) + 12, "wa0"); a.p(x, -H(x), "sn1"); a.p(x, -H(x) + 1, "sn0"); }
  return new Tint(a);
}
/** An elm close to the eye, for tall screens with a lot of sky. The trunk stays just out of view at every stop and goes by on the walk. x = 0 is the trunk. */
function elmTree(): Tint {
  const a = new Art(560, 580, 280, 60);
  const limb = (x: number, y: number, ang: number, len: number, th: number, d: number, s: number, side: number) => {
    for (let i = 0; i < len; i++) { ang += (hash(s * 13 + i, d) - 0.5) * 0.22; x += Math.cos(ang) * side; y += Math.sin(ang) * 0.8; const t = Math.max(1, Math.round(th * (1 - (i / len) * 0.5))); a.r(x, y - t / 2, 1, t, t > 2 ? "bk1" : "bk0"); if (t > 2) a.p(x, y + t / 2 - 1, "bk0"); if (Math.abs(Math.cos(ang)) > 0.45 && hash(Math.abs(x) >> 1, s) > 0.22) { a.p(x, y - t / 2 - 1, "sn3"); if (t > 1) a.p(x, y - t / 2, "sn2"); }
      if (d < 4 && i > 5 && hash(s + i, d + 7) > (d ? 0.87 : 0.9)) limb(x, y, ang + (hash(i, s) > 0.42 ? 0.65 : -0.6), len * (0.34 + hash(i, s + 1) * 0.24), Math.max(1, t * 0.6), d + 1, s * 3 + i, side); }
  };
  for (const [side, s] of [[1, 5], [-1, 6]] as const) { limb(side * 8, -2, 0.16, 124, 7, 0, s, side); limb(side * 8, 28, -0.05, 66, 4, 1, s + 4, side); }
  for (let y = -60; y < 520; y++) { const w = 12 + Math.max(0, (y - 120) / 26) + Math.sin(y / 17); a.r(-w, y, w * 2, 1, "bk1"); a.r(-w, y, 4, 1, "bk0"); a.r(w - 5, y, 3, 1, "bk2"); for (let i = 0; i < 5; i++) { const X = -w + 4 + i * 4.6 + Math.sin(y / 9 + i * 2) * 1.5; if (hash(i, y >> 3) > 0.35) a.p(X, y, "bk0"); } a.r(w - 2 - (hash(y >> 2, 3) * 3), y, 3, 1, "sn2"); a.p(w, y, "sn3"); }
  return new Tint(a);
}
/** One red bird in the elm, the only thing awake. */
const cardinal = () => { const a = new Art(14, 12, 6, 11); a.rows(-6, -10, ["......r.....", ".....rr.....", "....rrRr....", "....rkkRoo..", "...rrkkRo...", "..rrrrRR....", ".rdrrRRR....", "rrddrRR.....", "rr.dd.......", "r..b.b......"], { r: "#a01c2f", R: "#d84a50", d: "#7a0f22", k: "#1c1224", o: "#f0a03a", b: "#4b3226" }); return new Tint(a); };

export function* kuviaScene(): Baking {
  // Everything is drawn the first time it is needed. What comes later in the walk is made ahead of time, below.
  const strips = new Map<number, Sprite[]>(), town = lazy(() => new Tint(city())), lake = lazy(water), cloud = lazy(clouds), near = lazy(front), metra = lazy(train), birds = lazy(firebird), loop = lazy(() => new Tint(downtown())), elm = lazy(elmTree), red = lazy(cardinal);
  const places = Array.from({ length: 8 }, (_, i) => ({ reach: reach(i), ...parts((function* () { const p = yield* build(i); return { lamps: p.lamps, naps: p.naps, art: new Tint(p.art), back: p.back && new Tint(p.back) }; })()) }));
  const who = cast();
  const sunDisc = lazy(makeSun), glow = pool(30, 1, ["#170d06", "#2a1809", "#4a2c0e"]), ground = pool(40, 0.36, ["#1f1206", "#3a220a", "#5e3a10"]), halo = lazy(() => pool(96, 1, ["#140a06", "#1e100a", "#2c190c", "#3d2410"])), blaze = lazy(() => pool(72, 1, ["#120d04", "#241a08", "#3c2c10", "#5a4418"]));
  let ahead: (number | (() => unknown))[] | undefined; // numbers are places
  let G = 0, fx = 0, seen = -1, bump = -1;
  const joined = who.parade.map(() => -1);
  const queue: (() => boolean | void)[] = [];
  /** Lines up a drawing to be recoloured for hour q. Answers true if there was nothing to do. */
  const later = (get: () => Tint | undefined, q: number) => queue.push(() => { const l = get(); if (!l || l.has(q)) return true; l.key(q); });
  // The home screen first.
  yield; const mid = new Tint(yield* roofs());
  while (places[0].step()) yield;
  for (const get of [town, () => mid, cloud, near, () => places[0].get().art]) { yield; get(); yield; get().key(0); }

  return (c: Ctx, f: Frame) => {
    const { w, h, pos, calm } = f, t = Math.max(0, f.t), d = clamp(pos / 100, 0, 7), P = pos * STEP, p = f.panel;
    // Where the scene can be seen: above the card, or beside it when the card stands at one side.
    let gx = w / 2, gy = h * (f.phase === "home" ? 0.79 : 0.76);
    if (p) {
      const mid0 = p.x + p.w / 2, side = w > h && Math.abs(mid0 - w / 2) > w * 0.12;
      if (side) gx = mid0 < w / 2 ? (p.x + p.w + w) / 2 : p.x / 2; else gy = clamp(p.y - (w < h ? 9 : 10), 84, h * 0.8);
      if (!side && w < h) gx = w / 2 + 6;
    }
    if (!G || calm) { G = gy; fx = gx; } else { G = lerp(G, gy, Math.min(1, f.dt * 5)); fx = lerp(fx, gx, Math.min(1, f.dt * 5)); if (Math.abs(G - gy) < 0.6) G = gy; if (Math.abs(fx - gx) < 0.6) fx = gx; }
    const g = Math.round(G), cx = Math.round(fx - P), ax = Math.round(fx) - 25, hz = g + LAKE, SKY_H = w < h ? 232 : 150, night = clamp(1 - d / 5.2), moving = pos !== f.target;

    // 1. Sky, stars, moon, sun, clouds.
    const k = Math.min(6, Math.floor(d)), fr = d - k, sy = hz + 1 - SKY_H;
    let skies = strips.get(SKY_H); if (!skies) strips.set(SKY_H, (skies = []));
    const sky = (q: number) => (skies[q] ??= skyStrip(q, SKY_H));
    if (sy > 0) rect(c, 0, 0, w, sy, mix(SKY[k][0], SKY[k + 1][0], fr));
    for (const [q, al] of [[k, 1], [k + 1, fr]] as const) if (al > 0.004) { c.globalAlpha = al; for (let x = 0; x < w; x += 64) blit(c, sky(q), x, sy); }
    c.globalAlpha = 1;
    const starry = clamp(1 - (d - 1.5) / 3.6);
    if (starry > 0) for (let i = 0; i < (w * hz) / 420; i++) {
      const y = hash(i, 12) ** 1.35 * (hz - 8), x = Math.floor((hash(i, 11) * (w + 40) - P * 0.012 + w + 40) % (w + 40)), b = hash(i, 13);
      if (b > starry * 1.05) continue;
      const tw = !calm && Math.sin(t * (0.6 + b) + i) > 0.86;
      c.fillStyle = b > 0.7 ? "#7f92c8" : b > 0.25 ? "#aebde6" : "#f4edd2"; c.fillRect(x, Math.floor(y), 1, 1);
      if (b < 0.045 || (tw && b < 0.2)) { c.fillStyle = "#8f9fd4"; c.fillRect(x - 1, Math.floor(y), 3, 1); c.fillRect(x, Math.floor(y) - 1, 1, 3); c.fillStyle = "#fffbe8"; c.fillRect(x, Math.floor(y), 1, 1); }
    }
    const up = ease((d - 6.15) / 0.85), risen = up * 40 + (f.phase === "done" && !calm ? Math.min(6, f.since * 0.5) : 0), sx = Math.round(fx + clamp(w * 0.27, 62, 96)), sunY = Math.round(hz + 30 - risen);
    if (d > 3.6 && up < 1) { c.globalCompositeOperation = "lighter"; c.globalAlpha = clamp((d - 3.6) / 2.6) * (1 - up); blit(c, halo(), sx - 96, sunY - 96); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    cloud().draw(c, -((P * 0.06 + (calm ? 0 : t * 0.7)) % 620), hz - 112, d); cloud().draw(c, 620 - ((P * 0.06 + (calm ? 0 : t * 0.7)) % 620), hz - 112, d);
    if (d < 5) moon(c, Math.round(fx + (w > h ? 92 : 74) - d * 24), Math.round((w > h ? Math.max(34, hz - 88) : Math.max(f.phase === "home" ? 100 : 66, hz - 116)) + d * 13), clamp(((w > h ? 3 : 5) - d) / (w > h ? 0.7 : 1.2)));
    if (up > 0) { c.globalCompositeOperation = "lighter"; c.globalAlpha = up; blit(c, blaze(), sx - 72, sunY - 72); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; blit(c, sunDisc(), sx - SUN_R, sunY - SUN_R); }
    if (d < 4 && !calm) plane(c, t, w, hz);

    // 2 and 3. Horizon city, the lake, then the rest of campus.
    town().draw(c, -P * 0.18 - 160 * clamp(d - 5.6) , hz, d);
    if (d > 5) loop().draw(c, fx - 66 + (7 * GAP - P) * 0.18, hz, d);
    rect(c, 0, hz, w, g - hz, mix(mix(named("fa0", k), named("fa0", k + 1), fr), "#101030", 0.12));
    // The lake starts where the tracks end.
    const coast = Math.round(cx + 6.5 * GAP);
    if (coast < w) {
      c.save(); c.beginPath(); c.rect(coast, 0, w - coast, h); c.clip();
      for (let x = -((P * 0.3) % 320); x < w; x += 320) lake().draw(c, x, hz, d);
      if (up > 0.05) glitter(c, t, sx, hz, g - hz, up, calm);
      c.restore();
    }
    if (coast > 0) { c.save(); c.beginPath(); c.rect(0, 0, coast, h); c.clip(); mid.draw(c, -P * 0.45, g - 12, d); c.restore(); }

    // 4. The walk itself.
    const inView = places.map((q, i) => ({ q, x: cx + i * GAP, i })).filter(({ q, x }) => x + q.reach[1] > 0 && x + q.reach[0] < w).map((v) => ({ ...v, q: v.q.get() }));
    // A very wide window sees past the west end of campus. The ground goes on there as its own mirror image.
    const west = cx + places[0].reach[0];
    if (west > 0) { c.save(); c.beginPath(); c.rect(0, g - 9, west, h); c.clip(); places[0].get().art.draw(c, west + places[0].reach[0], g, d, true); c.restore(); }
    for (const { q, x, i } of inView) {
      if (q.back) q.back.draw(c, x, g, d);
      if (i === 6) { const run = (t * 74) % 1100; c.save(); c.beginPath(); c.rect(x - 196, 0, 385, h); c.clip(); metra().draw(c, x + run - 460, g - 64, d); if (!calm && hash(Math.floor(t * 12), 5) > 0.86 && run < 540) rect(c, x + run - 460 + 107, g - 93, 2, 2, "#d8ecff"); c.restore(); }
      q.art.draw(c, x, g, d);
    }
    if (g + DOWN < h) rect(c, 0, g + DOWN, w, h - g - DOWN, mix(named("wa1", k), named("wa1", k + 1), fr));
    // Things that live there.
    for (const { q, x, i } of inView) {
      if (night > 0.02 || i === 6) {
        c.globalCompositeOperation = "lighter";
        q.lamps.forEach((l, n) => { const fl = i === 1 && n === 0 && !calm && hash(Math.floor(t * 7), 3) > 0.9 ? 0.35 : 1; c.globalAlpha = Math.max(night, 0.08) * fl; const s = l.r * 2 + 1; if (l.r === 30) blit(c, glow, x + l.x - 30, g + l.y - 30); else c.drawImage(glow.img, x + l.x - l.r, g + l.y - l.r, s, s); });
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
      for (const n of q.naps) for (let z = 0; z < 2; z++) { const u = (t * 0.28 + z * 0.5 + n.r * 0.27) % 1; if (u < 0.85) zed(c, x + n.x + 5 + u * 7, g + n.y - 3 - u * 15, u < 0.4 ? 3 : 4, night > 0.3 ? "#dfe8ff" : "#6b5684"); }
      if (i === 5) rink(c, x, g, t, d, calm);
      if (i === 6) smoke(c, x - 112, g - 104, t, d);
      if (i === 7) shore(c, x, g, t, d);
      if (i === 0) squirrel(c, x + 176, g - 58, t, d);
    }

    // Footprints, then the parade, then Ash.
    for (let n = Math.floor((P + ax - fx) / 7), j = 0; j < 26; j++) { const wx = (n - j) * 7, X = Math.round(wx + fx - P); if (wx < -25 || X < 0) break; if (d > 6.95 && f.phase !== "done" && j < 0) continue; rect(c, X, g - 1 + ((n - j) & 1) * 3, 2, 1, mix(mix("#2b3a72", "#574a88", d / 5), "#a48db0", clamp(d - 5) / 2)); }
    const rev = f.phase === "reveal" && f.tier !== null, tier = f.tier ?? 0, s = f.since;
    if (!moving && seen !== f.target) seen = f.target;
    const cheer = (rev && tier >= 60 && s < (tier === 100 ? 6 : 1.8)) || (f.phase === "done" && d > 5.9);
    who.parade.forEach((m, i) => {
      if (pos < m.at) { joined[i] = -1; return; }
      if (joined[i] < 0) joined[i] = moving ? 0 : 1; joined[i] = Math.min(1, joined[i] + f.dt / 1.3);
      const run = 1 - ease(joined[i]), walk = moving || run > 0.02, x = ax - m.back - run * 150; if (x < -24) return;
      const hop = cheer && !calm ? Math.round(Math.abs(Math.sin(s * 5.5 + i * 1.1)) * m.hop) : 0, n = m.frames.length;
      const fm = !walk ? 0 : n === 3 ? [1, 2, 1, 0][Math.floor(t * m.bob + i) & 3] : Math.floor(t * m.bob * 1.2) % n;
      if (m.bob === 0) { rect(c, x + 9, g - 5, 13, 1, "#4b3226"); }
      m.frames[fm].draw(c, x, g + 1 - hop - (walk && m.bob && n === 2 ? Math.floor(t * m.bob) % 2 : 0), d);
      if (n === 3) breath(c, x + 6, g - 15, t + i * 1.3, d);
    });
    if (night > 0.02) { c.globalCompositeOperation = "lighter"; c.globalAlpha = clamp(night * 1.2); blit(c, ground, ax + 12 - 40, g - 15); blit(c, glow, ax + 14 - 30, g - 13 - 30); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    let mood: AshMood = moving ? "walk" : "idle"; const jump = 0;
    if (rev && !moving) { if (tier === 0) mood = s > 0.55 ? "sad" : "idle"; else if (tier === 30) mood = s < 0.66 ? "happy" : "idle"; else if (tier >= 60) mood = s < (tier === 60 ? 1.3 : tier === 85 ? 2.6 : 6) ? "happy" : "idle"; }
    if (rev && moving && tier >= 60) mood = "walk";
    if (f.phase === "done") mood = pos >= 500 ? (s % 5 < 1.35 ? "happy" : "idle") : pos < 150 ? "sad" : "idle";
    if (calm && mood === "happy" && s > 0.4) mood = "idle";
    ash(c, ax, g - jump, t, mood);
    lantern(c, ax + 13, g - (mood === "walk" ? Math.floor(t * 8) % 2 : 0), t, night, d);
    if (mood !== "happy") breath(c, ax + 11, g - 13, t, d);

    // 5. What the answer did.
    if (rev) {
      if (tier === 0) plop(c, ax, g, s, calm);
      if (tier === 10 && s > 0.3 && s < 2) { const u = (s - 0.3) / 1.7; for (let i = 0; i < 6; i++) rect(c, ax + 12 + u * 18 + hash(i, 1) * 5, g - 14 - u * 6 + hash(i, 2) * 4, u < 0.5 ? 2 : 1, 1, "#dfe8f3"); }
      if (tier >= 30) kick(c, ax, g, s, tier);
      if (tier === 85) geese(c, w, Math.max(26, g - 128), s, d);
      if (tier === 100) bird(c, ax, g, fx, s, calm);
    }

    // 6. Weather and the nearest drift.
    const wind = clamp(1 - Math.abs(d - 5) / 0.8);
    if (wind > 0 && !calm) for (let i = 0; i < 46 * wind; i++) { const L = 5 + hash(i, 1) * 16, x = w + 30 - ((t * (90 + hash(i, 2) * 90) + hash(i, 3) * 900) % (w + 60)), y = g - 40 + hash(i, 4) * 70 + Math.sin(t * 2 + i) * 2; rect(c, x, y, L, 1, i % 3 ? "#e9b9cf" : "#fbe3dc"); }
    flakes(c, t, w, h, clamp(1 - (d - 3) / 3.4) * 0.5, P, d);
    const nx = -((P * 1.5 + 880) % 900), ny = (f.phase === "home" && w > h ? h - 3 : Math.max(h, g + 112)) + Math.round(clamp(d - 5.6) * 60); if (d < 6.6) { near().draw(c, nx, ny, d); if (nx + 900 < w) near().draw(c, nx + 900, ny, d); }
    if (w < h && f.phase !== "home" && f.phase !== "done" && g > 235) {
      const by = Math.round(Math.max(84, hz - 172)), step = GAP * 1.2;
      for (let i = Math.max(0, Math.floor(d) - 1); i <= Math.min(5, d + 2); i++) { const X = (i & 1 ? w + 15 : -15) + i * step - P * 1.2; if (X > -290 && X < w + 290) { elm().draw(c, X, by, d); if (!(i & 1)) red().draw(c, X + 80, by + 4 + (calm || t % 5 > 0.3 ? 0 : -1), d); } }
    }
    if (d > 6) motes(c, t, w, g, d - 6, calm);

    // Make what comes later in the walk, one part per frame, also on the way: a player can walk off as soon as there is a picture.
    // Then recolour what is needed next, one drawing at a time, while nothing moves.
    const tall = w < h; // only tall screens have room for the elm
    ahead ??= [1, ...(tall ? [elm] : []), 2, loop, ...(tall ? [red] : []), 3, birds, halo, 4, lake, 5, metra, 6, sunDisc, blaze, 7];
    const a = ahead[0];
    if (a !== undefined) { if (typeof a === "number" ? !places[a].step() : (a(), true)) ahead.shift(); }
    else if (!moving && s > 0.4) {
      if (!queue.length && bump !== f.target) {
        bump = f.target; const b = Math.floor(d);
        for (let i = b - 1; i <= b + 3; i++) for (let q = b; q <= Math.min(7, b + 2); q++) {
          const pl = places[i]; if (pl) { later(() => pl.get().art, q); later(() => pl.get().back, q); }
          if (i === b) { queue.push(() => { if (skies[q]) return true; sky(q); }); for (const l of [() => mid, town, cloud, near, lake, ...(tall ? [elm, red] : []), ...(b > 3 ? [loop, metra] : [])]) later(l, q); }
        }
      }
      while (queue.length && queue.shift()!()); // skip what is there already
    }
  };

  function moon(c: Ctx, x: number, y: number, al: number) {
    const R = 9; c.globalAlpha = al; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + 4) { const lit = (i - 5) ** 2 + (j + 3) ** 2 > 74; if (lit) px(c, x + i, y + j, i < -5 ? "#fffbe8" : (i * 7 + j * 3) % 11 === 0 ? "#dfcf9f" : "#f3e6bb"); } c.globalAlpha = 1;
  }
  function plane(c: Ctx, t: number, w: number, hz: number) { const x = w + 60 - ((t * 9) % (w + 260)), y = 34 + ((hz * 0.12) | 0) + x * 0.02; rect(c, x, y, 3, 1, "#aebde6"); if (t % 1.4 < 0.7) px(c, x + 4, y, "#e8635a"); else px(c, x - 1, y, "#f4edd2"); }
  function zed(c: Ctx, x: number, y: number, n: number, col: string) { rect(c, x, y, n, 1, col); rect(c, x, y + n - 1, n, 1, col); for (let i = 1; i < n - 1; i++) px(c, x + n - 1 - i, y + i, col); }
  function breath(c: Ctx, x: number, y: number, t: number, d: number) { const u = (t * 0.45) % 1; if (u > 0.55) return; const q = u / 0.55; c.globalAlpha = 0.85 - q * 0.6; const col = d > 5 ? "#fff6e6" : "#cfdcf4"; rect(c, x + q * 8, y - q * 4, 2 + q * 2, 2, col); if (q > 0.3) rect(c, x + 3 + q * 9, y - 2 - q * 4, 2, 2, col); c.globalAlpha = 1; }
  function lantern(c: Ctx, x: number, y: number, t: number, n: number, d: number) {
    const sw = Math.round(Math.sin(t * 2.2)); rect(c, x - 5, y - 9, 6, 1, "#4b3226"); rect(c, x, y - 8, 1, 2, "#4b3226"); x += sw > 0 ? 1 : 0;
    rect(c, x - 2, y - 6, 5, 1, "#2b1a24"); rect(c, x - 2, y - 5, 5, 4, d > 6.2 ? "#e9d9b0" : "#ffb84e"); rect(c, x, y - 4 - (Math.floor(t * 6) & 1), 1, 3, d > 6.2 ? "#ffc65c" : "#fff6cc"); rect(c, x - 2, y - 1, 5, 1, "#2b1a24"); px(c, x - 2, y - 5, "#2b1a24"); px(c, x + 2, y - 5, "#2b1a24"); void n;
  }
  function squirrel(c: Ctx, x: number, y: number, t: number, d: number) { if (t % 7 < 5.5) who.parade[0].frames[0].draw(c, x, y, d, t % 14 > 7); }
  function smoke(c: Ctx, x: number, y: number, t: number, d: number) { for (let i = 0; i < 6; i++) { const u = (t * 0.13 + i / 6) % 1; c.globalAlpha = 0.55 * (1 - u); const n = 2 + Math.round(u * 5); rect(c, x + u * 26 + Math.sin(t + i) * 1.5, y - u * 26, n, Math.ceil(n * 0.7), d > 5.5 ? "#ffe9d2" : "#8a8fbe"); } c.globalAlpha = 1; }
  function rink(c: Ctx, x: number, g: number, t: number, d: number, calm: boolean) {
    who.skaters.forEach((s, i) => {
      const sp = (calm ? 0.06 : 0.2) * (0.8 + hash(i, 1) * 0.6), a = t * sp + i * 1.7, X = 15 + Math.cos(a) * (76 - i * 8), y = -37 + Math.sin(a) * 4 + (i % 2) * 2, left = Math.sin(a) > 0;
      if (i === 1 && t % 13 < 3) { who.sat.draw(c, x + X, g + y, d, left); return; }
      s[Math.floor(t * 1.6 + i) % 2].draw(c, x + X, g + y, d, left); rect(c, x + X + (left ? 7 : -10), g + y, 4, 1, "#f4e6ea");
    });
  }
  function shore(c: Ctx, x: number, g: number, t: number, d: number) {
    // Fire in the council ring.
    for (let i = 0; i < 9; i++) { const u = (t * 1.1 + hash(i, 1)) % 1, X = x - 28 + (hash(i, 2) - 0.5) * 9 * (1 - u * 0.7); rect(c, X, g - 11 - u * 13, u < 0.5 ? 3 : 1, 2, u < 0.3 ? "#fff0a6" : u < 0.6 ? "#ffb03a" : "#e0562c"); }
    rect(c, x - 34, g - 10, 12, 2, "#4b3226");
    who.watch[0].draw(c, x + 12, g - 7, d);
    const pose = [0, 0, 1, 2, 3, 2, 1, 0]; const spots = [[38, -4], [66, 0], [97, -5], [128, 0]] as const;
    spots.forEach(([X, y], i) => { const late = i === 2 ? 1 : 0, n = pose[(Math.floor(t * 0.55 + [0, 0.12, 0, 0.3][i]) + 8 - late * 2) % 8]; rect(c, x + X - 15, g + y, 32, 2, ["#6b4a86", "#a01c2f", "#3f7d74", "#4a5a86"][i]); who.yoga[i][n].draw(c, x + X, g + y, d); breath(c, x + X + 9, g + y - 20, t + i, d); });
    who.watch[1].draw(c, x + 156, g + 1, d); who.gull.draw(c, x + 190 - ((t * 11) % 420), g - 84 + Math.sin(t) * 4, d); who.gull.draw(c, x + 215 - ((t * 11) % 420), g - 76 + Math.sin(t + 1) * 4, d);
  }
  function glitter(c: Ctx, t: number, sx: number, hz: number, H: number, up: number, calm: boolean) {
    const q = Math.floor(t * (calm ? 1 : 3)); for (let y = 1; y < H; y += 2) for (let i = 0; i < 4; i++) { const s = 6 + y * 0.42, n = hash(i + y * 7, q + i); if (n > up * 0.75) continue; const x = sx + (hash(i, y + q) - 0.5) * 2 * s; rect(c, x, hz + y, 2 + (y >> 3), 1, n < 0.25 ? "#fffbe0" : "#ffe08a"); }
  }
  function plop(c: Ctx, x: number, y: number, s: number, calm: boolean) {
    const fall = calm ? 1 : clamp((s - 0.12) / 0.42);
    if (fall < 1) { const Y = y - 110 + ease(fall * 0.9) * 90; rect(c, x - 6, Y, 13, 5, "#f4f8ff"); rect(c, x - 4, Y - 2, 8, 2, "#ffffff"); rect(c, x - 5, Y + 5, 10, 1, "#a9bbe2"); return; }
    // A roof's worth, sliding down over one eye.
    const rows = ["........aaa.......", ".....aaaaaaaa.....", "...aaaaaaaaaaac...", "..aaaaaaaaaaaacc..", ".aaaaaaaaaaaaaacc.", "aaaaaaaaaaaaaaaccb", "caaacaaaaacaaaaccb", "bcaabcaaac.baaacb.", ".bc..baab...bcab..", "......bb.....bb..."];
    const col: Record<string, string> = { a: "#f6f9ff", c: "#d3def4", b: "#a9bbe2" }, slip = calm ? 0 : Math.round(clamp(s - 1.2) * 2);
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (col[ch]) px(c, x - 11 + i, y - 25 + j + (i > 9 ? slip : 0), col[ch]); }));
    rect(c, x + 1, y - 28, 1, 3, "#ff8a2b"); rect(c, x + 2, y - 27, 1, 2, "#ffd04f");
    rect(c, x - 13, y - 2, 27, 4, "#d3def4"); rect(c, x - 11, y - 4, 10, 2, "#f6f9ff"); rect(c, x - 13, y - 2, 26, 2, "#f6f9ff"); rect(c, x + 5, y - 3, 7, 1, "#f6f9ff"); rect(c, x - 14, y + 1, 30, 1, "#a9bbe2");
    const u = s - 0.54; if (u < 0.9 && !calm) for (let i = 0; i < 12; i++) { const a = hash(i, 1) * Math.PI, v = 16 + hash(i, 2) * 18; rect(c, x + Math.cos(a) * v * u * 1.6, y - 22 - Math.sin(a) * v * u + u * u * 60, 2, 2, "#ffffff"); }
  }
  /** Snow thrown up by the hop. */
  function kick(c: Ctx, x: number, y: number, s: number, tier: number) {
    const n = tier === 30 ? 6 : tier === 60 ? 14 : 26, life = 0.9; if (s > life) return;
    for (let i = 0; i < n; i++) { const a = Math.PI * (0.08 + 0.84 * hash(i, 3)), v = (18 + hash(i, 4) * 22) * (tier >= 85 ? 1.7 : 1), X = x + Math.cos(a) * v * s * 1.5, Y = y - Math.sin(a) * v * s * 1.6 + s * s * 70; if (Y < y + 3) rect(c, X, Y, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 4 ? "#f4f8ff" : "#ffd04f"); }
  }
  function geese(c: Ctx, w: number, y: number, s: number, d: number) {
    const x = -20 + s * 78; for (let i = 0; i < 9; i++) { const k = Math.ceil(i / 2), X = x - k * 11, Y = y + (i % 2 ? -k * 6 : k * 6) * 0.8 + Math.sin(s * 3 + i) * 1.5; if (X > -10 && X < w + 10) who.goose[(Math.floor(s * 5 + i * 0.6)) % 2].draw(c, X, Y, d, false); }
  }
  function bird(c: Ctx, ax: number, g: number, fx: number, s: number, calm: boolean) {
    const u = calm ? 1 : ease(clamp((s - 0.1) / 1.5)), tx = fx + 36, ty = Math.max(80, g - 78), X = lerp(ax, tx, u) - Math.sin(u * Math.PI) * 52 + (calm ? 0 : Math.sin(s * 0.9) * 8 * u), Y = lerp(g - 20, ty, u) + (calm ? 0 : Math.sin(s * 1.8) * 4 * u);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.95 * u; blit(c, halo(), X - 96, Y - 96); c.globalAlpha = u; blit(c, ground, X - 40, g - 13); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // Sparks trail off the tail and go out in the snow.
    for (let i = 0; i < 60; i++) { const b = (hash(i, 1) * 2.4 + s) % 2.4, q = b / 2.4, bx = X - 70 + hash(i, 2) * 84 - q * 14 + Math.sin(b * 3 + i) * 4, by = Y + 6 + hash(i, 4) * 8 + q * q * (g - Y); if (u < 0.5 && i > 20) continue; const z = q < 0.45 && i % 3 === 0 ? 2 : 1; rect(c, bx, by, z, z, q < 0.3 ? "#fff0a6" : q < 0.6 ? "#ffb03a" : "#e0562c"); }
    if (u > 0.1) blit(c, birds()[Math.floor(s * (calm ? 0 : 5)) % 4], X - 92, Y - 66);
  }
  function flakes(c: Ctx, t: number, w: number, h: number, amount: number, P: number, d: number) {
    const n = Math.floor(((w * h) / 700) * amount); const col = d < 3 ? ["#c9d8f4", "#8fa3d2"] : ["#ffe9ec", "#c9a6cc"];
    for (let i = 0; i < n; i++) { const big = i % 4 === 0, z = big ? 1 : 0.45, x = (((hash(i, 2) * w + Math.sin(t * 0.6 + i) * 5 - P * z + t * 4 * z) % w) + w) % w, y = (hash(i, 3) * h + t * (big ? 17 : 9) * (0.7 + hash(i, 1) * 0.6)) % h; c.fillStyle = col[big ? 0 : 1]; const q = i % 12 === 0 ? 2 : 1; c.fillRect(Math.floor(x), Math.floor(y), q, q); }
  }
  /** Gold dust in the air once the light arrives. */
  function motes(c: Ctx, t: number, w: number, g: number, a: number, calm: boolean) { if (calm) return; for (let i = 0; i < 26 * a; i++) { const u = (t * 0.07 + hash(i, 1)) % 1; if (Math.sin(t * 2 + i * 2) > 0.1) px(c, hash(i, 2) * w + Math.sin(t + i) * 6, g - 60 + u * 80, "#fff3b8"); } }
}
