import { cookies } from "next/headers";
import { Descent } from "@/components/versions/descent";
import { Elevator } from "@/components/versions/elevator";
import { Kuvia } from "@/components/versions/kuvia";
import { Quad } from "@/components/versions/quad";
import { now } from "@/lib/clock";
import { passes, PREVIEW_COOKIE } from "@/lib/preview";
import { statusAt } from "@/lib/status";

const VERSIONS = new Map([["kuvia", Kuvia], ["descent", Descent], ["elevator", Elevator], ["quad", Quad]]);
export const metadata = { robots: { index: false } };
/** What / is for people with the preview cookie: any version, with buttons to switch if the pass is good. */
export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const pass = passes((await cookies()).get(PREVIEW_COOKIE)?.value);
  const Version = VERSIONS.get((await searchParams).v ?? "") ?? Kuvia;
  return <Version pass={pass} guess={statusAt(now(), pass)} />;
}
