/** Every date in the game is a calendar day in Chicago. */
export const LAUNCH_DAY = "2027-01-05";
const TZ = "America/Chicago";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const offsetFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" });

/** "2027-01-05" for the given instant, in Chicago. */
export const chicagoDay = (ms: number) => dayFmt.format(ms);

/** UTC instant of midnight in Chicago on a calendar day. Handles daylight saving. */
export function chicagoMidnight(day: string): number {
  const utc = Date.parse(day + "T00:00:00Z");
  // Look up the offset near local midnight; Chicago changes clocks at 2am, so midnight is never ambiguous.
  const name = offsetFmt.formatToParts(utc + 6 * 3600e3).find((p) => p.type === "timeZoneName")!.value;
  const m = /GMT([+-])(\d\d):(\d\d)/.exec(name)!;
  const offset = (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60e3;
  return utc - offset;
}

export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

/** Launch day is 1. Days before launch are 0 or negative. */
export const dayNumber = (day: string) =>
  Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(LAUNCH_DAY + "T00:00:00Z")) / 864e5) + 1;

export const dayFromNumber = (n: number) => addDays(LAUNCH_DAY, n - 1);
export const LAUNCH_AT = chicagoMidnight(LAUNCH_DAY);
export const nextMidnight = (ms: number) => chicagoMidnight(addDays(chicagoDay(ms), 1));
