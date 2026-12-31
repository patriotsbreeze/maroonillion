import { chicagoDay, dayNumber, LAUNCH_AT, nextMidnight } from "./time";

export type Status = { now: number; launchAt: number; live: boolean; preview: boolean; today: number; nextAt: number };
/**
 * What there is to play at an instant. The server and the browser both work it out here, so the page does not have to
 * ask. The server still decides: it never hands out a day that has not started.
 */
export function statusAt(t: number, pass: boolean): Status {
  const live = t >= LAUNCH_AT;
  // Before launch everybody can play day 0. The preview pass skips ahead to day 1.
  const today = live ? dayNumber(chicagoDay(t)) : pass ? 1 : 0;
  return { now: t, launchAt: LAUNCH_AT, live, preview: pass && !live, today, nextAt: live ? nextMidnight(t) : LAUNCH_AT };
}
