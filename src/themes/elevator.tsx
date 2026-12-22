import "./elevator.css";
import { clamp, dither, ease, hash, lerp, type Ctx, type Sprite } from "@/pixel/kit";
import type { Frame, Theme } from "./types";
import { beams, bell as makeBell, buildLeaves, buildWall, buttonAt, BUTTONS, HALF, JAMB, PLATE, plateTop, slitSprite, spillSprite, UP } from "./elevator/car";
import { bigAsh, makeCast, type Look, type Who } from "./elevator/cast";
import { line, mid, P, r, wide } from "./elevator/draw";
import { makeFloors, STEP, VH, VW } from "./elevator/floors";
import { makeHall } from "./elevator/hall";
import { Slip } from "./elevator/Slip";

/** What they have to say about an answer everybody gave. */
const DRY: Record<Who, string> = { squirrel: "HEARD IT.", books: "SEEN IT.", prof: "HM. STANDARD.", coat: "KNOWN RESULT." };
const TALL: Record<Who, number> = { squirrel: 48, books: 104, prof: 92, coat: 98 };
const AJAR = 0.34;
/** Who rides along on each floor. */
const RIDERS: Who[][] = [["squirrel"], ["books"], ["books"], ["prof"], ["prof"], ["squirrel"], ["coat"], []];

function scene() {
  const { floors, slabs } = makeFloors(), leaves = buildLeaves(), cast = makeCast(), bell = makeBell(), hall = makeHall();
  const spills = floors.map((f) => spillSprite(f.spill)), slits = floors.map((f) => slitSprite(f.spill));
  let key = "", wall: Sprite | null = null, fan: (Sprite | undefined)[] = [], fanKey = "";
  let phase = "", index = -1, view = 0, from = 0, to = 0, open = 0, landed = 0, fy = 0, riders: Who[] = [], leaving: Who[] = [], entering: Who[] = [], needle = 0;
  const at = (score: number) => Math.min(7, Math.floor(score / 100));

  const shade = (c: Ctx, x: number, y: number, rx: number) => { c.fillStyle = P.ink; for (let j = -2; j <= 2; j++) { const e = Math.floor(rx * Math.sqrt(1 - (j / 3) ** 2)); for (let i = -e; i <= e; i++) if (dither(Math.round(x) + i, Math.round(y) + j, 0.6)) c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } };
  const rider = (c: Ctx, who: Who, x: number, foot: number, t: number, walk: boolean, awake = false) => {
    const st = walk ? [1, 0, 2, 0][Math.floor(t * 7) % 4] : 0, s = who === "squirrel" ? cast.squirrel[walk ? Math.floor(t * 9) % 2 : Math.floor(t * 1.5) % 2] : cast[who][st];
    const nod = who === "prof" && !walk && !awake ? Math.round(Math.sin(t * 1.1) * 1.2 + 0.4) : who === "books" && !walk ? 0 : walk && st ? 1 : 0;
    shade(c, x, foot, who === "squirrel" ? 14 : 18); c.drawImage(s.img, Math.round(x - s.w / 2), Math.round(foot - s.h + 1 + Math.max(0, nod)), s.w, s.h - Math.max(0, nod));
    if (who === "prof" && !walk && !awake) for (let i = 0; i < 2; i++) { const k = (t * 0.35 + i * 0.5) % 1; if (k < 0.85) mid(c, "Z", x + 20 + k * 8, foot - 84 - k * 16, P.cream, k > 0.4 ? 2 : 1); }
    if (who === "squirrel" && !walk) c.drawImage(cast.nut.img, Math.round(x + 9), Math.round(foot - 22 - (Math.floor(t * 1.5) % 2)));
  };

  return (c: Ctx, f: Frame) => {
    const { w, h, panel, calm } = f, t = Math.max(0, f.t); // the first frame can arrive a hair before zero
    // Where the doors go: beside the card when there is room, above it when there is not.
    const beside = !!panel && panel.x > w * 0.42, room = beside ? panel.x - 4 : w, plate = room >= HALF * 2 + JAMB * 2 + PLATE + 2;
    let cx = plate ? Math.floor((room - (VW + JAMB * 2 + PLATE)) / 2) + PLATE + JAMB + HALF : Math.floor(room / 2);
    const goal = beside || !panel ? h - 48 : Math.round(clamp(panel.y - 28, 60, h - 48));

    if (f.phase === "home") {
      const homeBeside = !!panel && panel.x > w * 0.5; cx = Math.floor(w / 2);
      hall(c, t, w, h, cx, homeBeside ? h - (h < 262 ? 40 : 46) : goal, homeBeside ? h < 262 : goal < 226); phase = "home"; index = -1; view = from = to = 0; open = 0; riders = [...RIDERS[0]]; leaving = []; entering = []; needle = 0; return;
    }

    // State changes.
    if (f.phase !== phase || f.index !== index) {
      if (!phase || (phase === "home" && f.phase !== "ask")) { view = from = to = at(f.target); needle = f.pos; riders = [...RIDERS[to]]; fy = goal; open = f.phase === "ask" ? AJAR : 0; }
      if (phase === "home") fy = goal;
      if (f.phase === "reveal") { from = view; to = at(f.target); landed = 0; }
      if (f.phase === "done") { to = at(f.target); landed = landed || 0.01; }
      if (f.phase === "ask") { view = from = to = at(f.target); landed = 0; for (const x of entering) riders.push(x); leaving = []; entering = []; }
      phase = f.phase; index = f.index;
    }
    fy = calm ? goal : fy + (goal - fy) * Math.min(1, f.dt * 8); if (Math.abs(goal - fy) < 0.6) fy = goal;
    const F = Math.round(fy);

    // The ride.
    let moving = false;
    if (f.phase === "ask") view = calm ? to : to + (1 - f.clock) ** 1.4 * 0.62;
    else if (!landed) {
      const T = calm ? 0.05 : 0.75 + Math.min(1.5, Math.abs(to - from) * 0.5), k = Math.min(f.since / T, f.pos === f.target ? 1 : 0.97);
      view = lerp(from, to, ease(k)); moving = k < 1;
      if (!moving) { landed = 0.001; const next = RIDERS[to]; leaving = riders.filter((x) => !next.includes(x)); entering = next.filter((x) => !riders.includes(x)); riders = riders.filter((x) => next.includes(x)); }
    } else { landed += f.dt; view = to; }
    const wish = f.phase === "ask" ? AJAR : landed ? 1 : 0.05, rate = calm ? 1 : f.dt * (landed ? 2.6 : 3);
    open += clamp(wish - open, -rate, rate);
    const tier = f.phase === "reveal" && landed ? f.tier : null, jackpot = tier === 100 ? clamp(landed * 3) * (landed < 3.4 ? 1 : clamp(1 - (landed - 3.4))) : 0;
    const critical = f.phase === "done" && f.target >= 700 && landed > 0.6, glow = critical ? 1 : jackpot;
    needle = calm ? f.pos : needle + (f.pos - needle) * Math.min(1, f.dt * 7);

    const notices = !(beside && f.phase === "done"), kw = `${w}|${h}|${cx}|${plate}|${notices}`; if (kw !== key || !wall) { key = kw; wall = buildWall(w, h, cx, plate, notices); }

    const shake = calm ? 0 : moving ? Math.floor(t * 16) % 2 : landed > 0 && landed < 0.12 ? 2 : 0;
    c.save(); c.translate(0, shake);
    const left = cx - HALF, topY = F - VH, slide = Math.round(ease(open) * HALF);

    // Outside, one strip of world going by.
    c.save(); c.beginPath(); c.rect(left, topY, VW, VH); c.clip(); r(c, left, topY, VW, VH, P.ink);
    for (let i = 0; i < 8; i++) {
      const y = Math.round((i - view) * STEP); if (y > VH || y + STEP < 0) continue;
      if (y > -VH) { c.save(); c.translate(left, topY + y); c.beginPath(); c.rect(0, 0, VW, VH); c.clip(); c.drawImage(floors[i].img.img, 0, 0); floors[i].live(c, t, calm); c.restore(); }
      c.drawImage(slabs[i].img, left, topY + y + VH);
    }
    // People crossing the threshold.
    const slot = Math.min(cx + 70, w - 22), foot = F + (beside ? 34 : Math.min(34, panel ? Math.max(14, panel.y - goal - 7) : 34)), hop = 0.75;
    const cross = (who: Who, k: number, outside: boolean) => { // k 0 inside, 1 at the sill, 2 gone
      if (k <= 1 && !outside) rider(c, who, lerp(slot, cx + 34, k), lerp(foot, F + 1, k), t, true); if (k > 1 && k < 2 && outside) rider(c, who, lerp(cx + 34, cx + HALF + 30, k - 1), F + 1, t, true);
    };
    const out = calm ? 2 : clamp((landed - 0.7) / hop, 0, 2), inn = calm ? 0 : 2 - clamp((landed - 2.3) / hop, 0, 2);
    for (const x of leaving) cross(x, out, true); if (landed) for (const x of entering) cross(x, inn, true);
    // Gags for going nowhere.
    if (tier === 0 && landed > 0.35) {
      const u = calm ? 1 : clamp((landed - 0.35) * 3), y = F + 2 + Math.round((1 - ease(u)) * 60);  const b = boards[to] ??= cast.board(floors[to].label === "EX" ? "X" : floors[to].label || "."); c.drawImage(b.img, cx - 9, y - 66 - (Math.floor(t * 2) % 2)); c.drawImage(cast.squirrel[0].img, cx - 16, y - 47);
    }
    c.drawImage(leaves[0].img, left - slide, topY); c.drawImage(leaves[1].img, cx + slide, topY);
    c.restore();

    c.drawImage(wall.img, 0, F - UP);
    // Light on the frame and across the floor.
    if (open > 0.02) { const sp = spills[to]; if (!moving) { if (open < 0.45) c.drawImage(slits[to].img, cx - 55, F + 6); else { const sw = Math.round(open * (VW + 60)); c.drawImage(sp.img, Math.round((sp.w - sw) / 2), 0, sw, sp.h, cx - Math.floor(sw / 2), F + 6, sw, sp.h); } } if (open > 0.9) { r(c, left - 3, topY, 3, VH, floors[to].spill[0]); r(c, cx + HALF, topY, 2, VH, floors[to].spill[0]); } }
    if (glow > 0) {
      const fk = `${w}|${h}|${cx}|${F}`, n = calm ? 0 : Math.floor(landed * 3) % 4; if (fk !== fanKey) { fanKey = fk; fan = []; }
      c.globalAlpha = Math.ceil(glow * 3) / 3; c.drawImage((fan[n] ??= beams(w, h, cx, F, plate, n)).img, 0, 0); c.globalAlpha = 1;
    }

    // Needle.
    const wag = moving || calm ? 0 : tier === 100 ? Math.sin(landed * 9) * 0.35 * Math.exp(-landed) : Math.sin(t * 2.3) * 0.012, q = Math.PI * clamp(1 - (needle / 700) * 0.88 - 0.06 + wag, 0, 1), dy = F - VH - 10;
    line(c, cx, dy - 1, cx + Math.cos(q) * 25, dy - 1 - Math.sin(q) * 25, P.maroon, 2); r(c, cx - 3, dy - 4, 7, 5, P.ink); r(c, cx - 2, dy - 3, 5, 3, P.brass2); r(c, cx - 2, dy - 3, 5, 1, P.brass3);
    // Bell.
    const ring = !calm && tier !== null && tier >= 60 && landed < 1.1, bx = cx - 67 + (ring ? (Math.floor(t * 18) % 2) * 2 - 1 : 0); c.drawImage(bell.img, bx, F - 176);
    if (ring) for (const s of [-1, 1]) { r(c, cx - 56 + s * 15 - (s < 0 ? 3 : 0), F - 170, 4, 1, P.cream); r(c, cx - 56 + s * 14 - (s < 0 ? 3 : 0), F - 176, 3, 1, P.cream); r(c, cx - 56 + s * 14 - (s < 0 ? 3 : 0), F - 164, 3, 1, P.cream); }

    // Buttons. Lit ones stay lit.
    if (plate) {
      const X = buttonAt(cx) - 1, Y = F + plateTop, near = Math.round(view), deep = at(f.target);
      BUTTONS.forEach((b, i) => {
        const last = i === 7, lit = glow > 0.5 ? (Math.floor(landed * 8) - i) % 8 !== 0 : i <= deep, here = i === (moving ? near : deep), R = last ? 5 : 4, y = Y + b;
        r(c, X - R, y - R + 1, R * 2 + 1, R * 2 - 1, P.ink); r(c, X - R + 1, y - R, R * 2 - 1, R * 2 + 1, P.ink);
        const face = last ? P.yellow : here ? P.yellow : lit ? P.orange : P.steel4; r(c, X - R + 1, y - R + 2, R * 2 - 1, R * 2 - 3, face); r(c, X - R + 2, y - R + 1, R * 2 - 3, R * 2 - 1, face); r(c, X - R + 2, y - R + 2, 2, 2, P.white);
        if (last) { const g = 8 + (calm ? 1 : Math.round(Math.sin(t * 1.6) * 1.6 + 1.6)); c.fillStyle = P.brass3; for (let j = -g; j <= g; j++) for (let k = -g; k <= g; k++) { const d = Math.hypot(j, k); if (d > 6 && d < g && (j + k) % 2 === 0) c.fillRect(X + k, y + j, 1, 1); } }
      });
    }

    // Passengers and Ash, in the car with us.
    const thrill = jackpot > 0 && landed > 0.25 && landed < 2.6, jig = thrill && !calm ? Math.round(Math.abs(Math.sin(landed * 6)) * 4) : 0;
    for (const x of riders) { rider(c, x, slot, foot - 3 - jig, t, false, thrill); if (thrill) for (const k of [-6, 0, 6]) line(c, slot + k, foot - TALL[x] - 8 - (k ? 0 : 2), slot + k * 1.8, foot - TALL[x] - 13 - (k ? 0 : 3), P.yellow, 2); }
    for (const x of leaving) cross(x, out, false); if (landed) for (const x of entering) { if (inn > 0) cross(x, inn, false); else rider(c, x, slot, foot - 3, t, false); }
    const fl = Math.floor(t * 5) % 2, ax = cx - 40; let look: Look = Math.floor(t * 10) % 41 < 2 ? "blink" : "open", back = true, wing = 0, up = 0, squash = 0, step = 0;
    if (f.phase === "ask") { if (t % 9 < 6) back = false; else look = "side"; if (f.clock < 0.3 && !calm) step = Math.floor(t * 6) % 2 ? 1 : 0; }
    else if (moving) { look = "side"; }
    else {
      const v = f.phase === "done" ? (to >= 4 ? 60 : 10) : f.tier ?? 0; back = false;
      if (v === 0) { look = "sad"; squash = calm ? 0 : Math.round(Math.sin(t * 2) + 1); }
      else if (v >= 60) { look = "happy"; const n = v === 100 ? 15 : v === 85 ? 9 : 5, k = Math.abs(Math.sin(landed * (v === 100 ? 5 : 4))); up = calm || (f.phase === "done" && t % 5 > 2) ? 0 : Math.round(k * n); wing = up > 3 ? 1 : 0; if (!up) squash = 2; }
      else if (v === 10) { if (landed > 0.3 && landed < 1.2) wing = 1; if (t % 3 > 2 || wing) look = "blink"; }
    }
    shade(c, ax, foot, up ? 11 : 15); bigAsh(c, ax, foot - up, { back, look, flame: fl, wing, step }, squash);

    // A dry word from whoever is standing there.
    if (tier === 10 && landed > 0.6 && landed < 5) {
      const who = riders[0] ?? (inn <= 0 ? entering[0] : undefined), s = who ? DRY[who] : "GOING UP?", ww = wide(s) + 10, at = who ? slot : ax + 6, x = Math.round(clamp(at - ww / 2 - 6, 4, w - ww - 4)), y = Math.max(F - VH + 5, foot - (who ? TALL[who] : 58) - 22);
      r(c, x, y, ww, 15, P.ink); r(c, x + 1, y + 1, ww - 2, 13, P.white); mid(c, s, x + ww / 2, y + 5, P.maroon); const tx = Math.round(clamp(at - 2, x + 5, x + ww - 9)); r(c, tx, y + 14, 6, 2, P.ink); r(c, tx + 1, y + 13, 4, 2, P.white); r(c, tx + 1, y + 16, 4, 1, P.ink); r(c, tx + 2, y + 15, 2, 1, P.white);
    }
    // Paper from the ceiling: due dates, waived.
    if (glow > 0 && !calm) for (let i = 0; i < 70; i++) { let y = -20 - hash(i, 7) * 160 + landed * (70 + hash(i, 8) * 60); if (critical) { if (i % 2) continue; y = (y % (h + 40) + h + 40) % (h + 40) - 20; } const x = hash(i, 9) * w + Math.sin(landed * 2 + i) * 10; if (y > h) continue; const flat = Math.floor(landed * 5 + i) % 3; r(c, x, y, flat === 1 ? 6 : 5, flat === 2 ? 3 : 7, i % 4 ? P.cream : P.yellow); if (flat !== 2) { r(c, x + 1, y + 2, 3, 1, P.red); r(c, x + 1, y + 4, 3, 1, P.tan); } }
    c.restore();
    if (shake) { c.fillStyle = P.ink; c.fillRect(0, 0, w, shake); }
  };
}
const boards: Record<number, Sprite> = {};

export const elevator: Theme = {
  id: "elevator", name: "A2 Elevator", tagline: "The Reg elevator has more buttons than it should.", artHeight: 270,
  stations: [
    { at: 0, name: "1 Lobby", line: "The doors opened and closed. You are still in the lobby." },
    { at: 100, name: "Ex Libris", line: "Technically still the first floor. The elevator counts it anyway." },
    { at: 200, name: "A-Level", line: "Everyone here has a midterm and nobody has slept." },
    { at: 300, name: "B-Level", line: "The shelves move. Check the aisle for people before you press the button." },
    { at: 400, name: "Mansueto vault", line: "Room for three and a half million volumes, and the cranes know where each one goes." },
    { at: 500, name: "Steam tunnels", line: "Not a public floor. The button was taped over." },
    { at: 600, name: "Racquets court", line: "Nobody has brought a racquet in some time. Mind the graphite." },
    { at: 700, name: "Chicago Pile-1", line: "Critical. Mind the gap." },
  ],
  tiers: { 0: "Overdue", 10: "Core Requirement", 30: "Elective", 60: "Upper Level", 85: "Deep Stacks", 100: "One in a Maroonillion" },
  words: { start: "Call the elevator", next: "Close doors", last: "Get your receipt", lock: "Stamp it", skip: "Skip", rail: "Floor", again: "Lobby" },
  how: ["Seven prompts a day, the same for everyone.", "25 seconds to name one thing that fits.", "The obvious answer scores 10. The most obscure ones score 100.", "Wrong guesses cost nothing but time. Your first right answer locks in.", "Every 100 points is one more button. One run a day, new prompts at midnight, Chicago time."],
  scene,
  extra: (p) => <Slip {...p} />,
};
