/** Version names on their own, so that a page or next.config.ts can list them without loading any art. */
export const NAMES = [["kuvia", "C1 Kuvia"], ["descent", "A1 Descent"], ["elevator", "A2 Elevator"], ["quad", "C2 Overworld"]] as const;
/** What everybody sees at /. To change it, change src/app/page.tsx and the pages in src/app/v too. The others stay open at /?v=descent and so on. */
export const DEFAULT_THEME = "kuvia";
