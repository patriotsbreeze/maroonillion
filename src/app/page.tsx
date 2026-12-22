import { cookies } from "next/headers";
import { App } from "@/components/App";
import { passes, PREVIEW_COOKIE } from "@/lib/preview";

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const preview = passes((await cookies()).get(PREVIEW_COOKIE)?.value);
  return <App version={(await searchParams).v ?? null} choose={preview} />;
}
