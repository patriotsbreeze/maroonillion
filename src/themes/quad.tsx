import "./quad.css";
import { Portrait } from "./quad/portrait";
import { overworld } from "./quad/scene";
import type { Station, Theme } from "./types";

const stations: Station[] = [
  { at: 0, name: "Cobb Gate", line: "You read the map. The map did not help." },
  { at: 100, name: "Botany Pond", line: "The turtles were impressed. Slightly." },
  { at: 200, name: "Main Quad", line: "You cut across the grass. Everyone saw." },
  { at: 300, name: "Harper", line: "You found a good chair and lost an hour." },
  { at: 400, name: "Rockefeller Chapel", line: "271 steps up. You took the short way past." },
  { at: 500, name: "The Midway", line: "A frisbee found you before you found it." },
  { at: 600, name: "57th Street", line: "You came for one book and left with nine." },
  { at: 700, name: "Promontory Point", line: "End of the map. The rest is lake." },
];

export const quad: Theme = {
  id: "quad", name: "C2 Overworld", tagline: "The rarer your answer, the closer Ash gets to the lake.", artHeight: 270, stations,
  tiers: { 0: "Overdue", 10: "Core Requirement", 30: "Elective", 60: "Upper Level", 85: "Deep Stacks", 100: "One in a Maroonillion" },
  words: { start: "New game", next: "Next", last: "Finish", lock: "Say it", skip: "Run away", rail: "Area", again: "Title screen" },
  how: [
    "Seven prompts a day, the same for everyone.",
    "You get 25 seconds to name one thing that fits.",
    "The obvious answer scores 10. The most obscure ones score 100.",
    "A wrong guess costs time and nothing else. Your first right answer locks in.",
    "Points move Ash along the map, from Cobb Gate to the lake. One run a day, new prompts at midnight Chicago time.",
  ],
  scene: () => overworld(stations),
  extra: ({ phase, points, score }) => <Portrait phase={phase} points={points} score={score} area={stations.filter((s) => score >= s.at).at(-1)!.name} />,
};
