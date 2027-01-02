import { describe, expect, it, vi } from "vitest";
import { DynamoStore } from "@/lib/dynamo";
import { finish } from "@/lib/game";
import { fake, db, sleep, someone, LIVE, play, names } from "./server-kit";

vi.mock("@/lib/fresh", async (real) => (await import("./settled")).watched(await real()));
describe("a database in trouble", () => {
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
