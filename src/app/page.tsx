import { Kuvia } from "@/components/versions/kuvia";
import { now } from "@/lib/clock";
import { statusAt } from "@/lib/status";

// The same file for everybody, so it comes from the edge without running anything. Reading cookies or the query here
// would undo that: next.config.ts sends preview visitors to /all and the other versions to /v.
export const dynamic = "force-static";
export const revalidate = 300;
/** The guess leaves out the time, so that the page only changes when the day does. The browser works out the rest. */
export default function Page() { return <Kuvia guess={{ ...statusAt(now(), false), now: 0 }} />; }
