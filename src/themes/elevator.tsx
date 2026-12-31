import "./elevator.css";
import type { Theme } from "./types";
import { Slip } from "./elevator/Slip";

export const elevator: Theme = {
  id: "elevator", name: "A2 Elevator", tagline: "The Reg elevator has more buttons than it should.", artHeight: 270,
  stations: [
    { at: 0, name: "1 Lobby", line: "The doors opened and closed. You are still in the lobby." },
    { at: 100, name: "Ex Libris", line: "Technically still the first floor. The elevator counts it anyway." },
    { at: 200, name: "A-Level", line: "Everyone here has a midterm and nobody has slept." },
    { at: 300, name: "B-Level", line: "The shelves move. Check the aisle for people before you press the button." },
    { at: 400, name: "Mansueto vault", line: "Room for three and a half million volumes, and the cranes know where each one goes." },
    { at: 500, name: "Steam tunnels", line: "Not a public floor. The button was taped over." },
    { at: 600, name: "Racquets court", line: "Nobody has brought a racquet in some time. Mind the graphite." },
    { at: 700, name: "Chicago Pile-1", line: "Critical. Mind the gap." },
  ],
  tiers: { 0: "Overdue", 10: "Core Requirement", 30: "Elective", 60: "Upper Level", 85: "Deep Stacks", 100: "One in a Maroonillion" },
  words: { start: "Call the elevator", next: "Close doors", last: "Get your receipt", lock: "Stamp it", skip: "Skip", rail: "Floor", again: "Lobby" },
  how: ["Seven prompts a day, the same for everyone.", "25 seconds to name one thing that fits.", "The obvious answer scores 10. The most obscure ones score 100.", "Wrong guesses cost nothing but time. Your first right answer locks in.", "Every 100 points is one more button. One run a day, new prompts at midnight, Chicago time."],
  // The painting code is large, so the page does not wait for it.
  scene: () => import("./elevator/scene").then((m) => m.elevatorScene()),
  extra: (p) => <Slip {...p} />,
};
