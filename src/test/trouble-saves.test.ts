import { describe, expect, it, vi } from "vitest";
import { promptsOn } from "@/lib/bank";
import { DynamoStore } from "@/lib/dynamo";
import { answer, ask, board, finish, start } from "@/lib/game";
import { FileStore, soft } from "@/lib/store";
import { settled } from "./settled";
import { open } from "@/lib/token";
import { fake, db, sleep, someone, LIVE, begin, play } from "./server-kit";

vi.mock("@/lib/fresh", async (real) => (await import("./settled")).watched(await real()));
describe("a database in trouble", () => {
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
  it("puts the player on the board although their first start was lost and their second was refused", async () => {
    fake.table.clear(); const store = db.__store = new DynamoStore("t"), player = someone(), first = await begin({ player, first: true }); // the reply never came
    vi.spyOn(store, "openRun").mockRejectedValueOnce(new Error("refused"));
    const second = await begin({ player, first: true }); expect(open(second.token)!.id).toBe(open(first.token)!.id);
    expect(open((await begin({ player: someone() })).token)!.id).not.toBe(open(first.token)!.id);
    const token = await play(player); expect(await finish({ token, name: "Ash" })).toMatchObject({ saved: true });
    expect((await board(null, false)).top.map((x) => x.name)).toEqual(["Ash"]);
  });
  it("does not give a new clock when the write that started it was lost", async () => {
    fake.table.clear(); const store = db.__store = new DynamoStore("t");
    vi.spyOn(store, "openRun").mockRejectedValueOnce(new Error("refused"));
    const s = await begin({ player: someone(), first: true }); expect(s.ask!.left).toBe(25000);
    vi.setSystemTime(LIVE + 20000);
    expect((await ask({ token: s.ask!.token })).left).toBeLessThanOrEqual(5000);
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
});
