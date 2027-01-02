import "server-only";
import campus from "@content/verified/campus.json";
import academics from "@content/verified/academics.json";
import lore from "@content/verified/lore.json";
import people from "@content/verified/people.json";
import hydepark from "@content/verified/hydepark.json";
import chicago from "@content/verified/chicago.json";
import wildcard from "@content/verified/wildcard.json";
import warmup from "@content/verified/warmup.json";
import dayZero from "@content/verified/day0.json";
import { CATEGORIES, type Category, type Tier } from "./rules";
import { promptsForDay } from "./schedule";

export type Answer = { a: string; tier: Tier; aliases?: string[]; note?: string; src: number[] };
export type Prompt = {
  id: string; category: Category | "warmup"; prompt: string; hint?: string; rule: string;
  /** Codes that differ by one letter: no typo help. */
  exact?: boolean;
  sources: { url: string; title: string }[]; answers: Answer[];
};
const stop = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const tidy = (list: unknown) => (list as Prompt[]).map((p) => ({ ...p, prompt: stop(p.prompt), hint: p.hint ? stop(p.hint) : undefined }));
export const bank: Record<Category, Prompt[]> = {
  campus: tidy(campus), academics: tidy(academics), lore: tidy(lore), people: tidy(people),
  hydepark: tidy(hydepark), chicago: tidy(chicago), wildcard: tidy(wildcard),
};
const sizes = Object.fromEntries(CATEGORIES.map((c) => [c, bank[c].length])) as Record<Category, number>;

export const warmupPrompts = tidy(warmup);
/** Day 0 is the open rehearsal before launch. It has its own seven questions, so it gives nothing away. */
const zero = tidy(dayZero);
export const promptsOn = (dayNo: number): Prompt[] =>
  dayNo === 0 ? zero : promptsForDay(dayNo, sizes).map(({ category, index }) => bank[category][index]);
