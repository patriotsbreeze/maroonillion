"use client";
import { DEFAULT_THEME, THEMES } from "@/themes";
import { Game } from "./Game";

/** choose: show the version switcher. Only people with the preview pass see it. */
export function App({ version, choose }: { version: string | null; choose: boolean }) {
  const theme = THEMES.find((t) => t.id === version) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!;
  return (
    <Game key={theme.id} theme={theme} switcher={choose ? (
      <nav className="versions" aria-label="Versions">
        {THEMES.map((t) => <a key={t.id} href={`/?v=${t.id}`} aria-current={t === theme ? "page" : undefined}>{t.name}</a>)}
      </nav>
    ) : null} />
  );
}
