import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { PREVIEW_COOKIE } from "@/lib/preview";
import config from "../../next.config";
import { THEMES } from "./index";
import { DEFAULT_THEME, NAMES } from "./names";

// Runs in plain Node, like the server. A theme that draws while its file loads would take down every page.
describe("themes load without a browser", () => {
  for (const t of Object.values(THEMES)) it(t.id, () => {
    expect(t.stations.map((s) => s.at)).toEqual([0, 100, 200, 300, 400, 500, 600, 700]);
    expect(Object.keys(t.tiers).map(Number).sort((a, b) => a - b)).toEqual([0, 10, 30, 60, 85, 100]);
    expect(t.how.length).toBeGreaterThan(3);
  });
});

// The names are written down apart from the art, and each version has its own page. All of it has to agree.
describe("every version has an address", () => {
  it("is named as in its theme", () => expect(NAMES).toEqual(THEMES.map((t) => [t.id, t.name])));
  it("the default is at / and the others behind ?v=", async () => {
    const [cookie, query] = ((await config.rewrites!()) as { beforeFiles: { has: { key: string; value?: string }[]; destination: string }[] }).beforeFiles;
    expect([cookie.has[0].key, cookie.destination]).toEqual([PREVIEW_COOKIE, "/all"]);
    const page = (file: string) => fs.readFileSync(`src/app/${file}page.tsx`, "utf8"), all = page("all/");
    for (const { id } of THEMES) {
      expect(page(id === DEFAULT_THEME ? "" : `v/${id}/`)).toContain(`components/versions/${id}"`);
      expect(fs.readFileSync(`src/components/versions/${id}.tsx`, "utf8")).toContain(`@/themes/${id}"`);
      expect(all).toContain(`["${id}", `);
      expect(new RegExp(`^${query.has[0].value}$`).test(id)).toBe(id !== DEFAULT_THEME);
    }
  });
});
