import { describe, expect, it, vi } from "vitest";
import { bank, promptsOn, warmupPrompts } from "@/lib/bank";
import { distance, match, norm, type Matchable } from "@/lib/match";
import { cleanName } from "@/lib/names";
import { CATEGORIES } from "@/lib/rules";
import { change, load, stats, type Save, type SavedDay } from "@/lib/save";
import { promptsForDay, rng } from "@/lib/schedule";
import { DynamoStore } from "@/lib/dynamo";
import { FileStore, type Store } from "@/lib/store";
import { answer, ask, board, feedback, finish, start, status } from "@/lib/game";
import { fakeDynamo } from "./fake-dynamo";
import { match as reference, norm as referenceNorm } from "./match-reference";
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
  it("weighs the nearest answers against each other", () => {
    expect(match("maplewoxd", [{ a: "Maplewood" }, { a: "Mapleword" }])).toEqual({ kind: "miss" });
    expect(match("maplewoxd", [{ a: "Maplewood" }, { a: "Maplewo" }])).toEqual({ kind: "close", index: 0 });
    expect(match("maplewoxd", [{ a: "Maplewood", aliases: ["maplewold"] }])).toEqual({ kind: "hit", index: 0 });
    expect(match("xaplewood", [{ a: "Maplewood", aliases: ["xaplewoo"] }])).toEqual({ kind: "close", index: 0 });
    expect(match("xaplewood", [{ a: "xaplewoo", aliases: ["Maplewood"] }])).toEqual({ kind: "hit", index: 0 });
  });
  // match-reference.ts is the first matcher: slow, simple, and right by definition.
  it("judges as the reference does", () => {
    const next = rng(1890), pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)], letters = "abcdeilnorst 1é";
    const spoil = (s: string) => { for (let n = Math.floor(next() * 4); n > 0; n--) { const i = Math.floor(next() * (s.length + 1)), k = next(); s = k < 0.3 ? s.slice(0, i) + s.slice(i + 1) : k < 0.6 ? s.slice(0, i) + pick([...letters]) + s.slice(i) : k < 0.8 ? s.slice(0, i) + pick([...letters]) + s.slice(i + 1) : s.slice(0, i) + (s[i + 1] ?? "") + (s[i] ?? "") + s.slice(i + 2); } return s; };
    const cut = (s: string) => { const w = s.split(" ").filter(() => next() < 0.7); return next() < 0.3 ? w.reverse().join(" ") : w.join(next() < 0.2 ? "" : " "); };
    const compare = (guess: string, list: Matchable[], exact = false) => expect(match(guess, list, exact), `${guess} in ${list.length > 9 ? list[0].a : JSON.stringify(list)}`).toEqual(reference(guess, list, exact));
    for (const p of Object.values(bank).flat().concat(warmupPrompts, promptsOn(0))) if (p.answers.length <= 170) for (let i = 0; i < 8; i++) {
      const x = pick(p.answers), name = pick([x.a, ...(x.aliases ?? [])]);
      expect(norm(name)).toBe(referenceNorm(name));
      compare(pick([spoil(name), cut(name), spoil(cut(name))]), p.answers, i === 0);
    }
    // Tiny invented lists, where ties are common.
    const words = ["maple", "mapel", "maples", "hall", "house", "the", "ab", "abc", "abcd", "stone", "store", "55", "56", ""], name = () => Array.from({ length: 1 + Math.floor(next() * 3) }, () => pick(words)).join(" ");
    for (let i = 0; i < 2500; i++) {
      const list = Array.from({ length: 1 + Math.floor(next() * 4) }, () => ({ a: name(), aliases: next() < 0.4 ? [name()] : undefined }));
      compare(next() < 0.7 ? spoil(name()) : spoil(pick(list).a), list);
    }
  }, 30000);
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
    expect(cleanName("")).toBeNull(); expect(cleanName("\u3164\u115F")).toBeNull(); expect(cleanName("fu\u3164ck")).toBe("Anonymous Maroon");
    expect(cleanName("sh1t head")).toBe("Anonymous Maroon");
    for (const n of ["Dickens", "Harshit", "Nazir", "Yamashita", "Slutsky", "Kikelomo", "Josh Itzkowitz", "Zoë", "李明"]) expect(cleanName(n)).toBe(n);
    for (const n of ["ni99er", "niqqer", "nıgger", "fu\u0441k", "asshole", "KKK", "f a g", "n i g g e r"]) expect(cleanName(n), n).toBe("Anonymous Maroon");
    expect(cleanName("aaaaaaaaaaaaaaa𝒳😀")!.isWellFormed()).toBe(true);
    expect(cleanName("a very long name indeed")!.length).toBeLessThanOrEqual(16);
  });
});

// The table is a stand-in on this machine. For a real one: TEST_TABLE=<name> npm test
if (!process.env.TEST_TABLE) await fakeDynamo();
const stores: [string, () => Store][] = [["file", () => new FileStore(null)], ["table", () => new DynamoStore(process.env.TEST_TABLE ?? "fake")]];
describe.each(stores)("%s store", (_, make) => {
  const day = 1e6 + Math.floor(Math.random() * 1e9), q = `q${day}`, me = { id: "r1", day, player: "p1" };
  const play = async (s: Store, n: number, points: number, name: string | null, house: string | null, at = 5000) => {
    const r = { id: `x${n}`, day, player: `x${n}` };
    await s.openRun(r); await s.startPick(r, 0, q, 1000); await s.lockPick(r, 0, points > 50 ? "rare" : "x", points, 2000); return s.finish(r, name, house, at);
  };
  const s = make();
  it("keeps the first start, the first answer and one run a day", async () => {
    const a = await s.openRun(me), b = await s.openRun({ ...me, id: "r2" });
    expect(b.run.id).toBe(a.run.id);
    expect(await s.startPick(me, 0, q, 1000)).toBe(1000);
    expect(await s.startPick(me, 0, q, 9000)).toBe(1000);
    expect(await s.lockPick(me, 0, "x", 10, 2000)).toEqual({ answer: "x", points: 10 });
    expect(await s.lockPick(me, 0, "y", 100, 3000)).toEqual({ answer: "x", points: 10 });
    await s.startPick(me, 1, `${q}b`, 3000);
    expect(await s.lockPick(me, 1, null, 0, 4000)).toEqual({ answer: null, points: 0 });
    expect((await s.openRun(me)).picks.map((p) => [p.idx, p.answer, p.points, !!p.answered_at])).toEqual([[0, "x", 10, true], [1, null, 0, true]]);
    expect(await s.finish(me, "Ash", "House", 4000)).toBe(10);
    await s.finish(me, "Rude", null, 5000);
    expect((await s.board(day)).top).toEqual([{ name: "Ash", house: "House", score: 10 }]);
    expect((await s.openRun(me)).run).toMatchObject({ score: 10, finished_at: new Date(4000).toISOString() });
  });
  it("refuses an answer to a prompt that was never shown", async () => {
    await expect(s.lockPick({ id: "ghost", day, player: "ghost" }, 0, "x", 10, 1)).rejects.toThrow();
    await expect(s.finish({ id: "ghost", day, player: "ghost" }, null, null, 1)).rejects.toThrow();
  });
  it("ranks, tallies and averages houses", async () => {
    await Promise.all([play(s, 1, 100, "B", "Snell", 7000), play(s, 2, 100, "A", "Snell", 6000), play(s, 3, 30, null, "Snell"), play(s, 4, 60, "C", "House")]);
    const b = await s.board(day);
    expect(b.top.map((t) => t.name)).toEqual(["A", "B", "C", "Ash"]);
    expect(b.players).toBe(5);
    expect(b.houses).toEqual([{ house: "Snell", players: 3, average: 76.7 }]);
    expect(await s.rank(day, "x4", 60)).toEqual({ above: 2, players: 5 });
    expect(await s.rank(day, "not saved", 0)).toEqual({ above: 5, players: 6 });
    expect(await s.tally(q)).toEqual({ x: 2, rare: 3 });
    expect(await s.tally(`${q}b`)).toEqual({ "": 1 });
  });
  it("opens the run with its first clock, or with the first clock that lands", async () => {
    const r = { id: "f", day: day + 2, player: "f" }, lost = { ...r, id: "g", player: "g" };
    expect((await s.openRun(r, { prompt: `${q}f`, now: 5000 })).picks).toMatchObject([{ idx: 0, prompt_id: `${q}f`, answered_at: null }]);
    expect((await s.openRun({ ...r, id: "other" }, { prompt: `${q}f`, now: 9000 })).picks.map((p) => p.started_at)).toEqual([new Date(5000).toISOString()]);
    expect(await s.startPick(r, 0, `${q}f`, 9000)).toBe(5000);
    expect(await s.startPick(lost, 0, `${q}f`, 6000)).toBe(6000); // the write that opens the run never landed
    expect((await s.openRun({ ...lost, id: "late" })).run.id).toBe("g");
    await expect(s.startPick({ ...lost, id: "late" }, 1, `${q}f`, 1)).rejects.toThrow("no such run");
  });
  it("fills in what was lost when the run ends, and keeps what was not", async () => {
    const r = { id: "h", day: day + 3, player: "h" }, played = ["a", "b", null].map((answer, i) => ({ prompt: `${q}h${i}`, answer, points: answer ? 30 : 0 }));
    await s.openRun(r, { prompt: `${q}h0`, now: 1000 }); await s.lockPick(r, 0, "first", 10, 2000); await s.startPick(r, 1, `${q}h1`, 3000);
    expect(await s.finish(r, "H", null, 9000, played)).toBe(40);
    const { run, picks } = await s.openRun(r), t = new Date(9000).toISOString();
    expect(run).toMatchObject({ score: 40, finished_at: t });
    expect(picks.map((p) => [p.answer, p.points, Date.parse(p.started_at), p.answered_at === t])).toEqual([["first", 10, 1000, false], ["b", 30, 3000, true], [null, 0, 9000, true]]);
    expect(await s.tally(`${q}h0`)).toEqual({ first: 1 }); expect(await s.tally(`${q}h1`)).toEqual({ b: 1 });
    expect(await s.finish({ ...r, id: "n", player: "never stored" }, "N", null, 9000, played)).toBe(60);
    await expect(s.finish({ ...r, id: "other" }, "H", null, 9000, played)).rejects.toThrow("no such run");
    expect((await s.board(r.day)).top.map((x) => [x.name, x.score])).toEqual([["N", 60], ["H", 40]]);
  });
  it("counts a double click and two tabs once", async () => {
    const r = { id: "d", day: day + 1, player: "d" };
    expect(new Set((await Promise.all([r, { ...r, id: "e" }, { ...r, id: "f" }].map((x) => s.openRun(x)))).map((x) => x.run.id)).size).toBe(1);
    const mine = { ...r, id: (await s.openRun(r)).run.id };
    expect(new Set(await Promise.all([1, 2, 3].map((t) => s.startPick(mine, 0, `${q}d`, t)))).size).toBe(1);
    const got = await Promise.all(["a", "b", "c"].map((x, i) => s.lockPick(mine, 0, x, 10 * i, 9)));
    expect(new Set(got.map((g) => g.answer)).size).toBe(1);
    await Promise.all([1, 2, 3].map(() => s.finish(mine, "D", null, 9)));
    expect(await s.board(day + 1)).toMatchObject({ players: 1, top: [{ name: "D", score: got[0].points }] });
    expect(Object.values(await s.tally(`${q}d`))).toEqual([1]);
    await s.report(q, "maybe"); await s.report(q, "maybe");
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

describe("day 0", () => {
  const db = globalThis as { __store?: Store | null };
  const player = "tester-0001", pass = { preview: true, public: false };
  it("is what the public plays before launch, once, and day 1 stays shut", async () => {
    db.__store = new FileStore(null); vi.useFakeTimers({ now: LAUNCH_AT - 5 * 864e5, toFake: ["Date"] });
    expect(status(pass.public)).toMatchObject({ live: false, today: 0, nextAt: LAUNCH_AT });
    expect(status(pass.preview).today).toBe(1);
    await expect(start({ mode: "archive", day: 1, player }, pass.public)).rejects.toMatchObject({ code: "locked" });
    const s = await start({ mode: "daily", player }, pass.public); if ("done" in s) throw new Error("already done");
    expect(s).toMatchObject({ day: 0, index: 0, total: 7 });
    let token = s.token;
    await expect(feedback({ token, text: "early" })).rejects.toMatchObject({ code: "bad_feedback" });
    for (let i = 0; i < 7; i++) { token = (await ask({ token })).token; const r = await answer({ token, giveUp: true }); if (!("token" in r)) throw new Error("no verdict"); token = r.token; }
    await finish({ token, name: "Ash", house: "Snell-Hitchcock" });
    expect(await board(null, pass.public)).toMatchObject({ day: 0, open: true, players: 1 });
    expect(await board("1", pass.public)).toMatchObject({ open: false });
    expect(await feedback({ token, text: " Too  hard " })).toEqual({ ok: true });
    await expect(feedback({ token, text: " " })).rejects.toMatchObject({ code: "bad_feedback" });
    expect(await start({ mode: "daily", player }, pass.public)).toMatchObject({ done: true, day: 0 });
  });
  it("turns into a past day at launch", async () => {
    vi.setSystemTime(LAUNCH_AT + 1000);
    expect(status(pass.public)).toMatchObject({ live: true, today: 1 });
    expect(await start({ mode: "archive", day: 0, player }, pass.public)).toMatchObject({ day: 0, total: 7 });
    expect(await start({ mode: "daily", player }, pass.public)).toMatchObject({ day: 1, index: 0 });
    expect(await board("0", pass.public)).toMatchObject({ day: 0, open: true, players: 1 });
    await expect(start({ mode: "archive", day: 1, player }, pass.public)).rejects.toMatchObject({ code: "bad_day" });
    vi.useRealTimers(); delete db.__store;
  });
});
