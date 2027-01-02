import type { Theme } from "./types";
import { descent } from "./descent";
import { elevator } from "./elevator";
import { kuvia } from "./kuvia";
import { quad } from "./quad";
/** All of the art at once. Only for tests: a page loads just its own version, from src/components/versions. */
export const THEMES: Theme[] = [kuvia, descent, elevator, quad];
