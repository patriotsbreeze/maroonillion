import { hash, mix, type Ctx, type Sprite } from "@/pixel/kit";
import { bigAsh } from "./cast";
import { dots, grain, line, mid, oval, P, poly, r, text } from "./draw";
import { person, squirrel } from "./people";

/** The first floor of the Reg, outside the elevator. The home screen. */
const DW = 112, UPH = 420;
const slits = (cx: number) => [cx - 119, cx - 153, cx - 187];
export function makeHall() {
  let key = "", wall: Sprite | null = null, DH = 124;
  const nap = person({ coat: "green", hat: "beanie", hatTone: "maroon", scarf: P.yellow, asleep: true }), sq = squirrel();
  const build = (w: number, h: number, cx: number): Sprite => {
    const img = document.createElement("canvas"); img.width = w; img.height = UPH + h; const c = img.getContext("2d")!;
    // Corduroy concrete, lit by the lantern: four flat tones stepping away from the doors.
    const TONE = [[P.sand, P.stone3, P.stone2], [P.stone3, P.stone2, P.stone1], [P.stone2, P.stone1, mix(P.stone1, P.plum, 0.4)], [P.stone1, mix(P.stone1, P.plum, 0.45), P.plum]];
    const level = (x: number, y: number) => { const d = Math.hypot((x - cx) / 215, (y - (UPH - 74)) / 150); return d < 0.52 ? 0 : d < 0.86 ? 1 : d < 1.2 ? 2 : 3; };
    const seams = [UPH - 332, UPH - 268, UPH - 204, UPH - 140, UPH - 76];
    for (let x = ((cx % 6) + 6) % 6 - 6; x < w; x += 6) for (let y = 0, k = level(x, Math.floor(hash(x, 7) * 4) * 2); y < UPH;) {
      let e = y + 2, m = k; while (e < UPH && (m = level(x, e + Math.floor(hash(x, 7) * 4) * 2)) === k) e += 2;
      const n = TONE[k]; r(c, x, y, 6, e - y, n[1]); r(c, x, y, 1, e - y, n[2]); r(c, x + 1, y, 1, e - y, n[0]); y = e; k = m;
    }
    // Pour lines, chipped here and there, and damp under the sills.
    for (const y of seams) for (let x = ((cx % 6) + 6) % 6 - 6; x < w; x += 6) { const n = TONE[level(x, y)]; r(c, x, y, 6, 1, n[2]); if (hash(Math.floor(x / 36), y) > 0.7) r(c, x + 1, y + 1, 2, 2 + hash(x, y) * 7, n[0]); }
    for (const x of slits(cx)) for (let i = 0; i < 6; i++) r(c, x + i * 3, UPH - 70, 1, 6 + hash(i, x) * 20, P.stone1);
    for (const y of [UPH - 172]) for (let x = 0; x < w; x += 6) { const n = TONE[level(x, y)]; r(c, x, y, 6, 5, n[0]); r(c, x, y - 1, 6, 1, P.plum); r(c, x, y + 5, 6, 1, n[2]); }
    // Smooth limestone surround.
    const a = cx - DW / 2 - 17, W = DW + 34, top = UPH - DH - 26; r(c, a - 1, top - 1, W + 2, DH + 27, P.ink); r(c, a, top, W, DH + 26, P.sand);
    for (let j = 0; j < 7; j++) for (const s of [a, cx + DW / 2 + 1]) { const y = top + 26 + j * 18; r(c, s, y, 16, 1, P.tan); r(c, s, y + 1, 16, 1, P.cream); if (hash(j, s) > 0.5) r(c, s + 3, y + 6, 7, 2, P.tan); if (hash(j, s + 2) > 0.6) r(c, s + 6, y + 11, 6, 1, P.cream); }
    r(c, a, top, W, 2, P.cream); r(c, a, top + 24, W, 2, P.tan); for (const x of [a + 34, a + W - 35]) r(c, x, top + 2, 1, 22, P.tan);
    for (const [q, x] of [["THE", a + 17], ["REG", a + W - 17]] as const) { mid(c, q, x + 1, top + 9, P.cream); mid(c, q, x, top + 8, P.brass0); } r(c, a + W - 2, top, 2, DH + 26, P.tan);
    // Doors, shut.
    const X = cx - DW / 2, Y = UPH - DH; r(c, X - 1, Y - 1, DW + 2, DH + 1, P.ink); const tone = [P.steel2, P.steel3, P.steel4, P.steel5, P.steel4, P.steel3, P.steel2];
    for (const s of [0, 1]) { const ox = X + s * (DW / 2); for (let i = 0; i < 7; i++) r(c, ox + i * 8, Y, 8, DH, tone[(i + s * 2) % 7]); for (let i = 1; i < 7; i++) dots(c, ox + i * 8 - 3, Y, 6, DH, tone[(i + s * 2) % 7], (x) => x / 6); }
    for (let i = 0; i < 80; i++) r(c, X + Math.floor(hash(i, 11) * DW), Y + Math.floor(hash(i, 12) * (DH - 22)), 1, 5 + Math.floor(hash(i, 13) * 14), hash(i, 14) > 0.5 ? P.steel2 : P.steel4);
    r(c, X, Y, DW, 2, P.steel1); r(c, X, UPH - 14, DW, 14, P.steel2); r(c, X, UPH - 14, DW, 1, P.steel5); r(c, cx - 1, Y, 2, DH, P.ink); r(c, cx + 1, Y, 1, DH, P.steel5);
    r(c, X + 6, Y + 40, 43, 30, P.tan); r(c, X + 5, Y + 39, 43, 30, P.cream); r(c, X + 22, Y + 36, 9, 5, P.yellow); mid(c, "NOT OUT", X + 27, Y + 43, P.maroon); mid(c, "OF ORDER", X + 27, Y + 50, P.maroon); mid(c, "(SLOW)", X + 27, Y + 60, P.ink);
    // Lantern housing.
    r(c, cx - 23, top + 5, 46, 15, P.ink); r(c, cx - 22, top + 6, 44, 13, P.brass1); r(c, cx - 22, top + 6, 44, 1, P.brass3); r(c, cx - 8, top + 8, 17, 9, P.ink);
    // Floor.
    r(c, 0, UPH, w, h, P.stone3); r(c, 0, UPH, w, 1, P.ink); r(c, 0, UPH + 1, w, 3, P.stone1); for (let i = -14; i < 15; i++) line(c, cx + i * 32, UPH + 4, cx + i * 78, UPH + 120, P.stone2); for (const y of [12, 26, 48, 84, 130]) r(c, 0, UPH + y, w, 1, P.stone2);
    for (const [rx, ry, col] of [[96, 34, mix(P.stone3, P.sand, 0.5)], [74, 26, P.sand], [48, 17, mix(P.sand, P.cream, 0.6)]] as const) for (let y = 0; y < ry; y++) { const e = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2)); r(c, cx - e, UPH + 4 + y, e * 2, 1, col); }
    // Boot prints, melted.
    for (let i = 0; i < 9; i++) { const x = cx - 150 + i * 19, y = UPH + 30 - i * 2 + (i % 2) * 5; oval(c, x, y, 4, 1.6, P.blue3); r(c, x - 2, y - 1, 3, 1, P.ice); }
    // Arrow-slit windows. Architecture for people who are meant to be reading.
    for (const x of slits(cx)) { r(c, x - 3, UPH - 158, 22, 84, P.ink); r(c, x - 2, UPH - 157, 20, 82, P.sand); r(c, x, UPH - 154, 16, 77, P.blue2); dots(c, x, UPH - 154, 16, 40, P.blue1, (_, y) => 1 - y / 40); dots(c, x, UPH - 110, 16, 33, P.blue3, (_, y) => y / 33); { const v = Math.floor(hash(x, 3) * 3), b = x + [3, 10, 6][v], e = UPH - [122, 134, 108][v], d = b > x + 7 ? -1 : 1, tip = (q: number) => Math.max(x, Math.min(x + 15, q)); r(c, b, e, 2, UPH - 80 - e, P.plum); line(c, b, e + 14, tip(b + d * 9), e, P.plum); line(c, b, e + 8, tip(b - d * 4), e - 4, P.plum); line(c, tip(b + d * 5), e + 6, tip(b + d * 11), e + 9, P.plum); } oval(c, x + 6, UPH - 78, 10, 5, P.white); r(c, x, UPH - 77, 16, 2, P.white); r(c, x - 4, UPH - 75, 24, 4, P.cream); r(c, x - 4, UPH - 71, 24, 1, P.stone1); }
    // Directory.
    { const x = Math.min(cx + 98, w - 124), y = UPH - 160; if (x >= cx + 78) { r(c, x - 1, y - 1, 116, 56, P.ink); r(c, x, y, 114, 54, P.maroon); r(c, x, y, 114, 1, P.red); r(c, x, y + 1, 1, 53, P.red); r(c, x + 112, y, 2, 54, P.wine); text(c, "DIRECTORY", x + 6, y + 6, P.brass3); r(c, x + 6, y + 13, 102, 1, P.brass2);
      [["2-5", "READING"], ["1", "THINKING ABOUT IT"], ["A", "GROUP PANIC"], ["B", "SHELVES"], ["?", "ASK NO ONE"]].forEach(([a, b], i) => { text(c, a, x + 6, y + 17 + i * 7, P.brass3); text(c, b, x + 26, y + 17 + i * 7, P.cream); }); } }
    // Left: bench, sleeper, bag. Further left: a plant with a lawyer.
    const b = a - 74; r(c, b - 4, UPH + 6, 64, 3, P.stone1);
    c.drawImage(nap.img, b + 8, UPH - 43); grain(c, b, UPH - 12, 58, 7, P.wood3, P.wood2, P.wood4, 5, false); r(c, b, UPH - 13, 58, 1, P.wood4); r(c, b, UPH - 5, 58, 1, P.ink); for (const x of [4, 50]) r(c, b + x, UPH - 5, 4, 12, P.steel0);
    r(c, b + 15, UPH - 6, 4, 12, P.steel0); r(c, b + 22, UPH - 6, 4, 12, P.steel0); r(c, b + 14, UPH + 4, 6, 3, P.ink); r(c, b + 22, UPH + 4, 6, 3, P.ink); oval(c, b + 46, UPH - 21, 9, 9, P.ink); r(c, b + 37, UPH - 21, 18, 9, P.ink); oval(c, b + 46, UPH - 21, 8, 8, P.blue1); r(c, b + 38, UPH - 21, 16, 8, P.blue1); r(c, b + 39, UPH - 23, 2, 9, P.blue2); r(c, b + 41, UPH - 20, 10, 6, P.navy); r(c, b + 41, UPH - 20, 10, 1, P.blue3); r(c, b + 44, UPH - 32, 4, 3, P.ink); r(c, b + 41, UPH - 25, 11, 1, P.navy); r(c, b + 50, UPH - 18, 2, 5, P.yellow);
    const p = b - 32; r(c, p, UPH - 14, 20, 20, P.ink); r(c, p + 1, UPH - 13, 18, 18, P.maroon); r(c, p + 1, UPH - 13, 4, 18, P.red); r(c, p, UPH - 15, 20, 4, P.wine); 
    // Upright blades with a pale edge. Survives anything, being plastic.
    for (const [dx, tip, h2, ww, lean] of [[2, -9, 34, 5, 0], [17, 9, 31, 5, 0], [6, -4, 50, 6, 0], [14, 5, 45, 6, 0], [10, 1, 58, 7, 0], [4, -3, 24, 5, 0], [15, 3, 22, 5, 0]] as const) {
      const bx = p + dx, by = UPH - 14, tx = p + 10 + tip + (dx - 10) + lean, ty = by - h2; poly(c, [[bx - ww / 2 - 1, by], [tx - ww / 2 - 1, ty + h2 * 0.35], [tx, ty - 2], [tx + ww / 2 + 1, ty + h2 * 0.35], [bx + ww / 2 + 1, by]], P.green0); poly(c, [[bx - ww / 2, by], [tx - ww / 2, ty + h2 * 0.35], [tx, ty], [tx + 1, ty + h2 * 0.35], [bx + 1, by]], P.green2); poly(c, [[bx - ww / 2 + 1, by], [tx - ww / 2 + 1, ty + h2 * 0.35], [tx, ty + 3], [tx + ww / 2 - 1, ty + h2 * 0.35], [bx + ww / 2 - 1, by]], P.green1); for (let y = ty + 9; y < by - 2; y += 6) r(c, Math.round(tx + (bx - tx) * ((y - ty) / h2)) - 1, y, 3, 1, P.green0);
    }
    r(c, p - 6, UPH - 6, 32, 9, P.cream); text(c, "PLASTIC", p - 4, UPH - 4, P.ink);
    // Right: book return, half eaten.
    const q = w > 400 ? p - 62 : a + W + 10; r(c, q, UPH - 62, 46, 68, P.ink); grain(c, q + 1, UPH - 61, 44, 66, P.wood2, P.wood1, P.wood3, 9); r(c, q + 1, UPH - 61, 44, 2, P.wood4); r(c, q + 1, UPH - 61, 2, 66, P.wood3); r(c, q + 6, UPH - 40, 34, 12, P.ink); r(c, q + 6, UPH - 28, 34, 2, P.steel4); r(c, q + 14, UPH - 43, 13, 15, P.maroon); r(c, q + 14, UPH - 43, 2, 15, P.red); r(c, q + 27, UPH - 42, 2, 13, P.cream); mid(c, "RETURNS", q + 23, UPH - 54, P.cream); mid(c, "NO REGRETS", q + 23.5, UPH - 20, P.wood4);
    return { img, w, h: UPH + h };
  };
  return (c: Ctx, t: number, w: number, h: number, cx: number, fy: number, short: boolean) => {
    DH = short ? 100 : 124; const k = `${w}|${h}|${cx}|${DH}`; if (k !== key || !wall) { key = k; wall = build(w, h, cx); }
    c.drawImage(wall.img, 0, fy - UPH);
    // Whatever is passing behind the doors shines through the gap. One of them should not be down there.
    const order = ["1", "?", "?", "V", "B", "A", "X", "1", "A", "B"], n = Math.floor(t * 0.55) % order.length, at = order[n], odd = at === "?", ph = (t * 0.55) % 1, tone = { B: P.green2, A: P.steel5, X: P.orange, 1: P.ice, V: P.blue3, "?": P.yellow }[at]!;
    if (odd || (ph > 0.12 && ph < 0.88)) {
      const k = (t * 0.55) % order.length, gap = odd ? Math.round(5 * Math.min(1, (k - 1) * 4, (3 - k) * 4)) : 0, y0 = fy - DH + 2;
      if (gap) { r(c, cx - gap - 2, y0, gap * 2 + 4, DH - 2, P.ink); r(c, cx - gap - 1, y0, gap * 2 + 2, DH - 2, P.orange); r(c, cx - gap, y0, gap * 2, DH - 2, P.yellow); r(c, cx - gap + 2, y0, gap * 2 - 4, DH - 2, P.white); } else r(c, cx - 1, y0, 2, DH - 2, tone);
      c.fillStyle = odd ? P.brass3 : tone; for (let y = 0; y < (odd ? 40 : 22); y++) { c.globalAlpha = odd ? (y < 12 ? 0.9 : y < 26 ? 0.7 : 0.45) : y < 8 ? 0.6 : y < 16 ? 0.4 : 0.22; const e = 2 + gap + Math.round(y * (odd ? 1.5 : 0.6)); c.fillRect(cx - e, fy + 1 + y, e * 2, 1); } c.globalAlpha = 1;
      // Light catching the stone either side.
      if (gap > 3) for (const s of [-1, 1]) { r(c, cx + s * (DW / 2 + 1) - (s < 0 ? 1 : 0), fy - DH, 1, DH, P.brass3); }
    }
    for (const x of slits(cx)) for (let i = 0; i < 9; i++) r(c, x + (hash(i, x) * 15 + t * 2) % 15, fy - 153 + ((hash(i, 6) * 72 + t * (7 + hash(i, 8) * 7)) % 72), 1, 1, P.white);
    // The lantern has seen the car. The car has not seen you.
    const top = fy - DH - 26; mid(c, at, cx + 0.5, top + 10, P.orange);
    const going = n < 2 || n > 7; for (const s of [-1, 1]) { const lit = (s > 0) === going, x = cx + s * 15; for (let i = 0; i < 4; i++) r(c, x - i, top + 12 + (s > 0 ? 3 - i : i) - 1, i * 2 + 1, 1, lit ? P.yellow : P.brass0); }
    // Shadow, then Ash, then the usual visitor.
    dots(c, cx - 20, fy + 24, 40, 6, P.stone1, (x, y) => (Math.hypot((x - 20) / 20, (y - 3) / 3) < 1 ? 0.7 : 0));
    const away = t % 11 > 7.5, look = away ? "side" : Math.floor(t * 10) % 41 < 2 ? "blink" : "open"; bigAsh(c, cx - 2, fy + 28, { back: away, look, flame: Math.floor(t * 5) % 2, wing: 0, step: t % 6 > 5 ? Math.floor(t * 5) % 3 : 0 });
    // Comes in from the left, inspects the bench, reconsiders.
    const s = (t + 4) % 21, far = cx - 86; if (s < 13) { const go = s < 5, wait = s < 8, x = go ? -20 + (far + 20) * (s / 5) : wait ? far : far - (far + 20) * ((s - 8) / 5), hop = wait && !go ? 0 : Math.abs(Math.sin(s * 9)) * 4, y = Math.round(fy + 14 - hop); if (wait) c.drawImage(sq.img, Math.round(x) - 15, y); else { c.save(); c.translate(Math.round(x) + 15, y); c.scale(-1, 1); c.drawImage(sq.img, 0, 0); c.restore(); } }
    const z = (t * 0.4) % 1, a = cx - DW / 2 - 17 - 74; if (z < 0.85) text(c, "Z", a + 30 + z * 8, fy - 44 - z * 14, P.cream);
  };
}
