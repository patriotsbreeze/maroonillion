import "server-only";
import { randomUUID } from "node:crypto";
import houseList from "@content/verified/houses.json";
import { promptsOn, warmupPrompts, type Answer, type Prompt } from "./bank";
import { now } from "./clock";
import { match, norm } from "./match";
import { cleanName } from "./names";
import { CATEGORY_LABEL, GRACE_MS, SECONDS } from "./rules";
import { soft } from "./store";
import { addDays, chicagoDay, chicagoMidnight, dayFromNumber, dayNumber, LAUNCH_AT, nextMidnight } from "./time";
import { open, seal, type Run } from "./token";

export class GameError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

export const HOUSES = (houseList as { houses: { name: string; hall: string }[] }).houses;
const PREVIEW = 100000; // Preview runs sit on their own board, away from real players.

const promptsFor = (r: Pick<Run, "mode" | "day">) => (r.mode === "warmup" ? warmupPrompts : promptsOn(r.day));
const boardDay = (r: Run) => (r.pre ? r.day + PREVIEW : r.day);
const runKey = (r: Run) => ({ id: r.id, day: boardDay(r), player: r.player });
const tallyKey = (r: Run, p: Prompt) => (r.pre ? `preview:${p.id}` : p.id);

export function status(preview: boolean) {
  const t = now(), live = t >= LAUNCH_AT;
  // Before launch everybody can play day 0. The preview pass skips ahead to day 1.
  const today = live ? dayNumber(chicagoDay(t)) : preview ? 1 : 0;
  return { now: t, launchAt: LAUNCH_AT, live, preview: preview && !live, today, nextAt: live ? nextMidnight(t) : LAUNCH_AT };
}

export async function start(body: Record<string, unknown>, preview: boolean) {
  const st = status(preview);
  const mode = body.mode === "archive" ? "archive" : body.mode === "warmup" ? "warmup" : "daily";
  const player = String(body.player ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
  if (player.length < 8) throw new GameError(400, "bad_player");
  const day = mode === "archive" ? Number(body.day) : mode === "daily" ? st.today : 0;
  if (mode === "archive" && day >= st.today && !st.live) throw new GameError(403, "locked");
  if (mode === "archive" && !(Number.isInteger(day) && day >= 0 && day < st.today)) throw new GameError(400, "bad_day");

  const run: Run = { id: randomUUID(), mode, day, player, i: 0, s: null, p: [], ...(st.preview ? { pre: true } : {}) };
  if (mode === "daily") {
    const saved = await soft((s) => s.openRun(runKey(run)), null);
    if (saved) {
      run.id = saved.run.id;
      // Stop at the first gap, so that a lost write cannot pair answers with the wrong prompts.
      const gap = saved.picks.findIndex((p, i) => p.idx !== i || !p.answered_at), locked = gap < 0 ? saved.picks : saved.picks.slice(0, gap);
      run.p = locked.map((p) => ({ a: p.answer, pts: p.points ?? 0 }));
      run.i = locked.length;
      if (saved.run.finished_at) return { done: true, day, ...(await recap(run)) };
    }
  }
  return { token: seal(run), day, index: run.i, total: promptsFor(run).length, picks: await pickViews(run) };
}

function need(body: Record<string, unknown>): { run: Run; prompts: Prompt[]; prompt: Prompt } {
  const run = open(body.token);
  if (!run) throw new GameError(400, "bad_token");
  const prompts = promptsFor(run);
  if (run.i >= prompts.length) throw new GameError(409, "finished");
  return { run, prompts, prompt: prompts[run.i] };
}

/** Shows the next prompt and starts its clock. The question is not sent before this. */
export async function ask(body: Record<string, unknown>) {
  const { run, prompts, prompt } = need(body);
  const t = now();
  let began = run.s ?? t;
  if (run.mode === "daily") began = await soft((s) => s.startPick(runKey(run), run.i, tallyKey(run, prompt), t), began);
  const sent = now();
  if (began === t) began = sent; // this call started the clock, so the wait for the database is not the player's time
  run.s = began;
  return {
    token: seal(run), index: run.i, total: prompts.length, prompt: prompt.prompt, hint: prompt.hint ?? null,
    category: CATEGORY_LABEL[prompt.category], left: Math.max(0, SECONDS * 1000 - (sent - began)),
  };
}

async function reveal(run: Run, prompt: Prompt, answer: Answer | null) {
  const counts = await soft((s) => s.tally(tallyKey(run, prompt)), {} as Record<string, number>);
  const n = Object.values(counts).reduce((a, b) => a + b, 0);
  const deeper = prompt.answers.filter((x) => x !== answer && x.tier > (answer?.tier ?? 0)).sort((a, b) => b.tier - a.tier);
  // Rotate by day, so that a repeated prompt shows different answers.
  const spin = deeper.length ? run.day % Math.max(1, deeper.filter((x) => x.tier === deeper[0].tier).length) : 0;
  const src = answer ? prompt.sources[answer.src[0]] : null;
  return {
    answer: answer?.a ?? null, points: answer?.tier ?? 0, note: answer?.note ?? null,
    source: src ? { url: src.url, title: src.title } : null,
    // A percentage of six people is noise, so wait for a crowd.
    share: answer && n >= 25 ? Math.max(1, Math.round((100 * (counts[answer.a] ?? 0)) / n)) : null,
    deeper: deeper[spin] ? { a: deeper[spin].a, tier: deeper[spin].tier, note: deeper[spin].note ?? null } : null,
  };
}

export async function answer(body: Record<string, unknown>) {
  const { run, prompt } = need(body);
  if (run.s === null) throw new GameError(409, "not_asked");
  const t = now(), late = t - run.s > SECONDS * 1000 + GRACE_MS;
  const guess = String(body.guess ?? "").slice(0, 80);
  let found: Answer | null = null;
  if (!late && !body.giveUp) {
    const m = match(guess, prompt.answers, prompt.exact);
    if (m.kind === "miss" || m.kind === "many") return { result: "miss" as const, many: m.kind === "many" };
    if (m.kind === "close") return { result: "close" as const, suggestion: prompt.answers[m.index].a };
    found = prompt.answers[m.index];
  }
  if (run.mode === "daily") {
    const kept = await soft((s) => s.lockPick(runKey(run), run.i, found?.a ?? null, found?.tier ?? 0, t), null);
    if (kept) found = prompt.answers.find((x) => x.a === kept.answer) ?? null;
  }
  const view = await reveal(run, prompt, found);
  run.p.push({ a: found?.a ?? null, pts: found?.tier ?? 0 });
  run.i++; run.s = null;
  return { result: found ? ("hit" as const) : ("out" as const), token: seal(run), ...view, score: run.p.reduce((s, p) => s + p.pts, 0) };
}

const pickViews = async (run: Run) => {
  const prompts = promptsFor(run);
  return run.p.map((p, i) => ({ prompt: prompts[i].prompt, answer: p.a, points: p.pts }));
};
async function recap(run: Run) {
  const prompts = promptsFor(run);
  const picks = run.p.map((p, i) => {
    const best = prompts[i].answers.filter((x) => x.tier === 100 && x.a !== p.a);
    return { prompt: prompts[i].prompt, answer: p.a, points: p.pts, best: best.length ? best[run.day % best.length].a : null };
  });
  const score = run.p.reduce((s, p) => s + p.pts, 0);
  const standing = run.mode === "daily" ? await soft((s) => s.rank(boardDay(run), score), null) : null;
  return { score, picks, standing };
}

export async function finish(body: Record<string, unknown>) {
  const run = open(body.token);
  if (!run) throw new GameError(400, "bad_token");
  if (run.i < promptsFor(run).length) throw new GameError(409, "unfinished");
  // A run may end after midnight, but not a day later with yesterday's answers open in Past days.
  const inTime = run.pre || now() < chicagoMidnight(addDays(dayFromNumber(run.day), 1)) + 36e5;
  if (run.mode === "daily" && inTime) {
    const house = HOUSES.some((h) => h.name === body.house) || body.house === "Off campus" ? String(body.house) : null;
    await soft(async (s) => {
      const saved = await s.openRun(runKey(run)), prompts = promptsFor(run);
      if (saved.run.id !== run.id || saved.run.finished_at) return;
      // Fill in any answer whose write was lost, so that the board shows the score the player saw.
      const have = new Set(saved.picks.filter((p) => p.answered_at).map((p) => p.idx));
      await Promise.all(run.p.map(async (p, i) => {
        if (have.has(i)) return;
        await s.startPick(runKey(run), i, tallyKey(run, prompts[i]), now()); await s.lockPick(runKey(run), i, p.a, p.pts, now());
      }));
      await s.finish(runKey(run), cleanName(body.name), house, now());
    }, undefined, 5000);
  }
  return recap(run);
}

/** Files a guess against the prompt that was just played. */
export async function report(body: Record<string, unknown>) {
  const run = open(body.token), guess = norm(String(body.guess ?? "").slice(0, 80));
  if (!run || run.i < 1 || !guess) throw new GameError(400, "bad_report");
  const prompt = promptsFor(run)[run.i - 1];
  if (!prompt) throw new GameError(400, "bad_report");
  await soft((s) => s.report(prompt.id, guess), undefined);
  return { ok: true };
}

/** What a tester thought of day 0. Kept with the reports, under "feedback". */
export async function feedback(body: Record<string, unknown>) {
  const run = open(body.token), text = String(body.text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  if (!run || run.mode !== "daily" || run.day !== 0 || run.i < promptsFor(run).length || !text) throw new GameError(400, "bad_feedback");
  // Say so if it was not kept, so that the player can send it again.
  if (!(await soft(async (s) => { await s.report("feedback", text); return true; }, false))) throw new GameError(503, "server");
  return { ok: true };
}

export async function board(dayParam: string | null, preview: boolean) {
  const st = status(preview);
  const day = dayParam ? Number(dayParam) : st.today;
  if (!Number.isInteger(day) || day < 0 || day > st.today) return { day: st.today, top: [], houses: [], players: 0, open: false };
  const b = await soft((s) => s.board(st.preview ? day + PREVIEW : day), null);
  return b ? { day, open: true, ...b } : { day, top: [], houses: [], players: 0, open: false };
}
