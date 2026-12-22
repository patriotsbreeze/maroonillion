import { notFound } from "next/navigation";
import { Studio } from "@/components/Studio";
import { LOCAL } from "@/lib/env";
/** Artist's bench: any version at any score, frozen. Local only. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (!LOCAL) notFound();
  return <Studio {...await searchParams} />;
}
