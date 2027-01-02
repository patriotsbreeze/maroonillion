import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { promptsOn } from "@/lib/bank";
import { DynamoStore } from "@/lib/dynamo";
import { Fresh } from "@/lib/fresh";
import { answer, ask, board, feedback, finish, report, start } from "@/lib/game";
import { statusAt } from "@/lib/status";
import { FileStore, type Store } from "@/lib/store";
import { LAUNCH_AT, nextMidnight } from "@/lib/time";
import { open } from "@/lib/token";
import { notReady, toWarm } from "@/lib/warm";
import { fake, db, sleep, someone, LIVE, begin, play } from "./server-kit";

vi.mock("@/lib/fresh", async (real) => (await import("./settled")).watched(await real()));
describe.each([["file", () => new FileStore(null)], ["table", () => { fake.table.clear(); return new DynamoStore("t"); }]] as [string, () => Store][])("game on the %s store", (_, make) => {
  beforeEach(() => { db.__store = make(); });
  it("sends the first question with the start, and a reload does not buy time", async () => {
    const player = someone(), a = await begin({ player, first: true });
    expect(a.ask).toMatchObject({ index: 0, total: 7, left: 25000, prompt: promptsOn(1)[0].prompt });
    expect(open(a.ask!.token)).toMatchObject({ s: LIVE });
    vi.setSystemTime(LIVE + 9000);
    expect((await begin({ player, first: true })).ask).toMatchObject({ index: 0, left: 16000 });
    expect(await ask({ token: a.token })).toMatchObject({ left: 16000 });
    expect(await begin({ player })).not.toHaveProperty("ask");
    const r = await answer({ token: a.ask!.token, giveUp: true });
    expect(r).toMatchObject({ result: "out" });
    // The second question has not been asked, so its clock starts with this.
    expect((await begin({ player, first: true })).ask).toMatchObject({ index: 1, left: 25000 });
  });
  it("sends the first question of a warm-up and of a past day too", async () => {
    expect((await begin({ player: someone(), mode: "warmup", first: true })).ask).toMatchObject({ index: 0, category: "Warm-up", left: 25000 });
    expect((await begin({ player: someone(), mode: "archive", day: 0, first: true })).ask).toMatchObject({ index: 0, prompt: promptsOn(0)[0].prompt });
  });
  it("counts what was in the box when time ran out", async () => {
    const reg = promptsOn(1).findIndex((p) => !p.exact), prompt = promptsOn(1)[reg], half = async (body: Record<string, unknown>) => {
      const player = someone(); let token = (await begin({ player })).token;
      for (let i = 0; i < reg; i++) { const r = await answer({ token: (await ask({ token })).token, giveUp: true }); if ("token" in r) token = r.token; }
      return answer({ token: (await ask({ token })).token, ...body });
    };
    const long = prompt.answers.find((x) => x.a.length > 12)!, typo = `${long.a.slice(0, 4)}zz${long.a.slice(6)}`;
    expect(await half({ guess: typo })).toEqual({ result: "close", suggestion: long.a });
    expect(await half({ guess: typo, last: true })).toMatchObject({ result: "hit", answer: long.a });
    expect(await half({ guess: "zzzz qqqq" })).toMatchObject({ result: "miss" });
    expect(await half({ guess: "zzzz qqqq", last: true })).toMatchObject({ result: "out", answer: null, points: 0 });
  });
  it("is too late with the last guess too", async () => {
    const q = (await begin({ player: someone(), first: true })).ask!; vi.setSystemTime(LIVE + 27600);
    expect(await answer({ token: q.token, guess: promptsOn(1)[0].answers[0].a, last: true })).toMatchObject({ result: "out" });
  });
  it("keeps a browser with a fast clock out, and lets an old tab in", async () => {
    vi.setSystemTime(LAUNCH_AT - 2000);
    await expect(start({ mode: "daily", player: someone(), expect: 1 }, false)).rejects.toMatchObject({ status: 403, code: "locked" });
    expect(await start({ mode: "daily", player: someone(), expect: 0 }, false)).toMatchObject({ day: 0 });
    vi.setSystemTime(LAUNCH_AT);
    expect(await start({ mode: "daily", player: someone(), expect: 0 }, false)).toMatchObject({ day: 1 });
  });
  it("says that a run was saved, once and for good", async () => {
    const player = someone(), token = await play(player);
    expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: true, standing: { above: 0, players: 1 } });
    expect(await finish({ token, name: "Rude" })).toMatchObject({ saved: true });
    expect((await board(null, false)).top.map((x) => x.name)).toEqual(["Ash"]);
    expect(await start({ mode: "daily", player }, false)).toMatchObject({ done: true, saved: true });
    expect(await finish({ token: await play(someone(), { mode: "warmup" }) })).toMatchObject({ saved: true, standing: null });
    const late = await play(someone()); vi.setSystemTime(nextMidnight(LIVE) + 36e5);
    expect(await finish({ token: late })).toMatchObject({ saved: true });
    expect((await board("1", false)).players).toBe(1);
  });
  it("keeps the latest note of each day 0 tester, however many write", async () => {
    vi.setSystemTime(LAUNCH_AT - 864e5);
    const tokens = await Promise.all(Array.from({ length: 320 }, async () => open((await begin({ player: someone() })).token)!));
    const { seal } = await import("@/lib/token"), done = tokens.map((run) => seal({ ...run, i: 7, p: Array(7).fill({ a: null, pts: 0 }) }));
    for (const [i, token] of done.entries()) expect(await feedback({ token, text: `note ${i}` })).toEqual({ ok: true });
    await feedback({ token: done[0], text: "second thoughts" });
    const kept = db.__store instanceof FileStore ? Object.values((db.__store as unknown as { notes: Record<string, { text: string }> }).notes).map((x) => x.text) : [...fake.table.get("feedback#0")!.values()].map((x) => x.text.S);
    expect(kept).toHaveLength(320); expect(kept).toContain("second thoughts"); expect(kept).not.toContain("note 0");
  });
  it("takes a report once, and five for a question at most", async () => {
    const sent = vi.spyOn(db.__store!, "report"), a = await begin({ player: someone(), mode: "warmup", first: true }), r = await answer({ token: a.ask!.token, giveUp: true });
    if (!("token" in r)) throw new Error("no verdict");
    for (const guess of ["one", "One!", "one", "two", "three", "four", "five", "six", "seven"]) expect(await report({ token: r.token, guess })).toEqual({ ok: true });
    expect(sent.mock.calls.map((c) => c[1])).toEqual(["one", "two", "three", "four", "five"]);
  });
});

describe("the copy in memory", () => {
  it("is shared, serves the old value while the next is on its way, and survives a failed read", async () => {
    const f = new Fresh<string[]>(5000), reads: { ok: (v: string[]) => void; no: (e: Error) => void }[] = [], read = () => new Promise<string[]>((ok, no) => reads.push({ ok, no }));
    const crowd = [f.get("k", read), f.get("k", read)]; f.edit("k", (v) => v.push("mine")); reads[0].ok(["a"]);
    expect(await Promise.all(crowd)).toEqual([["a", "mine"], ["a", "mine"]]); expect(reads).toHaveLength(1);
    vi.setSystemTime(LIVE + 6000);
    expect(await f.get("k", read, 30000)).toEqual(["a", "mine"]); expect(reads).toHaveLength(2);
    const waiting = f.get("k", read); reads[1].no(new Error("down")); // the board waits for the new one
    expect(await waiting).toEqual(["a", "mine"]);
    const again = f.get("k", read); reads[2].ok(["b"]); expect(await again).toEqual(["b"]);
    const none = f.get("other", read); reads[3].no(new Error("down")); await expect(none).rejects.toThrow("down");
  });
});

describe("a new server", () => {
  it("gets today ready, and the next day in the last hour, each once", () => {
    const at = (t: number, pass = false) => toWarm(statusAt(t, pass));
    expect(at(LAUNCH_AT - 864e5)).toEqual([0]);
    expect(at(LAUNCH_AT - 864e5)).toEqual([]);
    expect(at(LAUNCH_AT - 6e5, true)).toEqual([1]); // a tester plays day 1 already
    expect(at(LAUNCH_AT - 6e5)).toEqual([]);
    expect(at(LIVE)).toEqual([]);
    expect(at(nextMidnight(LIVE) - 6e5)).toEqual([2]);
    notReady([2]); expect(at(nextMidnight(LIVE) + 1)).toEqual([2]);
  });
  it("tells the time without loading the game, then loads it once", async () => {
    vi.useRealTimers(); vi.resetModules();
    let loaded = 0; const warm = vi.fn(async (_: number[]) => {});
    vi.doMock("@/lib/game", () => { loaded++; return { warmUp: warm }; });
    vi.doMock("@/lib/store", () => { loaded++; return {}; }); vi.doMock("@/lib/bank", () => { loaded++; return {}; });
    const { GET } = await import("@/app/api/[action]/route"), ctx = { params: Promise.resolve({ action: "status" }) };
    for (let i = 0; i < 3; i++) {
      const r = await GET(new NextRequest("http://x/api/status"), ctx), { now, ...rest } = await r.json();
      expect(r.headers.get("cache-control")).toBe("no-store"); expect(rest).toEqual((({ now: _, ...x }) => x)(statusAt(now, false)));
    }
    await sleep(100); expect(loaded).toBe(0);
    await sleep(400); expect(loaded).toBe(1); expect(warm).toHaveBeenCalledOnce();
    vi.doUnmock("@/lib/game"); vi.doUnmock("@/lib/store"); vi.doUnmock("@/lib/bank"); vi.resetModules();
  });
  it("keeps the house list where old tabs look for it", async () => {
    const { GET, dynamic } = await import("@/app/api/houses/route");
    expect(dynamic).toBe("force-static"); expect(await GET().json()).toEqual(JSON.parse(fs.readFileSync("content/verified/houses.json", "utf8")).houses);
  });
});
