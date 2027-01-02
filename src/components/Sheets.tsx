"use client";
import { useEffect, useState } from "react";
import { Dialog } from "./Dialog";
import { get, type Board } from "@/lib/api";
import { stats, type Save } from "@/lib/save";
import { addDays, dayFromNumber, dayNumber, LAUNCH_DAY } from "@/lib/time";
import type { Theme } from "@/themes/types";

const pretty = (day: string, o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(Date.parse(day + "T00:00:00Z"));

export function HowTo({ theme, onClose }: { theme: Theme; onClose: () => void }) {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <ul className="how">{theme.how.map((l) => <li key={l}>{l}</li>)}</ul>
      <table className="tiers"><tbody>
        {([10, 30, 60, 85, 100] as const).map((t) => <tr key={t} data-tier={t}><td><i className="gem" />{theme.tiers[t]}</td><td>{t}</td></tr>)}
      </tbody></table>
      <p className="fine">Points are set by how obscure we think an answer is. If a right answer gets marked wrong, send it in from the next screen and we will check it.</p>
    </Dialog>
  );
}

export function StatsSheet({ save, today, theme, onClose }: { save: Save; today: number; theme: Theme; onClose: () => void }) {
  const s = stats(save, today), max = Math.max(1, ...Object.values(s.tiers));
  return (
    <Dialog title="Your record" onClose={onClose}>
      <dl className="stats">
        {([["Played", s.played], ["Streak", s.streak], ["Longest", s.longest], ["Average", s.average], ["Best", s.best]] as const)
          .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="bars">
        {([100, 85, 60, 30, 10, 0] as const).map((t) => (
          <div key={t} data-tier={t}><span>{theme.tiers[t]}</span><b style={{ width: `${(100 * (s.tiers[t] ?? 0)) / max}%` }} /><em>{s.tiers[t] ?? 0}</em></div>
        ))}
      </div>
      <p className="fine">Kept in this browser. Clearing your site data clears this too.</p>
    </Dialog>
  );
}

export function Archive({ save, today, onPick, onClose }: { save: Save; today: number; onPick: (n: number) => void; onClose: () => void }) {
  const [month, setMonth] = useState(() => dayFromNumber(Math.max(1, today)).slice(0, 7));
  const first = `${month}-01`, lead = new Date(first + "T00:00:00Z").getUTCDay();
  const next = addDays(first, 32).slice(0, 7), prev = addDays(first, -1).slice(0, 7);
  const len = Math.round((Date.parse(`${next}-01`) - Date.parse(first)) / 864e5);
  return (
    <Dialog title="Past days" onClose={onClose}>
      <div className="cal-head">
        <button type="button" className="icon" disabled={month <= LAUNCH_DAY.slice(0, 7)} onClick={() => setMonth(prev)} aria-label="Previous month">‹</button>
        <strong>{pretty(first, { month: "long", year: "numeric" })}</strong>
        <button type="button" className="icon" disabled={next > dayFromNumber(Math.max(1, today)).slice(0, 7)} onClick={() => setMonth(next)} aria-label="Next month">›</button>
      </div>
      <div className="cal">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="dow">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: len }, (_, i) => {
          const n = dayNumber(addDays(first, i)), done = save.days[n];
          return (
            <button key={i} type="button" disabled={n < 0 || n >= today} data-done={!!done || undefined} onClick={() => onPick(n)}
              aria-label={`${pretty(addDays(first, i))}${done ? `, scored ${done.score}` : ""}`}>
              {i + 1}<small>{done ? done.score : n >= 0 && n < today ? `#${n}` : ""}</small>
            </button>
          );
        })}
      </div>
      <p className="fine">{today > 1 ? "Replays do not count for the leaderboard or your streak." : "Day 1 has to end before it can be a past day."}</p>
    </Dialog>
  );
}

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
export function BoardSheet({ name, day, today, onClose }: { name: string; day: number; today: number; onClose: () => void }) {
  const me = tidy(name), now = day === today && day > 0;
  const [b, setB] = useState<Board | null | "error">(null);
  const [tab, setTab] = useState<"people" | "houses">("people");
  useEffect(() => { get<Board>(`board?day=${day}`).then(setB, () => setB("error")); }, [day]);
  return (
    <Dialog title={day === 0 ? "Day 0 board" : now ? "Today's board" : `Board for No. ${day}`} onClose={onClose}>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "people"} onClick={() => setTab("people")}>Players</button>
        <button type="button" role="tab" aria-selected={tab === "houses"} onClick={() => setTab("houses")}>House Cup</button>
      </div>
      {b === null ? <p>Loading…</p> : b === "error" || !b.open ? <p>The board is not reachable right now. Your own score is still saved here.</p>
        : tab === "people" ? (b.top.length ? (
          <ol className="board">{b.top.map((r, i) => <li key={i} data-me={(me && r.name === me) || undefined}><span>{r.name}{r.house && <small>{r.house}</small>}</span><b>{r.score}</b></li>)}</ol>
        ) : <p>{now ? "Nobody has finished yet today. First place is free." : day === 0 && today === 0 ? "Nobody has finished yet. First place is free." : "Nobody finished that day."}</p>)
        : b.houses.length ? (
          <ol className="board">{b.houses.map((r) => <li key={r.house}><span>{r.house}<small>{r.players} players</small></span><b>{r.average}</b></li>)}</ol>
        ) : <p>A house joins once three of its people have played{now ? " today" : ""}. Average score decides it.</p>}
      {b && b !== "error" && b.open && <p className="fine">{b.players} {b.players === 1 ? "player" : "players"} finished{now ? " today" : ""}.</p>}
    </Dialog>
  );
}
