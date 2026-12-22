import { blit, clamp, dither, ease, hash, lerp, px as dot, rect, type Ctx, type Sprite } from "@/pixel/kit";
import type { Frame, Station } from "../types";
import { text } from "./font";
import { ashFrame, asleep, bits, fireWings, person, sitting, type AshLook, type Face } from "./folk";
import { blanket, car, sail, trainCar } from "./build";
import { hangingSign, monster } from "./marks";
import { baked, D, leafPile, P } from "./pal";
import { buildWorld, distAt, H, LAKE, LENGTH, placeAt, POND, W } from "./world";

/** What each stop wants on screen: art pixels above and below Ash, then how far right to look, on a desktop and on a phone. */
const SHOT = [[164, 34, 0, 0], [100, 58, 0, 0], [142, 26, 0, 0], [166, 10, 0, 0], [172, 9, -34, 30], [108, 66, 60, 58], [140, 26, 0, 0], [120, 66, -24, -8]];
const EMBER = ["#ff8a2b", P.y2, P.y3, P.r2], LEAF = [P.o2, P.y2, P.r2, P.y1, P.r1];

export function overworld(stations: Station[]): (c: Ctx, f: Frame) => void {
  const world = buildWorld(), B = bits(), { T, things } = world;
  const rug = [blanket(38, 24, P.r2, P.r3), blanket(34, 20, P.blue, P.w2), blanket(32, 18, P.y1, P.y2)], pile = leafPile(4, 28);
  const boats = [sail(P.M, P.W, 36), sail(P.blue, P.y3, 26), sail(P.g1, P.r3, 20), sail(P.b1, P.W, 30)], train = [trainCar(true), trainCar(false)];
  const board = hangingSign(), beast = [monster(0), monster(1)];
  const cars = [car(P.w2, P.w1), car(P.y2, P.y1), car(P.r2, P.r1), car(P.l3, P.l1)];
  /** Round pools of light, thinned out with an ordered pattern instead of a blur. */
  const pool = (r: number, squash: number, warm: string, hot: string, k = 0): Sprite => baked(r * 2, Math.round(r * 2 * squash), (c) => { for (let y = 0; y < r * 2 * squash; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r, y / squash - r) / r + k; if (dither(x, y, clamp((1 - d) * 0.95))) D(c, x, y, dither(x + 1, y + 2, (0.5 - d) * 1.6) ? hot : warm); } });
  const glow = [pool(130, 0.7, P.y2, P.y3), pool(130, 0.7, P.y2, P.y3, 0.05)], lampGlow = pool(24, 1, P.y2, P.y3);
  const pads: [number, number, number][] = [];
  for (let k = 0; k < 420; k++) { const x = 286 + Math.floor(hash(k, 201) * 310), y = 402 + Math.floor(hash(k, 202) * 122); if (x > 376 && x < 480 && y > 424 && y < 498) continue; if ([[-1, -4], [8, 2], [-1, 2], [8, -4]].every(([a, b]) => T[(y + b) * W + x + a] === POND) && !pads.some((p) => Math.abs(p[0] - x) < 7 && Math.abs(p[1] - y) < 5) && hash(Math.floor(x / 34), Math.floor(y / 22) + 60) + hash(k, 5) * 0.3 > 0.72) pads.push([x, y, k]); }

  /* ---------- One frame's worth of things to draw, sorted by where their feet are ---------- */
  type Item = { y: number; go: (c: Ctx) => void };
  let list: Item[] = [], vx = 0, vy = 0, vw = 0, vh = 0, now = 0, cheer = 0, toast = false;
  const seen = (x: number, y: number, r = 60) => x > vx - r && x < vx + vw + r && y > vy - r && y < vy + vh + r * 2;
  const add = (y: number, go: (c: Ctx) => void) => list.push({ y, go });
  const put = (s: Sprite, x: number, y: number, z = y) => add(z, (c) => blit(c, s, x - s.w / 2 - vx, y - s.h - vy));
  const flip = (s: Sprite, x: number, y: number, z = y) => add(z, (c) => { const a = Math.round(x + s.w / 2 - vx); c.save(); c.translate(a, Math.round(y - s.h - vy)); c.scale(-1, 1); c.drawImage(s.img, 0, 0); c.restore(); });
  const face = (s: Sprite, x: number, y: number, right: boolean, z = y) => (right ? put : flip)(s, x, y, z);
  const shade = (c: Ctx, x: number, y: number, r: number) => { c.globalAlpha = 0.3; rect(c, x - r - vx, y - 2 - vy, r * 2, 2, "#3a2350"); rect(c, x - r + 2 - vx, y - vy, r * 2 - 4, 1, "#3a2350"); c.globalAlpha = 1; };
  const guy = (id: number, x: number, y: number, look: Face, walking = false, lift = 0) => {
    if (!seen(x, y)) return;
    const k = Math.floor(now * 7 + id) % 4, hop = cheer ? Math.max(0, Math.round(Math.sin(now * 9 + id * 1.7) * 5)) : 0;
    add(y, (c) => { shade(c, x, y, 5); blit(c, person(id, look, walking ? ([1, 0, 2, 0] as const)[k] : 0), x - 6 - vx, y - 16 - hop - lift - (walking && k & 1 ? 1 : 0) - vy); });
    if (cheer && (Math.floor(now * 0.8) + id) % 3 === 0) say(x, y - 19 - hop, "!");
  };
  const say = (x: number, y: number, s: string) => add(9998, (c) => { const w = s === "..." ? 13 : s.length * 4 + 5, a = Math.round(x - w / 2 - vx), b = Math.round(y - 10 - vy);
    rect(c, a + 1, b, w - 2, 10, P.K); rect(c, a, b + 1, w, 8, P.K); rect(c, a + 1, b + 1, w - 2, 8, P.W); rect(c, a + (w >> 1) - 1, b + 9, 3, 2, P.K); rect(c, a + (w >> 1), b + 9, 1, 1, P.W);
    if (s === "...") for (let i = 0; i < 3; i++) rect(c, a + 3 + i * 3, b + 5, 1, 2, P.K); else text(c, s, a + 3, b + 3, P.M); });
  /** Position along a closed or one-way polyline. */
  const along = (pts: number[][], speed: number, start = 0) => {
    let n = 0; const L = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); n += l; return l; });
    let d = (now * speed + start) % n, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
    const a = pts[i], b = pts[i + 1], k = d / L[i], dx = b[0] - a[0], dy = b[1] - a[1];
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), look: (Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up") as Face, dx };
  };
  const pace = (id: number, pts: number[][], speed: number, start = 0) => { const p = along(pts, speed, start); guy(id, p.x, p.y, p.look, true); return p; };

  /* ---------- What everybody is up to ---------- */
  function life(t: number) {
    // Cobb Gate: a tour. The guide walks backwards and has not fallen yet.
    if (seen(432, 392, 340)) {
      const x = 730 - ((t * 13 + 120) % 600);
      for (let i = 0; i < 5; i++) guy([4, 7, 1, 2, 8][i], x + 24 + i * 13, 380 + (i % 2) * 4, "left", true);
      guy(0, x, 383, "right", true); add(384, (c) => { rect(c, x - 7 - vx, 359 - vy, 1, 16, P.b0); rect(c, x - 15 - vx, 359 - vy, 8, 5, P.M); rect(c, x - 13 - vx, 361 - vy, 4, 1, P.y2); });
      if (t % 7 < 2.2) say(x + 50, 363, "?");
      guy(5, 492, 373, "down"); if (t % 9 > 6) say(492, 355, "...");
    }
    // Botany Pond
    if (seen(432, 456, 200)) {
      for (const [x, y, k] of pads) { const s = k % 4 ? B.lily : B.lily2, bob = Math.floor(t * 0.8 + k) % 5 === 0 ? 1 : 0; add(1, (c) => blit(c, s, x - vx, y - 3 + bob - vy)); }
      const swim = (cx: number, cy: number, rx: number, ry: number, sp: number, ph: number) => { const a = t * sp + ph; return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, right: -Math.sin(a) * sp > 0 }; };
      const wake = (x: number, y: number, right: boolean, r: number) => add(2, (c) => { rect(c, x - r - vx, y - 1 - vy, r * 2, 1, P.w3); rect(c, x - r * 1.6 * (right ? 1 : -0.4) - vx, y + 1 - vy, r * 1.2, 1, P.w2); });
      for (let i = 0; i < 4; i++) { const p = swim(500, 421, 56, 7, 0.22, -i * 0.24); wake(p.x, p.y, p.right, i ? 3 : 5);
        if (i) add(p.y, (c) => { rect(c, p.x - 3 - vx, p.y - 4 - vy, 6, 4, P.K); rect(c, p.x - 2 - vx, p.y - 3 - vy, 4, 2, P.y2); rect(c, p.x + (p.right ? 1 : -3) - vx, p.y - 6 - vy, 3, 3, P.y2); dot(c, p.x + (p.right ? 3 : -4) - vx, p.y - 5 - vy, P.o2); dot(c, p.x + (p.right ? 2 : -2) - vx, p.y - 6 - vy, P.K); }); else face(B.hen[0], p.x, p.y, p.right); }
      const d = swim(420, 508, 34, 6, -0.3, 2); wake(d.x, d.y, d.right, 5); face(B.duck[Math.floor(t * 2) % 2], d.x, d.y, d.right);
      // turtles on a log; the one in front keeps falling in
      add(484, (c) => { rect(c, 318 - vx, 482 - vy, 42, 6, P.K); rect(c, 319 - vx, 483 - vy, 40, 4, P.b1); rect(c, 319 - vx, 483 - vy, 40, 1, P.p1); rect(c, 319 - vx, 485 - vy, 4, 2, P.p2); rect(c, 320 - vx, 488 - vy, 40, 1, P.s1); });
      put(B.turtle[t % 6 < 5 ? 0 : 1], 328, 484, 485); put(B.turtle[t % 8 < 1.5 ? 1 : 0], 340, 484, 485);
      const q = t % 14; if (q < 9) put(B.turtle[q < 8.4 ? 0 : 1], 353 + (q > 8 ? (q - 8) * 5 : 0), 484, 486); else if (q < 9.8) add(486, (c) => { const r = Math.round((q - 9) * 12); rect(c, 362 - r - vx, 490 - vy, r * 2, 1, P.w3); for (let i = -1; i < 2; i++) dot(c, 362 + i * r * 0.6 - vx, 484 - Math.sin((q - 9) * 4) * 6 - vy, P.w3); });
      guy(3, 478, 398, "down"); add(399, (c) => { if (t % 3 < 1.2) for (let i = 0; i < 3; i++) dot(c, 480 + i * 3 + (t % 3) * 8 - vx, 388 + (t % 3) * 28 - Math.sin((t % 3) * 2.6) * 12 - vy, P.p2); }); // crumbs, against the rules
      const sit = 318; add(429, (c) => blit(c, sitting(1), sit - 6 - vx, 410 - vy)); put(B.book, sit, 425, 430);
      guy(7, 541, 494, "left"); if (t % 8 < 3) say(541, 475, "!");
    }
    // Main Quad
    if (seen(432, 712, 260)) {
      put(rug[0], 318, 762, 700);
      add(757, (c) => blit(c, sitting(2), 306 - vx, 742 - vy));
      const q = t % 12, far = [258, 776], at = [326, 763]; // the sandwich job
      const going = clamp((q - 3) / 1.6), back = clamp((q - 5.2) / 1.4), sx = back ? lerp(at[0], far[0], back) : lerp(far[0], at[0] - 6, ease(going)), sy = back ? lerp(at[1], far[1], back) : lerp(far[1], at[1], ease(going));
      if (q > 3 && back < 1) face((back ? B.loot : B.squirrel)[(going < 1 || back) && Math.floor(t * 9) % 2 ? 1 : 0], sx, sy, !back, 790);
      if (q < 5.2) put(B.sandwich, 326, 757, 758);
      if (q > 5.4 && q < 9) { guy(4, 338, 757, "left", q < 7.5, q < 6 ? 3 : 0); say(338, 737, q < 7.2 ? "!" : "..."); } else add(759, (c) => blit(c, sitting(4), 332 - vx, 743 - vy));
      put(asleep(5), 560, 698); if (t % 4 < 3) add(9997, (c) => { const k = t % 4; for (let i = 0; i < 3; i++) if (k > i * 0.7) text(c, "Z", 548 + i * 5 - vx, 682 - i * 6 - Math.floor(k * 2) - vy, P.W); });
      // Scav: a couch, a skeleton, and four opinions about the direction
      const s = t % 16, step = s < 8 ? s : 16 - s, cx = 602 - step * 9, moving = s % 2 > 0.5, up = moving ? 5 + (Math.floor(t * 6) & 1) : 1;
      for (const [i, ox, oy] of [[7, -18, 0], [1, 17, 0]]) guy(i, cx + ox, 738 + oy, s < 8 ? "left" : "right", moving);
      add(741, (c) => { shade(c, cx, 744, 20); blit(c, B.couch, cx - 22 - vx, 744 - 34 - up + 15 - vy); });
      for (const [i, ox, oy] of [[3, -16, 9], [8, 14, 9]]) guy(i, cx + ox, 740 + oy, s < 8 ? "left" : "right", moving);
      if (!moving && Math.floor(s / 2) % 3 === 0) say(cx - 18, 716, "?");
      // the professor, late, losing pages
      const arc: number[][] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; arc.push([432 + Math.cos(a) * 66, 716 + Math.sin(a) * 54]); }
      const p = along([[130, 716], ...arc, [740, 716]], 46, 90);
      add(p.y, (c) => { shade(c, p.x, p.y, 8); blit(c, person(6, "right", 0), p.x - 6 - vx, p.y - 21 - vy); blit(c, B.bike, p.x - 8 - vx, p.y - 10 - vy); for (let i = 1; i < 4; i++) { const k = (t * 0.7 + i / 3) % 1; rect(c, p.x - 10 - k * 34 - vx, p.y - 14 + k * 12 + Math.sin(k * 9 + i) * 3 - vy, 3, 2, P.W); } });
      const kid = along([[470, 850], [610, 850], [640, 800], [610, 850], [470, 850]], 24, 60); guy(7, kid.x, kid.y, kid.look, true); face(B.dog[Math.floor(t * 8) % 2], kid.x + (kid.dx > 0 ? 18 : -18), kid.y + 2, kid.dx > 0);
    }
    // Harper
    if (seen(432, 1040, 280)) {
      const p = along([[560, 1042], [300, 1042], [560, 1042]], 15, 60); guy(8, p.x, p.y, p.look, true); // nine books, one trip
      add(p.y + 0.5, (c) => { for (let i = 0; i < 9; i++) { const sway = Math.round(Math.sin(t * 2.4) * i * 0.35); rect(c, p.x - 4 + (p.dx > 0 ? 6 : -6) + sway - vx, p.y - 8 - i * 3 - vy, 9, 3, P.K); rect(c, p.x - 3 + (p.dx > 0 ? 6 : -6) + sway - vx, p.y - 8 - i * 3 - vy, 7, 2, [P.r2, P.blue, P.y2, P.g1, P.M][i % 5]); } });
      add(1041, (c) => blit(c, asleep(3), 350 - vx, 1026 - vy)); if (t % 3 < 2) add(9997, (c) => text(c, "Z", 350 - vx, 1018 - Math.floor((t % 3) * 4) - vy, P.W));
      for (let i = 0; i < 5; i++) { const peck = Math.floor(t * 3 + i * 1.7) % 4 === 0; face(B.pigeon[peck ? 1 : 0], 484 + i * 11 + Math.sin(t * 0.3 + i) * 5, 1052 + (i * 5) % 8, i % 2 === 0); }
      guy(2, 418, 1026, "down"); guy(7, 446, 1024, "down");
    }
    // Rockefeller Chapel
    if (seen(900, 1000, 300)) {
      guy(9, 893, 1026, "down"); guy(10, 907, 1026, "down"); // it is always somebody's wedding
      for (let i = 0; i < 14; i++) { const k = (t * 0.35 + hash(i, 71)) % 1; add(1060, (c) => dot(c, 900 + (hash(i, 72) - 0.5) * 46 + Math.sin(k * 8 + i) * 3 - vx, 996 + k * 32 - vy, i % 2 ? P.W : P.r3)); }
      guy(3, 868, 1040, "right"); guy(1, 934, 1034, "left"); if (t % 5 < 2) say(868, 1020, "!");
      for (let i = 0; i < 4; i++) { const k = (t * 0.16 + i / 4) % 1, x = 975 + Math.sin(k * 7 + i * 2) * 12 + (i - 1.5) * 16, y = (vw < 320 && vh > 480 ? 806 : 852) - k * 30; add(9997, (c) => { rect(c, x - vx, y - vy, 1, 7, P.K); rect(c, x - 3 - vx, y + 6 - vy, 4, 3, P.K); rect(c, x - vx, y - vy, 4, 2, P.K); rect(c, x - 2 - vx, y + 6 - vy, 2, 2, P.y2); }); }
      pace(0, [[1090, 1050], [780, 1050], [1090, 1050]], 20, 200);
    }
    // The Midway
    if (seen(1090, 1230, 420)) {
      const k = (t * 0.42) % 2, a = k < 1 ? k : 2 - k, going = k < 1, fx = lerp(892, 996, a), fy = 1176 - Math.sin(a * Math.PI) * 34;
      guy(2, 884, 1190, "right", false, a < 0.08 ? 3 : 0); guy(5, 1004, 1186, "left", false, a > 0.92 ? 3 : 0);
      add(9000, (c) => { shade(c, fx, 1190, 3); blit(c, B.frisbee, fx - 3 - vx, fy - vy); });
      const dg = clamp(a + (going ? -0.12 : 0.12)); face(B.dog[Math.floor(t * 9) % 2], lerp(898, 988, dg), 1196, going); // believes it is in the game
      // touch football: three a side, and one of them came with the nickname
      const snap = t % 9, run = clamp((snap - 1.6) / 4.2), who = [0, 1, 3, 8, 4];
      for (let i = 0; i < 5; i++) { const side = i < 3 ? -1 : 1, y0 = 1184 + (i % 3) * 24 + (side > 0 ? 10 : 0), x = 1214 + side * 12 + run * (i === 1 ? 62 : 40 + i * 5) + Math.sin(run * 6 + i) * 4, y = y0 + Math.sin(run * 5 + i * 2) * 9; guy(who[i], x, y, run > 0 && run < 1 ? "right" : side < 0 ? "right" : "left", run > 0 && run < 1); if (i === 1) add(y + 1, (c) => blit(c, B.football, x + 3 - vx, y - 11 - vy)); }
      const mx = 1236 + run * 40, my = 1247 + Math.sin(run * 4) * -6, mk = run > 0 && run < 1 ? Math.floor(t * 7) % 2 : Math.floor(t * 2) % 2; add(my, (c) => { shade(c, mx, my, 8); blit(c, beast[mk], mx - 10 - vx, my - 18 - vy); }); if (snap > 6.4 && snap < 8.4) say(mx, my - 20, "!");
      for (const gx of [1128, 1300]) add(1214, (c) => { rect(c, gx - 1 - vx, 1190 - vy, 4, 24, P.K); rect(c, gx - vx, 1190 - vy, 2, 23, P.y2); rect(c, gx - 11 - vx, 1188 - vy, 24, 4, P.K); rect(c, gx - 10 - vx, 1189 - vy, 22, 2, P.y2); for (const s of [-11, 9]) { rect(c, gx + s - vx, 1168 - vy, 4, 21, P.K); rect(c, gx + s + 1 - vx, 1169 - vy, 2, 20, P.y2); } });
      const j = (t * 0.5) % 3; guy(1, 944, j < 1 ? 1262 - Math.sin(j * Math.PI) * 26 : 1262, "down"); add(1265, (c) => { blit(c, pile, 930 - vx, 1255 - vy); if (j > 0.95 && j < 1.6) for (let i = 0; i < 12; i++) { const k = (j - 0.95) / 0.65, a = (i / 12) * 3.14; rect(c, 944 - Math.cos(a) * k * 26 - vx, 1258 - Math.sin(a) * k * 22 + k * k * 10 - vy, 2, 2, LEAF[i % 5]); } });
      put(rug[2], 1096, 1254, 1230); add(1255, (c) => { blit(c, asleep(7), 1084 - vx, 1239 - vy); }); if (t % 3 < 2) add(9997, (c) => text(c, "Z", 1082 - vx, 1232 - Math.floor((t % 3) * 4) - vy, P.W));
      put(rug[1], 1002, 1266, 1200); add(1263, (c) => { blit(c, sitting(6), 989 - vx, 1244 - vy); blit(c, sitting(0), 1003 - vx, 1245 - vy); });
      // kite
      const wx = 856 + Math.sin(t * 0.5) * 8; guy(4, 836, 1260, "right"); add(9500, (c) => { const kx = wx + 62, ky = 1176 + Math.sin(t * 1.3) * 5; for (let i = 0; i < 22; i++) { const u = i / 22; dot(c, lerp(841, kx, u) - vx, lerp(1250, ky + 6, u) + Math.sin(u * 3.14) * 9 - vy, P.W); } for (let j = -7; j < 8; j++) { const hw = Math.round((j < 0 ? (j + 8) / 8 : (8 - j) / 8) * 5); rect(c, kx - hw - 1 - vx, ky + j - vy, hw * 2 + 3, 1, P.K); if (hw) { rect(c, kx - hw - vx, ky + j - vy, hw, 1, P.y2); rect(c, kx - vx, ky + j - vy, hw + 1, 1, P.r2); } } for (let i = 0; i < 4; i++) rect(c, kx - 2 + Math.sin(t * 4 + i) * 2 - vx, ky + 9 + i * 3 - vy, 3, 2, i % 2 ? P.y2 : P.M); });
      pace(8, [[820, 1290], [1140, 1290], [820, 1290]], 34, 60);
    }
    // 57th Street
    if (seen(1380, 150, 320)) {
      add(149, (c) => blit(c, board, 1298 - vx, 92 - vy));
      guy(6, 1296, 172, "up"); if (t % 6 < 2) say(1296, 154, "!"); guy(3, 1274, 170, "right"); guy(2, 1522, 172, "left"); if (t % 9 > 6) say(1522, 153, "...");
      guy(4, 1317, 161, "right"); guy(1, 1352, 155, "down"); face(B.dog[0], 1332, 174, false, 174); guy(7, 1482, 166, "right");
      guy(0, 1416, 155, "up"); guy(10, 1428, 156, "up"); guy(5, 1440, 155, "up"); // the pizza line
      const p = along([[1520, 236], [1240, 236], [1520, 236]], 18, 90); guy(8, p.x, p.y, p.look, true); add(p.y + 0.5, (c) => { rect(c, p.x - 7 - vx, p.y - 11 - vy, 14, 4, P.K); rect(c, p.x - 6 - vx, p.y - 10 - vy, 12, 2, P.l4); });
      for (let i = 0; i < 3; i++) face(B.pigeon[Math.floor(t * 3 + i * 2) % 4 ? 0 : 1], 1384 + i * 9, 171 + (i % 2) * 2, i % 2 === 0);
    }
    const tr = 1500 - ((t * 105 + 1180) % 2300); for (let i = 0; i < 4; i++) { const y = tr + i * 73 + 74; if (seen(1560, y, 80)) add(Math.max(y, 249) + i * 0.1, (c) => blit(c, train[i === 3 ? 0 : 1], 1565 - vx, y - 74 - vy)); }
    for (let i = 0; i < 4; i++) { const r = (t * (34 + i * 3) + i * 460) % 1720, y = i % 2 ? 217 : 194, x = i % 2 ? r - 40 : 1680 - r; if (seen(x, y)) face(cars[i], x, y, !!(i % 2)); const r2 = (t * (30 + i * 4) + i * 400 + 150) % 1600, x2 = i % 2 ? r2 - 40 : 1560 - r2, y2 = i % 2 ? 1100 : 1080; if (seen(x2, y2)) face(cars[(i + 2) % 4], x2, y2, !!(i % 2)); }
    // Promontory Point
    if (vx + vw > 1700) {
      for (let i = 0; i < 6; i++) { const s = boats[i % 4], x = 1800 + ((i * 97 + t * (3 + (i % 3) * 1.4)) % 520), y = [470, 128, 520, 90, 580, 640][i] + Math.round(Math.sin(t * 1.1 + i * 2)); if (seen(x, y)) { put(s, x, y); add(y + 0.5, (c) => { rect(c, x - 14 - vx, y - vy, 26, 1, P.w3); rect(c, x - 20 - vx, y + 2 - vy, 12, 1, P.w3); }); } }
      const bx = 2110 + Math.sin(t * 0.12) * 26, by = 250 + Math.round(Math.sin(t * 1.2)); put(boats[0], bx, by); add(by + 0.5, (c) => { rect(c, bx - 16 - vx, by - vy, 30, 1, P.w3); rect(c, bx - 10 - vx, by + 3 - vy, 16, 1, P.w1); });
      const cx = 2090 + Math.sin(t * 0.1 + 2) * 20, cy = 372 + Math.round(Math.sin(t * 1.3 + 1)); put(boats[1], cx, cy); add(cy + 0.5, (c) => rect(c, cx - 12 - vx, cy - vy, 22, 1, P.w3));
      add(9600, (c) => { for (let i = 0; i < 4; i++) { const a = t * 0.35 + i * 1.6, x = 2030 + Math.cos(a) * (60 + i * 16), y = 220 + Math.sin(a * 1.4) * 26 + i * 22; blit(c, B.gull[Math.floor(t * 4 + i) % 3 ? 1 : 0], x - 5 - vx, y - vy); } });
      // a swimmer, in October
      const sx = 2098 + Math.sin(t * 0.2) * 14, sy = 312; add(sy, (c) => { rect(c, sx - 4 - vx, sy - 6 - vy, 8, 6, P.K); rect(c, sx - 3 - vx, sy - 5 - vy, 6, 2, P.M); rect(c, sx - 3 - vx, sy - 3 - vy, 6, 3, P.skin); rect(c, sx - 9 - vx, sy - vy, 18, 1, P.w3); if (Math.floor(t * 2) % 2) rect(c, sx + 4 - vx, sy - 5 - vy, 5, 2, P.skin); });
      if (toast) for (const [id, dx, dy] of [[1, -34, 4], [7, 30, 2], [2, -22, 18], [9, 22, 17], [10, 4, 25], [6, -46, 14]] as const) guy(id, 2004 + dx, 298 + dy, dy > 10 ? "up" : dx < 0 ? "right" : "left");
      guy(3, 2052, 284, "right"); add(285, (c) => { for (let i = 0; i < 14; i++) dot(c, 2057 + i - vx, 274 - (i >> 1) - vy, P.b0); for (let j = 0; j < 30; j++) if (j % 2) dot(c, 2071 - vx, 268 + j - vy, P.W); }); // fishing
      add(395, (c) => blit(c, sitting(4), 2006 - vx, 379 - vy)); put(B.book, 2012, 392, 396);
      for (const [id, x, y, l] of [[0, 1940, 354, "right"], [5, 1984, 356, "left"], [2, 1962, 342, "down"]] as const) guy(id, x, y, l);
      add(356, (c) => { for (let i = 0; i < 9; i++) { const k = (t * 1.6 + hash(i, 33)) % 1, w = k < 0.4 ? 3 : 2; rect(c, 1957 + i * 1.2 + Math.sin(t * 6 + i) - vx, 353 - k * 13 - vy, w, w, EMBER[Math.floor(k * 3.5)]); } rect(c, 1955 - vx, 353 - vy, 15, 2, P.b0); for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1; rect(c, 1960 + Math.sin(k * 6 + i) * 4 + k * 14 - vx, 338 - k * 44 - vy, 3 - k * 2, 3 - k * 2, P.l3); } });
      const j = along([[1830, 326], [1930, 334], [1830, 326]], 26, 20); guy(8, j.x, j.y, j.look, true);
    }
    // walkers who are only passing through
    pace(5, [[158, 250], [158, 1030], [158, 250]], 26, 300); pace(3, [[709, 260], [709, 1030], [709, 260]], 24, 500); pace(1, [[1174, 1040], [1174, 240], [1174, 1040]], 28, 200); pace(7, [[800, 860], [1170, 860], [800, 860]], 22, 100);
  }

  /** Little moving glints on open water. */
  function water(c: Ctx, t: number, gold: boolean) {
    const x0 = Math.floor(vx / 20), y0 = Math.floor(vy / 12);
    for (let gy = y0; gy <= y0 + vh / 12 + 1; gy++) for (let gx = x0; gx <= x0 + vw / 20 + 1; gx++) {
      const r = hash(gx + 3000, gy); if (r > 0.4) continue;
      const x = gx * 20 + Math.floor(hash(gx, gy + 9) * 14), y = gy * 12 + Math.floor(hash(gx + 5, gy) * 10); if (x < 0 || y < 0 || x + 8 >= W || y >= H) continue;
      const q = T[y * W + x], q2 = T[y * W + x + 8]; if ((q !== LAKE && q !== POND) || q !== q2) continue;
      const k = (t * 0.5 + r * 9) % 1, w = Math.round(Math.sin(k * Math.PI) * (q === LAKE ? 9 : 5)); if (w > 1) { rect(c, x + 4 - w / 2 - vx, y - vy, w, 1, gold && r < 0.2 ? P.y3 : k > 0.35 && k < 0.65 ? P.W : P.w3); if (w > 6) rect(c, x + 3 - vx, y + 2 - vy, 4, 1, P.w3); }
    }
  }

  /* ---------- Ash and the camera ---------- */
  let camX = 0, camY = 0, ready = false, dist = 0, was = "" as string, iris = 9, lastDist = 0, dir: Face = "down", stride = 0, old = 0;
  const shot = (pos: number) => { const i = Math.min(6, Math.floor(pos / 100)), k = clamp((pos - i * 100) / 100); return [0, 1, vw < 320 ? 3 : 2].map((n) => lerp(SHOT[i][n], SHOT[i + 1][n], ease(k))); };

  return (c, raw) => {
    // The first frame after a long build can arrive with a negative clock, so start the day a little later.
    const f: Frame = { ...raw, t: raw.t + 20, dt: Math.max(0, raw.dt), since: Math.max(0, raw.since) };
    now = f.t; vw = f.w; vh = f.h;
    const home = f.phase === "home", phone = f.w < 320, dt = clamp(f.t - old, 0, 0.1) || f.dt; old = f.t;
    // The title screen opens on the bridge, waits a moment, then wanders to the lake and back.
    const from = distAt(100), span = LENGTH - from, u = (Math.max(0, f.t - 26) * 22) % (span * 2), roam = from + (u < span ? u : span * 2 - u);
    dist = home ? roam : distAt(f.pos);
    const at = placeAt(dist), moved = dist - lastDist, going = Math.abs(moved) > 0.01 && Math.abs(moved) < 400; lastDist = dist;
    if (going) { stride += Math.min(3.2, Math.abs(moved)); const s = Math.sign(moved); dir = Math.abs(at.dx) > Math.abs(at.dy) * 0.9 ? (at.dx * s > 0 ? "right" : "left") : at.dy * s > 0 ? "down" : "up"; }
    else if (!home) dir = f.phase === "ask" && f.t % 9 > 7.6 ? (f.t % 18 > 9 ? "left" : "right") : "down";
    if (home !== (was === "home")) { if (was === "home") iris = 0; ready = false; } was = f.phase; iris += f.dt;

    // The part of the window nothing covers
    const p = f.panel, top = phone ? 38 : 4, done = f.phase === "done"; let fx = 0, fw = f.w, fh = f.h - top;
    if (p) { const right = f.w - p.x - p.w; if (done && right > 74) { fx = p.x + p.w; fw = right; } else if (p.y - top > 40) fh = p.y - top; }
    const [up, down, ox] = home ? [40, 30, 0] : shot(f.pos);
    let ax = fx + fw / 2 - clamp(done ? (f.pos >= 690 ? (fw < f.w ? 34 : 0) : ox * 0.5) : ox, -(fw / 2 - 24), fw / 2 - 24), ay = top + (fh >= up + down ? up + (fh - up - down) / 2 : fh - Math.max(9, Math.min(down, fh - up)));
    if (home) ay = p ? (phone ? Math.max(top + 90, p.y - 46) : Math.min(p.y - 22, Math.max(126, p.y * 0.7))) : f.h * 0.6; else if (fw < f.w) ay = f.h * 0.62; else if (done) ay = top + fh - 14;
    let tx = clamp(at.x - ax, 0, Math.max(0, W - f.w)), ty = Math.max(0, at.y - ay);
    if (!ready || f.calm) { camX = tx; camY = ty; ready = true; } else { const k = 1 - Math.exp(-f.dt * 7); camX = lerp(camX, tx, k); camY = lerp(camY, ty, k); const lim = 70; camX = clamp(camX, tx - lim, tx + lim); camY = clamp(camY, ty - lim * 0.6, ty + lim * 0.6); }
    const big = f.phase === "reveal" && f.tier === 100, shake = big && !f.calm && f.since < 0.7 ? Math.round(Math.sin(f.t * 50) * 2 * (0.7 - f.since)) : 0;
    vx = Math.round(camX); vy = Math.round(camY) + shake; toast = done && f.pos >= 690; cheer = (big && f.since > 0.5) || toast ? 1 : 0;

    if (vy + f.h > H) rect(c, 0, H - vy, f.w, f.h, P.g1);
    if (vy < 0) rect(c, 0, 0, f.w, -vy, P.g2);
    const sy = Math.max(0, vy), sh = Math.min(f.h, H - sy); if (sh > 0) c.drawImage(world.ground, vx, sy, f.w, sh, 0, sy - vy, f.w, sh);
    water(c, f.t, !home && f.pos > 620);

    list = [];
    const tall = phone && f.h > 480;
    for (const s of things) { const v = tall && s.slim ? s.slim : s, y = s.y - v.s.h; if (y > vy + vh) continue; if (v.x < vx + vw && v.x + v.s.w > vx && s.y > vy) add(s.y, (q) => q.drawImage(v.s.img, v.x - vx, y - vy)); }
    life(f.t);
    const flying = big && going, wings = big && f.since < 6;
    add(at.y + 0.2, (q) => hero(q, f, at.x, at.y, going, flying, wings));
    list.sort((a, b) => a.y - b.y); for (const i of list) i.go(c);

    // The day gets late on the way to the lake
    const late = home ? 0 : ease((f.pos - 560) / 140); if (late > 0) dusk(c, f, late);
    if (wings) { // the afternoon goes dim for a moment and Ash does not
      const k = ease(f.since / 0.5) * ease((6 - f.since) / 1.2); c.globalAlpha = 0.92 * k; c.globalCompositeOperation = "multiply"; rect(c, 0, 0, f.w, f.h, "#8672b0"); c.globalCompositeOperation = "source-over"; c.globalAlpha = 0.5 * k; blit(c, glow[Math.floor(f.t * 4) % 2], at.x - vx - 130, at.y - vy - 100); c.globalAlpha = 1;
      hero(c, f, at.x, at.y, going, flying, true);
    }
    if (toast) fireworks(c, f);
    leaves(c, f, at.x - vx, at.y - vy);
    if (f.phase === "reveal") verdict(c, f, at.x - vx, at.y - vy, flying);
    if (f.phase === "ask" || f.phase === "reveal") { mini(c, f, at.x, at.y, phone); }
    if (iris < 0.7 && !f.calm) { const r = ease(iris / 0.7) * Math.hypot(f.w, f.h), hx = at.x - vx, hy = at.y - 10 - vy; for (let y = 0; y < f.h; y += 3) { const d = Math.abs(y - hy), k = d < r ? Math.sqrt(r * r - d * d) : 0; rect(c, 0, y, Math.max(0, hx - k), 3, P.K); rect(c, hx + k, y, Math.max(0, f.w - hx - k), 3, P.K); } }
  };

  /** Low sun from the city side: everything goes peach, the lake picks up gold, and the lamps come on. */
  function dusk(c: Ctx, f: Frame, k: number) {
    c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.5 * k; rect(c, 0, 0, f.w, f.h, "#ffd3cf"); c.globalCompositeOperation = "soft-light"; c.globalAlpha = 0.26 * k; rect(c, 0, 0, f.w, f.h, "#e8649c"); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    for (const [x, y] of [[1816, 276], [1912, 278], [1780, 226], [1378, 134], [1460, 134], [1962, 350]]) if (seen(x, y, 30)) { c.globalAlpha = 0.5 * k; c.drawImage(lampGlow.img, x - 24 - vx, y - 24 - vy); c.globalAlpha = 1; }
  }
  /** A perfect run gets a slow display over the lake, launched from a boat nobody will admit to owning. */
  function fireworks(c: Ctx, f: Frame) {
    const S = [[P.y3, P.y2, P.o2], [P.W, P.r3, P.r2], [P.w3, P.w2, P.blue]];
    for (let i = 0; i < 3; i++) { const q = f.t / 3.6 + i / 3, n = Math.floor(q), k = q - n, x = 2064 + hash(n, i + 5) * 74 - vx, y = 236 + hash(n, i + 9) * 60 - vy;
      if (k < 0.25) { const u = k / 0.25; rect(c, x, y + (1 - u) * 60, 1, 4, P.y3); continue; }
      const u = (k - 0.25) / 0.75, r = (1 - (1 - u) ** 3) * 26, col = S[(n + i) % 3];
      for (let a = 0; a < 22; a++) for (let z = 0; z < 3; z++) { const rr = r * (1 - z * 0.3), th = (a / 22) * 6.283 + z * 0.14; if (u > 0.55 && hash(a, z + n) < (u - 0.55) * 2.4) continue; rect(c, x + Math.cos(th) * rr, y + Math.sin(th) * rr + u * u * 9, z ? 1 : 2, z ? 1 : 2, col[u > 0.7 ? Math.min(2, z + 1) : z]); } }
  }
  function hero(c: Ctx, f: Frame, wx: number, wy: number, going: boolean, flying: boolean, wings: boolean) {
    const x = Math.round(wx - vx), y = Math.round(wy - vy), flame = Math.floor(f.t * 6) % 2 === 0;
    let look: AshLook = Math.floor(f.t * 8) % 31 < 1 ? "blink" : "open", face = dir, dy = 0, step: 0 | 1 | 2 | 3 = 0, armsUp = false;
    if (going) { step = (Math.floor(stride / 5) % 4) as 0 | 1 | 2 | 3; dy = step % 2; }
    else if (f.phase === "reveal") {
      face = "down";
      if (f.tier === 0) { look = "sad"; dy = f.since < 0.3 ? 0 : Math.floor(f.t * 2) % 4 === 0 ? -0 : 0; }
      else if ((f.tier ?? 0) >= 30) { look = "happy"; const n = f.tier === 30 ? 1 : f.tier === 60 ? 3 : 99, h = (f.since * 2.6) % 1; if (f.since * 2.6 < n) { dy = Math.round(Math.sin(h * Math.PI) * (f.tier! >= 85 ? 9 : 6)); armsUp = dy > 2; } }
    } else if (f.phase === "ask" && f.clock < 0.2) { dy = Math.floor(f.t * 8) % 2; if (dy) c.globalAlpha = 1; }
    else if (f.phase === "done") { face = "down"; look = f.pos >= 350 ? "happy" : "open"; dy = f.pos >= 350 && Math.floor(f.t * 3) % 3 === 0 ? 2 : 0; }
    if (wings) { dy = Math.round(ease(f.since / 0.5) * ease((6 - f.since) / 0.5) * 20 + Math.sin(f.t * 5) * 2); face = "down"; look = "happy"; armsUp = true; }
    c.globalAlpha = 0.34; rect(c, x - 6, y - 2, 12, 2, "#3a2350"); rect(c, x - 4, y, 8, 1, "#3a2350"); c.globalAlpha = 1;
    if (wings) { const w = fireWings(Math.floor(f.t * 7)); blit(c, w, x - 50, y - 52 - dy); if (flying) for (let i = 0; i < 10; i++) dot(c, x + (hash(i, Math.floor(f.t * 20)) - 0.5) * 18, y - 4 + hash(i, 7) * 8, EMBER[i % 4]); }
    const s = ashFrame(face, look, step, flame, armsUp && face === "down"); blit(c, s, x - 8, y - s.h - dy + 1);
    if (f.phase === "ask" && f.clock < 0.2) { const k = (f.t * 1.4) % 1; rect(c, x + 9, y - 17 + k * 6, 2, 3, P.w3); }
    if (going && !wings && Math.abs(f.target - f.pos) > 12) for (let i = 0; i < 3; i++) { const k = (f.t * 4 + i / 3) % 1; rect(c, x + (dir === "left" ? 7 + k * 7 : dir === "right" ? -9 - k * 7 : (i - 1) * 5), y - 1 - k * 4 + (dir === "down" ? -3 : 0), 2, 2, P.l4); }
  }

  /** Loose leaves, blowing across everything. */
  function leaves(c: Ctx, f: Frame, ax: number, ay: number) {
    const n = Math.round((f.w * f.h) / 5200), burst = f.phase === "reveal" ? f.tier : null;
    for (let i = 0; i < n; i++) {
      const sp = 9 + hash(i, 2) * 9, x = (((hash(i, 1) * 997 + f.t * sp * 1.1 + Math.sin(f.t * 1.4 + i) * 7 - vx) % (f.w + 20)) + f.w + 20) % (f.w + 20) - 10, y = (((hash(i, 3) * 991 + f.t * sp - vy) % (f.h + 20)) + f.h + 20) % (f.h + 20) - 10, k = Math.floor(f.t * 4 + i) % 4;
      rect(c, x, y, k === 1 ? 1 : 3, k === 1 ? 2 : k === 3 ? 1 : 2, LEAF[i % 5]); if (k % 2 === 0) dot(c, x + 3, y - 1, LEAF[i % 5]);
    }
    if (burst === 60 || burst === 85 || burst === 100) {
      const m = burst === 60 ? 26 : burst === 85 ? 60 : 150, life = burst === 60 ? 1.6 : burst === 85 ? 3 : 6;
      for (let i = 0; i < m; i++) { const born = hash(i, 90) * (burst === 60 ? 0.15 : life * 0.55), a = f.since - born; if (a < 0 || a > life) continue;
        const k = a / life, r = burst === 60 ? 10 + ease(k * 1.5) * 44 : 8 + k * (burst === 85 ? 74 : 190), th = hash(i, 91) * 6.283 + (burst === 60 ? 0 : a * (burst === 85 ? 2.6 : 2.1)), x = ax + Math.cos(th) * r, y = ay - 8 + Math.sin(th) * r * 0.5 - (burst === 60 ? Math.sin(k * 3.14) * 18 : k * 60) + (burst === 60 ? k * k * 24 : 0);
        const fl = Math.floor(f.t * 7 + i) % 3; rect(c, x, y, fl === 1 ? 1 : 3, fl === 2 ? 1 : 2, burst === 100 && i % 3 === 0 ? EMBER[i % 4] : LEAF[i % 5]); }
    }
  }
  /** What the answer was worth, acted out. */
  function verdict(c: Ctx, f: Frame, x: number, y: number, flying: boolean) {
    const s = f.since;
    if (f.tier === 0) { // its own weather
      const cy = y - 46 + Math.round(Math.sin(f.t * 1.5)), k = clamp(s / 0.5), cx = Math.round(x + (1 - ease(k)) * 60);
      for (let i = 0; i < 8; i++) { const q = (f.t * 1.5 + hash(i, 50)) % 1; if (k === 1) rect(c, cx - 11 + i * 3, cy + 11 + q * 28, 1, 4, i % 2 ? P.w1 : P.w2); }
      const PUFF = [[-11, 5, 5], [-4, 0, 7], [6, 1, 6], [13, 6, 4], [1, 6, 5]] as const;
      const mass = (dx: number, dy: number, grow: number, col: string) => { for (const [a, b, r] of PUFF) for (let j = -r - 1; j <= r + 1; j++) { const w = Math.floor(Math.sqrt(Math.max(0, (r + grow) ** 2 - j * j))); if (w && b + j + dy <= 9 + (grow > 0 ? 1 : 0)) rect(c, cx + a - w + dx, cy + b + j + dy, w * 2 + 1, 1, col); } };
      mass(0, 0, 1.2, P.K); mass(0, 0, 0.2, P.s1); mass(-1, -1, -1.2, P.s2); mass(-2, -3, -3, "#d9e2e0");
    } else if (f.tier === 10) { if (s > 0.35) bubble(c, x, y - 24, "..."); }
    else if (f.tier === 30) { if (s > 0.25 && s < 3) bubble(c, x, y - 26, "OK"); }
    else if (f.tier === 85) { if (!flying) for (let i = 0; i < 6; i++) { const a = f.t * 1.6 + i * 1.047, r = 20 + Math.min(1, s) * 6, sx = x + Math.cos(a) * r, sy = y - 12 + Math.sin(a) * r * 0.55; rect(c, sx - 1, sy, 3, 1, P.y3); rect(c, sx, sy - 1, 1, 3, P.y2); } }
    else if (f.tier === 100) {
      const r = Math.round(s * 110); if (s < 2.2) for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283; for (const [q, col] of [[0, P.y3], [5, P.y2], [10, "#ff8a2b"], [15, P.r2]] as const) if (r > q) rect(c, x + Math.cos(a) * (r - q), y - 2 + Math.sin(a) * (r - q) * 0.55, 3, 2, col); }
      for (let i = 0; i < 40; i++) { const k = (f.t * 0.9 + hash(i, 60)) % 1, a = hash(i, 61) * 6.283; rect(c, x + Math.cos(a) * 17 * (1 - k * 0.4), y - 1 + Math.sin(a) * 6 - k * 34, k < 0.5 ? 2 : 1, k < 0.5 ? 3 : 2, EMBER[Math.floor(k * 3.9)]); }
    }
  }
  function bubble(c: Ctx, x: number, y: number, s: string) { const w = s === "..." ? 15 : s.length * 4 + 7, a = Math.round(x - w / 2), b = Math.round(y - 12); rect(c, a + 1, b, w - 2, 12, P.K); rect(c, a, b + 1, w, 10, P.K); rect(c, a + 1, b + 1, w - 2, 10, P.W); rect(c, a + (w >> 1) - 1, b + 11, 3, 2, P.K); rect(c, a + (w >> 1), b + 11, 1, 1, P.W); if (s === "...") for (let i = 0; i < 3; i++) rect(c, a + 3 + i * 4, b + 5, 2, 2, P.K); else text(c, s, a + 4, b + 4, P.M); }

  /** The map in the corner, one dot per stop. */
  function mini(c: Ctx, f: Frame, wx: number, wy: number, phone: boolean) {
    const m = world.map, p = f.panel; if (phone || !p) return;
    const beside = f.w - p.x - p.w > m.width + 14, x = f.w - m.width - 9, y = beside ? f.h - m.height - 10 : 24; if (!beside && p.y < 120) return;
    rect(c, x - 3, y - 4, m.width + 6, m.height + 8, P.K); rect(c, x - 4, y - 3, m.width + 8, m.height + 6, P.K); rect(c, x - 2, y - 2, m.width + 4, m.height + 4, P.l4); rect(c, x - 1, y - 1, m.width + 2, m.height + 2, P.K); c.drawImage(m, x, y);
    for (let d = 0; d < LENGTH; d += 60) { const q = placeAt(d); dot(c, x + q.x / 32, y + q.y / 32, d < dist ? P.M : P.W); }
    for (const s of stations) { const q = placeAt(distAt(s.at)), a = Math.round(x + q.x / 32), b = Math.round(y + q.y / 32), done = f.pos >= s.at; rect(c, a - 1, b - 1, 3, 3, P.K); dot(c, a, b, done ? P.y2 : P.W); }
    if (Math.floor(f.t * 2.5) % 4 !== 0) { const a = Math.round(x + wx / 32), b = Math.round(y + wy / 32); rect(c, a - 2, b - 3, 5, 5, P.K); rect(c, a - 1, b - 2, 3, 3, "#ff5a1f"); dot(c, a, b - 1, P.y3); }
  }
}
