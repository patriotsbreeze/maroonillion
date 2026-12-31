import type { NextConfig } from "next";
import { DEFAULT_THEME, NAMES } from "./src/themes/names";
const others = NAMES.map(([id]) => id).filter((id) => id !== DEFAULT_THEME).join("|");
const config: NextConfig = {
  poweredByHeader: false, devIndicators: false,
  headers: () => [{ source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] }],
  // One address, several pages behind it, so that / can be a static file. The cookie rule has to come first.
  rewrites: () => ({
    beforeFiles: [
      { source: "/", has: [{ type: "cookie", key: "mrn_preview" }], destination: "/all" },
      { source: "/", has: [{ type: "query", key: "v", value: `(?<version>${others})` }], destination: "/v/:version" },
    ],
  }),
};
export default config;
