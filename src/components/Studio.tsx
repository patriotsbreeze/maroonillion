"use client";
import { useEffect, useRef, useState } from "react";
import { stationAt, type Phase, type Theme } from "@/themes/types";
import { Stage } from "./Stage";

// Loaded one at a time, so a mistake in one version does not break the others.
const LOAD: Record<string, () => Promise<Theme>> = {
  descent: () => import("@/themes/descent").then((m) => m.descent),
  elevator: () => import("@/themes/elevator").then((m) => m.elevator),
  kuvia: () => import("@/themes/kuvia").then((m) => m.kuvia),
  quad: () => import("@/themes/quad").then((m) => m.quad),
};
const TIERS = [0, 10, 30, 60, 85, 100] as const;
/** Plausible tiers for n answers that land near a total. */
const spread = (total: number, n: number) => { let left = total; return Array.from({ length: n }, (_, i) => { const want = left / (n - i), t = [...TIERS].sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]; left -= t; return t as number; }); };
/** Same markup and class names as Game.tsx, with fixed state, so art and CSS can be checked at any point. */
export function Studio(q: Record<string, string>) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => { void (LOAD[q.v] ?? LOAD.descent)().then(setTheme); }, [q.v]);
  return theme ? <Bench q={q} theme={theme} /> : null;
}

function Bench({ q, theme }: { q: Record<string, string>; theme: Theme }) {
  const panel = useRef<HTMLDivElement>(null);
  const pos = Number(q.pos ?? 0), phase = (q.phase ?? "ask") as Phase, tier = TIERS.find((t) => t === Number(q.tier)) ?? 60;
  const index = Math.min(6, Math.floor(pos / 100)), here = stationAt(theme, pos);
  const points = phase === "done" ? spread(pos, 7) : phase === "reveal" ? [...spread(pos - tier, index), tier] : spread(pos, index);
  const extra = theme.extra?.({ phase, index, total: 7, category: "Hyde Park", points, score: pos, dayLabel: "No. 1" });
  return (
    <main className="game" data-theme={theme.id} data-phase={phase} data-tier={phase === "reveal" ? tier : undefined}>
      <Stage theme={theme} panel={panel} state={{ phase, target: pos, index, tier: phase === "reveal" ? tier : null, clock: () => 0.6 }} />
      <nav className="bar">
        {phase !== "home" && <button className="icon">⌂</button>}<span className="gap" />
        {(phase === "home" || phase === "done") && <><button className="chip">How to play</button><button className="chip">Stats</button><button className="chip">Board</button></>}
        <button className="icon">♪</button>
      </nav>
      {phase === "home" && (
        <section className="home">
          <h1 className="logo">Maroonillion</h1><p className="tag">{theme.tagline}</p>
          <div className="card start" ref={panel}>
            {q.locked ? <><p className="opens">Opens Tuesday, January 5</p>
              <div className="count">{["14 days", "03 hr", "22 min", "09 sec"].map((x) => <span key={x}><b>{x.split(" ")[0]}</b>{x.split(" ")[1]}</span>)}</div>
              <button className="go">Warm up with 3 questions</button></> : <>
              <div className="who"><label>Name<input placeholder="For the board" /></label><label>House<select><option>None</option></select></label></div>
              <button className="go">{theme.words.start}</button><div className="row"><button className="link">Past days</button><button className="link">Warm-up</button></div></>}
          </div>
          <p className="foot">No. 1 · An unofficial student project. Not affiliated with the University of Chicago or Krillion.</p>
        </section>
      )}
      {(phase === "ask" || phase === "reveal") && (
        <section className="play">
          <header className="hud"><span className="where"><small>{theme.words.rail}</small>{here.name}</span><span className="pts"><b>{pos}</b> pts</span></header>
          <div className="card ask" ref={panel}>
            {extra}
            <div className="meta"><span>No. 1 · {index + 1} of 7</span><span className="cat">Hyde Park</span></div>
            {phase === "ask" && <div className="time"><i style={{ transform: "scaleX(0.6)" }} /><b>15</b></div>}
            <h2 className="prompt">Name a Metra Electric stop between downtown and Hyde Park.</h2>
            {phase === "ask" && <p className="hint">Current stations only.</p>}
            {phase === "reveal" && (
              <div className="verdict" data-tier={tier}>
                <p className="answer">{tier ? "McCormick Place" : "Time's up"}</p>
                <p className="tier"><i className="gem" />{theme.tiers[tier]}<b>+{tier}</b></p>
                {tier > 0 && <p className="fact">The platform sits underneath the convention center.</p>}
                <p className="deeper">Deeper cut: <b>18th Street</b> (100)</p>
                {tier > 0 && <a className="src" href="#">Source: Metra station list</a>}
              </div>
            )}
            <form>
              <input className="guess" readOnly={phase === "reveal"} placeholder="Your answer" />
              <div className="row">{phase === "ask" ? <><button type="button" className="link">{theme.words.skip}</button><button type="button" className="go">{theme.words.lock}</button></>
                : <button type="button" className="go">{theme.words.next}</button>}</div>
            </form>
          </div>
        </section>
      )}
      {phase === "done" && (
        <section className="end"><div className="card done" ref={panel}>
          {extra}<p className="meta"><span>No. 1</span><span>01/05</span></p>
          <h2 className="total"><b>{pos}</b><small>/ 700</small></h2><p className="landed">{here.name}</p><p className="fact">{here.line}</p>
          <ol className="picks">{points.map((p, i) => <li key={i} data-tier={p}><i className="gem" /><span><small>Name a UChicago library.</small>{p ? "Eckhart Library" : "No answer"}{p < 100 && <em>Rarest: Yerkes Observatory Library</em>}</span><b>{p}</b></li>)}</ol>
          <div className="row"><button className="go">Share</button><button className="chip">Board</button><button className="chip">{theme.words.again}</button></div>
        </div></section>
      )}
      {(phase === "ask" || phase === "reveal") && <ol className="rail">
        {theme.stations.map((s) => <li key={s.at} style={{ "--at": s.at / 700 } as React.CSSProperties} data-past={pos >= s.at || undefined}><span>{s.name}</span></li>)}
        <li className="me" style={{ "--at": pos / 700 } as React.CSSProperties} /></ol>}
    </main>
  );
}
