import type { Theme } from "./types";
import { descent } from "./descent";
import { elevator } from "./elevator";
import { kuvia } from "./kuvia";
import { quad } from "./quad";
export const THEMES: Theme[] = [kuvia, descent, elevator, quad];
/** What everybody sees at /. The others stay open at /?v=descent, /?v=elevator and /?v=quad. */
export const DEFAULT_THEME = "kuvia";
