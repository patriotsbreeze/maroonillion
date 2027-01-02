import "./kuvia.css";
import { Band } from "./kuvia/band";
import type { Theme } from "./types";
export const kuvia: Theme = {
  id: "kuvia", name: "C1 Kuvia", tagline: "It is 6 a.m. in January. Walk to the Point before the sun comes up.", artHeight: 270,
  stations: [
    { at: 0, name: "Cobb Gate", line: "You negotiated with the alarm. You are still in bed." },
    { at: 100, name: "Botany Pond", line: "Everyone here is asleep. They are ducks." },
    { at: 200, name: "Main Quad", line: "Somebody is asleep on the C-Bench. You did not ask." },
    { at: 300, name: "Harper", line: "One light on in the reading room. Somebody never left." },
    { at: 400, name: "Rockefeller Chapel", line: "The bells are not up yet either." },
    { at: 500, name: "The Midway", line: "Flat, white, and windier than you remember." },
    { at: 600, name: "57th Street", line: "You can hear the lake, when the train lets you." },
    { at: 700, name: "Promontory Point", line: "Sunrise over the lake. You earned the shirt." },
  ],
  tiers: { 0: "Overdue", 10: "Core Requirement", 30: "Elective", 60: "Upper Level", 85: "Deep Stacks", 100: "One in a Maroonillion" },
  words: { start: "Get out of bed", next: "Keep walking", last: "Look at the sky", lock: "Lock in", skip: "Skip", rail: "At", again: "Home" },
  how: ["Seven prompts a day, the same for everyone.", "25 seconds to name one thing that fits.", "The obvious answer scores 10. The most obscure ones score 100. Points bring up the sun.", "Wrong guesses cost nothing but time. Your first right answer locks in.", "One run a day. New prompts at midnight, Chicago time."],
  scene: () => import("./kuvia/scene").then((m) => m.kuviaScene()),
  extra: (p) => <Band {...p} />,
};
