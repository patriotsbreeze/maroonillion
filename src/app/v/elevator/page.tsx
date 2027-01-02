import { Elevator } from "@/components/versions/elevator";
import { now } from "@/lib/clock";
import { statusAt } from "@/lib/status";

// Served at /?v=elevator, see next.config.ts. This address itself is not for search engines.
export const dynamic = "force-static";
export const revalidate = 300;
export const metadata = { robots: { index: false } };
export default function Page() { return <Elevator guess={{ ...statusAt(now(), false), now: 0 }} />; }
