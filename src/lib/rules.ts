export const PROMPTS_PER_DAY = 7;
export const SECONDS = 25;
/** Network slack before the server calls an answer late. */
export const GRACE_MS = 2500;
export const MAX_SCORE = 700;
export const TIERS = [10, 30, 60, 85, 100] as const;
export type Tier = (typeof TIERS)[number];
export const CATEGORIES = ["campus", "academics", "lore", "people", "hydepark", "chicago", "wildcard"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category | "warmup", string> = {
  campus: "Campus", academics: "Academics", lore: "Lore", people: "People",
  hydepark: "Hyde Park", chicago: "Chicago", wildcard: "Wild card", warmup: "Warm-up",
};
