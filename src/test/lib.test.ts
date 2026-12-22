import { describe, expect, it, vi } from "vitest";
import { distance, match, norm } from "@/lib/match";
import { cleanName } from "@/lib/names";
import { CATEGORIES } from "@/lib/rules";
import { change, load, stats, type Save, type SavedDay } from "@/lib/save";
import { promptsForDay } from "@/lib/schedule";
import { FileStore } from "@/lib/store";
import { addDays, chicagoDay, chicagoMidnight, dayFromNumber, dayNumber, LAUNCH_AT, nextMidnight } from "@/lib/time";

describe("time", () => {
  it("launches at midnight in Chicago on January 5", () => {
    expect(new Date(LAUNCH_AT).toISOString()).toBe("2027-01-05T06:00:00.000Z");
    expect(dayNumber(chicagoDay(LAUNCH_AT - 1))).toBe(0);
    expect(dayNumber(chicagoDay(LAUNCH_AT))).toBe(1);
  });
  it("handles both clock changes", () => {
    expect(new Date(chicagoMidnight("2027-03-14")).toISOString()).toBe("2027-03-14T06:00:00.000Z");
    expect(new Date(chicagoMidnight("2027-03-15")).toISOString()).toBe("2027-03-15T05:00:00.000Z");
    expect(new Date(chicagoMidnight("2027-11-07")).toISOString()).toBe("2027-11-07T05:00:00.000Z");
    expect(new Date(chicagoMidnight("2027-11-08")).toISOString()).toBe("2027-11-08T06:00:00.000Z");
    for (let d = "2027-01-05", i = 0; i < 400; i++, d = addDays(d, 1)) {
      expect(chicagoDay(chicagoMidnight(d))).toBe(d);
      expect(nextMidnight(chicagoMidnight(d) + 1000)).toBe(chicagoMidnight(addDays(d, 1)));
      expect(dayFromNumber(dayNumber(d))).toBe(d);
    }
  });
});

describe("match", () => {
  const list = [{ a: "Regenstein Library", aliases: ["the reg", "regenstein"] }, { a: "Eckhart Library", aliases: ["eckhart"] }, { a: "Crerar Library", aliases: ["crerar"] }];
  it("ignores case, accents, punctuation and a leading the", () => {
    expect(norm("  The Café & Co. ")).toBe("cafe and co");
    expect(match("REG", list)).toEqual({ kind: "hit", index: 0 });
    expect(match("eckhartlibrary", list)).toEqual({ kind: "hit", index: 1 });
  });
  it("forgives one typo in a long word and asks about bigger ones", () => {
    expect(match("regenstien", list)).toEqual({ kind: "hit", index: 0 });
    expect(match("rengenstine", list)).toEqual({ kind: "close", index: 0 });
    expect(match("banana", list)).toEqual({ kind: "miss" });
  });
  it("asks about part of a name, and says so when several fit", () => {
    const food = [{ a: "Cathey Dining Commons", aliases: ["cathey"] }, { a: "Baker Dining Commons", aliases: ["baker"] }, { a: "Milton Friedman" }, { a: "David Friedman" }];
    expect(match("cathey dining hall", food)).toEqual({ kind: "close", index: 0 });
    expect(match("friedman", food)).toEqual({ kind: "many" });
    expect(match("dining", food)).toEqual({ kind: "miss" });
    expect(match("cathy", food, true)).toEqual({ kind: "miss" });
  });
  it("ignores empty guesses", () => {
    expect(match("", list)).toEqual({ kind: "miss" });
  });
  it("never confuses numbers", () => {
    expect(match("172", [{ a: "171" }, { a: "192" }])).toEqual({ kind: "miss" });
    expect(match("55th", [{ a: "53rd Street", aliases: ["53rd"] }])).toEqual({ kind: "miss" });
  });
  it("does not guess between two equally close answers", () => {
    expect(match("snoll", [{ a: "Snell" }, { a: "Snoll-y" }, { a: "Snolp" }]).kind).not.toBe("hit");
  });
  it("asks when a short word changed into another one", () => {
    expect(match("lab school", [{ a: "Law School" }])).toEqual({ kind: "close", index: 0 });
    expect(match("eckhart librery", list)).toEqual({ kind: "hit", index: 1 });
  });
  it("counts swapped letters once", () => expect(distance("reg", "rge")).toBe(1));
});

describe("schedule", () => {
  const sizes = Object.fromEntries(CATEGORIES.map((c) => [c, 10])) as Record<(typeof CATEGORIES)[number], number>;
  it("asks one of each category a day and repeats nothing for ten days", () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 10; n++) {
      const day = promptsForDay(n, sizes);
      expect(new Set(day.map((p) => p.category)).size).toBe(7);
      day.forEach((p) => seen.add(p.category + p.index));
    }
    expect(seen.size).toBe(70);
  });
  it("is the same every time", () => expect(promptsForDay(33, sizes)).toEqual(promptsForDay(33, sizes)));
  it("leaves at least a week between repeats", () => {
    const last = new Map<string, number>();
    for (let n = 1; n <= 200; n++) for (const p of promptsForDay(n, sizes)) {
      const k = p.category + p.index; if (last.has(k)) expect(n - last.get(k)!).toBeGreaterThanOrEqual(7); last.set(k, n);
    }
  });
});

describe("names", () => {
  it("cleans", () => {
    expect(cleanName("  Ash   <b> ")).toBe("Ash b");
    expect(cleanName("")).toBeNull();
    expect(cleanName("sh1t head")).toBe("Anonymous Maroon");
    for (const n of ["Dickens", "Harshit", "Nazir", "Yamashita", "Slutsky", "Kikelomo", "Josh Itzkowitz", "Zoë", "李明"]) expect(cleanName(n)).toBe(n);
    for (const n of ["ni99er", "niqqer", "nıgger", "fu\u0441k", "asshole", "KKK", "f a g", "n i g g e r"]) expect(cleanName(n), n).toBe("Anonymous Maroon");
    expect(cleanName("aaaaaaaaaaaaaaa𝒳😀")!.isWellFormed()).toBe(true);
    expect(cleanName("a very long name indeed")!.length).toBeLessThanOrEqual(16);
  });
});

describe("store", () => {
  it("keeps the first start, the first answer and one run a day", async () => {
    const s = new FileStore(null);
    const a = await s.openRun("r1", 1, "p1"), b = await s.openRun("r2", 1, "p1");
    expect(b.run.id).toBe(a.run.id);
    expect(await s.startPick("r1", 0, "q", 1000)).toBe(1000);
    expect(await s.startPick("r1", 0, "q", 9000)).toBe(1000);
    expect(await s.lockPick("r1", 0, "x", 10, 2000)).toEqual({ answer: "x", points: 10 });
    expect(await s.lockPick("r1", 0, "y", 100, 3000)).toEqual({ answer: "x", points: 10 });
    expect(await s.finish("r1", "Ash", "House", 4000)).toBe(10);
    await s.finish("r1", "Rude", null, 5000);
    expect((await s.board(1)).top).toEqual([{ name: "Ash", house: "House", score: 10 }]);
  });
});

describe("save", () => {
  const disk = new Map<string, string>(); let full = false;
  vi.stubGlobal("localStorage", { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error("full"); disk.set(k, v); } });
  const day = (score: number, ranked = true): SavedDay => ({ score, picks: [], ranked, at: 0 });
  const add = (n: number, d: SavedDay) => (s: Save): Save => ({ ...s, days: { ...s.days, [n]: d } });
  it("never loses a day played in another tab", () => {
    const old = load(), other = change(load(), add(1, day(300)));
    const now = change(old, (s) => ({ ...s, muted: true }));
    expect(now.days[1].score).toBe(300);
    expect(change(old, add(2, day(400))).days).toMatchObject({ 1: { score: 300 }, 2: { score: 400 } });
    expect(other.player).toBe(old.player);
    expect(stats(load(), 2)).toMatchObject({ played: 2, streak: 2, best: 400 });
  });
  it("does not let a replay replace a day that counted", () => {
    const mine = load(); disk.set("maroonillion:v1", JSON.stringify({ ...mine, days: { 1: day(700, false) } }));
    expect(load(mine).days[1].score).toBe(300);
  });
  it("keeps going in memory when storage is full", () => {
    let s = load(); full = true;
    s = change(s, (x) => ({ ...x, name: "Ash" })); s = change(s, (x) => ({ ...x, house: "Snell" }));
    expect(s).toMatchObject({ name: "Ash", house: "Snell" }); full = false;
  });
});
