import "./descent.css";
import type { Theme } from "./types";

export const descent: Theme = {
  id: "descent", name: "A1 Descent", tagline: "Rarer answers go deeper under the Reg.", artHeight: 270,
  stations: [
    { at: 0, name: "Front steps", line: "You never made it through the turnstile." },
    { at: 100, name: "Ex Libris", line: "You stopped for coffee. The line is still moving, technically." },
    { at: 200, name: "A-Level", line: "Fluorescent light, cold pizza, a proof that ends at 'clearly'." },
    { at: 300, name: "B-Level", line: "The shelves move. Nobody has spoken here since October." },
    { at: 400, name: "Mansueto vault", line: "Robot cranes fetch the books down here. They were not expecting you." },
    { at: 500, name: "Steam tunnels", line: "Warm, loud, and not on the campus tour. Someone left a flip-flop." },
    { at: 600, name: "Under Stagg Field", line: "The old racquets court. Not squash. Somebody left a stack of graphite." },
    { at: 700, name: "Chicago Pile-1", line: "Critical. Please do not touch the rod." },
  ],
  tiers: { 0: "Overdue", 10: "Core Requirement", 30: "Elective", 60: "Upper Level", 85: "Deep Stacks", 100: "One in a Maroonillion" },
  words: { start: "Go down", next: "Keep going down", last: "See how deep you got", lock: "Lock in", skip: "Skip", rail: "Level", again: "Back up" },
  how: ["Seven prompts a day, the same for everyone.", "25 seconds to name one thing that fits.", "The obvious answer scores 10. The most obscure ones score 100. Points lower the cart.", "Wrong guesses cost nothing but time. Your first right answer locks in.", "One run a day. New prompts at midnight, Chicago time."],
  // The painting code is large, so the page does not wait for it.
  scene: () => import("./descent/scene").then((m) => m.descentScene()),
  extra: ({ phase, index, total, points }) => phase === "ask" || phase === "reveal" ? (
    <span className="tabs7" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} data-now={i === index || undefined} data-tier={i < points.length && i !== index ? points[i] : undefined} />)}</span>
  ) : null,
};
