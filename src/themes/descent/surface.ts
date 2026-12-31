import { baked, hash, rect, stamp, sprite, dither, type Ctx, type Sprite } from "@/pixel/kit";
import { block, field, line, oval, P, text, tree } from "./art";

/** One block of the building: how many piers wide, how many floors tall. */
type Mass = readonly [piers: number, floors: number];
/** The Reg: ribbed limestone piers with slot windows only in the gaps, and blocks that step down from the tall one. Light from the left. */
export function reg(masses: readonly Mass[], pitch: number, st: number): Sprite & { door: number } {
  const slot = pitch > 17 ? 5 : 4, pw = pitch - slot, top = Math.max(...masses.map((m) => m[1])), W = masses.reduce((q, m) => q + m[0] * pitch, 0) + 8, H = top * st + 10;
  let door = 0;
  const s = baked(W, H, (c) => {
    let x = 2; const at = masses.map(([n, f]) => { const o = { x, n, f, w: n * pitch }; x += n * pitch; return o; });
    // Tall blocks stand at the back, so draw them first.
    for (const m of [...at].sort((p, q) => q.f - p.f)) {
      const y0 = H - Math.round(m.f * st), high = m.f === top;
      rect(c, m.x, y0 + 2, m.w + 2, H - y0, P.K1);
      for (let i = 0; i < m.n; i++) {
        // The gap: a stack of narrow windows with stone sills. The top storey is blank.
        const gx = m.x + i * pitch + pw;
        for (let f = 0; f < m.f; f++) {
          const y = y0 + Math.round((f + 0.45) * st), v = hash(m.x + i * 7, f + 3), h = st - 4;
          rect(c, gx + 1, y, slot - 2, h, v > 0.66 ? P.G1 : P.B0);
          if (v > 0.66) rect(c, gx + 1, y, slot - 2, Math.round(h * 0.4), P.G2); else rect(c, gx + 1, y, 1, Math.round(h * 0.6), P.B2);
          rect(c, gx, y + h, slot, 2, P.L0); rect(c, gx, y + h, slot, 1, hash(i, f + m.x) > 0.6 ? P.S3 : P.L1);
        }
        rect(c, gx, y0 + 1, slot, Math.round(st * 0.42), P.L1); rect(c, gx, y0 + 1, 1, Math.round(st * 0.42), P.L0);
      }
      for (let i = 0; i < m.n; i++) {
        const px0 = m.x + i * pitch, fwd = (i + (high ? 0 : 1)) % 3 !== 1, lift = fwd ? 0 : 2, shift = high && (i === 0 || i === m.n - 1) ? Math.round(st * 0.34) : 0;
        const [hi, mid, lo, sh] = fwd ? [P.L4, P.L3, P.L2, P.L1] : [P.L3, P.L3, P.L2, P.L0];
        // Slabs hang one over the next, each a little wider than the one under it.
        let y = y0 + lift, n = 0;
        while (y < H) {
          const end = Math.min(H, n === 0 ? y0 + Math.round(st * 1.42) + shift : y + st), inset = Math.min(1, n), X = px0 + inset, w = pw - inset, h = end - y;
          rect(c, X, y, w, h, mid);
          for (let k = 2; k < w - 1; k += 2) { const v = hash(px0 + k, n), a = Math.floor(hash(k, px0 + n) * st * 0.3); if (v > 0.12) rect(c, X + k, y + 2 + a, 1, h - 4 - a - Math.floor(v * 3), lo); }
          // Rain has streaked the top of every slab.
          for (let k = 1; k < w - 1; k++) if (hash((px0 + k) >> 1, n + 9) > 0.55) rect(c, X + k, y + 1, 1, 1 + Math.floor(hash(k, n) * st * 0.25), lo);
          rect(c, X, y, 1, h, hi); rect(c, X + 1, y, 1, h - 2, hash(px0, n) > 0.4 ? hi : mid); rect(c, X + w - 1, y, 1, h, sh); rect(c, X + w, y + 1, 1, h, P.K0);
          if (n) { rect(c, X, y, w, 1, P.K2); rect(c, X, y + 1, w, 1, sh); }
          if (end < H) { rect(c, X, end - 1, w, 1, sh); if (hash(px0, n + 2) > 0.62) rect(c, X + 1, end - 1, w - 3, 1, P.S4); }
          y = end; n++;
        }
        const sy = y0 + lift; rect(c, px0 - 1, sy - 2, pw + 1, 3, P.S4); rect(c, px0 + 1, sy - 3, pw - 4, 1, P.S4); rect(c, px0, sy + 1, pw, 1, P.S2);
        for (let k = 0; k < pw; k++) if (hash((px0 + k) >> 1, 5) > 0.6) rect(c, px0 + k, sy + 1, 1, 2, P.S4);
      }
      if (high) {
        // Way in: a dark steel canopy over lit glass, with the piers cut short for it.
        const mid = m.x + Math.round(m.w / 2), dw = Math.round(pitch * 2.7), dh = Math.max(9, Math.round(st * 0.6)), dx = mid - (dw >> 1); door = mid;
        rect(c, dx - 2, H - dh - 3, dw + 4, dh + 3, P.K0); rect(c, dx - 5, H - dh - 4, dw + 10, 3, P.K1); rect(c, dx - 5, H - dh - 4, dw + 10, 1, P.B2); rect(c, dx - 4, H - dh - 5, dw + 8, 1, P.S4);
        for (let q = 0; q < dw; q += 7) { const v = hash(q, 4), w = Math.min(6, dw - q); rect(c, dx + q, H - dh, w, dh, v > 0.5 ? P.G2 : P.G1); rect(c, dx + q, H - dh, w, 2, P.G3); rect(c, dx + q + (w >> 1), H - dh + 3, 1, dh - 3, P.G0); if (v > 0.7) rect(c, dx + q + 1, H - 6, 2, 6, P.E1); }
      }
    }
  });
  return Object.assign(s, { door });
}

/** Yew with snow on every tier, like the row along 57th Street. */
const evergreen = (w: number, h: number, seed: number): Sprite => baked(w + 4, h, (c) => {
  for (let y = 0; y < h - 2; y++) {
    const k = y / (h - 2), r = Math.max(1, Math.round((w / 2) * Math.min(1, Math.sqrt(k) * 0.96 + 0.04) * (0.8 + ((y % 8) / 8) * 0.2))), m = w / 2 + 2;
    rect(c, m - r - 1, y, r * 2 + 2, 1, P.K0); rect(c, m - r, y, r * 2, 1, P.V0); rect(c, m - r, y, Math.round(r * 1.1), 1, P.V1);
    for (let x = -r; x < r; x++) { const v = hash((x + 40) >> 1, (y >> 1) + seed), q = hash((x + 40) >> 2, seed + (y >> 3)); if (x < 0 && v > 0.8) rect(c, m + x, y, 1, 1, P.V2); if (y % 8 < (q > 0.5 ? 3 : 2) && q > (x < 0 ? 0.3 : 0.62)) rect(c, m + x, y, 1, 1, x < r * 0.3 ? P.S4 : P.S2); }
  }
  rect(c, w / 2 - 1, h - 2, 6, 2, P.K0);
});

/** Mansueto: a shallow glass ellipse on a white ring, steel in a diamond grid. */
export function dome(w: number, h: number): Sprite {
  return baked(w, h + 6, (c) => {
    const cx = w / 2, ry = h, rx = w / 2 - 2;
    field(c, 0, 0, w, h, (x, y) => {
      const nx = (x - cx + 0.5) / rx, ny = (h - y) / ry, r = nx * nx + ny * ny; if (r > 1) return "";
      const a = Math.asin(nx / Math.sqrt(1 - ny * ny * 0.999)) / (Math.PI / 2), b = Math.asin(ny) / (Math.PI / 2);
      const u = a * 7, v = b * 4.6, g = (q: number) => { const k = Math.abs(((q % 1) + 1) % 1 - 0.5); return k > 0.5 - 0.075 / Math.max(0.35, 1 - Math.abs(nx) * 0.7); };
      const glow = ny < 0.34 ? 1 : 0, sky = nx < -0.18 + ny * 0.3 && ny > 0.42 && nx > -0.74;
      let col: string = glow ? (dither(x, y, 1.15 - ny * 3) ? P.G2 : P.G1) : sky ? P.S3 : ny > 0.7 ? P.S1 : dither(x, y, (ny - 0.34) * 4) ? P.S0 : P.G0;
      if (g(u + v) || g(u - v)) col = glow ? P.E1 : sky ? P.S1 : P.B1;
      if (r > 0.955) col = nx < 0 ? P.S4 : P.B2;
      return col;
    });
    // Readers inside, very small.
    for (let i = 0; i < 9; i++) { const x = cx - rx * 0.7 + i * rx * 0.17; rect(c, x, h - 5, 2, 2, P.K1); rect(c, x - 1, h - 3, 5, 1, P.K2); rect(c, x + 4, h - 6, 1, 3, P.G3); }
    rect(c, 0, h - 1, w, 1, P.K2); rect(c, 0, h, w, 5, P.L4); rect(c, 0, h, w, 1, P.S4); rect(c, 0, h + 4, w, 2, P.S2);
    for (let i = 0; i < w; i++) if (hash(i >> 3, 6) > 0.5) rect(c, i, h - 1, 1, 1, P.S4);
  });
}

/** Moore's "Nuclear Energy": a polished skull or cloud on top, a rough stump on the left, one pillar, one broad leg, daylight in between. */
const moore = (): Sprite => {
  const s = sprite([
    "........aaaaaaaaa.........", "......aabbbbbbbbbaa.......", ".....abbccccbbbbbbda......", "....abcccwccbbbbbbbda.....", "...abccwwccbbbbbbbbdda....", "...abccwccbbbbbbbbbdda....", "..abbccccbbbbbbbbbbddda...", "..abbcccbbbbbbbbbbbddda...", "..abbbbbbbbbbbbbbbdddda...", "..abbbbbbbbbbbbbbddddda...", "..adbbbbbbbbbbbbdddddea...", "...addbbbbbbbbddddddea....", "...aedddddddddddddddea....",
    "....aeeaaeddddddddeeda....", ".....aa..abddeaaaabdda....", "..aaaaa..abbde...abbda....", ".abcccba.abbde...abbdda...", ".abccbbdaabbde...abbbdda..", ".abbbbbda.abde..abcbbbda..", ".abcbbbda.abde..abbcbbdda.", ".abbbbdda.abde..abbbbbbda.", ".abbcbdda.abde.abcbbbcbda.", ".abbbbdda.abde.abbbcbbbda.", ".abcbbdda.abde.abbbbbbdda.", ".abbbcbda.abde.abcbbcbbda.", ".abbbbbda.abde.abbbbbbbda.", ".abbcbbbaaabddeabbcbbbbdda",
    ".abbbbbbbbbbdddabbbbbcbdda", ".abbbcbbbbbbdddabbbbbbbdda", ".aabbbbddddddea.abbbbbddda", "..aaaaaaaaaaaa...aaaaaaaa.",
  ], { a: P.K0, b: P.E1, c: P.E2, w: P.E4, d: P.K2, e: P.K1 });
  return baked(36, 38, (c) => { oval(c, 18, 33, 17, 3, P.K0); oval(c, 18, 32, 16, 3, P.L1); oval(c, 18, 31, 16, 3, P.L3); oval(c, 16, 31, 12, 2, P.S4); c.drawImage(s.img, 5, 1); rect(c, 14, 0, 7, 2, P.S4); rect(c, 12, 1, 5, 1, P.S4); });
};

const bike = () => sprite([
  "................nnn....", ".....nnnn.......kk.n...", "......nn.........k.....", "......kk........rk.....", ".......rrrrrrrrrr.r....", "..www..r.......rr.www..", ".wnnnwr.r.....r.rwnnnw.", "w.....rw.r...r..w.r...w", "w...kkkkrrkrr...w..k..w", "w.....w...k.....w.....w", ".w...w...kkk.....w...w.", "nnnnnnnn..n...nnnnnnnnn", "nnnnnnnnnnnnnnnnnnnnnnn",
], { n: P.S4, k: P.K1, w: P.L0, r: P.M2 });
const lampPost = () => sprite(["..nnn..", ".kkkkk.", ".kgggk.", ".kgGgk.", ".kgggk.", "..kkk..", ...Array(20).fill("...k..."), "..kkk..", ".nnnnn."], { n: P.S4, k: P.K1, g: P.G2, G: P.G3 });
const tower = (w: number, h: number, kind: number): Sprite => baked(w, h, (c) => {
  // Far gothic: two tones only, so it stays far.
  const a = P.S2, b = P.S1, t = kind === 0 ? 16 : 10;
  rect(c, 3, t, w - 6, h - t, a); rect(c, w - 8, t, 5, h - t, b);
  for (let x = 3; x < w - 3; x += 4) rect(c, x, t - 2, 2, 2, a);
  for (const x of [2, w - 5]) { rect(c, x, t - 7, 3, h, x < 9 ? a : b); rect(c, x + 1, t - 11, 1, 4, a); }
  if (kind === 0) for (let i = 0; i < 15; i++) rect(c, w / 2 - i * 0.24 - 1, i, Math.max(1, i * 0.5), 1, a);
  for (let y = t + 6; y < h - 6; y += 13) for (let x = 7; x < w - 9; x += 6) { rect(c, x, y, 2, 7, b); rect(c, x, y, 1, 1, a); }
});

export type Surface = { back: Sprite; front: Sprite; ground: number };
/** Height of one floor of the Reg. The only thing that the free room above changes. */
export const storey = (tall: boolean, room: number) => (tall ? Math.max(10, Math.min(30, Math.floor(room / 5))) : Math.max(15, Math.min(21, Math.floor(room / 5))));
/** Everything above ground for one window size. y = ground is where Ash stands. room is the height the building may take before it hits the title. */
export function surface(w: number, tall: boolean, shaft: number, room: number): Surface {
  const st = storey(tall, room), ground = Math.max(tall ? 0 : 176, st * 5 + 60), H = ground + 14;
  const D = tall ? dome(150, st > 17 ? 38 : 28) : dome(Math.max(120, Math.min(170, Math.round(w * 0.32))), 38), dx = tall ? Math.round(w * 0.68) : Math.max(334, Math.round(w * 0.985) - D.w);
  const far = baked(w, H, (c) => {
    const y = ground - 27, spots = tall ? [[0.88, 26, 84, 0], [1.02, 30, 60, 1]] : [[0.9, 20, 92, 0], [0.99, 30, 58, 1], [0.77, 24, 62, 1], [0.02, 26, 70, 1]];
    spots.forEach(([k, tw, th, kind]) => { const t = tower(tw, Math.min(th + (tall ? 24 : 0), st * 5), kind); c.drawImage(t.img, Math.round(k * w - tw / 2), y - t.h); });
    for (let x = 0; x < w; x++) { const q = 9 + Math.round(4 * Math.sin(x / 9) + 3 * Math.sin(x / 4 + 1)); rect(c, x, y - q, 1, q + 6, P.S1); if (hash(x >> 1, 8) > 0.6) rect(c, x, y - q, 1, 2, P.S3); }
  });
  const front = baked(w, H, (c) => {
    const base = ground - 24;
    // Snow field, darker where the ground dips.
    rect(c, 0, base - 3, w, H, P.S3);
    field(c, 0, base - 1, w, H - base + 1, (x, j) => { const y = base - 1 + j, q = Math.sin(x / 37 + y * 0.35) + Math.sin(x / 13 - y * 0.5) * 0.4 + (y - base) * 0.07; return q > 0.35 ? P.S4 : q < -0.95 ? P.S2 : ""; });
    const R = tall ? reg([[1, 2.4], [1, 3.4], [w < 220 ? 4 : 5, 5], [2, 3.4], [2, 2.4]], 20, st) : reg([[2, 2.4], [2, 3.4], [5, 5], [2, 3.4], [2, 2.4], [1, 1.6]], 20, st), rx = shaft + (tall ? 48 : 68) - R.door, door = rx + R.door;
    if (!tall) stamp(c, tree(74, 21, false), rx + R.w + 8, base + 1);
    c.drawImage(R.img, rx, base - R.h + 2); c.drawImage(D.img, dx, base - D.h + 6);
    // Wide low steps, shovelled down the middle, and a path to the hole.
    for (let i = 0; i < 5; i++) { const sw = 50 + i * 7, X = door - (sw >> 1); rect(c, X, base + 2 + i * 2, sw, 2, P.L0); rect(c, X, base + 2 + i * 2, sw, 1, P.S4); rect(c, X + 9 + i, base + 2 + i * 2, sw - 18 - i * 2, 1, P.L4); rect(c, X + 9 + i, base + 3 + i * 2, sw - 18 - i * 2, 1, P.L1); }
    for (let i = 0; i < 10; i++) { const k = i / 9, x = door - 20 + (shaft + 54 - door) * k * k * 0.6, pw = 40 + i; rect(c, x, base + 12 + i, pw, 1, hash(i, 2) > 0.5 ? P.L3 : P.L2); for (let q = 0; q < pw; q += 7) if (hash(q, i) > 0.5) rect(c, x + q, base + 12 + i, 4, 1, P.L4); rect(c, x - 2, base + 12 + i, 2, 1, P.S2); }
    // Yews against the stone.
    const yew = (x: number, a: number, b: number, s: number) => { oval(c, x, base + 2, a / 2 + 3, 2, P.S2); stamp(c, evergreen(a, b, s), x, base + 3); };
    if (tall) { const q = st / 30; yew(door + 44, Math.round(20 * q) + 5, Math.round(46 * q) + 6, 3); yew(rx + 14, Math.round(22 * q) + 4, Math.round(54 * q) + 4, 7); }
    else { yew(rx + 14, 20, 40, 7); yew(rx + 38, 17, 30, 2); yew(door + 44, 18, 38, 3); yew(door + 66, 22, 46, 5); yew(rx + R.w - 12, 18, 32, 8); }
    // The name wall. The real one says the whole thing. Nobody else does.
    if (!tall) { const nx = Math.max(2, shaft - 82); block(c, nx, base + 9, 45, 11, P.L4, P.L3, P.L1, P.K0); rect(c, nx, base + 7, 45, 2, P.S4); text(c, nx + 3, base + 12, "REGENSTEIN", P.K2); }
    if (tall) stamp(c, tree(Math.min(130, st * 4), 13), -2, ground - 8); else { stamp(c, tree(118, 5), w + 4, ground - 3); stamp(c, tree(104, 13), -6, ground - 9); }
    const mooreX = tall ? (w < 220 ? w - 26 : w - 66) : dx + 24; oval(c, mooreX, ground - 3, 24, 3, P.S2); stamp(c, moore(), mooreX, ground - 1);
    stamp(c, lampPost(), tall ? w - 40 : dx + 56, ground - 6);
    if (!tall) { const bk = bike(), bx = dx + 66; rect(c, bx, ground - 11, 48, 1, P.B2); for (let i = 0; i < 5; i++) rect(c, bx + i * 12, ground - 11, 1, 9, P.B2); stamp(c, bk, bx + 13, ground - 1); stamp(c, bk, bx + 38, ground); }
    // Snowman, better dressed than most of the quad.
    const mx = tall && w < 220 ? w + 40 : w - 19; oval(c, mx, ground - 7, 9, 7, P.S0); oval(c, mx, ground - 7, 8, 6, P.S4); oval(c, mx + 2, ground - 6, 6, 5, P.S3, 0, 5); oval(c, mx, ground - 18, 7, 6, P.S0); oval(c, mx, ground - 18, 6, 5, P.S4); rect(c, mx - 6, ground - 14, 12, 2, P.M1); rect(c, mx + 3, ground - 13, 3, 6, P.M2); rect(c, mx - 3, ground - 20, 1, 2, P.K0); rect(c, mx + 1, ground - 20, 1, 2, P.K0); rect(c, mx - 5, ground - 18, 4, 1, P.G1); rect(c, mx - 7, ground - 25, 15, 2, P.K0); rect(c, mx - 3, ground - 28, 7, 3, P.K1); rect(c, mx + 6, ground - 24, 1, 4, P.G1); line(c, mx - 9, ground - 9, mx - 15, ground - 15, P.E0); line(c, mx + 9, ground - 9, mx + 14, ground - 13, P.E0);
    // Footprints that go to the hole and do not come back.
    for (let i = 0; i < 7; i++) rect(c, shaft + 62 + i * 8, ground - 2 - (i % 2) * 2, 2, 1, P.S1);
    rect(c, 0, ground, w, H, P.S4); for (let x = 0; x < w; x++) if (hash(x >> 2, 3) > 0.5) rect(c, x, ground + 4, 1, 1, P.S3);
    c.clearRect(0, ground + 6, w, H);
  });
  return { back: far, front, ground };
}

/** Sky for one window size, drawn as flat bands with a few long winter clouds. */
export const SKY = [P.S1, "#83a3c4", P.S2, "#bccfd9", P.S3, P.L4, "#f7d3a4"];
export function clouds(c: Ctx, w: number, y: number, seed: number) {
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.2 + hash(i, seed) * 0.6) * (w / 5), yy = y + hash(i, seed + 1) * 40, l = 34 + hash(i, seed + 2) * 50;
    for (let k = 0; k < 6; k++) { const q = k / 5 - 0.5, r = 2 + Math.round((0.5 - Math.abs(q)) * 7 * (0.6 + hash(k, i) * 0.6)); oval(c, x + q * l, yy, 9, r, P.S3, -r, 0); oval(c, x + q * l - 2, yy - 1, 6, r - 1, P.S4, -r + 1, 0); }
    rect(c, x - l * 0.7, yy + 1, l * 1.35, 1, P.S3); rect(c, x - l * 0.4, yy + 3, l * 0.9, 1, P.S3);
  }
}
