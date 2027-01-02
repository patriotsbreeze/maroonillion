import { ash, type AshMood } from "@/pixel/ash";
import { bakeNow, type Bake, baked, clamp, ease, hash, rect, snow, sprite, stamp, dither, type Ctx, type Sprite } from "@/pixel/kit";
import type { Frame } from "../types";
import { block, books, field, line, oval, P, person, text } from "./art";
import { bedrock, MID, ROOMS, SEG, shaft, WAKE, WIDE, type Room } from "./rooms";
import { clouds, SKY, storey, surface, type Surface } from "./surface";

const DECK = 27; // books on top of the cart, where Ash stands

function cartSprite(): Sprite {
  // A two-shelf book truck, the kind that always has one bad wheel.
  return baked(56, 34, (c) => {
    rect(c, 3, 2, 3, 26, P.K0); rect(c, 50, 2, 3, 26, P.K0); rect(c, 4, 2, 1, 25, P.B3); rect(c, 51, 2, 1, 25, P.B3); rect(c, 0, 1, 6, 3, P.K0); rect(c, 1, 2, 4, 1, P.S2); rect(c, 50, 1, 6, 3, P.K0); rect(c, 51, 2, 4, 1, P.S2);
    rect(c, 5, 5, 46, 24, P.K0); rect(c, 6, 6, 44, 21, P.K1);
    books(c, 7, 15, 42, 9, 77); books(c, 7, 26, 30, 8, 31); rect(c, 39, 21, 10, 2, P.M2); rect(c, 38, 23, 11, 3, P.V1); rect(c, 38, 23, 11, 1, P.V2); rect(c, 40, 19, 8, 2, P.L3);
    rect(c, 5, 15, 46, 3, P.M0); rect(c, 5, 15, 46, 1, P.M2); rect(c, 5, 26, 46, 3, P.M0); rect(c, 5, 26, 46, 1, P.M2); rect(c, 4, 4, 48, 3, P.K0); rect(c, 5, 5, 46, 1, P.M2); rect(c, 5, 6, 46, 1, P.M1);
    for (const x of [8, 44]) { rect(c, x, 29, 4, 1, P.B3); rect(c, x - 1, 30, 5, 4, P.K0); rect(c, x, 31, 3, 2, P.L1); }
  });
}
const lantern = () => sprite(["..k..", ".kkk.", "kgGgk", "kGWGk", "kgGgk", ".kkk."], { k: P.K0, g: P.G1, G: P.G2, W: P.G3 });
const squirrel = () => sprite([
  "..kk.........", ".krrk...k.k..", "krRRrk.krkrk.", "krRrrk.krrrrk", "krRrk..krkrrk", ".krrrkkkrrrLk", "..krrkrrrrkk.", "...kkrrrLLrk.", "....krrrLLk..", "....krrrrrk..", "....kkkkkkk..",
], { k: P.K0, r: P.E2, R: P.E3, L: P.L3 });
const cardSprite = (k: number) => baked(5, 4, (c) => { if (k) { rect(c, 1, 0, 2, 4, P.L3); return; } rect(c, 0, 0, 5, 4, P.L4); rect(c, 0, 0, 5, 1, P.M2); rect(c, 1, 2, 3, 1, P.L1); });
const bookSprite = (a: string, b: string) => baked(9, 7, (c) => { rect(c, 0, 0, 9, 7, P.K0); rect(c, 1, 1, 7, 4, a); rect(c, 1, 1, 7, 1, b); rect(c, 1, 5, 7, 1, P.L4); rect(c, 3, 3, 3, 1, P.G2); });
/** Light in flat steps, almost solid in the middle. The streaks are a second sprite that moves over it. */
const BEAM = 72, beamBase = () => baked(BEAM, 96, (c) => {
  field(c, 0, 0, BEAM, 96, (x, y) => { const e = 1 - Math.abs(x - BEAM / 2 + 0.5) / (BEAM / 2); return e > 0.62 ? P.C3 : e > 0.44 ? (dither(x, y, (e - 0.44) / 0.18) ? P.C3 : P.C2) : e > 0.3 ? P.C2 : e > 0.16 ? (dither(x, y, (e - 0.16) / 0.14) ? P.C2 : P.C1) : dither(x, y, e * 5.5) ? P.C1 : ""; });
});
const beamStreaks = () => baked(BEAM, 96, (c) => {
  for (let i = 0; i < 46; i++) { const x = 9 + Math.floor(hash(i, 1) * (BEAM - 18)), e = 1 - Math.abs(x - BEAM / 2) / (BEAM / 2), y = Math.floor(hash(i, 2) * 96), len = 8 + Math.floor(hash(i, 3) * 20); for (let k = 0; k < len; k++) rect(c, x, (y + k) % 96, 1, 1, e > 0.6 ? P.S4 : e > 0.35 ? P.C3 : P.C2); }
});
/** What the beam does to the room around it. */
const haloSprite = () => baked(260, 200, (c) => field(c, 0, 0, 260, 200, (x, y) => (dither(x, y, 0.5 - 0.5 * Math.hypot((x - 130) / 130, (y - 100) / 100)) ? P.C1 : "")));
const parrot = (up: boolean) => sprite(up ? ["k..k....", "gk.gkk..", ".ggggLgy", "..gGGL..", ".gk....."] : ["....kk..", "k.kgggk.", ".kgggLgy", "..gGGL..", ".gkkg..."], { g: P.V2, G: P.V3, k: P.V1, L: P.L3, y: P.G1 });

/** Paints what the first picture needs, with stops in between, and hands over the draw function. */
export function* descentScene(): Bake<(c: Ctx, f: Frame) => void> {
  const late = ([0, 1] as const).map((step) => person({ style: "hood", hat: [P.B3, P.B2], top: [P.B3, P.B2], legs: [P.K2, P.K1], scarf: P.M2, pack: P.G1, step })); yield;
  const beam = beamBase(); yield; const streaks = beamStreaks(); yield; const halo = haloSprite(); yield; const cart = cartSprite(), lamp = lantern(), pal = squirrel(), cards = [cardSprite(0), cardSprite(1)], tomes = [bookSprite(P.M1, P.M2), bookSprite(P.V1, P.V2), bookSprite(P.B2, P.B3), bookSprite(P.E3, P.E4)], birds = [parrot(false), parrot(true)];
  const rooms: (Room | undefined)[] = [], shafts: (Sprite | undefined)[] = []; let rock: Sprite | undefined, sky: Sprite | undefined, up: Surface | undefined, upKey = "";
  // Floors are painted a little at a time, nearest first. A floor that is needed now is finished on the spot.
  const begun: (Bake<Room> | undefined)[] = []; let rockJob: Bake<Sprite> | undefined, skyKey = "";
  const hole = (i: number, r: Room) => (shafts[i] ??= shaft(r.top + (i ? 10 : 2), i + 2));
  const room = (i: number) => (rooms[i] ??= bakeNow((begun[i] ??= ROOMS[i]()))), ground = () => (rock ??= bakeNow((rockJob ??= bedrock())));
  const ahead = (here: number, ms: number) => {
    const stop = performance.now() + ms;
    do {
      let i = here; while (i < 7 && rooms[i]) i++; if (i > 6) for (i = here - 1; i >= 0 && rooms[i]; i--);
      if (i >= 0) { const r = (begun[i] ??= ROOMS[i]()).next(); if (r.done) { rooms[i] = r.value; hole(i, r.value); begun[i] = undefined; } }
      else if (!rock) { const r = (rockJob ??= bedrock()).next(); if (r.done) rock = r.value; }
      else return;
    } while (performance.now() < stop);
  };
  yield; hole(0, (rooms[0] = yield* ROOMS[0]())); yield; // the home screen looks into the first floor
  let sx = 0, lastW = 0, end = 0, roomH = 0, seenHome = false, ay = -1, ride = -1, moved = 0, speed = 0, lastPos = -1, arrived = 0;

  return (c, raw) => {
    const f = raw.t < 0 || raw.dt < 0 ? { ...raw, t: 0, dt: 0 } : raw, { w, h, t } = f, // the very first frame can sit a hair before zero
      wide = w >= 360, cx = Math.floor(w / 2);
    end = clamp(end + (f.phase === "done" ? 1 : -1) * f.dt * 1.5); const home = f.phase === "home", css = w / Math.max(1, innerWidth);
    // The hole stays left of the card. If the card sits in the middle anyway, it gives way a little. Small rounding changes are ignored.
    const side = wide ? Math.max(36, Math.min(Math.round(w * 0.175), f.panel && !home && f.panel.x > 80 ? Math.round(f.panel.x) - 34 : w)) : Math.round(w * 0.27);
    if (w !== lastW || Math.abs(side - sx) > 4) { sx = side; seenHome = seenHome && w === lastW; lastW = w; }
    // Rooms slide sideways so that the part worth seeing falls in the open space next to the card.
    const mid = wide ? sx + 106 : cx - 20, shift = (i: number) => (i < 6 ? 0 : wide ? -Math.round(38 * end) : -26);
    // How tall the Reg may be before it runs into the title.
    const title = (76 + 0.85 * clamp(innerWidth * 0.13, 60, 148) + 62) * css; if (home && f.panel) { roomH = Math.floor((wide ? h - 58 : clamp(f.panel.y - 12, 88, h * 0.72)) - 24 - title); seenHome = true; } else if (!seenHome) roomH = wide ? h - 82 - Math.floor(title) : 150;
    const key = `${w}|${wide}|${sx}|${storey(!wide, roomH)}`;
    if (key !== upKey) {
      upKey = key; up = surface(w, !wide, sx, roomH);
      if (skyKey !== `${w}|${wide}`) { skyKey = `${w}|${wide}`; sky = baked(w, 300, (k) => { const n = SKY.length; SKY.forEach((col, i) => rect(k, 0, Math.round((i * 300) / n), w, Math.ceil(300 / n) + 1, col)); for (let i = 1; i < n; i++) field(k, 0, Math.round((i * 300) / n) - 7, w, 7, (x, y) => (dither(x, y, (y + 1) / 8) ? SKY[i] : "")); clouds(k, w, wide ? 150 : 84, 4); oval(k, w * 0.78, 236, 9, 9, P.G3); }); }
    }
    // Where the cart stops on the screen: above the card on a phone, beside it on a desktop.
    const want = wide ? h - 58 : f.panel ? clamp(f.panel.y - (home ? 12 : 22), 88, h * 0.72) : h * 0.6;
    if (ay < 0) { ay = want; lastPos = f.pos; ride = home ? 0 : 1; }
    ay += (want - ay) * Math.min(1, f.dt * 5); if (Math.abs(want - ay) < 0.5) ay = want;
    ride = clamp(ride + (home ? -1 : 1) * f.dt * 1.7); speed += (Math.abs(f.pos - lastPos) / Math.max(f.dt, 0.001) - speed) * Math.min(1, f.dt * 6); lastPos = f.pos;
    const going = f.pos !== f.target, tier = f.phase === "reveal" ? f.tier : null, s = f.since; if (going) moved = t; else if (t - moved > 9) moved = t - 9;
    const settle = Math.max(0, 1 - (t - moved)), land = f.calm ? 0 : Math.round(Math.sin(settle * 9) * settle * 2);
    const deep = Math.round((f.pos / 100) * SEG), g = Math.round(ay) - deep, party = tier !== null && tier >= 85 && s < 4 ? 1 : 0;

    // Above ground.
    if (g > -20 && up && sky) {
      const hy = g - 27; if (hy > 300) rect(c, 0, 0, w, hy - 299, SKY[0]);
      c.drawImage(sky.img, 0, hy - 300); if (hy < h) rect(c, 0, hy, w, 30, SKY[SKY.length - 1]);
      c.drawImage(up.back.img, 0, g - up.ground - Math.round(deep * 0.12)); 
      c.drawImage(up.front.img, 0, g - up.ground);
      // Somebody late for section, crossing over and over.
      const step = ((t * 13) % (w + 260)) - 40, legs = Math.floor(t * 6) % 2; body(c, late[legs], w - step, g - 7, true);
    }
    // Below ground.
    const strip = (img: Sprite, y: number, dx = 0) => {
      const src = MID - mid - dx;
      if (src >= 0 && src + w <= WIDE) return c.drawImage(img.img, src, 0, w, img.h, 0, y, w, img.h);
      c.drawImage(img.img, -src, y); for (let x = -src; x > 0; x -= 120) c.drawImage(img.img, 0, 0, 120, img.h, x - 120, y, 120, img.h); for (let x = WIDE - src; x < w; x += 120) c.drawImage(img.img, WIDE - 120, 0, 120, img.h, x, y, 120, img.h);
    };
    for (let i = 0; i < 7; i++) {
      const y = g + i * SEG; if (y > h || y + SEG < 0) continue;
      const r = room(i);
      let img = r.img;
      if (i === 6) { const wk = (r as Room & { wake: Sprite[] }).wake; if (f.pos < 700) arrived = 0; else arrived += f.dt; const n = f.pos < 700 ? Math.floor(clamp((f.pos - 610) / 90) * 3) : f.calm ? WAKE - 1 : Math.min(WAKE - 1, 3 + Math.floor(arrived * 2.6)); img = wk[n]; }
      strip(img, y, shift(i));
    }
    const by = g + 7 * SEG; if (by < h) { strip(ground(), by, shift(6)); if (by + 170 < h) rect(c, 0, by + 170, w, h, P.B0); }
    if (g + 5 < h && g > -20 && up) { for (let x = 0; x < w; x++) { rect(c, x, g, 1, 5 + (hash(x >> 2, 9) > 0.5 ? 1 : 0) + (hash(x >> 3, 4) > 0.7 ? 2 : 0), P.S4); } rect(c, 0, g + 5, w, 1, P.S2); }
    for (let i = 0; i < 7; i++) {
      const y = g + i * SEG; if (y > h || y + SEG < 0) continue;
      const r = room(i); c.save(); c.beginPath(); c.rect(0, y - (i ? 10 : 0), w, r.top + (i ? 10 : 0)); c.clip(); c.drawImage(hole(i, r).img, sx - 32, y - (i ? 10 : 0)); c.restore();
      c.save(); c.translate(mid + shift(i), y); r.live?.(c, f, party);
      for (const a of r.actors) { const hop = party ? Math.abs(Math.round(Math.sin(t * 5 + a.k) * 4)) : 0; body(c, party && a.up ? a.up : a.idle, a.x, (a.y ?? SEG - 2) - hop, a.flip, !party && Math.floor(t * 1.1 + a.k * 0.37) % 2 === 1); }
      c.restore();
    }
    // The sign. On a wide screen it is nailed to the shoring, on a phone it stands in the snow.
    if (g > -24 && g < h + 24 && (wide || sx > 60)) { const X = wide ? sx - 16 : 2, Y = wide ? g + 9 : g - 22; if (!wide) { rect(c, X + 14, Y + 11, 2, 11, P.E1); rect(c, X + 1, Y - 2, 29, 2, P.S4); } block(c, X, Y, 32, 11, P.L4, P.L3, P.L1, P.K0); text(c, X + 2, Y + 3, "TO 1942", P.M1); }

    // Rope, cart, Ash.
    const sway = f.calm ? 0 : Math.sin(t * 2.1) * Math.min(3, 0.6 + speed * 0.03) + (tier === 85 || tier === 100 ? Math.sin(t * 5) * Math.max(0, 3 - s) : 0);
    const sag = tier === 0 ? Math.round(ease(s * 2) * 3) : 0, x = Math.round(sx + sway), y = Math.round(ay) + land + (deep > 1819 ? 0 : sag) - 1, pull = g - 74, hook = y - 70, rx = sx;
    if (g > -90) {
      // Three poles and a pulley over the hole.
      if (g < h + 80) { for (const [a, b] of [[-34, -3], [34, 1]] as const) { line(c, rx + a, g + 1, rx + b, pull, P.K0, 4); line(c, rx + a + 1, g + 1, rx + b + 1, pull + 1, P.E3, 2); line(c, rx + a + 1, g, rx + b + 1, pull + 1, P.E4); } rect(c, rx - 36, g - 1, 7, 3, P.S4); rect(c, rx + 32, g - 1, 7, 3, P.S4); rect(c, rx - 5, pull - 3, 11, 3, P.S4); oval(c, rx, pull + 3, 4, 4, P.K0); oval(c, rx, pull + 3, 3, 3, P.B3); rect(c, rx, pull + 3, 1, 1, P.K0); }
    }
    if (tier !== null && tier > 0 && s > 0.25) behind(c, x, y, tier, s, t);
    const ropeTop = Math.max(0, pull + 5); for (let yy = ropeTop; yy < hook; yy++) { const k = (yy - ropeTop) / Math.max(1, hook - ropeTop), X = Math.round(rx + (x - rx) * k); rect(c, X, yy, 2, 1, ((yy + deep) >> 1) % 3 ? P.L3 : P.E3); rect(c, X + 2, yy, 1, 1, P.K1); }
    rect(c, x - 2, hook - 2, 5, 5, P.K0); rect(c, x - 1, hook - 1, 3, 3, P.G2);
    for (const q of [-25, 24]) { line(c, x, hook + 3, x + q, y - 31, P.K1, 2); line(c, x, hook + 3, x + q, y - 31, P.L3); }
    c.drawImage(cart.img, x - 28, y - 33); const lx = x + 27, sw = Math.round(sway * 0.7); c.drawImage(lamp.img, lx - 2 + sw, y - 26); rect(c, lx, y - 30, 1, 4, P.K0);
    if (tier !== 0 || s < 0.3) for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 6 + (i % 2) * 3 + (Math.floor(t * 2 + i) % 3 === 0 ? 1 : 0); rect(c, lx + sw + Math.cos(a) * r, y - 23 + Math.sin(a) * r, 1, 1, i % 2 ? P.G2 : P.G1); }

    const j = ease(ride), bx = Math.round(sx + 47 + (x - 6 - sx - 47) * j), feet = Math.round((g) + (y - DECK - 1 - g) * j - Math.sin(j * Math.PI) * 22);
    let mood: AshMood = ride > 0 && ride < 1 ? "fall" : going && speed > 8 ? "fall" : "idle";
    if (tier === 0 && !going) mood = "sad"; else if (tier !== null && !going && ((tier >= 60 && s < 3.4) || (tier === 30 && s < 1.1))) mood = "happy"; else if (f.phase === "done" && f.pos >= 500 && !going) mood = "happy";
    c.drawImage(pal.img, x + 9, y - DECK - 11 + (mood === "happy" ? -(Math.floor(t * 6) % 2) * 2 : 0)); 
    ash(c, bx, feet + 1 - (tier === 10 && s < 0.35 ? 1 : 0), t, mood);
    if (tier !== null && s > 0.25) effects(c, f, x, y, tier, s);
    // The end: every catalogue card the library ever threw away comes down.
    if (f.phase === "done" && f.pos >= 700) for (let i = 0; i < 40; i++) { const k = (t * (0.07 + hash(i, 1) * 0.05) + hash(i, 2)) % 1, yy = k * (y + 8), xx = hash(i, 3) * w + Math.sin(t * 1.4 + i) * 7; if (f.since * 60 > yy) c.drawImage(cards[Math.floor(t * 2.4 + i) % 3 === 0 ? 1 : 0].img, Math.round(xx), Math.round(yy)); }
    if (going && !f.calm && speed > 20) for (let i = 0; i < 12; i++) { const k = (t * 2.2 + hash(i, 6)) % 1; rect(c, sx - 26 + hash(i, 5) * 52, y + 14 - k * 96, 1, 4 + (i % 3) * 2, i % 2 ? P.L2 : P.L4); }

    if (g > 0) {
      c.save(); c.beginPath(); c.rect(0, 0, w, g); c.clip(); snow(c, f.calm ? t * 0.4 : t, w, Math.max(60, g), 0.55); c.restore();
      // Monk parakeets. They really do live here.
      for (let i = 0; i < 3; i++) { const k = ((t * 0.045 + i * 0.05) % 1.25) * (w + 60) - 30, yy = g - (wide ? 128 : 158) + i * 7 + Math.sin(t * 2 + i) * 3; if (k < w + 20) c.drawImage(birds[Math.floor(t * 7 + i) % 2].img, Math.round(k), Math.round(yy)); }
    }
    if (t > 0.3) ahead(Math.min(6, Math.floor(f.pos / 100)), going ? 8 : 4);
  };

  function body(c: Ctx, s: Sprite, x: number, y: number, flip = false, breathe = false) {
    if (!breathe) return stamp(c, s, x, y, flip);
    // Shoulders sink a pixel, feet stay.
    const dx = Math.round(x - s.w / 2), dy = Math.round(y - s.h), cut = 33; c.save(); c.translate(flip ? dx + s.w : dx, dy); if (flip) c.scale(-1, 1); c.drawImage(s.img, 0, cut, s.w, s.h - cut, 0, cut, s.w, s.h - cut); c.drawImage(s.img, 0, 0, s.w, cut - 1, 0, 1, s.w, cut - 1); c.restore();
  }

  function effects(c: Ctx, f: Frame, x: number, y: number, tier: number, s: number) {
    const q = s - 0.25, top = y - DECK;
    // The squirrel is also the judge.
    const say = String(tier), z = tier === 100 ? 2 : 1, W = (say.length * 4 + 5) * z - z + 1, Hh = 5 * z + 4, rise = Math.round(ease(q * 3) * (z > 1 ? 9 : 13)), X = Math.round(x + (z > 1 ? 27 : 16) - W / 2), Y = top - 3 - Hh - rise;
    if (rise > 4) { rect(c, x + 16, Y + Hh, z, 8, P.E3); if (z > 1) block(c, X, Y, W, Hh, P.M2, P.M1, P.M0, P.K0); else block(c, X, Y, W, Hh, P.S4, P.L4, P.L2, P.K0); text(c, X + 1 + 2 * z, Y + 2, say, z > 1 ? P.G2 : tier ? P.M1 : P.L0, z); }
    if (tier === 0) {
      // One book leaves. Dust follows.
      const d = Math.min(q, 1.1), bx = x - 26 - d * 12, byy = top + 8 + d * d * 70; if (d < 1.1) c.drawImage(tomes[0].img, Math.round(bx), Math.round(byy)); else for (let i = 0; i < 4; i++) rect(c, bx + i * 3, y + 1 - ((q * 5 + i) % 3), 2, 1, P.L1);
      for (let i = 0; i < 5; i++) { const k = (q * 0.5 + i * 0.2) % 1; rect(c, x - 20 + i * 10, y - 60 + k * 26, 1, 1, P.L1); }
      return;
    }
    if (tier === 10) { const n = Math.min(3, Math.floor(q * 2.5)); if (n) { const px0 = x - 32, py = top - 36; rect(c, px0 - 1, py, 17, 9, P.K0); rect(c, px0, py - 1, 15, 11, P.K0); rect(c, px0, py, 15, 9, P.S4); rect(c, px0 + 9, py + 9, 3, 2, P.S4); for (let i = 0; i < n; i++) rect(c, px0 + 3 + i * 4, py + 4, 2, 2, P.K0); } }
    if (tier === 100) for (let i = 0; i < 6; i++) { const an = f.t * 1.4 + (i * Math.PI) / 3, R = Math.min(40, q * 46), yy = Math.sin(an); if (yy > -0.1) c.drawImage(tomes[i % 4].img, Math.round(x - 10 + Math.cos(an) * R), Math.round(top - 12 + yy * R * 0.4)); }
  }

  function behind(c: Ctx, x: number, y: number, tier: number, s: number, t: number) {
    const q = s - 0.25, top = y - DECK, n = tier === 10 ? 0 : tier === 30 ? 5 : tier === 60 ? 16 : tier === 85 ? 34 : 60, big = tier === 100;
    if (big) {
      // Something far below noticed. A column of light climbs the shaft, stays, and thins out. No flashing.
      const rise = ease(q * 1.6), thin = clamp((q - 3.4) / 1.8), hgt = Math.round((y + 100) * rise), wd = Math.round(BEAM * (1 - thin)), X = Math.round(x - BEAM / 2);
      if (rise > 0.5 && thin < 0.6) c.drawImage(halo.img, x - 130, top - 110);
      if (wd > 1) { c.save(); c.beginPath(); c.rect(Math.round(x - wd / 2), y + 100 - hgt, wd, hgt); c.clip(); for (let yy = 0; yy < y + 100; yy += 96) c.drawImage(beam.img, X, yy); for (let yy = -(Math.round(t * 52) % 96); yy < y + 100; yy += 96) c.drawImage(streaks.img, X, yy); c.restore(); }
      // One ring goes out through the shelves.
      const ring = (q - 0.35) / 1.3; if (ring > 0 && ring < 1) for (let i = 0; i < 72; i++) { const an = (i / 72) * Math.PI * 2, R = 30 + ease(ring) * 190; if (hash(i, 3) > ring * 0.8) rect(c, x + Math.cos(an) * R, top - 12 + Math.sin(an) * R * 0.7, 2, 2, i % 3 ? P.C2 : P.C3); }
      for (let i = 0; i < 6; i++) { const an = t * 1.4 + (i * Math.PI) / 3, R = Math.min(40, q * 46), yy = Math.sin(an); if (yy <= -0.1) c.drawImage(tomes[i % 4].img, Math.round(x - 10 + Math.cos(an) * R), Math.round(top - 12 + yy * R * 0.4)); }
      for (let i = 0; i < 14; i++) { const k = (q - hash(i, 4) * 0.5) / 1.8; if (k <= 0 || k >= 1) continue; const an = (i / 14) * Math.PI * 2 + 0.2, R = 26 + ease(k) * (50 + hash(i, 5) * 40), z = k < 0.5 ? 2 : 1, X = Math.round(x + Math.cos(an) * R), Y = Math.round(top - 12 + Math.sin(an) * R); rect(c, X - z, Y, z * 2 + 1, 1, P.G2); rect(c, X, Y - z, 1, z * 2 + 1, P.G2); rect(c, X, Y, 1, 1, P.G3); }
    }
    // Catalogue cards. The library threw them out in the wrong decade.
    for (let i = 0; i < n; i++) {
      const v = hash(i, tier), born = hash(i, 7) * (big ? 1.4 : 0.5), k = q - born; if (k < 0 || k > 3.6) continue;
      const vx = (v < 0.5 ? -1 : 1) * (14 + Math.abs(v - 0.5) * (big ? 190 : 110)), vy = -(66 + hash(i, 8) * (big ? 100 : 60)), fall = Math.max(0, k - 0.6);
      const px = x + vx * Math.min(k, 1.3) + Math.sin(k * 5 + i) * 5, py = top + vy * Math.min(k, 0.6) * 1.35 + fall * (26 + hash(i, 9) * 14); if (py > y + 30) continue;
      c.drawImage(cards[Math.floor(k * 6 + i) % 3 === 0 ? 1 : 0].img, Math.round(px), Math.round(py));
    }
  }
}
