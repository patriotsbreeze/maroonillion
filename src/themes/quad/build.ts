import { hash, type Ctx, type Sprite } from "@/pixel/kit";
import { text } from "./font";
import { baked, D, outline, P, R, RED, SLATE, type Ramp } from "./pal";

/** Limestone: blocks show up in patches, never as an even grid. */
export function stone(c: Ctx, x: number, y: number, w: number, h: number, seed = 0) {
  R(c, x, y, w, h, P.l3);
  for (let j = 0; j < h; j += 4) {
    let i = -((j / 4) % 2) * 4;
    while (i < w) {
      const bw = 6 + Math.floor(hash(i + seed * 91, j) * 5), n = hash((i >> 4) + seed * 7, (j >> 3) + 3), m = hash(i + seed, j + 500);
      const x0 = Math.max(0, i), x1 = Math.min(w, i + bw);
      if (n > 0.52) { R(c, x + x0, y + j + 3, x1 - x0, h - j > 3 ? 1 : 0, P.l2); if (i + bw < w) R(c, x + i + bw - 1, y + j, 1, Math.min(4, h - j), P.l2); }
      if (m > 0.86) R(c, x + x0 + 1, y + j + 1, Math.max(0, x1 - x0 - 3), 1, P.l4);
      i += bw;
    }
  }
  R(c, x, y, 1, h, P.l4); R(c, x + w - 2, y, 2, h, P.l2);
}
export function brick(c: Ctx, x: number, y: number, w: number, h: number, ramp: readonly string[] = [P.r0, P.r1, P.r2, P.r3], seed = 0) {
  R(c, x, y, w, h, ramp[2]);
  for (let j = 0; j < h; j += 3) for (let i = -((j / 3) % 2) * 3; i < w; i += 6) {
    const n = hash((i / 12 | 0) + seed * 7, (j / 9 | 0) + 11), m = hash(i + seed, j + 77);
    if (n > 0.4) { R(c, x + Math.max(0, i), y + j + 2, Math.min(6, w - i, i + 6), 1, ramp[1]); if (i + 5 < w && i + 5 >= 0) R(c, x + i + 5, y + j, 1, 2, ramp[1]); }
    if (m > 0.9 && i >= 0 && i + 5 < w) R(c, x + i, y + j, 5, 2, m > 0.96 ? ramp[3] : ramp[1]);
  }
  R(c, x + w - 2, y, 2, h, ramp[1]);
}
/** One pointed light. */
function lancet(c: Ctx, x: number, y: number, w: number, h: number, lit: boolean) {
  const a = lit ? P.y2 : P.s0, b = lit ? P.y3 : P.s1;
  const tip = w > 4 ? 3 : w > 2 ? 2 : 1;
  for (let j = 0; j < h; j++) { const cut = j < tip ? Math.max(0, Math.ceil(((tip - j) / tip) * (w - 1) / 2)) : 0; R(c, x + cut, y + j, w - cut * 2, 1, a); }
  for (let j = tip; j < h; j++) if ((j + x) % 7 < 3) R(c, x, y + j, Math.max(1, w >> 1), 1, b);
  if (!lit) D(c, x + (w >> 1), y + tip, P.s2);
}
export function win(c: Ctx, x: number, y: number, n: number, lw: number, h: number, lit = false, transom = h > 13) {
  const w = n * (lw + 1) + 1;
  R(c, x, y - 1, w, h + 1, P.l4); R(c, x + w, y, 1, h, P.l2);
  R(c, x, y - 2, w, 1, P.l1); R(c, x - 1, y - 1, 1, 3, P.l1); R(c, x + w, y - 1, 1, 3, P.l1); // hood mould
  for (let i = 0; i < n; i++) lancet(c, x + 1 + i * (lw + 1), y, lw, h, lit);
  if (transom) R(c, x, y + (h * 0.55 | 0), w, 1, P.l3);
  R(c, x - 1, y + h, w + 2, 1, P.l4); R(c, x - 1, y + h + 1, w + 2, 1, P.l1);
}
/** The flat top of a tower, seen from above, behind its battlement. */
export function leads(c: Ctx, x: number, y: number, w: number, d = 11) {
  R(c, x, y - d, w, d, P.s1); R(c, x, y - d, w, 2, P.l2); R(c, x, y - d, w, 1, P.l3); R(c, x, y - d + 2, w, 2, P.s0);
  for (let i = 5; i < w; i += 7) R(c, x + i, y - d + 4, 1, d - 4, P.s0); R(c, x + 1, y - d + 4, 3, d - 6, P.s2);
}
export function crenel(c: Ctx, x: number, y: number, w: number) {
  for (let i = 0; i < w; i += 6) { const k = Math.min(4, w - i); R(c, x + i, y - 3, k, 3, P.l3); R(c, x + i, y - 3, k, 1, P.l4); if (k > 3) R(c, x + i + k - 1, y - 2, 1, 2, P.l2); }
  R(c, x, y, w, 1, P.l4); R(c, x, y + 1, w, 1, P.l2);
}
/** Front slope plus a sliver of the back slope, with tile courses. */
export function roof(c: Ctx, x: number, y: number, w: number, h: number, T: Ramp, hip = 0, seed = 0) {
  const back = Math.max(2, h * 0.22 | 0);
  for (let j = 0; j < back; j++) { const k = hip ? hip - 0 + (back - j) : 0; R(c, x + k, y + j, w - k * 2, 1, T[1]); }
  for (let j = 0; j < h - back; j++) {
    const k = Math.round(hip * (1 - j / (h - back))), yy = y + back + j, x0 = x + k, ww = w - k * 2;
    R(c, x0, yy, ww, 1, T[2]);
    for (let i = 0; i < ww; i++) {
      const wx = x0 + i - x, course = j % 4, patch = hash(((wx + (j >> 2) * 7) / 19 | 0) + seed * 13, (j / 7 | 0) + 9) * 0.6 + hash(((wx + 9 - (j >> 2) * 5) / 13 | 0) + seed * 5, (j / 5 | 0) + 31) * 0.4, n = hash((wx + (j >> 2) * 2) / 4 | 0, (j >> 2) + seed * 3);
      if (course === 3 && patch > 0.3) D(c, x0 + i, yy, T[1]);
      else if ((wx + (j >> 2) * 2) % 4 === 0 && patch > 0.52) D(c, x0 + i, yy, T[1]);
      else if (n > 0.88 && course < 3) D(c, x0 + i, yy, T[3]);
      else if (n < 0.06 && course < 3) D(c, x0 + i, yy, T[1]);
    }
    if (hip) { R(c, x0, yy, 2, 1, T[3]); R(c, x0 + ww - 3, yy, 3, 1, T[1]); D(c, x0 + ww - 1, yy, T[0]); }
  }
  R(c, x + hip, y + back - 1, w - hip * 2, 1, T[3]); R(c, x + hip, y + back, w - hip * 2, 1, T[2]);
  for (let i = hip + 2; i < w - hip - 2; i += 5) D(c, x + i, y + back - 1, T[2]);
  R(c, x, y + h - 1, w, 1, T[1]); R(c, x, y + h, w, 1, T[0]);
}
/** Gable end seen from the front, with its own roof running back (up the screen). */
export function gable(c: Ctx, x: number, base: number, w: number, wall: number, rise: number, depth: number, T: Ramp, seed = 0) {
  const top = base - wall - rise, mid = w / 2;
  const half = (j: number) => Math.round(((j + 1) / rise) * mid);
  for (let k = depth; k > 0; k--) for (let j = 0; j < rise; j++) {
    const hw = half(j) + 1, y = top + j - k;
    D(c, x + mid - hw, y, (k + (j >> 1)) % 4 === 0 ? T[2] : T[3]); D(c, x + mid - hw + 1, y, T[2]);
    D(c, x + mid + hw - 1, y, (k + (j >> 1)) % 4 === 0 ? T[0] : T[1]); D(c, x + mid + hw - 2, y, T[1]);
  }
  for (let j = 0; j < rise; j++) { const hw = half(j); stoneRow(c, x + mid - hw, top + j, hw * 2, seed); }
  stone(c, x, base - wall, w, wall, seed);
  for (let j = 0; j < rise; j++) { const hw = half(j); // coping
    R(c, x + mid - hw - 1, top + j, 3, 1, P.l4); R(c, x + mid + hw - 2, top + j, 3, 1, P.l2); D(c, x + mid - hw + 2, top + j, P.l2); }
  R(c, x + mid - 1, top - 4, 2, 5, P.l4); R(c, x + mid, top - 4, 1, 5, P.l2); R(c, x + mid - 2, top - 2, 4, 1, P.l3);
}
function stoneRow(c: Ctx, x: number, y: number, w: number, seed: number) {
  R(c, x, y, w, 1, P.l3);
  if (y % 4 === 0) for (let i = 0; i < w; i += 5) if (hash((x + i) >> 3, (y >> 3) + seed) > 0.55) R(c, x + i, y, Math.min(5, w - i), 1, P.l2);
}
export function plinth(c: Ctx, x: number, base: number, w: number) { R(c, x - 1, base - 5, w + 2, 1, P.l4); R(c, x - 1, base - 4, w + 2, 4, P.l2); for (let i = 3; i < w; i += 9) R(c, x + i, base - 4, 1, 4, P.l1); R(c, x - 1, base - 1, w + 2, 1, P.l1); }
export function buttress(c: Ctx, x: number, base: number, h: number, w = 5) {
  R(c, x, base - h, w, h, P.l3); R(c, x, base - h, 2, h, P.l4); R(c, x + w - 1, base - h, 1, h, P.l1); R(c, x + w, base - h + 2, 1, h - 2, P.l2);
  R(c, x - 1, base - (h * 0.55 | 0), w + 2, 1, P.l4); R(c, x - 1, base - (h * 0.55 | 0) + 1, w + 2, 1, P.l1);
  R(c, x, base - h - 1, w, 1, P.l4); R(c, x + 1, base - h - 3, w - 2, 2, P.l3); D(c, x + (w >> 1), base - h - 4, P.l4);
}
/** Eight-sided turret with a battlement. */
export function turret(c: Ctx, x: number, base: number, w: number, h: number, seed = 0, slit = true) {
  stone(c, x, base - h, w, h, seed);
  const a = Math.round(w * 0.28);
  R(c, x, base - h, a, h, P.l4); for (let j = 3; j < h; j += 8) R(c, x, base - h + j, a, 1, P.l3);
  R(c, x + w - a, base - h, a, h, P.l2); for (let j = 5; j < h; j += 8) R(c, x + w - a, base - h + j, a, 1, P.l1);
  R(c, x + a, base - h, 1, h, P.l3); R(c, x + w - a - 1, base - h, 1, h, P.l2);
  if (slit) for (let j = 9; j < h - 14; j += 17) { R(c, x + (w >> 1) - 1, base - h + j, 2, 7, P.s0); D(c, x + (w >> 1) - 1, base - h + j, P.l1); R(c, x + (w >> 1) - 2, base - h + j + 7, 4, 1, P.l4); }
  R(c, x - 1, base - h, w + 2, 2, P.l4); R(c, x - 1, base - h + 2, w + 2, 1, P.l1);
  for (let i = -1; i < w + 1; i += 4) { R(c, x + i, base - h - 3, 3, 3, i < a ? P.l4 : i > w - a - 2 ? P.l2 : P.l3); R(c, x + i, base - h - 3, 3, 1, P.l4); }
}
export function chimney(c: Ctx, x: number, base: number, h = 12) { R(c, x, base - h, 8, h, P.r2); R(c, x + 5, base - h, 3, h, P.r1); R(c, x, base - h, 1, h, P.r3); R(c, x - 1, base - h - 2, 10, 2, P.l3); R(c, x - 1, base - h - 2, 10, 1, P.l4); R(c, x + 1, base - h - 4, 2, 2, P.r1); R(c, x + 5, base - h - 4, 2, 2, P.r1); }
/** Creeper in its October colours. */
export function ivy(c: Ctx, x: number, base: number, w: number, h: number, seed: number, cols: readonly string[] = [P.r0, P.r1, P.r2, P.o2]) {
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    // leaves are 3x2, laid like shingles; whole leaves appear or do not, so the edge stays ragged but clean
    const row = j >> 1, col = Math.floor((i + (row & 1) * 2) / 3), n = hash(col + seed * 53, row + 7);
    const vine = 0.5 + 0.5 * Math.sin(((col * 3 + 1) / w) * 9.4 + seed), side = Math.min(col * 3, w - col * 3) / (w * 0.22);
    const top = h * (0.34 + 0.66 * vine) * Math.min(1, 0.35 + side * 0.65) * (0.8 + n * 0.25);
    if (j > top) continue;
    const lump = hash((i >> 3) + seed, (j >> 3) + 3) * 0.35, L = n * 0.6 + lump + (j / Math.max(1, top)) * 0.25 - (i / w) * 0.18;
    const under = (j & 1) === 0 && (i + (row & 1) * 2) % 3 === 2;
    D(c, x + i, base - 1 - j, under ? cols[0] : L > 0.86 ? cols[3] : L > 0.46 ? cols[2] : L > 0.2 ? cols[1] : cols[0]);
  }
}
export function door(c: Ctx, x: number, base: number, w = 14, h = 20, wood: string = P.b1) {
  R(c, x - 3, base - h + 2, w + 6, h - 2, P.l4); R(c, x - 2, base - h, w + 4, 3, P.l4); R(c, x + 1, base - h - 2, w - 2, 3, P.l4);
  R(c, x + w + 2, base - h + 3, 1, h - 3, P.l1); R(c, x - 1, base - h + 3, 1, h - 3, P.l2);
  for (let j = 0; j < h; j++) { const k = j < 5 ? [Math.floor(w / 2) - 1, 4, 2, 1, 1][j] : 0; R(c, x + k, base - h + j, w - k * 2, 1, j < 5 ? P.K : wood); }
  R(c, x, base - h + 5, w, 1, P.b0); R(c, x + (w >> 1), base - h + 5, 1, h - 5, P.K);
  for (let i = 2; i < w; i += 3) if (i !== w >> 1) R(c, x + i, base - h + 6, 1, h - 6, P.b0);
  R(c, x + (w >> 1) - 2, base - 9, 1, 2, P.y2); R(c, x + (w >> 1) + 2, base - 9, 1, 2, P.y2);
  R(c, x - 4, base - 1, w + 8, 2, P.l4); R(c, x - 5, base + 1, w + 10, 1, P.l2);
}
const eave = (c: Ctx, x: number, y: number, w: number) => { R(c, x, y, w, 1, P.plum); R(c, x, y + 1, w, 2, P.l1); R(c, x, y + 3, w, 1, P.l2); };

export type Hall = { w: number; floors: number; roof?: number; T?: Ramp; hip?: number; bays?: [number, number][]; dormers?: number[]; door?: number; chimneys?: number[]; ivy?: [number, number, number, string?][]; tower?: [number, number, number]; seed?: number; lit?: number };
const YEL = [P.b1, P.y1, P.y2, P.y3], GRN = [P.g0, P.g1, P.g2, P.g3];
/** A quad hall: tiled roof seen from above, gabled bays, dormers, rows of pointed windows. */
export function hall(o: Hall): Sprite {
  const wallH = o.floors * 17 + 7, rh = o.roof ?? 28, T = o.T ?? RED, s = o.seed ?? 1, extra = o.tower ? Math.max(22, o.tower[2] - wallH - rh + 8) : 20;
  const W = o.w + 8, H = wallH + rh + extra, b = H - 2, x = 4, eaveY = b - wallH;
  return outline(baked(W, H, (c) => {
    for (const k of o.chimneys ?? []) chimney(c, x + k, eaveY - rh + 9, 13);
    roof(c, x - 2, eaveY - rh, o.w + 4, rh, T, o.hip ?? 0, s);
    stone(c, x, eaveY, o.w, wallH, s); eave(c, x, eaveY, o.w);
    const lit = (i: number, f: number) => hash(i * 7 + s * 31, f + 5) < (o.lit ?? 0.1);
    const blocked = (a: number, e: number) => (o.bays ?? []).some(([bx, bw]) => a < bx + bw + 2 && e > bx - 2) || (o.tower && a < o.tower[0] + o.tower[1] + 2 && e > o.tower[0] - 2);
    for (let f = 0; f < o.floors; f++) {
      const y = eaveY + 6 + f * 17, n = Math.floor((o.w - 8) / 16), gap = (o.w - n * 11) / (n + 1);
      for (let i = 0; i < n; i++) {
        const wx = Math.round(gap + i * (11 + gap));
        if (blocked(wx, wx + 11) || (o.door !== undefined && f === o.floors - 1 && wx + 12 > o.door - 5 && wx < o.door + 19)) continue;
        win(c, x + wx, y, 2, 4, 10, lit(i, f));
      }
      if (f) { R(c, x, y - 4, o.w - 1, 1, P.l4); R(c, x, y - 3, o.w - 1, 1, P.l2); }
    }
    plinth(c, x, b, o.w);
    for (const d of o.dormers ?? []) { gable(c, x + d, eaveY - 3, 14, 7, 7, 8, T, s); win(c, x + d + 3, eaveY - 9, 2, 3, 5, lit(d, 9), false); R(c, x + d - 1, eaveY - 3, 16, 1, T[0]); }
    for (const [bx, bw] of o.bays ?? []) {
      gable(c, x + bx, b, bw, wallH + 2, Math.round(bw * 0.46), Math.round(rh * 0.55), T, s + bx);
      const n = bw > 34 ? 3 : 2, ww = n * 5 + 1, wx = x + bx + Math.round((bw - ww) / 2);
      R(c, x + bx + bw, eaveY + 1, 2, wallH, P.l1);
      win(c, wx + (n === 3 ? 2 : 0), eaveY - 8, n === 3 ? 2 : 2, 4, 7, false, false);
      for (let f = 0; f < o.floors; f++) if (!(o.door !== undefined && f === o.floors - 1 && Math.abs(o.door + 7 - bx - bw / 2) < 8)) win(c, wx, eaveY + 6 + f * 17, n, 4, 11, lit(bx, f));
      plinth(c, x + bx, b, bw);
    }
    if (o.tower) { const [tx, tw, th] = o.tower; tower(c, x + tx, b, tw, th, s + 3); }
    for (const [ix, iw, ih, kind] of o.ivy ?? []) ivy(c, x + ix, b, iw, ih, s + ix, kind === "y" ? YEL : kind === "g" ? GRN : undefined);
    if (o.door !== undefined) door(c, x + o.door, b);
  }));
}
/** Square gothic tower with corner turrets. */
export function tower(c: Ctx, x: number, b: number, w: number, h: number, seed: number) {
  stone(c, x, b - h, w, h, seed);
  const t = Math.max(7, w * 0.2 | 0), iw = w - t * 2;
  for (let y = b - h + 12, f = 0; y < b - 24; y += f === 0 ? 34 : 22, f++) {
    const big = f === 0; win(c, x + t + Math.round((iw - (big ? 16 : 11)) / 2), y, big ? 3 : 2, 4, big ? 23 : 12, false, true);
    R(c, x + t, y + (big ? 28 : 16), iw, 1, P.l4); R(c, x + t, y + (big ? 28 : 16) + 1, iw, 1, P.l1);
  }
  leads(c, x + t - 1, b - h + 1, iw + 2, 8); crenel(c, x + t, b - h + 3, iw);
  turret(c, x - 1, b, t, h + 6, seed + 1); turret(c, x + w - t + 1, b, t, h + 6, seed + 2);
  plinth(c, x, b, w);
}

/** The library across 57th: grooved limestone slabs, no ornament at all. Only its lower floors are ever on screen. */
export function reg(): Sprite {
  const W = 420, H = 96, b = H - 2;
  return outline(baked(W, H, (c) => {
    for (const [x, w, h] of [[4, 110, 74], [118, 64, 90], [186, 90, 80], [280, 54, 92], [338, 76, 70]]) {
      R(c, x, b - h, w, h, P.l3); R(c, x, b - h, w, 7, P.l2); R(c, x, b - h, w, 2, P.l3);
      for (let i = 0; i < w; i += 7) { R(c, x + i, b - h + 7, 1, h - 7, P.l4); R(c, x + i + 4, b - h + 7, 2, h - 7, P.l2); if (i % 21 === 7) R(c, x + i + 4, b - h + 12, 2, h - 30, P.s0); }
      R(c, x, b - h + 6, w, 1, P.l1); R(c, x + w - 3, b - h, 3, h, P.l1);
    }
    R(c, 4, b - 16, 410, 16, P.s0); for (let i = 6; i < 408; i += 6) { R(c, i, b - 15, 4, 14, (i / 6) % 5 === 0 ? P.y2 : P.s1); D(c, i, b - 15, P.s2); }
    R(c, 2, b - 19, 414, 3, P.l3); R(c, 2, b - 19, 414, 1, P.l4); R(c, 2, b - 16, 414, 1, P.K);
  }));
}
/** Robie House: long brick bands, long roofs, and not one tall thing except the chimney. */
export function robie(): Sprite {
  const W = 186, H = 84, b = H - 2, BR = [P.r0, P.r0, P.r1, P.r2];
  const slab = (c: Ctx, x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) { const k = Math.round((h - j) * 0.9); R(c, x + k, y + j, w - k * 2, 1, j < 2 ? P.o2 : (j & 1) ? P.r2 : P.b1); R(c, x + w - k - 3, y + j, 3, 1, P.b0); } R(c, x, y + h, w, 2, P.l4); R(c, x, y + h + 2, w, 1, P.l1); R(c, x + 6, y + h + 3, w - 12, 3, P.plum); };
  return outline(baked(W, H, (c) => {
    brick(c, 60, 18, 66, 24, BR, 2); for (let i = 0; i < 9; i++) { R(c, 66 + i * 6, 25, 4, 9, P.y2); R(c, 67 + i * 6, 26, 2, 5, P.y3); }
    slab(c, 46, 8, 96, 10); brick(c, 100, 2, 14, 16, BR, 1); R(c, 99, 0, 16, 2, P.l4);
    brick(c, 16, 44, 154, 22, BR, 3); R(c, 22, 46, 142, 14, P.K);
    for (let i = 0; i < 20; i++) { R(c, 23 + i * 7, 47, 6, 12, i % 6 === 2 ? P.y2 : P.s1); D(c, 25 + i * 7, 49, P.y2); D(c, 26 + i * 7, 50, P.r2); D(c, 25 + i * 7, 51, P.y2); R(c, 25 + i * 7, 53, 1, 6, P.y1); }
    slab(c, 2, 28, 180, 13);
    R(c, 10, 61, 166, 2, P.l4); R(c, 10, 63, 166, 1, P.l1); brick(c, 10, 64, 166, b - 64, BR, 5); R(c, 10, b - 3, 166, 3, P.l2); R(c, 10, b - 3, 166, 1, P.l4);
    for (const x of [18, 132]) { R(c, x, 58, 10, 4, P.l4); R(c, x + 2, 62, 6, 1, P.l1); for (let i = 0; i < 10; i++) { D(c, x + i, 56 + (i & 1), P.g3); D(c, x + i, 57 - (i & 1), P.r2); } }
  }));
}
/** A shop on 57th: brick upstairs, awning and plate glass at the street. */
export function shop(w: number, name: string, o: { ramp?: readonly string[]; awning: [string, string]; sign: string; ink: string; kind: "books" | "cafe" | "pizza" | "flat"; seed?: number; floors?: number }): Sprite {
  const f = o.floors ?? 1, H = 60 + f * 20 + 14, b = H - 2, s = o.seed ?? 1;
  return outline(baked(w + 8, H, (c) => {
    const x = 4, top = b - 40 - f * 20;
    R(c, x, top - 11, w, 12, P.s1); R(c, x, top - 11, w, 2, P.l2); R(c, x, top - 9, w, 2, P.s0); R(c, x + w - 16, top - 9, 9, 7, P.l2); R(c, x + w - 16, top - 9, 9, 1, P.l4); R(c, x + w - 10, top - 8, 3, 6, P.l1); // roof, vent
    brick(c, x, top, w, b - top, o.ramp, s);
    R(c, x - 1, top - 2, w + 2, 4, P.l3); R(c, x - 1, top - 2, w + 2, 1, P.l4); R(c, x, top + 2, w, 1, P.plum); for (let i = 3; i < w - 3; i += 6) R(c, x + i, top + 3, 3, 2, P.l2);
    const n = Math.floor(w / 20), g = (w - n * 11) / (n + 1);
    for (let k = 0; k < f; k++) for (let i = 0; i < n; i++) { const wx = Math.round(x + g + i * (11 + g)), wy = top + 9 + k * 20, lit = hash(i + s, k) > 0.62;
      R(c, wx - 1, wy - 2, 13, 2, P.l4); R(c, wx, wy, 11, 12, P.l4); R(c, wx + 1, wy, 9, 11, lit ? P.y2 : P.s0); R(c, wx + 1, wy + 5, 9, 1, P.l3); if (lit) R(c, wx + 2, wy + 1, 3, 4, P.y3); else R(c, wx + 2, wy + 1, 2, 3, P.s1); R(c, wx - 1, wy + 11, 13, 2, P.l3); R(c, wx - 1, wy + 13, 13, 1, P.r0);
      if (i % 2 === (s & 1)) { R(c, wx + 1, wy + 9, 9, 2, P.g1); D(c, wx + 2, wy + 8, P.r2); D(c, wx + 5, wy + 8, P.y2); D(c, wx + 8, wy + 8, P.r2); } }
    // street level
    R(c, x + 1, b - 38, w - 2, 9, P.K); R(c, x + 2, b - 37, w - 4, 7, o.sign); text(c, name, Math.round(x + w / 2 - name.length * 2 + 0.5), b - 36, o.ink);
    R(c, x + 2, b - 22, w - 4, 21, P.b0); const dx = x + w - 19;
    R(c, x + 4, b - 20, w - 26, 14, P.s0);
    if (o.kind === "books") for (let k = 0; k < 2; k++) for (let i = 0; i < w - 28; i += 2) { const col = [P.r2, P.blue, P.y2, P.g1, P.l4, P.M, P.w2][Math.floor(hash(i + s, k) * 7)], hh = 4 + (hash(i, k + 3) * 2 | 0); R(c, x + 5 + i, b - 13 + k * 7 - hh, 2, hh, col); if (k < 1) R(c, x + 4, b - 13, w - 26, 1, P.b1); }
    else { R(c, x + 4, b - 20, w - 26, 14, P.y1); for (let i = 0; i < w - 30; i += 9) { R(c, x + 7 + i, b - 18, 1, 4, P.b0); R(c, x + 5 + i, b - 14, 5, 2, P.y3); D(c, x + 7 + i, b - 9, P.b0); R(c, x + 5 + i, b - 8, 6, 2, P.b0); } }
    for (let i = 14; i < w - 26; i += 14) R(c, x + 4 + i, b - 20, 1, 14, P.b1); R(c, x + 4, b - 6, w - 26, 1, P.b1);
    R(c, dx, b - 20, 13, 19, P.K); R(c, dx + 1, b - 19, 11, 18, P.M); R(c, dx + 3, b - 17, 7, 9, P.y2); R(c, dx + 3, b - 17, 3, 4, P.y3); D(c, dx + 10, b - 7, P.y2); R(c, dx - 1, b - 1, 15, 1, P.l4);
    for (let i = 0; i < w - 2; i++) { const st = (i / 5 | 0) % 2, col = o.awning[st], sl = 8; R(c, x + 1 + i, b - 30, 1, sl, col); D(c, x + 1 + i, b - 30, P.l4); if (i % 5 !== 0 || st) D(c, x + 1 + i, b - 30 + sl, col); if (i % 5 > 0 && i % 5 < 4) D(c, x + 1 + i, b - 29 + sl, col); }
    R(c, x + 2, b - 20, w - 4, 1, P.K);
  }));
}
/** Greystone or brick six-flat for the side streets. */
export function flat(w: number, grey: boolean, seed: number): Sprite {
  const H = 104, b = H - 2, x = 4, top = b - 72;
  return outline(baked(w + 8, H, (c) => {
    R(c, x, top - 20, w, 22, P.s1); for (let i = 0; i < 4; i++) R(c, x, top - 14 + i * 5, w, 1, P.s0); R(c, x, top - 20, w, 2, P.l2); R(c, x + 8, top - 16, 8, 8, P.r1); R(c, x + 8, top - 16, 8, 2, P.l3); R(c, x + 13, top - 14, 3, 6, P.r0);
    if (grey) stone(c, x, top, w, 72, seed); else brick(c, x, top, w, 72, undefined, seed);
    R(c, x - 1, top - 2, w + 2, 4, P.l3); R(c, x - 1, top - 2, w + 2, 1, P.l4); R(c, x, top + 2, w, 1, P.plum);
    const bw = Math.round(w * 0.42);
    for (const bx of [x + 2, x + w - bw - 2]) {
      if (grey) stone(c, bx, top + 5, bw, 66, seed + 4); else brick(c, bx, top + 5, bw, 66, undefined, seed + 3);
      R(c, bx + bw, top + 6, 2, 65, grey ? P.l1 : P.r0); R(c, bx, top + 5, 1, 66, grey ? P.l4 : P.r3); R(c, bx - 1, top + 4, bw + 2, 2, P.l4);
      for (let f = 0; f < 3; f++) { const wy = top + 11 + f * 20; for (const [q, ww] of [[2, 4], [8, bw - 16], [bw - 6, 4]]) { const lit = hash(seed + f, q + bx) > 0.75; R(c, bx + q, wy, ww, 11, lit ? P.y2 : P.s0); R(c, bx + q, wy, Math.max(1, ww >> 1), 4, lit ? P.y3 : P.s1); R(c, bx + q, wy + 5, ww, 1, P.l3); } R(c, bx, wy + 12, bw, 1, P.l4); R(c, bx, wy - 2, bw, 1, P.l3); }
    }
    door(c, x + (w >> 1) - 5, b, 10, 17, P.g0); plinth(c, x, b, w); R(c, x + (w >> 1) - 8, b - 3, 16, 2, P.l4); R(c, x + (w >> 1) - 9, b - 1, 18, 2, P.l3);
  }));
}
/** The field house at the Point: pale rough stone, brown tile, and a round lookout tower. */
export function fieldHouse(): Sprite {
  const W = 132, H = 100, b = H - 2, T: Ramp = [P.r0, P.b0, P.b1, P.r2];
  return outline(baked(W, H, (c) => {
    turret(c, 50, b - 30, 26, 38, 3, false); R(c, 48, b - 74, 32, 6, P.s0);
    for (let i = 0; i < 5; i++) { R(c, 53 + i * 5, b - 60, 3, 6, P.s0); D(c, 53 + i * 5, b - 60, P.s1); }
    for (let j = 0; j < 20; j++) { const k = Math.round((j / 20) * 16); R(c, 63 - k, b - 87 + j, k * 2 + 1, 1, j % 4 === 3 ? T[1] : T[2]); R(c, 63 - k, b - 87 + j, Math.ceil(k * 0.7), 1, j % 4 === 3 ? T[2] : T[3]); R(c, 63 + Math.ceil(k * 0.5), b - 87 + j, Math.floor(k * 0.5) + 1, 1, T[1]); }
    R(c, 46, b - 68, 35, 2, P.g1); R(c, 47, b - 66, 33, 1, P.K); R(c, 63, b - 95, 1, 9, P.K); R(c, 60, b - 93, 7, 1, P.K); R(c, 66, b - 94, 2, 3, P.K); // weathervane
    roof(c, 4, b - 54, 124, 30, T, 10, 6); R(c, 4, b - 25, 124, 2, P.g1);
    stone(c, 8, b - 23, 116, 23, 8); R(c, 8, b - 23, 116, 2, P.l1);
    for (const x of [14, 92, 108]) { R(c, x, b - 18, 11, 16, P.g0); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) R(c, x + 1 + i * 3 + (i ? 1 : 0), b - 17 + j * 4, 2, 3, j < 2 ? P.s1 : P.s0); R(c, x - 2, b - 20, 15, 2, P.l4); }
    R(c, 34, b - 18, 11, 16, P.g0); for (let i = 0; i < 3; i++) R(c, 35 + i * 3 + (i ? 1 : 0), b - 17, 2, 14, P.s1);
    door(c, 58, b, 14, 18, P.b1);
  }));
}
/** Limestone boat: one of several, at a different size each time. */
export function sail(hull: string, sailCol: string, size: number): Sprite {
  const h = size, w = Math.round(size * 0.8) + 6;
  return outline(baked(w + 4, h + 8, (c) => {
    const mx = Math.round(w * 0.42) + 2;
    R(c, mx, 2, 1, h - 2, P.b0);
    for (let j = 0; j < h - 5; j++) { const k = Math.round((j / (h - 5)) * w * 0.44); R(c, mx + 1, 3 + j, k, 1, sailCol); R(c, mx + 1 + Math.round(k * 0.7), 3 + j, Math.floor(k * 0.3), 1, P.l3); const q = Math.round((j / (h - 5)) * w * 0.3); if (j > 3) R(c, mx - q, 3 + j, q, 1, P.l4); }
    for (let j = 0; j < 5; j++) R(c, 3 + j, h + j, w - 2 - j * 2, 1, j ? hull : P.W);
    R(c, 7, h + 4, w - 10, 1, P.b0);
  }));
}
/** Bookshop overflow, one dollar each. */
export const bookCart = (): Sprite => outline(baked(34, 26, (c) => {
  R(c, 2, 5, 30, 15, P.b1); R(c, 2, 5, 30, 1, P.p1); for (let k = 0; k < 2; k++) { R(c, 3, 6 + k * 7, 28, 6, P.b0); for (let i = 0; i < 28; i += 2) { const hh = 4 + (hash(i, k) * 2 | 0); R(c, 3 + i, 12 + k * 7 - hh, 2, hh, [P.r2, P.blue, P.y2, P.g2, P.l4, P.M, P.w2][Math.floor(hash(i + 3, k) * 7)]); D(c, 3 + i, 12 + k * 7 - hh, P.l4); } }
  for (const x of [5, 25]) { R(c, x, 20, 4, 4, P.K); D(c, x + 1, 21, P.l1); }
  R(c, 12, 1, 9, 5, P.l4); text(c, "1", 15, 1, P.M);
}));
export const cafeTable = (col: string): Sprite => outline(baked(32, 36, (c) => {
  R(c, 15, 10, 2, 20, P.l2);
  for (let j = 0; j < 9; j++) { const k = 4 + Math.round(Math.sqrt(j / 8) * 10); R(c, 16 - k, 2 + j, k * 2, 1, col); for (let i = -k; i < k; i++) if (Math.floor((i + 20) / 5) % 2) D(c, 16 + i, 2 + j, P.l4); }
  for (let i = -14; i < 14; i++) if ((i + 20) % 5 < 3) D(c, 16 + i, 11, Math.floor((i + 20) / 5) % 2 ? P.l2 : col); R(c, 15, 0, 2, 2, P.l4);
  R(c, 8, 24, 16, 2, P.l4); R(c, 7, 25, 18, 2, P.l3); R(c, 8, 27, 16, 1, P.l1); R(c, 11, 22, 3, 3, P.W); D(c, 11, 22, P.b0); R(c, 18, 23, 4, 2, P.r2); R(c, 12, 32, 8, 2, P.l1);
  for (const x of [2, 26]) { R(c, x, 25, 4, 2, P.r2); R(c, x, 27, 1, 5, P.b0); R(c, x + 3, 27, 1, 5, P.b0); }
}));
export const blanket = (w: number, h: number, a: string, b: string): Sprite => outline(baked(w + 2, h + 2, (c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D(c, x + 1, y + 1, ((x >> 2) + (y >> 2)) & 1 ? a : (y >> 2) & 1 || (x >> 2) & 1 ? b : P.l4); }), P.plum, P.plum);
/** One car of the electric train, running away from us up the embankment. */
export const trainCar = (nose: boolean): Sprite => outline(baked(28, 74, (c) => {
  R(c, 2, 0, 24, 72, P.l2); R(c, 2, 0, 3, 72, P.l4); R(c, 5, 0, 2, 72, P.l3); R(c, 22, 0, 4, 72, P.l1); for (let j = 4; j < 58; j += 7) R(c, 7, j, 15, 1, P.l1);
  for (const j of [10, 36]) { R(c, 9, j, 10, 13, P.l1); R(c, 9, j, 10, 2, P.l4); R(c, 10, j + 4, 8, 1, P.plum); R(c, 10, j + 7, 8, 1, P.plum); }
  R(c, 12, 26, 4, 7, P.s0);
  if (nose) { R(c, 2, 52, 24, 20, P.l3); R(c, 2, 52, 24, 1, P.l4); R(c, 4, 55, 8, 7, P.s0); R(c, 16, 55, 8, 7, P.s0); R(c, 5, 56, 3, 2, P.s1); R(c, 17, 56, 3, 2, P.s1); R(c, 12, 54, 4, 14, P.l2); R(c, 2, 64, 24, 3, P.o2); R(c, 4, 68, 3, 2, P.y3); R(c, 21, 68, 3, 2, P.y3); R(c, 2, 70, 24, 2, P.s0); }
}));
export const signpost = (): Sprite => outline(baked(18, 22, (c) => { R(c, 8, 9, 3, 12, P.b0); R(c, 8, 9, 1, 12, P.b1); R(c, 1, 1, 16, 9, P.b1); R(c, 1, 1, 16, 1, P.p1); R(c, 3, 3, 12, 1, P.l4); R(c, 3, 5, 9, 1, P.l4); R(c, 3, 7, 11, 1, P.l4); }));
export const rock = (w: number, h: number, seed: number): Sprite => outline(baked(w + 2, h + 2, (c) => { R(c, 1, 1, w, h, P.l2); R(c, 1, 1, w, Math.ceil(h * 0.55), P.l4); R(c, 2, 2, w - 2, Math.ceil(h * 0.55) - 1, P.l3); for (let i = 3; i < w - 3; i += 5) if (hash(i, seed) > 0.4) R(c, i, 1 + (h * 0.7 | 0), 3, 1, P.l1); R(c, w, 2, 1, h - 1, P.l1); if (seed % 3 === 0) R(c, 3, 2, 3, 1, P.g3); }), P.K, P.plum);
export const car = (col: string, dark: string, vertical = false): Sprite => vertical ? outline(baked(18, 30, (c) => { R(c, 1, 1, 16, 27, col); R(c, 1, 1, 2, 27, P.l4); R(c, 14, 1, 3, 27, dark); R(c, 3, 5, 12, 4, P.s0); R(c, 3, 17, 12, 5, P.s0); R(c, 4, 18, 4, 3, P.s1); R(c, 3, 9, 12, 8, col); R(c, 1, 24, 16, 5, dark); R(c, 2, 24, 3, 2, P.y3); R(c, 13, 24, 3, 2, P.y3); }))
  : outline(baked(34, 19, (c) => { R(c, 7, 1, 19, 8, col); R(c, 7, 1, 19, 2, P.l4); R(c, 1, 8, 32, 7, col); R(c, 1, 8, 32, 1, P.l4); R(c, 9, 4, 7, 5, P.s0); R(c, 18, 4, 7, 5, P.s0); R(c, 10, 5, 3, 2, P.s2); R(c, 19, 5, 3, 2, P.s2); R(c, 1, 13, 32, 3, dark); for (const x of [5, 23]) { R(c, x, 12, 7, 6, P.K); R(c, x + 2, 14, 3, 2, P.l2); } R(c, 31, 10, 2, 2, P.y3); R(c, 1, 10, 1, 3, P.r2); }));

/** A hall that runs away from us: long tiled roof with the gable end in front. */
export function deepHall(w: number, wall: number, depth: number, seed: number, T: Ramp = RED): Sprite {
  const rise = Math.round(w * 0.42), H = wall + rise + depth + 14, W = w + 10, b = H - 2, x = 5;
  return outline(baked(W, H, (c) => {
    gable(c, x, b, w, wall, rise, depth, T, seed);
    const top = b - wall - rise, mid = x + w / 2;
    R(c, mid - 1, top - depth, 2, depth - 3, P.l3); R(c, mid - 1, top - depth, 1, depth - 3, P.l4); // ridge
    for (let k = 14; k < depth - 22; k += 34) { // dormers poking out of each slope
      const y = top - depth + k + 22;
      R(c, mid - 21, y, 9, 9, P.l3); R(c, mid - 21, y, 9, 1, P.l4); R(c, mid - 20, y + 2, 7, 6, P.s0); R(c, mid - 17, y + 2, 1, 6, P.l3); R(c, mid - 22, y - 4, 11, 4, T[3]); R(c, mid - 22, y - 1, 11, 1, T[1]);
      R(c, mid + 12, y, 9, 9, P.l2); R(c, mid + 13, y + 2, 7, 6, P.s0); R(c, mid + 16, y + 2, 1, 6, P.l2); R(c, mid + 11, y - 4, 11, 4, T[2]); R(c, mid + 11, y - 1, 11, 1, T[0]);
    }
    chimney(c, mid - 4, top - depth + 10, 9);
    win(c, mid - 8, b - wall - 8, 3, 4, 16, true, true); R(c, x, b - wall + 14, w, 1, P.l4); R(c, x, b - wall + 15, w, 1, P.l1);
    for (const k of [6, w - 17]) win(c, x + k, b - 24, 2, 4, 12); door(c, mid - 7, b, 14, 20); plinth(c, x, b, 12); plinth(c, x + w - 12, b, 12);
    ivy(c, x + 2, b, 14, 34, seed);
  }));
}
/** Where the railway (or the Drive) goes over 57th Street. Returned with the street opening at the bottom. */
export function overpass(w: number, h: number, rails: boolean): Sprite {
  return outline(baked(w + 4, h + 34, (c) => {
    const x = 2;
    if (rails) ballast(c, x, 0, w, h); else asphaltDeck(c, x, 0, w, h);
    for (const px of [x, x + w - 5]) { R(c, px, 0, 5, h, P.l3); R(c, px, 0, 2, h, P.l4); R(c, px + 4, 0, 1, h, P.l1); for (let j = 6; j < h; j += 12) R(c, px, j, 5, 1, P.l1); }
    R(c, x, h, w, 14, P.s1); R(c, x, h, w, 2, P.l4); R(c, x, h + 2, w, 1, P.K); R(c, x, h + 11, w, 3, P.s0); for (let i = 4; i < w; i += 7) { R(c, x + i, h + 3, 1, 8, P.s0); D(c, x + i + 1, h + 4, P.s2); }
    for (const px of [x, x + w - 9]) { R(c, px, h + 14, 9, 20, P.l2); R(c, px, h + 14, 2, 20, P.l3); R(c, px + 7, h + 14, 2, 20, P.l1); R(c, px, h + 14, 9, 3, P.plum); }
  }));
}
export function ballast(c: Ctx, x: number, y: number, w: number, h: number) {
  R(c, x, y, w, h, P.l1); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = hash(i, y + j + 900); if (n > 0.82) D(c, x + i, y + j, P.l2); else if (n < 0.14) D(c, x + i, y + j, P.plum); }
  for (const t of [8, w - 32]) { for (let j = 0; j < h; j += 5) { R(c, x + t, y + j, 24, 2, P.b0); R(c, x + t, y + j, 24, 1, P.b1); } for (const r of [t + 4, t + 18]) { R(c, x + r, y, 2, h, P.l4); R(c, x + r + 1, y, 1, h, P.s1); } }
}
export function asphaltDeck(c: Ctx, x: number, y: number, w: number, h: number) { R(c, x, y, w, h, P.l1); R(c, x + (w >> 1) - 1, y, 1, h, P.y2); R(c, x + (w >> 1) + 1, y, 1, h, P.y2); }
