import { describe, expect, it } from "vitest";
import { THEMES } from "./index";

// Runs in plain Node, like the server. A theme that draws while its file loads would take down every page.
describe("themes load without a browser", () => {
  for (const t of Object.values(THEMES)) it(t.id, () => {
    expect(t.stations.map((s) => s.at)).toEqual([0, 100, 200, 300, 400, 500, 600, 700]);
    expect(Object.keys(t.tiers).map(Number).sort((a, b) => a - b)).toEqual([0, 10, 30, 60, 85, 100]);
    expect(t.how.length).toBeGreaterThan(3);
  });
});
