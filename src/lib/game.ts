import "server-only";
import { randomUUID } from "node:crypto";
import houseList from "@content/verified/houses.json";
import { promptsOn, warmupPrompts, type Answer, type Prompt } from "./bank";
import { now } from "./clock";
import { later } from "./fresh";
import { match, norm, prepare } from "./match";
import { cleanName } from "./names";
import { CATEGORY_LABEL, GRACE_MS, SECONDS } from "./rules";
import { glance, soft, store, type Store } from "./store";
import { statusAt } from "./status";
import { addDays, chicagoMidnight, dayFromNumber } from "./time";
import { open, seal, type Run } from "./token";

export class GameError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

const HOUSES = (houseList as { houses: { name: string; hall: string }[] }).houses;
const PREVIEW = 100000; // Preview runs sit on their own board, away from real players.

const promptsFor = (r: Pick<Run, "mode" | "day">) => (r.mode === "warmup" ? warmupPrompts : promptsOn(r.day));
const boardDay = (r: Run) => (r.pre ? r.day + PREVIEW : r.day);
const runKey = (r: Run) => ({ id: r.id, day: boardDay(r), player: r.player });
const tallyKey = (r: Run, p: Prompt) => (r.pre ? `preview:${p.id}` : p.id);

const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export const status = (preview: boolean) => statusAt(now(), preview);

/** Gets a new server ready before anybody plays on it: signs in to the database and sorts the day's answer lists. */
export async function warmUp(days: number[]) {
  const connected = soft((s) => s.warm(), undefined);
  for (const d of days) for (const p of promptsOn(d)) { prepare(p.answers); await new Promise((ok) => setImmediate(ok)); } // let others in between
  await connected;
}

export async function start(body: Record<string, unknown>, preview: boolean) {
  const st = status(preview);
  const mode = body.mode === "archive" ? "archive" : body.mode === "warmup" ? "warmup" : "daily";
  const player = String(body.player ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
  if (player.length < 8) throw new GameError(400, "bad_player");
  const day = mode === "archive" ? Number(body.day) : mode === "daily" ? st.today : 0;
  // The browser opens the doors by its own clock. If that is fast, it must not get the day before instead.
  if (mode === "daily" && Number.isInteger(body.expect) && Number(body.expect) > day) throw new GameError(403, "locked");
  if (mode === "archive" && day >= st.today && !st.live) throw new GameError(403, "locked");
  if (mode === "archive" && !(Number.isInteger(day) && day >= 0 && day < st.today)) throw new GameError(400, "bad_day");

  const run: Run = { id: randomUUID(), mode, day, player, i: 0, s: null, p: [], ...(st.preview ? { pre: true } : {}) };
  const prompts = promptsFor(run), first = body.first === true;
  if (first) prepare(prompts[0].answers); // before the clock starts
  const t = now();
  let clock: number | undefined;
  if (mode === "daily") {
    const saved = await soft((s) => s.openRun(runKey(run), first ? { prompt: tallyKey(run, prompts[0]), now: t } : undefined), null);
    if (saved) {
      run.id = saved.run.id;
      // Stop at the first gap, so that a lost write cannot pair answers with the wrong prompts.
      const gap = saved.picks.findIndex((p, i) => p.idx !== i || !p.answered_at), locked = gap < 0 ? saved.picks : saved.picks.slice(0, gap);
      run.p = locked.map((p) => ({ a: p.answer, pts: p.points ?? 0 }));
      run.i = locked.length;
      if (saved.run.finished_at) return { done: true, day, ...(await recap(run)), saved: true };
      const asked = saved.picks.find((p) => p.idx === run.i);
      if (asked) clock = Date.parse(asked.started_at);
    }
  }
  const token = seal(run), picks = pickViews(run);
  return { token, day, index: run.i, total: prompts.length, picks, ...(first && run.i < prompts.length ? { ask: await show(run, t, clock) } : {}) };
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
  const { run, prompt } = need(body);
  prepare(prompt.answers); // before the clock starts
  return show(run, now());
}

/** `clock` is when the prompt was first asked, if the database has just said so. */
async function show(run: Run, t: number, clock?: number) {
  const prompts = promptsFor(run), prompt = prompts[run.i];
  let began = clock ?? run.s ?? t;
  if (run.mode === "daily" && clock === undefined) began = await soft((s) => s.startPick(runKey(run), run.i, tallyKey(run, prompt), t), began);
  const sent = now();
  if (began === t) began = sent; // this call started the clock, so the wait for the database is not the player's time
  run.s = began;
  return {
    token: seal(run), index: run.i, total: prompts.length, prompt: prompt.prompt, hint: prompt.hint ?? null,
    category: CATEGORY_LABEL[prompt.category], left: Math.max(0, SECONDS * 1000 - (sent - began)),
  };
}

function reveal(run: Run, prompt: Prompt, answer: Answer | null, counts: Record<string, number>) {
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
    if (m.kind === "hit") found = prompt.answers[m.index];
    // Time ran out with this in the box, so there is nobody left to ask what they meant.
    else if (body.last === true) found = m.kind === "close" ? prompt.answers[m.index] : null;
    else if (m.kind === "close") return { result: "close" as const, suggestion: prompt.answers[m.index].a };
    else return { result: "miss" as const, many: m.kind === "many" };
  }
  // Read how others answered while this answer is being stored. Warm-up answers are not counted.
  const counting = run.mode === "warmup" ? {} : glance((s) => s.tally(tallyKey(run, prompt)), {} as Record<string, number>, 600);
  if (run.mode === "daily") {
    const kept = await soft((s) => s.lockPick(runKey(run), run.i, found?.a ?? null, found?.tier ?? 0, t), null);
    if (kept) found = prompt.answers.find((x) => x.a === kept.answer) ?? null;
  }
  const view = reveal(run, prompt, found, await counting);
  run.p.push({ a: found?.a ?? null, pts: found?.tier ?? 0 });
  run.i++; run.s = null;
  return { result: found ? ("hit" as const) : ("out" as const), token: seal(run), ...view, score: run.p.reduce((s, p) => s + p.pts, 0) };
}

const pickViews = (run: Run) => {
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
  const standing = run.mode === "daily" ? await glance((s) => s.rank(boardDay(run), score), null, 1000) : null;
  return { score, picks, standing };
}

export async function finish(body: Record<string, unknown>) {
  const run = open(body.token);
  if (!run) throw new GameError(400, "bad_token");
  if (run.i < promptsFor(run).length) throw new GameError(409, "unfinished");
  // A run may end after midnight, but not a day later with yesterday's answers open in Past days.
  const inTime = run.pre || now() < chicagoMidnight(addDays(dayFromNumber(run.day), 1)) + 36e5;
  // Only false if the board should have got this run and did not. The browser then sends it again.
  let saved = true;
  if (run.mode === "daily" && inTime && store()) {
    const house = HOUSES.some((h) => h.name === body.house) || body.house === "Off campus" ? String(body.house) : null;
    const key = runKey(run), name = cleanName(body.name), at = now();
    const save = async (s: Store) => {
      const old = (await s.peekRun(key)) ?? (await s.openRun(key)), prompts = promptsFor(run);
      if (old.run.id !== run.id || old.run.finished_at) return true;
      // Fill in any answer whose write was lost, so that the board shows the score the player saw.
      const have = new Set(old.picks.filter((p) => p.answered_at).map((p) => p.idx)), whole = run.p.every((_, i) => have.has(i));
      await Promise.all(run.p.map(async (p, i) => {
        if (have.has(i)) return;
        await s.startPick(key, i, tallyKey(run, prompts[i]), at); await s.lockPick(key, i, p.a, p.pts, at);
      }));
      await s.finish(key, name, house, at, whole ? old.picks.reduce((n, p) => n + (p.points ?? 0), 0) : undefined);
      return true;
    };
    saved = await soft(save, false, 3500);
    // Keep trying after the reply, in case the player has closed the page. A repeat is safe: the first finish wins.
    if (!saved) void later(async () => {
      for (const wait of [1, 3, 8, 15]) { await sleep(wait * 1000 * (0.7 + Math.random() * 0.6)); if (await soft(save, false, 3500)) return; }
    });
  }
  return { ...(await recap(run)), saved };
}

/** Guesses already reported on this server, by run and question, so that one player cannot send them forever. */
const reported = new Map<string, Set<string>>();

/** Files a guess against the prompt that was just played. */
export async function report(body: Record<string, unknown>) {
  const run = open(body.token), guess = norm(String(body.guess ?? "").slice(0, 80));
  if (!run || run.i < 1 || !guess) throw new GameError(400, "bad_report");
  const prompt = promptsFor(run)[run.i - 1];
  if (!prompt) throw new GameError(400, "bad_report");
  if (reported.size > 5000) reported.clear();
  const key = `${run.id}:${run.i}`, sent = reported.get(key) ?? new Set();
  // The page offers three guesses at most, so nobody real gets to six.
  if (sent.has(guess) || sent.size >= 5) return { ok: true };
  reported.set(key, sent.add(guess));
  await soft((s) => s.report(prompt.id, guess), undefined);
  return { ok: true };
}

/** What a tester thought of day 0. One each: sending it again replaces it. */
export async function feedback(body: Record<string, unknown>) {
  const run = open(body.token), text = String(body.text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  if (!run || run.mode !== "daily" || run.day !== 0 || run.i < promptsFor(run).length || !text) throw new GameError(400, "bad_feedback");
  // Say so if it was not kept, so that the player can send it again.
  if (!(await soft(async (s) => { await s.feedback(run.player, text, now()); return true; }, false))) throw new GameError(503, "server");
  return { ok: true };
}

export async function board(dayParam: string | null, preview: boolean) {
  const st = status(preview);
  const day = dayParam ? Number(dayParam) : st.today;
  if (!Number.isInteger(day) || day < 0 || day > st.today) return { day: st.today, top: [], houses: [], players: 0, open: false };
  const b = await glance((s) => s.board(st.preview ? day + PREVIEW : day), null, 2500);
  return b ? { day, open: true, ...b } : { day, top: [], houses: [], players: 0, open: false };
}
