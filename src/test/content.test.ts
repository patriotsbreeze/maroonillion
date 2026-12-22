import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { match } from "@/lib/match";
import { CATEGORIES } from "@/lib/rules";
import { promptsForDay } from "@/lib/schedule";

type P = { id: string; prompt: string; exact?: boolean; checked?: string; answers: { a: string; tier: number; aliases?: string[] }[] };
const read = (k: string): P[] => JSON.parse(fs.readFileSync(`content/verified/${k}.json`, "utf8"));
const files = [...CATEGORIES, "warmup"];

describe("question bank", () => {
  for (const k of files) it(`${k}: every answer and alias scores as itself`, () => {
    for (const p of read(k)) p.answers.forEach((x, i) => {
      for (const g of [x.a, ...(x.aliases ?? [])]) {
        const m = match(g, p.answers, p.exact);
        expect(m, `${p.id}: "${g}" should be ${x.a}`).toMatchObject({ kind: "hit", index: i });
      }
    });
  });
  it("has 70 daily prompts, no id twice, and nothing left over from testing", () => {
    const all = files.flatMap(read), ids = all.map((p) => p.id);
    expect(ids.length).toBe(73);
    expect(new Set(ids).size).toBe(73);
    expect(new Set(all.map((p) => p.prompt)).size).toBe(73);
    expect(all.filter((p) => /placeholder/i.test(JSON.stringify(p))).map((p) => p.id)).toEqual([]);
  });
  it("runs ten days before anything repeats", () => {
    const sizes = Object.fromEntries(CATEGORIES.map((c) => [c, read(c).length])) as Record<(typeof CATEGORIES)[number], number>;
    const seen = new Set(Array.from({ length: 10 }, (_, d) => promptsForDay(d + 1, sizes)).flat().map((x) => `${x.category}${x.index}`));
    expect(seen.size).toBe(70);
  });
});
