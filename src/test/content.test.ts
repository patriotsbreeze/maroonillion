import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { match } from "@/lib/match";
import { CATEGORIES, TIERS } from "@/lib/rules";
import { promptsForDay } from "@/lib/schedule";

type P = { id: string; category: string; prompt: string; exact?: boolean; checked?: string; answers: { a: string; tier: number; aliases?: string[] }[] };
const read = (k: string): P[] => JSON.parse(fs.readFileSync(`content/verified/${k}.json`, "utf8"));
const files = [...CATEGORIES, "warmup", "day0"];
/** Days written so far. Each category file holds one prompt per day; day 0 and the warm-up have their own files. */
const DAYS = 30;

describe("question bank", () => {
  for (const k of files) it(`${k}: every answer and alias scores as itself`, () => {
    for (const p of read(k)) p.answers.forEach((x, i) => {
      for (const g of [x.a, ...(x.aliases ?? [])]) {
        const m = match(g, p.answers, p.exact);
        expect(m, `${p.id}: "${g}" should be ${x.a}`).toMatchObject({ kind: "hit", index: i });
      }
    });
  });
  it("has a prompt per category per day, no id twice, and nothing left over from testing", () => {
    const all = files.flatMap(read), ids = all.map((p) => p.id), total = DAYS * CATEGORIES.length + 3 + 7;
    expect(ids.length).toBe(total);
    expect(new Set(ids).size).toBe(total);
    expect(new Set(all.map((p) => p.prompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim())).size).toBe(total);
    expect(all.filter((p) => /placeholder/i.test(JSON.stringify(p))).map((p) => p.id)).toEqual([]);
  });
  it("has one day 0 prompt per category, in order", () => {
    const day0 = read("day0");
    expect(day0.map((p) => p.category)).toEqual([...CATEGORIES]);
    expect(day0.filter((p) => !p.id.startsWith("day0-")).map((p) => p.id)).toEqual([]);
  });
  it("has an answer in every tier of every prompt", () => {
    const short = files.flatMap(read).filter((p) => TIERS.some((t) => !p.answers.some((x) => x.tier === t)));
    expect(short.map((p) => p.id)).toEqual([]);
  });
  it("runs every written day before anything repeats", () => {
    const sizes = Object.fromEntries(CATEGORIES.map((c) => [c, read(c).length])) as Record<(typeof CATEGORIES)[number], number>;
    const seen = new Set(Array.from({ length: DAYS }, (_, d) => promptsForDay(d + 1, sizes)).flat().map((x) => `${x.category}${x.index}`));
    expect(seen.size).toBe(DAYS * CATEGORIES.length);
  });
});
