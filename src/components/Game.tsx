"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ApiError, get, post, type Ask, type Recap, type Reply, type Reveal, type Start, type Status } from "@/lib/api";
import { MAX_SCORE, SECONDS } from "@/lib/rules";
import { change, isOurs, load, setSpace, stats, type Save, type SavedPick } from "@/lib/save";
import { play, setMuted } from "@/lib/sound";
import { dayFromNumber } from "@/lib/time";
import { stationAt, type Phase, type Theme } from "@/themes/types";
import { Archive, BoardSheet, HowTo, StatsSheet } from "./Sheets";
import { Feedback } from "./Feedback";
import { Stage } from "./Stage";

type Mode = "daily" | "archive" | "warmup";
type House = { name: string; hall: string };
const SQUARE: Record<number, string> = { 100: "🔥", 85: "🟥", 60: "🟧", 30: "🟨", 10: "⬜", 0: "⬛" };
const ERRORS: Record<string, string> = {
  locked: "Not open yet. Doors open January 5.", bad_token: "This run got lost. Go home and start again.",
  server: "Something broke on our side. Try again.", offline: "You look offline. Check your connection and try again.",
  slow: "That took too long. Try again.",
};
const errorText = (e: unknown) => ERRORS[e instanceof ApiError ? e.code : (e as Error)?.name === "TimeoutError" ? "slow" : "offline"] ?? ERRORS.server;
const brief = (s: string) => (s.length > 24 ? `${s.slice(0, 23).trimEnd()}…` : s);

function Countdown({ to, skew }: { to: number; skew: number }) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const s = Math.max(0, Math.floor((to - Date.now() - skew) / 1000)), d = Math.floor(s / 86400);
  const parts: [number, string][] = [[Math.floor((s % 86400) / 3600), "hr"], [Math.floor((s % 3600) / 60), "min"], [s % 60, "sec"]];
  if (d) parts.unshift([d, d === 1 ? "day" : "days"]);
  return <div className="count" role="timer">{parts.map(([n, u]) => <span key={u}><b>{String(n).padStart(2, "0")}</b>{u}</span>)}</div>;
}

export function Game({ theme, switcher }: { theme: Theme; switcher?: React.ReactNode }) {
  const [save, setSave] = useState<Save | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [houses, setHouses] = useState<House[]>([]);
  const [phase, setPhase] = useState<Phase>("home");
  const [mode, setMode] = useState<Mode>("daily");
  const [day, setDay] = useState(0);
  const [token, setToken] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  const [out, setOut] = useState<Reveal | null>(null);
  const [recap, setRecap] = useState<Recap | null>(null);
  const [picks, setPicks] = useState<SavedPick[]>([]);
  const [text, setText] = useState("");
  const [close, setClose] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [shake, setShake] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [sheet, setSheet] = useState<"how" | "stats" | "archive" | "board" | null>(null);
  const [missed, setMissed] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState("");
  const [down, setDown] = useState(""); // the last status check failed

  const panel = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), prime = useRef<HTMLInputElement>(null), barFill = useRef<HTMLElement>(null), startButton = useRef<HTMLButtonElement>(null), result = useRef<HTMLHeadingElement>(null);
  const ends = useRef(0), busy = useRef(false), shownAt = useRef(0), skew = useRef(0), timedOut = useRef(false), textNow = useRef("");
  const mine = useRef<Save | null>(null), run = useRef(0), skipped = useRef(false), closeAt = useRef(0), sharing = useRef(false);
  const fails = useRef(0), retryAt = useRef(0), tries = useRef(0), again = useRef<ReturnType<typeof setTimeout>>(undefined);
  textNow.current = text;

  const keep = useCallback((s: Save) => { mine.current = s; setSave(s); }, []);
  const update = useCallback((f: (s: Save) => Save) => { if (mine.current) keep(change(mine.current, f)); }, [keep]);
  /** Leaves the current run. Replies still on their way are ignored from here on. */
  const leave = useCallback(() => {
    run.current++; busy.current = false;
    setPhase("home"); setPicks([]); setRecap(null); setOut(null); setAsk(null); setNote(""); setClose(null); setProblem("");
  }, []);

  const refresh = useCallback(async () => {
    clearTimeout(again.current);
    try {
      const s = await get<Status>("status");
      skew.current = s.now - Date.now();
      // Preview runs are kept apart, so testing never uses up a real day.
      if (setSpace(s.preview ? "preview" : "live")) { if (mine.current) leave(); mine.current = null; }
      const x = load(mine.current); keep(x); setMuted(x.muted);
      setStatus(s); setDown(""); tries.current = 0;
    } catch (e) {
      setDown(errorText(e));
      // Wait longer each time, and not all at the same moment as everybody else.
      again.current = setTimeout(() => void refresh(), Math.min(30, 2 ** ++tries.current) * (0.6 + Math.random() * 0.8) * 1000);
    }
  }, [keep, leave]);
  useEffect(() => {
    void refresh(); get<House[]>("houses").then(setHouses, () => {});
    const back = () => { if (document.visibilityState === "visible") void refresh(); };
    const other = (e: StorageEvent) => { if (mine.current && isOurs(e.key)) keep(load(mine.current)); };
    document.addEventListener("visibilitychange", back); addEventListener("online", back); addEventListener("storage", other);
    return () => { clearTimeout(again.current); document.removeEventListener("visibilitychange", back); removeEventListener("online", back); removeEventListener("storage", other); };
  }, [refresh, keep]);
  // Open the doors, or turn the day over, without a reload.
  useEffect(() => {
    if (!status) return;
    const wait = Math.min(status.nextAt - Date.now() - skew.current + 300 + Math.random() * 2500, 2 ** 31 - 1);
    const id = setTimeout(() => void refresh(), Math.max(1000, wait));
    return () => clearTimeout(id);
  }, [status, refresh]);
  // Keep the card above a phone keyboard.
  useEffect(() => {
    const v = window.visualViewport; if (!v) return;
    const f = () => {
      document.documentElement.style.setProperty("--vvh", `${v.height}px`);
      document.documentElement.toggleAttribute("data-keys", v.height < window.innerHeight * 0.75);
      if (v.offsetTop) window.scrollTo(0, 0);
    };
    f(); v.addEventListener("resize", f); v.addEventListener("scroll", f);
    return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); };
  }, []);

  const score = picks.reduce((s, p) => s + p.points, 0);
  const total = ask?.total ?? 7, today = status?.today ?? 0;
  const doneToday = save?.days[today]?.ranked ? save.days[today] : null;
  const early = !!status && status.today < 1; // before launch, day 0 is what there is to play

  const unfinished = save?.live?.mode === "daily" && save.live.day === today - 1 ? save.live.day : 0;

  const fetchPrompt = useCallback(async (tok: string, m: Mode, d: number, done: SavedPick[]) => {
    const me = run.current, a = await post<Ask>("ask", { token: tok });
    if (m !== "warmup" && me === run.current) update((s) => ({ ...s, live: { token: a.token, day: d, mode: m, picks: done } }));
    if (me !== run.current) return;
    fails.current = 0; retryAt.current = 0; skipped.current = false;
    setAsk(a); setToken(a.token); setText(""); setClose(null); setNote(""); setOut(null); setMissed([]); setSent([]);
    ends.current = performance.now() + a.left; timedOut.current = false; shownAt.current = performance.now();
    setLeft(Math.ceil(a.left / 1000)); setPhase("ask");
  }, [update]);

  const finishRun = useCallback(async (tok: string, m: Mode, d: number) => {
    const me = run.current, s = mine.current;
    const r = await post<Recap>("finish", { token: tok, name: s?.name, house: s?.house });
    if (m !== "warmup") update((x) => ({
      ...x, live: null,
      days: x.days[d]?.ranked ? x.days : { ...x.days, [d]: { score: r.score, picks: r.picks, ranked: m === "daily", at: Date.now() } },
    }));
    if (me !== run.current) return;
    setRecap(r); setPicks(r.picks); setPhase("done"); play("done");
  }, [update]);

  const begin = useCallback(async (m: Mode, d?: number) => {
    const save = mine.current;
    if (busy.current || !save) return;
    const me = ++run.current, want = d ?? today;
    busy.current = true; setProblem(""); setSheet(null); setRecap(null); setPicks([]); setToken(""); setMode(m); play("start");
    prime.current?.focus({ preventScroll: true }); // inside the tap, so phones open the keyboard; the real box takes over
    try {
      const live = save.live;
      if (live && m !== "warmup" && live.mode === m && live.day === want) {
        try { setDay(live.day); setPicks(live.picks); await fetchPrompt(live.token, m, live.day, live.picks); return; }
        catch (e) {
          if (!(e instanceof ApiError)) throw e;
          if (e.code === "finished") { await finishRun(live.token, m, live.day); return; }
          if (e.code !== "bad_token" || me !== run.current) throw e;
          setPicks([]); update((s) => ({ ...s, live: null }));
          if (m === "daily" && want !== today) throw e;
        }
      }
      const r = await post<Start>("start", { mode: m, day: d, player: save.player });
      if (me !== run.current) return;
      setDay(r.day); setPicks(r.picks);
      if ("done" in r) {
        setRecap(r); setPhase("done");
        update((s) => ({ ...s, live: s.live?.mode === "daily" && s.live.day === r.day ? null : s.live, days: { ...s.days, [r.day]: { score: r.score, picks: r.picks, ranked: true, at: Date.now() } } }));
        return;
      }
      if (r.index >= r.total) await finishRun(r.token, m, r.day); else await fetchPrompt(r.token, m, r.day, r.picks);
    } catch (e) {
      if (me !== run.current) return;
      setProblem(errorText(e)); setPhase("home"); if (e instanceof ApiError && e.code === "locked") void refresh();
      requestAnimationFrame(() => { if (document.activeElement === prime.current) startButton.current?.focus(); });
    } finally { if (me === run.current) busy.current = false; }
  }, [today, fetchPrompt, finishRun, update, refresh]);

  const send = useCallback(async (guess: string, giveUp = false) => {
    if (busy.current || phase !== "ask" || !ask) return;
    if (!giveUp && !guess.trim()) return;
    const me = run.current;
    busy.current = true; skipped.current = giveUp && !timedOut.current;
    try {
      let r = await post<Reply>("answer", { token, guess, giveUp });
      if (r.result === "miss" || r.result === "close") {
        if (timedOut.current) r = await post<Reply>("answer", r.result === "close" ? { token, guess: r.suggestion } : { token, giveUp: true });
        else {
          if (me !== run.current) return;
          play("miss");
          if (r.result === "close") { setClose(r.suggestion); setNote(""); closeAt.current = performance.now(); }
          else if (r.many) { setClose(null); setNote(`More than one answer fits “${brief(guess.trim())}”. Be more specific.`); setShake((n) => n + 1); }
          else { setClose(null); setMissed((x) => [...new Set([...x, guess.trim()])].slice(-3)); setNote(`“${brief(guess.trim())}” is not on our list. Try another.`); setShake((n) => n + 1); if (textNow.current === guess) input.current?.select(); }
          return;
        }
      }
      if (r.result === "miss" || r.result === "close") return;
      const hit = r, all = [...picks, { prompt: ask.prompt, answer: hit.answer, points: hit.points }];
      // Keep the answer even if the player went home before the reply came.
      if (mode !== "warmup") update((s) => (me === run.current || (s.live?.mode === mode && s.live.day === day) ? { ...s, live: { token: hit.token, day, mode, picks: all } } : s));
      if (me !== run.current) return;
      setOut(hit); setToken(hit.token); setPicks(all); setClose(null); setNote(""); setPhase("reveal");
      shownAt.current = performance.now(); play(hit.result === "hit" ? hit.points : "out");
    } catch (e) {
      if (me !== run.current) return;
      retryAt.current = performance.now() + Math.min(15, 2 ** fails.current++) * 1000;
      if (e instanceof ApiError && e.code === "bad_token") { setProblem(errorText(e)); setPhase("home"); update((s) => ({ ...s, live: null })); }
      else setNote(errorText(e));
    } finally { if (me === run.current) busy.current = false; }
  }, [ask, day, mode, phase, picks, token, update]);

  const next = useCallback(async () => {
    if (busy.current || phase !== "reveal" || performance.now() - shownAt.current < 450) return;
    const me = run.current;
    busy.current = true; input.current?.focus({ preventScroll: true });
    try { if (picks.length >= total) await finishRun(token, mode, day); else await fetchPrompt(token, mode, day, picks); }
    catch (e) { if (me === run.current) setNote(errorText(e)); }
    finally { if (me === run.current) busy.current = false; }
  }, [phase, picks, total, finishRun, token, mode, day, fetchPrompt]);

  // The clock.
  useEffect(() => {
    if (phase !== "ask") return;
    let last = -1;
    const id = setInterval(() => {
      const ms = ends.current - performance.now(), s = Math.max(0, Math.ceil(ms / 1000));
      if (barFill.current) barFill.current.style.transform = `scaleX(${Math.max(0, ms) / (SECONDS * 1000)})`;
      if (s !== last) { last = s; setLeft(s); if (s <= 5 && s > 0) play("tick"); }
      if (ms <= 0 && !busy.current && performance.now() >= retryAt.current) {
        timedOut.current = true; // Whatever is typed counts as the last guess.
        const g = textNow.current.trim(); void send(g, !g);
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, send, ask]);

  // Return key also works when the text box is not focused.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || sheet || (e.target as HTMLElement).closest("button,a,input,select,dialog")) return;
      if (phase === "reveal") { e.preventDefault(); void next(); }
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [phase, next, sheet]);

  const submit = (e: FormEvent) => { e.preventDefault(); if (phase === "reveal") void next(); else if (!close) void send(text); else if (performance.now() - closeAt.current > 350) void send(close); };
  const home = () => { leave(); void refresh(); };
  // On the results screen, start a screen reader at the score.
  useEffect(() => { if (phase === "done") result.current?.focus({ preventScroll: true }); }, [phase]);

  // A warm-up has three prompts but still covers the whole journey.
  const target = phase === "home" ? 0 : mode === "warmup" ? Math.round((score / (total * 100)) * MAX_SCORE) : score;
  const here = stationAt(theme, target);
  const share = async () => {
    const label = mode === "warmup" ? "warm-up" : `#${day}`;
    const msg = `Maroonillion ${label}\n${picks.map((p) => SQUARE[p.points]).join("")} ${score}/${picks.length * 100}\n${theme.words.rail}: ${here.name}\n${location.origin}`;
    if (sharing.current) return;
    sharing.current = true; setProblem("");
    try {
      if (matchMedia("(pointer: coarse)").matches && navigator.share) {
        try { await navigator.share({ text: msg }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
      }
      await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { setProblem("Could not copy. Your browser blocked it."); } finally { sharing.current = false; }
  };

  const clock = useCallback(() => (phase === "ask" ? Math.max(0, (ends.current - performance.now()) / (SECONDS * 1000)) : 1), [phase]);
  const streak = useMemo(() => (save ? stats(save, today).streak : 0), [save, today]);
  const byHall = useMemo(() => Object.entries(houses.reduce<Record<string, House[]>>((m, h) => ({ ...m, [h.hall]: [...(m[h.hall] ?? []), h] }), {})), [houses]);
  const playing = phase === "ask" || phase === "reveal";
  const dayLabel = mode === "warmup" ? "Warm-up" : day === 0 ? "Day 0" : `No. ${day}`;
  const extra = theme.extra?.({ phase, index: ask?.index ?? 0, total, category: ask?.category ?? null, points: picks.map((p) => p.points), score: target, dayLabel });

  return (
    <main className="game" data-theme={theme.id} data-phase={phase} data-tier={phase === "reveal" ? out?.points ?? 0 : undefined}>
      <Stage theme={theme} panel={panel} state={{ phase, target, index: ask?.index ?? 0, tier: phase === "reveal" ? out?.points ?? 0 : null, clock }} />

      <input ref={prime} className="prime" tabIndex={-1} aria-hidden="true" autoComplete="off" />

      <p className="sr" aria-live="polite">{phase === "ask" && ask ? `Question ${ask.index + 1}. ${ask.prompt} ${ask.hint ?? ""}` : ""}</p>

      <nav className="bar">
        {phase !== "home" && <button type="button" className="icon" onClick={home} aria-label="Home">⌂</button>}
        <span className="gap" />
        {!playing && <>
          <button type="button" className="chip" onClick={() => setSheet("how")}>How to play</button>
          <button type="button" className="chip" onClick={() => setSheet("stats")}>Stats</button>
          {status && <button type="button" className="chip" onClick={() => setSheet("board")}>Board</button>}
        </>}
        <button type="button" className="icon" aria-pressed={save?.muted ?? false} aria-label={save?.muted ? "Turn sound on" : "Turn sound off"}
          onClick={() => update((s) => { setMuted(!s.muted); return { ...s, muted: !s.muted }; })}>{save?.muted ? "♪̸" : "♪"}</button>
      </nav>

      {phase === "home" && (
        <section className="home">
          <h1 className="logo">Maroonillion</h1>
          <p className="tag">{theme.tagline}</p>
          <div className="card start" ref={panel}>
            {(problem || down) && <p className="problem" role="alert">{problem || down}</p>}
            {down && <p><button type="button" className="chip" onClick={() => void refresh()}>Try again</button></p>}
            {!status || !save ? <p className="loading">{down ? "" : "Loading…"}</p> : (
              <>
                {doneToday ? (
                  <>
                    <p className="opens">{early ? `Day 0: ${doneToday.score} points. Day 1 opens in` : `Today: ${doneToday.score} points. Next one in`}</p>
                    <Countdown to={status.nextAt} skew={skew.current} />
                    <button type="button" className="go" onClick={() => { setToken(""); setMode("daily"); setDay(today); setPicks(doneToday.picks); setRecap(null); setPhase("done"); }}>{early ? "See your run" : <>See today&apos;s run</>}</button>
                  </>
                ) : (
                  <>
                    {early && <p className="opens">Day 0 is open. Day 1 is Tuesday, January 5</p>}
                    <div className="who">
                      <label>Name<input value={save.name} maxLength={16} placeholder="For the board" autoComplete="off"
                        onChange={(e) => update((s) => ({ ...s, name: e.target.value }))} /></label>
                      <label>House<select value={save.house} onChange={(e) => update((s) => ({ ...s, house: e.target.value }))}>
                        <option value="">None</option><option>Off campus</option>
                        {byHall.map(([hall, list]) => <optgroup key={hall} label={hall}>{list.map((h) => <option key={h.name}>{h.name}</option>)}</optgroup>)}
                      </select></label>
                    </div>
                    <button type="button" className="go" ref={startButton} onClick={() => void begin("daily")}>{save.live?.mode === "daily" && save.live.day === today ? "Pick up where you left off" : theme.words.start}</button>
                  </>
                )}
                {unfinished > 0 && <button type="button" className="link" onClick={() => void begin("daily", unfinished)}>Finish yesterday&apos;s run, No. {unfinished}</button>}
                <div className="row">
                  {!early && <button type="button" className="link" onClick={() => setSheet("archive")}>Past days</button>}
                  <button type="button" className="link" onClick={() => void begin("warmup")}>Warm-up</button>
                </div>
              </>
            )}
          </div>
          <p className="foot">{status && <>{early ? "Day 0" : `No. ${today}`}{streak > 0 && <> · {streak} day streak</>} · </>}An unofficial student project. Not affiliated with the University of Chicago or Krillion.</p>
        </section>
      )}

      {playing && ask && (
        <section className="play">
          <header className="hud">
            <span className="where"><small>{theme.words.rail}</small>{here.name}</span>
            <span className="pts"><b>{score}</b> pts</span>
          </header>
          <div className="card ask" ref={panel} data-shake={shake ? shake % 2 : undefined}>
            {extra}
            <div className="meta"><span>{dayLabel} · {ask.index + 1} of {total}</span><span className="cat">{ask.category}</span></div>
            {phase === "ask" && <div className="time" data-low={left <= 5 || undefined}><i ref={barFill} /><b>{left}</b></div>}
            <h2 className="prompt" id="prompt">{ask.prompt}</h2>
            {phase === "ask" && ask.hint && <p className="hint" id="hint">{ask.hint}</p>}
            {phase === "reveal" && out && (
              <div className="verdict" data-tier={out.points} role="status">
                <p className="answer">{out.answer ?? (skipped.current ? "Skipped" : "Time's up")}</p>
                <p className="tier"><i className="gem" />{theme.tiers[out.points as 0 | 10 | 30 | 60 | 85 | 100]}<b>+{out.points}</b></p>
                {out.note && <p className="fact">{out.note}</p>}
                {out.share !== null && <p className="fact">{out.share}% of players said this.</p>}
                {out.deeper && <p className="deeper">{out.points ? "Deeper cut" : "Would have worked"}: <b>{out.deeper.a}</b> ({out.deeper.tier})</p>}
                {out.source && <a className="src" href={out.source.url} target="_blank" rel="noreferrer">Source: {out.source.title}</a>}
                {missed.length > 0 && <p className="should">Should have counted?{missed.map((g) => (
                  <button key={g} type="button" className="link" disabled={sent.includes(g)} onClick={() => { setSent((x) => [...x, g]); void post("report", { token, guess: g }).catch(() => setSent((x) => x.filter((y) => y !== g))); }}>
                    {sent.includes(g) ? "Sent, thanks" : g}</button>))}</p>}
              </div>
            )}
            <form onSubmit={submit} autoComplete="off" onKeyDown={(e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); }}>
              <input ref={input} className="guess" value={text} readOnly={phase === "reveal"} aria-label="Your answer" aria-describedby="prompt hint" placeholder="Your answer" enterKeyHint={phase === "reveal" ? "next" : "go"}
                autoCorrect="off" autoCapitalize="off" spellCheck={false} maxLength={80} autoFocus
                onChange={(e) => { setText(e.target.value); setClose(null); setNote(""); }} />
              {close && <p className="close" role="status">Did you mean <button type="submit">{close}</button>?</p>}
              {note && <p className="nope" role="status">{note}</p>}
              <div className="row">
                {phase === "ask" ? <>
                  <button key="skip" type="button" className="link" onClick={() => void send("", true)}>{theme.words.skip}</button>
                  <button key="lock" type="submit" className="go">{theme.words.lock}</button>
                </> : <button key="next" type="submit" className="go">{picks.length >= total ? theme.words.last : theme.words.next}</button>}
              </div>
            </form>
          </div>
        </section>
      )}

      {phase === "done" && (
        <section className="end">
          <div className="card done" ref={panel}>
            {extra}
            <p className="meta"><span>{dayLabel}</span><span>{mode === "warmup" ? "" : mode === "archive" ? "Replay" : day === 0 ? "Before the doors open" : dayFromNumber(day).slice(5).replace("-", "/")}</span></p>
            <h2 className="total" ref={result} tabIndex={-1}><b>{score}</b><small>/ {picks.length * 100}</small></h2>
            <p className="landed">{here.name}</p>
            <p className="fact">{here.line}</p>
            <ol className="picks">
              {picks.map((p, i) => (
                <li key={i} data-tier={p.points}>
                  <i className="gem" /><span><small>{p.prompt}</small>{p.answer ?? "No answer"}{p.best && p.points < 100 && <em>Rarest: {p.best}</em>}</span><b>{p.points}</b>
                </li>
              ))}
            </ol>
            {recap?.standing && recap.standing.players > 1 && <p className="fact">You are {recap.standing.above + 1} of {recap.standing.players} so far.</p>}
            {problem && <p className="problem" role="alert">{problem}</p>}
            {day === 0 && mode === "daily" && token && <Feedback token={token} />}
            <div className="row">
              <button type="button" className="go" onClick={() => void share()}>{copied ? "Copied" : "Share"}</button>
              {mode === "daily" && <button type="button" className="chip" onClick={() => setSheet("board")}>Board</button>}
              <button type="button" className="chip" onClick={home}>{theme.words.again}</button>
            </div>
          </div>
        </section>
      )}

      {phase !== "home" && phase !== "done" && (
        <ol className="rail" aria-hidden="true">
          {theme.stations.map((s) => <li key={s.at} style={{ "--at": s.at / MAX_SCORE } as React.CSSProperties} data-past={target >= s.at || undefined}><span>{s.name}</span></li>)}
          <li className="me" style={{ "--at": target / MAX_SCORE } as React.CSSProperties} />
        </ol>
      )}

      {switcher}
      {sheet === "how" && <HowTo theme={theme} onClose={() => setSheet(null)} />}
      {sheet === "stats" && save && <StatsSheet save={save} today={today} theme={theme} onClose={() => setSheet(null)} />}
      {sheet === "archive" && save && <Archive save={save} today={today} onPick={(n) => void begin("archive", n)} onClose={() => setSheet(null)} />}
      {sheet === "board" && <BoardSheet name={save?.name ?? ""} day={phase === "done" && mode === "daily" ? day : today} today={today} onClose={() => setSheet(null)} />}
    </main>
  );
}
