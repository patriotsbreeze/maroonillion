import { describe, expect, it, vi } from "vitest";
import { DynamoStore } from "@/lib/dynamo";
import { board, finish } from "@/lib/game";
import { FileStore, glance, soft, type Store } from "@/lib/store";
import { fake, db, sleep, someone, LIVE, play, names } from "./server-kit";

vi.mock("@/lib/fresh", async (real) => (await import("./settled")).watched(await real()));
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
});
