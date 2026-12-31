import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { post } from "@/lib/api";
import { load, record } from "@/lib/save";

describe("what the browser gets", () => {
  // Follows every import, also a lazy one, from each file that says "use client".
  const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${d}/${f.name}`] : []));
  const seen = new Set<string>(), outside = new Set<string>();
  const follow = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, id] of fs.readFileSync(file, "utf8").replace(/^import type .*$/gm, "").matchAll(/(?:from|import)\s*\(?\s*["'`]([^"'`]+)["'`]/g)) {
      const at = id.startsWith("@/") ? id.replace("@/", "src/") : id.startsWith(".") ? path.join(path.dirname(file), id) : "";
      const found = at && [at, `${at}.ts`, `${at}.tsx`, `${at}/index.ts`].find((f) => /\.tsx?$/.test(f) && fs.existsSync(f));
      if (found) follow(found); else outside.add(id);
    }
  };
  files("src").filter((f) => /^["']use client["']/.test(fs.readFileSync(f, "utf8"))).forEach(follow);
  it("no questions or answers, only the houses", () => {
    expect(seen).toContain("src/components/Game.tsx");
    expect(seen).toContain("src/themes/kuvia/scene.ts");
    expect([...outside].filter((id) => /content/.test(id))).toEqual(["@content/verified/houses.json"]);
  });
  it("nothing meant for the server", () => expect([...outside].filter((id) => /^server-only$|^node:|aws/.test(id))).toEqual([]));
});

describe("sending", () => {
  const reply = (status: number, body: unknown = {}, headers = {}) => () => Promise.resolve(new Response(JSON.stringify(body), { status, headers }));
  const drop = () => Promise.reject(new TypeError("Failed to fetch"));
  const go = async (steps: (() => Promise<Response>)[], action = "ask", tries?: number) => {
    vi.useFakeTimers();
    const f = vi.fn(() => (steps.length > 1 ? steps.shift()! : steps[0])()); vi.stubGlobal("fetch", f);
    const out = post(action, {}, tries).then((r) => r, (e) => e.code ?? e.message);
    await vi.runAllTimersAsync();
    return [await out, f.mock.calls.length];
  };
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("tries a busy server three times", async () => {
    expect(await go([reply(503), reply(429), reply(200, { a: 1 })])).toEqual([{ a: 1 }, 3]);
    expect(await go([reply(429)])).toEqual(["busy", 3]);
    expect(await go([reply(502, { error: { code: "502" } })])).toEqual(["server", 3]);
  });
  it("tries a dropped connection twice", async () => {
    expect(await go([drop, reply(200, { a: 1 })])).toEqual([{ a: 1 }, 2]);
    expect(await go([drop])).toEqual(["Failed to fetch", 2]);
    expect((await go([() => Promise.resolve(new Response('{"resu'))]))[1]).toBe(2); // cut off half way
  });
  it("takes no for an answer", async () => expect(await go([reply(403, { error: "locked" })])).toEqual(["locked", 1]));
  it("tries once when told to", async () => {
    expect(await go([reply(503)], "report", 1)).toEqual(["server", 1]);
    expect(await go([drop], "feedback", 1)).toEqual(["Failed to fetch", 1]);
  });
  it("does not use up the clock on an answer", async () => {
    expect(await go([reply(503, {}, { "Retry-After": "3" })], "answer")).toEqual(["server", 2]);
  });
});

it("a save from before runs could be owed still loads", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ player: "abcdefgh-1", name: "Ash", days: {} }), setItem: () => {} });
  expect(load()).toMatchObject({ name: "Ash", owed: [], live: null });
  vi.unstubAllGlobals();
});

it("a day is written down once, and the same run only adds to it", () => {
  const a = { prompt: "p", answer: "x", points: 60 }, first = record({}, 0, 60, [a]);
  expect(first[0]).toMatchObject({ score: 60, ranked: true });
  expect(record(first, 0, 60, [{ ...a, best: "y" }])[0]).toEqual({ ...first[0], picks: [{ ...a, best: "y" }] });
  expect(record(first, 0, 100, [{ ...a, answer: "z", points: 100 }])).toBe(first); // another run on the same day
  expect(record({ 0: { ...first[0], ranked: false, score: 100 } }, 0, 60, [a])[0]).toMatchObject({ score: 60, ranked: true }); // a replay gives way
});
