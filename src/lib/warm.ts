import "server-only";
import { statusAt, type Status } from "./status";

const ready = new Set<number>();
/** Days this server still has to get ready: today, and the next one in the last hour before it opens. */
export function toWarm(st: Status): number[] {
  const days = [...new Set([st.today, ...(st.nextAt - st.now < 36e5 ? [statusAt(st.nextAt, false).today] : [])])].filter((d) => !ready.has(d));
  for (const d of days) ready.add(d);
  return days;
}
export const notReady = (days: number[]) => { for (const d of days) ready.delete(d); };
