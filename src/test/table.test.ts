import { describe, expect, it, vi } from "vitest";
import { promptsOn } from "@/lib/bank";
import { DynamoStore } from "@/lib/dynamo";
import { answer, ask, board, finish, warmUp } from "@/lib/game";
import { fake, db, sleep, someone, begin, play } from "./server-kit";

vi.mock("@/lib/fresh", async (real) => (await import("./settled")).watched(await real()));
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
