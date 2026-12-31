"use client";
import { useState } from "react";
import { post } from "@/lib/api";

const FEEL = ["Too easy", "About right", "Too hard"];
/** Day 0 only: what testers thought, one tap or a few words. */
export function Feedback({ token }: { token: string }) {
  const [feel, setFeel] = useState(""), [text, setText] = useState(""), [state, setState] = useState<"" | "busy" | "sent" | "failed">("");
  if (state === "sent") return <p className="fact" role="status">Sent. Thank you for testing.</p>;
  const all = [feel && `[${feel}]`, text.trim()].filter(Boolean).join(" ");
  return (
    <form className="feedback" onSubmit={(e) => {
      e.preventDefault(); if (!all || state === "busy") return;
      setState("busy"); post("feedback", { token, text: all }, 1).then(() => setState("sent"), () => setState("failed"));
    }}>
      <p className="fact">You are testing this. How was it?</p>
      <div className="feels">{FEEL.map((f) => <button key={f} type="button" aria-pressed={feel === f} onClick={() => setFeel(feel === f ? "" : f)}>{f}</button>)}</div>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={280} aria-label="What would you change?" placeholder="What would you change?" autoComplete="off" />
      {state === "failed" && <p className="nope" role="alert">That did not send. Try again.</p>}
      <button type="submit" className="chip" disabled={!all || state === "busy"}>Send</button>
    </form>
  );
}
