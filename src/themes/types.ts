import type { ReactNode } from "react";
import type { Ctx } from "@/pixel/kit";
import type { Tier } from "@/lib/rules";

export type Phase = "home" | "ask" | "reveal" | "done";

/** What a scene gets every frame. All lengths are logical (art) pixels. */
export type Frame = {
  /** Seconds since the scene started. Only moves on for animation; do not use it for progress. */
  t: number;
  dt: number;
  w: number; h: number;
  phase: Phase;
  /** Eased score, 0 to 700. This drives the journey. */
  pos: number;
  /** Real score. pos chases it. pos !== target means Ash is travelling. */
  target: number;
  /** Prompt number, 0 to 6. */
  index: number;
  /** Tier of the answer being revealed: 10, 30, 60, 85, 100, or 0 for a miss. Null outside reveal. */
  tier: number | null;
  /** Part of the 25 seconds left, 1 to 0. */
  clock: number;
  /** Seconds since the phase changed. */
  since: number;
  /** The player asked for less motion: no shake, no flashes, little drifting. */
  calm: boolean;
  /** Where the prompt card covers the canvas. Keep Ash and the focal point out of it. */
  panel: { x: number; y: number; w: number; h: number } | null;
};

/** Draws one frame. */
export type Draw = (c: Ctx, f: Frame) => void;
/** A scene that is still being made. It yields between slices of work and returns the draw function. */
export type Baking = Generator<void, Draw>;

export type Station = { at: number; name: string; line: string };

export type Theme = {
  id: string;
  /** Name shown in the version switcher. */
  name: string;
  /** Under the logo. */
  tagline: string;
  stations: Station[];               // sorted by at, the first at 0, the last at 700
  tiers: Record<Tier | 0, string>;   // tier names, 0 is a miss
  words: { start: string; next: string; last: string; lock: string; skip: string; rail: string; again: string };
  how: string[];                     // four or five short lines
  /** Preferred art height in logical pixels on a desktop screen. */
  artHeight: number;
  /** Called once per page load, in the browser, after the first paint. Bake sprites here, in slices if it takes long, or load the code first. */
  scene: () => Draw | Baking | Promise<Draw | Baking>;
  /** Optional decoration inside the prompt card. */
  extra?: (p: { phase: Phase; index: number; total: number; category: string | null; points: number[]; /** Place on the journey, 0 to 700, also in a warm-up. */ score: number; dayLabel: string }) => ReactNode;
};
export const stationAt = (t: Theme, score: number) => [...t.stations].reverse().find((s) => score >= s.at) ?? t.stations[0];
