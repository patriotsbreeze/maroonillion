import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { promptsOn, warmupPrompts } from "@/lib/bank";
import { DynamoStore } from "@/lib/dynamo";
import { Fresh } from "@/lib/fresh";
import { answer, ask, board, feedback, finish, report, start, warmUp } from "@/lib/game";
import { statusAt } from "@/lib/status";
import { FileStore, forgetHealth, glance, soft, type Store } from "@/lib/store";
import { LAUNCH_AT, nextMidnight } from "@/lib/time";
import { open } from "@/lib/token";
import { notReady, toWarm } from "@/lib/warm";
import { fakeDynamo } from "./fake-dynamo";

/** Work that goes on after a reply. Each test waits for its own, so that none of it lands in the next one's store. */
const after = vi.hoisted(() => new Set<Promise<void>>());
vi.mock("@/lib/fresh", async (real) => {
  const m = await real<typeof import("@/lib/fresh")>();
  return { ...m, later: (work: () => Promise<unknown>) => { const p = m.later(work); after.add(p); void p.then(() => after.delete(p)); return p; } };
});
const settled = async () => { while (after.size) await Promise.all(after); };

const fake = await fakeDynamo(), db = globalThis as { __store?: Store | null };
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
let n = 0; const someone = () => `player-${n++}-abcdef`;
const LIVE = LAUNCH_AT + 36e5; // an hour into day 1
beforeEach(() => { vi.useFakeTimers({ now: LIVE, toFake: ["Date"] }); vi.spyOn(console, "error").mockImplementation(() => {}); forgetHealth(); });
afterEach(async () => { vi.useRealTimers(); Object.assign(fake, { mode: "ok", only: null, delay: 0, maxWrites: 0, maxReads: 0 }); await settled(); vi.restoreAllMocks(); delete db.__store; }, 40000);

type Asked = Awaited<ReturnType<typeof ask>>;
const begin = async (body: Record<string, unknown>, preview = false) => { const s = await start({ mode: "daily", ...body }, preview); if ("done" in s) throw new Error("already done"); return s; };
/** Plays what is left, right answers only, and returns the token to finish with. */
async function play(player: string, more: Record<string, unknown> = {}, think = 0) {
  const s = await begin({ player, first: true, ...more }), prompts = more.mode === "warmup" ? warmupPrompts : promptsOn(s.day);
  let token = s.token, q: Asked | undefined = s.ask;
  for (let i = s.index; i < s.total; i++) {
    q ??= await ask({ token }); if (think) await sleep(think * (0.5 + Math.random()));
    const r = await answer({ token: q.token, guess: prompts[i].answers[i].a }); if (!("token" in r)) throw new Error("no verdict");
    token = r.token; q = undefined;
  }
  return token;
}
const names = (day: number) => [...(fake.table.get(`board#${day}`)?.keys() ?? [])];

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

describe("the table", () => {
  it("is asked for as little as possible", async () => {
    fake.table.clear(); fake.count(); db.__store = new DynamoStore("t");
    const s = await begin({ player: someone(), first: true });
    expect(fake.count()).toEqual({ PutItem: 1 });
    // The answer, its tally, and one read of the tally.
    const r = await answer({ token: s.ask!.token, giveUp: true }); if (!("token" in r)) throw new Error("no verdict");
    expect(fake.count()).toEqual({ UpdateItem: 2, Query: 1 });
    await ask({ token: r.token }); expect(fake.count()).toEqual({ UpdateItem: 1 });
    // Somebody else on the same server a moment later: the tally is in memory.
    const o = await begin({ player: someone(), first: true }); fake.count();
    await answer({ token: o.ask!.token, giveUp: true }); expect(fake.count()).toEqual({ UpdateItem: 2 });
    const token = await play(someone()); fake.count();
    await finish({ token, name: "A" }); expect(fake.count()).toEqual({ GetItem: 1, TransactWriteItems: 1, Query: 1 });
    await play(someone(), { mode: "warmup" }); expect(fake.count()).toEqual({});
    const units = await (async () => { const t = await play(someone()); await finish({ token: t, name: "B" }); const c = fake.calls.splice(0); return { calls: c.length, writes: c.reduce((m, x) => m + x.writes, 0) }; })();
    expect(units).toEqual({ calls: 23, writes: 25 }); // it was 40 calls and 27 units
  });
  it("signs in once for everything", async () => {
    Object.assign(process.env, { AWS_ROLE_ARN: "arn:aws:iam::1:role/x", VERCEL_OIDC_TOKEN: `x.${Buffer.from('{"exp":4100000000}').toString("base64url")}.x` });
    try { db.__store = new DynamoStore("t"); } finally { delete process.env.AWS_ROLE_ARN; }
    fake.signIns = 0; fake.count(); await warmUp([1]);
    expect(fake.count()).toEqual({ GetItem: 1 });
    await finish({ token: await play(someone()) });
    expect(fake.signIns).toBe(1); delete process.env.VERCEL_OIDC_TOKEN;
  });
  it("opens the run with the next write if the first was lost", async () => {
    fake.table.clear(); db.__store = new DynamoStore("t"); fake.mode = "throttle"; fake.only = ({ op }) => op === "PutItem";
    const player = someone(), s = await begin({ player, first: true });
    expect(s.ask).toMatchObject({ index: 0 });
    fake.mode = "ok"; const r = await answer({ token: s.ask!.token, giveUp: true }); if (!("token" in r)) throw new Error("no verdict");
    expect(await begin({ player })).toMatchObject({ index: 1 });
  }, 15000);
  it("shows the last good board while the table is down, and the share from memory", async () => {
    fake.table.clear(); db.__store = new DynamoStore("t");
    for (let i = 0; i < 25; i++) { const s = await begin({ player: someone(), first: true }); await answer({ token: s.ask!.token, guess: promptsOn(1)[0].answers[0].a }); }
    await finish({ token: await play(someone()), name: "Ash" });
    expect((await board(null, false)).top).toHaveLength(1);
    const q = (await begin({ player: someone(), first: true })).ask!;
    vi.setSystemTime(Date.now() + 10000); fake.mode = "throttle"; fake.only = ({ op }) => op === "Query";
    expect(await answer({ token: q.token, guess: promptsOn(1)[0].answers[0].a })).toMatchObject({ result: "hit", share: 100 });
    expect((await board(null, false)).top).toHaveLength(1);
    await sleep(50);
  }, 15000);
});

describe("a database in trouble", () => {
  it("keeps trying to save a run after the reply", async () => {
    const s = new FileStore(null), token = (db.__store = s, await play(someone())), real: Store["finish"] = s.finish.bind(s); let down = 1;
    s.finish = async (...a: Parameters<Store["finish"]>) => { if (down-- > 0) throw new Error("down"); return real(...a); };
    expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: false, score: expect.any(Number) });
    expect((await board(null, false)).players).toBe(0);
    await sleep(1500);
    expect((await board(null, false)).top.map((x) => x.name)).toEqual(["Ash"]);
    expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: true });
  });
  it("does not claim that a run is missing when there is no board", async () => {
    db.__store = null;
    expect(await finish({ token: await play(someone()) })).toMatchObject({ saved: true, standing: null });
  });
  it("plays on, and stops waiting, when nothing answers", async () => {
    fake.table.clear(); vi.useRealTimers(); vi.useFakeTimers({ now: LIVE, toFake: ["Date"], shouldAdvanceTime: true });
    db.__store = new DynamoStore("t"); fake.mode = "stall";
    const t = performance.now(), player = someone(), token = await play(player), last = performance.now(), done = await finish({ token, name: "Ash" });
    expect(done).toMatchObject({ saved: false, standing: null, score: expect.any(Number) });
    expect(performance.now() - t).toBeLessThan(11000); // 48 seconds before
    expect(performance.now() - last).toBeLessThan(3700);
    fake.mode = "ok"; vi.setSystemTime(Date.now() + 5200);
    expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: true });
    expect(names(1)).toEqual([player]);
  }, 30000);
  it("pauses after three failures, lets one call look, and is not fooled by its own ceiling or by memory", async () => {
    const calls: string[] = [], s = new FileStore(null); db.__store = s; let error: Error | null = new Error("gone");
    const call = () => soft(async () => { calls.push("x"); if (error) throw error; return "ok"; }, "no");
    for (let i = 0; i < 5; i++) expect(await call()).toBe("no");
    expect(calls).toHaveLength(3);
    // Memory still answers, and that does not count as the database being back.
    expect(await glance(async () => "memory", "no", 600)).toBe("memory");
    const t = performance.now(); expect(await glance(() => sleep(500), "no", 600)).toBe("no"); expect(performance.now() - t).toBeLessThan(200);
    expect(await call()).toBe("no"); expect(calls).toHaveLength(3);
    vi.setSystemTime(LIVE + 5001); await Promise.all([call(), call(), call()]); expect(calls).toHaveLength(4);
    error = null; vi.setSystemTime(LIVE + 10002); expect(await call()).toBe("ok"); expect(await call()).toBe("ok");
    error = Object.assign(new Error("slow down"), { name: "ThrottlingException" });
    for (let i = 0; i < 6; i++) await call();
    expect(calls).toHaveLength(12);
  });
  it("knows a busy database from a dead one when a call runs out of time over refusals", async () => {
    db.__store = new DynamoStore("t"); fake.mode = "throttle"; fake.count();
    const refused = () => soft(async (s) => { for (const t = performance.now(); performance.now() - t < 400;) await s.warm().catch(() => {}); throw new Error("too late"); }, null, 200);
    for (let i = 0; i < 4; i++) await refused();
    await sleep(500); // the last one is still going
    expect(vi.mocked(console.error).mock.calls.filter((c) => c[1] === "database timeout")).toHaveLength(4);
    fake.mode = "ok"; fake.count(); await begin({ player: someone() }); expect(fake.count()).toMatchObject({ PutItem: 1 });
  }, 15000);
  it("saves a run whose answers were all refused with one write", async () => {
    fake.table.clear(); db.__store = new DynamoStore("t"); const s = await begin({ player: someone() }), { seal } = await import("@/lib/token");
    const p = promptsOn(1).map((x) => ({ a: x.answers[0].a, pts: x.answers[0].tier })), score = p.reduce((n, x) => n + x.pts, 0);
    fake.count(); expect(await finish({ token: seal({ ...open(s.token)!, i: 7, p }), name: "Ash" })).toMatchObject({ saved: true, score });
    expect(fake.count()).toEqual({ GetItem: 1, TransactWriteItems: 1, UpdateItem: 7, Query: 1 }); // the seven are the tallies, counted after the reply
    expect((await board(null, false)).top).toEqual([{ name: "Ash", house: null, score }]);
  });
  it("tries to save after the reply in the pause too, when nobody is waiting", async () => {
    const s = new FileStore(null); db.__store = s; const token = await play(someone());
    vi.spyOn(s, "finish").mockRejectedValueOnce(new Error("gone"));
    for (let i = 0; i < 2; i++) await soft(async () => { throw new Error("gone"); }, null);
    expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: false }); // the third failure
    expect(await soft(async () => "asked", "paused")).toBe("paused");
    await settled(); expect((await board(null, false)).players).toBe(1);
    expect(await soft(async () => "asked", "paused")).toBe("asked");
  });
  it.each([true, false])("shows the board as soon as it can, on a server that only gets views (one in memory: %s)", async (copy) => {
    fake.table.clear(); db.__store = new DynamoStore("t"); await finish({ token: await play(someone()), name: "Ash" });
    db.__store = new DynamoStore("t"); if (copy) expect((await board(null, false)).top).toHaveLength(1);
    const view = async () => { const t = performance.now(), b = await board(null, false); return { open: b.open, top: b.top.length, quick: performance.now() - t < 200 }; };
    fake.mode = "stall"; vi.setSystemTime(Date.now() + 60000);
    await Promise.all([1, 2, 3].map(() => soft((s) => s.warm(), undefined)));
    expect(await view()).toEqual({ open: copy, top: copy ? 1 : 0, quick: true });
    await sleep(2300); // that look has failed by now
    // The table is back, but takes longer than the pause waits.
    fake.mode = "ok"; fake.delay = 60; fake.table.get("board#1")!.set("other", { pk: { S: "board#1" }, sk: { S: "other" }, name: { S: "Bo" }, score: { N: "1" }, at: { S: "x" } });
    vi.setSystemTime(Date.now() + 5100);
    expect(await view()).toMatchObject({ open: true, top: copy ? 1 : 2 }); await sleep(150);
    expect(await view()).toMatchObject({ open: true, top: 2 });
    fake.count(); await begin({ player: someone() }); expect(fake.count()).toMatchObject({ PutItem: 1 }); // and so does everything else
  }, 15000);
  it("counts the player in their own standing, saved or not, on any server", async () => {
    fake.table.clear(); vi.useRealTimers(); vi.useFakeTimers({ now: LIVE, toFake: ["Date"], shouldAdvanceTime: true });
    const a = db.__store = new DynamoStore("t"), b = new DynamoStore("t"), player = someone(), last = { above: 3, players: 4 };
    for (let i = 0; i < 3; i++) await finish({ token: await play(someone()), name: "Ash" });
    db.__store = b; await board(null, false); db.__store = a;
    let token = (await begin({ player })).token;
    for (let i = 0; i < 7; i++) { const r = await answer({ token: (await ask({ token })).token, giveUp: true }); if ("token" in r) token = r.token; }
    fake.mode = "throttle"; fake.only = ({ op }) => op === "TransactWriteItems";
    expect(await finish({ token, name: "Low" })).toMatchObject({ saved: false, standing: last });
    fake.mode = "ok"; expect(await finish({ token, name: "Low" })).toMatchObject({ saved: true, standing: last });
    vi.setSystemTime(Date.now() + 10000); db.__store = b; // this one's copy is from before
    expect(await start({ mode: "daily", player }, false)).toMatchObject({ done: true, standing: last });
    await sleep(50); expect(await finish({ token })).toMatchObject({ standing: last });
  }, 15000);
  it("leaves no timer behind", async () => {
    db.__store = new FileStore(null); vi.useRealTimers(); vi.useFakeTimers();
    await soft(async () => 1, 0); expect(vi.getTimerCount()).toBe(0);
  });
  // The ceiling is far under what the crowd asks for, so most calls are refused at least once.
  it("puts everybody who finished on the board, with a crowd over the ceiling", async () => {
    fake.table.clear(); fake.count(); vi.useRealTimers(); vi.useFakeTimers({ now: LIVE, toFake: ["Date"], shouldAdvanceTime: true });
    db.__store = new DynamoStore("t"); Object.assign(fake, { maxWrites: 150, delay: 4 });
    const crowd = Array.from({ length: 40 }, someone);
    await Promise.all(crowd.map(async (p) => { await sleep(Math.random() * 1500); await finish({ token: await play(p, {}, 100), name: p.slice(0, 12) }); }));
    const refused = fake.calls.filter((c) => c.status === "ThrottlingException").length;
    const missing = () => crowd.filter((p) => !names(1).includes(p));
    for (let i = 0; i < 80 && missing().length; i++) await sleep(500);
    expect(refused).toBeGreaterThan(100);
    expect(missing()).toEqual([]);
  }, 60000);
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
